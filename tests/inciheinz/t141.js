const {APP,BASE}=require('./app.js');
/* t141: Service Worker mit Dateiliste (3c-2b): Cache enthält alle Dateien der Version, Start ohne Netz, Update tauscht den ganzen Satz (kein Mischstand), alter Cache wird gelöscht. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const SRC=APP;const ROOT=APP;
let NEU=false;
const MIME={'.html':'text/html','.json':'application/json','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];let f=path.join(SRC,u==='/'?'/index.html':u);if(!fs.existsSync(f))f=path.join(ROOT,u);
if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
let b=fs.readFileSync(f);
if(NEU&&u==='/sw.js')b=Buffer.from(b.toString().replace(/inciheinz-v1\.0-[\d-]+/,'inciheinz-v1.0-29991231-235959').replace('Build ','Build X'));
if(NEU&&u==='/index.html')b=Buffer.from(b.toString().replace(/name="inci-build" content="[^"]+"/,'name="inci-build" content="29991231-235959"'));
r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)});
(async()=>{await new Promise(x=>srv.listen(8771,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));const W=ms=>p.waitForTimeout(ms);const o={};
const URL='http://localhost:8771/index.html';
const cacheInfo=()=>p.evaluate(async()=>{const ks=(await caches.keys()).filter(k=>k.startsWith('inciheinz-v'));const r={};for(const k of ks){r[k]=(await (await caches.open(k)).keys()).length}return r});
const sw=fs.readFileSync(SRC+'/sw.js','utf8');const liste=JSON.parse(sw.match(/const SHELL=(\[.*?\]);/)[1]);o.liste=liste.length;
await p.goto(URL);await W(1500);
await p.waitForFunction(()=>navigator.serviceWorker.ready.then(r=>!!r.active),null,{timeout:20000});await W(1500);
o.c1=await cacheInfo();
await p.reload();await W(1500);
o.ctrl=await p.evaluate(()=>!!navigator.serviceWorker.controller);
/* Start ohne Netz */
await ctx.setOffline(true);await p.reload();await W(2000);
o.off=await p.evaluate(()=>({cat:CAT.length,view:!!document.getElementById('view')&&document.getElementById('view').children.length>0,sy:Object.keys(SY).length}));
await ctx.setOffline(false);
/* neue Version */
const stampAlt=await p.evaluate(()=>document.querySelector('meta[name="inci-build"]').content);
NEU=true;
await p.evaluate(()=>chkUpd());await W(1500);
o.banner=await p.evaluate(()=>!!document.getElementById('updb'));
await Promise.all([p.waitForNavigation({timeout:30000}).catch(()=>{}),p.evaluate(()=>document.querySelector('#updb button').click())]);
await W(2500);
o.stampNeu=await p.evaluate(()=>document.querySelector('meta[name="inci-build"]').content);
o.c2=await cacheInfo();
o.boot=await p.evaluate(()=>({cat:CAT.length}));
console.log(JSON.stringify({o,stampAlt,seitenfehler:errs}));
const k1=Object.keys(o.c1),k2=Object.keys(o.c2);
const ok=k1.length===1&&o.c1[k1[0]]===o.liste&&o.ctrl&&o.off.cat===1053&&o.off.view&&o.off.sy===32&&o.banner&&o.stampNeu==='29991231-235959'&&k2.length===1&&k2[0].endsWith('29991231-235959')&&o.c2[k2[0]]>=o.liste&&o.boot.cat===1053&&!errs.length;
console.log(ok?'OK':'FEHLER');await b.close();srv.close()})();
