/**
 * 必办清单的独立 A4 打印视图。
 *
 * 报告要求：打印样式固定、不依赖屏幕布局；隐藏导航与按钮，保留方框；
 * 已完成项划线打勾，未完成项方框空白。这里打开一个新窗口写入纯 HTML，
 * 避免屏幕端 CSS 影响打印结果。
 */
import type { MustDoItem, MustDoState } from './checklist';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c] ?? c));

export function printChecklist(items: MustDoItem[], state: MustDoState): void {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=820,height=1000');
  if (!win) return;
  const done = Object.keys(state.done);
  const rows = items.map((item) => {
    const isDone = done.includes(item.id);
    const at = state.done[item.id] ?? '';
    return `<li class="row ${isDone ? 'done' : ''}">
      <span class="box">${isDone ? '✓' : ''}</span>
      <span class="main"><strong>${esc(item.title)}</strong>
      <span class="meta">${esc([item.deadline, item.duration, item.note].filter(Boolean).join(' · '))}</span>
      ${item.officialUrl ? `<span class="url">${esc(item.officialUrl)}</span>` : ''}
      ${at ? `<span class="at">完成于 ${esc(at)}</span>` : ''}</span>
    </li>`;
  }).join('');

  win.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>像素港 · 必办清单</title>
<style>
@page { size: A4; margin: 16mm; }
body { font-family: "Microsoft YaHei", "PingFang SC", system-ui, sans-serif; color:#1b1b22; margin:0; }
h1 { font-size: 20px; margin:0 0 4px; }
.sub { font-size: 12px; color:#555; margin-bottom:14px; }
ul { list-style:none; padding:0; margin:0; }
.row { display:flex; gap:12px; align-items:flex-start; border-bottom:1px solid #ccc; padding:10px 0; break-inside:avoid; }
.row.done strong { text-decoration: line-through; opacity:.6; }
.box { flex:none; width:22px; height:22px; border:2px solid #333; display:flex; align-items:center; justify-content:center; font-weight:bold; }
.main strong { font-size:14px; }
.meta, .url, .at { display:block; font-size:11px; color:#555; margin-top:2px; word-break:break-all; }
.foot { margin-top:18px; font-size:11px; color:#555; border-top:1px solid #ccc; padding-top:8px; }
@media print { .noprint{display:none} }
</style></head><body>
<h1>像素港 · 必办清单</h1>
<div class="sub">已完成 ${done.filter((id) => items.some((i) => i.id === id)).length} / ${items.length} · 打印于 ${new Date().toLocaleString('zh-CN')} · 办理要求以香港入境事务处及相关机构最新公告为准</div>
<ul>${rows}</ul>
<div class="foot">本清单由像素港 PixelHarbour 自动整理，仅作导航与准备参考，不构成法律或专业建议。</div>
</body></html>`);
  win.document.close();
  window.setTimeout(() => { win.focus(); win.print(); }, 200);
}
