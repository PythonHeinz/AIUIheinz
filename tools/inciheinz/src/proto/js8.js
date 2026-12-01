import {NS} from './ns.js';
NS.dlBlob=dlBlob;NS.crc32=crc32;NS.zipStore=zipStore;NS.xlsxBlob=xlsxBlob;NS.outFile_L1=outFile_L1;NS.outFile=outFile;NS.sheetText=sheetText;NS.xtCopy=xtCopy;NS.xtShare=xtShare;NS.fmtRadios_L1=fmtRadios_L1;NS.fmtRadios=fmtRadios;NS.sheetExpShop=sheetExpShop;NS.shopGo=shopGo;NS.xsFilter=xsFilter;NS.sheetExpStock=sheetExpStock;NS.xsSet=xsSet;NS.xsCnt=xsCnt;NS.xsRender=xsRender;NS.xsGo=xsGo;NS.sheetBackup_L1=sheetBackup_L1;NS.sheetBackup=sheetBackup;
/* ================= v0.9: Export (Excel/CSV/Text), Sicherungs-Info ================= */
function dlBlob(name,blob){if(NS.SHARE22&&navigator.share&&navigator.canShare){try{const f=new File([blob],name,{type:blob.type||'application/octet-stream'});if(navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(e=>{if(!e||e.name!=='AbortError')NS.dl22(name,blob)});return}}catch(_){}}NS.dl22(name,blob)}
function crc32(u8){if(!crc32.t){crc32.t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crc32.t[n]=c>>>0}}let crc=-1;for(let i=0;i<u8.length;i++)crc=crc32.t[(crc^u8[i])&255]^(crc>>>8);return (crc^-1)>>>0}
function zipStore(files,mime){const enc=new TextEncoder();const parts=[],cd=[];let off=0;const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
files.forEach(f=>{const nm=enc.encode(f.name),data=enc.encode(f.text),crc=crc32(data),sz=data.length;
const lh=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(sz),...u32(sz),...u16(nm.length),...u16(0)]);
parts.push(lh,nm,data);cd.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(sz),...u32(sz),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);off+=lh.length+nm.length+sz});
const cl=cd.reduce((a,b)=>a+b.length,0);const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cl),...u32(off),0,0]);
return new Blob([...parts,...cd,end],{type:mime})}
const xe=s=>String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
NS.xe=xe;
const colL=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
NS.colL=colL;
function xlsxBlob(head,rows,sheet){const all=[head].concat(rows);const wid=head.map((h,c)=>Math.min(46,Math.max(8,...all.map(r=>String(r[c]==null?'':r[c]).length))+2));
const cell=(v,r,c,st)=>{const ref=colL(c)+(r+1);if(typeof v==='number'&&isFinite(v))return `<c r="${ref}"${st?' s="1"':''}><v>${v}</v></c>`;if(v===''||v==null)return '';return `<c r="${ref}" t="inlineStr"${st?' s="1"':''}><is><t xml:space="preserve">${xe(v)}</t></is></c>`};
const sd=all.map((r,ri)=>`<row r="${ri+1}">${r.map((v,c)=>cell(v,ri,c,ri===0)).join('')}</row>`).join('');
const sh=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${wid.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${sd}</sheetData></worksheet>`;
const F=[{name:'[Content_Types].xml',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'},
{name:'_rels/.rels',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
{name:'xl/workbook.xml',text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${xe(sheet||'INCIheinz')}" sheetId="1" r:id="rId1"/></sheets></workbook>`},
{name:'xl/_rels/workbook.xml.rels',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
{name:'xl/styles.xml',text:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'},
{name:'xl/worksheets/sheet1.xml',text:sh}];
return zipStore(F,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
const csvNum=v=>typeof v==='number'?String(Math.round(v*10000)/10000).replace('.',','):v;
NS.csvNum=csvNum;
function outFile_L1(base,head,rows,fmt,txt,sheet){if(fmt==='xlsx'){dlBlob(base+'.xlsx',xlsxBlob(head,rows,sheet));NS.closeSheet();NS.toast('Excel-Datei gespeichert')}
else if(fmt==='csv'){const q=v=>'"'+String(v==null?'':csvNum(v)).replace(/"/g,'""')+'"';dlBlob(base+'.csv',new Blob(['﻿'+[head].concat(rows).map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));NS.closeSheet();NS.toast('CSV-Datei gespeichert')}
else sheetText(txt)}
function outFile(){return NS.outFile_L3.apply(this,arguments)}
function sheetText(txt){NS.openSheet(`<h2>Text</h2><textarea id="xt" readonly style="width:100%;height:220px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.82rem;background:var(--surf);color:var(--txt)">${NS.esc(txt)}</textarea><div class="btns"><button class="btn" data-click="xtCopy">Kopieren</button>${navigator.share?`<button class="btn sec" data-click="xtShare">Teilen</button>`:''}</div>`)}
function xtCopy(){const t=NS.$('#xt');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}NS.toast('Kopiert')}
function xtShare(){navigator.share({text:NS.$('#xt').value}).catch(()=>{})}
NS.XF='xlsx';
function fmtRadios_L1(){return `<div class="cap" style="margin:14px 0 2px">Format</div>`+[['xlsx','Excel (.xlsx)','empfohlen, öffnet sich überall korrekt'],['csv','CSV (.csv)','für Tabellen-Programme, UTF-8 mit Semikolon'],['txt','Text','zum Kopieren oder Teilen, z. B. per Messenger']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xf" value="${f[0]}" ${NS.XF===f[0]?'checked':''} data-change="XF_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}
function fmtRadios(){return NS.fmtRadios_L2.apply(this,arguments)}
/* sheetExport: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
/* Einkaufsliste */
NS.XG='lief';
function sheetExpShop(){if(!NS.S.shop.some(s=>NS.getI(s.item))){NS.sheetMsg('Einkaufsliste leer','Es gibt nichts zu exportieren.');return}NS.XG=NS.E.mode==='liste'?'liste':'lief';
NS.openSheet(`<h2>Einkaufsliste exportieren</h2><div class="cap" style="margin:8px 0 2px">Aufbau</div>${[['lief','Nach Lieferant','sortiert und gruppiert je Lieferant'],['liste','Alle Rohstoffe','eine Liste, alphabetisch']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xg" value="${f[0]}" ${NS.XG===f[0]?'checked':''} data-change="XG_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}${fmtRadios()}<div class="btns"><button class="btn" data-click="shopGo">Exportieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function shopGo(){const rows=NS.S.shop.filter(s=>NS.getI(s.item)).map(s=>{const i=NS.getI(s.item);const u=NS.pickU(s.menge,i.kind);const c=s.lief?NS.cost(s,s.lief):null;const bz=i.bezug.filter(b=>b.lief===s.lief).slice().reverse().sort((a,b)=>a.datum<b.datum?1:a.datum>b.datum?-1:0)[0];return {l:s.lief||'',n:i.name,m:Math.round(s.menge/NS.U[u].f*1000)/1000,u,p:c!=null?Math.round(c*100)/100:'',nr:bz&&bz.nr&&bz.nr!=='[Nr.]'?bz.nr:'',st:NS.fmt(i.total,i.kind)}});
if(NS.XG==='lief')rows.sort((a,b)=>(a.l===''?1:0)-(b.l===''?1:0)||a.l.localeCompare(b.l)||a.n.localeCompare(b.n));else rows.sort((a,b)=>a.n.localeCompare(b.n));
const head=['Lieferant','Rohstoff','Menge','Einheit','Preis (€, geschätzt)','Artikelnr.','Aktuell im Lager'];
let txt='';if(NS.XG==='lief'){let cur=null;rows.forEach(r=>{if(r.l!==cur){cur=r.l;txt+=(txt?'\n':'')+(r.l||'Ohne Lieferant')+'\n'}txt+=`- ${NS.nf(r.m,3)} ${r.u} ${r.n}${r.p!==''?' ('+NS.eur(r.p)+')':''}\n`})}else txt=rows.map(r=>`- ${NS.nf(r.m,3)} ${r.u} ${r.n}${r.l?' ('+r.l+')':''}`).join('\n');
outFile('inciheinz-einkaufsliste-'+NS.today(),head,rows.map(r=>[r.l,r.n,r.m,r.u,r.p,r.nr,r.st]),NS.XF,txt,'Einkaufsliste')}
/* Bestandstabelle */
const XCOLS={name:'Name',inci:'INCI',kat:'Kategorie',menge:'Menge',einheit:'Einheit',ean:'EAN',mhd:'MHD',min:'Mindestmenge',lief:'Lieferant',preis:'Preis (€)',pmenge:'Preis für Menge',verw:'Verwendung',notiz:'Notiz',neu:'Aufgenommen am',chg:'Zuletzt geändert',beschr:'Beschreibung / Funktion',dens:'Dichte (g/ml)',dmin:'Einsatz von (%)',dmax:'Einsatz bis (%)',sapk:'Verseifungszahl (mg KOH/g)',sapn:'NaOH-Bedarf (g je g Fett)',iod:'Jodzahl',smp:'Schmelzpunkt',alt:'Alternativen'};
NS.XCOLS=XCOLS;
NS.XS={scope:'alle',kat:'',pmin:'',pmax:'',cols:{name:1,inci:1,kat:1,menge:1,einheit:1,mhd:1,lief:1,preis:1}};
const lastB=i=>i.bezug.slice().reverse().sort((x,y)=>x.datum<y.datum?1:x.datum>y.datum?-1:0)[0]||null;
NS.lastB=lastB;
function xsFilter(){const pmin=NS.num(NS.XS.pmin),pmax=NS.num(NS.XS.pmax),now=new Date();return NS.S.items.filter(i=>{const sc=NS.XS.scope;
if(sc==='bestand'&&!(i.total>0||i.unk))return false;if(sc==='knapp'&&!NS.low(i))return false;if(sc==='bald'&&!(i.mhd&&(new Date(i.mhd)-now)/864e5<=30))return false;if(sc==='abg'&&!(i.mhd&&new Date(i.mhd)<now))return false;if(sc==='leer'&&!(!i.unk&&i.total<=0))return false;
if(NS.XS.kat&&i.kat!==NS.XS.kat)return false;const b=lastB(i);if(pmin!=null&&!(b&&b.preis>=pmin))return false;if(pmax!=null&&!(b&&b.preis<=pmax))return false;return true}).sort((a,b)=>a.name.localeCompare(b.name))}
function sheetExpStock(){const kats=[...new Set(NS.S.items.map(i=>i.kat))].sort();
NS.openSheet(`<h2>Bestandstabelle exportieren</h2>
<label class="fld"><span>Welche Rohstoffe?</span><select id="xs1" data-change="xsSet">${[['alle','Alle (auch aufgebrauchte)'],['bestand','Nur mit Bestand'],['knapp','Nur knappe (unter Mindestmenge)'],['bald','Läuft in 30 Tagen ab oder abgelaufen'],['abg','Nur abgelaufene'],['leer','Nur aufgebrauchte']].map(o=>`<option value="${o[0]}" ${NS.XS.scope===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
<label class="fld"><span>Kategorie</span><select id="xs2" data-change="xsSet"><option value="">Alle Kategorien</option>${kats.map(k=>`<option ${NS.XS.kat===k?'selected':''}>${NS.esc(k)}</option>`).join('')}</select></label>
<div class="two"><label class="fld"><span>Preis ab (€)</span><input id="xs3" inputmode="decimal" value="${NS.esc(NS.XS.pmin)}" data-input="xsSet"></label><label class="fld"><span>Preis bis (€)</span><input id="xs4" inputmode="decimal" value="${NS.esc(NS.XS.pmax)}" data-input="xsSet"></label></div>
<div class="s" style="margin-top:4px">Der Preis bezieht sich auf den zuletzt erfassten Bezug.</div>
<div class="cap" style="margin:14px 0 6px">Spalten</div><div id="xcols" style="display:flex;flex-wrap:wrap;gap:8px"></div>${fmtRadios()}
<div id="xcnt" style="margin-top:14px;font-weight:600;font-size:.95rem"></div>
<div class="btns"><button class="btn" data-click="xsGo">Exportieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);xsRender()}
function xsSet(){NS.XS.scope=NS.val('xs1');NS.XS.kat=NS.val('xs2');NS.XS.pmin=NS.val('xs3');NS.XS.pmax=NS.val('xs4');xsCnt()}
function xsCnt(){const n=xsFilter().length;NS.$('#xcnt').textContent=n+(n===1?' Rohstoff wird exportiert':' Rohstoffe werden exportiert')}
function xsRender(){NS.$('#xcols').innerHTML=Object.keys(XCOLS).map(k=>`<button class="pill" style="${NS.XS.cols[k]?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="XS_cols_XS" data-click-a0="${k}" data-click-a1="${k}">${XCOLS[k]}</button>`).join('');xsCnt()}
function xsGo(){const l=xsFilter();const ks=Object.keys(XCOLS).filter(k=>NS.XS.cols[k]);if(!l.length){NS.toast('Kein Rohstoff passt zum Filter');return}if(!ks.length){NS.toast('Bitte mindestens eine Spalte wählen');return}
const row=i=>{const b=lastB(i);const u=NS.pickU(i.total,i.kind);const m={name:i.name,inci:i.inci,kat:i.kat,menge:i.unk?'':Math.round(i.total/NS.U[u].f*1000)/1000,einheit:i.unk?'':u,ean:i.ean||'',mhd:i.mhd||'',min:i.min?NS.fmt(i.min,i.kind):'',lief:b?b.lief:'',preis:b?b.preis:'',pmenge:b?NS.fmt(b.menge,b.kind):'',verw:i.verw,notiz:i.notiz,neu:i.neu||'',chg:i.chg||i.neu||'',dens:i.dens>0?i.dens:'',beschr:i.beschr||'',dmin:NS.einsatzOf(i).lo||'',dmax:NS.einsatzOf(i).hi||'',sapk:NS.fettOf(i).sapk.v,sapn:NS.fettOf(i).sapn.v,iod:NS.fettOf(i).iod.v,smp:NS.fettOf(i).smp.v,alt:NS.rzAltTxt(i)};return ks.map(k=>m[k])};
const rows=l.map(row);const txt=[ks.map(k=>XCOLS[k]).join('\t')].concat(rows.map(r=>r.map(v=>String(v==null?'':csvNum(v)).replace(/[\t\r\n]+/g,' ')).join('\t'))).join('\n');
outFile('inciheinz-bestand-'+NS.today(),ks.map(k=>XCOLS[k]),rows,NS.XF,txt,'Bestand')}
/* Sicherung */
function sheetBackup_L1(){NS.openSheet(`<h2>Sicherung der ganzen App</h2>
<div style="font-size:.9rem;line-height:1.5">
<p style="margin:6px 0"><b>Was ist das?</b> Eine einzige Datei (.json) mit allem, was in der App steht: Rohstoffe, Preise, Lieferanten, Einkaufsliste, Einstellungen und Fotos. Sie ist kein Tabellen-Export zum Bearbeiten, sondern eine Kopie der ganzen App.</p>
<p style="margin:6px 0"><b>Wofür?</b> Für ein neues Handy, nach einer Neuinstallation oder wenn Browserdaten gelöscht wurden. Dort installierst du die App, wählst Mehr › Import und die Sicherungsdatei, und alles ist wieder da.</p>
<p style="margin:6px 0"><b>Wo liegt die Datei?</b> Sie landet im Download-Ordner deines Handys (Android: Dateien › Downloads). Von dort kopierst du sie an einen sicheren Ort außerhalb des Handys, zum Beispiel in dein Google Drive, per E-Mail an dich selbst oder auf den PC.</p>
<p style="margin:6px 0"><b>Wichtig:</b> Die Daten der App liegen nur im Browser dieses Handys. Wer die App deinstalliert oder die Browserdaten löscht, verliert sie. Die Sicherungsdatei bleibt dagegen erhalten, solange du sie nicht löschst.</p></div>
<div class="s" style="margin-top:8px">${NS.S.lastBackup?'Letzte Sicherung: '+NS.dde(NS.S.lastBackup):'Noch keine Sicherung erstellt.'}</div>
<div class="btns"><button class="btn" data-click="doBackup">Sicherung jetzt speichern</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
function sheetBackup(){return NS.sheetBackup_L3.apply(this,arguments)}
/* doBackup: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
NS.HILFE.splice(NS.HILFE.findIndex(h=>h[0]==='Katalog aktualisieren'),0,
['Wo liegt meine Sicherung?','Die Sicherung ist eine .json-Datei und landet im Download-Ordner deines Handys. Die Daten der App selbst liegen nur im Browser dieses Handys und sind weg, wenn du die App deinstallierst oder Browserdaten löschst. Kopiere die Sicherungsdatei deshalb nach außen, zum Beispiel in dein Google Drive, per E-Mail an dich selbst oder auf den PC. Auf einem neuen Handy installierst du die App, wählst Mehr › Import und die Datei und dann „Alles ersetzen“.'],
['Export als Excel, CSV oder Text','Unter Mehr › Export bekommst du die Einkaufsliste (nach Lieferant oder als ganze Liste) und die Bestandstabelle. Du wählst vorher das Format: Excel (empfohlen), CSV oder Text zum Kopieren und Teilen. Bei der Bestandstabelle filterst du, welche Rohstoffe und welche Spalten dabei sein sollen, zum Beispiel nur abgelaufene oder nur Rohstoffe über einem Preis. Das ist etwas anderes als die Sicherung, die immer die ganze App enthält.']);
Object.assign(NS.ACTIONS,{
  "xtCopy":function(event,a){xtCopy()},
  "xtShare":function(event,a){xtShare()},
  "shopGo":function(event,a){shopGo()},
  "XG_value":function(event,a){NS.XG=this.value},
  "xsSet":function(event,a){xsSet()},
  "xsGo":function(event,a){xsGo()},
  "XS_cols_XS":function(event,a){NS.XS.cols[a[0]]=NS.XS.cols[a[1]]?0:1;xsRender()}
});
