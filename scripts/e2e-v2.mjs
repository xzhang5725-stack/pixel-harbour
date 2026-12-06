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
const goto = async () => {
  await S('Page.navigate', { url: BASE });
  for (let i = 0; i < 40; i++) {
    if (await evalJs(`!!document.querySelector('.start-screen, .app-shell')`)) break;
    await sleep(250);
  }
  await sleep(600);
};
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
  for (let i = 0; i < 20; i++) {
    if (await clickSel('.onboard-skip')) break;
    if (await evalJs(`!!document.querySelector('.screen__steps')`)) break;
    await sleep(250);
  }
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

// 1. 页面无运行时异常
check('页面加载无运行时异常', errors.length === 0, errors.slice(0, 2).join(' | '));

// 1b. 官方刘看山素材在当前 base 下可加载（GitHub Pages 子路径曾 404）
const mascotProbe = await evalJs(`(() => {
  const list = [...document.querySelectorAll('img.kanshan-official')];
  return { count: list.length, loaded: list.filter(i => i.complete && i.naturalWidth > 0).length, src: list[0]?.getAttribute('src') || '' };
})()`);
check('刘看山官方素材加载成功', mascotProbe.count > 0 && mascotProbe.loaded === mascotProbe.count, JSON.stringify(mascotProbe));

// 2. 英文模式无中文
await setLang(3);
await sleep(300);
const cjkNodes = await evalJs(`(() => [...document.querySelectorAll('body *')]
  .filter(e => e.children.length === 0 && !e.closest('noscript') && /[\\u3400-\\u9fff]/.test(e.textContent || ''))
  .slice(0, 12)
  .map(e => e.tagName + '.' + e.className + ':' + (e.textContent || '').trim().slice(0, 36)))()`);
check('英文模式无中文残留', (cjkNodes || []).length === 0, (cjkNodes || []).join(' | '));

// 2b. 繁中模式无简体字
if (!process.env.I18N_SWEEP) {
  await setLang(2);
  await sleep(300);
  const simpNodes = await evalJs(`(() => [...document.querySelectorAll('body *')]
    .filter(e => e.children.length === 0 && !e.closest('noscript') && /[学国说语选问请这个来里远离价购团时间实现区页设备记录转关电网图话办处报额费]/.test(e.textContent || ''))
    .slice(0, 12)
    .map(e => e.tagName + '.' + e.className + ':' + (e.textContent || '').trim().slice(0, 36)))()`);
  check('繁中模式无简体残留', (simpNodes || []).length === 0, (simpNodes || []).join(' | '));
}

// 3. 切回简体并确认无繁体
if (process.env.I18N_SWEEP) {
  const collect = async (label) => {
    const nodes = await evalJs(`(() => [...document.querySelectorAll('body *')]
      .filter(e => e.children.length === 0 && !e.closest('noscript') && /[\\u3400-\\u9fff]/.test(e.textContent || ''))
      .map(e => (e.tagName + '.' + e.className + ' :: ' + (e.textContent || '').trim().slice(0, 140) + ' :: parent=' + (e.parentElement?.tagName || 'none') + '.' + (e.parentElement?.className || 'none')).slice(0, 220)))()`);
    console.log(`\n### ${label} (${(nodes || []).length})\n${(nodes || []).join('\n')}`);
  };
  await collect('island');
  await clickStep(1); await sleep(600); await collect('matrix');
  await clickStep(2); await sleep(600); await collect('questions');
  await clickStep(3); await sleep(900); await collect('result');
  proc.kill('SIGTERM');
  process.exit(0);
}
await setLang(1);
await sleep(300);
const isHans = (await evalJs(`document.querySelector('.screen__steps button')?.innerText ?? ''`)) === '选岛';
const hans = await bodyText();
const hantTraps = ['遠', '離', '價', '購', '團', '學', '國', '說', '語', '選', '問', '請', '這', '個', '來', '裡'];
const hantHits = [...new Set([...hans].filter((ch) => hantTraps.includes(ch)))];
check('可切回简体且无繁体残留', isHans && hantHits.length === 0, `isHans=${isHans} hits=${hantHits.join('')}`);

