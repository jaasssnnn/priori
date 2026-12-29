-- Shared rate limiter for API routes (works across all Vercel serverless instances).
-- Run once in the Supabase SQL editor. Safe to re-run.

create table if not exists rate_limits (
  key      text primary key,          -- "<bucket>:<user id>"
  count    int not null,
  reset_at timestamptz not null
);

-- RLS on with no policies: nobody can read or write the table directly.
-- The only access is through check_rate_limit() below.
alter table rate_limits enable row level security;

-- Limits live here, not in the caller, so a user calling this RPC directly
-- cannot choose a tiny window or a huge limit for themselves.
create or replace function check_rate_limit(p_bucket text)
returns table (allowed boolean, retry_after_seconds int)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_limit  int;
  v_window int;
  v_key    text;
  v_row    rate_limits;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  case p_bucket
    when 'analyze' then v_limit := 5;  v_window := 60;
    when 'reviews' then v_limit := 20; v_window := 60;
    else raise exception 'unknown rate limit bucket: %', p_bucket;
  end case;

  v_key := p_bucket || ':' || v_uid::text;

  -- Single atomic upsert: concurrent requests cannot both slip under the limit.
  insert into rate_limits as r (key, count, reset_at)
  values (v_key, 1, now() + make_interval(secs => v_window))
  on conflict (key) do update
    set count    = case when r.reset_at <= now() then 1 else r.count + 1 end,
        reset_at = case when r.reset_at <= now()
                        then now() + make_interval(secs => v_window)
                        else r.reset_at end
  returning * into v_row;

  allowed := v_row.count <= v_limit;
  retry_after_seconds := case
    when allowed then 0
    else greatest(1, ceil(extract(epoch from (v_row.reset_at - now()))))::int
  end;
  return next;
end;
$$;

revoke all on function check_rate_limit(text) from public, anon;
grant execute on function check_rate_limit(text) to authenticated;
