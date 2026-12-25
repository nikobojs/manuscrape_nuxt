import type { H3Event } from "h3";
import { getRequestIP, setResponseHeader } from "h3";

interface Bucket {
  count: number;
  resetAt: number;
}

interface LimitOptions {
  limit: number;
  windowMs: number;
}

const buckets = new Map<string, Bucket>();
const PRUNE_INTERVAL = 60_000;
let lastPruneAt = 0;

function clientIp(event: H3Event): string {
  // x-forwarded-for is only trustworthy when the app runs behind a proxy we
  // control, so it is opt-in via TRUST_PROXY
  const config = useRuntimeConfig();
  if (config.trustProxy) {
    return getRequestIP(event, { xForwardedFor: true }) ?? "unknown";
  }
  return getRequestIP(event) ?? "unknown";
}

// like sendMail, rate limiting is disabled in the test environment
function disabled(): boolean {
  return !!useRuntimeConfig().vitest;
}

function bucketFor(bucketKey: string, windowMs: number): Bucket {
  const now = Date.now();

  if (now - lastPruneAt > PRUNE_INTERVAL) {
    lastPruneAt = now;
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }

  let bucket = buckets.get(bucketKey);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    buckets.set(bucketKey, bucket);
  }
  return bucket;
}

/** Check whether the key is over the limit, without counting anything. */
export function isRateLimited(
  name: string,
  key: string | number,
  options: LimitOptions,
): boolean {
  if (disabled()) return false;
  return bucketFor(`${name}:${key}`, options.windowMs).count >= options.limit;
}

/** Count an event (e.g. a failed login attempt) towards the limit. */
export function incrementRateLimit(
  name: string,
  key: string | number,
  options: LimitOptions,
): void {
  if (disabled()) return;
  bucketFor(`${name}:${key}`, options.windowMs).count += 1;
}

/** Clear the counter, e.g. after a successful login. */
export function clearRateLimit(name: string, key: string | number): void {
  if (disabled()) return;
  buckets.delete(`${name}:${key}`);
}

/**
 * Fixed-window in-memory rate limit. Throws a 429 when exceeded.
 * `key` overrides the default per-IP key, e.g. with the user id for
 * authenticated endpoints.
 */
export function rateLimit(
  event: H3Event,
  name: string,
  options: LimitOptions,
  key?: string | number,
): void {
  if (disabled()) return;

  const bucket = bucketFor(
    `${name}:${key ?? clientIp(event)}`,
    options.windowMs,
  );
  bucket.count += 1;

  if (bucket.count > options.limit) {
    setResponseHeader(
      event,
      "Retry-After",
      Math.ceil((bucket.resetAt - Date.now()) / 1000),
    );
    throw createError({
      statusCode: 429,
      statusMessage: "Too many requests, please try again later",
    });
  }
}
