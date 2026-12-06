/**
 * 端到端交互验证脚本（Chrome DevTools Protocol，无第三方依赖）。
 *
 * 用途：验证真实浏览器中的交互流程 —— 选岛 → 矩阵 → 问答 → 备忘录，
 * 并在每一步截图。开发辅助脚本，不参与生产构建。
 *
 * 用法：node scripts/e2e-check.mjs [baseUrl]
 */
import { spawn } from 'node:child_process';
import os from 'node:os';

import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';

const BASE = process.argv[2] ?? 'http://127.0.0.1:8787';
const OUT = new URL('../docs/e2e/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PORT = 9333;

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (existsSync(c)) return c;
  }
  throw new Error('未找到 Chrome / Edge');
}

const chrome = spawn(findChrome(), [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`,
  // 浏览器 profile 放到系统临时目录：
  // 放项目内会残留 ~70MB 的缓存文件，显著撑大部署包（曾导致上传失败）。
  '--user-data-dir=' + (os.tmpdir() + '/pixelharbour-e2e-profile'),
  '--window-size=1280,1400',
  'about:blank',
]);

let ws;
let msgId = 0;
const pending = new Map();
const consoleErrors = [];

function send(method, params = {}, sessionId) {
  const id = ++msgId;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      const info = await res.json();
      return info.webSocketDebuggerUrl;
    } catch {
      await sleep(300);
    }
  }
  throw new Error('无法连接 Chrome DevTools');
}

const wsUrl = await connect();
ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(JSON.stringify(msg.error)));
    else resolve(msg.result);
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    const parts = msg.params.args.map((a) => {
      if (a.value !== undefined) return String(a.value);
      if (a.description) return a.description;
      if (a.preview) {
        return (
          a.preview.description ?? `${a.preview.type} ${JSON.stringify(a.preview.properties ?? {})}`
        );
      }
      return a.type;
    });
    consoleErrors.push(parts.join(' | '));
  } else if (msg.method === 'Runtime.exceptionThrown') {
    const d = msg.params.exceptionDetails;
    const text = d.exception?.description ?? d.text ?? '';
    // 切换底图时浏览器会主动中断上一张地图的未完成请求（MapLibre 内部 _remove），
    // 这属于正常的中断而非缺陷，不计入控制台错误。
    if (/AbortError|signal is aborted/i.test(text)) return;
    consoleErrors.push(
      text +
        '\n    at ' +
        (d.stackTrace?.callFrames?.[0]?.url ?? '') +
        ':' +
        (d.stackTrace?.callFrames?.[0]?.lineNumber ?? ''),
    );
  }
};

const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);

await S('Page.enable');
await S('Runtime.enable');
await S('Network.enable');

async function goto(url) {
  await S('Page.navigate', { url });
  await sleep(1800);
}

async function evalJs(expression) {
  const r = await S('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return r.result?.value;
}

async function clickByText(text, tag = 'button') {
  const ok = await evalJs(`(() => {
    const els = [...document.querySelectorAll('${tag}')];
    const el = els.find(e => e.textContent && e.textContent.includes(${JSON.stringify(text)}));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  await sleep(700);
  return ok;
}

async function clickSelector(selector) {
  const ok = await evalJs(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    el.click();
    return true;
  })()`);
  await sleep(700);
  return ok;
}

/** 点击侧边栏中包含指定文字的步骤项。 */
async function clickStep(text) {
  const ok = await evalJs(`(() => {
    const els = [...document.querySelectorAll('.step-item')];
    const el = els.find(e => e.textContent && e.textContent.includes(${JSON.stringify(text)}));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  await sleep(600);
  return ok;
}

/** 点击当前问题卡片中的某个选项。 */
async function clickOption(text) {
  const ok = await evalJs(`(() => {
    const els = [...document.querySelectorAll('.question-card .option')];
    const el = els.find(e => e.textContent && e.textContent.includes(${JSON.stringify(text)}));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  await sleep(600);
  return ok;
}

/** 当前题目标题 */
async function currentTitle() {
  return (await evalJs(`document.querySelector('.question-card__title')?.textContent ?? ''`)) ?? '';
}

async function shot(name) {
  const { data } = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(OUT + name + '.png', Buffer.from(data, 'base64'));
  console.log('  📸', name + '.png');
}

async function text() {
  return (await evalJs('document.body.innerText')) ?? '';
}

mkdirSync(OUT, { recursive: true });
console.log('▶ E2E 验证目标:', BASE);

const results = [];
function check(name, pass, extra = '') {
  results.push({ name, pass, extra });
  console.log(`  ${pass ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`);
}

// ---------- 0. 清理上一次运行的本地数据 ----------
await goto(BASE);
await evalJs(`(async () => {
  try { localStorage.clear(); } catch {}
  try {
    if (window.indexedDB) {
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase('pixelharbour');
        req.onsuccess = req.onerror = req.onblocked = () => resolve();
      });
    }
  } catch {}
  return true;
})()`);
await sleep(500);
await goto(BASE);
await sleep(800);

// ---------- 1. 首页 ----------
let body = await text();
check('首页渲染', body.includes('像素港') && body.includes('选择你的目的'));
check('三个主岛屿都在', body.includes('来港学习') && body.includes('来港工作') && body.includes('来港旅游'));
check('吉祥物标注待授权替换', body.includes('待授权替换'));
await shot('01-island');

// ---------- 2. 多选 + 进入矩阵 ----------
await clickSelector('.island--study');
await clickSelector('.island--travel');
body = await text();
check('多选后显示已选 2 / 3', body.includes('已选 2 / 3'));
check('已选择徽标出现', body.includes('已选择'));

await clickByText('下一步：查看条件矩阵');
body = await text();
check('进入需求条件矩阵', body.includes('需求 — 所需条件') || body.includes('需求 — 所需条件 · 一一对应矩阵'));
check('矩阵含三大分支', body.includes('来港学习') && body.includes('来港工作') && body.includes('来港旅游'));
await shot('02-matrix');

// ---------- 3. 港校链接 ----------
body = await text();
check('矩阵页展示港校官方链接', body.includes('港校官方招生链接'));
const hkuLink = await evalJs(`!!document.querySelector('a[href="https://admissions.hku.hk/"]')`);
const lnLink = await evalJs(`!!document.querySelector('a[href="https://www.ln.edu.hk/admissions"]')`);
check('港大链接正确', hkuLink);
check('岭南大学使用 ln.edu.hk（非 lingnan.edu.hk）', lnLink);

// ---------- 4. 进入问答 ----------
await clickByText('我已看完矩阵，填写我的情况');
body = await text();
check('进入个人情况问答', body.includes('基础信息'));
check('侧边栏进度导航出现', body.includes('已完成') && body.includes('当前路径'));
await shot('03-questions');

// ---------- 5. 共通字段保留 + 条件跳转 ----------
await evalJs(`(() => {
  const input = document.querySelector('.question-card input.field');
  if (input) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(input, '小红');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
})()`);
await sleep(600);
const savedName = await evalJs(`(() => {
  const raw = localStorage.getItem('pixelharbour:mirror');
  return raw ? JSON.parse(raw).answers.common_name : null;
})()`);
check('共通字段已写入本地存储', savedName === '小红', `common_name=${savedName}`);

// ---------- 6. 刷新后不丢失 ----------
await goto(BASE);
await sleep(1200);
body = await text();
check('刷新后恢复草稿（提示出现）', body.includes('已恢复上次的填写进度'));
const restored = await evalJs(`(() => {
  const raw = localStorage.getItem('pixelharbour:mirror');
  return raw ? JSON.parse(raw).answers.common_name : null;
})()`);
check('刷新后答案仍在', restored === '小红', `common_name=${restored}`);

// ---------- 7. 变更目的 → 弹窗确认 + 精准清理 ----------
// 先回答一个「学习」分支专属问题，才有字段会被清理
await clickStep('你目前处在哪个阶段');
const onStage = await currentTitle();
check('侧边栏可跳转到指定问题', onStage.includes('阶段'), onStage);
await clickOption('还没拿到录取');
await sleep(500);
const beforeCleanup = await evalJs(`(() => {
  const raw = localStorage.getItem('pixelharbour:mirror');
  const a = raw ? JSON.parse(raw).answers : {};
  return { name: a.common_name, stage: a.study_stage };
})()`);
check('学习分支字段已记录', beforeCleanup.stage === 'not_offered', JSON.stringify(beforeCleanup));

await clickByText('改目的');
await sleep(500);
await clickSelector('.island--study');   // 取消学习分支
await sleep(800);
body = await text();
const hasModal = body.includes('确认清理无关字段');
check('取消分支弹出清理确认框', hasModal);
await shot('04-cleanup-confirm');

if (hasModal) {
  await clickByText('确认清理并继续');
  await sleep(800);
  const after = await evalJs(`(() => {
    const raw = localStorage.getItem('pixelharbour:mirror');
    const a = raw ? JSON.parse(raw).answers : {};
    return { name: a.common_name, hasStudy: a.study_stage !== undefined };
  })()`);
  check('确认后共通字段仍保留', after.name === '小红', `common_name=${after.name}`);
  check('确认后已取消分支的字段被清理', after.hasStudy === false, `study_stage 存在=${after.hasStudy}`);
} else {
  check('确认后共通字段仍保留', false, '未出现弹窗，未能验证');
  check('确认后已取消分支的字段被清理', false, '未出现弹窗，未能验证');
}

// ---------- 8. 侧边栏可回看历史 ----------
const historyText = await evalJs(`(() => {
  const el = [...document.querySelectorAll('details')].find(d => d.textContent.includes('回看我的目的变更历史'));
  return el ? el.textContent : null;
})()`);
check('侧边栏记录目的变更历史', Boolean(historyText));

// ---------- 9. Agent 可互动 ----------
await clickByText('像素港助手');
await sleep(700);
body = await text();
check('Agent 面板打开', body.includes('像素港助手'));
await evalJs(`(() => {
  const inp = document.querySelector('.agent-input');
  if (!inp) return;
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(inp, '香港学生签 材料');
  inp.dispatchEvent(new Event('input', { bubbles: true }));
})()`);
await sleep(400);
await clickByText('发送');
await sleep(3000);
body = await text();
check('Agent 返回检索结果或降级说明', body.includes('找到') || body.includes('降级') || body.includes('检索'));
check('Agent 结果带来源标注', body.includes('官方') || body.includes('平台') || body.includes('社区'));
await shot('05-agent');

// ---------- 10. 关键安全检查 ----------
const secrets = await evalJs(`(() => {
  const html = document.documentElement.outerHTML;
  return {
    hasZhihuKeyName: html.includes('ZHIHU_API_KEY'),
    hasSecretish: /Bearer\\s+[A-Za-z0-9._-]{20,}/.test(html),
    scriptSrcs: [...document.querySelectorAll('script[src]')].map(s => s.src),
    linkSrcs: [...document.querySelectorAll('link[href]')].map(l => l.href),
  };
})()`);
check('前端不含知乎密钥字段', secrets.hasZhihuKeyName === false);
check('前端不含 Bearer 凭证', secrets.hasSecretish === false);
const mapKeyLeak = secrets.scriptSrcs.some((s) => /key=/i.test(s));
check('地图 SDK URL 不含 key 参数', mapKeyLeak === false, secrets.scriptSrcs.join(' '));

// ---------- 11. 生成备忘录 ----------
// 先回到问卷页（确认清理后仍在岛屿页）
await clickByText('下一步：查看条件矩阵');
await sleep(500);
await clickByText('我已看完矩阵，填写我的情况');
await sleep(600);
// 补答旅游分支的关键问题，保证备忘录内容完整
await clickStep('你用什么证件赴港');
await clickOption('港澳通行证');
await clickStep('计划停留几天');
await clickOption('14 天');
await sleep(400);

await clickByText('生成备忘录');
await sleep(1500);
body = await text();
check('进入备忘录结果页', body.includes('备忘录') && body.includes('必办'));
check('备忘录含必办分组', body.includes('必办'));
check('备忘录含建议办分组', body.includes('建议办'));
check('备忘录含官方链接', body.includes('官方链接'));
check('停留天数被截断到 7 天并说明', body.includes('7 天'));
check('备忘录含风险提示与辟谣', body.includes('风险提示'));
await shot('06-memo');

// ---------- 12. 导出 Markdown / 打印按钮存在 ----------
const hasExport = await evalJs(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('导出 Markdown'))`);
check('提供导出 Markdown', hasExport);
const hasPrint = await evalJs(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('打印'))`);
check('提供打印 / 导出 PDF', hasPrint);
const hasCopy = await evalJs(`!![...document.querySelectorAll('button')].find(b => b.textContent.includes('复制全文'))`);
check('提供复制全文', hasCopy);

// ---------- 13. 移动端适配 ----------
await S('Emulation.setDeviceMetricsOverride', {
  width: 390, height: 844, deviceScaleFactor: 2, mobile: true,
});
await goto(BASE);
await sleep(1200);
const mobile = await evalJs(`(() => ({
  hasToggle: !!document.querySelector('.sidebar-toggle'),
  sidebarHidden: getComputedStyle(document.querySelector('.sidebar')).transform,
  overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
}))()`);
check('移动端显示进度抽屉按钮', mobile.hasToggle);
check('移动端无横向溢出', mobile.overflowX <= 2, `overflow=${mobile.overflowX}px`);
await shot('07-mobile');

await S('Emulation.clearDeviceMetricsOverride');

// ---------- 汇总 ----------
const passed = results.filter((r) => r.pass).length;
console.log(`\n▶ 结果：${passed}/${results.length} 通过`);
if (consoleErrors.length) {
  console.log('▶ 控制台错误：');
  for (const e of consoleErrors.slice(0, 10)) console.log('   -', e.slice(0, 200));
} else {
  console.log('▶ 无控制台错误');
}

writeFileSync(OUT + 'report.json', JSON.stringify({ results, consoleErrors }, null, 2));
ws.close();
chrome.kill();
process.exit(results.every((r) => r.pass) ? 0 : 1);
