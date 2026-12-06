import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9680;
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-v4b','about:blank']);
let ws, id = 0; const pend = new Map(); const errs=[];
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown'){const t=(m.params.exceptionDetails.exception?.description||'');if(!/AbortError/.test(t))errs.push(t.slice(0,160));}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:'http://127.0.0.1:9201'});
await sleep(2500);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,200);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2300);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(500);
// 工作分支 → 金融（有证书）
await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes('来港工作'));e&&e.click()})()`); await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));b&&b.click()})()"); await sleep(800);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(300);
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('开始填情况'));b&&b.click()})()"); await sleep(800);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');b&&b.click();return 1})()"); await sleep(300);
// 选项：全职 + 金融
for (let round=0; round<12; round++) {
  const picked = await js(`(()=>{
    const opts=[...document.querySelectorAll('.option')];
    const fin=opts.find(o=>o.textContent.includes('金融 / 证券'));
    const full=opts.find(o=>o.textContent.includes('全职'));
    const target=full||fin||opts[0];
    if(!target) return 'none';
    target.click();
    return target.textContent.slice(0,20);
  })()`);
  await sleep(150);
  await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步')&&!x.disabled);b&&b.click()})()");
  await sleep(160);
}
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('生成备忘录'));b&&b.click()})()"); await sleep(1800);
console.log('cert section?', await js("[...document.querySelectorAll('.tier__sect')].some(e=>e.textContent.includes('报考须知'))"));
console.log('fixes?', await js("!!document.querySelector('#fixes')"));
console.log('official has uni?', await js("(()=>{const o=document.querySelector('#official');return o?o.textContent.includes('大学'):'none'})()"));
console.log('progress goto', await js("!!document.querySelector('.pdrawer__actions')"));
console.log('scrollH', await js("document.documentElement.scrollHeight"));
const {data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync('shots-v3/v4-work.png',Buffer.from(data,'base64'));
console.log('errs', errs.slice(0,3));
chrome.kill();process.exit(0);
