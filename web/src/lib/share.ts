/**
 * 分享码（sharecode）透传（前端侧）。
 *
 * 平台网关会校验进入应用的每一个请求的 sharecode 查询参数：
 * 缺失时静态资源返回 403，接口返回「链接不完整」拦截页。
 * 因此前端发出的所有接口请求都必须带上它。
 *
 * 取值来源有两个，任意一个命中即可：
 *   1. 地址栏查询串（分享链接本身就是 ?sharecode=xxx）；
 *   2. 服务端注入的 <meta name="ph-sharecode">（地址栏被平台改写时的兜底）。
 */

/** 从地址栏或注入的 meta 标签里取分享码。 */
export function shareCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    const fromQuery = new URLSearchParams(window.location?.search ?? '').get('sharecode');
    if (fromQuery) return fromQuery.trim();
  } catch {
    // 某些环境（如 file://）下 URLSearchParams 可能不可用，忽略即可
  }
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector('meta[name="ph-sharecode"]');
  return meta?.getAttribute('content')?.trim() ?? '';
}

/** 给 URL 拼上分享码；已经带了或没有分享码时原样返回。 */
export function withShare<T extends string>(url: T): T {
  const code = shareCode();
  if (!code || url.includes('sharecode=')) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}sharecode=${encodeURIComponent(code)}` as T;
}
