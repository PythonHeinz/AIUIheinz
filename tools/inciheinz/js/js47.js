import {NS} from './ns.js';
NS.rzZState=rzZState;NS.rzFindZ=rzFindZ;NS.rzImpCount=rzImpCount;NS.rzMarkImp=rzMarkImp;NS.rzUnmark=rzUnmark;NS.rzImportOpen_L4=rzImportOpen_L4;NS.rzClean_L2=rzClean_L2;NS.rzSave_L2=rzSave_L2;NS.rzRawMake=rzRawMake;NS.rzNewRaw=rzNewRaw;NS.rzNewRawGo=rzNewRawGo;NS.rzPickZ_L2=rzPickZ_L2;NS.rzPickList_L2=rzPickList_L2;NS.rzSetZ_L2=rzSetZ_L2;NS.rzConfirmZ=rzConfirmZ;NS.rzConfirmPh=rzConfirmPh;NS.rzConfirmMod=rzConfirmMod;NS.rzConfirmAll=rzConfirmAll;NS.rzPhCard_L2=rzPhCard_L2;NS.rzEd_L3=rzEd_L3;
/* js47: Import-Bestätigung im Rezept-Editor (grau bis bestätigt), Zutatenkopf bearbeitbar,
   Status je Zutat (im Lager / im Katalog / nur Text), Ersetzen, schnell neu anlegen, Entfernen.
   Flags: z.imp, p.imp, m.imp (nur im Entwurf, werden beim Speichern entfernt). */
{const st=document.createElement('style');st.textContent=`
.rz-zr.imp .nm,.rz-zr.imp .rz-g,.rz-zr.imp .rz-pc,.rz-ref.imp .nm,.rz-ref.imp .rgm,.rz-ph.imp .rz-phh input,.rz-dw.imp summary .rz-sl,.rz-dw.imp .in input,.rz-dw.imp .in textarea{color:#C2570C}
.rz-zr.imp:focus-within .nm,.rz-zr.imp:focus-within .rz-g,.rz-zr.imp:focus-within .rz-pc,.rz-ph.imp .rz-phh input:focus,.rz-dw.imp:focus-within summary .rz-sl,.rz-dw.imp .in input:focus,.rz-dw.imp .in textarea:focus,.rz-dw.imp[open] summary .rz-sl{color:var(--txt)}
.rz-ref .rkat{display:block;font-size:.72rem;font-weight:400;color:var(--sub);margin-top:1px}.rz-ref.imp .rkat{color:var(--sub)}
.rz-st{display:inline-block;width:12px;height:12px;border-radius:50%;flex:none;border:2px solid var(--pri);box-sizing:border-box}
.rz-st.l{background:var(--pri)}.rz-st.t{border-style:dashed;border-color:var(--sub)}
.rz-leg{display:flex;gap:14px;flex-wrap:wrap;padding:8px 12px;font-size:.74rem;color:var(--sub);border-top:1px solid var(--line)}.rz-leg span{display:inline-flex;align-items:center;gap:6px}
.rz-ref .rz-ok,.rz-phh .rz-ok{width:40px;height:40px;flex:none;border:0;background:none;color:var(--pri);display:flex;align-items:center;justify-content:center;border-radius:10px;cursor:pointer;margin:-6px -4px -6px 0}
.rz-txt{color:var(--sub);font-size:.74rem}
.rz-impb{display:flex;gap:12px;align-items:center;background:var(--muted);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:14px 0 0}.rz-impb>div{flex:1;min-width:0}.rz-impb .s{margin-top:2px;line-height:1.4}
.rz-okb{flex:1;height:44px;border:0;border-radius:12px;background:var(--muted);color:var(--pri);font:inherit;font-weight:600;cursor:pointer}
`;document.head.appendChild(st)}

/* Zustand einer Zutat: l = Rohstoff im Lager, k = nur im Katalog, t = nur Text */
function rzZState(z){if(NS.rzItem(z))return 'l';if(z.cid)return 'k';return 't'}
const rzStDot=s=>`<i class="rz-st ${s}" aria-hidden="true"></i>`;
NS.rzStDot=rzStDot;
function rzFindZ(id){let r=null;NS.RE.d.phasen.forEach(p=>p.z.forEach(z=>{if(z.id===id)r=z}));return r}
function rzImpCount(d){let n=0;d.phasen.forEach(p=>{if(!p.pool&&p.imp)n++;p.z.forEach(z=>{if(z.imp)n++})});d.mod.forEach(m=>{if(m.imp)n++});return n}
function rzMarkImp(d){d.phasen.forEach(p=>{p.imp=true;p.z.forEach(z=>{z.imp=true})});(d.mod||[]).forEach(m=>{m.imp=true});return d}
function rzUnmark(d){d.phasen.forEach(p=>{delete p.imp;p.z.forEach(z=>{delete z.imp})});d.mod.forEach(m=>{delete m.imp});return d}

