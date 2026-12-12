import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const chromePath=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
if(!chromePath)throw Error('Browser required for 2D validation');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'gomoku2d-check-'));
const chrome=spawn(chromePath,['--headless=new','--no-proxy-server','--remote-debugging-port=9438','--user-data-dir='+profile,'--no-first-run','--disable-extensions','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws,id=0,passed=0;const pending=new Map(),errors=[];
function send(method,params={}){const n=++id;return new Promise(resolve=>{pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}));});}
async function ev(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.result?.exceptionDetails)throw Error(r.result.exceptionDetails.exception?.description||JSON.stringify(r.result.exceptionDetails));return r.result?.result?.value;}
const check=(v,msg)=>{if(!v)throw Error(msg);passed++;};
try{
  let target;for(let i=0;i<80;i++){try{target=(await(await fetch('http://127.0.0.1:9438/json/list')).json()).find(x=>x.type==='page');if(target)break;}catch{}await sleep(250);}
  if(!target)throw Error('Browser did not start');ws=new WebSocket(target.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);};
  await send('Page.enable');await send('Runtime.enable');await send('Page.navigate',{url:process.argv[2]||pathToFileURL(path.join(root,'Web_Gomoku3D/index.html')).href});await sleep(1800);
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await ev("document.getElementById('introTopEnter').click()");await sleep(600);
  for(const size of [[1280,800],[390,844],[320,640]]) {
    await send('Emulation.setDeviceMetricsOverride',{width:size[0],height:size[1],deviceScaleFactor:1,mobile:false});
    for(const lang of ['zh','en','ja','ko','ru','fr']) {
      await ev(`Game.openSetup();Game.setLang('${lang}');document.getElementById('compactNav').open=true`);await sleep(100);
      const state=await ev(`(()=>{const d=id=>document.getElementById(id),r=d('compactNavItems').getBoundingClientRect(),top=d('topRight').getBoundingClientRect();return {fits:r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&top.right<=innerWidth,more:d('compactNavSummary').textContent,items:['rulesBtn','historyBtn','tipBtn','compactIntroBtn'].every(id=>getComputedStyle(d(id)).display!=='none'&&!d(id).hidden),account:!!d('accountNav'),intro:getComputedStyle(d('introReopen')).display};})()`);
      check(state.fits&&state.items&&!state.account&&state.intro==='none','menu fits and offline entries '+size+' '+lang+' '+JSON.stringify(state));
      check(state.more===({zh:'更多',en:'More',ja:'その他',ko:'더보기',ru:'Ещё',fr:'Plus'})[lang],'translated More '+lang);
    }
    await ev("Game.setLang('zh')");
    const shot=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync(path.join(root,'_verify/results/offline-menu-'+size[0]+'.png'),Buffer.from(shot.result.data,'base64'));
  }
  await ev("document.getElementById('rulesBtn').click()");
  check(await ev("Game.rulesOpen&&!document.getElementById('compactNav').open"),'rules opens and menu closes');
  await ev("Game.closeRules();document.getElementById('compactNav').open=true");await sleep(100);
  await ev("document.getElementById('historyBtn').click()");
  check(await ev('Game.historyOpen'),'history opens');await ev('Game.closeHistory()');
  await ev("document.getElementById('compactNav').open=true");await sleep(100);
  await ev("document.getElementById('tipBtn').click()");
  check(await ev('Game.tipOpen'),'tip opens');await ev('Game.closeTip()');
  await ev("document.getElementById('compactNav').open=true");await sleep(100);
  await ev("document.getElementById('compactNavSummary').focus()");
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Escape',code:'Escape'});
  check(await ev("!document.getElementById('compactNav').open&&document.activeElement.id==='compactNavSummary'"),'Escape closes and returns focus');
  await ev("document.getElementById('compactNav').open=true");await sleep(100);
  await ev('Game.toggleLangList(true)');check(await ev("Game.langListOpen&&!document.getElementById('compactNav').open"),'language closes More');
  await ev("document.getElementById('compactNav').open=true");await sleep(100);
  check(await ev('!Game.langListOpen'),'More closes language');
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:2,y:100,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:2,y:100,button:'left',clickCount:1});
  check(await ev("!document.getElementById('compactNav').open"),'outside pointer closes');
  await ev("document.getElementById('compactNav').open=true");await sleep(100);
  await ev("document.getElementById('compactIntroBtn').click()");await sleep(100);
  check(await ev("document.documentElement.classList.contains('intro-active')"),'introduction opens');
  await ev("document.getElementById('introTopEnter').click();Game.setSetupMode(false);Game.newGame([8,8,8],1);Game.closeSetup();document.getElementById('compactNav').open=true");await sleep(100);
  check(await ev("getComputedStyle(document.getElementById('historyBtn')).display==='none'&&document.getElementById('compactIntroBtn').hidden"),'game menu hides setup-only entries');
  check(errors.length===0,'browser exceptions: '+errors.join('\n'));
  console.log(`${passed} checks passed (offline More menu, desktop/mobile, six languages)`);
}finally{try{ws?.close();}catch{}chrome.kill();await sleep(300);if(path.resolve(profile).startsWith(path.resolve(os.tmpdir())+path.sep))try{fs.rmSync(profile,{recursive:true,force:true});}catch{}}
