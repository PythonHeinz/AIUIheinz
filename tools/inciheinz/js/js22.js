import {NS} from './ns.js';
NS.dl22=dl22;NS.outFile_L3=outFile_L3;NS.ckAll=ckAll;NS.ckAllDo=ckAllDo;NS.inciConfirm=inciConfirm;NS.inciConfirmDo=inciConfirmDo;NS.pickArtOrt=pickArtOrt;NS.artikel_L3=artikel_L3;NS.draw_L4=draw_L4;NS.dirty_L2=dirty_L2;NS.guard22=guard22;NS.tab_L3=tab_L3;NS.back_L4=back_L4;NS.prodRead_L2=prodRead_L2;
/* ---- Teilen statt nur Herunterladen (nur Exporte) ---- */
NS.SHARE22=0;
function dl22(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
/* dlBlob: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function outFile_L3(){NS.SHARE22=1;try{return NS.outFile_L2.apply(this,arguments)}finally{NS.SHARE22=0}}
/* ---- Regal-Check: alle angezeigten übernehmen ---- */
function ckAll(){const cat=NS.R.id;const terms=NS.CK.q.trim().toLowerCase().split(/\s+/).filter(Boolean);let l=NS.CAT.filter(c=>c.k===cat);if(terms.length)l=l.filter(c=>NS.score({n:c.n,a:c.a,i:c.i,k:''},terms));
const add=l.filter(c=>!NS.S.items.some(i=>i.cid===c.id));if(!add.length){NS.toast('Alles schon im Lager');return}window.__ckadd=add.map(c=>c.id);
NS.openSheet(`<h2>${add.length} Rohstoffe übernehmen?</h2><div class="s">Sie kommen ins Lager, die Mengen bleiben offen. Du kannst sie danach einzeln wieder abwählen.</div><div class="btns"><button class="btn" data-click="ckAllDo">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function ckAllDo(){const ids=window.__ckadd||[];ids.forEach(id=>{if(!NS.S.items.some(i=>i.cid===id)&&NS.CM[id])NS.S.items.push(NS.mk(NS.CM[id],{unk:true}))});NS.save();NS.closeSheet();NS.ckList();NS.toast(ids.length+' Rohstoffe übernommen')}
/* ---- INCI: manuell bestätigen ---- */
function inciConfirm(id){const i=NS.getI(id);NS.openSheet(`<h2>INCI als geprüft bestätigen?</h2><div style="overflow-wrap:anywhere;margin:8px 0;padding:10px;border:1px solid var(--line);border-radius:12px">${NS.esc(i.inci)}</div><div class="s">Vergleiche den Text mit Etikett oder Datenblatt. Eingefügter Text allein ist noch keine Prüfung.</div><div class="btns"><button class="btn" data-click="inciConfirmDo" data-click-a0="${id}">Stimmt, geprüft</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function inciConfirmDo(id){const i=NS.getI(id);i.ist='geprüft';i.chg=NS.today();NS.save();NS.closeSheet();NS.draw();NS.toast('INCI als geprüft bestätigt')}
/* ---- Lagerort am Artikel ---- */
const ortOf=i=>i.ort||((i.vessels.find(v=>v.ort)||{}).ort)||'';
NS.ortOf=ortOf;
function pickArtOrt(){NS.pick('Lagerort',[['','– kein Lagerort –']].concat(NS.S.orte.map(o=>[o,o])),NS.ED.ort||'',v=>{NS.ED.ort=v;NS.$('#pk_ort').innerHTML=`<span>${NS.esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;NS.dirty()})}
/* ---- Speichern unten und Warnung beim Verlassen ---- */
function artikel_L3(){NS.artikel_L2.apply(this,arguments);const o=document.getElementById('sb22');if(o)o.remove();if(NS.R.edit){const d=document.createElement('div');d.id='sb22';d.className='sb22bar';d.innerHTML='<button class="btn" id="esv2" disabled data-click="document_getElementById_esv">Speichern</button>';document.body.appendChild(d)}}
function draw_L4(){const e=document.getElementById('sb22');if(e)e.remove();return NS.draw_L3.apply(this,arguments)}
function dirty_L2(){NS.dirty_L1();const b=document.getElementById('esv2');if(b)b.disabled=false}
function guard22(){const b=document.getElementById('esv');if(NS.R.edit&&b&&!b.disabled){NS.cancelEdit();return true}return false}
function tab_L3(){if(guard22())return;return NS.tab_L2.apply(this,arguments)}
function back_L4(){if(guard22())return;return NS.back_L3.apply(this,arguments)}
/* ---- Produktseite lesen: bekannten Lieferanten aus dem Text vorwählen ---- */
function prodRead_L2(){const n=s=>String(s||'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');const t=n(NS.val('pt'));const m=Object.keys(NS.S.lief).find(l=>n(l).length>2&&t.includes(n(l)));if(m)NS.BZPRE=m;try{return NS.prodRead_L1.apply(this,arguments)}finally{NS.BZPRE=''}}
Object.assign(NS.ACTIONS,{
  "ckAllDo":function(event,a){ckAllDo()},
  "inciConfirmDo":function(event,a){inciConfirmDo(a[0])},
  "document_getElementById_esv":function(event,a){document.getElementById('esv').click()}
});