/* Import: alles startet grau */
function rzImportOpen_L4(){if(NS.RZIM&&NS.RZIM.d)rzMarkImp(NS.RZIM.d);return NS.rzImportOpen_L3.apply(this,arguments)}
/* Speichern: Flags entfernen; bei grauen Resten einmal nachfragen */
function rzClean_L2(d){return rzUnmark(NS.rzClean_L1.apply(this,arguments))}
function rzSave_L2(){const n=NS.RE?rzImpCount(NS.RE.d):0;if(n>0&&!NS.RE.impAck){NS.RE.impAck=true;NS.rzAsk('Noch nicht bestätigte Einträge',n+(n===1?' Eintrag aus dem Import ist':' Einträge aus dem Import sind')+' noch nicht bestätigt. Sie werden so gespeichert.','Trotzdem speichern',()=>NS.rzSave_L1());return}return NS.rzSave_L1.apply(this,arguments)}

/* Zutatenzeile: grau, wenn unbestätigt; Hinweis zum Status */
/* rzRowHtml: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */

/* Kopfliste: antippen öffnet das Menü (ersetzen, anlegen, entfernen); Symbol zeigt den Status */
const rzKatOf=z=>{const i=NS.rzItem(z);if(i&&i.kat)return {k:i.kat,s:0};const c=z.cid&&NS.CM[z.cid];if(c&&c.k)return {k:c.k,s:0};if(/^(wasser|aqua|dest|h2o|h₂o)/i.test(z.name||''))return {k:'Hydrolat & Wasser',s:0};if(z.kat)return {k:z.kat,s:1};return null};
NS.rzKatOf=rzKatOf;
/* rzRefRows: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */

/* Menü einer Zutat (Phasenzeile und Kopfliste) */
/* rzZMenu: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */

