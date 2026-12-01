import {NS} from './ns.js';
NS.upd55Ver=upd55Ver;NS.upd55Fmt=upd55Fmt;NS.upd55Set=upd55Set;NS.upd55Row=upd55Row;NS.upd55Go=upd55Go;NS.sheetMehr_L9=sheetMehr_L9;
/* ---------- App-Update von Hand prüfen (Mehr-Menü, ab 30.11.2026) ----------
   Gleicher Mechanismus wie der Auto-Hinweis (chkUpd/showUpd in js14): Die Build-Kennung der
   laufenden App (Meta inci-build) wird mit der auf GitHub Pages verglichen. Neu: Knopf mit Ergebnis. */
NS.UPD55=null;
function upd55Ver(){const m=document.querySelector('meta[name="inci-build"]');return upd55Fmt(m&&m.content||'')}
function upd55Fmt(b){const x=String(b).match(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)/);return x?x[3]+'.'+x[2]+'.'+x[1]+' '+x[4]+':'+x[5]:''}
function upd55Set(btn,st,cls){const b=document.getElementById('upd55b'),s=document.getElementById('upd55s');if(b)b.querySelector('span').textContent=btn;if(s){s.className='upd55s '+(cls||'');s.textContent=st}}
function upd55Row(){const v=upd55Ver();
return `<div class="cap" style="margin:12px 0 0">App</div><div class="upd55w"><button class="upd55" id="upd55b" data-click="upd55Go">${NS.ic('refresh','var(--onpri)',20)}<span>Nach Update suchen</span></button><div class="upd55s" id="upd55s">${v?'Version vom '+v:''}</div></div>`}
async function upd55Go(){
const b=document.getElementById('upd55b');if(!b||b.disabled)return;
if(NS.UPD55){/* neue Version liegt bereit: einspielen */
b.disabled=true;upd55Set('Aktualisiere …','','');
await NS.updApply();return}
if(!location.protocol.startsWith('http')){upd55Set('Nach Update suchen','Updates gibt es nur in der installierten App, nicht in der Vorschau.','warn');return}
if(!navigator.onLine){upd55Set('Nach Update suchen','Keine Internetverbindung. Prüfe die Verbindung und versuche es noch einmal.','err');return}
b.disabled=true;upd55Set('Prüfe …','','');
try{const r=await fetch('index.html?u='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
const t=await r.clone().text();const m=t.match(/name="inci-build" content="([^"]+)"/);const cur=document.querySelector('meta[name="inci-build"]');
if(!m||!cur)throw new Error('Keine Build-Kennung');
if(m[1]===cur.content){upd55Set('Nach Update suchen','Aktuell. Du hast die neueste Version vom '+upd55Fmt(cur.content)+'.','ok')}
else{NS.UPD55={res:r,b:m[1]};upd55Set('Jetzt aktualisieren','Neue Version vom '+upd55Fmt(m[1])+' gefunden.','new')}
}catch(e){upd55Set('Nach Update suchen','Prüfung nicht möglich. Bist du online?','err')}
b.disabled=false}
function sheetMehr_L9(){NS.UPD55=null;NS.sheetMehr_L8.apply(this,arguments);const s=NS.shEl();if(s)s.insertAdjacentHTML('beforeend',upd55Row())}
Object.assign(NS.ACTIONS,{
  "upd55Go":function(event,a){upd55Go()}
});
