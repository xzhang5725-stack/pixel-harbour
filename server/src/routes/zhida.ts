/**
 * 知乎「直答」大模型路由：/api/zhida/chat
 *
 * 前端 Agent 通过本路由调用知乎大模型；Access Secret 只存在于服务端，
 * 请求体中不包含也不接受任何密钥字段。
 */
import { Router } from 'express';
import { config } from '../config.js';
import { zhidaChat, ZHIDA_MODELS, type ZhidaMessage, type ZhidaModel } from '../adapters/zhida.js';
import { TokenBucketLimiter, clientIp } from '../lib/ratelimit.js';

export const zhidaRouter = Router();

const limiter = new TokenBucketLimiter(8, 12);

const SYSTEM_PROMPT = [
  '你是「像素港 PixelHarbour」的香港办事助手。',
  '所有问题默认指「中国香港特别行政区」的办理流程，不要反问用户是哪个国家或地区；',
  '只有在问题明显与香港无关时才说明范围。',
  '回答必须：1) 只围绕来港学习、工作、旅游的官方办理流程；',
  '2) 明确区分「官方要求」与「经验分享」，不得编造政策；',
  '3) 涉及办理要求、费用、时间时提示以香港入境事务处及相关机构最新公告为准；',
  '4) 不推销任何中介、代办或付费课程；',
  '5) 使用简体中文，结构化分点，控制在 400 字以内。',
].join('');

zhidaRouter.get('/zhida/models', (_req, res) => {
  res.json({
    enabled: Boolean(config.zhihuApiKey),
    models: ZHIDA_MODELS,
  });
});

zhidaRouter.post('/zhida/chat', async (req, res) => {
  const ip = clientIp(req as never);
  const gate = limiter.consume(ip);
  res.setHeader('X-RateLimit-Remaining', String(gate.remaining));
  if (!gate.allowed) {
    res.setHeader('Retry-After', String(gate.retryAfterSec));
    res.status(429).json({
      ok: false,
      error: 'rate_limited',
      message: `请求过于频繁，请 ${gate.retryAfterSec} 秒后再试。`,
    });
    return;
  }

  const body = req.body as { messages?: unknown; model?: unknown; context?: unknown };
  const rawMessages = Array.isArray(body.messages) ? (body.messages as ZhidaMessage[]) : [];

  const userText = String(body.context ?? '')
    .trim()
    .slice(0, 2000);
  const lastUser = [...rawMessages]
    .reverse()
    .find((m) => m && m.role === 'user' && typeof m.content === 'string');

  const prompt = (lastUser?.content ?? userText).trim();
  if (!prompt) {
    res.status(400).json({ ok: false, error: 'empty_prompt', message: '请输入问题内容。' });
    return;
  }

  const requested = String(body.model ?? 'zhida-fast-1p5') as ZhidaModel;
  const model = ZHIDA_MODELS.some((m) => m.id === requested) ? requested : 'zhida-fast-1p5';

  const result = await zhidaChat(
    [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: prompt },
    ],
    model,
  );

  if (!result.ok) {
    res.status(502).json({
      ok: false,
      error: 'zhida_failed',
      message: result.error ?? '直答通道暂时不可用。',
      degraded: true,
    });
    return;
  }

  res.json({
    ok: true,
    model: result.model,
    content: result.content,
    caution: result.caution,
    fetchedAt: new Date().toISOString(),
  });
});
