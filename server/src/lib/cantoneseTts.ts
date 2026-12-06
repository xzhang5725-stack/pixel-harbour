/**
 * 粤语神经语音合成（服务端）。
 *
 * 使用微软 Edge 在线神经语音的公开 WebSocket 通道，声线为真实粤语人声
 * （zh-HK-HiuMaanNeural 等），不是浏览器 speechSynthesis 的机械朗读。
 *
 * 设计要点：
 *   · 仅允许白名单声线，文本长度受限，避免被当作开放代理；
 *   · 进程内缓存 + 请求去重，500 条词卡不会重复合成；
 *   · 超时、握手失败、服务不可达时统一抛错，由路由返回 JSON，前端可降级。
 */
import { createHash, randomUUID } from 'node:crypto';
import WebSocket from 'ws';

const TRUSTED_CLIENT_TOKEN = '6A5AA1D4EAFF4E9FB37E23D68491D6F4';
const WSS_URL = 'wss://api.msedgeservices.com/tts/cognitiveservices/websocket/v1';
const GEC_VERSION = '1-155.0.4283.45';
const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/155.0.0.0 Safari/537.36 Edg/155.0.0.0';
const CONNECT_TIMEOUT = 12_000;
const MAX_CACHE = 400;

export const CANTONESE_VOICES = [
  { id: 'hiumaan', name: 'zh-HK-HiuMaanNeural', locale: 'zh-HK' },
  { id: 'wanlung', name: 'zh-HK-WanLungNeural', locale: 'zh-HK' },
  { id: 'hiugaai', name: 'zh-HK-HiuGaaiNeural', locale: 'zh-HK' },
] as const;

/** 普通话神经声线：用于「粤语转普通话」的普通话复述朗读。 */
export const MANDARIN_VOICES = [
  { id: 'xiaoxiao', name: 'zh-CN-XiaoxiaoNeural', locale: 'zh-CN' },
  { id: 'yunxi', name: 'zh-CN-YunxiNeural', locale: 'zh-CN' },
] as const;

export type CantoneseVoiceId = (typeof CANTONESE_VOICES)[number]['id'];
export type MandarinVoiceId = (typeof MANDARIN_VOICES)[number]['id'];

export function resolveVoice(id: string): (typeof CANTONESE_VOICES)[number] | null {
  return CANTONESE_VOICES.find((v) => v.id === id) ?? null;
}

export function resolveMandarinVoice(id: string): (typeof MANDARIN_VOICES)[number] | null {
  return MANDARIN_VOICES.find((v) => v.id === id) ?? null;
}

function secMsGec(offsetMs = 0): string {
  const ticks = Math.floor((Date.now() + offsetMs) / 1000) + 11_644_473_600;
  const rounded = ticks - (ticks % 300);
  return createHash('sha256')
    .update(`${rounded * 10_000_000}${TRUSTED_CLIENT_TOKEN}`)
    .digest('hex')
    .toUpperCase();
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildSsml(text: string, voice: string, locale = 'zh-HK'): string {
  // xml:lang 必须与声线匹配：粤语声线用 zh-HK 读粤语读音，普通话声线用 zh-CN。
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}"><voice name="${voice}">${escapeXml(text)}</voice></speak>`;
}

function buildUrl(requestId: string, offsetMs: number): string {
  const url = new URL(WSS_URL);
  url.searchParams.set('Ocp-Apim-Subscription-Key', TRUSTED_CLIENT_TOKEN);
  url.searchParams.set('Sec-MS-GEC', secMsGec(offsetMs));
  url.searchParams.set('Sec-MS-GEC-Version', GEC_VERSION);
  url.searchParams.set('ConnectionId', requestId);
  return url.toString();
}

