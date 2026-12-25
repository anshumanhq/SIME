export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetInSeconds: number;
}

const WINDOW_SECONDS = 60;
const MAX_REQUESTS_PER_WINDOW = 20;

const memoryBuckets = new Map<string, { count: number; resetAt: number }>();

export async function checkBotRateLimit(userKey: string): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_URL;
  const redisToken = process.env.UPSTASH_REDIS_TOKEN;

  if (redisUrl && redisToken && redisUrl.startsWith('https://')) {
    const key = `sime:rl:${userKey}`;
    try {
      const incrRes = await fetch(`${redisUrl}/incr/${encodeURIComponent(key)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${redisToken}` },
      });
      if (incrRes.ok) {
        const body = (await incrRes.json()) as { result?: number };
        const count = Number(body.result ?? 1);
        if (count === 1) {
          await fetch(`${redisUrl}/expire/${encodeURIComponent(key)}/${WINDOW_SECONDS}`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${redisToken}` },
          });
        }
        return {
          allowed: count <= MAX_REQUESTS_PER_WINDOW,
          remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - count),
          resetInSeconds: WINDOW_SECONDS,
        };
      }
    } catch {
      // Fall through to in-memory limiter if Upstash is temporarily unreachable
    }
  }

  const now = Date.now();
  const existing = memoryBuckets.get(userKey);
  if (!existing || now >= existing.resetAt) {
    memoryBuckets.set(userKey, { count: 1, resetAt: now + WINDOW_SECONDS * 1000 });
    return {
      allowed: true,
      remaining: MAX_REQUESTS_PER_WINDOW - 1,
      resetInSeconds: WINDOW_SECONDS,
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= MAX_REQUESTS_PER_WINDOW,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - existing.count),
    resetInSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}