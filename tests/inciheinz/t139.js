const {APP,BASE}=require('./app.js');
/* t139: Neuer Speicher im Schattenmodus (js56): Spiegelung nach save(), Status im Mehr-Menü, alter Speicher unverändert; unter file:// aus. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const DIR=`${APP}`;
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=path.join(DIR,u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
const e=path.extname(f);r.writeHead(200,{'content-type':e==='.html'?'text/html':e==='.json'?'application/json':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8769,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8769/index.html');await p.waitForTimeout(1500);const o={};
await p.evaluate(()=>{S.expert=true;demoLoad();tbsLoad();S.items[0].notiz='Schatten-Test';save()});
await p.waitForTimeout(3000);
await p.evaluate(()=>sheetMehr());await p.waitForFunction(()=>SP56.st==='ok'&&!SP56.busy,null,{timeout:15000});await p.waitForTimeout(300);
o.status=await p.evaluate(()=>{const e=document.getElementById('sp56s');return e?e.textContent:null});
o.stOk=await p.evaluate(()=>SP56.st);
/* neuer Speicher enthält die Änderung, alter ebenfalls */
o.neu=await p.evaluate(async()=>{const sp=await SP56.mod.oeffnen();const i=(await sp.alle('items'))[0];const n=await sp.zaehlen();sp.close();return {notiz:i.notiz,items:n.items,rez:n.rezepte}});
o.alt=await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('inciheinz-proto');q.onsuccess=()=>{const g=q.result.transaction('kv').objectStore('kv').get('state');g.onsuccess=()=>r({notiz:g.result.items[0].notiz,items:g.result.items.length})}}));
/* zweite Änderung während Lauf */
await p.evaluate(()=>{S.items[0].notiz='zwei';save();setTimeout(()=>{S.items[0].notiz='drei';save()},300)});await p.waitForTimeout(5000);
o.zwei=await p.evaluate(async()=>{const sp=await SP56.mod.oeffnen();const i=(await sp.alle('items'))[0];sp.close();return {notiz:i.notiz,st:SP56.st}});
/* file:// bleibt aus */
/* seit Umzug Schritt 1b: ES-Module laden über file:// nicht (Browser-Regel) – die App startet dort gar nicht, also läuft auch der Schattenmodus nicht */
const p2=await (await b.newContext({serviceWorkers:'block'})).newPage();await p2.goto('file://'+DIR+'/index.html');await p2.waitForTimeout(1500);
o.file=await p2.evaluate(()=>typeof SP56==='undefined'?'App startet nicht':SP56.st);
console.log(JSON.stringify({o,seitenfehler:errs}));
const ok=/In Ordnung/.test(o.status)&&o.stOk==='ok'&&o.neu.notiz==='Schatten-Test'&&o.neu.items===197&&o.alt.notiz==='Schatten-Test'&&o.alt.items===197&&o.zwei.notiz==='drei'&&o.zwei.st==='ok'&&(o.file==='aus'||o.file==='App startet nicht')&&!errs.length;
console.log(ok?'OK':'FEHLER');await b.close();srv.close()})();
