import {NS} from './ns.js';
NS.sp56Init=sp56Init;NS.sp56Pick=sp56Pick;NS.sp56Plan=sp56Plan;NS.sp56Run=sp56Run;NS.sp56Live=sp56Live;NS.sp56Row=sp56Row;NS.save_L2=save_L2;NS.sheetMehr_L10=sheetMehr_L10;
/* ---------- Neuer Speicher im Schattenmodus (Phase 3b-3a, ab 01.12.2026) ----------
   save() schreibt wie bisher. Zusätzlich wird der Zustand nach 2 s Ruhe in die neue Speicherschicht (lib/speicher.js)
   gespiegelt und mit S verglichen. Gelesen wird weiter aus dem alten Speicher. Fehler ändern nie etwas am Alten. */
NS.SP56={st:'aus',quelle:'',t:null,busy:false,dirty:false,sp:null,mod:null,info:''};
async function sp56Init(){if(NS.SP56.sp)return;NS.SP56.mod=await import(new URL('lib/speicher.js',document.baseURI).href);NS.SP56.sp=await NS.SP56.mod.oeffnen()}
/* Beim Start: Stimmt der neue Speicher nachweislich mit dem alten Datensatz überein (Fingerabdruck), wird S aus dem neuen gelesen,
   sonst aus dem alten. Der alte Datensatz wird weiter geschrieben (Rückweg). */
async function sp56Pick(v){try{if(!location.protocol.startsWith('http'))return v;await sp56Init();const fp=await NS.SP56.sp.einstellung('_fp');
if(!fp||fp!==NS.SP56.mod.fingerabdruck(v)){NS.SP56.quelle='alt';return v}
const E=await NS.SP56.sp.exportAlt();if(NS.SP56.mod.fingerabdruck(E)!==fp){NS.SP56.quelle='alt';return v}NS.SP56.quelle='neu';return E}catch(e){NS.SP56.quelle='alt';return v}}
function sp56Plan(){if(!location.protocol.startsWith('http'))return;NS.SP56.st=NS.SP56.st==='aus'?'offen':NS.SP56.st;clearTimeout(NS.SP56.t);NS.SP56.t=setTimeout(sp56Run,2000)}
async function sp56Run(){if(NS.SP56.busy){NS.SP56.dirty=true;return}NS.SP56.busy=true;NS.SP56.st='prueft';sp56Live();
try{await sp56Init();const snap=JSON.parse(JSON.stringify(NS.S));await NS.SP56.sp.leeren(NS.SP56.sp.arten);await NS.SP56.sp.importAlt(snap);const p=await NS.SP56.sp.pruefen(snap);NS.SP56.st=p.ok?'ok':'abw';if(p.ok)await NS.SP56.sp.einstellung('_fp',NS.SP56.mod.fingerabdruck(snap));NS.SP56.info=p.ok?'':JSON.stringify([p.vorher,p.nachher])}
catch(e){NS.SP56.st='fehler';NS.SP56.info=String(e&&e.message||e)}
NS.SP56.busy=false;sp56Live();if(NS.SP56.dirty){NS.SP56.dirty=false;sp56Plan()}}
const SP56T={aus:['Aus: nur in der installierten App',''],offen:['Noch nicht geprüft',''],prueft:['Wird geprüft …',''],ok:['In Ordnung. Dein Bestand ist doppelt gespeichert.','ok'],abw:['Abweichung gefunden. Deine Daten sind unverändert, bitte melde es.','err'],fehler:['Fehler beim Prüfen. Deine Daten sind unverändert.','err']};
NS.SP56T=SP56T;
function sp56Live(){const e=document.getElementById('sp56s');const m=SP56T[NS.SP56.st];if(e&&m){e.textContent=m[0];e.className='upd55s '+m[1]}}
function sp56Row(){const m=SP56T[NS.SP56.st]||['',''];return `<div class="cap" style="margin:12px 0 0">Neuer Speicher (Test)</div><div class="upd55s ${m[1]}" id="sp56s" style="margin-top:2px">${m[0]}</div>`+(NS.SP56.quelle?`<div class="upd55s" style="margin-top:0">${NS.SP56.quelle==='neu'?'Beim Start aus dem neuen Speicher gelesen.':'Beim Start aus dem alten Speicher gelesen.'}</div>`:'')+(NS.SP56.info?`<div class="upd55s" style="font-size:.7rem;word-break:break-all">${NS.esc(NS.SP56.info.slice(0,300))}</div>`:'')}
function save_L2(){const r=NS.save_L1.apply(this,arguments);try{sp56Plan()}catch(_){}return r}
function sheetMehr_L10(){NS.sheetMehr_L9.apply(this,arguments);const s=NS.shEl();if(s)s.insertAdjacentHTML('beforeend',sp56Row())}
setTimeout(()=>{try{sp56Plan()}catch(_){}},4000);
