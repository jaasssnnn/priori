// Input validation for anything that reaches the scrapers.
// Dependency-free so it can be unit-tested with `node --test`.

const COMPANY_NAME_MAX = 80;

// Letters/digits in any script, plus space & . ' + - — must start with a letter or digit
// (so it can never be read as a CLI flag). No quotes, $, `, ;, |, <, >, \, newlines, etc.
const COMPANY_NAME_RE = /^[\p{L}\p{N}][\p{L}\p{N} &.'+-]*$/u;

// Play Store package name (com.example.app) or a short internal slug ("cred").
const COMPANY_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._]{0,149}$/;
const PLAY_APP_ID_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;
const APP_STORE_ID_RE = /^\d{1,12}$/;

/** Returns the trimmed company name, or null if it is not acceptable. */
export function validateCompanyName(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const name = input.trim().replace(/ {2,}/g, " ");
  if (name.length === 0 || name.length > COMPANY_NAME_MAX) return null;
  return COMPANY_NAME_RE.test(name) ? name : null;
}

export function validateCompanyId(input: unknown): string | null {
  if (typeof input !== "string") return null;
  return COMPANY_ID_RE.test(input) ? input : null;
}

export function validatePlayAppId(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 150) return null;
  return PLAY_APP_ID_RE.test(input) ? input : null;
}

export function validateAppStoreId(input: unknown): string | null {
  if (typeof input !== "string") return null;
  return APP_STORE_ID_RE.test(input) ? input : null;
}

/** Subreddit names are [A-Za-z0-9_], 3–21 chars. Returns null if nothing usable remains. */
export function toSubredditName(input: string): string | null {
  const cleaned = input.replace(/[^A-Za-z0-9_]/g, "").slice(0, 21);
  return cleaned.length >= 3 ? cleaned : null;
}

export function isSafeYouTubeUrl(input: unknown): input is string {
  return typeof input === "string" &&
    /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/[A-Za-z0-9_?=&\/.-]+$/.test(input);
}

export function isSafeInstagramHandle(input: unknown): input is string {
  return typeof input === "string" && /^[A-Za-z0-9._]{1,30}$/.test(input);
}
