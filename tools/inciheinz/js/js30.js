import {NS} from './ns.js';
NS.sheetAppSet_L3=sheetAppSet_L3;NS.sheetSetSich=sheetSetSich;NS.sheetSetMengen=sheetSetMengen;NS.sheetSetHilfe=sheetSetHilfe;NS.sheetSetExp=sheetSetExp;NS.sheetSetTest=sheetSetTest;NS.accSet_L2=accSet_L2;NS.lbHead=lbHead;NS.lbList=lbList;NS.lbSearch=lbSearch;NS.lbPickOne=lbPickOne;NS.sheetLabels_L3=sheetLabels_L3;NS.lbRender_L3=lbRender_L3;
/* ---------- Einstellungen (Mehr › Einstellungen): schlanke Liste, jede Auswahl öffnet eine eigene Seite mit Pfeil zurück zur Liste ---------- */
const setSub=(t,body)=>NS.openSheet(`<h2>${t}</h2>${body}`);
NS.setSub=setSub;
const setMain=function(){const L={de:'Deutsch',en:'English',es:'Español'}[NS.LANG]||'Deutsch';
return (`<h2>Einstellungen</h2><div class="s" style="margin-bottom:8px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>`
+NS.rowH(['waves','Sprache',L,"pickLang"])
+NS.rowH(['waves','Meine Sprache (Zielsprache)',{de:'Deutsch',en:'English',es:'Español'}[NS.mutL()]||'Deutsch',"sheetMutLang"])
+NS.rowH(['shield','Sichern und zurücknehmen','Sicherung der ganzen App, letzte Änderung rückgängig',"sheetSetSich"])
+NS.rowH(['refresh','Katalog',(NS.S.catmeta&&NS.S.catmeta.version?'Katalog '+NS.esc(NS.S.catmeta.version):'Grundkatalog der App')+' · '+NS.CAT.length+' Einträge',"sheetCatUpd"])
+NS.rowH(['cube','Mengeneinstellungen','Genauigkeit der Mengen',"sheetSetMengen"])
+NS.rowH(['book','Hilfe','Anleitung und Info',"sheetSetHilfe"])+NS.kiRow()
+NS.rowH(['gear','Expertenmodus',NS.S.expert?'An':'Aus',"sheetSetExp"])
+(NS.S.expert?NS.rowH(['flask','Testbetrieb','Testdaten laden und entfernen',"sheetSetTest"]):''))};
NS.setMain=setMain;
function sheetAppSet_L3(){NS.SETCTX='app';NS.openSheet(setMain())}
/* Die Liste, zu der der Pfeil zurückführt, wird beim Schließen der Unterseite aus dem Zwischenspeicher geholt: dort auffrischen */
const setNavFix=()=>{const x=NS.SNAV[NS.SNAV.length-1];if(x&&x.t==='Einstellungen')x.h=setMain()};
NS.setNavFix=setNavFix;
function sheetSetSich(){setSub('Sichern und zurücknehmen',NS.rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])+(NS.UNDO?NS.rowH(['refresh','Letzte Änderung rückgängig',NS.esc(NS.UNDO.label),"closeSheet_doUndo_2"]):NS.rowH(['refresh','Letzte Änderung rückgängig','Noch nichts zum Zurücknehmen','','var(--sub)'])))}
function sheetSetMengen(){setSub('Mengeneinstellungen',NS.accHtml())}
function sheetSetHilfe(){setSub('Hilfe',NS.rowH(['book','Anleitung','',"sheetHilfe"])+NS.rowH(['info','Info','',"sheetInfo"]))}
function sheetSetExp(){setSub('Expertenmodus',`<label class="chk" style="margin:0 0 4px"><input type="checkbox" ${NS.S.expert?'checked':''} data-change="S_expert_checked_2"> Expertenmodus (Entwickleroptionen)</label>${NS.S.expert?NS.expertCard():'<div class="s" style="margin-top:8px">Schaltet zusätzliche Einheiten und den Testbetrieb frei.</div>'}`)}
function sheetSetTest(){setSub('Testbetrieb',`<div class="s" style="margin-bottom:6px">Zum Ausprobieren. Testdaten sind nicht geprüft und nicht zum Nachmischen gedacht.</div>${NS.demoBlockHtml()}`)}
function accSet_L2(w,v){if(w==='l')NS.S.lagerDec=v;else NS.S.rezStep=v;NS.save();try{NS.draw()}catch(e){}sheetSetMengen()}