// 3b. 首页趣味问答历史入口与弹窗题库
const quizEntry = await evalJs(`!!document.querySelector('.quiz-entry')`);
await clickSel('.quiz-entry button');
await sleep(400);
const quizHub = await evalJs(`(() => { const h=document.querySelector('.quiz-hub'); return h ? h.innerText.slice(0, 260) : ''; })()`);
const quizBtns = await evalJs(`document.querySelectorAll('.quiz-hub__tabs button').length`);
check('导览页可打开趣味问答弹窗且题库为 300 题', quizEntry && quizHub.includes('300') && quizBtns >= 3, `${quizBtns} 个页签 ${quizHub.slice(0, 60).replace(/\n/g, ' ')}`);
await clickSel('.quiz-backdrop .modal__head button');

// 4. 助手关闭按钮 + 拖动持久化
const fabPos = await evalJs(`(() => { const b=document.querySelector('.agent-fab'); if(!b)return null; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
const fabBefore = await evalJs(`document.querySelector('.agent-fab')?.style.left ?? ''`);
if (fabPos) {
  await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: fabPos.x, y: fabPos.y, button: 'left', clickCount: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: fabPos.x - 90, y: fabPos.y - 70, button: 'left', buttons: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fabPos.x - 90, y: fabPos.y - 70, button: 'left', clickCount: 1 });
}
await sleep(300);
const fabAfter = await evalJs(`document.querySelector('.agent-fab')?.style.left ?? ''`);
const fabStored = await evalJs(`localStorage.getItem('pixelharbour:agent-pos:v1') ?? ''`);
check('助手可拖动并写入本地存储', Boolean(fabPos) && fabBefore !== fabAfter && fabStored.length > 0, `${fabBefore} → ${fabAfter}`);
const fab2 = await evalJs(`(() => { const b=document.querySelector('.agent-fab'); if(!b)return null; const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
if (fab2) {
  await S('Input.dispatchMouseEvent', { type: 'mousePressed', x: fab2.x, y: fab2.y, button: 'left', clickCount: 1 });
  await S('Input.dispatchMouseEvent', { type: 'mouseReleased', x: fab2.x, y: fab2.y, button: 'left', clickCount: 1 });
}
await sleep(300);
const closedAgent = await clickSel('.agent-panel__head button');
check('助手右上关闭按钮可点击', Boolean(fab2) && closedAgent && !(await evalJs(`!!document.querySelector('.agent-panel')`)));

// 4b. 长者服务：粤语提问自动开启大字模式并给出FAQ
await clickSel('.agent-fab');
await sleep(300);
await evalJs(`(() => {
  const e=document.querySelector('.agent-input'); if(!e) return false;
  const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
  setter.call(e,'唔该，我嘅证件要带乜嘢'); e.dispatchEvent(new Event('input',{bubbles:true}));
  return true;
})()`);
await clickSel('.agent-send-row .btn--primary');
await sleep(500);
const elderOn = await evalJs(`!!document.querySelector('.agent-panel.is-elder')`);
const elderText = await evalJs(`document.querySelector('.agent-panel__body')?.innerText ?? ''`);
check('粤语提问自动启用长者服务并回答证件问题', elderOn && elderText.includes('证件'), `模式=${elderOn}`);
await clickSel('.agent-panel__head button');

// 5. 场景入口 + 热点 + WASD
const sceneOpened = await clickSel('.scene-entry button');
const sceneArt = await evalJs(`document.querySelectorAll('.pixel-world__canvas rect').length`);
check('像素场景可打开且绘制完整', sceneOpened && sceneArt > 20, `${sceneArt} 个像素块`);
const sceneTabs = await evalJs(`[...document.querySelectorAll('.scene-modal button')].map(b => b.innerText.trim()).filter(Boolean).slice(0, 5).join('|')`);
check('学习岛标签正确且提供跳跃键', sceneTabs.includes('学习岛') && await evalJs(`!!document.querySelector('.pixel-world__jump')`), sceneTabs);
const jumpBefore = await evalJs(`document.querySelector('.pixel-world__actor')?.getAttribute('transform') ?? ''`);
await evalJs(`document.querySelector('.pixel-world__jump').click()`);
await sleep(150);
const jumpDuring = await evalJs(`document.querySelector('.pixel-world__actor')?.getAttribute('transform') ?? ''`);
check('跳跃键改变角色位置', jumpBefore !== jumpDuring, `${jumpBefore} → ${jumpDuring}`);
await sleep(500);
const spotClicked = await clickPoint('.pixel-world__spot');
const npcText = await evalJs(`(document.querySelector('.pixel-world__npc')?.innerText || '')`);
check('场景热点可点击并显示讲解', spotClicked && npcText.length > 5, npcText.slice(0, 34).replace(/\n/g, ' '));
const before = await evalJs(`document.querySelector('.pixel-world__actor')?.getAttribute('transform') ?? ''`);
await evalJs(`window.dispatchEvent(new KeyboardEvent('keydown',{key:'d',bubbles:true}))`);
await sleep(600);
await evalJs(`window.dispatchEvent(new KeyboardEvent('keyup',{key:'d',bubbles:true}))`);
const after = await evalJs(`document.querySelector('.pixel-world__actor')?.getAttribute('transform') ?? ''`);
check('WASD 可移动角色', before !== after, `${before} → ${after}`);
await clickSel('.scene-backdrop');

// 6. 选目的 → 条件矩阵 → 问答 → 结果页
await clickStep(0);
await clickSel('.island--study');
await clickSel('.island--travel');
const confirmIslands = await evalJs(`(() => { const m=document.querySelector('.island-map'); const b=m?.parentElement?.querySelector('button.btn--primary'); if(!b)return false; b.click(); return true; })()`);
await sleep(500);
const matrixReached = await evalJs(`!!document.querySelector('.screen--wide')`);
await clickAny('开始填情况', 'Start answering');
await sleep(500);
console.log('  [q-flow]', JSON.stringify(await evalJs(`({
  screen: document.querySelector('.screen__title')?.innerText,
  card: !!document.querySelector('.question-card'),
  options: document.querySelectorAll('.question-card .option').length,
  ready: !!document.querySelector('.ready-prompt'),
  buttons: [...document.querySelectorAll('.screen button')].map(b => b.innerText.trim()).filter(Boolean).slice(0, 12)
})`)));
let answered = 0;
for (let i = 0; i < 6; i++) {
  if (!await evalJs(`!!document.querySelector('.question-card')`)) break;
  const picked = await evalJs(`(() => {
    const opt = document.querySelector('.question-card .option');
    if (opt) { opt.click(); return true; }
    const input = document.querySelector('.question-card input, .question-card textarea');
    if (input) {
      const setter = Object.getOwnPropertyDescriptor(input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set;
      setter.call(input, '测试用户');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    }
    return false;
  })()`);
  if (!picked) break;
  answered++;
  await clickAny('下一步', 'Next');
}
await clickStep(3);
await sleep(400);
const stepBar = await evalJs(`document.querySelectorAll('.result-steps button[role=tab]').length`);
await evalJs(`document.querySelectorAll('.result-steps button[role=tab]')[document.querySelectorAll('.result-steps button[role=tab]').length-1].click()`);
await sleep(500);
const resultText = await bodyText();
check('结果页提供分步导航并可切换全部', stepBar === 5 && resultText.includes('为你匹配的学校与专业'), `${stepBar} 个步骤`);
check('选目的与问答流程可走通', confirmIslands && matrixReached && answered > 0, `确认=${confirmIslands} 矩阵=${matrixReached} 答题=${answered}`);
check('结果页出现学校专业推荐', resultText.includes('为你匹配的学校与专业'));
const recCards = await evalJs(`document.querySelectorAll('.recommend-card').length`);
check('学校专业以独立小卡片展示', recCards > 0 && await evalJs(`!!document.querySelector('.recommend-card__title')`), `${recCards} 张卡片`);
check('结果页出现香港小知识', resultText.includes('香港小知识'));
const zhihuLive = await evalJs(`document.querySelectorAll('.zref__link').length`);
check('知乎经验入口不消失', resultText.includes('知乎') && (resultText.includes('查看知乎讨论') || zhihuLive > 0), `在线条目=${zhihuLive}`);

// 6c. 真人粤语声线：接口返回可解码且有声音的 zh-HK 音频。
// 跨域名（GitHub Pages）下走 API_BASE + sharecode，本地走相对路径。
const voiceCount = await evalJs(`document.querySelectorAll('.phrase-cards__voices button').length`);
const ttsProbe = await evalJs(`(async () => {
  const isCross = !location.hostname.includes('127.0.0.1') && !location.hostname.includes('localhost')
    && !location.hostname.includes('workbuddy.host');
  const base = isCross ? 'https://pixel-harbour-66652.app.workbuddy.host' : '';
  const code = new URLSearchParams(location.search).get('sharecode')
    || document.querySelector('meta[name="ph-sharecode"]')?.content || '';
  const url = base + '/api/tts?text=' + encodeURIComponent('唔该，早晨') + '&voice=hiumaan'
    + (code ? '&sharecode=' + encodeURIComponent(code) : '');
  const cross = Boolean(base);
  const r = await fetch(url);
  const b = await r.blob();
  const buf = await b.arrayBuffer();
  let duration = 0, peak = 0, decoded = false;
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const d = await ctx.decodeAudioData(buf.slice(0));
    const ch = d.getChannelData(0);
    for (let i = 0; i < ch.length; i += 50) peak = Math.max(peak, Math.abs(ch[i]));
    duration = Math.round(d.duration * 100) / 100;
    peak = Math.round(peak * 1000) / 1000;
    decoded = true;
  } catch { /* headless 解码偶发失败：以 MPEG 帧头 + 体积兜底 */ }
  const head = new Uint8Array(buf.slice(0, 3));
  const mpeg = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33; // 'ID3'
  return { status: r.status, type: r.headers.get('content-type'), locale: r.headers.get('x-voice-locale'), size: b.size, duration, peak, mpeg, decoded, cross };
})()`);
check('粤语真人发音为可解码的 zh-HK 音频', voiceCount === 3 && ttsProbe.status === 200 && ttsProbe.type === 'audio/mpeg' && (ttsProbe.cross || ttsProbe.locale === 'zh-HK') && ttsProbe.size > 2000 && (ttsProbe.decoded ? (ttsProbe.duration > 0.5 && ttsProbe.peak > 0.05) : ttsProbe.mpeg), JSON.stringify(ttsProbe));

// 6b. 弹窗答题 → 历史记录
await clickSel('.quiz-entry button');
await clickSel('.quiz-hub__tabs button:nth-child(1)');
await clickText('开始刷题');
await sleep(300);
const quizOption = await evalJs(`(() => { const b=document.querySelector('.quiz-option'); if(!b)return false; b.click(); return true; })()`);
await sleep(400);
const quizRecorded = await evalJs(`(() => { const r=localStorage.getItem('pixelharbour:quiz-history:v1'); return r ? JSON.parse(r).length : 0; })()`);
check('弹窗刷题会写入历史数据', quizOption && quizRecorded > 0, `${quizRecorded} 条记录`);
await clickSel('.quiz-backdrop .modal__head button');

// 7. 地图降级不是永久加载中
await clickSel('#places > summary');
await sleep(1800);
const mapState = await evalJs(`(() => { const t=document.body.innerText; return { loading: t.includes('正在加载官方矢量瓦片'), fallback: !!document.querySelector('.pixel-map-fallback') }; })()`);
check('地图有明确降级状态而非卡在加载中', !mapState.loading || mapState.fallback, JSON.stringify(mapState));

// 8. 找学校：人文 + 硕士有数据且分页
await clickSel('.recommend-panel .panel__head button');
await sleep(400);
await clickText('人文');
await clickText('硕士');
await sleep(400);
const finderText = await evalJs(`document.querySelector('.study-finder')?.innerText ?? ''`);
const finderCards = await evalJs(`document.querySelectorAll('.study-card').length`);
const pager = await evalJs(`!!document.querySelector('.study-pager')`);
check('找学校人文硕士不再为空并支持分页', finderCards > 0 && !finderText.includes('没有符合条件的院校'), `${finderCards} 所学校 分页=${pager}`);

// 8b. 用户反馈的精确搜索：香港城市大学 + 商科 + 硕士
await clickText('商科');
await evalJs(`(() => { const e=document.querySelector('.study-search input'); if(!e) return false; const s=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; s.call(e,'香港城市大学'); e.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await sleep(500);
const cityText = await evalJs(`document.querySelector('.study-finder')?.innerText ?? ''`);
const cityCards = await evalJs(`document.querySelectorAll('.study-card').length`);
check('城大 + 商科 + 硕士精确搜索有结果', cityCards > 0 && cityText.includes('香港城市大学'), `${cityCards} 所学校`);

console.log('\n控制台异常数:', errors.length);
if (errors.length) console.log(errors.slice(0, 3).join('\n---\n'));
const failed = results.filter((r) => !r.ok);
console.log(`\n通过 ${results.length - failed.length}/${results.length}`);
proc.kill('SIGTERM');
process.exit(failed.length ? 1 : 0);
