/* ui: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 14 Dateien */
import {Z} from './zustand.js';
import {CAT} from './katalog.js';
import {$, ACTIONS, CA, CM, COLS, FOLD, P, Q, U, V, cheapest, dde, draw, einkauf, esc, eur, fmt, getI, hSync, hideUndo, ic, kiOn, lager, lagerDec, langName, locOf, mutL, nf, num, openSheet, rowH, rzAll, rzBau, rzChgAll, rzCurV, rzG, rzGet, rzStat, rzStatData, rzStep, rzWake, save, sp56Plan, splitMods, tab, toast, today, trWalk, uid} from './basis.js';
import {VS, bzK, bzM, densB, densC, doUndo, expertCard, rchOpen, rzOpen, rziMatch, setSub, shEl, toB, undoWrap, unitSelD, updApply, val} from './fach.js';
import {DR_KEY, LB, closePick, defUnit, doBackup, doImport, draftClear, dupOf, lbAll, lbList, lbNew, lbPrint, lbRender, lbRender2, lbSel, ocrPick, photoPick, pick, pickU, prodApply, prodPrev, rzAbl, scap, setMain, sheetAppSet, sheetBackup, sheetBackup_L1, sheetCatUpd, sheetExpShop, sheetExpStock, sheetHilfe, sheetLabels, sheetLagerSet, sheetLiefEdit, sheetMsg, sheetRzSet, sheetSettings} from './io.js';
import {DOC_LANGS, RZPH, RZPUB, back, demoBlockHtml, docLangPut, mcap, mrows, rzDrag, rzImportOpen_L5, rzPhotoSheet, rzPubDefaultIds, rzPubGo, sheetRzShare, upd55Fmt} from './rez.js';
export function go_L1(name,id){Z.stack.push(Z.R);Z.R={name,id:id||null,edit:false};draw()}
export function go(){return go_L2.apply(this,arguments)}
export function closeSheet_L1(){closePick();['dim','sheet'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
export function used_L1(id){const i=getI(id);i.unk=false;i.total=0;i.vessels.forEach(v=>v.amount=0);save();draw();toast('Als aufgebraucht markiert')}
export function saveMenge_L1(id){const i=getI(id);let u=val('f2');let t=num(val('f1'));{const c=densC(i,t,u);if(c){t=c.n;u=c.u}}if(t==null||t<0){$('#er').textContent='Bitte eine Menge eingeben.';return}
const nk=U[u].k;if(nk!==i.kind&&i.vessels.length){$('#er').textContent='Die Einheitenart lässt sich nicht ändern, solange Gefäße angelegt sind. Bitte zuerst die Gefäße entfernen.';return}
const tb=toB(t,u);
const chg=nk!==i.kind;if(chg){i.kind=nk;i.min=0;i.bezug.forEach(b=>b.kind=nk)}i.total=tb;i.unk=false;save();draw();if(chg)toast('Preise bitte prüfen')}
export function saveVessel_L1(id){const i=getI(id);const n=Math.max(1,Math.round(num(val('vn'))||1));const u=val('vu');const c=num(val('vc'));if(!(c>0)){$('#er').textContent='Bitte den Nenninhalt eingeben.';return}
const cap=toB(c,u);const setQ=i.unk||!(i.total>0);if(setQ){i.total=n*cap;i.unk=false}
let nr=Math.max(0,...i.vessels.filter(v=>v.typ===VS.typ).map(v=>v.nr));for(let k=0;k<n;k++)i.vessels.push({id:uid(),typ:VS.typ,nr:++nr,cap,ort:VS.ort});
save();draw();toast(n+(n>1?' Gefäße':' Gefäß')+' hinzugefügt')}
export function saveFill_L1(id,vid,u){const i=getI(id);const v=i.vessels.find(x=>x.id===vid);const n=num(val('fz'));if(n==null||n<0){$('#er').textContent='Bitte einen Füllstand eingeben.';return}const nb=toB(n,u);if(nb>v.cap+1e-9){$('#er').textContent='Der Füllstand ist größer als der Nenninhalt ('+fmt(v.cap,i.kind)+').';return}
i.total=Math.max(0,i.total+(nb-v.amount));v.amount=nb;v.ort=VS.ort;save();draw()}
export function delVessel_L1(id,vid){const i=getI(id);i.vessels=i.vessels.filter(x=>x.id!==vid);save();draw()}
export function saveBezug_L1(id){const i=getI(id);const l=val('f1').trim(),p=num(val('f3')),m=num(val('f4'));if(!l||l==='__n'){$('#er').textContent='Bitte einen Lieferanten angeben.';return}if(!(p>=0)||!(m>0)){$('#er').textContent='Bitte Preis und Menge angeben.';return}
i.bezug.push({id:uid(),lief:l,nr:val('f2').trim(),preis:p,menge:bzM(i,m,val('f5')),kind:bzK(i,val('f5')),datum:today()});if(!Z.S.lief[l])Z.S.lief[l]={frei:0,versand:0};save();draw()}
export function sheetShop_L1(id){const i=getI(id);const u=defUnit(i.kind);const ls=[...new Set(i.bezug.map(x=>x.lief))];const ch=cheapest(i);
openSheet(`<h2>Auf Einkaufsliste</h2><div style="font-size:.9rem;font-weight:500;margin-bottom:2px">${esc(i.name)}</div><div class="s">Aktuell im Lager: ${fmt(i.total,i.kind)}. Du kannst den Rohstoff auch setzen, wenn noch etwas da ist.</div>
<div class="two"><label class="fld"><span>Menge</span><input id="f1" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="f2">${unitSelD(i,u)}</select></label></div>
<label class="fld"><span>Lieferant</span><select id="f3"><option value="">– offen –</option>${ls.map(l=>`<option ${ch&&ch.x.lief===l?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveShop" data-click-a0="${id}">Hinzufügen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function saveShop_L1(id){const a=num(val('f1'));if(!(a>0)){$('#er').textContent='Bitte eine Menge eingeben.';return}Z.S.shop.push({id:uid(),item:id,menge:densB(getI(id),a,val('f2')),lief:val('f3')});save();Z.closeSheet();toast('Zur Einkaufsliste hinzugefügt')}
export function doDel_L1(id){Z.S.items=Z.S.items.filter(i=>i.id!==id);Z.S.shop=Z.S.shop.filter(s=>s.item!==id);save();tab('lager')}
export function delShop_L1(id){Z.S.shop=Z.S.shop.filter(x=>x.id!==id);save();einkauf()}
export function doBought_L1(sid){const s=Z.S.shop.find(x=>x.id===sid);const i=getI(s.item);const n=num(val('b1'));if(n>0&&$('#b3').checked){i.total+=densB(i,n,val('b2'));i.unk=false}i.ordered=today();Z.S.shop=Z.S.shop.filter(x=>x.id!==sid);save();Z.closeSheet();einkauf();toast('Eingetragen')}
export function sheetExport(){return sheetExport_L3.apply(this,arguments)}
export function setLang_L1(l){Z.LANG=l;Z.LOC=locOf(l);Z.S.lang=l;document.documentElement.lang=l;save();Z.closeSheet();draw();trWalk($('#app'))}
export function setLang(){return setLang_L2.apply(this,arguments)}
export function pickLang(){pick('Sprache',[['de','Deutsch'],['en','English'],['es','Español']],Z.LANG,setLang)}
export function saveNeu_L1(own){const name=val('n1').trim();if(!name){$('#er').textContent='Bitte mindestens einen Namen eingeben.';return}
const a=num(val('n2'));const u=val('n3');const kind=U[u].k;const ab=a>0?toB(a,u):0;
let c=!own&&Z.NEU.c?CM[Z.NEU.c]:null;if(!own&&!c)c=CAT.find(x=>x.n.toLowerCase()===name.toLowerCase())||null;
let it=c?Z.S.items.find(i=>i.cid===c.id):null;
if(it){it.total+=ab}else{it=c?Z.mk(c,{kind,total:ab}):Z.mk(null,{name,kind,total:ab});Z.S.items.push(it)}
if(Z.NEU.ean&&!it.ean)it.ean=Z.NEU.ean;if(Z.NEU.foto)it.foto=Z.NEU.foto;save();Z.closeSheet();Z.stack=[];Z.R={name:'artikel',id:it.id,edit:!c&&!Z.NEU.c};draw();toast(c?'Aus Katalog übernommen':'Eigener Rohstoff angelegt')}
export function saveNeu(){return saveNeu_L4.apply(this,arguments)}
export function addOrt(){const v=val('no').trim();if(!v)return;if(!Z.S.orte.includes(v))Z.S.orte.push(v);save();sheetSettings()}
export function delOrt(n){Z.S.orte.splice(n,1);save();sheetSettings()}
export function sheetInfo(){openSheet(`<h2>INCIheinz – Prototyp</h2><div style="font-size:.88rem;line-height:1.5">Version 1.0 (Web-App)<br>Katalog 0.3 · ${CAT.length} Einträge<br><br>Alle Lagerdaten und eigenen Texte bleiben auf diesem Gerät im Browser. Preise und Artikelnummern der Beispieldaten sind Platzhalter. Der Katalog enthält nur Namen, INCI und Kategorien; unbestätigte INCI sind als „ungeprüft“ markiert.</div>`)}
Z.UNDO=null;
export function undoRow(){return Z.UNDO?`<div class="row" style="padding:0 2px" data-click="closeSheet_doUndo_2"><div style="width:32px;display:flex;justify-content:center">${ic('refresh','var(--pri)')}</div><div class="t"><b>Letzte Änderung rückgängig</b><div class="s">${esc(Z.UNDO.label)}</div></div>${ic('chev','var(--sub)',18)}</div>`:''}
export const used_L2=undoWrap(used_L1,'used','Als aufgebraucht markiert');
export const saveMenge_L2=undoWrap(saveMenge_L1,'saveMenge','Menge geändert');
export const saveVessel_L2=undoWrap(saveVessel_L1,'saveVessel','Gefäß hinzugefügt');
export const saveFill_L2=undoWrap(saveFill_L1,'saveFill','Füllstand geändert');
export const delVessel_L2=undoWrap(delVessel_L1,'delVessel','Gefäß entfernt');
export const saveBezug_L2=undoWrap(saveBezug_L1,'saveBezug','Preis gespeichert');
export const saveShop_L2=undoWrap(saveShop_L1,'saveShop','Auf die Einkaufsliste gesetzt');
export const doDel_L2=undoWrap(doDel_L1,'doDel','Rohstoff gelöscht');
export const delShop_L2=undoWrap(delShop_L1,'delShop','Von der Einkaufsliste entfernt');
export const doBought_L2=undoWrap(doBought_L1,'doBought','Als bestellt markiert');
export const saveNeu_L2=undoWrap(saveNeu_L1,'saveNeu','Rohstoff angelegt');
export function saveNeu_L3(own){const name=val('n1').trim();if(name&&!Z.NEU.dupOk){const c=!own&&Z.NEU.c?CM[Z.NEU.c]:(!own?CAT.find(x=>FOLD(x.n)===FOLD(name)):null);const d=dupOf(name,'',c&&c.id);if(d){const cat=c&&d.cid===c.id;
const e=$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">${cat?'Wenn du weitermachst, wird die Menge zum vorhandenen Rohstoff addiert.':'Möchtest du stattdessen diesen öffnen?'}</div><button class="pill" data-click="closeSheet_go_artikel" data-click-a0="${d.id}">Vorhandenen öffnen</button> <button class="pill" data-click="NEU_dupOk_saveNeu" data-click-a0="${own?1:0}">${cat?'Menge addieren':'Trotzdem neu anlegen'}</button></div>`;return}}}
return saveNeu_L2(own)}
export const saveNeu_L4=undoWrap(saveNeu_L3,'saveNeu','Rohstoff angelegt');
export function sheetBackup_L2(){sheetBackup_L1();const h=document.querySelector('#sheet h2,.sheet h2');if(h)h.insertAdjacentHTML('afterend',`<div class="hint" style="margin:0 0 10px">Wo liegen meine Daten? Nur auf diesem Gerät, in dieser App. Es gibt keinen Server und keine Cloud. Die Sicherung ist deine einzige Kopie, wenn das Gerät verloren geht.</div>`)}
Object.assign(P,{cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',inciok:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15 10"/>',stock:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',warn:'<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4M12 17.2v.1"/>'});
Object.assign(ACTIONS,{
  "closeSheet_doUndo":function(event,a){Z.closeSheet();doUndo(false)},
  "closeSheet_doUndo_2":function(event,a){Z.closeSheet();doUndo(true)},
  "closeSheet_go_artikel":function(event,a){Z.closeSheet();go('artikel',a[0])},
  "NEU_dupOk_saveNeu":function(event,a){Z.NEU.dupOk=1;saveNeu(V(a[0]))},
  "PP_id_prodPrev":function(event,a){Z.PP.id=a[0];prodPrev()},
  "PP_dupOk_prodApply":function(event,a){Z.PP.dupOk=1;prodApply()},
  "sheetBackup":function(event,a){sheetBackup()},
  "S_backupNag_today":function(event,a){Z.S.backupNag=today();save();this.closest('#bknote').remove()},
  "toast_getAttribute_aria":function(event,a){toast(this.getAttribute('aria-label'))}
});
export function sheetMehr_L2(){const g=(t,a)=>`<div class="cap" style="margin:12px 0 0">${t}</div>`+a.map(x=>rowH([x[0],x[1],'',x[2]])).join('');
openSheet(g('Arbeiten',[['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"tab_einkauf_closeSheet"],['stat','Statistik',"closeSheet_go_stat"]])+g('Daten',[['import','Import',"sheetImport"],['export','Export',"sheetExport"],['shield','Sicherung',"sheetBackup"],['refresh','Katalog aktualisieren',"sheetCatUpd"]])+g('App',[['gear','Einstellungen',"sheetSettings"],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]]))}
export function sheetImport_L1(){openSheet(`<h2>Import</h2><div class="s" style="margin-bottom:6px">Hol Listen in dein Lager. Neue Rohstoffe werden angelegt, bei vorhandenen kommen neue Preise dazu. Du siehst vorher eine Vorschau, es wird nichts ohne Bestätigung geändert.</div>
<div class="cap" style="margin:12px 0 2px">Diese Formate kann die App lesen</div>
<div style="font-size:.9rem;line-height:1.5"><b>Excel</b> (.xlsx), erstes Tabellenblatt<br><b>CSV, TSV, Text</b> (.csv, .tsv, .txt), Trennzeichen werden erkannt</div>
<div class="cap" style="margin:12px 0 2px">Typische Quellen</div>
<div style="font-size:.9rem;line-height:1.5">Preisliste eines Lieferanten<br>Deine bisherige Lagerliste in Excel<br>Bestellung oder Rechnung als Tabelle<br>Export aus einer anderen App</div>
<div class="cap" style="margin:12px 0 2px">Diese Spalten werden erkannt</div>
<div class="s">Name, INCI, Kategorie, Menge, Einheit, Preis, Datum, Lieferant, EAN, MHD, Verwendung, Notiz. Die Überschriften müssen nicht exakt so heißen.</div>
<div class="cap" style="margin:12px 0 2px">Noch keine Tabelle?</div>
<div class="s">Die Vorlage ist eine leere CSV-Datei mit den richtigen Spalten und einer Beispielzeile. Du speicherst sie, füllst sie in Excel oder Google Sheets aus und wählst sie dann mit „Datei auswählen“. Beim Speichern der Vorlage wird nichts importiert.</div>
<div class="hint" style="margin:10px 0 0">Eine Sicherung der ganzen App lädst du unter Mehr › Sicherung.</div>
<input type="file" id="imp" accept=".xlsx,.csv,.tsv,.txt,text/csv,text/plain" style="display:none" data-change="doImport">
<div class="btns"><button class="btn" data-click="__imp_click">Datei auswählen</button><button class="btn sec" data-click="impTpl">Vorlage herunterladen</button></div>`)}
export function sheetImport(){return sheetImport_L3.apply(this,arguments)}
export function impTpl(){Z.dlFile('inciheinz-vorlage.csv','﻿Name;INCI;Kategorie;Menge;Einheit;Preis;Datum;Lieferant;EAN;MHD;Verwendung;Notiz\r\n"Sheabutter Bio";"Butyrospermum Parkii Butter";"Butter & Wachs";250;g;5,90;05.11.2026;"Beispiel-Shop";;;"Körperbutter";\r\n','text/csv;charset=utf-8');toast('Vorlage gespeichert')}
export function sheetExport_L2(){openSheet(`<h2>Export</h2><div class="s" style="margin-bottom:6px">Tabellen zum Bestellen, Weitergeben oder Weiterarbeiten. Formate: Excel, CSV, PDF oder Text zum Teilen per E-Mail oder Messenger.</div>`+[['cart','Einkaufsliste','Nach Lieferant oder als ganze Liste',"sheetExpShop"],['export','Bestandstabelle','Mit Filter und Spaltenauswahl',"sheetExpStock"]].map(x=>rowH(x)).join('')+`<div class="hint" style="margin:10px 0 0">Eine Sicherung der ganzen App speicherst du unter Mehr › Sicherung.</div>`)}
export function go_L2(){hideUndo();return go_L1.apply(this,arguments)}
Z.TOASTED=0;
export function sheetShop_L2(id){sheetShop_L1(id);const i=getI(id),s=shEl();if(!i||!s)return;const m=new Map();i.bezug.forEach(b=>{if(!(b.menge>0))return;const k=Math.round(b.menge*1000)/1000;const o=m.get(k);if(!o||b.preis<o.preis)m.set(k,b)});
const L=[...m.entries()].sort((a,b)=>a[0]-b[0]).slice(0,6);if(!L.length)return;
const chips=L.map(([k,b])=>{const u=pickU(k,i.kind);const v=Math.round(k/U[u].f*1000)/1000;return `<button type="button" class="pill" data-click="packPick" data-click-a0="${v}" data-click-a1="${u}" data-click-a2="${esc(b.lief||'').replace(/'/g,"\\'")}">${nf(v,3)} ${u}${b.preis>0?' · '+eur(b.preis):''}</button>`}).join(' ');
const two=s.querySelector('.two');if(two)two.insertAdjacentHTML('beforebegin',`<div class="cap" style="margin:12px 0 4px">Erhältliche Packungen</div><div style="display:flex;gap:8px;flex-wrap:wrap">${chips}</div>`)}
export function packPick(v,u,lief){const a=document.getElementById('f1'),b=document.getElementById('f2'),c=document.getElementById('f3');if(a)a.value=String(v).replace('.',',');if(b)b.value=u;if(c&&lief&&[...c.options].some(o=>o.value===lief||o.text===lief))c.value=lief}
export function neuFoto(){const pre=val('n1'),ean=Z.NEU.ean;photoPick('cam');Z.PH.neu={pre,ean}}
Object.assign(ACTIONS,{
  "doImport":function(event,a){doImport(this)},
  "__imp_click":function(event,a){$('#imp').click()},
  "impTpl":function(event,a){impTpl()},
  "XF_value":function(event,a){Z.XF=this.value},
  "packPick":function(event,a){packPick(V(a[0]),a[1],a[2])},
  "sheetLabels":function(event,a){sheetLabels()},
  "tab_einkauf_closeSheet":function(event,a){tab('einkauf');Z.closeSheet()},
  "closeSheet_go_stat":function(event,a){Z.closeSheet();go('stat')},
  "sheetImport":function(event,a){sheetImport()},
  "sheetExport":function(event,a){sheetExport()},
  "sheetCatUpd":function(event,a){sheetCatUpd()},
  "sheetSettings":function(event,a){sheetSettings()},
  "sheetHilfe":function(event,a){sheetHilfe()},
  "sheetInfo":function(event,a){sheetInfo()},
  "sheetExpShop":function(event,a){sheetExpShop()},
  "sheetExpStock":function(event,a){sheetExpStock()},
  "doBackup":function(event,a){doBackup()},
  "__impb_click":function(event,a){$('#impb').click()},
  "sheetClear":function(event,a){Z.sheetClear()},
  "neuFoto":function(event,a){neuFoto()}
});
Object.keys(COLS).forEach(k=>{const f=COLS[k][1];COLS[k][1]=i=>{const v=f(i);return (v==='–'||v==='?')?'':v}});
COLS.inci[1]=i=>i.inci?ic('check','var(--pri)',16):'';
export function lagerReset(){Q.cat='';Q.seg=0;Q.q='';Q.gap='';Q.xcol='';Q.sort='name';Q.dir=1;Z.S.cols=['menge'];save();lager()}
document.addEventListener('focusin',e=>{const t=e.target;if(t&&/^(INPUT|TEXTAREA)$/.test(t.tagName)&&t.closest&&t.closest('#sheet')){setTimeout(()=>{try{t.scrollIntoView({block:'start',behavior:'smooth'})}catch(_){}},350)}});
Z.HMAX=window.innerHeight;
export const isTxt=e=>!!e&&((e.tagName==='INPUT'&&!/^(checkbox|radio|file|button|submit|range|color)$/i.test(e.type))||e.tagName==='TEXTAREA');
export function kbSync(){const foc=isTxt(document.activeElement);if(!foc||window.innerHeight>Z.HMAX)Z.HMAX=window.innerHeight;document.documentElement.classList.toggle('kb',foc&&window.innerHeight<Z.HMAX-120)}
['focusin','focusout','resize'].forEach(ev=>window.addEventListener(ev,()=>setTimeout(kbSync,60)));
Z.HD=0;
Z.HIGN=0;
Z.HBUSY=false;
Z.HT=null;
try{history.replaceState({n:0},'')}catch(_){};
window.addEventListener('popstate',e=>{if(Z.HIGN){Z.HIGN=0;Z.HBUSY=false;hSync();return}
const k=(e.state&&e.state.n)||0;Z.HD=k;
if(document.getElementById('sheet2'))closePick();else if(document.getElementById('sheet'))Z.closeSheet();else if(Z.stack.length)back();
hSync()});
export function closeSheet_L2(){const r=closeSheet_L1.apply(this,arguments);hSync();return r}
Z.OCRCB=null;
Z.DR_LAST='';
Z.DR_PEND=null;
export function draftSnap(){if(Z.R.name==='reze'&&Z.RE&&Z.RE.dirty)return JSON.stringify({v:1,kind:'reze',RE:Z.RE,R:{name:'reze',id:Z.RE.id}});
if(Z.R.name==='misch'&&Z.RM&&Z.RM.touched)return JSON.stringify({v:1,kind:'misch',RM:Z.RM,R:{name:'misch',id:Z.R.id,ver:Z.R.ver}});return ''}
export function draftPut(s){const o=JSON.parse(s);o.t=Date.now();try{localStorage.setItem(DR_KEY,JSON.stringify(o))}catch(e){try{if(o.RE){o.RE.photo='';localStorage.setItem(DR_KEY,JSON.stringify(o))}}catch(_){}}}
export function draftFlush(){const s=draftSnap();if(s&&s!==Z.DR_LAST){Z.DR_LAST=s;draftPut(s)}}
setInterval(()=>{const s=draftSnap();if(s){if(s!==Z.DR_LAST){Z.DR_LAST=s;draftPut(s)}}else if(!Z.DR_PEND&&Z.DR_LAST)draftClear()},1200);
window.addEventListener('pagehide',draftFlush);
document.addEventListener('visibilitychange',()=>{if(document.hidden)draftFlush()});
export function draftCheck(){let d=null;try{d=JSON.parse(localStorage.getItem(DR_KEY)||'null')}catch(_){}
if(!d||!d.kind||Date.now()-d.t>14*864e5||(d.kind==='misch'&&!rzGet(d.R.id))){if(d)draftClear();return}
if(Z.RE||Z.RM)return;Z.DR_PEND=d;const dt=new Date(d.t);const when=dde(dt.toISOString().slice(0,10))+', '+String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0')+' Uhr';
const nm=d.kind==='reze'?(d.RE.d.name||''):(()=>{const r=rzGet(d.R.id);return r?rzCurV(r).d.name:''})();
openSheet(`<h2>Entwurf gefunden</h2><div style="font-size:.92rem;line-height:1.45">${d.kind==='reze'?'Dein Rezept':'Deine Mischung'}${nm?` <b class="nm">${esc(nm)}</b>`:''} war noch in Arbeit (${when}). Möchtest du dort weitermachen?</div><div class="btns"><button class="btn" data-click="draftRestore">Weiter bearbeiten</button><button class="btn sec" data-click="draftDrop">Verwerfen</button></div>`)}
export function draftRestore(){const d=Z.DR_PEND;Z.DR_PEND=null;if(!d)return;Z.closeSheet();
if(d.kind==='reze'){Z.RE=d.RE;Z.RE.dirty=true;Z.stack=[{name:'rez',id:null}];Z.R={name:'reze',id:Z.RE.id}}else{Z.RM=d.RM;Z.stack=[{name:'rez',id:null}];Z.R={name:'misch',id:d.R.id,ver:d.R.ver};rzWake(true)}draw()}
export function draftDrop(){draftClear();Z.closeSheet()}
(async()=>{for(let k=0;k<150;k++){let ok=false;try{ok=Z.S&&Z.S.seeded&&document.getElementById('view')&&document.getElementById('view').children.length}catch(_){}if(ok)break;await new Promise(r=>setTimeout(r,100))}try{draftCheck()}catch(_){}})();
Z.DRG=null;
Z.RZPHCB=null;
export function rzImgScale(f,max,q){return createImageBitmap(f).then(bm=>{const k=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q||.82)})}
export function rzPhotoGo(m){const i=document.createElement('input');i.type='file';i.accept='image/*';if(m==='cam')i.setAttribute('capture','environment');i.style.display='none';
i.onchange=async()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;try{const u=await rzImgScale(f,1000,.82);Z.closeSheet();const cb=Z.RZPHCB;Z.RZPHCB=null;if(cb)cb(u)}catch(e){toast('Das Bild konnte nicht gelesen werden')}};document.body.appendChild(i);i.click()}
Z.SETCTX='app';
export const mAppBlock=()=>mcap('Für die ganze App')+`<div class="s" style="margin:2px 0 2px">Gilt für Lager und Rezeptbuch gleichermaßen, hier und dort dasselbe.</div>`+mrows([['gear','Einstellungen',"sheetAppSet",'Sprache, Expertenmodus'],['shield','Sicherung der ganzen App',"sheetBackup",'Backup speichern und laden, Schritt zurück'],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]]);
export function sheetMehr_L3(){const rz=document.getElementById('app')&&document.getElementById('app').classList.contains('rez');
if(rz)openSheet(mcap('Rezeptbuch')+mrows([['import','Rezepte importieren',"sheetRzImport_2",'Aus Notizen: Text einfügen oder Foto lesen'],['export','Exportieren &amp; Publizieren',"sheetRzExport",'Rezeptkarte, Rezeptbuch, Chargenprotokoll, Sicherung']])+mcap('Rezept-Einstellungen')+mrows([['gear','Module &amp; Rundung',"sheetRzSet",'Welche Bausteine du beim Schreiben nutzt']])+mAppBlock());
else openSheet(mcap('Arbeiten')+mrows([['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"tab_einkauf_closeSheet"],['stat','Statistik',"closeSheet_go_stat"]])+mcap('Daten')+mrows([['import','Import',"sheetImport"],['export','Export',"sheetExpOpen"],['refresh','Katalog aktualisieren',"sheetCatUpd"]])+mcap('Lager-Einstellungen')+mrows([['gear','Lagerorte &amp; Lieferanten',"sheetLagerSet",'Orte für Gefäße, Versandkosten je Lieferant']])+mAppBlock())}
export function sheetExpOpen(){sheetExport()}
export function sheetAppSet_L1(){Z.SETCTX='app';openSheet(`<h2>Einstellungen</h2><div class="s" style="margin-bottom:12px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>
${scap('Sprache')}<button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[Z.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button>
<div style="height:26px"></div>${scap('Sichern und zurücknehmen')}${rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])}${Z.UNDO?rowH(['refresh','Letzte Änderung rückgängig',esc(Z.UNDO.label),"closeSheet_doUndo_2"]):''}
<div style="height:26px"></div><label class="chk" style="margin:0 0 4px"><input type="checkbox" ${Z.S.expert?'checked':''} data-change="S_expert_checked"> Expertenmodus (Entwickleroptionen)</label>${Z.S.expert?expertCard():'<div style="height:14px"></div>'}${demoBlockHtml()}`)}
export function sheetSettings_L4(){return Z.SETCTX==='lager'?sheetLagerSet():sheetAppSet()}
export function rzAblOrder(ids){const a=rzAbl().slice();Z.S.rzAbl=ids.map(n=>a[+n]);save()}
export function rzModTog(k,on){const a=new Set(Z.S.rzModOff||[]);if(on)a.delete(k);else a.add(k);Z.S.rzModOff=[...a];save()}
export function rzAblAdd(){const v=val('rzab').trim();if(!v)return;const a=rzAbl().slice();a.push(v);Z.S.rzAbl=a;save();sheetRzSet()}
export function rzAblDel(n){const a=rzAbl().slice();a.splice(n,1);Z.S.rzAbl=a.length?a:null;save();sheetRzSet()}
export function rzStepSet(v){Z.S.rezStep=v;save();sheetRzSet()}
export const RZI_U='kg|g|gr|mg|ml|l|%|prozent|tropfen|tr\\.?|el|tl|msp\\.?|prise|stk\\.?|stück';
export const rzNum='\\d+(?:[.,]\\d+)?';
export const rziA=new RegExp('^(?:[-•*·–]\\s*)?('+rzNum+')\\s*('+RZI_U+')\\s*(?:von\\s+|[:\\-–]\\s*)?(.+?)\\s*$','i');
export const rziB=new RegExp('^(?:[-•*·–]\\s*)?([^\\d].*?)[\\s.:–\\-]*\\s('+rzNum+')\\s*('+RZI_U+')\\s*$','i');
export const rziPhaseTyp=t=>{t=FOLD(t);if(/wasser|aqua|hydro/.test(t))return 'A';if(/oel|fett|lipid|butter|wachs|heiss|hei(ss|ß)/.test(t))return 'B';if(/kalt|abkuehl|wirkstoff|duft|konserv|waermeempfind/.test(t))return 'C';if(/\bph\b|ph-?einstell/.test(t))return 'D';return ''};
export function rziAmount(n,u,name){u=u.toLowerCase().replace(/\.$/,'');let g=num(n)||0,warn='',un='';
if(u==='kg')g*=1000;else if(u==='mg')g/=1000;else if(u==='g'||u==='gr'){}else if(u==='%'||u==='prozent'){warn='Prozentwert als Gramm übernommen'}else if(u==='ml'||u==='l'){if(u==='l')g*=1000;un='ml'}
else{warn='Menge in „'+n+' '+u+'“ bitte in Gramm eintragen';g=0}
return {g,warn,un}}
export function rzParse_L1(raw){const lines=String(raw||'').replace(/\r/g,'').split('\n').map(l=>l.replace(/[\u00a0\t]+/g,' ').trim()).filter(Boolean);
const d={name:'',zweck:'',ph:'',ergibt:'',zeit:'',grad:'',phasen:[],mod:[]};const warn=[];let cur=null,mode='z',ing=0;
const newPh=(typ,name)=>{cur={id:uid(),typ,name:name||(typ?'Phase '+typ+' · '+RZPH[typ]:'Zutaten'),z:[]};d.phasen.push(cur);return cur};
const addZ=(name,g,warnTxt,un)=>{if(!cur)newPh('','Zutaten');const m=rziMatch(name);const z={id:uid(),item:m.k==='i'?m.i.id:'',cid:m.k==='i'?(m.i.cid||''):m.k==='c'?m.c.id:'',name:m.k==='i'?m.i.name:m.k==='c'?m.c.n:name,g};
if(un==='ml'){const dn=m.k==='i'&&m.i.dens>0?m.i.dens:(/^(wasser|aqua|dest|h2o|h₂o)/i.test(name)?1:0);if(dn>0)z.g=Math.round(g*dn*1000)/1000;else warn.push(name+': ml ohne Dichte als Gramm übernommen')}
if(warnTxt)warn.push(name+': '+warnTxt);cur.z.push(z);ing++};
for(let line of lines){let m;
if(/^(summe|gesamt|gesamtmenge|total|insgesamt)\b/i.test(line))continue;
if(/^(zutaten|inhaltsstoffe|zutatenliste)\s*:?$/i.test(line)){mode='z';continue}
if(/^(zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf|so geht['’]?s)\s*:?$/i.test(line)){mode='s';continue}
if(m=line.match(/^(?:rezept|name|titel)\s*:\s*(.+)$/i)){d.name=m[1].trim();continue}
if((m=line.match(/^(?:ergibt|menge|ausbeute)\s*:\s*(.+)$/i))&&!/^\d/.test(line)){d.ergibt=m[1].trim();continue}
if(m=line.match(/^(?:dauer|zeit|zeitaufwand)\s*:\s*(.+)$/i)){d.zeit=m[1].trim();continue}
if(m=line.match(/^(?:ziel-?)?ph(?:-wert)?\s*:\s*(.+)$/i)){d.ph=m[1].trim();continue}
if(m=line.match(/^(?:einsatz(?:zweck)?|zweck|verwendung)\s*:\s*(.+)$/i)){d.zweck=m[1].trim();continue}
if(m=line.match(/^haltbarkeit\s*:\s*(.+)$/i)){d.mod.push({id:uid(),t:'halt',titel:'Haltbarkeit',text:m[1].trim()});continue}
if(m=line.match(/^(achtung|tipp|hinweis|sicherheit|wichtig)\s*:\s*(.+)$/i)){const k=m[1].toLowerCase();d.mod.push({id:uid(),t:'hinweis',titel:k==='tipp'?'Tipp':k==='sicherheit'?'Sicherheit':'Achtung',text:m[2].trim()});continue}
if(m=line.match(/^abf(?:ü|ue)llung\s*:\s*(.+)$/i)){d.mod.push({id:uid(),t:'abfuell',titel:'Abfüllung',text:m[1].trim()});continue}
/* Zutat? */
const bare=line.replace(/^\d+\s*[.)]\s+/,'');let a=line.match(rziA)||bare.match(rziA),b=null;if(!a)b=line.match(rziB)||bare.match(rziB);
if(a&&mode==='z'){const r=rziAmount(a[1],a[2],a[3]);addZ(a[3].replace(/[.,;:]+$/,''),r.g,r.warn,r.un);continue}
if(b&&mode==='z'){const r=rziAmount(b[2],b[3],b[1]);addZ(b[1].replace(/[.,;:\-–]+$/,'').trim(),r.g,r.warn,r.un);continue}
/* Phase? */
if(m=line.match(/^phase\s*([a-d1-4])\b\s*[:.\-–·)]*\s*(.*)$/i)){const t=/[a-d]/i.test(m[1])?m[1].toUpperCase():'ABCD'[+m[1]-1];newPh(t,m[2]?'Phase '+t+' · '+m[2].replace(/:$/,'').trim():'');mode='z';continue}
if(m=line.match(/^([a-d])\s*[:.)]\s*(.{0,40})$/i)){const t=m[1].toUpperCase();newPh(t,m[2]?'Phase '+t+' · '+m[2].replace(/:$/,'').trim():'');mode='z';continue}
if(m=line.match(/^(wasser|öl|oel|fett|heiß|heiss|kalt|wirkstoff|abkühl|duft|konservier)[\wäöüß\- \/]{0,24}?(phase)\s*:?\s*$/i)){const t=rziPhaseTyp(line);newPh(t,line.replace(/:$/,''));mode='z';continue}
if(/^[^\d]{2,40}:$/.test(line)&&mode==='z'&&!/^(rezept|name|titel)/i.test(line)){const nm=line.slice(0,-1).trim();newPh(rziPhaseTyp(nm),nm);continue}
/* Schritt */
const sm=line.match(/^(?:schritt\s*)?\d+\s*[.)\-:]\s+(.+)$/i);
if(sm||mode==='s'||(ing>0&&line.length>25)){d.mod.push({id:uid(),t:'schritt',titel:'',text:(sm?sm[1]:line.replace(/^[-•*·–]\s*/,'')).trim()});continue}
if(!d.name&&!ing&&!cur){d.name=line.replace(/^#+\s*/,'');continue}
d.mod.push({id:uid(),t:'notiz',titel:'',text:line})}
d.phasen=d.phasen.filter(p=>p.z.length);
return {d,warn,ing}}
export function rzParse(){return rzParse_L3.apply(this,arguments)}
export function rzPre(raw){let t=String(raw||'').replace(/\r/g,'').replace(/^Zutaten gesamt[^\n]*\n(?:[^\n]+\n)*\n?/im,'').replace(/^Phasen[ \t]*\n/im,'').replace(/[ \t]+/g,' ').replace(/\s*[|¦]\s*/g,'\n');
const AMT=/\d[\d.,]*\s*(?:g|kg|mg|ml|l|%)(?![a-zäöü])/i;
t=t.replace(/(phase\s*[a-d1-4]\s*:)([^\n]*?)(?=phase\s*[a-d1-4]\s*:|\n|$)/gi,(m,h,r)=>AMT.test(r)?'\n'+h+'\n'+r.trim()+'\n':'\n'+h+r+'\n');
const HD=/^(zutaten|inhaltsstoffe|zutatenliste|zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf)\s*:\s*(.+)$/i;
let mode='z';const out=[];
const qs=x=>!AMT.test(x.replace(/\d+\s*%/g,''))&&/\b(nach bedarf|nach wunsch|q\.?\s?s\.?|tropfenweise)\b/i.test(x)&&x.length<70?'0 g '+x:x;
const splitC=l=>{const parts=[];let dp=0,cur='';for(let i=0;i<l.length;i++){const ch=l[i];if(ch==='(')dp++;if(ch===')')dp=Math.max(0,dp-1);if((ch===','||ch===';')&&!dp&&!(ch===','&&/\d$/.test(cur)&&/\d/.test(l[i+1]||''))){parts.push(cur);cur=''}else cur+=ch}parts.push(cur);return parts};
for(let l of t.split('\n')){l=l.trim();if(!l)continue;let m;
if(m=l.match(/^rezeptur\s*:\s*(.+)$/i)||l.match(/^rezept\s*:\s*(.+)$/i)){let n=m[1].trim();const q=n.match(/^(.*?)\s*\((\d[\d.,]*\s*(?:g|kg|ml))\)\s*$/i);if(q){n=q[1].trim();out.push('Rezept: '+n);out.push('Ergibt: '+q[2]);}else out.push('Rezept: '+n);continue}
if(m=l.match(HD)){out.push(m[1]+':');l=m[2].trim();mode=/^zut|^inh/i.test(m[1])?'z':'s'}
else if(/^(zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf|so geht['’]?s)\s*:?$/i.test(l)){mode='s';out.push(l);continue}
else if(/^(zutaten|inhaltsstoffe|zutatenliste)\s*:?$/i.test(l)){mode='z';out.push(l);continue}
if(mode==='s'&&l.length>40){l.split(/(?<!\b\d\.)(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9])/).forEach(x=>{if(x.trim())out.push(x.trim())});continue}
if(mode==='z'&&(l.match(new RegExp(AMT.source,'gi'))||[]).length>=2&&!/^(achtung|tipp|hinweis|haltbarkeit)/i.test(l)){splitC(l).forEach(x=>{x=x.trim().replace(/[.]+$/,'');if(x)out.push(qs(x))});continue}
if(mode==='z'&&qs(l)!==l){out.push(qs(l.replace(/[.]+$/,'')));continue}
out.push(mode==='z'?l.replace(/(\d)\.$/,'$1'):l)}
return out.join('\n')}
export function rzParse_L2(raw){const r=rzParse_L1(rzPre(raw));r.d.phasen.forEach(p=>p.z.forEach(z=>{if(!z.g){r.warn.push(z.name+': keine feste Menge, bitte ergänzen')}}));return r}
Z.RZIM=null;
export function sheetRzImport_L1(txt){const hasOcr=!!window.OCRCB;
openSheet(`<h2>Rezept importieren</h2><div class="s" style="margin-bottom:6px">Hol ein Rezept aus deinen Notizen. Du siehst vorher eine Vorschau und kannst alles im Editor noch ändern. Es wird nichts gespeichert, bevor du es selbst speicherst.</div>
<div class="two" style="margin:8px 0"><button class="btn sec" data-click="rzOcr_cam">Kamera</button><button class="btn sec" data-click="rzOcr_gal">Galerie / Screenshots (bis 5)</button></div>
<label class="fld" style="margin-top:4px"><span>Oder Text einfügen</span><textarea id="rzit" style="min-height:170px" placeholder="Name des Rezepts&#10;Phase A: Wasserphase&#10;80 g Wasser&#10;Phase B: Ölphase&#10;Sheabutter 20 g&#10;1. Alles erwärmen …">${esc(txt||'')}</textarea></label><div class="s" id="er" style="color:var(--err);margin-top:4px"></div>
<div class="cap" style="margin:12px 0 2px">So liest die App deine Notizen</div>
<div style="font-size:.88rem;line-height:1.5">Phasen: „Phase A“, „Wasserphase“, „Ölphase“ oder eine Zeile mit Doppelpunkt am Ende<br>Zutaten: „30 g Sheabutter“ oder „Sheabutter 30 g“ (g, kg, ml, %)<br>Schritte: nummerierte Zeilen oder alles nach „Zubereitung“<br>Hinweise: Zeilen mit „Achtung:“, „Tipp:“, „Haltbarkeit:“<br>Zutaten werden mit deinem Lager und dem Katalog abgeglichen.</div>
<div class="btns"><button class="btn" data-click="rzImportRun">Text auswerten</button><button class="btn sec" data-click="__rzif_click">Rezeptdatei (.json) öffnen</button></div>
<input type="file" id="rzif" accept=".json,application/json" style="display:none" data-change="rzImportFile">`)}
export function sheetRzImport(){return sheetRzImport_L5.apply(this,arguments)}
export function rzOcr(m){Z.OCRCB=t=>{sheetRzImport(t);if(!t.trim()){const e=document.getElementById('er');if(e)e.textContent='Im Bild wurde kein Text erkannt. Versuche ein schärferes Bild oder einen Screenshot.'}else toast('Text aus Bild gelesen. Bitte prüfen, dann auswerten.')};ocrPick(m)}
export function rzImportRun(){const t=val('rzit');if(!t.trim()){$('#er').textContent='Bitte zuerst Text einfügen oder ein Foto lesen lassen.';return}
const r=rzParse(t);if(!r.ing){$('#er').textContent='Es wurden keine Zutaten mit Mengen erkannt. Eine Zutat pro Zeile, zum Beispiel „30 g Sheabutter“.';return}Z.RZIM=r;rzImportPrev(t)}
export function rzImportPrev_L1(txt){const {d,warn}=Z.RZIM;const nz=d.phasen.reduce((a,p)=>a+p.z.length,0);const ns=d.mod.filter(m=>m.t==='schritt').length;
const tag=z=>z.item?'<span class="s"> · im Lager</span>':z.cid?'<span class="s"> · aus Katalog</span>':'<span class="s"> · freier Text</span>';
openSheet(`<h2>Das habe ich erkannt</h2><div class="rz-t nm" style="font-size:1.2rem">${esc(d.name||'(ohne Namen)')}</div><div class="s" style="margin-bottom:8px">${d.phasen.length} Phase${d.phasen.length===1?'':'n'} · ${nz} Zutat${nz===1?'':'en'} · ${ns} Schritt${ns===1?'':'e'}</div>
<div style="max-height:46vh;overflow:auto">${d.phasen.map(p=>`<div class="cap nm" style="margin:10px 0 2px;text-transform:none;letter-spacing:0;font-size:.9rem">${esc(p.name)}</div>${p.z.map(z=>`<div class="rz-dl"><span class="nm">${esc(z.name)}${tag(z)}</span><span>${z.g>0?rzG(z.g)+' g':'<span class="amb">Menge fehlt</span>'}</span></div>`).join('')}`).join('')}</div>
${warn.length?`<div class="hint" style="margin-top:10px">Bitte prüfen: ${esc(warn.slice(0,6).join('; '))}${warn.length>6?' …':''}</div>`:''}
<div class="btns"><button class="btn" data-click="rzImportOpen">Im Editor öffnen</button><button class="btn sec" data-click="sheetRzImport" data-click-a0="${JSON.stringify(txt||'').replace(/</g,'\\u003c').replace(/"/g,'&quot;')}">Zurück zum Text</button></div>`)}
export function rzImportPrev(){return rzImportPrev_L3.apply(this,arguments)}
export function rzImportOpen(){return rzImportOpen_L5.apply(this,arguments)}
export function rzImportFile(inp){const f=inp.files&&inp.files[0];if(!f)return;f.text().then(t=>{inp.value='';let j;try{j=JSON.parse(t)}catch(e){j=null}
if(!j||!(j.rez||j.items)){$('#er').textContent='Diese Datei kann ich nicht lesen. Erwartet wird eine INCIheinz-Rezeptdatei (.json).';return}
if(!j.rez){$('#er').textContent='Das ist eine Sicherung der ganzen App. Lade sie unter Mehr › Sicherung der ganzen App.';return}
rzAll();rzChgAll();let nr=0,nc=0;j.rez.forEach(r=>{if(!Z.S.rez.find(x=>x.id===r.id)){Z.S.rez.push(r);nr++}});(j.chg||[]).forEach(c=>{if(!Z.S.chg.find(x=>x.id===c.id)){Z.S.chg.push(c);nc++}});
if(!nr&&!nc){$('#er').textContent='Alle Rezepte aus der Datei sind schon vorhanden.';return}save();Z.closeSheet();tab('rez');toast(nr+' Rezept'+(nr===1?'':'e')+(nc?' und '+nc+' Charge'+(nc===1?'':'n'):'')+' übernommen')})}
Z.RZX=null;
Z.RZMODE='pub';
export const RZPUBM={pub:{chg:{t:'Chargenprotokoll',s:'Deine Chargen mit Soll- und Ist-Mengen als Dokument zum Drucken',fm:['pdf']}},data:{chg:{t:'Chargentabelle',s:'Tabelle deiner Chargen mit Soll- und Ist-Mengen, als Excel, CSV oder Text',fm:['xlsx','csv','txt']}}};
export function rzpOf(k){const p=RZPUB[k];const o=(RZPUBM[Z.RZMODE]||{})[k];if(!o)return p;return Object.assign({},p,{t:o.t,s:o.s,fm:p.fm.filter(f=>o.fm.includes(f[0]))})}
export function sheetRzExport_L1(){openSheet(`<h2>Exportieren &amp; Publizieren</h2><div class="s" style="margin-bottom:6px">Aus deinen Rezepten entstehen hier Dokumente zum Drucken, Weitergeben und Sichern. Jede Publikation nutzt die Module, die du im Rezept gepflegt hast. Je mehr du pflegst, desto vollständiger wird sie.</div>`+Object.keys(RZPUB).map(k=>{const p=RZPUB[k];return rowH([p.ic,p.t,p.s+'<br>Nutzt: '+p.need,["sheetRzPub",k]])}).join('')+`<div class="hint" style="margin:10px 0 0">Die Gestaltung der Dokumente folgt in einem späteren Schritt. Eine Sicherung der ganzen App findest du unter Mehr › Sicherung der ganzen App.</div>`)}
export function sheetRzExport(){return sheetRzExport_L2.apply(this,arguments)}
export function sheetRzPub_L1(kind,keep){const p=rzpOf(kind);if(!rzAll().length){sheetMsg('Noch keine Rezepte','Lege zuerst ein Rezept an, dann kannst du es hier exportieren.');return}
if(!keep||!Z.RZX||Z.RZX.kind!==kind){const o={};p.opts.forEach(x=>o[x[0]]=1);Z.RZX={kind,ids:rzPubDefaultIds(kind),fmt:p.fm.length?p.fm[0][0]:'',o}}
const L=rzAll().slice().sort((a,b)=>FOLD(rzCurV(a).d.name)<FOLD(rzCurV(b).d.name)?-1:1);
openSheet(`<h2>${p.t}</h2><div class="s">${p.s}.</div><div class="cap" style="margin:12px 0 2px">Dafür nutzt die App</div><div class="s">${p.need}.</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span class="cap" style="margin:0">Welche Rezepte?</span><span><button class="lnk" style="margin-right:14px" data-click="rzxAll">Alle</button><button class="lnk" data-click="rzxAll_2">Keine</button></span></div>
<div style="max-height:30vh;overflow:auto;margin-top:4px">${L.map(r=>{const v=rzCurV(r);const nc=rzChgAll().filter(c=>c.rez===r.id).length;return `<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0;align-items:flex-start"><input type="checkbox" data-id="${r.id}" ${Z.RZX.ids.has(r.id)?'checked':''} data-change="rzxTog_checked" data-change-a0="${r.id}"> <span><span class="nm">${esc(v.d.name)}</span>${r.demo?' <span class="s">Testrezept</span>':''}<br><span class="s">${kind==='chg'?(nc?nc+(nc===1?' Charge':' Chargen'):'keine Charge'):'Version '+v.n+(r.photo?' · Foto':'')}</span></span></label>`}).join('')}</div>
<div id="rzxc" class="s" style="margin-top:8px"></div>
${p.fm.length>1?`<div class="cap" style="margin:14px 0 2px">Format</div>`+p.fm.map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="rzxf" value="${f[0]}" ${Z.RZX.fmt===f[0]?'checked':''} data-change="RZX_fmt_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join(''):''}
${p.opts.length?`<div class="cap" style="margin:14px 0 6px">Das soll enthalten sein</div><div class="tb" style="gap:8px;flex-wrap:wrap">${p.opts.map(x=>`<button type="button" class="pill ${Z.RZX.o[x[0]]?'on':''}" style="width:auto;height:auto" data-click="RZX_o_RZX" data-click-a0="${x[0]}" data-click-a1="${x[0]}">${x[1]}</button>`).join('')}</div>`:''}
<div class="btns"><button class="btn" data-click="rzPubGo">Erstellen</button><button class="btn sec" data-click="sheetBack">Zurück</button></div>`);rzxCnt()}
export function sheetRzPub(){return sheetRzPub_L2.apply(this,arguments)}
export function rzxTog(id,on){if(on)Z.RZX.ids.add(id);else Z.RZX.ids.delete(id);rzxCnt()}
export function rzxAll(on){Z.RZX.ids=on?new Set(rzAll().map(r=>r.id)):new Set();sheetRzPub(Z.RZX.kind,true)}
export function rzxCnt(){const e=document.getElementById('rzxc');if(!e)return;const ids=[...Z.RZX.ids].map(rzGet).filter(Boolean);const n=ids.length;let t=n+(n===1?' Rezept gewählt':' Rezepte gewählt');
if(Z.RZX.kind==='chg')t+=' · '+rzChgAll().filter(c=>Z.RZX.ids.has(c.rez)).length+' Chargen';else if(['card','book','txt'].includes(Z.RZX.kind)&&n){const f=ids.filter(r=>r.photo).length,a=ids.filter(r=>rzCurV(r).d.mod.length).length;t+=` · Foto bei ${f}, Ablauf bei ${a}`}
e.textContent=t}
export function sheetRzExport_L2(mode){const pub=mode==='pub';Z.RZMODE=pub?'pub':'data';const keys=Object.keys(RZPUB).filter(k=>pub?(k==='card'||k==='book'||k==='chg'):(k==='txt'||k==='chg'||k==='json'));
openSheet(`<h2>${pub?'Rezepte &amp; Chargen drucken':'Rezepte exportieren'}</h2><div class="s" style="margin-bottom:6px">${pub?'Du wählst ein Dokument, dann die Rezepte, dann geht es zum Drucken. Jedes Dokument nutzt die Module, die du im Rezept gepflegt hast. Je mehr du pflegst, desto vollständiger wird es.':'Listen und Dateien zum Auswerten oder Übertragen. Ein fertiges Rezept zum Zeigen oder Verschicken findest du unter „Rezept teilen“.'}</div>`+keys.map(k=>{const p=rzpOf(k);return rowH([p.ic,p.t,p.s+'<br>Nutzt: '+p.need,["sheetRzPub",k]])}).join('')+(pub?`<div class="hint" style="margin:10px 0 0">Die Gestaltung der Dokumente folgt in einem späteren Schritt.</div>`:''))}
export function rzStatSheet(){Z.closeSheet();Z.stack.push(Z.R);Z.R={name:'rzstat'};draw()}
export function rzStatDet(k){const D=window.RSD||rzStatData();let h='';
if(k==='rez'||k==='mix'){h=`<h2>${k==='rez'?'Rezepte':'Mischbar'}</h2><div class="s">${k==='rez'?'Alle Rezepte im aktuellen Stand.':'Rezepte, für die dein Lager aktuell alles hat.'}</div>`+rzAll().filter(r=>k==='rez'||(()=>{try{return rzStat(r).cls==='ok'}catch(e){return false}})()).map(r=>`<div class="kv" style="cursor:pointer" data-click="closeSheet_rzOpen" data-click-a0="${r.id}"><span class="nm">${esc(rzCurV(r).d.name)}</span><span>v${rzCurV(r).n}</span></div>`).join('')}
else if(k==='chg'){h=`<h2>Chargen</h2>`+(rzChgAll().slice().sort((a,b)=>a.date<b.date?1:-1).slice(0,12).map(c=>{const r=rzGet(c.rez);return `<div class="kv"><span class="nm">${esc(r?rzCurV(r).d.name:'?')}</span><span>${String(c.date).slice(0,10)}</span></div>`}).join('')||'<div class="s">Noch keine Charge.</div>')}
else if(k==='zw'){h=`<h2>Nach Einsatzzweck</h2><div class="s">Aus dem Feld „Einsatzzweck“ der Rezepte. Echte Kategorien folgen.</div>`+D.zw.map(x=>`<div class="kv"><span class="nm">${esc(x[0])}</span><span>${x[1]}</span></div>`).join('')}
else{h=`<h2>Häufigste Zutaten</h2><div class="s">In wie vielen Rezepten ein Rohstoff vorkommt.</div>`+D.top.slice(0,20).map(x=>`<div class="kv"><span class="nm">${esc(x[0])}</span><span>${x[1]}×</span></div>`).join('')}
openSheet(h)}
export function sheetAppSet_L2(){Z.SETCTX='app';openSheet(`<h2>Einstellungen</h2><div class="s" style="margin-bottom:12px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>
${scap('Sprache')}<button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[Z.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button>
<div style="height:26px"></div>${scap('Sichern und zurücknehmen')}${rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])}${Z.UNDO?rowH(['refresh','Letzte Änderung rückgängig',esc(Z.UNDO.label),"closeSheet_doUndo_2"]):rowH(['refresh','Letzte Änderung rückgängig','Noch nichts zum Zurücknehmen','','var(--sub)'])}
<div style="height:26px"></div>${scap('Katalog')}${rowH(['refresh','Katalog aktualisieren',(Z.S.catmeta&&Z.S.catmeta.version?'Katalog '+esc(Z.S.catmeta.version):'Grundkatalog der App')+' · '+CAT.length+' Einträge',"sheetCatUpd"])}<div style="height:26px"></div>${scap('Genauigkeit der Mengen')}${accHtml()}<div style="height:26px"></div>${scap('Hilfe')}${rowH(['book','Anleitung','',"sheetHilfe"])}${rowH(['info','Info','',"sheetInfo"])}
<div style="height:26px"></div>${scap('Expertenmodus')}<label class="chk" style="margin:0 0 4px"><input type="checkbox" ${Z.S.expert?'checked':''} data-change="S_expert_checked"> Expertenmodus (Entwickleroptionen)</label>${Z.S.expert?expertCard()+scap('Testbetrieb')+demoBlockHtml():'<div style="height:14px"></div>'}`)}
export function sheetExport_L3(){sheetExport_L2();const s=shEl();if(s)s.innerHTML=s.innerHTML.replace('unter Mehr › Sicherung.','unter Mehr › Einstellungen › Sicherung der ganzen App.')}
export function accSet_L1(w,v){if(w==='l')Z.S.lagerDec=v;else Z.S.rezStep=v;save();try{draw()}catch(e){}sheetAppSet()}
export function accSet(){return accSet_L2.apply(this,arguments)}
export function setLang_L2(l){setLang_L1(l);sheetAppSet();try{trWalk($("#app"))}catch(e){}}
export function accHtml(){const st=rzStep(),ld=lagerDec();
const pills=(arr,on,fn)=>`<div class="tb" style="gap:8px;flex-wrap:wrap">${arr.map(o=>`<button type="button" class="pill ${on(o[0])?'on':''}" style="width:auto;height:auto" ${CA(fn(o[0]))}>${o[1]}</button>`).join('')}</div>`;
return `<div class="s" style="margin-bottom:6px">Getrennt einstellbar: im Lager reichen meist ganze Gramm oder Milliliter, im Rezeptbuch wiegst du genauer.</div>
<div class="cap" style="margin:8px 0 6px">Lager (Mengen anzeigen)</div>${pills([[0,'ganze g / ml'],[1,'0,1'],[2,'0,01']],v=>ld===v,v=>["accSet_l",v])}
<div class="cap" style="margin:14px 0 6px">Rezeptbuch (Rechner und Werkbank)</div>${pills([[0.01,'0,01 g'],[0.1,'0,1 g'],[0.5,'0,5 g'],[1,'1 g']],v=>Math.abs(st-v)<1e-9,v=>["accSet_r",v])}
<div class="s" style="margin-top:6px">Mit einer Küchenwaage wählst du 1 g oder 0,5 g, mit einer Feinwaage 0,01 g.</div>`}
LB.sizes={M:1};
LB.cnt={S:1,M:1,L:1};
LB.mix=true;
export function lbSizeTog(k){if(LB.sizes[k]){if(lbSel().length>1)delete LB.sizes[k]}else LB.sizes[k]=1;lbRender()}
export function lbCnt(k,d){LB.cnt[k]=Math.max(1,Math.min(20,(LB.cnt[k]||1)+d));lbRender2();lbCntShow()}
export function lbCntShow(){lbSel().forEach(k=>{const e=document.getElementById('lbc_'+k);if(e)e.textContent=LB.cnt[k]})}
Object.assign(ACTIONS,{
  "draftRestore":function(event,a){draftRestore()},
  "draftDrop":function(event,a){draftDrop()},
  "rzPhotoGo_cam":function(event,a){rzPhotoGo('cam')},
  "rzPhotoGo_gal":function(event,a){rzPhotoGo('gal')},
  "pickLang":function(event,a){pickLang()},
  "S_expert_checked":function(event,a){Z.S.expert=this.checked;save();sheetAppSet()},
  "addOrt":function(event,a){addOrt()},
  "LIEFCB_sheetLiefEdit":function(event,a){Z.LIEFCB=null;sheetLiefEdit(null)},
  "delOrt":function(event,a){delOrt(V(a[0]))},
  "rzAblAdd":function(event,a){rzAblAdd()},
  "rzModTog_checked":function(event,a){rzModTog(a[0],this.checked)},
  "rzDrag_rz_aw":function(event,a){rzDrag(event,'.rz-aw',rzAblOrder)},
  "rzAblDel":function(event,a){rzAblDel(V(a[0]))},
  "S_rzAbl_save":function(event,a){Z.S.rzAbl=null;save();sheetRzSet()},
  "rzOcr_cam":function(event,a){rzOcr('cam')},
  "rzOcr_gal":function(event,a){rzOcr('gal')},
  "rzImportRun":function(event,a){rzImportRun()},
  "__rzif_click":function(event,a){$('#rzif').click()},
  "rzImportFile":function(event,a){rzImportFile(this)},
  "rzImportOpen":function(event,a){rzImportOpen()},
  "sheetRzImport":function(event,a){sheetRzImport(V(a[0]))},
  "rzxAll":function(event,a){rzxAll(1)},
  "rzxAll_2":function(event,a){rzxAll(0)},
  "rzPubGo":function(event,a){rzPubGo()},
  "sheetBack":function(event,a){sheetBack()},
  "rzxTog_checked":function(event,a){rzxTog(a[0],this.checked)},
  "RZX_fmt_value":function(event,a){Z.RZX.fmt=this.value},
  "RZX_o_RZX":function(event,a){Z.RZX.o[a[0]]=Z.RZX.o[a[1]]?0:1;this.classList.toggle('on')},
  "rzStatDet":function(event,a){rzStatDet(a[0])},
  "closeSheet_rzOpen":function(event,a){Z.closeSheet();rzOpen(a[0])},
  "lbAll":function(event,a){lbAll(1)},
  "lbAll_2":function(event,a){lbAll(0)},
  "lbNew":function(event,a){lbNew()},
  "LB_mark_checked":function(event,a){LB.mark=this.checked},
  "LB_mix_checked":function(event,a){LB.mix=this.checked},
  "lbPrint":function(event,a){lbPrint()},
  "lbSizeTog":function(event,a){lbSizeTog(a[0])},
  "lbCnt":function(event,a){lbCnt(a[0],-1)},
  "lbCnt_2":function(event,a){lbCnt(a[0],1)},
  "LB_sel_checked":function(event,a){LB.sel[a[0]]=this.checked;lbRender2()},
  "rzPhotoSheet_u_rzGet":function(event,a){rzPhotoSheet(u=>{rzGet(a[0]).photo=u;save();draw();toast('Foto gespeichert')})},
  "sheetAppSet":function(event,a){sheetAppSet()},
  "sheetRzImport_2":function(event,a){sheetRzImport()},
  "sheetRzExport":function(event,a){sheetRzExport()},
  "sheetRzSet":function(event,a){sheetRzSet()},
  "sheetExpOpen":function(event,a){sheetExpOpen()},
  "sheetLagerSet":function(event,a){sheetLagerSet()},
  "sheetRzPub":function(event,a){sheetRzPub(a[0])},
  "rzStatSheet":function(event,a){rzStatSheet()},
  "sheetRzExport_pub":function(event,a){sheetRzExport('pub')},
  "sheetRzExport_data":function(event,a){sheetRzExport('data')},
  "sheetRzShare_2":function(event,a){sheetRzShare()},
  "accSet_l":function(event,a){accSet('l',V(a[0]))},
  "accSet_r":function(event,a){accSet('r',V(a[0]))}
});
Z.SNAVPEND=null;
Z.SNAV=[];
Z.SNAVT='';
Z.SNAVH='';
Z.SNAVCLICK=false;
Z.SNAVRAW=false;
{const st=document.createElement('style');st.textContent='.sheet .bk{position:absolute;left:8px;top:6px;width:44px;height:44px;background:none;border:0;color:var(--sub);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2}';document.head.appendChild(st)};
document.addEventListener('click',e=>{Z.SNAVCLICK=!!(e.target&&e.target.closest&&e.target.closest('#sheet'))},true);
export const closeSheetRaw=closeSheet_L2;
export function closeSheet_L3(){Z.SNAV=[];Z.SNAVT='';Z.SNAVH='';closeSheetRaw()}
export function sheetBack(){const s=Z.SNAV.pop();if(!s){Z.closeSheet();return}Z.SNAVRAW=true;const keep=Z.SNAV.slice();try{openSheet(s.h)}finally{Z.SNAVRAW=false}Z.SNAV=keep;
const sh=document.getElementById('sheet');if(sh){const b=sh.querySelector('.bk');if(b&&!Z.SNAV.length)b.remove();else if(!b&&Z.SNAV.length)sh.insertAdjacentHTML('afterbegin','<button class="bk" data-click="sheetBack" aria-label="Zurück">'+ic('back','currentColor',22)+'</button>')}
try{if(typeof trWalk==='function'&&Z.LANG!=='de')trWalk(sh)}catch(e){}}
Object.assign(ACTIONS,{
  "RCH_tool_rzBau":function(event,a){Z.RCH.tool=null;rzBau()},
  "rchOpen":function(event,a){rchOpen(a[0])}
});
export const setNavFix=()=>{const x=Z.SNAV[Z.SNAV.length-1];if(x&&x.t==='Einstellungen')x.h=setMain()};
export function sheetSetSich(){setSub('Sichern und zurücknehmen',rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])+(Z.UNDO?rowH(['refresh','Letzte Änderung rückgängig',esc(Z.UNDO.label),"closeSheet_doUndo_2"]):rowH(['refresh','Letzte Änderung rückgängig','Noch nichts zum Zurücknehmen','','var(--sub)'])))}
export function sheetSetMengen(){setSub('Mengeneinstellungen',accHtml())}
export function sheetSetHilfe(){setSub('Hilfe',rowH(['book','Anleitung','',"sheetHilfe"])+rowH(['info','Info','',"sheetInfo"]))}
export function sheetSetExp(){setSub('Expertenmodus',`<label class="chk" style="margin:0 0 4px"><input type="checkbox" ${Z.S.expert?'checked':''} data-change="S_expert_checked_2"> Expertenmodus (Entwickleroptionen)</label>${Z.S.expert?expertCard():'<div class="s" style="margin-top:8px">Schaltet zusätzliche Einheiten und den Testbetrieb frei.</div>'}`)}
export function sheetSetTest(){setSub('Testbetrieb',`<div class="s" style="margin-bottom:6px">Zum Ausprobieren. Testdaten sind nicht geprüft und nicht zum Nachmischen gedacht.</div>${demoBlockHtml()}`)}
export function accSet_L2(w,v){if(w==='l')Z.S.lagerDec=v;else Z.S.rezStep=v;save();try{draw()}catch(e){}sheetSetMengen()}
export function lbSearch(v){window.__lbq=v;const e=document.getElementById('lbres');if(!e)return;const q=FOLD(String(v||'').trim());if(!q){e.innerHTML='';return}
const r=Z.S.items.filter(i=>!LB.sel[i.id]&&(FOLD(i.name).includes(q)||FOLD(i.inci||'').includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'de')).slice(0,12);
e.innerHTML=r.length?`<div style="border:1px solid var(--line);border-radius:12px;padding:2px 12px;margin-bottom:8px">${r.map(i=>`<div class="row" style="padding:8px 0;cursor:pointer" data-click="lbPickOne" data-click-a0="${i.id}"><div class="t" style="min-width:0"><span style="overflow-wrap:anywhere">${esc(i.name)}</span></div><span class="s">hinzufügen</span></div>`).join('')}</div>`:'<div class="s" style="margin-bottom:8px">Nichts gefunden oder schon in der Druckliste.</div>';try{if(Z.LANG!=='de')trWalk(e)}catch(x){}}
export function lbPickOne(id){LB.sel[id]=true;const q=document.getElementById('lbq');if(q)q.value='';window.__lbq='';lbSearch('');lbList();lbRender2()}
Object.assign(ACTIONS,{
  "S_expert_checked_2":function(event,a){Z.S.expert=this.checked;save();setNavFix();sheetSetExp()},
  "LB_sel_lbList":function(event,a){LB.sel[a[0]]=false;lbList();lbRender2();lbSearch(window.__lbq||'')},
  "lbPickOne":function(event,a){lbPickOne(a[0])},
  "lbSearch_value":function(event,a){lbSearch(this.value)},
  "sheetMutLang":function(event,a){sheetMutLang()},
  "sheetSetSich":function(event,a){sheetSetSich()},
  "sheetSetMengen":function(event,a){sheetSetMengen()},
  "sheetSetHilfe":function(event,a){sheetSetHilfe()},
  "sheetSetExp":function(event,a){sheetSetExp()},
  "sheetSetTest":function(event,a){sheetSetTest()}
});
export function rzParse_L3(){const r=rzParse_L2.apply(this,arguments);try{if(r&&r.d)r.d.mod=splitMods(r.d.mod,r.d.phasen)}catch(e){}return r}
export function sheetRzImport_L2(){sheetRzImport_L1.apply(this,arguments);if(!kiOn()||!Z.RZKIMODE)return;const s=shEl();if(!s)return;
s.insertAdjacentHTML('beforeend',`<div class="btns" style="margin-top:8px"><button class="btn sec" id="rzkib" data-click="rzKiRun">Mit KI genauer lesen</button></div><div class="s" style="margin-top:4px">Der Text geht dafür an den KI-Anbieter. Du siehst vorher eine Vorschau.</div>`)}
export function rzImportPrev_L2(){rzImportPrev_L1.apply(this,arguments);if(!(Z.RZIM&&Z.RZIM.ki))return;const s=shEl();const bt=s&&s.querySelector('.btns');if(bt)bt.insertAdjacentHTML('beforebegin','<div class="hint" style="margin-top:10px">Von der KI vorgeschlagen, noch nicht geprüft. Prüfe Zutaten und Mengen, bevor du speicherst.</div>')}
export function sheetRzImport_L3(){sheetRzImport_L2.apply(this,arguments);if(!kiOn()||!Z.RZKIMODE)return;const s=shEl();if(!s)return;
s.insertAdjacentHTML('beforeend',`<div class="two" style="margin-top:10px"><button class="btn sec kifb" data-click="rzKiFoto_cam">Foto mit KI lesen</button><button class="btn sec kifb" data-click="rzKiFoto_gal">Aus Galerie mit KI (bis 5)</button></div><div class="s" style="margin-top:4px">Das Foto wird verkleinert an den KI-Anbieter gesendet und nicht gespeichert.</div>`)}
export function rzImportPrev_L3(){rzImportPrev_L2.apply(this,arguments);const r=Z.RZIM;if(!(r&&r.ki))return;const s=shEl(),bt=s&&s.querySelector('.btns');if(!bt)return;let h='';
if(r.lok&&r.lok.total)h+=`<div class="s" style="margin-top:6px">${r.lok.mapped} von ${r.lok.total} Zutaten wurden dem Katalog zugeordnet.</div>`;
if(r.lang&&r.lang!==mutL())h+=`<div class="s" style="margin-top:6px">Sprache des Originals: <span class="nm" style="display:inline">${esc(langName(r.lang))}</span></div>`;
if(r.lok&&r.lok.n)h+='<div class="s">Übersetzungen von der KI, nicht geprüft. Das Original bleibt gespeichert.</div>';
if(r.lokFail)h+='<div class="s" style="margin-top:6px">Zuordnung oder Übersetzung waren nicht möglich. Das Rezept wurde unverändert erfasst.</div>';if(h)bt.insertAdjacentHTML('beforebegin',h)}
export function sheetRzImport_L4(){sheetRzImport_L3.apply(this,arguments);if(!kiOn()||!Z.RZKIMODE)return;const b=document.getElementById('rzkib');if(b&&b.parentElement)b.parentElement.insertAdjacentHTML('beforebegin','<label class="chk" style="margin-top:8px"><input type="checkbox" id="rztall"> Auch in alle anderen Sprachen übersetzen</label>')}
export function sheetRzPub_L2(k,keep){sheetRzPub_L1(k,keep);if(Z.RZX&&(k==='card'||k==='book'||k==='txt'))docLangPut(Z.RZX,'rzxLang')}
export function sheetMutLang(){setSub('Meine Sprache (Zielsprache)',`<div class="tb" style="gap:8px;flex-wrap:wrap">${DOC_LANGS.map(x=>`<button type="button" class="pill ${mutL()===x[0]?'on':''}" style="width:auto;height:auto" data-click="mutSet" data-click-a0="${x[0]}">${x[1]}</button>`).join('')}</div><div class="s" style="margin-top:10px">In diese Sprache übersetzt die KI fremdsprachige Rezepte beim Import und bei „Übersetzen“. Die Sprache der App stellst du unter „Sprache“ ein.</div>`)}
export function sheetImport_L2(){sheetImport_L1.apply(this,arguments);if(!kiOn())return;const s=shEl();if(!s||s.querySelector('#invrow'))return;const b=s.querySelector('.btns');const d=document.createElement('div');d.id='invrow';d.innerHTML='<div class="cap" style="margin:14px 0 2px">Mit KI</div>'+rowH(['import','Rechnung importieren','Preise mit Rechnungsdatum eintragen',"sheetInv"]);if(b)b.parentNode.insertBefore(d,b);else s.appendChild(d);try{trWalk(d)}catch(e){}}
export function sheetRzImport_L5(){if(arguments.length===0||!kiOn())Z.RZKIMODE=false;sheetRzImport_L4.apply(this,arguments);const s=shEl();if(!s||!kiOn())return;
if(Z.RZKIMODE){const h=s.querySelector('h2');if(h)h.textContent='Rezept mit KI erfassen';const sm=s.querySelector('h2 ~ .s');if(sm)sm.textContent='Die KI liest ein Rezept aus Webseite, Text oder Foto und ordnet es in Phasen, Zutaten, Schritte und Hinweise. Du siehst vorher eine Vorschau. Es wird nichts gespeichert, bevor du es selbst speicherst.';
const ocr=s.querySelector('[data-click^="rzOcr"]');if(ocr&&ocr.parentElement)ocr.parentElement.remove();
[...s.querySelectorAll('.cap')].forEach(c=>{if(/So liest die App/.test(c.textContent)){if(c.nextElementSibling)c.nextElementSibling.remove();c.remove()}});
const rb=[...s.querySelectorAll('.btns')].find(b=>b.querySelector('[data-click^="rzImportRun"]'));if(rb)rb.remove();const f=s.querySelector('#rzif');if(f)f.remove();
const k=s.querySelector('#rzkib');if(k){k.className='btn';k.textContent='Rezept mit KI einlesen'}}
else if(!s.querySelector('#rzkirow')){const bs=s.querySelectorAll('.btns');const b=bs[bs.length-1];const d=document.createElement('div');d.id='rzkirow';d.innerHTML='<div class="cap" style="margin:14px 0 2px">Mit KI</div>'+rowH(['import','Rezept mit KI erfassen','Aus Webseite, Text oder Foto',"sheetRzKi"]);if(b)b.parentNode.insertBefore(d,b);else s.appendChild(d)}
try{trWalk(s)}catch(e){}}
export function sheetImport_L3(){sheetImport_L2.apply(this,arguments);if(!kiOn())return;const s=shEl();const d=s&&s.querySelector('#invrow');if(!d||d.querySelector('#artrow'))return;d.insertAdjacentHTML('beforeend','<span id="artrow"></span>'+rowH(['anleitung','Artikel mit KI erfassen','Aus Produktseite, Datenblatt oder Foto',"sheetProduct"]));try{trWalk(d)}catch(e){}}
Z.UPD55=null;
export function upd55Set(btn,st,cls){const b=document.getElementById('upd55b'),s=document.getElementById('upd55s');if(b)b.querySelector('span').textContent=btn;if(s){s.className='upd55s '+(cls||'');s.textContent=st}}
export async function upd55Go(){
const b=document.getElementById('upd55b');if(!b||b.disabled)return;
if(Z.UPD55){/* neue Version liegt bereit: einspielen */
b.disabled=true;upd55Set('Aktualisiere …','','');
await updApply();return}
if(!location.protocol.startsWith('http')){upd55Set('Nach Update suchen','Updates gibt es nur in der installierten App, nicht in der Vorschau.','warn');return}
if(!navigator.onLine){upd55Set('Nach Update suchen','Keine Internetverbindung. Prüfe die Verbindung und versuche es noch einmal.','err');return}
b.disabled=true;upd55Set('Prüfe …','','');
try{const r=await fetch('index.html?u='+Date.now(),{cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);
const t=await r.clone().text();const m=t.match(/name="inci-build" content="([^"]+)"/);const cur=document.querySelector('meta[name="inci-build"]');
if(!m||!cur)throw new Error('Keine Build-Kennung');
if(m[1]===cur.content){upd55Set('Nach Update suchen','Aktuell. Du hast die neueste Version vom '+upd55Fmt(cur.content)+'.','ok')}
else{Z.UPD55={res:r,b:m[1]};upd55Set('Jetzt aktualisieren','Neue Version vom '+upd55Fmt(m[1])+' gefunden.','new')}
}catch(e){upd55Set('Nach Update suchen','Prüfung nicht möglich. Bist du online?','err')}
b.disabled=false}
Object.assign(ACTIONS,{
  "upd55Go":function(event,a){upd55Go()}
});
setTimeout(()=>{try{sp56Plan()}catch(_){}},4000);