/* Rohstoff schnell anlegen: nur Name, Menge offen */
function rzRawMake(nm){nm=String(nm||'').replace(/\s+/g,' ').trim();if(!nm)return null;const f=NS.FOLD(nm);
let it=NS.S.items.find(i=>NS.FOLD(i.name)===f);if(it)return it;
const c=NS.CAT.find(c=>NS.FOLD(c.n)===f);it=c?NS.mk(c,{kind:'w',total:0}):NS.mk(null,{name:nm,kind:'w',total:0});
it.unk=true;it.verw=(it.verw?it.verw+' · ':'')+'Aus Rezept angelegt, Menge offen';NS.S.items.push(it);NS.save();return it}
NS.RZNR=null;
function rzNewRaw(pi,zi){const z=NS.RE.d.phasen[pi].z[zi];NS.RZNR={pi,zi};
NS.openSheet(`<h2>Als Rohstoff anlegen</h2><div class="s" style="margin-bottom:6px">Nur der Name. Menge und Details trägst du später im Lager nach.</div><label class="fld"><span>Name</span><input id="rznn" value="${NS.esc(NS.rzName(z))}" autocomplete="off" data-keydown="key_Enter_rzNewRawGo"></label><div class="btns"><button class="btn" data-click="rzNewRawGo">Anlegen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
setTimeout(()=>{const e=document.getElementById('rznn');if(e){e.focus();e.select()}},60)}
function rzNewRawGo(){const t=NS.val('rznn').trim();if(!t){NS.toast('Bitte einen Namen eingeben');return}const it=rzRawMake(t);if(!it)return;const z=NS.RE.d.phasen[NS.RZNR.pi].z[NS.RZNR.zi];
z.item=it.id;z.cid=it.cid||'';z.name=it.name;delete z.imp;NS.RE.dirty=true;NS.RZNR=null;NS.closeSheet();NS.rzEd();NS.toast('Rohstoff angelegt, Menge offen')}

/* Auswahl: bei unbekannter Zutat Suche mit dem Text starten, "neu anlegen" anbieten */
function rzPickZ_L2(pi,zi){NS.rzPickZ_L1.apply(this,arguments);const z=zi>=0?NS.RE.d.phasen[pi].z[zi]:null;if(z&&rzZState(z)!=='l'){const e=document.getElementById('rzpq'),nm=NS.rzName(z);if(e&&nm){e.value=nm;NS.rzPickList()}}}
function rzPickList_L2(){NS.rzPickList_L1.apply(this,arguments);const box=document.getElementById('rzpl'),t=NS.val('rzpq').trim();if(!box||!t)return;
if(NS.S.items.some(i=>NS.FOLD(i.name)===NS.FOLD(t)))return;const last=box.lastElementChild;const h=`<div class="hit" data-click="rzSetZ_n"><b>„<span class="nm">${NS.esc(t)}</span>“ als neuen Rohstoff anlegen</b><div class="s">Nur der Name, Menge offen</div></div>`;if(last)last.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('beforeend',h)}
function rzSetZ_L2(k,id){const p=NS.RE.d.phasen[NS.RZPK.pi];const z0=NS.RZPK.zi>=0?p.z[NS.RZPK.zi]:null;
if(k==='n'){const t=NS.val('rzpq').trim();if(!t)return;const it=rzRawMake(t);if(!it)return;k='i';id=it.id;NS.toast('Rohstoff angelegt, Menge offen')}
if(z0)delete z0.imp;return NS.rzSetZ_L1.call(this,k,id)}

/* Bestätigen */
function rzConfirmZ(id){const z=rzFindZ(id);if(z)delete z.imp;NS.RE.dirty=true;NS.closeSheet();NS.rzEd()}
function rzConfirmPh(id){const p=NS.RE.d.phasen.find(x=>x.id===id);if(p)delete p.imp;NS.RE.dirty=true;NS.rzEd()}
function rzConfirmMod(id){const x=NS.RE.d.mod.find(y=>y.id===id);if(x)delete x.imp;NS.RE.dirty=true;NS.rzEd()}
function rzConfirmAll(){rzUnmark(NS.RE.d);NS.RE.dirty=true;NS.rzEd()}

/* Phasenkarte: grau, Häkchen im Kopf */
function rzPhCard_L2(p,pi,sum,isPool,hasRest){let h=NS.rzPhCard_L1.apply(this,arguments);if(isPool||!p.imp)return h;
h=h.replace('class="card rz-ph','class="card rz-ph imp');
return h.replace('<button class="ib" style="width:36px;height:36px" data-click="rzPhMenu"',`<button class="rz-ok" data-click="rzConfirmPh" data-click-a0="${p.id}" aria-label="Phase bestätigen">${NS.ic('check','currentColor',22)}</button><button class="ib" style="width:36px;height:36px" data-click="rzPhMenu"`)}

/* Editor: Hinweisband, graue Module mit Bestätigen-Knopf */
function rzEd_L3(){NS.rzEd_L2.apply(this,arguments);try{if(!NS.RE)return;const m=NS.$('#main');const n=rzImpCount(NS.RE.d);
if(n>0){const c=m.querySelector('.cap');if(c)c.insertAdjacentHTML('beforebegin',`<div class="rz-impb" id="rzimpb"><div><b>${n===1?'1 Eintrag noch nicht bestätigt':n+' Einträge noch nicht bestätigt'}</b><div class="s">Orange heißt: noch nicht von dir geprüft. Antippen zum Prüfen, Ersetzen oder Löschen, das Häkchen bestätigt.</div></div><button class="btn" style="width:auto;flex:none;padding:0 16px" data-click="rzConfirmAll">Alle bestätigen</button></div>`)}
NS.RE.d.mod.forEach(x=>{if(!x.imp)return;const e=m.querySelector('.rz-dw[data-id="'+x.id+'"]');if(!e)return;e.classList.add('imp');const bar=e.querySelector('.rz-mt');if(bar)bar.insertAdjacentHTML('afterbegin',`<button type="button" class="rz-okb" data-click="rzConfirmMod" data-click-a0="${x.id}">Bestätigen</button>`)})}catch(e){}}
Object.assign(NS.ACTIONS,{
  "key_Enter_rzNewRawGo":function(event,a){if(event.key==='Enter')rzNewRawGo()},
  "rzNewRawGo":function(event,a){rzNewRawGo()},
  "rzSetZ_n":function(event,a){NS.rzSetZ('n')},
  "rzConfirmPh":function(event,a){rzConfirmPh(a[0])},
  "rzConfirmAll":function(event,a){rzConfirmAll()},
  "rzConfirmMod":function(event,a){rzConfirmMod(a[0])}
});
