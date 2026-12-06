/**
 * 令牌桶限流：按调用方 IP 维度控制搜索接口的调用速率。
 * 每分钟补 refill 个令牌，桶容量 capacity。
 */
interface Bucket {
  tokens: number;
  updatedAt: number;
}

export class TokenBucketLimiter {
  private buckets = new Map<string, Bucket>();

  constructor(
    private readonly capacity: number,
    private readonly refillPerMin: number,
  ) {}

  /** @returns allowed 是否放行；remaining 剩余令牌；retryAfterSec 建议等待秒数 */
  consume(key: string, cost = 1): {
    allowed: boolean;
    remaining: number;
    retryAfterSec: number;
  } {
    const now = Date.now();
    const bucket = this.buckets.get(key) ?? { tokens: this.capacity, updatedAt: now };

    const elapsedMs = now - bucket.updatedAt;
    if (elapsedMs > 0) {
      const refill = (elapsedMs / 60_000) * this.refillPerMin;
      bucket.tokens = Math.min(this.capacity, bucket.tokens + refill);
      bucket.updatedAt = now;
    }

    if (bucket.tokens < cost) {
      const deficit = cost - bucket.tokens;
      const retryAfterSec = Math.max(1, Math.ceil((deficit / this.refillPerMin) * 60));
      this.buckets.set(key, bucket);
      return { allowed: false, remaining: Math.floor(bucket.tokens), retryAfterSec };
    }

    bucket.tokens -= cost;
    this.buckets.set(key, bucket);

    // 顺带清理长时间未使用的桶，避免内存无限增长
    if (this.buckets.size > 5000) {
      for (const [k, v] of this.buckets) {
        if (now - v.updatedAt > 10 * 60_000) this.buckets.delete(k);
      }
    }

    return { allowed: true, remaining: Math.floor(bucket.tokens), retryAfterSec: 0 };
  }
}

/** 提取调用方 IP（信任反向代理时读取 X-Forwarded-For 首段）。 */
export function clientIp(req: { headers: Record<string, unknown>; ip?: string }): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0]!.trim();
  if (typeof req.headers['x-real-ip'] === 'string') return req.headers['x-real-ip'] as string;
  return req.ip ?? 'unknown';
}
