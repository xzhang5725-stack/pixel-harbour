import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9700;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-w2','about:blank']);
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
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,200);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2200);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(400);
await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes('来港工作'));e&&e.click()})()`); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(250);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));b&&b.click()})()"); await sleep(700);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(250);

// 逐题作答：优先选全职 / 金融
for (let i=0;i<16;i++) {
  const ok = await js(`(()=>{
    const opts=[...document.querySelectorAll('.option')];
    if(!opts.length) return 'noopt';
    const pref=opts.find(o=>/全职/.test(o.textContent)) || opts.find(o=>/金融 \/ 证券/.test(o.textContent)) || opts.find(o=>/3-6 个月/.test(o.textContent)) || opts[0];
    pref.click();
    return pref.textContent.slice(0,16);
  })()`);
  await sleep(200);
  const adv = await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步')&&!x.disabled);if(!b)return 'nobtn';b.click();return b.textContent.trim()})()");
  await sleep(220);
  if (i < 3) console.log('  step', i, ok, '|', adv);
  if (await js("!!document.querySelector('.memo')")) break;
}
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));b&&b.click()})()"); await sleep(1800);
console.log('answers', await js("JSON.stringify(Object.keys(JSON.parse(localStorage.getItem('pixelharbour:mirror:draft')||'{}').answers||{}))"));
console.log('has 报考 text', await js("document.body.innerText.includes('报考须知')"));
console.log('all item titles', await js("JSON.stringify([...document.querySelectorAll('.memo-item__title')].map(e=>e.textContent.slice(0,18)).slice(0,14))"));
console.log('须知 cards', await js("[...document.querySelectorAll('.memo-item__title')].filter(e=>e.textContent.includes('报考须知')).length"));
console.log('须知 sample', await js("[...document.querySelectorAll('.memo-item')].find(e=>e.textContent.includes('报考须知'))?.textContent.slice(0,180)"));
console.log('scrollH', await js("document.documentElement.scrollHeight"));
const {data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync('shots-v3/v4-work.png',Buffer.from(data,'base64'));
console.log('errs', errs.slice(0,2));
chrome.kill();process.exit(0);
