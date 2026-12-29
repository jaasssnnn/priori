import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { interpretRateLimit, type RateLimitBucket } from "@/lib/rateLimit";

function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const header = request.headers.get("authorization");
  if (!secret || !header) return false;
  const a = Buffer.from(header);
  const b = Buffer.from(`Bearer ${secret}`);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Requires a logged-in Supabase user (or the Vercel cron secret), then applies
 * the shared rate limit (Supabase function check_rate_limit — see
 * supabase/rate_limits.sql). Returns the caller or a ready-to-return response.
 */
export async function guardRequest(
  request: Request,
  bucket: RateLimitBucket,
): Promise<
  | { ok: true; user: { id: string } | null; supabase: Awaited<ReturnType<typeof createClient>> }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();

  if (isCronRequest(request)) return { ok: true, user: null, supabase };

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const { data, error } = await supabase.rpc("check_rate_limit", { p_bucket: bucket });
  if (error) console.error("[rate-limit] check failed:", error.message);
  const rl = interpretRateLimit(data, error);

  if (rl.kind === "error") {
    // Fail closed: if the limiter is unavailable, don't run expensive scrapes.
    return {
      ok: false,
      response: NextResponse.json({ error: "Rate limiter unavailable" }, { status: 503 }),
    };
  }
  if (rl.kind === "limited") {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } },
      ),
    };
  }

  return { ok: true, user, supabase };
}
