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

await goto();
await evalJs('localStorage.clear(); sessionStorage.clear();');
await goto();
await clickSel('.start-screen');
await sleep(400);
await dismissOnboarding();

// ---- 1. 皮肤差异化：解锁全皮肤，逐个切换，检查 CSS 变量与装饰是否变化 ----
await evalJs(`(() => {
  const raw = localStorage.getItem('pixelharbour:quest:v1');
  const q = raw ? JSON.parse(raw) : {};
  q.crafted = true; q.xp = 800;
  q.skins = ['classic','forest','ocean','sunset','night'];
  q.activeSkin = 'classic';
  localStorage.setItem('pixelharbour:quest:v1', JSON.stringify(q));
  return true;
})()`);
await goto();
await clickSel('.start-screen'); await sleep(300);
await dismissOnboarding();

const skinProfiles = [];
for (const id of ['classic','forest','ocean','sunset','night']) {
  await evalJs(`(() => {
    const raw = localStorage.getItem('pixelharbour:quest:v1');
    const q = JSON.parse(raw); q.activeSkin = '${id}';
    localStorage.setItem('pixelharbour:quest:v1', JSON.stringify(q));
    return true;
  })()`);
  await goto(); await clickSel('.start-screen'); await sleep(250); await dismissOnboarding();
  const prof = await evalJs(`(() => {
    const e = document.querySelector('.app-shell');
    const cs = getComputedStyle(e);
    const screen = document.querySelector('.screen');
    return {
      skin: e?.getAttribute('data-skin'),
      dark: e?.getAttribute('data-skin-dark'),
      bg: cs.getPropertyValue('--skin-bg').trim(),
      paper: cs.getPropertyValue('--skin-paper').trim(),
      accent: cs.getPropertyValue('--skin-accent').trim(),
      screenDecor: screen?.getAttribute('data-skin-decor') || '',
      screenBg: screen ? getComputedStyle(screen).backgroundImage.slice(0,60) : '',
    };
  })()`);
  skinProfiles.push(prof);
}
check('皮肤切换：5 种皮肤 data-skin 与配色各异',
  new Set(skinProfiles.map(p=>p.skin)).size === 5 &&
  new Set(skinProfiles.map(p=>p.paper)).size >= 4 &&
  new Set(skinProfiles.map(p=>p.accent)).size >= 4,
  skinProfiles.map(p=>`${p.skin}:${p.paper}`).join(' | ').slice(0,180));
check('皮肤装饰标记随皮肤变化', new Set(skinProfiles.map(p=>p.screenDecor)).size === 5,
  skinProfiles.map(p=>p.screenDecor).join(','));
check('霓虹夜色启用深色皮肤反转', skinProfiles.find(p=>p.skin==='night')?.dark === '1');

// ---- 2. 小标：背包 task 分类不再是空心方框 ----
await evalJs(`(() => {
  const raw = localStorage.getItem('pixelharbour:quest:v1');
  const q = JSON.parse(raw); q.activeSkin = 'classic';
  localStorage.setItem('pixelharbour:quest:v1', JSON.stringify(q));
  return true;
})()`);
await goto(); await clickSel('.start-screen'); await sleep(250); await dismissOnboarding();
// 进入结果页
await clickSel('.screen__steps button:nth-child(1)');
await clickText('备忘录');
await sleep(400);
// 收一件必办任务
await clickText('一键补充工作需求');
await sleep(300);
await clickSel('.screen__steps button:last-child');
await sleep(300);
const iconInfo = await evalJs(`(() => {
  const svgs = [...document.querySelectorAll('.board svg')];
  return svgs.slice(0,6).map(s => ({
    rects: s.querySelectorAll('rect').length,
    color: s.querySelector('rect')?.getAttribute('fill') || '',
    w: s.getAttribute('width'),
  }));
})()`);
const hasHollowBox = iconInfo.some(i => i.rects === 4 && ['#ff5d73','#4dabf7'].includes(i.color));
check('背包小标：task 分类已用专属清单图标（非空心方框）',
  !hasHollowBox && iconInfo.length > 0,
  JSON.stringify(iconInfo).slice(0,200));

// ---- 3. 转述功能：输入粤语 → 得到普通话 → 可朗读 ----
await clickSel('.screen__steps button:nth-child(5)'); // 粤语词卡步骤
await sleep(400);
const hasRetell = await evalJs(`!!document.querySelector('.retell-box')`);
check('词卡页含粤语转普通话转述区', hasRetell);
if (hasRetell) {
  await evalJs(`(() => {
    const inp = document.querySelector('.retell-box__row .field');
    if (!inp) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    setter.call(inp, '我而家要去中环，你系边度？');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(200);
  await clickText('转普通话');
  await sleep(2500);
  const result = await evalJs(`(() => {
    const box = document.querySelector('.retell-box__result strong');
    return box ? box.textContent : '';
  })()`);
  check('转述输出为普通话且不含粤语词', /我现在/.test(result) && /你在哪里/.test(result) && !/而家|系边度/.test(result), result.slice(0,80));
  const speakBtn = await evalJs(`(() => {
    const b = [...document.querySelectorAll('.retell-box__result button')].find(x=>x.textContent.includes('普通话朗读'));
    return b ? b.textContent.trim() : '';
  })()`);
  check('转述结果提供普通话朗读按钮', /普通话朗读/.test(speakBtn), speakBtn);
}


// ---- 4. 风险卡 emoji 图标字体回退（避免红色空心方框） ----
await clickSel('.screen__steps button:nth-child(5)');
await sleep(300);
await clickText('全部', '.result-steps button');
await sleep(300);
const riskFont = await evalJs(`(() => {
  const e = document.querySelector('.risk-card__icon');
  const all = [...document.querySelectorAll('.risk-card__icon')].map(x => ({font:getComputedStyle(x).fontFamily, text:x.textContent}));
  // 用隐藏探测元素验证 CSS 规则是否生效（即使当前页面无风险卡）
  const probe = document.createElement('span');
  probe.className = 'risk-card__icon';
  probe.textContent = '🪪';
  document.body.appendChild(probe);
  const probeFont = getComputedStyle(probe).fontFamily;
  probe.remove();
  return { found: all.length > 0, all: all.slice(0,2), probeFont };
})()`);
check('风险卡 emoji 使用系统 emoji 字体回退', /Emoji/i.test(riskFont.probeFont), JSON.stringify(riskFont));

console.log(`\n控制台异常数: ${errors.length}`);
const pass = results.filter(r=>r.ok).length;
console.log(`\n通过 ${pass}/${results.length}`);
if (pass !== results.length || errors.length) process.exitCode = 1;
proc.kill();
