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
// 体验反馈批次 11：P0/P1/P2 修复与新内容的端到端验证
// ============================================================
await goto();
await evalJs('localStorage.clear(); sessionStorage.clear();');
await goto();
await clickSel('.start-screen');
await sleep(400);
await dismissOnboarding();

// ---- 1. 新手工具箱：默认在选岛页可见，折叠/展开，四个页签 ----
const kitExists = await evalJs(`!!document.querySelector('.newcomer-kit')`);
check('选岛页出现新手工具箱', kitExists);
await clickSel('.newcomer-kit__toggle');
const kitTabs = await evalJs(`[...document.querySelectorAll('.newcomer-kit__tabs button')].map(b=>b.textContent.trim())`);
check('工具箱含香港101/术语/费用/情景四页签', kitTabs.length === 4, kitTabs.join('|'));
const hkCards = await evalJs(`document.querySelectorAll('.nk-card').length`);
check('香港101卡片已渲染', hkCards >= 5, `${hkCards} 张`);
// 术语词典
await clickText('术语词典', '.newcomer-kit__tabs button');
const terms = await evalJs(`document.querySelectorAll('.nk-term').length`);
check('术语词典含 IANG/高才通等条目', terms >= 5, `${terms} 条`);
await clickSel('.nk-term__head');
const termDetail = await evalJs(`document.querySelector('.nk-term__detail')?.innerText || ''`);
check('术语点击后展开解释', termDetail.length > 20, termDetail.slice(0, 40));
// 费用总表 + CSV
await clickText('费用总表', '.newcomer-kit__tabs button');
const costRows = await evalJs(`document.querySelectorAll('.nk-cost tbody tr').length`);
check('费用总表有数据行', costRows >= 8, `${costRows} 行`);
const csvBtn = await evalJs(`!![...document.querySelectorAll('.nk-cost button')].find(b=>b.textContent.includes('导出 CSV'))`);
check('费用总表提供导出 CSV 按钮', csvBtn);

// ---- 2. 知乎热榜默认折叠 + 来源标识 ----
const hotCollapsed = await evalJs(`(() => { const e=document.querySelector('.hotbar'); if(!e)return null; return { collapsed: !e.classList.contains('hotbar--open'), hasToggle: !!e.querySelector('.hotbar__toggle'), items: e.querySelectorAll('.hotbar__item').length }; })()`);
check('知乎热榜默认折叠为港口广播', hotCollapsed && hotCollapsed.collapsed && hotCollapsed.hasToggle && hotCollapsed.items === 0, JSON.stringify(hotCollapsed));
await clickSel('.hotbar__toggle');
const hotOpen = await evalJs(`(() => { const e=document.querySelector('.hotbar'); return e && e.classList.contains('hotbar--open') && e.querySelectorAll('.hotbar__item').length > 0; })()`);
check('点击后热榜可展开', hotOpen);

// ---- 3. 时段切换：五档且顶栏颜色确实变化 ----
const dayparts = [];
for (let i = 0; i < 5; i++) {
  await clickSel('.daychip');
  const p = await evalJs(`(() => ({ part: document.body.dataset.daypart, topbar: getComputedStyle(document.querySelector('.topbar')).backgroundColor }))()`);
  dayparts.push(p);
}
check('时段循环覆盖五档', new Set(dayparts.map(d => d.part)).size === 5, dayparts.map(d=>d.part).join(','));
check('顶栏颜色随时段变化', new Set(dayparts.map(d => d.topbar)).size >= 3, [...new Set(dayparts.map(d=>d.topbar))].join('|'));

// ---- 4. 侧边栏关闭按钮 ----
await clickSel('.sidebar-toggle');
const sidebarOpen = await evalJs(`(() => { const e=document.querySelector('.sidebar'); return e && e.classList.contains('sidebar--open') && !!e.querySelector('.sidebar__close'); })()`);
check('侧边栏打开后有面板内关闭按钮', sidebarOpen);
await clickSel('.sidebar__close');
const sidebarClosed = await evalJs(`!document.querySelector('.sidebar')?.classList.contains('sidebar--open')`);
check('面板内关闭按钮可关闭侧边栏', sidebarClosed);

