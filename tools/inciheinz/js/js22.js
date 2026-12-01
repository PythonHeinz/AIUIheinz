/* ---- Teilen statt nur Herunterladen (nur Exporte) ---- */
let SHARE22=0;
function dl22(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
/* dlBlob: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function outFile_L3(){SHARE22=1;try{return outFile_L2.apply(this,arguments)}finally{SHARE22=0}}
/* ---- Regal-Check: alle angezeigten übernehmen ---- */
function ckAll(){const cat=R.id;const terms=CK.q.trim().toLowerCase().split(/\s+/).filter(Boolean);let l=CAT.filter(c=>c.k===cat);if(terms.length)l=l.filter(c=>score({n:c.n,a:c.a,i:c.i,k:''},terms));
const add=l.filter(c=>!S.items.some(i=>i.cid===c.id));if(!add.length){toast('Alles schon im Lager');return}window.__ckadd=add.map(c=>c.id);
openSheet(`<h2>${add.length} Rohstoffe übernehmen?</h2><div class="s">Sie kommen ins Lager, die Mengen bleiben offen. Du kannst sie danach einzeln wieder abwählen.</div><div class="btns"><button class="btn" onclick="ckAllDo()">Übernehmen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function ckAllDo(){const ids=window.__ckadd||[];ids.forEach(id=>{if(!S.items.some(i=>i.cid===id)&&CM[id])S.items.push(mk(CM[id],{unk:true}))});save();closeSheet();ckList();toast(ids.length+' Rohstoffe übernommen')}
/* ---- INCI: manuell bestätigen ---- */
function inciConfirm(id){const i=getI(id);openSheet(`<h2>INCI als geprüft bestätigen?</h2><div style="overflow-wrap:anywhere;margin:8px 0;padding:10px;border:1px solid var(--line);border-radius:12px">${esc(i.inci)}</div><div class="s">Vergleiche den Text mit Etikett oder Datenblatt. Eingefügter Text allein ist noch keine Prüfung.</div><div class="btns"><button class="btn" onclick="inciConfirmDo('${id}')">Stimmt, geprüft</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function inciConfirmDo(id){const i=getI(id);i.ist='geprüft';i.chg=today();save();closeSheet();draw();toast('INCI als geprüft bestätigt')}
/* ---- Lagerort am Artikel ---- */
const ortOf=i=>i.ort||((i.vessels.find(v=>v.ort)||{}).ort)||'';
function pickArtOrt(){pick('Lagerort',[['','– kein Lagerort –']].concat(S.orte.map(o=>[o,o])),ED.ort||'',v=>{ED.ort=v;$('#pk_ort').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
/* ---- Speichern unten und Warnung beim Verlassen ---- */
function artikel_L3(){artikel_L2.apply(this,arguments);const o=document.getElementById('sb22');if(o)o.remove();if(R.edit){const d=document.createElement('div');d.id='sb22';d.className='sb22bar';d.innerHTML='<button class="btn" id="esv2" disabled onclick="document.getElementById(\'esv\').click()">Speichern</button>';document.body.appendChild(d)}}
function draw_L4(){const e=document.getElementById('sb22');if(e)e.remove();return draw_L3.apply(this,arguments)}
function dirty_L2(){dirty_L1();const b=document.getElementById('esv2');if(b)b.disabled=false}
function guard22(){const b=document.getElementById('esv');if(R.edit&&b&&!b.disabled){cancelEdit();return true}return false}
function tab_L3(){if(guard22())return;return tab_L2.apply(this,arguments)}
function back_L4(){if(guard22())return;return back_L3.apply(this,arguments)}
/* ---- Produktseite lesen: bekannten Lieferanten aus dem Text vorwählen ---- */
function prodRead_L2(){const n=s=>String(s||'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');const t=n(val('pt'));const m=Object.keys(S.lief).find(l=>n(l).length>2&&t.includes(n(l)));if(m)BZPRE=m;try{return prodRead_L1.apply(this,arguments)}finally{BZPRE=''}}