/* ---------- Etikettendruck: Rohstoffe über Suchzeile auswählen, Druckliste darunter ---------- */
function lbHead(){const n=NS.S.items.filter(i=>NS.LB.sel[i.id]).length;const h=document.getElementById('lbhead');if(h)h.textContent=n?`Druckliste · ${n} ${n===1?'Rohstoff':'Rohstoffe'}`:'Druckliste'}
function lbList(){const l=NS.S.items.filter(i=>NS.LB.sel[i.id]).sort((a,b)=>a.name.localeCompare(b.name,'de'));const e=document.getElementById('lbl');if(!e)return;
e.innerHTML=l.length?l.map(i=>`<div class="row" style="padding:4px 0;cursor:default;align-items:center"><div class="t" style="min-width:0"><span style="overflow-wrap:anywhere">${NS.esc(i.name)}</span>${i.gedr?` <span class="s">· gedruckt ${NS.dde(i.gedr)}</span>`:''}</div><button class="ib" style="color:var(--sub)" data-click="LB_sel_lbList" data-click-a0="${i.id}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join(''):'<div class="s" style="padding:8px 0">Noch nichts gewählt. Suche oben nach einem Rohstoff und tippe ihn an.</div>';lbHead()}
function lbSearch(v){window.__lbq=v;const e=document.getElementById('lbres');if(!e)return;const q=NS.FOLD(String(v||'').trim());if(!q){e.innerHTML='';return}
const r=NS.S.items.filter(i=>!NS.LB.sel[i.id]&&(NS.FOLD(i.name).includes(q)||NS.FOLD(i.inci||'').includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'de')).slice(0,12);
e.innerHTML=r.length?`<div style="border:1px solid var(--line);border-radius:12px;padding:2px 12px;margin-bottom:8px">${r.map(i=>`<div class="row" style="padding:8px 0;cursor:pointer" data-click="lbPickOne" data-click-a0="${i.id}"><div class="t" style="min-width:0"><span style="overflow-wrap:anywhere">${NS.esc(i.name)}</span></div><span class="s">hinzufügen</span></div>`).join('')}</div>`:'<div class="s" style="margin-bottom:8px">Nichts gefunden oder schon in der Druckliste.</div>';try{if(NS.LANG!=='de')NS.trWalk(e)}catch(x){}}
function lbPickOne(id){NS.LB.sel[id]=true;const q=document.getElementById('lbq');if(q)q.value='';window.__lbq='';lbSearch('');lbList();NS.lbRender2()}
function sheetLabels_L3(){NS.sheetLabels_L2.apply(this,arguments);const l=document.getElementById('lbl');if(!l)return;
l.insertAdjacentHTML('beforebegin',`<div class="search" style="margin:4px 0 8px"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input id="lbq" placeholder="Rohstoff suchen" data-input="lbSearch_value"></div><div id="lbres"></div><div class="cap" id="lbhead" style="margin:10px 0 4px">Druckliste</div>`);
l.style.maxHeight='32vh';lbList();try{if(NS.LANG!=='de')NS.trWalk(document.getElementById('sheet'))}catch(x){}}
function lbRender_L3(){const l=document.getElementById('lbl');const keep=l?l.innerHTML:'';NS.lbRender_L2.apply(this,arguments);lbList()}
Object.assign(NS.ACTIONS,{
  "S_expert_checked_2":function(event,a){NS.S.expert=this.checked;NS.save();setNavFix();sheetSetExp()},
  "LB_sel_lbList":function(event,a){NS.LB.sel[a[0]]=false;lbList();NS.lbRender2();lbSearch(window.__lbq||'')},
  "lbPickOne":function(event,a){lbPickOne(a[0])},
  "lbSearch_value":function(event,a){lbSearch(this.value)},
  "sheetMutLang":function(event,a){NS.sheetMutLang()},
  "sheetSetSich":function(event,a){sheetSetSich()},
  "sheetSetMengen":function(event,a){sheetSetMengen()},
  "sheetSetHilfe":function(event,a){sheetSetHilfe()},
  "sheetSetExp":function(event,a){sheetSetExp()},
  "sheetSetTest":function(event,a){sheetSetTest()}
});
