import {NS} from './ns.js';
NS.adoptLief=adoptLief;NS.loadCatX_L1=loadCatX_L1;NS.loadCatX=loadCatX;NS.liefsHtml=liefsHtml;NS.liefOpts=liefOpts;NS.sheetLiefEdit=sheetLiefEdit;NS.liefBack=liefBack;NS.saveLief_L1=saveLief_L1;NS.saveLief=saveLief;NS.delLief_L1=delLief_L1;NS.delLief=delLief;NS.sheetBezug=sheetBezug;NS.newLiefFromBezug=newLiefFromBezug;NS.dlFile=dlFile;NS.doBackup=doBackup;NS.doCsv=doCsv;NS.parseCSV=parseCSV;NS.pNum=pNum;NS.pDate=pDate;NS.csvPlan_L1=csvPlan_L1;NS.csvPlan=csvPlan;NS.FORMS_OK=FORMS_OK;NS.doImport=doImport;NS.sheetMsg=sheetMsg;NS.sheetImpPrev_L1=sheetImpPrev_L1;NS.sheetImpPrev=sheetImpPrev;NS.impGo_L1=impGo_L1;NS.impGo=impGo;NS.sheetRestore=sheetRestore;NS.restoreAll_L1=restoreAll_L1;NS.restoreAll=restoreAll;NS.restoreMerge_L1=restoreMerge_L1;NS.restoreMerge=restoreMerge;NS.sheetCatUpd=sheetCatUpd;NS.catApply=catApply;NS.labelHtml=labelHtml;NS.sheetLabels_L1=sheetLabels_L1;NS.sheetLabels=sheetLabels;NS.lbRender_L1=lbRender_L1;NS.lbRender=lbRender;NS.lbRender2_L1=lbRender2_L1;NS.lbRender2=lbRender2;NS.lbAll=lbAll;NS.lbNew=lbNew;NS.lbPrint_L1=lbPrint_L1;NS.lbPrint=lbPrint;NS.sheetHilfe=sheetHilfe;NS.scan2_L1=scan2_L1;NS.scan2=scan2;NS.ownId=ownId;NS.handleCode=handleCode;NS.sheetUnknown=sheetUnknown;NS.sheetFind=sheetFind;NS.findList=findList;NS.camStart=camStart;NS.camStop=camStop;NS.photoPick=photoPick;NS.photoLoad=photoLoad;NS.cropSide=cropSide;NS.cropClamp=cropClamp;NS.cropDraw=cropDraw;NS.cropSheet=cropSheet;NS.cropOk_L1=cropOk_L1;NS.cropOk=cropOk;NS.setFoto_L1=setFoto_L1;NS.setFoto=setFoto;NS.sheetFotoMenu=sheetFotoMenu;NS.delFoto_L1=delFoto_L1;NS.delFoto=delFoto;NS.heroHtml=heroHtml;NS.labelFor=labelFor;
/* ================= v0.8: Sicherung, Import, Lieferanten, Etiketten, Anleitung, Kamera ================= */
const FOLD=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
NS.FOLD=FOLD;
function adoptLief(){NS.S.lief=NS.S.lief||{};NS.S.items.forEach(i=>i.bezug.forEach(b=>{if(b.lief&&!NS.S.lief[b.lief])NS.S.lief[b.lief]={frei:0,versand:0}}));(NS.S.shop||[]).forEach(s=>{if(s.lief&&!NS.S.lief[s.lief])NS.S.lief[s.lief]={frei:0,versand:0}})}
function loadCatX_L1(){NS.S.catadd=NS.S.catadd||[];NS.S.catfix=NS.S.catfix||{};NS.S.catadd.forEach(c=>{if(!NS.CM[c.id]){NS.CAT.push(c);NS.CM[c.id]=c}});Object.keys(NS.S.catfix).forEach(id=>{if(NS.CM[id])Object.assign(NS.CM[id],NS.S.catfix[id])})}
function loadCatX(){return NS.loadCatX_L3.apply(this,arguments)}
const attr=s=>NS.esc(JSON.stringify(s));
NS.attr=attr;
/* ---------- Lieferanten ---------- */
NS.LIEFCB=null,NS.LE=null,NS.BZPRE='',NS.BZST=null;
function liefsHtml(){const ls=Object.keys(NS.S.lief).sort((a,b)=>a.localeCompare(b));return ls.map(l=>{const c=NS.S.lief[l]||{};const sub=[c.versand?'Versand '+NS.eur(c.versand):'',c.frei?'frei ab '+NS.eur(c.frei):''].filter(Boolean).join(' · ');return `<div class="row" style="padding:0 2px" data-click="LIEFCB_sheetLiefEdit_2" data-click-a0="${attr(l)}"><div class="t"><b>${NS.esc(l)}</b>${sub?`<div class="s">${sub}</div>`:''}</div>${NS.ic('chev','var(--sub)',18)}</div>`}).join('')||'<div class="s">Noch keine Lieferanten.</div>'}
function liefOpts(sel){const ls=Object.keys(NS.S.lief).sort((a,b)=>a.localeCompare(b));return `<option value="">– wählen –</option>`+ls.map(l=>`<option value="${NS.esc(l)}" ${l===sel?'selected':''}>${NS.esc(l)}</option>`).join('')+`<option value="__n">+ Neuen Lieferanten anlegen …</option>`}
function sheetLiefEdit(l){const c=l?(NS.S.lief[l]||{}):{};NS.LE=l;NS.openSheet(`<h2>${l?'Lieferant':'Neuer Lieferant'}</h2>
<label class="fld"><span>Name</span><input id="l1" value="${NS.esc(l||'')}" placeholder="z. B. Dragon Spice"></label>
<div class="two"><label class="fld"><span>Versandkosten (€)</span><input id="l2" inputmode="decimal" value="${c.versand||''}"></label><label class="fld"><span>Kostenfrei ab (€)</span><input id="l3" inputmode="decimal" value="${c.frei||''}"></label></div>
<label class="fld"><span>Webseite (optional)</span><input id="l4" value="${NS.esc(c.url||'')}" placeholder="https://…"></label>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveLief">Speichern</button><button class="btn sec" data-click="liefBack">Abbrechen</button></div>${l?`<div class="btns"><button class="btn danger" data-click="delLief">Lieferant entfernen</button></div>`:''}`);if(!l)setTimeout(()=>{const e=NS.$('#l1');e&&e.focus()},50)}
function liefBack(){const cb=NS.LIEFCB;NS.LIEFCB=null;if(cb)cb(null);else NS.sheetSettings()}
function saveLief_L1(){const n=NS.val('l1').trim();if(!n){NS.$('#er').textContent='Bitte einen Namen eingeben.';return}
if(n!==NS.LE&&NS.S.lief[n]){NS.$('#er').textContent='Diesen Lieferanten gibt es schon.';return}
const c={versand:NS.num(NS.val('l2'))||0,frei:NS.num(NS.val('l3'))||0,url:NS.val('l4').trim()};
if(NS.LE&&n!==NS.LE){delete NS.S.lief[NS.LE];NS.S.items.forEach(i=>i.bezug.forEach(b=>{if(b.lief===NS.LE)b.lief=n}));NS.S.shop.forEach(s=>{if(s.lief===NS.LE)s.lief=n})}
NS.S.lief[n]=c;NS.save();const cb=NS.LIEFCB;NS.LIEFCB=null;if(cb)cb(n);else NS.sheetSettings()}
function saveLief(){return NS.saveLief_L2.apply(this,arguments)}
function delLief_L1(){const l=NS.LE;if(NS.S.items.some(i=>i.bezug.some(b=>b.lief===l))||NS.S.shop.some(s=>s.lief===l)){NS.toast('Wird noch bei Rohstoffen verwendet');return}delete NS.S.lief[l];NS.save();NS.sheetSettings()}
function delLief(){return NS.delLief_L2.apply(this,arguments)}
function sheetBezug(id,bid){const st=NS.BZST;NS.BZST=null;NS.sheetBezug0(id,bid);NS.BZPRE='';if(st)['f2','f3','f4','f5'].forEach(k=>{if(st[k]!=null)NS.$('#'+k).value=st[k]})}
function newLiefFromBezug(id,bid){NS.BZST={f2:NS.val('f2'),f3:NS.val('f3'),f4:NS.val('f4'),f5:NS.val('f5')};NS.LIEFCB=n=>{NS.BZPRE=n||'';sheetBezug(id,bid)};sheetLiefEdit(null)}
/* ---------- Sicherung / Export / Import ---------- */
function dlFile(name,text,mime){const b=new Blob([text],{type:mime});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
function doBackup(){NS.S.lastBackup=NS.today();NS.save();NS.closeSheet();NS.dlFile('inciheinz-sicherung-'+NS.today()+'.json',JSON.stringify(Object.assign({app:'inciheinz',v:1},NS.S)),'application/json');NS.toast('Sicherung im Ordner „Downloads“ gespeichert')}
/* sheetExport: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function doCsv(){NS.closeSheet();const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const rows=[['Name','INCI','Kategorie','Menge','Einheit','EAN','MHD','Verwendung','Notiz','Lieferant','Preis','Preis für Menge']];
NS.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(i=>{const b=i.bezug.slice().reverse().sort((x,y)=>x.datum<y.datum?1:x.datum>y.datum?-1:0)[0];rows.push([i.name,i.inci,i.kat,i.unk?'':NS.nf(i.total,3),NS.BASE[i.kind],i.ean||'',i.mhd||'',i.verw,i.notiz,b?b.lief:'',b?NS.nf(b.preis,2):'',b?NS.nf(b.menge,3):''])});
NS.dlFile('inciheinz-bestand-'+NS.today()+'.csv','﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv');NS.toast('Tabelle gespeichert')}
function parseCSV(text){text=String(text||'').replace(/^﻿/,'');const first=text.split(/\r?\n/,1)[0]||'';let d=';',best=-1;[';',',','\t'].forEach(c=>{const n=first.split(c).length;if(n>best){best=n;d=c}});
const rows=[];let row=[],cell='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===d){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);cell='';rows.push(row);row=[]}else cell+=ch}
if(cell!==''||row.length){row.push(cell);rows.push(row)}return rows.filter(r=>r.some(c=>String(c).trim()!==''))}
const COLMAP={name:['name','bezeichnung','produkt','produktname','zutat','rohstoff','artikel'],inci:['inci','incibezeichnung','incideklaration'],kategorie:['kategorie','gruppe','typ'],form:['form','konsistenz'],menge:['menge','bestand','anzahl'],einheit:['einheit'],preis:['preis','kosten'],quelle:['quelle','lieferant','shop','link','bezugsquelle'],verwendung:['verwendung','wirkweise','wirkung','anwendung'],mhd:['mhd','haltbarkeit','mindesthaltbarbis'],notiz:['notiz','bemerkung','anmerkung','kommentar'],beschreibung:['beschreibung','info'],ean:['ean','barcode','gtin','ean13'],dichte:['dichte','dichtegml'],einsatzvon:['einsatzvon','einsatzvonprozent'],einsatzbis:['einsatzbis','einsatzbisprozent']};
NS.COLMAP=COLMAP;
function pNum(s){s=String(s||'').replace(/[^\d,.\-]/g,'');if(!s)return null;if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(',','.');const n=parseFloat(s);return isNaN(n)?null:n}
function pDate(v){v=String(v||'').trim();const m=v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);if(m)return m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:''}
NS.IMP=null;
function csvPlan_L1(rows){if(rows.length<2)return {error:'Die Datei enthält keine Datenzeilen.'};
const head=rows[0].map(h=>FOLD(h).replace(/[^a-z0-9]/g,''));const col={};Object.keys(COLMAP).forEach(k=>{for(let i=0;i<head.length;i++)if(COLMAP[k].includes(head[i])&&col[k]==null)col[k]=i});
if(col.name==null)return {error:'Keine Spalte „Name“ gefunden. Die erste Zeile braucht Überschriften, zum Beispiel: Name; INCI; Menge.'};
const haveN={},haveC={},haveE={};NS.S.items.forEach(i=>{haveN[FOLD(i.name)]=1;if(i.cid)haveC[i.cid]=1;if(i.ean)haveE[i.ean]=1});
const kats=[...new Set(NS.CAT.map(c=>c.k))];const neu=[];let schon=0,leer=0;const seen={};
for(let r=1;r<rows.length;r++){const row=rows[r];const g=k=>col[k]==null?'':String(row[col[k]]==null?'':row[col[k]]).trim();
const name=g('name');if(!name){leer++;continue}const key=FOLD(name);const c=NS.CAT.find(x=>FOLD(x.n)===key)||null;const ean=g('ean').replace(/\s+/g,'');
if(haveN[key]||seen[key]||(c&&haveC[c.id])||(ean&&haveE[ean])){schon++;continue}seen[key]=1;
const eh=g('einheit');const u=Object.keys(NS.U).find(x=>FOLD(x)===FOLD(eh))||'g';const mg=pNum(g('menge'));const kind=NS.U[u].k;const total=mg>0?NS.toB(mg,u):0;
const inci=g('inci');const kt=FOLD(g('kategorie'));const kat=kt?kats.find(k=>{const x=FOLD(k);return x===kt||x.startsWith(kt)||kt.startsWith(x)}):null;
let note=g('notiz');if(g('kategorie')&&!kat&&!c)note=(note?note+' · ':'')+'Kategorie (Import): '+g('kategorie');
const pr=pNum(g('preis').replace(/[€\s]/g,''));const q=g('quelle');
const o={kind,total,unk:mg==null,verw:g('verwendung'),dens:pNum(g('dichte'))||0,dmin:pNum(g('einsatzvon'))||0,dmax:pNum(g('einsatzbis'))||0,beschr:g('beschreibung'),mhd:pDate(g('mhd')),ean,quelle:q};
let it;if(c){it=NS.mk(c,o);if(inci&&FOLD(inci)!==FOLD(c.i)){it.inci=inci;it.ist='ungeprüft'}}else{it=NS.mk(null,Object.assign(o,{name,inci,ist:inci?'ungeprüft':'eigen',kat:kat||'Eigene',form:FORMS_OK(g('form'))}))}
if(pr!=null&&mg>0){it.bezug.push({id:NS.uid(),lief:q&&!/^https?:/i.test(q)?q:'Import',nr:'',preis:pr,menge:total,kind,datum:NS.today()})}else if(pr!=null){note=(note?note+' · ':'')+'Preis (Import): '+NS.nf(pr,2)+' €'}
it.notiz=note;neu.push(it)}
return {neu,schon,leer,cols:Object.keys(col).length}}
function csvPlan(){return NS.csvPlan_L2.apply(this,arguments)}
function FORMS_OK(f){return ['flüssig','fest','pulver','pastös'].find(x=>FOLD(x)===FOLD(f))||''}
function doImport(inp){const f=inp.files[0];if(!f)return;if(/\.xlsx$/i.test(f.name)){f.arrayBuffer().then(b=>{inp.value='';return NS.xlsxRows(b)}).then(rows=>{const p=csvPlan(rows);if(p.error){sheetMsg('Einlesen nicht möglich',p.error);return}NS.IMP={plan:p};sheetImpPrev()}).catch(()=>sheetMsg('Datei nicht lesbar','Die Excel-Datei konnte nicht gelesen werden. Speichere sie als .xlsx oder .csv.'));return}
f.text().then(t=>{inp.value='';t=t.replace(/^﻿/,'');
if(/^\s*\{/.test(t)){try{const d=JSON.parse(t);if(!Array.isArray(d.items))throw 0;NS.IMP={json:d};sheetRestore()}catch(e){sheetMsg('Datei nicht lesbar','Das ist keine gültige Sicherungsdatei.')}return}
const p=csvPlan(parseCSV(t));if(p.error){sheetMsg('Einlesen nicht möglich',p.error);return}NS.IMP={plan:p};sheetImpPrev()})}
function sheetMsg(h,t){NS.openSheet(`<h2>${h}</h2><div style="font-size:.9rem">${NS.esc(t)}</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`)}
function sheetImpPrev_L1(){const p=NS.IMP.plan;if(!p.neu.length){sheetMsg('Nichts Neues','Alle '+p.schon+' Einträge sind schon im Lager.');return}
NS.openSheet(`<h2>Tabelle einlesen</h2><div style="font-size:1rem;font-weight:600">${p.neu.length} neu, ${p.schon} schon vorhanden</div><div class="s" style="margin-top:4px">Schon vorhandene Rohstoffe werden nicht verändert. Fehlende Angaben ergänzt du später in der App.</div>
<div class="card" style="margin-top:10px;padding:4px 14px">${p.neu.slice(0,8).map(i=>`<div class="kv"><span>${NS.esc(i.name)}</span><span class="s">${i.unk?'Menge offen':NS.fmt(i.total,i.kind)}</span></div>`).join('')}${p.neu.length>8?`<div class="s" style="padding:8px 0">… und ${p.neu.length-8} weitere</div>`:''}</div>
<div class="btns"><button class="btn" data-click="impGo">${p.neu.length} hinzufügen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function sheetImpPrev(){return NS.sheetImpPrev_L2.apply(this,arguments)}
function impGo_L1(){const p=NS.IMP.plan;p.neu.forEach(i=>NS.S.items.push(i));adoptLief();NS.save();NS.closeSheet();NS.tab('lager');NS.toast(p.neu.length+' Rohstoffe hinzugefügt')}
function impGo(){return NS.impGo_L3.apply(this,arguments)}
function sheetRestore(){const d=NS.IMP.json;const n=d.items.length;NS.openSheet(`<h2>Sicherung einlesen</h2><div style="font-size:1rem;font-weight:600">${n} Rohstoffe in der Datei</div><div class="s" style="margin-top:4px">Du hast aktuell ${NS.S.items.length} Rohstoffe. Wähle, wie die Sicherung übernommen werden soll.</div>
<div class="btns col"><button class="btn" data-click="restoreMerge">Nur neue Rohstoffe ergänzen</button><button class="btn danger" data-click="restoreAll">Alles ersetzen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function restoreAll_L1(){const d=NS.IMP.json;delete d.app;delete d.v;NS.S=d;NS.S.items=NS.S.items.map(NS.normI);NS.S.shop=NS.S.shop||[];NS.S.lief=NS.S.lief||{};if(!NS.S.orte)NS.S.orte=['Regal','Schrank','Schublade','Kühlschrank'];NS.S.seeded=true;adoptLief();loadCatX();NS.save();NS.closeSheet();NS.tab('lager');NS.toast('Sicherung eingelesen')}
function restoreAll(){return NS.restoreAll_L2.apply(this,arguments)}
function restoreMerge_L1(){const d=NS.IMP.json;const hn={},hc={};NS.S.items.forEach(i=>{hn[FOLD(i.name)]=1;if(i.cid)hc[i.cid]=1});let n=0;d.items.map(NS.normI).forEach(i=>{if((i.cid&&hc[i.cid])||hn[FOLD(i.name)])return;NS.S.items.push(i);n++});
Object.keys(d.lief||{}).forEach(l=>{if(!NS.S.lief[l])NS.S.lief[l]=d.lief[l]});(d.orte||[]).forEach(o=>{if(!NS.S.orte.includes(o))NS.S.orte.push(o)});adoptLief();NS.save();NS.closeSheet();NS.tab('lager');NS.toast(n+' Rohstoffe ergänzt')}
function restoreMerge(){return NS.restoreMerge_L4.apply(this,arguments)}
/* ---------- Katalog aktualisieren ---------- */
NS.CU=null;
async function sheetCatUpd(){NS.openSheet(`<h2>Katalog aktualisieren</h2><div class="s" style="margin-bottom:8px">Installiert: ${NS.S.catmeta&&NS.S.catmeta.version?'Katalog '+NS.esc(NS.S.catmeta.version)+(NS.S.catmeta.date?' vom '+NS.dde(NS.S.catmeta.date):''):'Grundkatalog der App'} · ${NS.CAT.length} Einträge</div><div id="cu" class="s">Suche nach einer neuen Katalogversion …</div>`);
try{const r=await fetch('katalog.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();if(!Array.isArray(d.items))throw 0;
const neu=d.items.filter(c=>!NS.CM[c.id]);const fix=[],conf=[];
d.items.forEach(c=>{const o=NS.CM[c.id];if(!o)return;const ch=['n','i','k','h','a','u','s','q','p','d','e0','e1','eq','b','v','f','bq','sap_koh','sap_naoh','jodzahl','schmelzpunkt','sap_quelle','w','rzf','haerte','seifenfarbe','schaum','seifeneinsatz','sq','was','tensidklasse'].some(k=>c[k]!=null&&c[k]!==o[k]);if(!ch)return;
fix.push(c);if(c.i!=null&&c.i!==o.i)NS.S.items.forEach(it=>{if(it.cid===c.id&&it.inci&&it.inci!==o.i&&it.inci!==c.i)conf.push({it,c})})});
const inciN=fix.filter(c=>c.i!=null&&c.i!==NS.CM[c.id].i).length;NS.CU={neu,fix,conf,meta:{version:d.version||'',date:d.date||''}};
if(!neu.length&&!fix.length){NS.$('#cu').innerHTML=`<div style="font-size:1rem;font-weight:600">Dein Katalog ist aktuell.</div><div class="s" style="margin-top:4px">Katalog ${NS.esc(d.version||'')}${d.date?' vom '+NS.dde(d.date):''} · ${NS.CAT.length} Einträge</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`;return}
NS.$('#cu').innerHTML=`<div style="font-size:1rem;font-weight:600">${neu.length} ${neu.length===1?'neuer Eintrag':'neue Einträge'}, ${inciN} ${inciN===1?'INCI-Korrektur':'INCI-Korrekturen'}${fix.length>inciN?', '+(fix.length-inciN)+' ergänzte Angaben':''}</div><div class="s" style="margin-top:4px">Deine Mengen, Preise, Texte, Fotos und eigenen Änderungen bleiben unverändert.</div>
${conf.length?`<div class="cap" style="margin:14px 0 4px">Du hast die INCI selbst geändert</div><div class="s">Haken setzen = Katalog-Fassung übernehmen.</div>${conf.map((x,n)=>`<label class="chk" style="margin:8px 0 0;align-items:flex-start"><input type="checkbox" id="cf${n}"> <span><b>${NS.esc(x.it.name)}</b><br><span class="s">Deine: ${NS.esc(x.it.inci)}<br>Katalog: ${NS.esc(x.c.i)}</span></span></label>`).join('')}`:''}
<div class="btns"><button class="btn" data-click="catApply">Aktualisieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`}
catch(e){NS.$('#cu').innerHTML=`<div style="font-size:.9rem">Es ist gerade kein Katalog-Update erreichbar. Prüfe die Internetverbindung und versuche es später noch einmal.</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`}}
function catApply(){const {neu,fix,conf}=NS.CU;const ok=new Set();conf.forEach((x,n)=>{if(NS.$('#cf'+n)&&NS.$('#cf'+n).checked)ok.add(x.it.id)});
const confIds=new Set(conf.map(x=>x.it.id));
fix.forEach(c=>{const o=NS.CM[c.id];NS.S.items.forEach(it=>{if(it.cid!==c.id||c.i==null||c.i===o.i)return;if(it.inci===o.i||!it.inci||ok.has(it.id)){it.inci=c.i}});
const f={};['n','i','k','h','a','u','s','q','p','d','e0','e1','eq','b','v','f','bq','sap_koh','sap_naoh','jodzahl','schmelzpunkt','sap_quelle','w','rzf','haerte','seifenfarbe','schaum','seifeneinsatz','sq','was','tensidklasse'].forEach(k=>{if(c[k]!=null)f[k]=c[k]});NS.S.catfix[c.id]=Object.assign(NS.S.catfix[c.id]||{},f);Object.assign(o,f)});
neu.forEach(c=>{NS.S.catadd.push(c);NS.CAT.push(c);NS.CM[c.id]=c});NS.S.catmeta=NS.CU.meta;try{NS.catFillDens()}catch(e){}NS.save();NS.closeSheet();NS.draw();NS.toast('Katalog aktualisiert')}
/* ---------- Etiketten ---------- */
NS.LB={size:'M',sel:{},mark:true,only:false};
const LFIT={S:12,M:15,L:15};
NS.LFIT=LFIT;
function labelHtml(i,sz){const mw=Math.max(1,...String(i.name).split(/[\s\/]+/).map(w=>w.length));const k=Math.max(.6,Math.min(1,LFIT[sz]/mw));return `<div class="label size-${sz}" lang="de"><div class="lq">${QR.toSVG('INCIHEINZ:'+i.id,{margin:1})}</div><div class="lt"><div class="ln" style="--k:${k.toFixed(2)}">${NS.esc(i.name)}</div><div class="lc">${NS.esc(i.id.toUpperCase())}</div>${i.inci?`<div class="lin">${NS.esc(i.inci)}</div>`:''}</div></div>`}
function sheetLabels_L1(){if(!NS.S.items.length){sheetMsg('Keine Rohstoffe','Lege zuerst Rohstoffe an, dann kannst du Etiketten drucken.');return}
NS.openSheet(`<h2>Etiketten &amp; Druck</h2><div class="cap" style="margin:6px 0">Größe</div><div id="lbs" style="display:flex;gap:8px;flex-wrap:wrap"></div>
<div id="lbp" style="margin:12px 0 4px;overflow:hidden"></div>
<div class="cap" style="margin:12px 0 4px">Rohstoffe wählen</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="pill" data-click="lbAll">Alle</button><button class="pill" data-click="lbAll_2">Keine</button><button class="pill" data-click="lbNew">Noch nicht gedruckt</button></div>
<div id="lbl" style="max-height:34vh;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px"></div>
<label class="chk"><input type="checkbox" ${NS.LB.mark?'checked':''} data-change="LB_mark_checked"> Danach als gedruckt markieren</label>
<div class="btns"><button class="btn" id="lbgo" data-click="lbPrint">Drucken</button></div>
<div class="hint">Der Druckdialog deines Geräts öffnet sich. Wähle dort „Tatsächliche Größe“ bzw. 100 %, damit die Etiketten maßgetreu bleiben.</div>`);lbRender()}
function sheetLabels(){return NS.sheetLabels_L3.apply(this,arguments)}
function lbRender_L1(){const SZ={S:'Klein 38×21',M:'Mittel 48×25',L:'Groß 63×38'};
NS.$('#lbs').innerHTML=Object.keys(SZ).map(k=>`<button class="pill" style="${NS.LB.size===k?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="LB_size_lbRender" data-click-a0="${k}">${SZ[k]} mm</button>`).join('');
const l=NS.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name));
NS.$('#lbl').innerHTML=l.map(i=>`<label class="chk" style="margin:0;padding:8px 0;align-items:center"><input type="checkbox" ${NS.LB.sel[i.id]?'checked':''} data-change="LB_sel_checked" data-change-a0="${i.id}"> <span style="min-width:0;overflow-wrap:anywhere">${NS.esc(i.name)}${i.gedr?` <span class="s">· gedruckt ${NS.dde(i.gedr)}</span>`:''}</span></label>`).join('');lbRender2()}
function lbRender(){return NS.lbRender_L3.apply(this,arguments)}
function lbRender2_L1(){const l=NS.S.items.filter(i=>NS.LB.sel[i.id]);const first=l[0]||NS.S.items[0];NS.$('#lbp').innerHTML=first?`<div class="s" style="margin-bottom:4px">Vorschau</div>${labelHtml(first,NS.LB.size)}`:'';NS.$('#lbgo').textContent=l.length?`${l.length} ${l.length===1?'Etikett':'Etiketten'} drucken`:'Drucken'}
function lbRender2(){return NS.lbRender2_L2.apply(this,arguments)}
function lbAll(on){NS.S.items.forEach(i=>NS.LB.sel[i.id]=!!on);lbRender()}
function lbNew(){NS.LB.sel={};NS.S.items.forEach(i=>{if(!i.gedr)NS.LB.sel[i.id]=true});lbRender()}
function lbPrint_L1(){const l=NS.S.items.filter(i=>NS.LB.sel[i.id]);if(!l.length){NS.toast('Bitte Rohstoffe auswählen');return}
let p=document.getElementById('prt');if(p)p.remove();p=document.createElement('div');p.id='prt';p.innerHTML=`<div class="lsheet">${l.map(i=>labelHtml(i,NS.LB.size)).join('')}</div>`;document.body.appendChild(p);
const done=()=>{window.removeEventListener('afterprint',done);const e=document.getElementById('prt');if(e)e.remove();if(NS.LB.mark){l.forEach(i=>i.gedr=NS.today());NS.save();if(document.getElementById('lbl'))lbRender()}};
window.addEventListener('afterprint',done);setTimeout(()=>window.print(),80)}
function lbPrint(){return NS.lbPrint_L2.apply(this,arguments)}
/* ---------- Anleitung ---------- */
const HILFE=[
['Überblick','INCIheinz ist dein privates Rohstofflager für Naturkosmetik: Du siehst, was da ist, was knapp wird, was bald abläuft und was du nachkaufen willst. Alle Daten bleiben auf diesem Gerät. Die App verwaltet nur dein Lager. Verwendung, Notizen und Beschreibungen schreibst du selbst.'],
['Rohstoffe anlegen','Tippe in der Mitte auf „Neu“. Gib einen Namen ein und wähle einen Katalogtreffer, dann kommen INCI und Kategorie automatisch mit. Findest du nichts, legst du einen eigenen Rohstoff an. Die Menge darf leer bleiben. Alles Weitere ergänzt du auf der Rohstoff-Seite über den Stift.'],
['Regal-Check','Unter „Lager“ findest du den Regal-Check: Kategorie wählen, Regal durchgehen und antippen, was du hast. Die Mengen sind dann zunächst „?“ und werden nachgetragen, wenn du sie kennst.'],
['Bestand, Gefäße und Preise','Mit „Bestand ändern“ buchst du Zu- und Abgänge. Gefäße sind optional und halten fest, in welcher Verpackung und wo etwas liegt. Die Menge ändern sie nicht. Bei „Bezugsquelle“ trägst du Lieferant, Preis und Menge ein. Jeder Preis wird mit Datum gespeichert, daraus entstehen Preisverlauf und Preis je 100 g/ml.'],
['Lieferanten','Unter Mehr › Einstellungen verwaltest du deine Lieferanten mit Versandkosten, Grenze für kostenfreien Versand und Webseite. Neue Lieferanten legst du auch direkt bei der Bezugsquelle an. Die Lieferanten aus bereits erfassten Preisen werden automatisch übernommen.'],
['Einkaufsliste','Rohstoffe setzt du über „Auf Einkaufsliste“ oder die Kachel „Knapp“. Die Liste ist nach Lieferant gruppiert und zeigt Versandkosten. Mit „Gekauft“ wird die Menge im Lager gebucht.'],
['Etiketten drucken','Unter Mehr › Etiketten & Druck wählst du eine Größe (klein 38×21, mittel 48×25, groß 63×38 mm) und die Rohstoffe. Auf jedem Etikett stehen QR-Code, Artikelcode, Name und INCI. Gedruckt wird über den Druckdialog deines Geräts, am besten mit „Tatsächliche Größe“ auf Etikettenbogen oder Papier zum Ausschneiden.'],
['Eingabe und Fotos','Im Tab „Eingabe“ scannst du QR- und Barcodes und liest Produktseiten. Ein eigenes Etikett öffnet sofort den Rohstoff. Einen fremden Code, etwa den Barcode einer Verpackung, kannst du einem Rohstoff zuordnen oder dafür einen neuen anlegen. Ein Bild für einen Rohstoff änderst du auf der Artikelseite über das Kamera-Symbol, für einen neuen Rohstoff nimmst du es mit „+“ › „Mit Foto anlegen“ auf. Fotos bleiben auf dem Gerät.'],
['Sichern und Import','Unter Mehr › Sicherung speicherst du eine Datei mit allen Daten inklusive Fotos. Mache das regelmäßig und vor einem Handywechsel. Zum Wiederherstellen wählst du Mehr › Import und die Datei. Mit dem Import kannst du auch eine Tabelle (CSV) einlesen. Sie braucht Überschriften, mindestens „Name“, gern auch INCI, Menge, Einheit, Preis, Quelle oder EAN. Doppelte Einträge werden übersprungen, vor dem Einlesen siehst du eine Vorschau.'],
['Katalog aktualisieren','Unter Mehr › Katalog aktualisieren holt die App neue Katalogeinträge und INCI-Korrekturen. Deine Mengen, Preise, Texte und Fotos werden dabei nie verändert. Hast du eine INCI selbst geändert, fragt die App nach.'],
['Wenn etwas nicht klappt','Kamera geht nicht: Erlaube den Kamerazugriff in den Browser- oder App-Einstellungen oder gib den Code von Hand ein. Die Daten liegen im Browser dieses Geräts: Lösche keine Browserdaten, ohne vorher eine Sicherung zu machen. Zum Installieren wählst du im Browsermenü „Zum Startbildschirm hinzufügen“.']];
NS.HILFE=HILFE;
function sheetHilfe(){NS.openSheet(`<h2>Anleitung</h2>`+HILFE.map((h,n)=>`<details class="ac" ${n===0?'open':''}><summary>${h[0]}</summary><p>${h[1]}</p></details>`).join(''))}
/* ---------- Scannen, Codes, Fotos ---------- */
NS.CAM=null,NS.PH=null,NS.FI=null;
function scan2_L1(){NS.$('#main').innerHTML=`<div style="font-size:1.2rem;font-weight:600;letter-spacing:-.02em">Eingabe</div><div class="s" style="margin:6px 0 14px">Codes scannen und Produktseiten lesen. Neue Rohstoffe legst du mit „+“ an.</div>
<div class="card" style="overflow:hidden">${[['barcode','Code scannen','Barcode oder QR-Code von Etikett oder Verpackung',"camStart"],['anleitung','Produktseite lesen','Foto, Screenshot oder Text einer Lieferantenseite',"sheetProduct"]].map(x=>`<div class="row" ${NS.CA(x[3])}><div class="chip">${NS.ic(x[0],'var(--pri)',22)}</div><div class="t"><b>${x[1]}</b><div class="s">${x[2]}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`).join('')}</div>
<div class="cap" style="margin:18px 0 6px">Code von Hand eingeben</div><div style="display:flex;gap:8px"><input id="mc" placeholder="Artikelcode oder EAN" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit;background:var(--surf);color:var(--txt)"><button class="btn" data-click="handleCode_val_mc">Öffnen</button></div>`}
function scan2(){return NS.scan2_L2.apply(this,arguments)}
function ownId(raw){const s=String(raw||'').trim();const m=s.match(/^INCIHEINZ:([A-Za-z0-9]+)$/i)||s.match(/#\/i\/([A-Za-z0-9]{3,10})\s*$/);const id=(m?m[1]:s).toLowerCase();return NS.S.items.find(i=>i.id.toLowerCase()===id)||null}
function handleCode(raw){const s=String(raw||'').trim();if(!s)return;const own=ownId(s);if(own){NS.stack=[];NS.R={name:'artikel',id:own.id,edit:false};NS.draw();return}
const code=s.replace(/\s+/g,'');const hit=NS.S.items.find(i=>i.ean&&(i.ean===code||i.ean===s));if(hit){NS.stack=[];NS.R={name:'artikel',id:hit.id,edit:false};NS.draw();return}
sheetUnknown(s)}
function sheetUnknown(code){NS.openSheet(`<h2>Unbekannter Code</h2><div class="card" style="padding:12px 14px;margin:6px 0 10px;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9rem">${NS.esc(code)}</div><div class="s">Dieser Code gehört noch zu keinem Rohstoff. Neu anlegen?</div>
<div class="btns col"><button class="btn" data-click="sheetNeu" data-click-a0="${attr(code)}">Neuen Rohstoff anlegen</button><button class="btn sec" data-click="sheetFind_Zu_welchem" data-click-a0="${attr(code)}">Vorhandenem Rohstoff zuordnen</button></div>`)}
function sheetFind(title,thumb,cb){NS.FI={cb};NS.openSheet(`<h2>${title}</h2>${thumb?`<div style="display:flex;gap:12px;align-items:center;margin:6px 0"><img src="${thumb}" style="width:64px;height:64px;border-radius:12px;object-fit:cover"><div class="s">Das Bild wird für diesen Rohstoff verwendet.</div></div>`:''}<input id="fq" placeholder="Rohstoff suchen …" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit;font-size:.95rem;background:var(--surf);color:var(--txt);margin-top:8px"><div id="fl" style="margin-top:6px"></div>${thumb?`<button class="btn sec" style="width:100%;margin-top:10px" data-click="sheetNeu_PH_data">Neuen Rohstoff anlegen</button>`:''}`);NS.$('#fq').oninput=findList;findList()}
function findList(){const q=FOLD(NS.val('fq'));const l=NS.S.items.filter(i=>!q||FOLD(i.name+' '+i.inci).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,8);NS.$('#fl').innerHTML=l.map(i=>`<div class="hit" data-click="FI_cb" data-click-a0="${i.id}"><b>${NS.esc(i.name)}</b><div class="s">${NS.esc(i.kat)}</div></div>`).join('')||'<div class="hint" style="padding:8px 0">Nichts gefunden.</div>'}
async function camStart(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!('BarcodeDetector' in window)){NS.toast('Automatisches Scannen ist hier nicht möglich – bitte Code von Hand eingeben');const e=NS.$('#mc');if(e)e.focus();return}
NS.$('#app').insertAdjacentHTML('beforeend',`<div id="camov" class="camov"><video id="camv" playsinline muted></video><div class="camfr"></div><div class="camtx">Code in den Rahmen halten</div><div class="cambt"><button class="btn sec" style="flex:1" data-click="camStop">Schließen</button></div></div>`);
try{const want=['qr_code','ean_13','ean_8','upc_a','upc_e','code_128','code_39'];let sup=want;try{const s=await BarcodeDetector.getSupportedFormats();sup=want.filter(f=>s.includes(f))}catch(_){}
NS.CAM={st:await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}),det:new BarcodeDetector({formats:sup}),on:true,seen:{},t0:0};
const v=NS.$('#camv');v.srcObject=NS.CAM.st;await v.play();
const tick=async()=>{if(!NS.CAM||!NS.CAM.on)return;try{const r=await NS.CAM.det.detect(v);const now=Date.now();r.forEach(x=>{const c=String(x.rawValue||'').trim();if(c&&!NS.CAM.seen[c]){NS.CAM.seen[c]=1;if(!NS.CAM.t0)NS.CAM.t0=now;if(navigator.vibrate)try{navigator.vibrate(30)}catch(_){}}});if(NS.CAM.t0){const cs=Object.keys(NS.CAM.seen);const fr=document.querySelector('.camfr'),tx=document.querySelector('.camtx');if(fr)fr.classList.add('ok');if(tx)tx.innerHTML=cs.map(c=>'✓ '+NS.esc(NS.codeLabel(c))).join('<br>');if(now-NS.CAM.t0>=1500){camStop();NS.camDone(cs);return}}}catch(e){}setTimeout(tick,150)};tick()}
catch(e){camStop();NS.toast('Kamera nicht erlaubt oder nicht verfügbar')}}
function camStop(){if(NS.CAM){NS.CAM.on=false;try{NS.CAM.st.getTracks().forEach(t=>t.stop())}catch(_){}NS.CAM=null}const o=document.getElementById('camov');if(o)o.remove()}
function photoPick(mode,itemId){NS.PH={item:itemId||null};const inp=document.createElement('input');inp.type='file';inp.accept='image/*';if(mode==='cam')inp.setAttribute('capture','environment');window._pi=inp;inp.onchange=()=>{const f=inp.files[0];if(f)photoLoad(f)};inp.click()}
function photoLoad(f){const url=URL.createObjectURL(f);const im=new Image();im.onload=()=>{NS.PH.img=im;NS.PH.url=url;NS.PH.z=1;NS.PH.cx=im.width/2;NS.PH.cy=im.height/2;cropSheet()};im.onerror=()=>NS.toast('Bild nicht lesbar');im.src=url}
function cropSide(){return Math.min(NS.PH.img.width,NS.PH.img.height)/NS.PH.z}
function cropClamp(){const s=cropSide();NS.PH.cx=Math.max(s/2,Math.min(NS.PH.img.width-s/2,NS.PH.cx));NS.PH.cy=Math.max(s/2,Math.min(NS.PH.img.height-s/2,NS.PH.cy))}
function cropDraw(o){const cv=o||NS.$('#cv');const c=cv.getContext('2d');const s=cropSide();c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(NS.PH.img,NS.PH.cx-s/2,NS.PH.cy-s/2,s,s,0,0,cv.width,cv.height)}
function cropSheet(){NS.openSheet(`<h2>Ausschnitt wählen</h2><div class="s">Bild mit dem Finger verschieben, mit dem Regler vergrößern.</div><canvas id="cv" width="360" height="360" style="width:100%;max-width:300px;aspect-ratio:1;display:block;margin:10px auto;border-radius:14px;background:#000;touch-action:none"></canvas><input type="range" id="cz" min="1" max="4" step="0.05" value="1" style="width:100%"><div class="btns"><button class="btn" data-click="cropOk">Weiter</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
const cv=NS.$('#cv');cropDraw();NS.$('#cz').oninput=e=>{NS.PH.z=+e.target.value;cropClamp();cropDraw()};let d=null;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);d={x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(!d)return;const k=cropSide()/cv.getBoundingClientRect().width;NS.PH.cx-=(e.clientX-d.x)*k;NS.PH.cy-=(e.clientY-d.y)*k;d={x:e.clientX,y:e.clientY};cropClamp();cropDraw()};cv.onpointerup=cv.onpointercancel=()=>{d=null}}
function cropOk_L1(){const cv=document.createElement('canvas');cv.width=cv.height=480;cropDraw(cv);NS.PH.data=cv.toDataURL('image/jpeg',.82);try{URL.revokeObjectURL(NS.PH.url)}catch(_){}NS.PH.img=null;
if(NS.PH.item){setFoto(NS.PH.item,NS.PH.data);return}sheetFind('Zu welchem Rohstoff?',NS.PH.data,id=>setFoto(id,NS.PH.data))}
function cropOk(){return NS.cropOk_L2.apply(this,arguments)}
function setFoto_L1(id,data){const i=NS.getI(id);if(!i)return;i.foto=data;NS.save();NS.closeSheet();NS.stack=[];NS.R={name:'artikel',id,edit:false};NS.draw();NS.toast('Foto gespeichert')}
function setFoto(){return NS.setFoto_L2.apply(this,arguments)}
function sheetFotoMenu(id){NS.openSheet(`<h2>Foto</h2>`+[['kamera','Foto aufnehmen',["photoPick_cam",id]],['foto','Foto aus Galerie',["photoPick_gal",id]]].concat(NS.getI(id)&&NS.getI(id).foto?[['loeschen','Foto entfernen',["delFoto",id]]]:[]).map(x=>`<div class="row" style="padding:0 2px" ${NS.CA(['closeSheet_run',...[].concat(x[2])])}><div style="width:32px;display:flex;justify-content:center">${NS.ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b></div></div>`).join(''))}
function delFoto_L1(id){const i=NS.getI(id);i.foto='';NS.save();NS.draw()}
function delFoto(){return NS.delFoto_L2.apply(this,arguments)}
function heroHtml(i){return i.foto?`<div class="hero" data-click="sheetFotoMenu" data-click-a0="${i.id}"><img src="${i.foto}" alt=""></div>`:`<div style="margin-top:10px"><button class="pill" aria-label="Foto hinzufügen" title="Foto hinzufügen" style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border-radius:50%" data-click="sheetFotoMenu" data-click-a0="${i.id}">${NS.ic('kamera','var(--pri)',18)}</button></div>`}

function labelFor(id){NS.LB.sel={};NS.LB.sel[id]=true;sheetLabels()}
Object.assign(NS.ACTIONS,{
  "LIEFCB_sheetLiefEdit_2":function(event,a){NS.LIEFCB=null;sheetLiefEdit(NS.V(a[0]))},
  "saveLief":function(event,a){saveLief()},
  "liefBack":function(event,a){liefBack()},
  "delLief":function(event,a){delLief()},
  "restoreMerge":function(event,a){restoreMerge()},
  "restoreAll":function(event,a){restoreAll()},
  "catApply":function(event,a){catApply()},
  "LB_size_lbRender":function(event,a){NS.LB.size=a[0];lbRender()},
  "handleCode_val_mc":function(event,a){handleCode(NS.val('mc'))},
  "sheetNeu":function(event,a){NS.sheetNeu('',NS.V(a[0]))},
  "sheetFind_Zu_welchem":function(event,a){sheetFind('Zu welchem Rohstoff gehört der Code?',null,id=>{NS.getI(id).ean=NS.V(a[0]);NS.save();NS.closeSheet();NS.stack=[];NS.R={name:'artikel',id,edit:false};NS.draw();NS.toast('Code gespeichert')})},
  "sheetNeu_PH_data":function(event,a){NS.sheetNeu('',null,NS.PH.data)},
  "FI_cb":function(event,a){NS.FI.cb(a[0])},
  "camStop":function(event,a){camStop()},
  "cropOk":function(event,a){cropOk()},
  "closeSheet_run":function(event,a){NS.closeSheet();NS.ARUN(a)},
  "sheetFotoMenu":function(event,a){sheetFotoMenu(a[0])},
  "camStart":function(event,a){camStart()},
  "photoPick_cam":function(event,a){photoPick('cam',a[0])},
  "photoPick_gal":function(event,a){photoPick('gal',a[0])},
  "delFoto":function(event,a){delFoto(a[0])}
});
