/** V3 视觉验证：启动 headless Chrome，走完四屏并截图。 */
import { spawn } from 'node:child_process';
import os from 'node:os';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:9123';
const OUT = process.argv[3] ?? './shots';
const PORT = 9411;

const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].find((p) => existsSync(p));
if (!CHROME) throw new Error('no chrome');

mkdirSync(OUT, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  '--font-render-hinting=none',
  `--remote-debugging-port=${PORT}`,
  '--user-data-dir=' + os.tmpdir() + '/ph-v3-profile',
  '--window-size=1440,1000',
  'about:blank',
]);

let ws;
let id = 0;
const pending = new Map();
const errors = [];

async function connect() {
  for (let i = 0; i < 80; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch {
      await sleep(250);
    }
  }
  throw new Error('no cdp');
}

const wsUrl = await connect();
ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  } else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' | '));
  }
};

const send = (method, params = {}, sessionId) => {
  const i = ++id;
  return new Promise((res, rej) => {
    pending.set(i, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });
};

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable');
await S('Runtime.enable');

const js = async (expr) => {
  const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text + ' ' + (r.exceptionDetails.exception?.description ?? ''));
  return r.result?.value;
};

async function shot(name, fullPage = false) {
  let clip;
  if (fullPage) {
    const h = await js('Math.min(4200, document.documentElement.scrollHeight)');
    await S('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: h, deviceScaleFactor: 1, mobile: false,
    });
    await sleep(400);
  }
  const { data } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(`${OUT}/${name}.png`, Buffer.from(data, 'base64'));
  if (fullPage) {
    await S('Emulation.setDeviceMetricsOverride', {
      width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
    });
  }
  console.log('shot', name);
}

async function load() {
  await S('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false,
  });
  await S('Page.navigate', { url: BASE });
  await sleep(2500);
}

async function clickText(text, sel = 'button') {
  const ok = await js(`(() => {
    const el = [...document.querySelectorAll('${sel}')].find(e => e.textContent.includes(${JSON.stringify(text)}));
    if (!el) return false; el.click(); return true;
  })()`);
  await sleep(500);
  return ok;
}

await load();
await js("try{sessionStorage.removeItem('pixelharbour:started')}catch(e){}");
await S('Page.reload');
await sleep(2000);
await shot('00-start');

await js("document.querySelector('.start-screen')?.click()");
await sleep(1200);
await shot('01-island');
await shot('01-island-full', true);

// 选三座岛
for (const t of ['来港学习', '来港工作', '来港旅游']) {
  await js(`(() => {
    const el = [...document.querySelectorAll('.island')].find(e => e.textContent.includes(${JSON.stringify(t)}));
    el?.click();
  })()`);
  await sleep(350);
}
await shot('02-island-selected');

await clickText('下一步：查看条件矩阵');
await sleep(800);
await shot('03-matrix', true);

await clickText('开始填情况');
if (!(await js("!!document.querySelector('.question-card')"))) {
  await clickText('下一步');
}
await sleep(800);
await shot('04-questions');

// 填名 + 单选题（全选第一个选项，快速走完）
await js(`(() => {
  const inp = document.querySelector('input.field');
  if (inp) { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
    set.call(inp,'阿Ken'); inp.dispatchEvent(new Event('input',{bubbles:true})); }
})()`);
await sleep(300);

for (let step = 0; step < 30; step++) {
  const hasCard = await js("!!document.querySelector('.question-card')");
  if (!hasCard) break;
  await js(`(() => { const o = document.querySelector('.option:not(.option--selected)'); o?.click(); })()`);
  await sleep(120);
  await js(`(() => {
    const b = [...document.querySelectorAll('button')].find(e => e.textContent.includes('下一步') && !e.disabled);
    b?.click();
  })()`);
  await sleep(160);
}
await clickText('生成备忘录');
await sleep(1500);
await shot('05-result', true);
await shot('05-result-top');

// 弹窗：点清空数据，截像素确认框
await clickText('清空数据');
await sleep(600);
await shot('06-modal');
await js("document.querySelector('.modal__foot .btn--ghost')?.click()");
await sleep(400);

// 触发制目的变更弹窗（取消一个已选分支）
await js("document.querySelector('.screen__step')?.click()");
await js(`(() => {
  const b = [...document.querySelectorAll('button')].find(e => e.textContent.includes('导出备份'));
})()`);
console.log('errors:', errors.length ? errors.slice(0, 6) : 'none');

chrome.kill();
process.exit(0);
