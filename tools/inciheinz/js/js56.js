/* ---------- Neuer Speicher im Schattenmodus (Phase 3b-3a, ab 01.12.2026) ----------
   save() schreibt wie bisher. Zusätzlich wird der Zustand nach 2 s Ruhe in die neue Speicherschicht (lib/speicher.js)
   gespiegelt und mit S verglichen. Gelesen wird weiter aus dem alten Speicher. Fehler ändern nie etwas am Alten. */
var SP56={st:'aus',quelle:'',t:null,busy:false,dirty:false,sp:null,mod:null,info:''};
async function sp56Init(){if(SP56.sp)return;SP56.mod=await import(new URL('lib/speicher.js',document.baseURI).href);SP56.sp=await SP56.mod.oeffnen()}
/* Beim Start: Stimmt der neue Speicher nachweislich mit dem alten Datensatz überein (Fingerabdruck), wird S aus dem neuen gelesen,
   sonst aus dem alten. Der alte Datensatz wird weiter geschrieben (Rückweg). */
async function sp56Pick(v){try{if(!location.protocol.startsWith('http'))return v;await sp56Init();const fp=await SP56.sp.einstellung('_fp');
if(!fp||fp!==SP56.mod.fingerabdruck(v)){SP56.quelle='alt';return v}
const E=await SP56.sp.exportAlt();if(SP56.mod.fingerabdruck(E)!==fp){SP56.quelle='alt';return v}SP56.quelle='neu';return E}catch(e){SP56.quelle='alt';return v}}
function sp56Plan(){if(!location.protocol.startsWith('http'))return;SP56.st=SP56.st==='aus'?'offen':SP56.st;clearTimeout(SP56.t);SP56.t=setTimeout(sp56Run,2000)}
async function sp56Run(){if(SP56.busy){SP56.dirty=true;return}SP56.busy=true;SP56.st='prueft';sp56Live();
try{await sp56Init();const snap=JSON.parse(JSON.stringify(S));await SP56.sp.leeren(SP56.sp.arten);await SP56.sp.importAlt(snap);const p=await SP56.sp.pruefen(snap);SP56.st=p.ok?'ok':'abw';if(p.ok)await SP56.sp.einstellung('_fp',SP56.mod.fingerabdruck(snap));SP56.info=p.ok?'':JSON.stringify([p.vorher,p.nachher])}
catch(e){SP56.st='fehler';SP56.info=String(e&&e.message||e)}
SP56.busy=false;sp56Live();if(SP56.dirty){SP56.dirty=false;sp56Plan()}}
const SP56T={aus:['Aus: nur in der installierten App',''],offen:['Noch nicht geprüft',''],prueft:['Wird geprüft …',''],ok:['In Ordnung. Dein Bestand ist doppelt gespeichert.','ok'],abw:['Abweichung gefunden. Deine Daten sind unverändert, bitte melde es.','err'],fehler:['Fehler beim Prüfen. Deine Daten sind unverändert.','err']};
function sp56Live(){const e=document.getElementById('sp56s');const m=SP56T[SP56.st];if(e&&m){e.textContent=m[0];e.className='upd55s '+m[1]}}
function sp56Row(){const m=SP56T[SP56.st]||['',''];return `<div class="cap" style="margin:12px 0 0">Neuer Speicher (Test)</div><div class="upd55s ${m[1]}" id="sp56s" style="margin-top:2px">${m[0]}</div>`+(SP56.quelle?`<div class="upd55s" style="margin-top:0">${SP56.quelle==='neu'?'Beim Start aus dem neuen Speicher gelesen.':'Beim Start aus dem alten Speicher gelesen.'}</div>`:'')+(SP56.info?`<div class="upd55s" style="font-size:.7rem;word-break:break-all">${esc(SP56.info.slice(0,300))}</div>`:'')}
function save_L2(){const r=save_L1.apply(this,arguments);try{sp56Plan()}catch(_){}return r}
function sheetMehr_L10(){sheetMehr_L9.apply(this,arguments);const s=shEl();if(s)s.insertAdjacentHTML('beforeend',sp56Row())}
setTimeout(()=>{try{sp56Plan()}catch(_){}},4000);

