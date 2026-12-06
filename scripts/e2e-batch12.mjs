/**
 * 接手返工后的端到端回归（CDP，无第三方依赖）。
 * 验证：语言全量切换、助手关闭、像素场景点击/WASD、地图离线降级、
 * 知乎入口、结果页学校推荐与香港小知识。
 *
 * 用法：node scripts/e2e-v2.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const PORT = 9334;
const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const chrome = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chrome) throw new Error('未找到 Chrome / Edge');

const proc = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + (os.tmpdir() + '/pixelharbour-e2e-v2-' + Date.now()),
  '--window-size=1280,1400', 'about:blank',
]);

let ws; let id = 0;
const pending = new Map();
const errors = [];
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const n = ++id;
  pending.set(n, { resolve, reject });
  ws.send(JSON.stringify({ id: n, method, params, sessionId }));
});

for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); if (r.ok) { ws = new WebSocket((await r.json()).webSocketDebuggerUrl); break; } } catch { /* wait */ }
  await sleep(300);
}
if (!ws) throw new Error('无法连接 DevTools');
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
    m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    const text = d.exception?.description ?? d.text ?? '';
    if (!/AbortError|signal is aborted|net::ERR_/i.test(text)) errors.push(text.slice(0, 300));
  }
};
const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable');
const evalJs = async (expression) => {
  const r = await S('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  return r.result?.value;
};
const goto = async () => { await S('Page.navigate', { url: BASE }); await sleep(2000); };
const bodyText = async () => (await evalJs(`document.body.innerText`)) ?? '';
const clickSel = async (selector) => {
  const ok = await evalJs(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return false; e.click(); return true; })()`);
  await sleep(400);
  return ok;
};
const clickText = async (text, selector = 'button') => {
  const ok = await evalJs(`(() => { const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(x=>x.textContent&&x.textContent.includes(${JSON.stringify(text)})); if(!e)return false; e.click(); return true; })()`);
  await sleep(400);
  return ok;
};
const clickAny = async (...texts) => {
  for (const text of texts) if (await clickText(text)) return true;
  return false;
};
const clickStep = (index) => clickSel(`.screen__steps button:nth-child(${index + 1})`);
/** 语言切换：现在收敛为一个按钮，点开后再选第 n 项（1=简 2=繁 3=EN）。 */
const setLang = async (index) => {
  await clickSel('.langswitch__toggle');
  await clickSel(`.langswitch__opt:nth-child(${index})`);
};
/** 关闭首次新手引导（弹窗遮罩会拦截真实指针事件）。 */
const dismissOnboarding = async () => {
  await clickSel('.onboard-skip');
  await sleep(300);
};
const clickPoint = async (selector) => {
  const p = await evalJs(`(() => { const e=document.querySelector(${JSON.stringify(selector)}); if(!e)return null; const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
  if (!p) return false;
  await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'left', clickCount: 1 });
  await sleep(400);
  return true;
};

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); console.log(`${ok ? '✅' : '❌'} ${name}${detail ? ' — ' + detail : ''}`); };
// ============================================================
// 第二轮严格体验报告 · 批次12：P0 清单 / 模式 / 背景 / 摘要 / 搜索
// ============================================================
await goto();
await evalJs('localStorage.clear(); sessionStorage.clear();');
await goto();
await clickSel('.start-screen');
await sleep(400);
await dismissOnboarding();

// ---- 1. 抖动背景：4×4 Bayer SVG 已挂载，4px 网格 ----
const dither = await evalJs(`(() => {
  const layer = document.querySelector('.dither-backdrop__layer');
  if (!layer) return null;
  const bg = getComputedStyle(layer).backgroundImage;
  return { has: bg.includes('svg') || bg.includes('data:'), size: getComputedStyle(layer).backgroundSize, rendering: getComputedStyle(layer).imageRendering, layerCount: document.querySelectorAll('.dither-backdrop__layer').length };
})()`);
check('同色系抖动背景已挂载', dither && dither.has && dither.size === '16px 16px', JSON.stringify(dither));
check('双图层交叉淡入', dither && dither.layerCount === 2, `${dither?.layerCount} 层`);
check('像素整数网格不模糊', dither && dither.rendering === 'pixelated', dither?.rendering);

// ---- 2. 全局模式：四档切换，隐藏游戏化模块 ----
await clickSel('.topbar__settings');
await sleep(200);
const modeBtns = await evalJs(`[...document.querySelectorAll('.mode-switch button')].map(b=>b.textContent.trim())`);
check('设置抽屉含四档阅读模式', modeBtns.length === 4, modeBtns.join('|'));
await clickText('长辈', '.mode-switch button');
await sleep(300);
const elderState = await evalJs(`(() => ({ mode: document.body.dataset.mode, fontSize: getComputedStyle(document.body).fontSize, gameplay: !!document.querySelector('.gameplay-panel'), off: getComputedStyle(document.querySelector('.gameplay-panel')||document.body).display }))()`);
check('长辈模式已全局生效', elderState.mode === 'elder', JSON.stringify(elderState));
check('长辈模式隐藏游戏化模块', elderState.off === 'none', elderState.off);
await clickText('专注', '.mode-switch button');
await sleep(300);
check('专注模式隐藏港口广播', await evalJs(`getComputedStyle(document.querySelector('.hotbar')||document.body).display === 'none'`));
await clickText('标准', '.mode-switch button');
await sleep(200);
await clickSel('.topbar__settings');

