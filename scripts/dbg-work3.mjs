import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9710;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-w3','about:blank']);
let ws, id = 0; const pend = new Map(); const errs=[];
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown'){errs.push((m.params.exceptionDetails.exception?.description||'').slice(0,140));}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9201'});
await sleep(2400);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,180);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2200);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(400);
await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes('来港工作'));if(e)e.click();return 1})()`); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));if(b)b.click();return 1})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');if(b)b.click();return 1})()"); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));if(b)b.click();return 1})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');if(b)b.click();return 1})()"); await sleep(300);

const pick = (needle) => `(()=>{
  const opts = Array.from(document.querySelectorAll('.option'));
  const target = opts.find(o => o.textContent.indexOf(${JSON.stringify(needle)}) >= 0) || opts[0];
  if (!target) return 'none';
  target.click();
  return target.textContent.slice(0, 20);
})()`;

for (let i=0;i<18;i++) {
  const label = await js("document.querySelector('.question-card__title')?.textContent || ''");
  if (!label) break;
  let needle = '';
  if (label.includes('工作类型')) needle = '全职';
  else if (label.includes('岗位方向')) needle = '金融';
  else if (label.includes('经验')) needle = '3';
  else if (label.includes('称呼')) needle = '';
  if (label.includes('称呼')) {
    await js(`(()=>{const inp=document.querySelector('input.field');if(inp){const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;set.call(inp,'阿Ken');inp.dispatchEvent(new Event('input',{bubbles:true}));}return 1})()`);
  } else {
    await js(pick(needle));
  }
  await sleep(220);
  const adv = await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步')&&!x.disabled);if(!b)return 'nobtn';b.click();return 1})()");
  await sleep(240);
  if (await js("!!document.querySelector('.memo')")) break;
}
const willGen = await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));if(b){b.click();return 1}return 0})()");
await sleep(1800);
console.log('答案键', await js("JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('pixelharbour:mirror:draft')||'{}').answers||{}))"));
console.log('报考须知卡', await js("[...document.querySelectorAll('.memo-item__title')].filter(e=>e.textContent.includes('报考须知')).length"));
console.log('示例', await js("(document.querySelector('.memo-item')?.textContent||'').slice(0,120)"));
console.log('scrollH', await js("document.documentElement.scrollHeight"));
const {data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync('shots-v3/v4-work.png',Buffer.from(data,'base64'));
console.log('errs', errs.slice(0,2));
chrome.kill();process.exit(0);
