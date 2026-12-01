const {APP,BASE}=require('./app.js');
/* t136: Update-Knopf im Mehr-Menü (js55). Läuft gegen einen lokalen http-Server (file:// kennt keine Prüfung). */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const DIR=`${APP}`;
const srv=http.createServer((q,r)=>{const f=path.join(DIR,(q.url.split('?')[0]==='/'?'/index.html':q.url.split('?')[0]));if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
const ext=path.extname(f);r.writeHead(200,{'content-type':ext==='.html'?'text/html':ext==='.json'?'application/json':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8766,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});
await ctx.addInitScript(()=>{if(!sessionStorage.getItem('x')){localStorage.setItem('inciheinz-fresh','1');sessionStorage.setItem('x','1')}});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(1500);
const W=ms=>p.waitForTimeout(ms);const o={};
await p.evaluate(()=>sheetMehr());await W(300);
o.btn=await p.evaluate(()=>{const b=document.getElementById('upd55b');return b?b.innerText.trim():null});
o.ver=await p.evaluate(()=>document.getElementById('upd55s').innerText);
const cur=await p.evaluate(()=>document.querySelector('meta[name="inci-build"]').content);
/* 1) gleiche Version -> aktuell */
await p.click('#upd55b');await W(800);
o.same=await p.evaluate(()=>({t:document.getElementById('upd55s').innerText,c:document.getElementById('upd55s').className,b:document.getElementById('upd55b').innerText.trim()}));
/* 2) neuere Version auf dem Server simulieren */
await p.route('**/index.html?u=*',async r=>{const res=await r.fetch();let t=await res.text();t=t.replace(/name="inci-build" content="[^"]+"/,'name="inci-build" content="29991231-2359"');await r.fulfill({response:res,body:t})});
await p.click('#upd55b');await W(800);
o.newer=await p.evaluate(()=>({t:document.getElementById('upd55s').innerText,c:document.getElementById('upd55s').className,b:document.getElementById('upd55b').innerText.trim()}));
/* Aktualisieren -> Seite lädt neu */
const nav=p.waitForNavigation({timeout:5000}).then(()=>true).catch(()=>false);
await p.click('#upd55b');o.reloaded=await nav;await W(1500);
await p.unroute('**/index.html?u=*');
/* 3) Fehlerfall: Server antwortet 500 */
await p.evaluate(()=>sheetMehr());await W(300);
await p.route('**/index.html?u=*',r=>r.fulfill({status:500,body:'x'}));
await p.click('#upd55b');await W(800);
o.err=await p.evaluate(()=>({t:document.getElementById('upd55s').innerText,c:document.getElementById('upd55s').className}));
await p.unroute('**/index.html?u=*');
/* 4) Englisch */
await p.evaluate(()=>{try{setLang('en')}catch(e){}});await W(800);
await p.evaluate(()=>sheetMehr());await W(600);
o.en={b:await p.evaluate(()=>document.getElementById('upd55b').innerText.trim()),v:await p.evaluate(()=>document.getElementById('upd55s').innerText)};
await p.click('#upd55b');await W(900);
o.enAfter=await p.evaluate(()=>document.getElementById('upd55s').innerText);
/* 5) Rezeptbuch-Seite hat den Eintrag auch */
await p.evaluate(()=>{try{setLang('de')}catch(e){}});await W(500);
o.rez=await p.evaluate(()=>{try{tab('rez')}catch(e){}return 1});await W(500);
await p.evaluate(()=>sheetMehr());await W(400);o.rezBtn=await p.evaluate(()=>!!document.getElementById('upd55b'));
console.log(JSON.stringify({cur,...o},null,1));console.log('errors:',errs);await b.close();srv.close()})();