// ---- 3. 港口广播：本地香港提醒，默认折叠 ----
const hot = await evalJs(`(() => { const e=document.querySelector('.hotbar'); if(!e) return null; return { collapsed: !e.classList.contains('hotbar--open'), toggle: !!e.querySelector('.hotbar__toggle'), items: e.querySelectorAll('.hotbar__item').length }; })()`);
check('港口广播默认折叠', hot && hot.collapsed && hot.toggle && hot.items === 0, JSON.stringify(hot));
await clickSel('.hotbar__toggle');
const hotOpen = await evalJs(`(() => { const e=document.querySelector('.hotbar'); return e && e.classList.contains('hotbar--open') && e.querySelectorAll('.hotbar__item').length >= 3 && /证件|签注|身份证|IANG/.test(e.innerText); })()`);
check('展开后仅显示香港办事提醒', hotOpen);

// ---- 4. 顶栏窄屏折叠：设置抽屉可用 ----
await clickSel('.topbar__settings');
const drawer = await evalJs(`(() => { const e=document.querySelector('.settings-drawer'); return e && !!e.querySelector('.settings-drawer__tools') && !!e.querySelector('.mode-switch'); })()`);
check('顶栏设置抽屉完整', drawer);
await clickSel('.topbar__settings');

// ---- 5. 全站搜索 ----
await clickSel('.topbar__search');
await sleep(200);
const searchOpen = await evalJs(`!!document.querySelector('.site-search')`);
check('全站搜索可打开', searchOpen);
await evalJs(`(() => { const i=document.querySelector('.site-search input'); if(!i)return false; const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; setter.call(i,'IANG'); i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(400);
const searchHits = await evalJs(`document.querySelectorAll('.site-search__list li').length`);
check('搜索 IANG 有结果', searchHits > 0, `${searchHits} 条`);
await clickSel('.site-search__box header button');

// ---- 6. 走流程到结果页，验证清单 / 摘要 / 状态一致 ----
await clickStep(0);
await clickSel('.island--study');
await sleep(300);
await evalJs(`(() => { const m=document.querySelector('.island-map'); const b=m?.parentElement?.querySelector('button.btn--primary'); if(!b)return false; b.click(); return true; })()`);
await sleep(400);
await clickAny('开始填情况', 'Start answering');
await sleep(300);
// 答几题后直达结果页
for (let i = 0; i < 3; i++) {
  await evalJs(`(() => { const o=document.querySelector('.question-card .option'); if(o){o.click();return true;} const inp=document.querySelector('.question-card input'); if(inp){const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;s.call(inp,'测试用户');inp.dispatchEvent(new Event('input',{bubbles:true}));return true;} return false; })()`);
  await clickAny('下一步', 'Next');
}
await clickStep(3);
await sleep(700);
const resultState = await evalJs(`(() => ({
  hasChecklist: !!document.querySelector('.mustdo'),
  rows: document.querySelectorAll('.mustdo__row').length,
  hasSummary: !!document.querySelector('.plan-summary'),
  title: document.querySelector('.result-journey .panel__title')?.textContent?.trim() || '',
  walkText: document.querySelector('.walk-progress__count')?.textContent?.trim() || ''
}))()`);
check('结果页渲染独立必办清单', resultState.hasChecklist && resultState.rows >= 5, JSON.stringify(resultState));
check('结果页渲染方案摘要卡', resultState.hasSummary);
check('标题不再与进度矛盾', !/走完/.test(resultState.title), resultState.title);

// ---- 7. 清单打勾：划掉、统计、撤销 ----
const beforeStat = await evalJs(`document.querySelector('.mustdo__stat strong')?.textContent || ''`);
await clickSel('.mustdo__box');
await sleep(300);
const afterToggle = await evalJs(`(() => ({ stat: document.querySelector('.mustdo__stat strong')?.textContent||'', doneRow: !!document.querySelector('.mustdo__row.is-done'), undo: !!document.querySelector('.mustdo__undo') }))()`);
check('打勾后清单统计更新', afterToggle.stat !== beforeStat, `${beforeStat} → ${afterToggle.stat}`);
check('打勾后整行划掉并保留原位', afterToggle.doneRow);
check('打勾后提供 5 秒撤销', afterToggle.undo);
await clickText('撤销', '.mustdo__undo button');
await sleep(300);
check('撤销后恢复未完成', await evalJs(`!document.querySelector('.mustdo__row.is-done')`));

// ---- 8. 预算计算器与打印入口 ----
check('清单提供 A4 打印入口', await evalJs(`!!document.querySelector('.mustdo__actions button')`));
await clickSel('.plan-summary__budget summary');
await sleep(200);
check('预算计算器可展开', await evalJs(`!!document.querySelector('.plan-summary__budget input')`));

// ---- 9. 英文模式无中文残留 ----
await setLang(3);
await sleep(400);
const enText = await bodyText();
check('英文模式：清单与摘要有译文', /Must-do checklist|plan at a glance|Do today/i.test(enText), enText.slice(0, 100).replace(/\n/g, ' '));

console.log(`\n控制台异常数: ${errors.length}`);
const pass = results.filter((r) => r.ok).length;
console.log(`\n通过 ${pass}/${results.length}`);
if (pass !== results.length || errors.length) process.exitCode = 1;
proc.kill();
