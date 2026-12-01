import {NS} from './ns.js';
NS.sheetMehr_L2=sheetMehr_L2;NS.sheetImport_L1=sheetImport_L1;NS.sheetImport=sheetImport;NS.impTpl=impTpl;NS.sheetExport_L2=sheetExport_L2;NS.fmtRadios_L2=fmtRadios_L2;NS.outFile_L2=outFile_L2;NS.pdfOut=pdfOut;NS.sheetBackup_L3=sheetBackup_L3;NS.sheetSettings_L2=sheetSettings_L2;NS.go_L2=go_L2;NS.tab_L2=tab_L2;NS.back_L2=back_L2;NS.sheetShop_L2=sheetShop_L2;NS.packPick=packPick;NS.sheetNeu_L2=sheetNeu_L2;NS.neuFoto=neuFoto;NS.cropOk_L2=cropOk_L2;
/* ---------- v1.1: Menüs aufgeräumt, Rückgängig im Kontext, Packungsgrößen ---------- */
const shEl=()=>document.getElementById('sheet');
NS.shEl=shEl;
const rowH=x=>`<div class="row" style="padding:6px 2px" ${NS.CA(x[3])}><div style="width:32px;display:flex;justify-content:center">${NS.ic(x[0],x[4]||'var(--pri)')}</div><div class="t"><b${x[4]?` style="color:${x[4]}"`:''}>${x[1]}</b>${x[2]?`<div class="s">${x[2]}</div>`:''}</div>${NS.ic('chev','var(--sub)',18)}</div>`;
NS.rowH=rowH;