function once(text: string, voiceName: string, offsetMs: number, locale = 'zh-HK'): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const requestId = randomUUID();
    const socket = new WebSocket(buildUrl(requestId, offsetMs), {
      headers: {
        'User-Agent': UA,
        'Origin': 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'Pragma': 'no-cache',
        'Cache-Control': 'no-cache',
        'Cookie': `MUID=${requestId.replace(/-/g, '').toUpperCase()}`,
      },
      handshakeTimeout: CONNECT_TIMEOUT,
    });
    socket.binaryType = 'arraybuffer';
    let settled = false;
    const chunks: Buffer[] = [];
    const finish = (err?: Error, data?: Buffer) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { socket.close(); } catch { /* 忽略 */ }
      if (err) reject(err);
      else resolve(data ?? Buffer.alloc(0));
    };
    const timer = setTimeout(() => finish(new Error('语音合成超时')), CONNECT_TIMEOUT);

    socket.on('open', () => {
      const ts = new Date().toISOString();
      socket.send(
        `X-Timestamp:${ts}\r\nContent-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n` +
        `{"context":{"synthesis":{"audio":{"metadataoptions":{"sentenceBoundaryEnabled":false,"wordBoundaryEnabled":false},"outputFormat":"${OUTPUT_FORMAT}"}}}}`,
      );
      socket.send(
        `X-RequestId:${requestId}\r\nContent-Type:application/ssml+xml\r\nX-Timestamp:${ts}\r\nPath:ssml\r\n\r\n${buildSsml(text, voiceName, locale)}`,
      );
    });

    socket.on('message', (raw: WebSocket.RawData, isBinary: boolean) => {
      if (isBinary) {
        const buf = Buffer.isBuffer(raw) ? raw : Buffer.from(raw as ArrayBuffer);
        if (buf.length < 2) return;
        const headerLen = buf.readUInt16BE(0);
        const path = buf.subarray(2, 2 + headerLen).toString('utf8');
        if (/Path:\s*audio/i.test(path)) chunks.push(buf.subarray(2 + headerLen));
        return;
      }
      const frame = raw.toString();
      if (/Path:\s*turn\.end/i.test(frame)) {
        const audio = Buffer.concat(chunks);
        if (!audio.length) finish(new Error('语音服务返回空音频'));
        else finish(undefined, audio);
      }
    });

    socket.on('error', (err) => finish(err));
    socket.on('close', () => finish(new Error('语音连接提前关闭')));
  });
}

const cache = new Map<string, Buffer>();
const pending = new Map<string, Promise<Buffer>>();

/** 合成粤语 MP3；相同文本与声线在进程内复用。 */
export async function synthesizeCantonese(text: string, voiceId: CantoneseVoiceId): Promise<Buffer> {
  const voice = resolveVoice(voiceId);
  if (!voice) throw new Error(`不支持的声线：${voiceId}`);
  const clean = text.trim().slice(0, 160);
  if (!clean) throw new Error('文本为空');
  const key = `${voiceId}:${clean}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const inflight = pending.get(key);
  if (inflight) return inflight;

  // 服务偶发返回 403 多为客户端时钟与签名窗口偏差 5 分钟，重试一次。
  const task = once(clean, voice.name, 0)
    .catch((err: Error) => (/403|handshake|Unexpected server response/i.test(err.message) ? once(clean, voice.name, -300_000) : Promise.reject(err)))
    .then((audio) => {
      if (cache.size >= MAX_CACHE) {
        const oldest = cache.keys().next().value;
        if (oldest) cache.delete(oldest);
      }
      cache.set(key, audio);
      return audio;
    })
    .finally(() => pending.delete(key));

  pending.set(key, task);
  return task;
}

/** 合成普通话 MP3；用于「粤语转普通话」的复述朗读。 */
export async function synthesizeMandarin(text: string, voiceId: MandarinVoiceId): Promise<Buffer> {
  const voice = resolveMandarinVoice(voiceId);
  if (!voice) throw new Error(`不支持的普通话声线：${voiceId}`);
  const clean = text.trim().slice(0, 160);
  if (!clean) throw new Error('文本为空');
  const key = `zh:${voiceId}:${clean}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const inflight = pending.get(key);
  if (inflight) return inflight;

  const task = once(clean, voice.name, 0, 'zh-CN')
    .catch((err: Error) => (/403|handshake|Unexpected server response/i.test(err.message) ? once(clean, voice.name, -300_000, 'zh-CN') : Promise.reject(err)))
    .then((audio) => {
      if (cache.size >= MAX_CACHE) {
        const oldest = cache.keys().next().value;
        if (oldest) cache.delete(oldest);
      }
      cache.set(key, audio);
      return audio;
    })
    .finally(() => pending.delete(key));

  pending.set(key, task);
  return task;
}

/** 供健康检查展示，不暴露第三方凭据。 */
export function ttsInfo() {
  return {
    enabled: true,
    voices: CANTONESE_VOICES.map((v) => ({ id: v.id, locale: v.locale })),
    mandarinVoices: MANDARIN_VOICES.map((v) => ({ id: v.id, locale: v.locale })),
    cached: cache.size,
  };
}
