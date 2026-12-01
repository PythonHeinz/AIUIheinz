// t145 (Umzug Schritt 1): Aktionstabelle statt Inline-Handler. Statisch: keine on…="…"-Handler mehr in den Quelldateien, jeder feste data-<ereignis>-Schlüssel hat einen Eintrag in ACTIONS.
// Dynamisch: ein Klick auf eine Zeile mit data-click öffnet das Blatt, input/change laufen über den Verteiler, stopPropagation bricht das Aufsteigen ab.
const fs=require('fs'),path=require('path');const {APP,BASE}=require('./app.js');const {chromium}=require('playwright');
(async()=>{const o={};
const dir=path.join(APP,'js');const files=fs.readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='qr.js');
let inl=0;const keys=new Set();const tabelle=new Set();
for(const f of files){const s=fs.readFileSync(path.join(dir,f),'utf8');
  inl+=(s.match(/\bon(click|input|change|pointerdown|pointerup|pointermove|pointercancel|toggle|keydown|focus|load|error)\s*=\s*\\?["']/g)||[]).length;
  for(const m of s.matchAll(/\bdata-(click|input|change|pointerdown|pointerup|pointermove|pointercancel|toggle|keydown|focus|load|error)=\\?"([A-Za-z_][\w]*)\\?"/g))keys.add(m[2]);
  for(const m of s.matchAll(/^  "([A-Za-z_]\w*)":function\(event,a\)\{/gm))tabelle.add(m[1])}
o.inlineHandler=inl;o.fehlendeSchluessel=[...keys].filter(k=>!tabelle.has(k)).sort();o.festeSchluessel=keys.size;o.tabelle=tabelle.size;
const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto(`${BASE}/index.html`);await p.waitForTimeout(1200);
Object.assign(o,await p.evaluate(async()=>{const W=()=>new Promise(x=>setTimeout(x,250));const r={};
  r.tabelleLaufzeit=Object.keys(ACTIONS).length;
  r.argumente=CA(['k','a"b',3])+'|'+CA('k','input')+'|'+JSON.stringify(CA(null));
  r.V=[V('3'),V('x'),V('true'),typeof V('undefined')].join(',');
  tab('lager');sheetMehr();await W();const sh=document.getElementById('sheet');const z=[...sh.querySelectorAll('.row[data-click]')];r.zeilen=z.length>3;
  const vor=sh.innerText;z.find(x=>/^sheet/.test(x.getAttribute('data-click'))).click();await W();r.blattGewechselt=document.getElementById('sheet').innerText!==vor;
  // input/change: eine Aktion mit this.value
  document.body.insertAdjacentHTML('beforeend','<input id="t145i" data-input="t145_in" data-input-a0="7"><div data-click="t145_aussen"><button id="t145b" data-click="t145_innen">x</button></div>');
  r.log=[];ACTIONS.t145_in=function(e,a){r.log.push('in:'+this.value+':'+a[0])};ACTIONS.t145_innen=function(e){r.log.push('innen');e.stopPropagation()};ACTIONS.t145_aussen=function(){r.log.push('aussen')};
  const i=document.getElementById('t145i');i.value='abc';i.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('t145b').click();
  r.stopp=r.log.join(',');document.getElementById('t145i').remove();document.getElementById('t145b').parentNode.remove();
  return r}));
o.seitenfehler=errs;console.log(JSON.stringify(o,null,1));await b.close()})();
