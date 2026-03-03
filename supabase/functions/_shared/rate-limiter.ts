// Simple in-memory rate limiter for edge functions
// Tracks requests per IP with sliding window

const requestLog = new Map<string, number[]>();

export function rateLimitCheck(
  req: Request,
  maxRequests = 30,
  windowMs = 60_000,
): { allowed: boolean; retryAfterMs?: number } {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";

  const now = Date.now();
  const timestamps = (requestLog.get(ip) || []).filter(
    (t) => now - t < windowMs,
  );

  if (timestamps.length >= maxRequests) {
    const oldestInWindow = timestamps[0];
    const retryAfterMs = windowMs - (now - oldestInWindow);
    return { allowed: false, retryAfterMs };
  }

  timestamps.push(now);
  requestLog.set(ip, timestamps);

  // Garbage-collect stale IPs every 100 requests
  if (requestLog.size > 500) {
    for (const [key, val] of requestLog) {
      const fresh = val.filter((t) => now - t < windowMs);
      if (fresh.length === 0) requestLog.delete(key);
      else requestLog.set(key, fresh);
    }
  }

  return { allowed: true };
}

export function rateLimitResponse(retryAfterMs: number, corsHeaders: Record<string, string>) {
  return new Response(
    JSON.stringify({ error: "Too many requests. Please try again shortly." }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
        "Retry-After": String(Math.ceil(retryAfterMs / 1000)),
      },
    },
  );
}
