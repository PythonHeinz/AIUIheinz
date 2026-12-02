/* kern: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 1 Dateien */
import {Z} from './zustand.js';
import {$, ACTIONS, CA, CATS, E, FORMS, GAPS, Q, SORTS, SXP, U, V, VT, cancelEdit, cheapest, cic, dirty, draw, einkauf, esc, fmt, getI, ic, lager, lbody, needs, nf, normI, num, openSheet, save, tab, toast, uid, vic, vname} from './basis.js';
import {VS, mk_L2, saveVessEdit, unitSelD, unitsOf, val} from './fach.js';
import {allUnits, ckAll, closePick, defUnit, inciConfirm, labelFor, newLiefFromBezug, parseInci, pick, pickArtOrt, pickHit, pickU, sheetBezug, sheetNeu, sheetProduct, sheetSettings} from './io.js';
import {toggleCat_L2} from './test.js';
import {closeSheet_L3, delShop_L2, delVessel_L2, doBought_L2, doDel_L2, go, lagerReset, saveBezug_L2, saveFill_L2, saveMenge_L2, saveNeu, saveShop_L2, saveVessel_L2, sheetShop_L2, used_L2} from './ui.js';
import {pickGap_L2, pickSort_L2, saveArt_L7, sheetCols_L3, xcOf} from './lager.js';
Z.S={items:[],shop:[],lief:{},seeded:false};
export const unitSel=(k,sel)=>unitsOf(k).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('');
function mk(){return mk_L2.apply(this,arguments)}
Z.mk=mk;
export const vsum=i=>i.vessels.reduce((a,v)=>a+v.amount,0);
Z.R={name:'lager',id:null};
Z.stack=[];
export function header_L1(sub,bk){return `<header>${bk?`<button class="ib" data-click="back" aria-label="Zurück">${ic('back')}</button>`:'<div style="width:44px"></div>'}<div class="logo"><div class="ring">${ic('drop','var(--pri)',17)}</div><div><b>INCI<span>heinz</span></b><small>${sub}</small></div></div><div style="width:44px"></div></header>`}
function closeSheet(){return closeSheet_L3.apply(this,arguments)}
Z.closeSheet=closeSheet;
Z.PK=null;
export function doPick(n){const o=Z.PK.opts[n],cb=Z.PK.cb;closePick();cb(o[0])}
export function pickGap_L1(){pick('Lücken finden',[['','Kein Filter']].concat(Object.keys(GAPS).map(k=>[k,GAPS[k][0]+' ('+Z.S.items.filter(GAPS[k][1]).length+')'])),Q.gap,v=>{Q.gap=v;Q.view='liste';lager()})}
export function pickGap(){return pickGap_L2.apply(this,arguments)}
export function sheetCols(){return sheetCols_L3.apply(this,arguments)}
export function saveCols(){const v=[...document.querySelectorAll('.cc:checked')].map(e=>e.value).slice(0,3);Z.S.cols=v;save();Z.closeSheet();lbody()}
export function setSort(k){if(Q.sort===k)Q.dir*=-1;else{Q.sort=k;Q.dir=SORTS[k][1];xcOf(k)}lbody()}
export function pickCatFilter(){const own=Z.S.items;const cats=[...new Set(own.map(i=>i.kat))].sort((a,b)=>a.localeCompare(b,'de'));pick('Kategorie',[['','Alle Kategorien',ic('list','var(--sub)',20)]].concat(cats.map(c=>[c,c+' ('+own.filter(i=>i.kat===c).length+')',cic(c,'var(--pri)',20)])),Q.cat,v=>{Q.cat=v;lbody()})}
export function pickSort_L1(){pick('Sortieren nach',Object.keys(SORTS).filter(k=>Z.S.expert||!SXP.includes(k)).map(k=>[k,SORTS[k][0]]),Q.sort,v=>{Q.sort=v;Q.dir=SORTS[v][1];xcOf(v);lbody()})}
export function pickSort(){return pickSort_L2.apply(this,arguments)}
export function toggleCat(){return toggleCat_L2.apply(this,arguments)}
Z.ED={};
export function pickKat(){pick('Kategorie',CATS.map(c=>[c,c,cic(c,'var(--pri)',20)]),Z.ED.kat,v=>{Z.ED.kat=v;$('#pk_kat').innerHTML=`<span style="display:flex;align-items:center;gap:8px">${cic(v,'var(--pri)',18)}${esc(v)}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
export function pickForm(){pick('Form',FORMS.map(f=>[f,f||'–']),Z.ED.form,v=>{Z.ED.form=v;$('#pk_form').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
export function saveArt(){return saveArt_L7.apply(this,arguments)}
export function used(){return used_L2.apply(this,arguments)}
export function sheetPaste(){
openSheet(`<h2>INCI aus Text übernehmen</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text der Produktseite oder nur die Zeile mit den Inhaltsstoffen und füge ihn hier ein. Gesucht wird nach „INCI:“, „Inhaltsstoffe:“ oder „Ingredients:“. Bitte das Ergebnis kurz prüfen.</div><textarea id="pt" rows="6" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit" placeholder="Text hier einfügen"></textarea><div class="err" id="er"></div><div class="btns"><button class="btn" id="pg">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
$('#pg').onclick=()=>{const r=parseInci(val('pt'));if(!r){$('#er').textContent='Keine INCI-Zeile gefunden. Bitte von Hand eintragen.';return}Z.closeSheet();$('#f_inci').value=r;$('#f_ok').checked=false;dirty();toast('INCI übernommen – bitte prüfen')}}
export function sheetMenge(id){const i=getI(id);const u=pickU(i.total,i.kind);openSheet(`<h2>Bestand ändern</h2>
<div class="two"><label class="fld"><span>Gesamtmenge</span><input id="f1" inputmode="decimal" value="${nf(i.total/U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="f2">${allUnits(u)}</select></label></div>
<div class="hint">Einheiten: Feststoff (mg, g, kg), Flüssigkeit (ml, l), Länge (mm, cm), Stück oder Tropfen.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveMenge" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function saveMenge(){return saveMenge_L2.apply(this,arguments)}
export const ortBtn=()=>`<button type="button" class="selbtn" id="vo" data-click="pickOrt"><span>${esc(VS.ort||'–')}</span><span style="color:var(--sub)">▾</span></button>`;
export function pickOrt(){pick('Lagerort',[['','– kein Lagerort –']].concat(Z.S.orte.map(o=>[o,o])),VS.ort,v=>{VS.ort=v;$('#vo').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`})}
export function sheetVessel(id,vid){const i=getI(id);const v=vid?i.vessels.find(x=>x.id===vid):null;
if(v){VS.ort=v.ort||'';const u=pickU(v.cap,i.kind);
openSheet(`<h2>${vname(v)}</h2><div class="two" style="align-items:end"><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" value="${nf(v.cap/U[u].f,3)}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveVessEdit" data-click-a0="${id}" data-click-a1="${vid}">Speichern</button><button class="btn danger" data-click="delVessel" data-click-a0="${id}" data-click-a1="${vid}">Gefäß entfernen</button></div>`);return}
const pre=!i.unk&&i.total>0&&!i.vessels.length;const u=pre?pickU(i.total,i.kind):defUnit(i.kind);VS.typ=i.kind==='p'?'stueck':i.kind==='v'?'flasche':'dose';VS.ort='';
openSheet(`<h2>Gefäß hinzufügen</h2><div class="vt" id="vt">${Object.keys(VT).map(k=>`<button type="button" data-t="${k}" class="${k===VS.typ?'on':''}">${vic(k,'currentColor',26)}${VT[k].n}</button>`).join('')}</div>
<div class="two" style="align-items:end"><label class="fld"><span>Anzahl</span><input id="vn" inputmode="numeric" value="1"></label><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" placeholder="200" value="${pre?nf(i.total/U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert. Ist noch keine Menge eingetragen, setzt die App Anzahl × Nenninhalt.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveVessel" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
document.querySelectorAll('#vt button').forEach(b=>b.onclick=()=>{VS.typ=b.dataset.t;document.querySelectorAll('#vt button').forEach(x=>x.classList.toggle('on',x===b))})}
export function saveVessel(){return saveVessel_L2.apply(this,arguments)}
export function saveFill(){return saveFill_L2.apply(this,arguments)}
export function delVessel(){return delVessel_L2.apply(this,arguments)}
export function saveBezug(){return saveBezug_L2.apply(this,arguments)}
export function sheetShop(){return sheetShop_L2.apply(this,arguments)}
export function saveShop(){return saveShop_L2.apply(this,arguments)}
export function sheetDel(id){const i=getI(id);openSheet(`<h2>Rohstoff entfernen?</h2><div style="font-size:.9rem">„${esc(i.name)}“ wird mit allen Gefäßen, Texten und Preisen aus deinem Lager gelöscht. Der Katalog bleibt unverändert.</div><div class="btns"><button class="btn danger" data-click="doDel" data-click-a0="${id}">Entfernen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function doDel(){return doDel_L2.apply(this,arguments)}
export function sugAmount(i){return i.min>0?Math.max(i.min*2-i.total,i.min):(i.kind==='w'||i.kind==='v'?100:1)}
export function sheetSug(){const sug=Z.S.items.filter(needs);if(!sug.length){Z.closeSheet();return}openSheet(`<h2>Unter Mindestbestand</h2><div class="s" style="margin-bottom:6px">Wähle aus, was auf die Einkaufsliste soll.</div>${sug.map(i=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="sg" value="${i.id}" checked><div style="flex:1;min-width:0"><div style="font-weight:500;overflow-wrap:anywhere">${esc(i.name)}</div><div class="s">${fmt(i.total,i.kind)}${i.min?' · Min. '+fmt(i.min,i.kind):''} · Vorschlag ${fmt(sugAmount(i),i.kind)}</div></div></label>`).join('')}<div class="btns"><button class="btn" data-click="addSelected">Auf die Liste setzen</button></div>`)}
export function addSelected(){const ids=[...document.querySelectorAll('.sg:checked')].map(e=>e.value);ids.forEach(id=>{const i=getI(id);const c=cheapest(i);Z.S.shop.push({id:uid(),item:id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();Z.closeSheet();tab('einkauf');toast('Auf die Liste übernommen')}
export function addSuggest(){Z.S.items.filter(needs).forEach(i=>{const c=cheapest(i);Z.S.shop.push({id:uid(),item:i.id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();tab('einkauf');toast('Auf die Liste übernommen')}
export function setLief(id,l){const s=Z.S.shop.find(x=>x.id===id);s.lief=s.lief===l?'':l;save();einkauf()}
export function delShop(){return delShop_L2.apply(this,arguments)}
export function sheetLief(l){const c=Z.S.lief[l]||{frei:0,versand:0};openSheet(`<h2>Versand: ${esc(l)}</h2><label class="fld"><span>Versandkostenfrei ab (€)</span><input id="f1" inputmode="decimal" value="${c.frei||''}"></label><label class="fld"><span>Versandkosten darunter (€)</span><input id="f2" inputmode="decimal" value="${c.versand||''}"></label><div class="btns"><button class="btn" id="sv">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
$('#sv').onclick=()=>{Z.S.lief[l]={frei:num(val('f1'))||0,versand:num(val('f2'))||0};save();Z.closeSheet();einkauf()}}
export function sheetAddShop(){openSheet(`<h2>Rohstoff zur Einkaufsliste</h2><input id="as" placeholder="Rohstoff im Lager suchen …" autocomplete="off" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit"><div id="ah"></div>`);
const f=()=>{const q=val('as').trim().toLowerCase();const l=Z.S.items.filter(i=>!q||i.name.toLowerCase().includes(q)).slice(0,8);$('#ah').innerHTML=l.map(i=>`<div class="hit" data-click="sheetShop" data-click-a0="${i.id}"><b>${esc(i.name)}</b><div class="s">${fmt(i.total,i.kind)} im Lager</div></div>`).join('')||'<div class="hint">Nichts gefunden.</div>'};$('#as').oninput=f;f()}
export function sheetBought(sid){const s=Z.S.shop.find(x=>x.id===sid);const i=getI(s.item);const u=pickU(s.menge,i.kind);openSheet(`<h2>Gekauft</h2><div style="font-size:.9rem;font-weight:500">${esc(i.name)}</div>
<div class="two"><label class="fld"><span>Gelieferte Menge</span><input id="b1" inputmode="decimal" value="${nf(s.menge/U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="b2">${unitSelD(i,u)}</select></label></div>
<label class="chk"><input type="checkbox" id="b3" checked> Zum Lagerbestand addieren</label><div class="hint">Setzt außerdem „Zuletzt bestellt“ auf heute und nimmt den Rohstoff von der Liste.</div>
<div class="btns"><button class="btn" data-click="doBought" data-click-a0="${sid}">Eintragen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function doBought(){return doBought_L2.apply(this,arguments)}
export function exportText(l){const rows=Z.S.shop.filter(s=>getI(s.item)&&(l==='*'||s.lief===l));const g={};rows.forEach(s=>{(g[s.lief||'Lieferant offen']=g[s.lief||'Lieferant offen']||[]).push(s)});return Object.keys(g).map(k=>k+'\n'+g[k].map(s=>'- '+getI(s.item).name+': '+fmt(s.menge,getI(s.item).kind)).join('\n')).join('\n\n')}
export function sheetExport_L1(){openSheet(`<h2>Export</h2>`+[['cart','Einkaufsliste','Nach Lieferant oder als ganze Liste',"sheetExpShop"],['export','Bestandstabelle','Mit Filter, als Excel, CSV oder Text',"sheetExpStock"],['shield','Sicherung der ganzen App','Zum Wiederherstellen, z. B. auf einem neuen Handy',"sheetBackup"]].map(x=>`<div class="row" style="padding:0 2px" ${CA(x[3])}><div style="width:32px;display:flex;justify-content:center">${ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b><div class="s">${x[2]}</div></div>${ic('chev','var(--sub)',18)}</div>`).join(''))}
export function showExport(l){const t=exportText(l);openSheet(`<h2>Einkaufsliste</h2><textarea id="bk" readonly style="width:100%;height:170px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.85rem">${esc(t)}</textarea><div class="btns"><button class="btn" data-click="cp">${ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
export function cp(){const e=$('#bk');e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast('Kopiert'),()=>{document.execCommand('copy');toast('Kopiert')})}catch(x){try{document.execCommand('copy');toast('Kopiert')}catch(_){}}}
Z.OBS=null;
Z.NEU={c:null};
export function sheetMehr_L1(){const g=(t,a)=>`<div class="cap" style="margin:12px 0 0">${t}</div>`+a.map(x=>`<div class="row" style="padding:0 2px" ${CA(x[2])}><div style="width:32px;display:flex;justify-content:center">${ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b></div>${ic('chev','var(--sub)',18)}</div>`).join('');
const soonT="closeSheet_toast_Kommt";
openSheet(g('Arbeiten',[['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"closeSheet_tab_einkauf"],['stat','Statistik',"closeSheet_go_stat"],['export','Export',"sheetExport"]])+g('Daten',[['import','Import',"__imp_click"],['shield','Sicherung',"sheetBackup"],['refresh','Katalog aktualisieren',"sheetCatUpd"],['trash','Alle Daten löschen',"sheetClear"]])+g('App',[['gear','Einstellungen',"sheetSettings"],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]])+'<input type="file" id="imp" accept=".json,.csv,.xlsx,.txt,.tsv,text/csv,application/json" style="display:none" data-change="doImport">')}
Object.assign(ACTIONS,{
  "hubZurueck":function(event,a){location.href='/'}
});
export function doExportOld(){const j=JSON.stringify(Z.S);openSheet(`<h2>Sicherung</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text und speichere ihn in einer Datei (.json). Zum Wiederherstellen unter Mehr › Import wählen.</div><textarea id="bk" readonly style="width:100%;height:140px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.72rem">${esc(j)}</textarea><div class="btns"><button class="btn" data-click="cp">${ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
export function doImportOld(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!d.items)throw 0;Z.S=d;Z.S.items=Z.S.items.map(normI);save();tab('lager');toast('Sicherung eingelesen')}catch(e){toast('Datei nicht lesbar')}})}
function sheetClear(){openSheet(`<h2>Alle Daten löschen?</h2><div style="font-size:.9rem">Entfernt die Beispielartikel und alles, was du angelegt hast. Der Katalog bleibt.</div><div class="btns"><button class="btn danger" data-click="S_items_shop">Alles löschen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function scan(){$('#main').innerHTML=`<div class="scan"><div class="vf"></div><div style="display:flex;gap:22px;justify-content:center;margin-bottom:14px;color:#fff">${ic('cam','#fff',40)}${ic('barcode','#fff',40)}${ic('photo','#fff',40)}</div><div style="font-size:.88rem">Kamera-Scan (Barcode, QR, Etikett) ist in diesem Prototyp noch nicht aktiv.</div><button class="btn" style="margin-top:18px;background:#7FC59B;color:#0F1A14" data-click="sheetNeu_2">Stattdessen Rohstoff per Name anlegen</button></div>`}
Z.scan=scan;
Object.assign(ACTIONS,{
  "sheetNeu_2":function(event,a){sheetNeu()},
  "closePick":function(event,a){closePick()},
  "doPick":function(event,a){doPick(V(a[0]))},
  "Q_seg_lager":function(event,a){Q.seg=V(a[0]);lager()},
  "Q_seg_lager_2":function(event,a){Q.seg=0;lager()},
  "Q_view_uebersicht":function(event,a){Q.view='uebersicht';lager()},
  "Q_view_liste":function(event,a){Q.view='liste';lager()},
  "saveCols":function(event,a){saveCols()},
  "Q_seg_lager_3":function(event,a){Q.seg=2;lager()},
  "go_check":function(event,a){go('check','')},
  "Q_cat_dataset":function(event,a){Q.cat=this.dataset.k;Q.view='liste';lager()},
  "pickCatFilter":function(event,a){pickCatFilter()},
  "pickGap":function(event,a){pickGap()},
  "pickSort":function(event,a){pickSort()},
  "Q_dir_lbody":function(event,a){Q.dir*=-1;lbody()},
  "sheetCols":function(event,a){sheetCols()},
  "lagerReset":function(event,a){lagerReset();return false},
  "setSort_name":function(event,a){setSort('name')},
  "sheetNeu_Q_q":function(event,a){sheetNeu(Q.q)},
  "go_check_dataset":function(event,a){go('check',this.dataset.k)},
  "ckAll":function(event,a){ckAll()},
  "toggleCat":function(event,a){toggleCat(a[0])},
  "sheetBezug":function(event,a){sheetBezug(a[0],a[1])},
  "sheetVessel":function(event,a){sheetVessel(a[0],a[1])},
  "pickArtOrt":function(event,a){pickArtOrt()},
  "href_https_www":function(event,a){this.href='https://www.google.com/search?q='+encodeURIComponent((val('f_name')||'')+' INCI')},
  "sheetPaste":function(event,a){sheetPaste()},
  "sheetProduct_2":function(event,a){sheetProduct(a[0])},
  "inciConfirm":function(event,a){inciConfirm(a[0])},
  "cancelEdit":function(event,a){cancelEdit()},
  "saveArt":function(event,a){saveArt(a[0])},
  "sheetMenge":function(event,a){sheetMenge(a[0])},
  "sheetShop":function(event,a){sheetShop(a[0])},
  "used":function(event,a){used(a[0])},
  "labelFor":function(event,a){labelFor(a[0])},
  "sheetVessel_2":function(event,a){sheetVessel(a[0])},
  "sheetBezug_2":function(event,a){sheetBezug(a[0])},
  "R_edit_draw":function(event,a){Z.R.edit=true;draw()},
  "sheetDel":function(event,a){sheetDel(a[0])},
  "R_edit_draw_2":function(event,a){Z.R.edit=false;draw()},
  "saveMenge":function(event,a){saveMenge(a[0])},
  "pickOrt":function(event,a){pickOrt()},
  "saveVessEdit":function(event,a){saveVessEdit(a[0],a[1])},
  "delVessel":function(event,a){delVessel(a[0],a[1])},
  "saveVessel":function(event,a){saveVessel(a[0])},
  "value___n_newLiefFromBezug":function(event,a){if(this.value==='__n')newLiefFromBezug(a[0],a[1])},
  "saveBezug":function(event,a){saveBezug(a[0])},
  "saveShop":function(event,a){saveShop(a[0])},
  "doDel":function(event,a){doDel(a[0])},
  "sheetSug":function(event,a){sheetSug()},
  "sheetAddShop":function(event,a){sheetAddShop()},
  "E_mode_liste":function(event,a){E.mode='liste';einkauf()},
  "E_mode_lief":function(event,a){E.mode='lief';einkauf()},
  "sheetBought":function(event,a){sheetBought(a[0])},
  "delShop":function(event,a){delShop(a[0])},
  "setLief_dataset_l":function(event,a){setLief(a[0],this.dataset.l)},
  "sheetLief_dataset_l":function(event,a){sheetLief(this.dataset.l)},
  "addSelected":function(event,a){addSelected()},
  "doBought":function(event,a){doBought(a[0])},
  "cp":function(event,a){cp()},
  "saveNeu":function(event,a){saveNeu(0)},
  "saveNeu_2":function(event,a){saveNeu(1)},
  "pickHit":function(event,a){pickHit(a[0])},
  "S_expert_checked_3":function(event,a){Z.S.expert=this.checked;save();sheetSettings()},
  "S_items_shop":function(event,a){Z.S={items:[],shop:[],lief:{'Dragon Spice':{frei:0,versand:0},'Spinnrad':{frei:0,versand:0}},seeded:true};save();tab('lager')},
  "Q_seg_lager_4":function(event,a){Q.seg=1;lager()},
  "setSort":function(event,a){setSort(a[0])},
  "pickKat":function(event,a){pickKat()},
  "pickForm":function(event,a){pickForm()},
  "closeSheet_toast_Kommt":function(event,a){Z.closeSheet();toast('Kommt in einer späteren Version')}
});
