import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { writeFileSync } from 'node:fs';
const PORT = 9750;
const BASE = process.argv[2] ?? 'http://127.0.0.1:9300';
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--no-sandbox','--disable-gpu','--hide-scrollbars',`--remote-debugging-port=${PORT}`,'--user-data-dir='+process.env.TEMP+'/ph-fin2','about:blank']);
let ws, id = 0; const pend = new Map(); const errs=[];
const send = (m,p={},s)=>new Promise((res,rej)=>{const i=++id;pend.set(i,{res,rej});ws.send(JSON.stringify({id:i,method:m,params:p,sessionId:s}));});
for (let i=0;i<60;i++){try{const r=await fetch(`http://127.0.0.1:${PORT}/json/version`);ws=new WebSocket((await r.json()).webSocketDebuggerUrl);break;}catch{await sleep(250);}}
await new Promise(r=>ws.onopen=r);
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){const{res,rej}=pend.get(m.id);pend.delete(m.id);m.error?rej(new Error(JSON.stringify(m.error))):res(m.result);}else if(m.method==='Runtime.exceptionThrown'){const t=(m.params.exceptionDetails.exception?.description||'');if(!/AbortError/.test(t))errs.push(t.slice(0,140));}};
const {targetId}=await send('Target.createTarget',{url:'about:blank'});
const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
const S=(m,p)=>send(m,p,sessionId);
await S('Page.enable');await S('Runtime.enable');
await S('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false});
await S('Page.navigate',{url:BASE});
await sleep(2500);
const js=async x=>{const r=await S('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)return 'ERR '+(r.exceptionDetails.exception?.description||'').slice(0,180);return r.result?.value;};
await js("localStorage.clear();sessionStorage.clear();1"); await S('Page.reload'); await sleep(2300);
await js("document.querySelector('.start-screen')?.click();1"); await sleep(600);

// 三岛全选，走完流程
for (const t of ['来港学习','来港工作','来港旅游']) {
  await js(`(()=>{const e=[...document.querySelectorAll('.island')].find(x=>x.textContent.includes(${JSON.stringify(t)}));if(e)e.click();return 1})()`);
  await sleep(220);
}
await js("(()=>{const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一步：查看条件矩阵'));if(b)b.click();return 1})()"); await sleep(800);
await js("(()=>{const b=document.querySelector('.ready .btn--ghost');if(b)b.click();return 1})()"); await sleep(250);

// 矩阵页顺序：先看学习分支卡片
const tabInfo = await js("JSON.stringify([...document.querySelectorAll('.mtab')].map(e=>e.textContent.trim()))");
console.log('矩阵分支标签', tabInfo);
console.log('矩阵卡片数', await js("document.querySelectorAll('.mcard').length"));
console.log('矩阵高', await js("document.documentElement.scrollHeight"));

// 步骤条直达结果页
console.log('当前屏幕', await js("document.querySelector('.screen__title')?.textContent"));
const clicked = await js("(()=>{const s=[...document.querySelectorAll('.screen__step')].find(x=>x.textContent.includes('备忘录'));if(!s)return 'no-step';s.click();return 'clicked:'+s.textContent})()");
console.log('点击', clicked); await sleep(1600);
console.log('直达结果页', await js("!!document.querySelector('.memo')"));
console.log('结果页高', await js("document.documentElement.scrollHeight"));
console.log('行程区块', await js("!!document.querySelector('#trip')"));
console.log('卡住区块', await js("!!document.querySelector('#fixes')"));
console.log('地图区块', await js("!!document.querySelector('#places')"));
console.log('官方入口含院校(应为 true，因选了学习)', await js("(()=>{const o=document.querySelector('#official');return o?o.textContent.includes('大学'):'none'})()"));
const {data}=await S('Page.captureScreenshot',{format:'png'});writeFileSync('shots-v3/v4-all.png',Buffer.from(data,'base64'));
console.log('errs', errs.slice(0,3));
chrome.kill();process.exit(0);
