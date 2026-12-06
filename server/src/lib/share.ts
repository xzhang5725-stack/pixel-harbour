/**
 * 分享码（sharecode）透传工具（服务端）。
 *
 * 平台网关会对进入应用的**每一个**请求校验 sharecode 查询参数：
 * 缺失时静态资源返回 403，接口返回「链接不完整」拦截页。
 * 因此以下三类地址都必须带上同一个 sharecode：
 *   1. index.html 里的静态资源地址（浏览器加载 JS/CSS 时用）；
 *   2. 服务端生成的绝对地址（地政总署样式、瓦片、sprite、字形）；
 *   3. 前端发出的所有接口请求（见 web/src/lib/share.ts）。
 */
import type { Request } from 'express';

/** 平台分享码字符集：字母、数字、下划线与连字符。 */
const SHARE_CODE_RE = /^[A-Za-z0-9_-]{4,64}$/;

/** 取出当前请求携带的分享码；格式不合法时视为未携带。 */
export function shareCodeOf(req: Request): string {
  const raw = req.query?.sharecode;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') return '';
  const code = value.trim();
  return SHARE_CODE_RE.test(code) ? code : '';
}

/** 拼出可直接附加到 URL 上的查询串；没有分享码时返回空串。 */
export function shareQuery(req: Request): string {
  const code = shareCodeOf(req);
  return code ? `?sharecode=${encodeURIComponent(code)}` : '';
}
