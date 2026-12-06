/**
 * 知乎热榜路由：/api/zhihu/hot
 *
 * 热度接口额度有限（免费额度 100 次），因此加 10 分钟缓存与轻量限流；
 * 未授权时返回空列表 + 明确原因，前端据此隐藏跑马灯，绝不显示假数据。
 */
import { Router } from 'express';
import { config } from '../config.js';
import { fetchHotList, type HotItem } from '../adapters/zhihu.js';
import { TtlCache } from '../lib/cache.js';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';

export const hotRouter = Router();

const cache = new TtlCache<HotItem[]>(10 * 60 * 1000);
const limiter = new TokenBucketLimiter(20, 20);

hotRouter.get('/zhihu/hot', async (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit ?? 12) || 12, 1), 30);

  if (!config.zhihuApiKey) {
    res.json({ items: [], degraded: true, notice: '未配置知乎开放平台密钥，热榜不可用。' });
    return;
  }

  const gate = limiter.consume(clientIp(req as never));
  if (!gate.allowed) {
    res.setHeader('Retry-After', String(gate.retryAfterSec));
    res.status(429).json({ items: [], error: 'rate_limited', message: '请求过于频繁，请稍后再试。' });
    return;
  }

  const key = `hot:${limit}`;
  const cached = cache.get(key);
  if (cached) {
    res.setHeader('X-Cache', 'HIT');
    res.json({ items: cached, degraded: false, cached: true, fetchedAt: new Date().toISOString() });
    return;
  }

  try {
    const items = await fetchHotList(limit);
    cache.set(key, items);
    res.setHeader('X-Cache', 'MISS');
    res.json({ items, degraded: false, cached: false, fetchedAt: new Date().toISOString() });
  } catch (err) {
    res.status(200).json({
      items: [],
      degraded: true,
      notice: `热榜暂时不可用：${(err as Error).message}`,
    });
  }
});
