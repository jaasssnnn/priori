// Shared rate limiting is done in Postgres (supabase/rate_limits.sql), so the
// count holds across every Vercel serverless instance. This file only turns the
// RPC result into a decision. Dependency-free so it can be unit-tested.

export type RateLimitBucket = "analyze" | "reviews";

export type RateLimitDecision =
  | { kind: "allowed" }
  | { kind: "limited"; retryAfterSec: number }
  | { kind: "error" };

export function interpretRateLimit(data: unknown, error: unknown): RateLimitDecision {
  if (error) return { kind: "error" };
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== "object" || typeof (row as { allowed?: unknown }).allowed !== "boolean") {
    return { kind: "error" };
  }
  const { allowed, retry_after_seconds } = row as { allowed: boolean; retry_after_seconds?: unknown };
  if (allowed) return { kind: "allowed" };
  const retry = typeof retry_after_seconds === "number" && retry_after_seconds > 0 ? retry_after_seconds : 60;
  return { kind: "limited", retryAfterSec: retry };
}
