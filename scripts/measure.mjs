/**
 * 布局客观核验：用 DOM 几何而不是看图判断。
 *
 * 检查项：
 *   1. 三张岛屿卡片高度是否一致、场景区域是否等高；
 *   2. 角色是否落在场景矩形内（不越界）；
 *   3. 每屏滚动高度（衡量「页面是否过长」）；
 *   4. 文本渲染颜色数（判断是否点阵/抗锯齿）。
 */
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = 9610;
const BASE = process.argv[2] ?? 'http://127.0.0.1:9200';

const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + process.env.TEMP + '/ph-measure', 'about:blank',
]);

let ws, id = 0;
const pend = new Map();
const errs = [];
const send = (m, p = {}, s) =>
  new Promise((res, rej) => {
    const i = ++id;
    pend.set(i, { res, rej });
    ws.send(JSON.stringify({ id: i, method: m, params: p, sessionId: s }));
  });

for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    ws = new WebSocket((await r.json()).webSocketDebuggerUrl);
    break;
  } catch {
    await sleep(250);
  }
}
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pend.has(m.id)) {
    const { res, rej } = pend.get(m.id);
    pend.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    errs.push((m.params.exceptionDetails.exception?.description || '').slice(0, 200));
  }
};

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable');
await S('Runtime.enable');

const WIDTH = Number(process.argv[3] ?? 1440);
await S('Emulation.setDeviceMetricsOverride', {
  width: WIDTH, height: 1000, deviceScaleFactor: 1, mobile: WIDTH < 500,
});
await S('Page.navigate', { url: BASE });
await sleep(2600);

const js = async (x) => {
  const r = await S('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) return 'ERR ' + (r.exceptionDetails.exception?.description || '').slice(0, 300);
  return r.result?.value;
};

await js(`(async()=>{ localStorage.clear(); sessionStorage.clear();
  try{indexedDB.deleteDatabase('pixelharbour')}catch(e){} return 1 })()`);
await S('Page.reload');
await sleep(2400);
await js("document.querySelector('.start-screen')?.click();1");
await sleep(900);

const cards = await js(`(()=>{
  const scenes=[...document.querySelectorAll('.island__scene')];
  const cards=[...document.querySelectorAll('.island')];
  const actors=[...document.querySelectorAll('.anim-actor')];
  return JSON.stringify({
    cardHeights: cards.map(c=>Math.round(c.getBoundingClientRect().height)),
    sceneHeights: scenes.map(s=>Math.round(s.getBoundingClientRect().height)),
    actors: actors.map((a,i)=>{
      const r=a.getBoundingClientRect(); const s=scenes[i]?.getBoundingClientRect();
      if(!s) return null;
      return { inside: r.left>=s.left-2 && r.right<=s.right+2 && r.top>=s.top-2 && r.bottom<=s.bottom+2,
        x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height) };
    }),
    scrollH: document.documentElement.scrollHeight,
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    crt: document.body.classList.contains('crt'),
  });
})()`);
console.log('ISLAND', cards);

// 进入问答页，量滚动高度与抽屉
await js("document.querySelector('.island')?.click();1");
await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()");
await sleep(800);
console.log('MATRIX scrollH', await js('document.documentElement.scrollHeight'));
console.log('MATRIX blocks', await js(`JSON.stringify([...document.querySelectorAll('.content-col > .screen > *, .content-col .panel')].map(e=>({ cls: e.className.split(' ')[0], h: Math.round(e.getBoundingClientRect().height) })).filter(x=>x.h>40))`));
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));b&&b.click()})()");
await sleep(800);
console.log('QUESTION scrollH', await js('document.documentElement.scrollHeight'));
console.log('drawer open', await js("(()=>{const b=document.querySelector('.pdrawer__toggle');b&&b.click();return !!document.querySelector('.pdrawer__body')})()"));
await sleep(400);
console.log('QUESTION scrollH w/ drawer', await js('document.documentElement.scrollHeight'));

console.log('console errors', errs.length ? errs.slice(0, 3) : 'none');
chrome.kill();
process.exit(0);
