/**
 * 知乎「直答」大模型适配器。
 *
 * 接口（官方）：
 *   POST https://developer.zhihu.com/v1/chat/completions
 *   Header: Authorization: Bearer <Access Secret>、X-Request-Timestamp: <秒级时间戳>
 *   Body:   { model, messages, stream }
 *   model:  zhida-fast-1p5 | zhida-thinking-1p5 | zhida-agent
 *
 * 响应为 OpenAI 兼容结构：choices[0].message.content
 *
 * Access Secret 只从服务端环境变量读取；输出经过内容合规审核后才返回前端。
 */
import { config } from '../config.js';
import { moderateText } from '../lib/moderation.js';
import { markZhihuStatus } from '../lib/zhihu-status.js';

export type ZhidaModel = 'zhida-fast-1p5' | 'zhida-thinking-1p5' | 'zhida-agent';

export const ZHIDA_MODELS: { id: ZhidaModel; label: string; hint: string }[] = [
  { id: 'zhida-fast-1p5', label: '快速回答', hint: '响应最快，适合日常问答' },
  { id: 'zhida-thinking-1p5', label: '深度思考', hint: '适合复杂条件梳理与对比' },
  { id: 'zhida-agent', label: '智能思考', hint: '带工具推理，适合长链路规划' },
];

export interface ZhidaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ZhidaResult {
  ok: boolean;
  model: ZhidaModel;
  content: string;
  /** 审核提示（命中风险话术时） */
  caution?: string;
  error?: string;
}

/** 发起一次直答请求。 */
export async function zhidaChat(
  messages: ZhidaMessage[],
  model: ZhidaModel = 'zhida-fast-1p5',
): Promise<ZhidaResult> {
  if (!config.zhihuApiKey) {
    return {
      ok: false,
      model,
      content: '',
      error: '未配置 ZHIHU_API_KEY，直答通道不可用。',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(config.zhihuChatBase, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.zhihuApiKey}`,
        'X-Request-Timestamp': Math.floor(Date.now() / 1000).toString(),
        'Content-Type': 'application/json',
        'User-Agent': 'PixelHarbour/1.0 (zhihu zhida client)',
      },
      body: JSON.stringify({ model, messages, stream: false }),
      signal: controller.signal,
    });

    const raw = await res.text();
    let json: Record<string, unknown>;
    try {
      json = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      json = {};
    }

    const code = typeof json['Code'] === 'number' ? (json['Code'] as number) : res.ok ? 0 : 90001;
    if (code !== 0) {
      const message =
        (json['Message'] as string | undefined) ??
        (code === 20001
          ? '鉴权失败（Access Secret 无效或未生效）'
          : code === 30001
            ? '触发频率限制，请稍后再试'
            : `直答接口返回错误（${code}）`);
      markZhihuStatus('error', `直答：${message}`);
      return { ok: false, model, content: '', error: message };
    }

    const choices = (json['choices'] as { message?: { content?: string } }[] | undefined) ?? [];
    const content = choices[0]?.message?.content ?? '';
    if (!content) {
      return { ok: false, model, content: '', error: '直答接口未返回内容。' };
    }

    const verdict = moderateText(content);
    if (verdict === 'block') {
      markZhihuStatus('ok', '直答可用（本次回答命中风险话术，已拦截）');
      return {
        ok: false,
        model,
        content: '',
        error: '本次回答包含违规或高风险话术，已被拦截。请以官方公告为准。',
      };
    }

    markZhihuStatus('ok', '知乎直答通道可用');
    return {
      ok: true,
      model,
      content,
      caution: verdict === 'caution' ? '回答中包含推广类表述，请以官方要求为准。' : undefined,
    };
  } catch (err) {
    const message = (err as Error).message;
    markZhihuStatus('error', `直答：${message}`);
    return { ok: false, model, content: '', error: message };
  } finally {
    clearTimeout(timer);
  }
}