/* Mehr-Menü */
function sheetMehr_L2(){const g=(t,a)=>`<div class="cap" style="margin:12px 0 0">${t}</div>`+a.map(x=>rowH([x[0],x[1],'',x[2]])).join('');
NS.openSheet(g('Arbeiten',[['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"tab_einkauf_closeSheet"],['stat','Statistik',"closeSheet_go_stat"]])+g('Daten',[['import','Import',"sheetImport"],['export','Export',"sheetExport"],['shield','Sicherung',"sheetBackup"],['refresh','Katalog aktualisieren',"sheetCatUpd"]])+g('App',[['gear','Einstellungen',"sheetSettings"],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]]))}

/* Import: erst erklären, dann Dateiauswahl */
function sheetImport_L1(){NS.openSheet(`<h2>Import</h2><div class="s" style="margin-bottom:6px">Hol Listen in dein Lager. Neue Rohstoffe werden angelegt, bei vorhandenen kommen neue Preise dazu. Du siehst vorher eine Vorschau, es wird nichts ohne Bestätigung geändert.</div>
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
function sheetImport(){return NS.sheetImport_L3.apply(this,arguments)}
function impTpl(){NS.dlFile('inciheinz-vorlage.csv','﻿Name;INCI;Kategorie;Menge;Einheit;Preis;Datum;Lieferant;EAN;MHD;Verwendung;Notiz\r\n"Sheabutter Bio";"Butyrospermum Parkii Butter";"Butter & Wachs";250;g;5,90;05.11.2026;"Beispiel-Shop";;;"Körperbutter";\r\n','text/csv;charset=utf-8');NS.toast('Vorlage gespeichert')}

/* Export: nur Tabellen, mit PDF */
function sheetExport_L2(){NS.openSheet(`<h2>Export</h2><div class="s" style="margin-bottom:6px">Tabellen zum Bestellen, Weitergeben oder Weiterarbeiten. Formate: Excel, CSV, PDF oder Text zum Teilen per E-Mail oder Messenger.</div>`+[['cart','Einkaufsliste','Nach Lieferant oder als ganze Liste',"sheetExpShop"],['export','Bestandstabelle','Mit Filter und Spaltenauswahl',"sheetExpStock"]].map(x=>rowH(x)).join('')+`<div class="hint" style="margin:10px 0 0">Eine Sicherung der ganzen App speicherst du unter Mehr › Sicherung.</div>`)}
function fmtRadios_L2(){return `<div class="cap" style="margin:14px 0 2px">Format</div>`+[['xlsx','Excel (.xlsx)','öffnet sich überall korrekt'],['csv','CSV (.csv)','UTF-8 mit Semikolon, für Tabellen-Programme'],['pdf','PDF','zum Ansehen, Drucken oder Senden'],['txt','Text','kopieren oder per E-Mail und Messenger teilen']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xf" value="${f[0]}" ${NS.XF===f[0]?'checked':''} data-change="XF_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}
function outFile_L2(base,head,rows,fmt,txt,sheet){if(fmt==='pdf'){pdfOut(base,head,rows,sheet);return}return NS.outFile_L1(base,head,rows,fmt,txt,sheet)}
function pdfOut(base,head,rows,title){const h=`<!doctype html><html><head><meta charset="utf-8"><title>${NS.esc(base)}</title><style>body{font:12px/1.4 sans-serif;margin:16px;color:#111}h1{font-size:16px;margin:0 0 10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}</style></head><body><h1>${NS.esc(title||'INCIheinz')} · ${NS.dde(NS.today())}</h1><table><tr>${head.map(x=>`<th>${NS.esc(x)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(v=>`<td>${NS.esc(String(NS.csvNum(v==null?'':v)))}</td>`).join('')}</tr>`).join('')}</table></bo`+`dy></ht`+`ml>`;
NS.closeSheet();const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){NS.toast('Drucken nicht möglich')}setTimeout(()=>f.remove(),120000)};f.srcdoc=h}

/* Sicherung: Backup speichern, laden, Rückgängig, Löschen */
function sheetBackup_L3(){const bk=NS.S.lastBackup?'Letzte Sicherung: '+NS.dde(NS.S.lastBackup):'Noch keine Sicherung erstellt.';
NS.openSheet(`<h2>Sicherung</h2><div class="s" style="margin-bottom:6px">Deine Daten liegen nur auf diesem Gerät, es gibt keine Cloud. Ein Backup ist eine einzige Datei mit allem, auch den Fotos. Du brauchst sie für ein neues Handy oder nach dem Löschen der App-Daten.</div><div class="s" style="font-weight:600">${bk}</div>
<div style="margin-top:6px">${rowH(['shield','Backup speichern','Datei im Ordner „Downloads“, danach an einen sicheren Ort kopieren',"doBackup"])}${rowH(['import','Backup laden','Stellt den Stand einer Sicherungsdatei wieder her (.json)',"__impb_click"])}${NS.UNDO?rowH(['refresh','Letzte Änderung rückgängig',NS.esc(NS.UNDO.label),"closeSheet_doUndo_2"]):''}</div>
<input type="file" id="impb" accept=".json,application/json" style="display:none" data-change="doImport">
<div style="height:26px"></div><div class="cap" style="margin:0 0 2px;color:var(--err)">Gefahrenbereich</div>${rowH(['trash','Alle Daten löschen','Speichere vorher ein Backup',"sheetClear",'var(--err)'])}`)}

/* Einstellungen: Bereiche klar trennen */
function sheetSettings_L2(){NS.sheetSettings_L1();const s=shEl();if(!s)return;s.querySelectorAll('.cap').forEach(c=>{c.style.cssText+=';font-size:1rem;font-weight:700;color:var(--pri);letter-spacing:0;text-transform:none;border-bottom:2px solid var(--muted);padding-bottom:6px;margin-bottom:8px'});
s.querySelectorAll('div').forEach(d=>{const h=d.getAttribute('style')||'';if(/^height:(18|22)px$/.test(h.trim())){d.style.height='30px'}})}

/* Rückgängig: bleibt bis zum Schließen oder Seitenwechsel, mit Namen */
/* undoOffer: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
/* showUndo: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function go_L2(){NS.hideUndo();return NS.go_L1.apply(this,arguments)}
function tab_L2(){NS.hideUndo();return NS.tab_L1.apply(this,arguments)}
function back_L2(){NS.hideUndo();return NS.back_L1.apply(this,arguments)}
const UNDO_BAR=new Set(['doDel','delVessel','impGo','restoreAll','restoreMerge','prodApply','delFoto','delLief','delShop']);
NS.UNDO_BAR=UNDO_BAR;
NS.TOASTED=0;
/* toast: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
/* undoWrap: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */

/* Packungsgrößen als Auswahl bei der Einkaufsliste */
function sheetShop_L2(id){NS.sheetShop_L1(id);const i=NS.getI(id),s=shEl();if(!i||!s)return;const m=new Map();i.bezug.forEach(b=>{if(!(b.menge>0))return;const k=Math.round(b.menge*1000)/1000;const o=m.get(k);if(!o||b.preis<o.preis)m.set(k,b)});
const L=[...m.entries()].sort((a,b)=>a[0]-b[0]).slice(0,6);if(!L.length)return;
const chips=L.map(([k,b])=>{const u=NS.pickU(k,i.kind);const v=Math.round(k/NS.U[u].f*1000)/1000;return `<button type="button" class="pill" data-click="packPick" data-click-a0="${v}" data-click-a1="${u}" data-click-a2="${NS.esc(b.lief||'').replace(/'/g,"\\'")}">${NS.nf(v,3)} ${u}${b.preis>0?' · '+NS.eur(b.preis):''}</button>`}).join(' ');
const two=s.querySelector('.two');if(two)two.insertAdjacentHTML('beforebegin',`<div class="cap" style="margin:12px 0 4px">Erhältliche Packungen</div><div style="display:flex;gap:8px;flex-wrap:wrap">${chips}</div>`)}
function packPick(v,u,lief){const a=document.getElementById('f1'),b=document.getElementById('f2'),c=document.getElementById('f3');if(a)a.value=String(v).replace('.',',');if(b)b.value=u;if(c&&lief&&[...c.options].some(o=>o.value===lief||o.text===lief))c.value=lief}

/* Neuer Rohstoff mit Foto */
function sheetNeu_L2(pre,ean,foto){NS.sheetNeu_L1(pre,ean,foto);const s=shEl();if(!s)return;const p=[...s.querySelectorAll('button.pill')].find(b=>/Produktseite/.test(b.textContent));if(!p)return;
if(NS.NEU.foto){p.insertAdjacentHTML('beforebegin',`<img src="${NS.NEU.foto}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover;vertical-align:middle;margin:8px 8px 0 0">`);p.textContent='Foto ändern'}else p.textContent='Mit Foto anlegen';p.setAttribute('data-click','neuFoto')}
function neuFoto(){const pre=NS.val('n1'),ean=NS.NEU.ean;NS.photoPick('cam');NS.PH.neu={pre,ean}}
function cropOk_L2(){if(NS.PH&&NS.PH.neu){const n=NS.PH.neu;const cv=document.createElement('canvas');cv.width=cv.height=480;NS.cropDraw(cv);const d=cv.toDataURL('image/jpeg',.82);try{URL.revokeObjectURL(NS.PH.url)}catch(_){}NS.PH.img=null;NS.PH.neu=null;NS.sheetNeu(n.pre,n.ean,d);return}return NS.cropOk_L1()}
Object.assign(NS.ACTIONS,{
  "doImport":function(event,a){NS.doImport(this)},
  "__imp_click":function(event,a){NS.$('#imp').click()},
  "impTpl":function(event,a){impTpl()},
  "XF_value":function(event,a){NS.XF=this.value},
  "packPick":function(event,a){packPick(NS.V(a[0]),a[1],a[2])},
  "sheetLabels":function(event,a){NS.sheetLabels()},
  "tab_einkauf_closeSheet":function(event,a){NS.tab('einkauf');NS.closeSheet()},
  "closeSheet_go_stat":function(event,a){NS.closeSheet();NS.go('stat')},
  "sheetImport":function(event,a){sheetImport()},
  "sheetExport":function(event,a){NS.sheetExport()},
  "sheetCatUpd":function(event,a){NS.sheetCatUpd()},
  "sheetSettings":function(event,a){NS.sheetSettings()},
  "sheetHilfe":function(event,a){NS.sheetHilfe()},
  "sheetInfo":function(event,a){NS.sheetInfo()},
  "sheetExpShop":function(event,a){NS.sheetExpShop()},
  "sheetExpStock":function(event,a){NS.sheetExpStock()},
  "doBackup":function(event,a){NS.doBackup()},
  "__impb_click":function(event,a){NS.$('#impb').click()},
  "sheetClear":function(event,a){NS.sheetClear()},
  "neuFoto":function(event,a){neuFoto()}
});