// ---- 5. 清空数据 XP 归零 ----
await evalJs(`localStorage.setItem('pixelharbour:quest:v1', JSON.stringify({xp: 584, collected:['a'], unlocked:[], crafted:false, readIds:[], skins:['classic'], outfits:['classic'], activeSkin:'classic', activeOutfit:'classic', craftCount:0})); true`);
await goto(); await clickSel('.start-screen'); await sleep(300); await dismissOnboarding();
// 批次12：顶栏设置类按钮收进「设置」抽屉，先打开抽屉再点清空
await clickSel('.topbar__settings');
await sleep(200);
await clickText('清空数据', '.btn');
await sleep(300);
await clickText('确认清空', 'button');
await sleep(400);
const xpAfter = await evalJs(`(() => { try { return JSON.parse(localStorage.getItem('pixelharbour:quest:v1')||'{}').xp } catch { return null } })()`);
check('清空数据后 XP 归零', xpAfter === 0, `xp=${xpAfter}`);

// ---- 6. 完成态按 questionId：分支变化不错配 ----
await evalJs(`(() => {
  localStorage.setItem('pixelharbour:quest:v1', JSON.stringify({xp:0,collected:[],unlocked:[],crafted:false,readIds:[],skins:['classic'],outfits:['classic'],activeSkin:'classic',activeOutfit:'classic',craftCount:0}));
  localStorage.setItem('pixelharbour:mirror', JSON.stringify({
    version:1,
    answers:{ common_name:'测试', wk_mode:'fulltime', wk_role:'it', wk_exp:'1-3', wk_edu:'bachelor', wk_lang_canto:'basic', wk_lang_eng:'intermediate' },
    branches:['work'], currentQuestionId:'wk_employer', visited:['common_name','wk_mode'], phase:'questions', updatedAt:new Date().toISOString()
  }));
  return true;
})()`);
await goto(); await clickSel('.start-screen'); await sleep(400); await dismissOnboarding();
const beforeFlags = await evalJs(`(() => { const flags=[...document.querySelectorAll('.walk-progress__flag.is-reached')]; return flags.map(f=>f.getAttribute('aria-label')); })()`);
// 追加学习分支
await clickSel('.topbar__home'); await sleep(300);
await evalJs(`(() => { const nodes=[...document.querySelectorAll('.island-map [class*="island"]')]; return true })()`);
// 直接注入分支变更后的草稿（模拟追加目的），验证完成态仍按 id
await evalJs(`(() => {
  const d=JSON.parse(localStorage.getItem('pixelharbour:mirror'));
  d.branches=['work','study'];
  localStorage.setItem('pixelharbour:mirror', JSON.stringify(d));
  return true;
})()`);
await goto(); await clickSel('.start-screen'); await sleep(500); await dismissOnboarding();
const afterState = await evalJs(`(() => {
  const flags=[...document.querySelectorAll('.walk-progress__flag')];
  const reached=flags.filter(f=>f.classList.contains('is-reached')).map(f=>f.getAttribute('aria-label'));
  const doneItems=[...document.querySelectorAll('.step-item--done')].map(e=>e.textContent.trim());
  const answeredCount = document.querySelector('.walk-progress__count')?.textContent || '';
  return { reached, doneItems, answeredCount, screen: document.querySelector('.screen')?.className || '' };
})()`);
const wrongDone = afterState.reached.filter(a => /阶段|课程类型|雅思|读多久|目标专业/.test(a||''));
check('分支变化后未答题不被误标已完成', wrongDone.length === 0, afterState.reached.slice(0,3).join(' | '));
check('已答工作题仍保持完成态', afterState.reached.length >= 4 && /岗位|经验|学历|粤语/.test(afterState.reached.join(' ')), afterState.answeredCount + ' / ' + afterState.reached.slice(0,4).join(' | '));

// ---- 7. 英文模式：新增文案有译文，无中文残留、无重复占位句 ----
await setLang(3);
await sleep(400);
const enText = await bodyText();
const hasKitEn = /Newcomer toolkit|Harbour radio|HK 101/.test(enText);
check('英文模式：工具箱与港口广播有译文', hasKitEn, enText.slice(0, 80).replace(/\n/g,' '));
const fallbackHits = (enText.match(/See official sources for details\./g) || []).length;
check('英文模式：无重复占位句刷屏', fallbackHits <= 1, `占位句出现 ${fallbackHits} 次`);

console.log(`\n控制台异常数: ${errors.length}`);
const pass = results.filter(r=>r.ok).length;
console.log(`\n通过 ${pass}/${results.length}`);
if (pass !== results.length || errors.length) process.exitCode = 1;
proc.kill();
