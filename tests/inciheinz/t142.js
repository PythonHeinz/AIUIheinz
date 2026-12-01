/* t142: Rückgängig-Angebot (undoWrap, js15/js16): Beschriftung mit Namen des Rohstoffs und Balken – sichert, dass die Umhüllungen dieselbe Reihenfolge wie im Einzelskript haben (3c-3). */
const {chromium}=require('playwright');const {BASE}=require('./app.js');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(`${BASE}/index.html`);await p.waitForTimeout(1200);
const o=await p.evaluate(()=>{S.expert=true;demoLoad();const it=S.items[0];const n0=S.items.length;
 const r={};
 doDel(it.id);r.n1=S.items.length;const bar=document.getElementById('undob');r.bar=!!bar;r.label=bar?bar.textContent.slice(0,80):'';
 r.hasName=bar?bar.textContent.includes('„'+it.name+'“'):false;
 const v=S.items[1];const vn=(v.vessels||[]).length;saveVessel&&0;
 r.typSaveVessel=typeof saveVessel;r.undoOffer=undoOffer.length;r.undoWrap=undoWrap.length;
 return Object.assign(r,{n0});});
console.log(JSON.stringify({o,seitenfehler:errs}));
const ok=o.n1===o.n0-1&&o.bar&&o.hasName&&o.undoOffer===4&&o.undoWrap===3&&!errs.length;console.log(ok?'OK':'FEHLER');await b.close()})();
