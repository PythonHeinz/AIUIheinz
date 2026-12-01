const {APP,BASE}=require('./app.js');
/* t140: Lesen beim Start aus dem neuen Speicher (js56 sp56Pick): übereinstimmend -> neu; alter Stand neuer -> alt; Fingerabdruck fehlt -> alt. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const DIR=`${APP}`;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=path.join(DIR,u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
const e=path.extname(f);r.writeHead(200,{'content-type':e==='.html'?'text/html':e==='.json'?'application/json':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8770,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const W=ms=>p.waitForTimeout(ms);const o={};
const info=()=>p.evaluate(()=>({q:SP56.quelle,n:S.items.length,notiz:S.items[0]&&S.items[0].notiz,rez:S.rez.length}));
await p.goto('http://localhost:8770/index.html');await W(1500);
await p.evaluate(()=>{S.expert=true;demoLoad();tbsLoad();S.items[0].notiz='Erste';save()});
await p.waitForFunction(()=>SP56.st==='ok'&&!SP56.busy,null,{timeout:15000});await W(500);
/* 1) Neustart: neu */
await p.reload();await W(2500);o.r1=await info();
/* 2) Änderung + Neustart vor der Spiegelung: alt gewinnt, Änderung bleibt */
await p.waitForFunction(()=>SP56.st==='ok'||SP56.st==='offen'||SP56.st==='aus',null,{timeout:15000});
await p.evaluate(()=>{clearTimeout(SP56.t);S.items[0].notiz='Zweite';save();clearTimeout(SP56.t)});await W(400);
await p.reload();await W(2500);o.r2=await info();
await p.waitForFunction(()=>SP56.st==='ok'&&!SP56.busy,null,{timeout:15000});await W(300);
/* 3) danach wieder übereinstimmend: neu mit Zweite */
await p.reload();await W(2500);o.r3=await info();
/* 4) Fingerabdruck fehlt: alt */
await p.evaluate(async()=>{const sp=await SP56.mod.oeffnen();await sp.loeschen('einstellungen','_fp');sp.close()});
await p.reload();await W(2500);o.r4=await info();
console.log(JSON.stringify({o,seitenfehler:errs}));
const ok=o.r1.q==='neu'&&o.r1.n===197&&o.r1.notiz==='Erste'&&o.r2.q==='alt'&&o.r2.notiz==='Zweite'&&o.r3.q==='neu'&&o.r3.notiz==='Zweite'&&o.r4.q==='alt'&&o.r4.notiz==='Zweite'&&o.r4.n===197&&!errs.length;
console.log(ok?'OK':'FEHLER');await b.close();srv.close()})();
