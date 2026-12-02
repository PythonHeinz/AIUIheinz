/* io: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 20 Dateien */
import {Z} from './zustand.js';
import {CAT} from './katalog.js';
import {$, ACTIONS, ARUN, BASE, CA, CK, CM, DR_IDS, E, FOLD, GROUPS, RZMT, U, V, adoptLief, ckList, cost, dde, dirty, draw, einsatzOf, esc, eur, fettOf, fmt, getI, guard22, hSync, hideUndo, ic, kiCfg, kiOn, loadCatX, low, mutL, nf, normI, num, openSheet, rowH, rzAll, rzAltDB, rzAltEntries, rzChgAll, rzGrip, save, score, tab, toast, today, trWalk, uid} from './basis.js';
import {EXPU, IMPK, catFillDens, impU, pNum, shEl, toB, undoWrap, val} from './fach.js';
export const defUnit=k=>BASE[k];
export const pickU=(b,k)=>Z.S.expert&&Z.S.imp&&IMPK[k]?impU(b,k):k==='w'&&b>=1000?'kg':k==='v'&&b>=1000?'l':BASE[k];
export function allUnits(sel){return GROUPS.map(g=>`<optgroup label="${g[0]}">${g[1].filter(u=>Z.S.expert||!EXPU[u]||u===sel).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('')}</optgroup>`).join('')}
export function back_L1(){Z.R=Z.stack.pop()||{name:'lager',id:null};draw()}
export function closePick_L1(){['dim2','sheet2'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
export function closePick(){return closePick_L2.apply(this,arguments)}
export function pick_L1(title,opts,cur,cb){closePick();Z.PK={opts,cb};$('#app').insertAdjacentHTML('beforeend',`<div class="dim" id="dim2" data-click="closePick"></div><div class="sheet" id="sheet2" style="max-height:80%"><button class="x" data-click="closePick" aria-label="Schließen">${ic('x','currentColor',22)}</button><div class="grab"></div><h2>${esc(title)}</h2>${opts.map((o,n)=>`<div class="opt ${o[0]===cur?'on':''}" data-click="doPick" data-click-a0="${n}">${o[2]||''}<span>${esc(o[1])}</span>${o[0]===cur?`<span class="ck">${ic('check','var(--pri)',18)}</span>`:''}</div>`).join('')}</div>`)}
export function pick(){return pick_L2.apply(this,arguments)}
export function parseInci(text){const lines=String(text||'').split(/\r?\n/);
for(let n=0;n<lines.length;n++){const m=lines[n].match(/^\s*(?:INCI(?:[- ](?:Deklaration|Bezeichnung|Name|Liste))?|Inhaltsstoffe|Ingredients|Ingredientes|Composición|Zusammensetzung)\s*[:：]\s*(.*)$/i);if(!m)continue;
let acc=m[1].trim();for(let k=n+1;k<lines.length&&k<n+8;k++){const l=lines[k].trim();if(!l)break;if(LBLRE.test(l))break;if(acc&&/[.;]$/.test(acc)&&!/,$/.test(acc))break;acc+=(acc?' ':'')+l;const cut=acc.search(/[.;]\s+[A-ZÄÖÜ][a-zäöü]/);if(cut>0){acc=acc.slice(0,cut+1);break}if(acc.length>700)break}
acc=acc.replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim().replace(/[.;]+$/,'');if(acc)return acc}
return ''}
export function sheetBezug0(id,bid){const i=getI(id);const old=bid?i.bezug.find(x=>x.id===bid):null;const u=defUnit(i.kind);const ls=Object.keys(Z.S.lief);
openSheet(`<h2>${old?'Neuer Preis / Bezug':'Bezugsquelle hinzufügen'}</h2>
<label class="fld"><span>Lieferant</span><select id="f1" data-change="value___n_newLiefFromBezug" data-change-a0="${id}" data-change-a1="${bid||''}">${liefOpts(Z.BZPRE||(old?old.lief:''))}</select></label>
<label class="fld"><span>Hersteller-/Artikelnummer (optional)</span><input id="f2" value="${esc(old?old.nr:'')}"></label>
<div class="two"><label class="fld"><span>Preis in €</span><input id="f3" inputmode="decimal"></label><label class="fld"><span>für Menge</span><input id="f4" inputmode="decimal" value="${old?nf(old.menge/U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="f5">${allUnits(u)}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveBezug" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>
${old?tierHist(i,old):''}<div class="hint">Jeder Preis wird mit Datum gespeichert, so entsteht ein Preisverlauf. Die Einheit kann Gewicht, Volumen oder Stück sein. Der Preisvergleich berücksichtigt nur Angebote in der Einheitenart deines Bestands.</div>`)}
export function sheetNeu_L1(pre,ean,foto){Z.NEU={c:null,ean:ean||'',foto:foto||''};openSheet(`<h2>Neuer Rohstoff</h2>
<input id="n1" autocomplete="off" placeholder="Name eingeben, z. B. Shea" value="${esc(pre||'')}" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit;font-size:.95rem;background:var(--surf);color:var(--txt)">
<div class="cap" style="margin:14px 0 2px">Vorschläge aus dem Katalog</div><div id="hits"></div><button class="pill" style="margin-top:8px" data-click="sheetProduct">Aus Produktseite übernehmen</button>
<div class="two"><label class="fld"><span>Menge (optional)</span><input id="n2" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="n3">${allUnits('g')}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveNeu">Speichern</button><button class="btn sec" data-click="saveNeu_2">Als eigenen Rohstoff anlegen</button></div>`);
$('#n1').oninput=()=>{Z.NEU.c=null;hits()};hits();setTimeout(()=>$('#n1').focus(),50)}
export function sheetNeu(){return sheetNeu_L3.apply(this,arguments)}
export function hits(){const q=val('n1').trim().toLowerCase();const h=$('#hits');if(!q){h.innerHTML='<div class="hint" style="padding:8px 0">Tippe einen Namen – der Katalog enthält '+CAT.length+' Einträge.</div>';return}
const terms=q.split(/\s+/).filter(Boolean);const l=CAT.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).slice(0,10).map(x=>x.c);
h.innerHTML=l.length?l.map(c=>`<div class="hit ${Z.NEU.c===c.id?'on':''}" data-click="pickHit" data-click-a0="${c.id}"><b>${esc(c.n)}</b><div class="s">Katalog · ${esc(c.k)}${Z.S.items.some(i=>i.cid===c.id)?' · schon im Lager':''}</div></div>`).join(''):'<div class="hint" style="padding:8px 0">Kein Treffer – du kannst ihn als eigenen Rohstoff anlegen.</div>'}
export function pickHit(id){Z.NEU.c=id;const c=CM[id];$('#n1').value=c.n;$('#n3').value=c.u==='ml'?'ml':'g';hits()}
export function sheetSettings(){return sheetSettings_L5.apply(this,arguments)}
export const attr=s=>esc(JSON.stringify(s));
Z.LIEFCB=null;
Z.LE=null;
Z.BZPRE='';
Z.BZST=null;
export function liefsHtml(){const ls=Object.keys(Z.S.lief).sort((a,b)=>a.localeCompare(b));return ls.map(l=>{const c=Z.S.lief[l]||{};const sub=[c.versand?'Versand '+eur(c.versand):'',c.frei?'frei ab '+eur(c.frei):''].filter(Boolean).join(' · ');return `<div class="row" style="padding:0 2px" data-click="LIEFCB_sheetLiefEdit_2" data-click-a0="${attr(l)}"><div class="t"><b>${esc(l)}</b>${sub?`<div class="s">${sub}</div>`:''}</div>${ic('chev','var(--sub)',18)}</div>`}).join('')||'<div class="s">Noch keine Lieferanten.</div>'}
export function liefOpts(sel){const ls=Object.keys(Z.S.lief).sort((a,b)=>a.localeCompare(b));return `<option value="">– wählen –</option>`+ls.map(l=>`<option value="${esc(l)}" ${l===sel?'selected':''}>${esc(l)}</option>`).join('')+`<option value="__n">+ Neuen Lieferanten anlegen …</option>`}
export function sheetLiefEdit(l){const c=l?(Z.S.lief[l]||{}):{};Z.LE=l;openSheet(`<h2>${l?'Lieferant':'Neuer Lieferant'}</h2>
<label class="fld"><span>Name</span><input id="l1" value="${esc(l||'')}" placeholder="z. B. Dragon Spice"></label>
<div class="two"><label class="fld"><span>Versandkosten (€)</span><input id="l2" inputmode="decimal" value="${c.versand||''}"></label><label class="fld"><span>Kostenfrei ab (€)</span><input id="l3" inputmode="decimal" value="${c.frei||''}"></label></div>
<label class="fld"><span>Webseite (optional)</span><input id="l4" value="${esc(c.url||'')}" placeholder="https://…"></label>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveLief">Speichern</button><button class="btn sec" data-click="liefBack">Abbrechen</button></div>${l?`<div class="btns"><button class="btn danger" data-click="delLief">Lieferant entfernen</button></div>`:''}`);if(!l)setTimeout(()=>{const e=$('#l1');e&&e.focus()},50)}
export function liefBack(){const cb=Z.LIEFCB;Z.LIEFCB=null;if(cb)cb(null);else sheetSettings()}
export function saveLief_L1(){const n=val('l1').trim();if(!n){$('#er').textContent='Bitte einen Namen eingeben.';return}
if(n!==Z.LE&&Z.S.lief[n]){$('#er').textContent='Diesen Lieferanten gibt es schon.';return}
const c={versand:num(val('l2'))||0,frei:num(val('l3'))||0,url:val('l4').trim()};
if(Z.LE&&n!==Z.LE){delete Z.S.lief[Z.LE];Z.S.items.forEach(i=>i.bezug.forEach(b=>{if(b.lief===Z.LE)b.lief=n}));Z.S.shop.forEach(s=>{if(s.lief===Z.LE)s.lief=n})}
Z.S.lief[n]=c;save();const cb=Z.LIEFCB;Z.LIEFCB=null;if(cb)cb(n);else sheetSettings()}
export function saveLief(){return saveLief_L2.apply(this,arguments)}
export function delLief_L1(){const l=Z.LE;if(Z.S.items.some(i=>i.bezug.some(b=>b.lief===l))||Z.S.shop.some(s=>s.lief===l)){toast('Wird noch bei Rohstoffen verwendet');return}delete Z.S.lief[l];save();sheetSettings()}
export function delLief(){return delLief_L2.apply(this,arguments)}
export function sheetBezug(id,bid){const st=Z.BZST;Z.BZST=null;sheetBezug0(id,bid);Z.BZPRE='';if(st)['f2','f3','f4','f5'].forEach(k=>{if(st[k]!=null)$('#'+k).value=st[k]})}
export function newLiefFromBezug(id,bid){Z.BZST={f2:val('f2'),f3:val('f3'),f4:val('f4'),f5:val('f5')};Z.LIEFCB=n=>{Z.BZPRE=n||'';sheetBezug(id,bid)};sheetLiefEdit(null)}
function dlFile(name,text,mime){const b=new Blob([text],{type:mime});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
Z.dlFile=dlFile;
export function doBackup(){Z.S.lastBackup=today();save();Z.closeSheet();Z.dlFile('inciheinz-sicherung-'+today()+'.json',JSON.stringify(Object.assign({app:'inciheinz',v:1},Z.S)),'application/json');toast('Sicherung im Ordner „Downloads“ gespeichert')}
export function doCsv(){Z.closeSheet();const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const rows=[['Name','INCI','Kategorie','Menge','Einheit','EAN','MHD','Verwendung','Notiz','Lieferant','Preis','Preis für Menge']];
Z.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(i=>{const b=i.bezug.slice().reverse().sort((x,y)=>x.datum<y.datum?1:x.datum>y.datum?-1:0)[0];rows.push([i.name,i.inci,i.kat,i.unk?'':nf(i.total,3),BASE[i.kind],i.ean||'',i.mhd||'',i.verw,i.notiz,b?b.lief:'',b?nf(b.preis,2):'',b?nf(b.menge,3):''])});
Z.dlFile('inciheinz-bestand-'+today()+'.csv','﻿'+rows.map(r=>r.map(q).join(';')).join('\r\n'),'text/csv');toast('Tabelle gespeichert')}
export function parseCSV(text){text=String(text||'').replace(/^﻿/,'');const first=text.split(/\r?\n/,1)[0]||'';let d=';',best=-1;[';',',','\t'].forEach(c=>{const n=first.split(c).length;if(n>best){best=n;d=c}});
const rows=[];let row=[],cell='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}else if(ch==='"')q=true;else if(ch===d){row.push(cell);cell=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);cell='';rows.push(row);row=[]}else cell+=ch}
if(cell!==''||row.length){row.push(cell);rows.push(row)}return rows.filter(r=>r.some(c=>String(c).trim()!==''))}
export const COLMAP={name:['name','bezeichnung','produkt','produktname','zutat','rohstoff','artikel'],inci:['inci','incibezeichnung','incideklaration'],kategorie:['kategorie','gruppe','typ'],form:['form','konsistenz'],menge:['menge','bestand','anzahl'],einheit:['einheit'],preis:['preis','kosten'],quelle:['quelle','lieferant','shop','link','bezugsquelle'],verwendung:['verwendung','wirkweise','wirkung','anwendung'],mhd:['mhd','haltbarkeit','mindesthaltbarbis'],notiz:['notiz','bemerkung','anmerkung','kommentar'],beschreibung:['beschreibung','info'],ean:['ean','barcode','gtin','ean13'],dichte:['dichte','dichtegml'],einsatzvon:['einsatzvon','einsatzvonprozent'],einsatzbis:['einsatzbis','einsatzbisprozent']};
export function pDate(v){v=String(v||'').trim();const m=v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);if(m)return m[3]+'-'+('0'+m[2]).slice(-2)+'-'+('0'+m[1]).slice(-2);return /^\d{4}-\d{2}-\d{2}$/.test(v)?v:''}
Z.IMP=null;
export function csvPlan_L1(rows){if(rows.length<2)return {error:'Die Datei enthält keine Datenzeilen.'};
const head=rows[0].map(h=>FOLD(h).replace(/[^a-z0-9]/g,''));const col={};Object.keys(COLMAP).forEach(k=>{for(let i=0;i<head.length;i++)if(COLMAP[k].includes(head[i])&&col[k]==null)col[k]=i});
if(col.name==null)return {error:'Keine Spalte „Name“ gefunden. Die erste Zeile braucht Überschriften, zum Beispiel: Name; INCI; Menge.'};
const haveN={},haveC={},haveE={};Z.S.items.forEach(i=>{haveN[FOLD(i.name)]=1;if(i.cid)haveC[i.cid]=1;if(i.ean)haveE[i.ean]=1});
const kats=[...new Set(CAT.map(c=>c.k))];const neu=[];let schon=0,leer=0;const seen={};
for(let r=1;r<rows.length;r++){const row=rows[r];const g=k=>col[k]==null?'':String(row[col[k]]==null?'':row[col[k]]).trim();
const name=g('name');if(!name){leer++;continue}const key=FOLD(name);const c=CAT.find(x=>FOLD(x.n)===key)||null;const ean=g('ean').replace(/\s+/g,'');
if(haveN[key]||seen[key]||(c&&haveC[c.id])||(ean&&haveE[ean])){schon++;continue}seen[key]=1;
const eh=g('einheit');const u=Object.keys(U).find(x=>FOLD(x)===FOLD(eh))||'g';const mg=pNum(g('menge'));const kind=U[u].k;const total=mg>0?toB(mg,u):0;
const inci=g('inci');const kt=FOLD(g('kategorie'));const kat=kt?kats.find(k=>{const x=FOLD(k);return x===kt||x.startsWith(kt)||kt.startsWith(x)}):null;
let note=g('notiz');if(g('kategorie')&&!kat&&!c)note=(note?note+' · ':'')+'Kategorie (Import): '+g('kategorie');
const pr=pNum(g('preis').replace(/[€\s]/g,''));const q=g('quelle');
const o={kind,total,unk:mg==null,verw:g('verwendung'),dens:pNum(g('dichte'))||0,dmin:pNum(g('einsatzvon'))||0,dmax:pNum(g('einsatzbis'))||0,beschr:g('beschreibung'),mhd:pDate(g('mhd')),ean,quelle:q};
let it;if(c){it=Z.mk(c,o);if(inci&&FOLD(inci)!==FOLD(c.i)){it.inci=inci;it.ist='ungeprüft'}}else{it=Z.mk(null,Object.assign(o,{name,inci,ist:inci?'ungeprüft':'eigen',kat:kat||'Eigene',form:FORMS_OK(g('form'))}))}
if(pr!=null&&mg>0){it.bezug.push({id:uid(),lief:q&&!/^https?:/i.test(q)?q:'Import',nr:'',preis:pr,menge:total,kind,datum:today()})}else if(pr!=null){note=(note?note+' · ':'')+'Preis (Import): '+nf(pr,2)+' €'}
it.notiz=note;neu.push(it)}
return {neu,schon,leer,cols:Object.keys(col).length}}
export function csvPlan(){return csvPlan_L2.apply(this,arguments)}
export function FORMS_OK(f){return ['flüssig','fest','pulver','pastös'].find(x=>FOLD(x)===FOLD(f))||''}
export function doImport(inp){const f=inp.files[0];if(!f)return;if(/\.xlsx$/i.test(f.name)){f.arrayBuffer().then(b=>{inp.value='';return xlsxRows(b)}).then(rows=>{const p=csvPlan(rows);if(p.error){sheetMsg('Einlesen nicht möglich',p.error);return}Z.IMP={plan:p};sheetImpPrev()}).catch(()=>sheetMsg('Datei nicht lesbar','Die Excel-Datei konnte nicht gelesen werden. Speichere sie als .xlsx oder .csv.'));return}
f.text().then(t=>{inp.value='';t=t.replace(/^﻿/,'');
if(/^\s*\{/.test(t)){try{const d=JSON.parse(t);if(!Array.isArray(d.items))throw 0;Z.IMP={json:d};sheetRestore()}catch(e){sheetMsg('Datei nicht lesbar','Das ist keine gültige Sicherungsdatei.')}return}
const p=csvPlan(parseCSV(t));if(p.error){sheetMsg('Einlesen nicht möglich',p.error);return}Z.IMP={plan:p};sheetImpPrev()})}
export function sheetMsg(h,t){openSheet(`<h2>${h}</h2><div style="font-size:.9rem">${esc(t)}</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`)}
export function sheetImpPrev_L1(){const p=Z.IMP.plan;if(!p.neu.length){sheetMsg('Nichts Neues','Alle '+p.schon+' Einträge sind schon im Lager.');return}
openSheet(`<h2>Tabelle einlesen</h2><div style="font-size:1rem;font-weight:600">${p.neu.length} neu, ${p.schon} schon vorhanden</div><div class="s" style="margin-top:4px">Schon vorhandene Rohstoffe werden nicht verändert. Fehlende Angaben ergänzt du später in der App.</div>
<div class="card" style="margin-top:10px;padding:4px 14px">${p.neu.slice(0,8).map(i=>`<div class="kv"><span>${esc(i.name)}</span><span class="s">${i.unk?'Menge offen':fmt(i.total,i.kind)}</span></div>`).join('')}${p.neu.length>8?`<div class="s" style="padding:8px 0">… und ${p.neu.length-8} weitere</div>`:''}</div>
<div class="btns"><button class="btn" data-click="impGo">${p.neu.length} hinzufügen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function sheetImpPrev(){return sheetImpPrev_L2.apply(this,arguments)}
export function impGo_L1(){const p=Z.IMP.plan;p.neu.forEach(i=>Z.S.items.push(i));adoptLief();save();Z.closeSheet();tab('lager');toast(p.neu.length+' Rohstoffe hinzugefügt')}
export function impGo(){return impGo_L3.apply(this,arguments)}
export function sheetRestore(){const d=Z.IMP.json;const n=d.items.length;openSheet(`<h2>Sicherung einlesen</h2><div style="font-size:1rem;font-weight:600">${n} Rohstoffe in der Datei</div><div class="s" style="margin-top:4px">Du hast aktuell ${Z.S.items.length} Rohstoffe. Wähle, wie die Sicherung übernommen werden soll.</div>
<div class="btns col"><button class="btn" data-click="restoreMerge">Nur neue Rohstoffe ergänzen</button><button class="btn danger" data-click="restoreAll">Alles ersetzen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function restoreAll_L1(){const d=Z.IMP.json;delete d.app;delete d.v;Z.S=d;Z.S.items=Z.S.items.map(normI);Z.S.shop=Z.S.shop||[];Z.S.lief=Z.S.lief||{};if(!Z.S.orte)Z.S.orte=['Regal','Schrank','Schublade','Kühlschrank'];Z.S.seeded=true;adoptLief();loadCatX();save();Z.closeSheet();tab('lager');toast('Sicherung eingelesen')}
export function restoreAll(){return restoreAll_L2.apply(this,arguments)}
export function restoreMerge_L1(){const d=Z.IMP.json;const hn={},hc={};Z.S.items.forEach(i=>{hn[FOLD(i.name)]=1;if(i.cid)hc[i.cid]=1});let n=0;d.items.map(normI).forEach(i=>{if((i.cid&&hc[i.cid])||hn[FOLD(i.name)])return;Z.S.items.push(i);n++});
Object.keys(d.lief||{}).forEach(l=>{if(!Z.S.lief[l])Z.S.lief[l]=d.lief[l]});(d.orte||[]).forEach(o=>{if(!Z.S.orte.includes(o))Z.S.orte.push(o)});adoptLief();save();Z.closeSheet();tab('lager');toast(n+' Rohstoffe ergänzt')}
export function restoreMerge(){return restoreMerge_L4.apply(this,arguments)}
Z.CU=null;
export async function sheetCatUpd(){openSheet(`<h2>Katalog aktualisieren</h2><div class="s" style="margin-bottom:8px">Installiert: ${Z.S.catmeta&&Z.S.catmeta.version?'Katalog '+esc(Z.S.catmeta.version)+(Z.S.catmeta.date?' vom '+dde(Z.S.catmeta.date):''):'Grundkatalog der App'} · ${CAT.length} Einträge</div><div id="cu" class="s">Suche nach einer neuen Katalogversion …</div>`);
try{const r=await fetch('katalog.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const d=await r.json();if(!Array.isArray(d.items))throw 0;
const neu=d.items.filter(c=>!CM[c.id]);const fix=[],conf=[];
d.items.forEach(c=>{const o=CM[c.id];if(!o)return;const ch=['n','i','k','h','a','u','s','q','p','d','e0','e1','eq','b','v','f','bq','sap_koh','sap_naoh','jodzahl','schmelzpunkt','sap_quelle','w','rzf','haerte','seifenfarbe','schaum','seifeneinsatz','sq','was','tensidklasse'].some(k=>c[k]!=null&&c[k]!==o[k]);if(!ch)return;
fix.push(c);if(c.i!=null&&c.i!==o.i)Z.S.items.forEach(it=>{if(it.cid===c.id&&it.inci&&it.inci!==o.i&&it.inci!==c.i)conf.push({it,c})})});
const inciN=fix.filter(c=>c.i!=null&&c.i!==CM[c.id].i).length;Z.CU={neu,fix,conf,meta:{version:d.version||'',date:d.date||''}};
if(!neu.length&&!fix.length){$('#cu').innerHTML=`<div style="font-size:1rem;font-weight:600">Dein Katalog ist aktuell.</div><div class="s" style="margin-top:4px">Katalog ${esc(d.version||'')}${d.date?' vom '+dde(d.date):''} · ${CAT.length} Einträge</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`;return}
$('#cu').innerHTML=`<div style="font-size:1rem;font-weight:600">${neu.length} ${neu.length===1?'neuer Eintrag':'neue Einträge'}, ${inciN} ${inciN===1?'INCI-Korrektur':'INCI-Korrekturen'}${fix.length>inciN?', '+(fix.length-inciN)+' ergänzte Angaben':''}</div><div class="s" style="margin-top:4px">Deine Mengen, Preise, Texte, Fotos und eigenen Änderungen bleiben unverändert.</div>
${conf.length?`<div class="cap" style="margin:14px 0 4px">Du hast die INCI selbst geändert</div><div class="s">Haken setzen = Katalog-Fassung übernehmen.</div>${conf.map((x,n)=>`<label class="chk" style="margin:8px 0 0;align-items:flex-start"><input type="checkbox" id="cf${n}"> <span><b>${esc(x.it.name)}</b><br><span class="s">Deine: ${esc(x.it.inci)}<br>Katalog: ${esc(x.c.i)}</span></span></label>`).join('')}`:''}
<div class="btns"><button class="btn" data-click="catApply">Aktualisieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`}
catch(e){$('#cu').innerHTML=`<div style="font-size:.9rem">Es ist gerade kein Katalog-Update erreichbar. Prüfe die Internetverbindung und versuche es später noch einmal.</div><div class="btns"><button class="btn" data-click="closeSheet">OK</button></div>`}}
export function catApply(){const {neu,fix,conf}=Z.CU;const ok=new Set();conf.forEach((x,n)=>{if($('#cf'+n)&&$('#cf'+n).checked)ok.add(x.it.id)});
const confIds=new Set(conf.map(x=>x.it.id));
fix.forEach(c=>{const o=CM[c.id];Z.S.items.forEach(it=>{if(it.cid!==c.id||c.i==null||c.i===o.i)return;if(it.inci===o.i||!it.inci||ok.has(it.id)){it.inci=c.i}});
const f={};['n','i','k','h','a','u','s','q','p','d','e0','e1','eq','b','v','f','bq','sap_koh','sap_naoh','jodzahl','schmelzpunkt','sap_quelle','w','rzf','haerte','seifenfarbe','schaum','seifeneinsatz','sq','was','tensidklasse'].forEach(k=>{if(c[k]!=null)f[k]=c[k]});Z.S.catfix[c.id]=Object.assign(Z.S.catfix[c.id]||{},f);Object.assign(o,f)});
neu.forEach(c=>{Z.S.catadd.push(c);CAT.push(c);CM[c.id]=c});Z.S.catmeta=Z.CU.meta;try{catFillDens()}catch(e){}save();Z.closeSheet();draw();toast('Katalog aktualisiert')}
export const LB={size:'M',sel:{},mark:true,only:false};
export const LFIT={S:12,M:15,L:15};
export function labelHtml(i,sz){const mw=Math.max(1,...String(i.name).split(/[\s\/]+/).map(w=>w.length));const k=Math.max(.6,Math.min(1,LFIT[sz]/mw));return `<div class="label size-${sz}" lang="de"><div class="lq">${QR.toSVG('INCIHEINZ:'+i.id,{margin:1})}</div><div class="lt"><div class="ln" style="--k:${k.toFixed(2)}">${esc(i.name)}</div><div class="lc">${esc(i.id.toUpperCase())}</div>${i.inci?`<div class="lin">${esc(i.inci)}</div>`:''}</div></div>`}
export function sheetLabels_L1(){if(!Z.S.items.length){sheetMsg('Keine Rohstoffe','Lege zuerst Rohstoffe an, dann kannst du Etiketten drucken.');return}
openSheet(`<h2>Etiketten &amp; Druck</h2><div class="cap" style="margin:6px 0">Größe</div><div id="lbs" style="display:flex;gap:8px;flex-wrap:wrap"></div>
<div id="lbp" style="margin:12px 0 4px;overflow:hidden"></div>
<div class="cap" style="margin:12px 0 4px">Rohstoffe wählen</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="pill" data-click="lbAll">Alle</button><button class="pill" data-click="lbAll_2">Keine</button><button class="pill" data-click="lbNew">Noch nicht gedruckt</button></div>
<div id="lbl" style="max-height:34vh;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px"></div>
<label class="chk"><input type="checkbox" ${LB.mark?'checked':''} data-change="LB_mark_checked"> Danach als gedruckt markieren</label>
<div class="btns"><button class="btn" id="lbgo" data-click="lbPrint">Drucken</button></div>
<div class="hint">Der Druckdialog deines Geräts öffnet sich. Wähle dort „Tatsächliche Größe“ bzw. 100 %, damit die Etiketten maßgetreu bleiben.</div>`);lbRender()}
export function sheetLabels(){return sheetLabels_L3.apply(this,arguments)}
export function lbRender_L1(){const SZ={S:'Klein 38×21',M:'Mittel 48×25',L:'Groß 63×38'};
$('#lbs').innerHTML=Object.keys(SZ).map(k=>`<button class="pill" style="${LB.size===k?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="LB_size_lbRender" data-click-a0="${k}">${SZ[k]} mm</button>`).join('');
const l=Z.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name));
$('#lbl').innerHTML=l.map(i=>`<label class="chk" style="margin:0;padding:8px 0;align-items:center"><input type="checkbox" ${LB.sel[i.id]?'checked':''} data-change="LB_sel_checked" data-change-a0="${i.id}"> <span style="min-width:0;overflow-wrap:anywhere">${esc(i.name)}${i.gedr?` <span class="s">· gedruckt ${dde(i.gedr)}</span>`:''}</span></label>`).join('');lbRender2()}
export function lbRender(){return lbRender_L3.apply(this,arguments)}
export function lbRender2_L1(){const l=Z.S.items.filter(i=>LB.sel[i.id]);const first=l[0]||Z.S.items[0];$('#lbp').innerHTML=first?`<div class="s" style="margin-bottom:4px">Vorschau</div>${labelHtml(first,LB.size)}`:'';$('#lbgo').textContent=l.length?`${l.length} ${l.length===1?'Etikett':'Etiketten'} drucken`:'Drucken'}
export function lbRender2(){return lbRender2_L2.apply(this,arguments)}
export function lbAll(on){Z.S.items.forEach(i=>LB.sel[i.id]=!!on);lbRender()}
export function lbNew(){LB.sel={};Z.S.items.forEach(i=>{if(!i.gedr)LB.sel[i.id]=true});lbRender()}
export function lbPrint_L1(){const l=Z.S.items.filter(i=>LB.sel[i.id]);if(!l.length){toast('Bitte Rohstoffe auswählen');return}
let p=document.getElementById('prt');if(p)p.remove();p=document.createElement('div');p.id='prt';p.innerHTML=`<div class="lsheet">${l.map(i=>labelHtml(i,LB.size)).join('')}</div>`;document.body.appendChild(p);
const done=()=>{window.removeEventListener('afterprint',done);const e=document.getElementById('prt');if(e)e.remove();if(LB.mark){l.forEach(i=>i.gedr=today());save();if(document.getElementById('lbl'))lbRender()}};
window.addEventListener('afterprint',done);setTimeout(()=>window.print(),80)}
export function lbPrint(){return lbPrint_L2.apply(this,arguments)}
export const HILFE=[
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
export function sheetHilfe(){openSheet(`<h2>Anleitung</h2>`+HILFE.map((h,n)=>`<details class="ac" ${n===0?'open':''}><summary>${h[0]}</summary><p>${h[1]}</p></details>`).join(''))}
Z.CAM=null;
Z.PH=null;
Z.FI=null;
export function ownId(raw){const s=String(raw||'').trim();const m=s.match(/^INCIHEINZ:([A-Za-z0-9]+)$/i)||s.match(/#\/i\/([A-Za-z0-9]{3,10})\s*$/);const id=(m?m[1]:s).toLowerCase();return Z.S.items.find(i=>i.id.toLowerCase()===id)||null}
export function handleCode(raw){const s=String(raw||'').trim();if(!s)return;const own=ownId(s);if(own){Z.stack=[];Z.R={name:'artikel',id:own.id,edit:false};draw();return}
const code=s.replace(/\s+/g,'');const hit=Z.S.items.find(i=>i.ean&&(i.ean===code||i.ean===s));if(hit){Z.stack=[];Z.R={name:'artikel',id:hit.id,edit:false};draw();return}
sheetUnknown(s)}
export function sheetUnknown(code){openSheet(`<h2>Unbekannter Code</h2><div class="card" style="padding:12px 14px;margin:6px 0 10px;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9rem">${esc(code)}</div><div class="s">Dieser Code gehört noch zu keinem Rohstoff. Neu anlegen?</div>
<div class="btns col"><button class="btn" data-click="sheetNeu" data-click-a0="${attr(code)}">Neuen Rohstoff anlegen</button><button class="btn sec" data-click="sheetFind_Zu_welchem" data-click-a0="${attr(code)}">Vorhandenem Rohstoff zuordnen</button></div>`)}
export function sheetFind(title,thumb,cb){Z.FI={cb};openSheet(`<h2>${title}</h2>${thumb?`<div style="display:flex;gap:12px;align-items:center;margin:6px 0"><img src="${thumb}" style="width:64px;height:64px;border-radius:12px;object-fit:cover"><div class="s">Das Bild wird für diesen Rohstoff verwendet.</div></div>`:''}<input id="fq" placeholder="Rohstoff suchen …" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit;font-size:.95rem;background:var(--surf);color:var(--txt);margin-top:8px"><div id="fl" style="margin-top:6px"></div>${thumb?`<button class="btn sec" style="width:100%;margin-top:10px" data-click="sheetNeu_PH_data">Neuen Rohstoff anlegen</button>`:''}`);$('#fq').oninput=findList;findList()}
export function findList(){const q=FOLD(val('fq'));const l=Z.S.items.filter(i=>!q||FOLD(i.name+' '+i.inci).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,8);$('#fl').innerHTML=l.map(i=>`<div class="hit" data-click="FI_cb" data-click-a0="${i.id}"><b>${esc(i.name)}</b><div class="s">${esc(i.kat)}</div></div>`).join('')||'<div class="hint" style="padding:8px 0">Nichts gefunden.</div>'}
export async function camStart(){if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!('BarcodeDetector' in window)){toast('Automatisches Scannen ist hier nicht möglich – bitte Code von Hand eingeben');const e=$('#mc');if(e)e.focus();return}
$('#app').insertAdjacentHTML('beforeend',`<div id="camov" class="camov"><video id="camv" playsinline muted></video><div class="camfr"></div><div class="camtx">Code in den Rahmen halten</div><div class="cambt"><button class="btn sec" style="flex:1" data-click="camStop">Schließen</button></div></div>`);
try{const want=['qr_code','ean_13','ean_8','upc_a','upc_e','code_128','code_39'];let sup=want;try{const s=await BarcodeDetector.getSupportedFormats();sup=want.filter(f=>s.includes(f))}catch(_){}
Z.CAM={st:await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false}),det:new BarcodeDetector({formats:sup}),on:true,seen:{},t0:0};
const v=$('#camv');v.srcObject=Z.CAM.st;await v.play();
const tick=async()=>{if(!Z.CAM||!Z.CAM.on)return;try{const r=await Z.CAM.det.detect(v);const now=Date.now();r.forEach(x=>{const c=String(x.rawValue||'').trim();if(c&&!Z.CAM.seen[c]){Z.CAM.seen[c]=1;if(!Z.CAM.t0)Z.CAM.t0=now;if(navigator.vibrate)try{navigator.vibrate(30)}catch(_){}}});if(Z.CAM.t0){const cs=Object.keys(Z.CAM.seen);const fr=document.querySelector('.camfr'),tx=document.querySelector('.camtx');if(fr)fr.classList.add('ok');if(tx)tx.innerHTML=cs.map(c=>'✓ '+esc(codeLabel(c))).join('<br>');if(now-Z.CAM.t0>=1500){camStop();camDone(cs);return}}}catch(e){}setTimeout(tick,150)};tick()}
catch(e){camStop();toast('Kamera nicht erlaubt oder nicht verfügbar')}}
export function camStop(){if(Z.CAM){Z.CAM.on=false;try{Z.CAM.st.getTracks().forEach(t=>t.stop())}catch(_){}Z.CAM=null}const o=document.getElementById('camov');if(o)o.remove()}
export function photoPick(mode,itemId){Z.PH={item:itemId||null};const inp=document.createElement('input');inp.type='file';inp.accept='image/*';if(mode==='cam')inp.setAttribute('capture','environment');window._pi=inp;inp.onchange=()=>{const f=inp.files[0];if(f)photoLoad(f)};inp.click()}
export function photoLoad(f){const url=URL.createObjectURL(f);const im=new Image();im.onload=()=>{Z.PH.img=im;Z.PH.url=url;Z.PH.z=1;Z.PH.cx=im.width/2;Z.PH.cy=im.height/2;cropSheet()};im.onerror=()=>toast('Bild nicht lesbar');im.src=url}
export function cropSide(){return Math.min(Z.PH.img.width,Z.PH.img.height)/Z.PH.z}
export function cropClamp(){const s=cropSide();Z.PH.cx=Math.max(s/2,Math.min(Z.PH.img.width-s/2,Z.PH.cx));Z.PH.cy=Math.max(s/2,Math.min(Z.PH.img.height-s/2,Z.PH.cy))}
export function cropDraw(o){const cv=o||$('#cv');const c=cv.getContext('2d');const s=cropSide();c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(Z.PH.img,Z.PH.cx-s/2,Z.PH.cy-s/2,s,s,0,0,cv.width,cv.height)}
export function cropSheet(){openSheet(`<h2>Ausschnitt wählen</h2><div class="s">Bild mit dem Finger verschieben, mit dem Regler vergrößern.</div><canvas id="cv" width="360" height="360" style="width:100%;max-width:300px;aspect-ratio:1;display:block;margin:10px auto;border-radius:14px;background:#000;touch-action:none"></canvas><input type="range" id="cz" min="1" max="4" step="0.05" value="1" style="width:100%"><div class="btns"><button class="btn" data-click="cropOk">Weiter</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
const cv=$('#cv');cropDraw();$('#cz').oninput=e=>{Z.PH.z=+e.target.value;cropClamp();cropDraw()};let d=null;
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);d={x:e.clientX,y:e.clientY}};
cv.onpointermove=e=>{if(!d)return;const k=cropSide()/cv.getBoundingClientRect().width;Z.PH.cx-=(e.clientX-d.x)*k;Z.PH.cy-=(e.clientY-d.y)*k;d={x:e.clientX,y:e.clientY};cropClamp();cropDraw()};cv.onpointerup=cv.onpointercancel=()=>{d=null}}
export function cropOk_L1(){const cv=document.createElement('canvas');cv.width=cv.height=480;cropDraw(cv);Z.PH.data=cv.toDataURL('image/jpeg',.82);try{URL.revokeObjectURL(Z.PH.url)}catch(_){}Z.PH.img=null;
if(Z.PH.item){setFoto(Z.PH.item,Z.PH.data);return}sheetFind('Zu welchem Rohstoff?',Z.PH.data,id=>setFoto(id,Z.PH.data))}
export function cropOk(){return cropOk_L2.apply(this,arguments)}
export function setFoto_L1(id,data){const i=getI(id);if(!i)return;i.foto=data;save();Z.closeSheet();Z.stack=[];Z.R={name:'artikel',id,edit:false};draw();toast('Foto gespeichert')}
export function setFoto(){return setFoto_L2.apply(this,arguments)}
export function sheetFotoMenu(id){openSheet(`<h2>Foto</h2>`+[['kamera','Foto aufnehmen',["photoPick_cam",id]],['foto','Foto aus Galerie',["photoPick_gal",id]]].concat(getI(id)&&getI(id).foto?[['loeschen','Foto entfernen',["delFoto",id]]]:[]).map(x=>`<div class="row" style="padding:0 2px" ${CA(['closeSheet_run',...[].concat(x[2])])}><div style="width:32px;display:flex;justify-content:center">${ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b></div></div>`).join(''))}
export function delFoto_L1(id){const i=getI(id);i.foto='';save();draw()}
export function delFoto(){return delFoto_L2.apply(this,arguments)}
export function labelFor(id){LB.sel={};LB.sel[id]=true;sheetLabels()}
Object.assign(ACTIONS,{
  "LIEFCB_sheetLiefEdit_2":function(event,a){Z.LIEFCB=null;sheetLiefEdit(V(a[0]))},
  "saveLief":function(event,a){saveLief()},
  "liefBack":function(event,a){liefBack()},
  "delLief":function(event,a){delLief()},
  "restoreMerge":function(event,a){restoreMerge()},
  "restoreAll":function(event,a){restoreAll()},
  "catApply":function(event,a){catApply()},
  "LB_size_lbRender":function(event,a){LB.size=a[0];lbRender()},
  "handleCode_val_mc":function(event,a){handleCode(val('mc'))},
  "sheetNeu":function(event,a){sheetNeu('',V(a[0]))},
  "sheetFind_Zu_welchem":function(event,a){sheetFind('Zu welchem Rohstoff gehört der Code?',null,id=>{getI(id).ean=V(a[0]);save();Z.closeSheet();Z.stack=[];Z.R={name:'artikel',id,edit:false};draw();toast('Code gespeichert')})},
  "sheetNeu_PH_data":function(event,a){sheetNeu('',null,Z.PH.data)},
  "FI_cb":function(event,a){Z.FI.cb(a[0])},
  "camStop":function(event,a){camStop()},
  "cropOk":function(event,a){cropOk()},
  "closeSheet_run":function(event,a){Z.closeSheet();ARUN(a)},
  "sheetFotoMenu":function(event,a){sheetFotoMenu(a[0])},
  "camStart":function(event,a){camStart()},
  "photoPick_cam":function(event,a){photoPick('cam',a[0])},
  "photoPick_gal":function(event,a){photoPick('gal',a[0])},
  "delFoto":function(event,a){delFoto(a[0])}
});
export function dlBlob(name,blob){if(Z.SHARE22&&navigator.share&&navigator.canShare){try{const f=new File([blob],name,{type:blob.type||'application/octet-stream'});if(navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(e=>{if(!e||e.name!=='AbortError')dl22(name,blob)});return}}catch(_){}}dl22(name,blob)}
export function crc32(u8){if(!crc32.t){crc32.t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crc32.t[n]=c>>>0}}let crc=-1;for(let i=0;i<u8.length;i++)crc=crc32.t[(crc^u8[i])&255]^(crc>>>8);return (crc^-1)>>>0}
export function zipStore(files,mime){const enc=new TextEncoder();const parts=[],cd=[];let off=0;const u16=n=>[n&255,(n>>8)&255],u32=n=>[n&255,(n>>8)&255,(n>>16)&255,(n>>>24)&255];
files.forEach(f=>{const nm=enc.encode(f.name),data=enc.encode(f.text),crc=crc32(data),sz=data.length;
const lh=new Uint8Array([0x50,0x4b,3,4,...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(sz),...u32(sz),...u16(nm.length),...u16(0)]);
parts.push(lh,nm,data);cd.push(new Uint8Array([0x50,0x4b,1,2,...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(crc),...u32(sz),...u32(sz),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nm);off+=lh.length+nm.length+sz});
const cl=cd.reduce((a,b)=>a+b.length,0);const end=new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(cl),...u32(off),0,0]);
return new Blob([...parts,...cd,end],{type:mime})}
export const xe=s=>String(s==null?'':s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const colL=n=>{let s='';n++;while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s};
export function xlsxBlob(head,rows,sheet){const all=[head].concat(rows);const wid=head.map((h,c)=>Math.min(46,Math.max(8,...all.map(r=>String(r[c]==null?'':r[c]).length))+2));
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
export const csvNum=v=>typeof v==='number'?String(Math.round(v*10000)/10000).replace('.',','):v;
export function outFile_L1(base,head,rows,fmt,txt,sheet){if(fmt==='xlsx'){dlBlob(base+'.xlsx',xlsxBlob(head,rows,sheet));Z.closeSheet();toast('Excel-Datei gespeichert')}
else if(fmt==='csv'){const q=v=>'"'+String(v==null?'':csvNum(v)).replace(/"/g,'""')+'"';dlBlob(base+'.csv',new Blob(['﻿'+[head].concat(rows).map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));Z.closeSheet();toast('CSV-Datei gespeichert')}
else sheetText(txt)}
export function outFile(){return outFile_L3.apply(this,arguments)}
export function sheetText(txt){openSheet(`<h2>Text</h2><textarea id="xt" readonly style="width:100%;height:220px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.82rem;background:var(--surf);color:var(--txt)">${esc(txt)}</textarea><div class="btns"><button class="btn" data-click="xtCopy">Kopieren</button>${navigator.share?`<button class="btn sec" data-click="xtShare">Teilen</button>`:''}</div>`)}
export function xtCopy(){const t=$('#xt');t.select();try{navigator.clipboard.writeText(t.value)}catch(e){document.execCommand('copy')}toast('Kopiert')}
export function xtShare(){navigator.share({text:$('#xt').value}).catch(()=>{})}
Z.XF='xlsx';
export function fmtRadios_L1(){return `<div class="cap" style="margin:14px 0 2px">Format</div>`+[['xlsx','Excel (.xlsx)','empfohlen, öffnet sich überall korrekt'],['csv','CSV (.csv)','für Tabellen-Programme, UTF-8 mit Semikolon'],['txt','Text','zum Kopieren oder Teilen, z. B. per Messenger']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xf" value="${f[0]}" ${Z.XF===f[0]?'checked':''} data-change="XF_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}
export function fmtRadios(){return fmtRadios_L2.apply(this,arguments)}
Z.XG='lief';
export function sheetExpShop(){if(!Z.S.shop.some(s=>getI(s.item))){sheetMsg('Einkaufsliste leer','Es gibt nichts zu exportieren.');return}Z.XG=E.mode==='liste'?'liste':'lief';
openSheet(`<h2>Einkaufsliste exportieren</h2><div class="cap" style="margin:8px 0 2px">Aufbau</div>${[['lief','Nach Lieferant','sortiert und gruppiert je Lieferant'],['liste','Alle Rohstoffe','eine Liste, alphabetisch']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xg" value="${f[0]}" ${Z.XG===f[0]?'checked':''} data-change="XG_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}${fmtRadios()}<div class="btns"><button class="btn" data-click="shopGo">Exportieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function shopGo(){const rows=Z.S.shop.filter(s=>getI(s.item)).map(s=>{const i=getI(s.item);const u=pickU(s.menge,i.kind);const c=s.lief?cost(s,s.lief):null;const bz=i.bezug.filter(b=>b.lief===s.lief).slice().reverse().sort((a,b)=>a.datum<b.datum?1:a.datum>b.datum?-1:0)[0];return {l:s.lief||'',n:i.name,m:Math.round(s.menge/U[u].f*1000)/1000,u,p:c!=null?Math.round(c*100)/100:'',nr:bz&&bz.nr&&bz.nr!=='[Nr.]'?bz.nr:'',st:fmt(i.total,i.kind)}});
if(Z.XG==='lief')rows.sort((a,b)=>(a.l===''?1:0)-(b.l===''?1:0)||a.l.localeCompare(b.l)||a.n.localeCompare(b.n));else rows.sort((a,b)=>a.n.localeCompare(b.n));
const head=['Lieferant','Rohstoff','Menge','Einheit','Preis (€, geschätzt)','Artikelnr.','Aktuell im Lager'];
let txt='';if(Z.XG==='lief'){let cur=null;rows.forEach(r=>{if(r.l!==cur){cur=r.l;txt+=(txt?'\n':'')+(r.l||'Ohne Lieferant')+'\n'}txt+=`- ${nf(r.m,3)} ${r.u} ${r.n}${r.p!==''?' ('+eur(r.p)+')':''}\n`})}else txt=rows.map(r=>`- ${nf(r.m,3)} ${r.u} ${r.n}${r.l?' ('+r.l+')':''}`).join('\n');
outFile('inciheinz-einkaufsliste-'+today(),head,rows.map(r=>[r.l,r.n,r.m,r.u,r.p,r.nr,r.st]),Z.XF,txt,'Einkaufsliste')}
export const XCOLS={name:'Name',inci:'INCI',kat:'Kategorie',menge:'Menge',einheit:'Einheit',ean:'EAN',mhd:'MHD',min:'Mindestmenge',lief:'Lieferant',preis:'Preis (€)',pmenge:'Preis für Menge',verw:'Verwendung',notiz:'Notiz',neu:'Aufgenommen am',chg:'Zuletzt geändert',beschr:'Beschreibung / Funktion',dens:'Dichte (g/ml)',dmin:'Einsatz von (%)',dmax:'Einsatz bis (%)',sapk:'Verseifungszahl (mg KOH/g)',sapn:'NaOH-Bedarf (g je g Fett)',iod:'Jodzahl',smp:'Schmelzpunkt',alt:'Alternativen'};
export const XS={scope:'alle',kat:'',pmin:'',pmax:'',cols:{name:1,inci:1,kat:1,menge:1,einheit:1,mhd:1,lief:1,preis:1}};
export const lastB=i=>i.bezug.slice().reverse().sort((x,y)=>x.datum<y.datum?1:x.datum>y.datum?-1:0)[0]||null;
export function xsFilter(){const pmin=num(XS.pmin),pmax=num(XS.pmax),now=new Date();return Z.S.items.filter(i=>{const sc=XS.scope;
if(sc==='bestand'&&!(i.total>0||i.unk))return false;if(sc==='knapp'&&!low(i))return false;if(sc==='bald'&&!(i.mhd&&(new Date(i.mhd)-now)/864e5<=30))return false;if(sc==='abg'&&!(i.mhd&&new Date(i.mhd)<now))return false;if(sc==='leer'&&!(!i.unk&&i.total<=0))return false;
if(XS.kat&&i.kat!==XS.kat)return false;const b=lastB(i);if(pmin!=null&&!(b&&b.preis>=pmin))return false;if(pmax!=null&&!(b&&b.preis<=pmax))return false;return true}).sort((a,b)=>a.name.localeCompare(b.name))}
export function sheetExpStock(){const kats=[...new Set(Z.S.items.map(i=>i.kat))].sort();
openSheet(`<h2>Bestandstabelle exportieren</h2>
<label class="fld"><span>Welche Rohstoffe?</span><select id="xs1" data-change="xsSet">${[['alle','Alle (auch aufgebrauchte)'],['bestand','Nur mit Bestand'],['knapp','Nur knappe (unter Mindestmenge)'],['bald','Läuft in 30 Tagen ab oder abgelaufen'],['abg','Nur abgelaufene'],['leer','Nur aufgebrauchte']].map(o=>`<option value="${o[0]}" ${XS.scope===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></label>
<label class="fld"><span>Kategorie</span><select id="xs2" data-change="xsSet"><option value="">Alle Kategorien</option>${kats.map(k=>`<option ${XS.kat===k?'selected':''}>${esc(k)}</option>`).join('')}</select></label>
<div class="two"><label class="fld"><span>Preis ab (€)</span><input id="xs3" inputmode="decimal" value="${esc(XS.pmin)}" data-input="xsSet"></label><label class="fld"><span>Preis bis (€)</span><input id="xs4" inputmode="decimal" value="${esc(XS.pmax)}" data-input="xsSet"></label></div>
<div class="s" style="margin-top:4px">Der Preis bezieht sich auf den zuletzt erfassten Bezug.</div>
<div class="cap" style="margin:14px 0 6px">Spalten</div><div id="xcols" style="display:flex;flex-wrap:wrap;gap:8px"></div>${fmtRadios()}
<div id="xcnt" style="margin-top:14px;font-weight:600;font-size:.95rem"></div>
<div class="btns"><button class="btn" data-click="xsGo">Exportieren</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);xsRender()}
export function xsSet(){XS.scope=val('xs1');XS.kat=val('xs2');XS.pmin=val('xs3');XS.pmax=val('xs4');xsCnt()}
export function xsCnt(){const n=xsFilter().length;$('#xcnt').textContent=n+(n===1?' Rohstoff wird exportiert':' Rohstoffe werden exportiert')}
export function xsRender(){$('#xcols').innerHTML=Object.keys(XCOLS).map(k=>`<button class="pill" style="${XS.cols[k]?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="XS_cols_XS" data-click-a0="${k}" data-click-a1="${k}">${XCOLS[k]}</button>`).join('');xsCnt()}
export function xsGo(){const l=xsFilter();const ks=Object.keys(XCOLS).filter(k=>XS.cols[k]);if(!l.length){toast('Kein Rohstoff passt zum Filter');return}if(!ks.length){toast('Bitte mindestens eine Spalte wählen');return}
const row=i=>{const b=lastB(i);const u=pickU(i.total,i.kind);const m={name:i.name,inci:i.inci,kat:i.kat,menge:i.unk?'':Math.round(i.total/U[u].f*1000)/1000,einheit:i.unk?'':u,ean:i.ean||'',mhd:i.mhd||'',min:i.min?fmt(i.min,i.kind):'',lief:b?b.lief:'',preis:b?b.preis:'',pmenge:b?fmt(b.menge,b.kind):'',verw:i.verw,notiz:i.notiz,neu:i.neu||'',chg:i.chg||i.neu||'',dens:i.dens>0?i.dens:'',beschr:i.beschr||'',dmin:einsatzOf(i).lo||'',dmax:einsatzOf(i).hi||'',sapk:fettOf(i).sapk.v,sapn:fettOf(i).sapn.v,iod:fettOf(i).iod.v,smp:fettOf(i).smp.v,alt:rzAltTxt(i)};return ks.map(k=>m[k])};
const rows=l.map(row);const txt=[ks.map(k=>XCOLS[k]).join('\t')].concat(rows.map(r=>r.map(v=>String(v==null?'':csvNum(v)).replace(/[\t\r\n]+/g,' ')).join('\t'))).join('\n');
outFile('inciheinz-bestand-'+today(),ks.map(k=>XCOLS[k]),rows,Z.XF,txt,'Bestand')}
export function sheetBackup_L1(){openSheet(`<h2>Sicherung der ganzen App</h2>
<div style="font-size:.9rem;line-height:1.5">
<p style="margin:6px 0"><b>Was ist das?</b> Eine einzige Datei (.json) mit allem, was in der App steht: Rohstoffe, Preise, Lieferanten, Einkaufsliste, Einstellungen und Fotos. Sie ist kein Tabellen-Export zum Bearbeiten, sondern eine Kopie der ganzen App.</p>
<p style="margin:6px 0"><b>Wofür?</b> Für ein neues Handy, nach einer Neuinstallation oder wenn Browserdaten gelöscht wurden. Dort installierst du die App, wählst Mehr › Import und die Sicherungsdatei, und alles ist wieder da.</p>
<p style="margin:6px 0"><b>Wo liegt die Datei?</b> Sie landet im Download-Ordner deines Handys (Android: Dateien › Downloads). Von dort kopierst du sie an einen sicheren Ort außerhalb des Handys, zum Beispiel in dein Google Drive, per E-Mail an dich selbst oder auf den PC.</p>
<p style="margin:6px 0"><b>Wichtig:</b> Die Daten der App liegen nur im Browser dieses Handys. Wer die App deinstalliert oder die Browserdaten löscht, verliert sie. Die Sicherungsdatei bleibt dagegen erhalten, solange du sie nicht löschst.</p></div>
<div class="s" style="margin-top:8px">${Z.S.lastBackup?'Letzte Sicherung: '+dde(Z.S.lastBackup):'Noch keine Sicherung erstellt.'}</div>
<div class="btns"><button class="btn" data-click="doBackup">Sicherung jetzt speichern</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
export function sheetBackup(){return sheetBackup_L3.apply(this,arguments)}
HILFE.splice(HILFE.findIndex(h=>h[0]==='Katalog aktualisieren'),0,
['Wo liegt meine Sicherung?','Die Sicherung ist eine .json-Datei und landet im Download-Ordner deines Handys. Die Daten der App selbst liegen nur im Browser dieses Handys und sind weg, wenn du die App deinstallierst oder Browserdaten löschst. Kopiere die Sicherungsdatei deshalb nach außen, zum Beispiel in dein Google Drive, per E-Mail an dich selbst oder auf den PC. Auf einem neuen Handy installierst du die App, wählst Mehr › Import und die Datei und dann „Alles ersetzen“.'],
['Export als Excel, CSV oder Text','Unter Mehr › Export bekommst du die Einkaufsliste (nach Lieferant oder als ganze Liste) und die Bestandstabelle. Du wählst vorher das Format: Excel (empfohlen), CSV oder Text zum Kopieren und Teilen. Bei der Bestandstabelle filterst du, welche Rohstoffe und welche Spalten dabei sein sollen, zum Beispiel nur abgelaufene oder nur Rohstoffe über einem Preis. Das ist etwas anderes als die Sicherung, die immer die ganze App enthält.']);
Object.assign(ACTIONS,{
  "xtCopy":function(event,a){xtCopy()},
  "xtShare":function(event,a){xtShare()},
  "shopGo":function(event,a){shopGo()},
  "XG_value":function(event,a){Z.XG=this.value},
  "xsSet":function(event,a){xsSet()},
  "xsGo":function(event,a){xsGo()},
  "XS_cols_XS":function(event,a){XS.cols[a[0]]=XS.cols[a[1]]?0:1;xsRender()}
});
export const LBLRE=/^\s*(Produktname|Name|Artikelnummer|Artikel-?Nr\.?|Herkunft|Erscheinungsbild|Funktion|Beschreibung|Anwendung|Hersteller|Verwendung|Lieferzeit|Inhalt|EAN|GTIN|Dosierung|Besonderheit|Eigenschaften|Aussehen|Geruch|Haltbarkeit|Lagerung|Ideal for|Country of origin|Origin|Storage|Nutritional declaration|Energy|Best before|Net weight|Allergens|Usage|Description|Ingredientes|Almacenamiento|Conservación|País de origen|Origen|Contenido|Modo de empleo|Uso)\b[^:\n]{0,20}[:：]/i;
export function parseProduct_L1(text){const t=String(text||'').replace(/ /g,' ');const r={name:'',inci:parseInci(t),nr:'',form:'',ean:'',url:'',offers:[]};
let m=t.match(/Produktname\s*[:：]\s*(.+)/i);if(m)r.name=m[1].trim();
m=t.match(/Artikel(?:nummer|-?\s?Nr\.?)\s*[:：]\s*([^\s|]+)/i);if(m)r.nr=m[1].trim();
if(!r.name){const ls=t.split(/\r?\n/).map(x=>x.trim());const k=ls.findIndex(x=>/^Artikel(?:nummer|-?\s?Nr)/i.test(x));if(k>0){for(let j=k-1;j>=0;j--){if(ls[j]&&ls[j].length<80){r.name=ls[j];break}}}}
m=t.match(/(?:EAN|GTIN)\s*[:：]?\s*(\d{8,14})/i);if(m)r.ean=m[1];
m=t.match(/https?:\/\/[^\s)>"']+/);if(m)r.url=m[0];
m=t.match(/(?:Erscheinungsbild|Aussehen|Konsistenz)\s*[:：]\s*(.+)/i);const ap=m?m[1]:'';
if(ap){if(/pulver/i.test(ap))r.form='Pulver';else if(/granulat/i.test(ap))r.form='Granulat';else if(/wachs|pellet/i.test(ap))r.form='Wachs/Pellets';else if(/paste|gel|creme|pastös/i.test(ap))r.form='Paste/Gel';else if(/öl\b/i.test(ap))r.form='Öl';else if(/flüssig|viskos|klar/i.test(ap))r.form='flüssig';else if(/fest|butter/i.test(ap))r.form='fest'}
const re=/(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)(?![a-zäöüA-Z])\s*[|:\-–—]?\s*(\d+(?:[.,]\d+)?)\s*(?:€|EUR)/gi;const seen={};let x;
while((x=re.exec(t))){const mg=pNum(x[1]),pr=pNum(x[3]);const u=x[2].toLowerCase();if(!(mg>0)||pr==null||!U[u])continue;const k=mg+u+pr;if(seen[k])continue;seen[k]=1;r.offers.push({m:mg,u,p:pr})}
if(!r.name){const ls=t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const f=ls.find(x=>x.length<110&&!/[:：]\s*$/.test(x)&&!/^(inci|artikel|auswahl|produkt|preis|angebot|grundpreis|inkl|zzgl|€)/i.test(x));if(f){const q=f.match(/^(.*?)[\s,–-]+(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)\s*$/i);if(q&&q[1].length>2){r.name=q[1].trim();r.fq={m:pNum(q[2]),u:q[3].toLowerCase()}}else r.name=f}}
if(!r.offers.length){const q0=r.fq||(()=>{const f=t.split(/\r?\n/).map(x=>x.trim()).find(x=>x);const q=f&&f.match(/(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)\s*$/i);return q?{m:pNum(q[1]),u:q[2].toLowerCase()}:null})();
if(q0&&q0.m>0&&U[q0.u]){const rx=/(?:€\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:€|EUR))/g;let y,best=null;while((y=rx.exec(t))){const tail=t.slice(y.index+y[0].length,y.index+y[0].length+14);const head=t.slice(Math.max(0,y.index-14),y.index);if(/^\s*\/\s*\d/.test(tail)||/^\s*(?:EUR)?\s*\/\s*\d/.test(tail)||/grundpreis|uvp|statt/i.test(head))continue;const p=pNum(y[1]||y[2]);if(p!=null&&p>0){best=p;break}}if(best!=null)r.offers.push({m:q0.m,u:q0.u,p:best})}}
return r}
export function parseProduct(){return parseProduct_L2.apply(this,arguments)}
Z.PP=null;
export function sheetProduct_L1(id){Z.PP={id:id||null};openSheet(`<h2>Aus Produktseite übernehmen</h2><div class="hint" style="margin:0 0 8px">Öffne die Produktseite deines Lieferanten, kopiere den Text (oder die wichtigen Teile) und füge ihn hier ein. Die App liest nur Fakten aus: Name, INCI, Artikelnummer, Form und Preise. Beschreibungstexte werden nicht übernommen. Du siehst vorher eine Vorschau.</div><textarea id="pt" rows="8" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;background:#fff" placeholder="Text hier einfügen"></textarea><div class="err" id="er"></div><div class="btns"><button class="btn" data-click="prodRead">Auslesen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function sheetProduct(){return sheetProduct_L6.apply(this,arguments)}
export function prodRead_L1(){const r=parseProduct(val('pt'));if(!r.name&&!r.inci&&!r.offers.length&&!r.nr){$('#er').textContent='Es wurden keine verwertbaren Angaben gefunden. Kopiere bitte etwas mehr Text der Seite, z. B. mit Produktname, INCI und Preisen.';return}Z.PP.r=r;prodPrev()}
export function prodRead(){return prodRead_L2.apply(this,arguments)}
export function prodPrev_L1(){const r=Z.PP.r,i=Z.PP.id?getI(Z.PP.id):null;
const ck=(k,l,v,old)=>v?`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="checkbox" id="pp_${k}" checked> <span><b style="font-weight:600">${l}</b><br><span style="overflow-wrap:anywhere">${esc(v)}</span>${old&&old!==v?`<br><span class="s">bisher: ${esc(old)}</span>`:''}</span></label>`:'';
const ls=Object.keys(Z.S.lief).sort((a,b)=>a.localeCompare(b));
openSheet(`<h2>Das wurde gefunden</h2><div class="s">Abgewählte Angaben werden nicht übernommen.</div>
${ck('name','Name',r.name,i&&i.name)}${ck('inci','INCI',r.inci,i&&i.inci)}${ck('nr','Artikelnummer (beim Bezug)',r.nr)}${ck('form','Form',r.form,i&&i.form)}${ck('ean','EAN',r.ean,i&&i.ean)}${ck('url','Link (Quelle)',r.url,i&&i.quelle)}
${r.offers.length?`<div class="cap" style="margin:16px 0 0">Preise</div>${r.offers.map((o,n)=>`<label class="chk" style="margin-top:8px"><input type="checkbox" id="po_${n}" checked> ${nf(o.m,3)} ${o.u} · ${eur(o.p)}</label>`).join('')}<label class="fld"><span>Lieferant für diese Preise</span><select id="pp_l" data-change="value___n_prodNewLief">${liefOpts(Z.BZPRE)}</select></label>`:''}
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="prodApply">${i?'Übernehmen':'Rohstoff anlegen'}</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function prodPrev(){return prodPrev_L2.apply(this,arguments)}
export function prodNewLief(){Z.LIEFCB=n=>{Z.BZPRE=n||'';prodPrev();Z.BZPRE=''};sheetLiefEdit(null)}
export function prodApply_L1(){const r=Z.PP.r;const on=k=>{const e=document.getElementById('pp_'+k);return e&&e.checked};
const offs=r.offers.filter((o,n)=>document.getElementById('po_'+n)&&document.getElementById('po_'+n).checked);const lief=offs.length?val('pp_l'):'';
if(offs.length&&(!lief||lief==='__n')){$('#er').textContent='Bitte einen Lieferanten für die Preise wählen oder die Preise abwählen.';return}
let it=Z.PP.id?getI(Z.PP.id):null;
if(!it){const nm=on('name')&&r.name?r.name:(r.name||'Neuer Rohstoff');const c=CAT.find(x=>FOLD(x.n)===FOLD(nm))||null;const kind=offs.length&&U[offs[0].u].k==='v'?'v':'w';it=c?Z.mk(c,{kind}):Z.mk(null,{name:nm,kind});it.unk=true;Z.S.items.push(it)}
else if(on('name')&&r.name)it.name=r.name;
if(on('inci')&&r.inci){it.inci=r.inci;it.ist='ungeprüft'}
if(on('form')&&r.form)it.form=r.form;if(on('ean')&&r.ean)it.ean=r.ean;if(on('url')&&r.url)it.quelle=r.url;
offs.forEach(o=>it.bezug.push({id:uid(),lief,nr:on('nr')?r.nr:'',preis:o.p,menge:toB(o.m,o.u),kind:U[o.u].k,datum:today()}));
adoptLief();save();Z.closeSheet();Z.stack=[];Z.R={name:'artikel',id:it.id,edit:false};draw();toast(Z.PP.id?'Übernommen – bitte kurz prüfen':'Rohstoff angelegt – bitte kurz prüfen')}
export function prodApply(){return prodApply_L6.apply(this,arguments)}
Object.assign(ACTIONS,{
  "prodRead":function(event,a){prodRead()},
  "prodApply":function(event,a){prodApply()},
  "value___n_prodNewLief":function(event,a){if(this.value==='__n')prodNewLief()}
});
export async function inflRaw(u8){const ds=new DecompressionStream('deflate-raw');const w=ds.writable.getWriter();w.write(u8);w.close();return new Uint8Array(await new Response(ds.readable).arrayBuffer())}
export async function unzipFiles(buf){const u=new Uint8Array(buf),dv=new DataView(buf);let e=u.length-22;while(e>=0&&dv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw 0;const n=dv.getUint16(e+10,true);let p=dv.getUint32(e+16,true);const out={};
for(let k=0;k<n;k++){if(dv.getUint32(p,true)!==0x02014b50)break;const meth=dv.getUint16(p+10,true),csz=dv.getUint32(p+20,true),nl=dv.getUint16(p+28,true),xl=dv.getUint16(p+30,true),cl=dv.getUint16(p+32,true),lo=dv.getUint32(p+42,true);const name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
if(!/^xl\/(sharedStrings\.xml|worksheets\/[^/]+\.xml|workbook\.xml)$/.test(name))continue;const ln=dv.getUint16(lo+26,true),lx=dv.getUint16(lo+28,true);const d=u.subarray(lo+30+ln+lx,lo+30+ln+lx+csz);out[name]=new TextDecoder().decode(meth===0?d:await inflRaw(d))}return out}
export function xmlText(s){return s.replace(/<[^>]+>/g,'').replace(/&#(x?)([0-9a-fA-F]+);/g,(m,x,n)=>String.fromCodePoint(parseInt(n,x?16:10))).replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&')}
export function colIx(r){let n=0;for(const c of r.replace(/\d/g,''))n=n*26+c.charCodeAt(0)-64;return n-1}
export async function xlsxRows(buf){const f=await unzipFiles(buf);const sh=Object.keys(f).filter(k=>/worksheets\//.test(k)).sort()[0];if(!sh)throw 0;
const ss=[];(f['xl/sharedStrings.xml']||'').replace(/<si>([\s\S]*?)<\/si>/g,(m,a)=>{ss.push(xmlText(a.replace(/<rPh[\s\S]*?<\/rPh>/g,'')));return m});
const rows=[];f[sh].replace(/<row\b[^>]*>([\s\S]*?)<\/row>/g,(m,a)=>{const r=[];a.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(mm,at,b)=>{const ref=(at.match(/\br="([A-Z]+\d+)"/)||[])[1];const t=(at.match(/\bt="(\w+)"/)||[])[1];let v='';b=b||'';if(t==='inlineStr')v=xmlText(b);else{const x=(b.match(/<v>([\s\S]*?)<\/v>/)||[])[1];if(x!=null){v=t==='s'?ss[+x]||'':xmlText(x);if(!t||t==='n')v=v.replace('.',',')}}
const ix=ref?colIx(ref):r.length;while(r.length<ix)r.push('');r[ix]=v;return mm});rows.push(r);return m});
return rows.filter(r=>r.some(c=>String(c).trim()!==''))}
export function codeLabel(s){const own=ownId(s);if(own)return own.name;const code=s.replace(/\s+/g,'');const h=Z.S.items.find(i=>i.ean&&(i.ean===code||i.ean===s));return h?h.name:s}
export function camDone(cs){if(cs.length===1){handleCode(cs[0]);return}openSheet(`<h2>${cs.length} Codes erkannt</h2><div class="s" style="margin-bottom:6px">Wähle, welcher Code gelten soll.</div>`+cs.map(c=>`<div class="hit" data-click="closeSheet_handleCode" data-click-a0="${attr(c)}"><b>${esc(codeLabel(c))}</b><div class="s" style="font-family:ui-monospace,Menlo,Consolas,monospace">${esc(c)}</div></div>`).join('')+`<div class="btns"><button class="btn sec" data-click="closeSheet_camStart">Nochmal scannen</button></div>`)}
export function tierHist(i,o){const a=i.bezug.filter(y=>y.lief===o.lief&&(y.nr||'')===(o.nr||'')&&Math.round(y.menge*1000)===Math.round(o.menge*1000)).sort((x,y)=>x.datum<y.datum?-1:x.datum>y.datum?1:0).reverse();if(a.length<2)return '';return `<div class="cap" style="margin:14px 0 2px">Bisherige Preise</div>`+a.map(y=>`<div class="kv"><span>${dde(y.datum)}</span><span>${eur(y.preis)}</span></div>`).join('')}
Object.assign(ACTIONS,{
  "closeSheet_handleCode":function(event,a){Z.closeSheet();handleCode(V(a[0]))},
  "closeSheet_camStart":function(event,a){Z.closeSheet();camStart()}
});
COLMAP.datum=['datum','preisdatum','stand','erfasstam','preisstand'];
export const NK=s=>FOLD(s).replace(/[^a-z0-9]/g,'');
export function pDate2(v){if(typeof v==='number'||/^\d{5}(\.\d+)?$/.test(String(v).trim())){const n=Math.floor(parseFloat(v));if(n>30000&&n<80000){const d=new Date(Date.UTC(1899,11,30)+n*864e5);return d.toISOString().slice(0,10)}}return pDate(v)}
export function csvPlan_L2(rows){const p=csvPlan_L1(rows);if(p.error)return p;
const head=rows[0].map(h=>FOLD(h).replace(/[^a-z0-9]/g,''));const col={};Object.keys(COLMAP).forEach(k=>{for(let i=0;i<head.length;i++)if(COLMAP[k].includes(head[i])&&col[k]==null)col[k]=i});
const byN={},byE={};Z.S.items.forEach(i=>{byN[NK(i.name)]=i;if(i.ean)byE[i.ean]=i});
p.upd=[];p.dup=0;
for(let r=1;r<rows.length;r++){const row=rows[r];const g=k=>col[k]==null?'':String(row[col[k]]==null?'':row[col[k]]).trim();
const name=g('name');if(!name)continue;const ean=g('ean').replace(/\s+/g,'');const it=byN[NK(name)]||(ean&&byE[ean])||null;if(!it)continue;
const eh=g('einheit');const u=Object.keys(U).find(x=>FOLD(x)===FOLD(eh));const mg=pNum(g('menge'));const pr=pNum(g('preis').replace(/[€\s]/g,''));if(!u||!(mg>0)||pr==null)continue;
const q=g('quelle');const lief=q&&!/^https?:/i.test(q)?q:'Import';const dt=pDate2(col.datum==null?'':row[col.datum])||today();const kind=U[u].k;
if(kind!==it.kind){p.dup++;continue}
const m=toB(mg,u);const same=it.bezug.concat(p.upd.filter(x=>x.it===it).map(x=>x.b)).some(b=>b.lief===lief&&Math.round(b.menge*1000)===Math.round(m*1000)&&Math.abs(b.preis-pr)<0.005&&b.datum===dt);
if(same){p.dup++;continue}
p.upd.push({it,b:{id:uid(),lief,nr:'',preis:pr,menge:m,kind,datum:dt}})}
return p}
export function sheetImpPrev_L2(){const p=Z.IMP.plan;const n=p.neu.length,u=(p.upd||[]).length;if(!n&&!u){sheetMsg('Nichts Neues','Alle '+p.schon+' Einträge sind schon im Lager.'+(p.dup?' Die Preise dazu sind ebenfalls schon vorhanden.':''));return}
const names=[...new Set((p.upd||[]).map(x=>x.it.name))];
openSheet(`<h2>Tabelle einlesen</h2><div style="font-size:1rem;font-weight:600">${n} neu, ${p.schon} schon vorhanden${u?', '+u+' Preise zum Ergänzen':''}</div><div class="s" style="margin-top:4px">Schon vorhandene Rohstoffe werden nicht verändert. Nur neue Preise (mit Datum) kommen zu den Bezugsquellen dazu.</div>
${n?`<div class="card" style="margin-top:10px;padding:4px 14px">${p.neu.slice(0,6).map(i=>`<div class="kv"><span>${esc(i.name)}</span><span class="s">${i.unk?'Menge offen':fmt(i.total,i.kind)}</span></div>`).join('')}${n>6?`<div class="s" style="padding:8px 0">… und ${n-6} weitere</div>`:''}</div>`:''}
${u?`<div class="cap" style="margin:12px 0 2px">Neue Preise für</div><div class="card" style="padding:4px 14px">${names.slice(0,6).map(nm=>`<div class="kv"><span>${esc(nm)}</span><span class="s">${p.upd.filter(x=>x.it.name===nm).length} Preise</span></div>`).join('')}${names.length>6?`<div class="s" style="padding:8px 0">… und ${names.length-6} weitere</div>`:''}</div>`:''}
<div class="btns"><button class="btn" data-click="impGo">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function impGo_L2(){const p=Z.IMP.plan;p.neu.forEach(i=>Z.S.items.push(i));(p.upd||[]).forEach(x=>{x.it.bezug.push(x.b)});adoptLief();save();Z.closeSheet();tab('lager');toast(p.neu.length+' neu, '+(p.upd||[]).length+' Preise ergänzt')}
Object.assign(ACTIONS,{
  "impGo":function(event,a){impGo()},
  "closeSheet":function(event,a){Z.closeSheet()},
  "sheetNeu_pickHit":function(event,a){sheetNeu(a[0]);pickHit(a[1])}
});
export const OCRB=[['tesseract.min.js',0.05],['worker.min.js',0.11],['tesseract-core-simd-lstm.wasm.js',3.95]];
export const OCRL={deu:['deu.traineddata.gz',1.33],eng:['eng.traineddata.gz',2.95],spa:['spa.traineddata.gz',2.1]};
export const ocrLangs=()=>({de:['deu','eng'],en:['eng','deu'],es:['spa','eng']})[Z.S.lang]||['deu','eng'];
export const ocrList=()=>OCRB.concat(ocrLangs().map(l=>OCRL[l]));
export const OCR={get files(){return ocrList().map(x=>x[0])},get est(){return ocrList().map(x=>x[1])},get size(){return Math.round(ocrList().reduce((a,x)=>a+x[1],0)*10)/10}};
export const ocrUrl=f=>new URL('ocr/'+f,location.href).href;
export async function ocrHave(){try{if(!window.caches)return false;const c=await caches.open('inciheinz-ocr');for(const f of OCR.files)if(!await c.match(ocrUrl(f)))return false;return true}catch(e){return false}}
export async function ocrFetchAll(prog){let done=0;const tot=OCR.est.reduce((a,b)=>a+b,0);for(let k=0;k<OCR.files.length;k++){const r=await fetch(ocrUrl(OCR.files[k]),{cache:'no-cache'});if(!r.ok)throw new Error('http '+r.status);const rd=r.clone().body.getReader();let got=0;for(;;){const x=await rd.read();if(x.done)break;got+=x.value.length;prog((done+Math.min(got/1048576,OCR.est[k]))/tot)}done+=OCR.est[k];prog(done/tot)}}
export function ocrScript(){return new Promise((ok,no)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.src=ocrUrl('tesseract.min.js');s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.appendChild(s)})}
export function ocrPick(m){if(!m){Z.PP=Z.PP||{id:null};openSheet(`<h2>Bild lesen</h2><div class="s" style="margin:4px 0 10px">Woher kommt das Bild?</div><div class="btns col"><button class="btn" data-click="ocrPick_cam">Kamera</button><button class="btn sec" data-click="ocrPick_gal">Galerie oder Screenshot</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);return}
const i=document.createElement('input');i.type='file';i.accept='image/*';if(m==='cam')i.setAttribute('capture','environment');else if(window.OCRCB)i.multiple=true;i.style.display='none';i.onchange=()=>{ocrStart(i);setTimeout(()=>i.remove(),60000)};document.body.appendChild(i);i.click()}
export function ocrBar(t,p){const e=document.getElementById('ocrt');if(!e)return;e.textContent=t;document.getElementById('ocrb').style.width=Math.round(p*100)+'%'}
export function ocrSheet(h,t){openSheet(`<h2>${h}</h2><div class="s" id="ocrt" style="margin:6px 0 10px">${t}</div><div style="height:8px;border-radius:4px;background:var(--line);overflow:hidden"><div id="ocrb" style="height:100%;width:0;background:var(--pri);transition:width .2s"></div></div><div class="btns"><button class="btn sec" data-click="OCRX_closeSheet">Abbrechen</button></div>`)}
Z.OCRX=0;
Z.OCRF=null;
export async function ocrStart(inp){const f=inp.files&&inp.files[0];if(!f)return;Z.OCRF=inp.multiple?[...inp.files].slice(0,5):f;Z.OCRX=0;if(await ocrHave())return ocrRun();
openSheet(`<h2>Texterkennung einrichten</h2><div style="font-size:.92rem;margin-bottom:6px">Zum Lesen von Bildern lädt die App einmalig ein kleines Lesemodul (ca. ${String(OCR.size).replace('.',',')} MB) und speichert es auf dem Gerät. Danach funktioniert das Lesen auch ohne Internet. Dein Bild wird nur auf dem Gerät verarbeitet und nirgendwohin gesendet.</div><div class="btns"><button class="btn" data-click="ocrInstall">Laden und fortfahren</button><button class="btn sec" data-click="OCRF_closeSheet">Abbrechen</button></div>`)}
export async function ocrInstall(){ocrSheet('Lesemodul wird geladen','0 %');try{await ocrFetchAll(p=>{if(!Z.OCRX)ocrBar(Math.round(p*100)+' %',p)});if(Z.OCRX)return;ocrRun()}catch(e){if(!Z.OCRX)sheetMsg('Laden nicht möglich','Das Lesemodul konnte nicht geladen werden. Prüfe die Internetverbindung und versuche es noch einmal.')}}
export async function ocrImg(f){const bm=await createImageBitmap(f);const m=Math.max(bm.width,bm.height);const k=m>2600?2600/m:(m<1400?Math.min(2,1400/m):1);const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(bl=>{bl.h=c.height;r(bl)},'image/png'))}
export async function ocrRun(){const f=Z.OCRF;Z.OCRF=null;if(!f)return;ocrSheet('Text wird gelesen','Bild wird vorbereitet …');let w=null;
try{await ocrScript();const fl=Array.isArray(f)?f:[f];const img=await ocrImg(fl[0]);if(Z.OCRX)return;
w=await Tesseract.createWorker(ocrLangs(),1,{workerPath:ocrUrl('worker.min.js'),corePath:ocrUrl('tesseract-core-simd-lstm.wasm.js'),langPath:new URL('ocr',location.href).href,cacheMethod:'none',gzip:true,logger:m=>{if(Z.OCRX||!m)return;if(m.status==='recognizing text')ocrBar('Text wird gelesen … '+Math.round(m.progress*100)+' %',m.progress);else ocrBar('Lesemodul startet …',0.05)}});
const r=await w.recognize(img,{},{blocks:true});let more='';for(let q=1;q<fl.length;q++){if(Z.OCRX)break;ocrBar('Bild '+(q+1)+' von '+fl.length+' wird gelesen …',0.1);const im2=await ocrImg(fl[q]);const r2=await w.recognize(im2,{},{blocks:true});more+='\n\n'+(r2.data.text||'')}await w.terminate();w=null;if(Z.OCRX)return;r.data.text=(r.data.text||'')+more;
let t=(r.data.text||'').split('\n').filter(l=>/[A-Za-zÄÖÜäöüßÁÉÍÓÚáéíóúñ]{3}/.test(l)||!l.trim()).join('\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
const ti=window.OCRCB?'':ocrTitle(r.data,img.h);if(ti&&!/^\s*Produktname\s*:/im.test(t))t='Produktname: '+ti+'\n'+t;
if(window.OCRCB){const cb=window.OCRCB;window.OCRCB=null;cb(t);return}sheetProduct(Z.PP&&Z.PP.id);const ta=document.getElementById('pt');if(ta)ta.value=t;
const h=document.querySelector('#sheet .hint,.sheet .hint');
if(!t){$('#er').textContent='Im Bild wurde kein Text erkannt. Versuche ein schärferes Bild oder einen Screenshot.'}else{$('#er').textContent='';toast('Text aus Bild gelesen. Bitte kurz prüfen.')}
}catch(e){try{if(w)await w.terminate()}catch(_){}if(!Z.OCRX)sheetMsg('Lesen nicht möglich','Das Bild konnte nicht gelesen werden. Möglicherweise unterstützt dieses Gerät das Lesemodul nicht. Du kannst den Text stattdessen kopieren und einfügen.')}}
export function sheetProduct_L2(id){sheetProduct_L1(id);const ta=document.getElementById('pt');if(ta)ta.insertAdjacentHTML('beforebegin',`<div class="two" style="margin:0 0 8px"><button class="btn sec" data-click="ocrPick_cam">Kamera</button><button class="btn sec" data-click="ocrPick_gal">Galerie / Screenshot</button></div>`)}
export function ocrTitle(d,H){const L=[];(d.blocks||[]).forEach(bl=>bl.paragraphs.forEach(pa=>pa.lines.forEach(l=>{const tx=l.text.trim();if(/[A-Za-zÄÖÜäöüß]{3}/.test(tx)&&l.bbox.y0<H*0.6)L.push({h:l.bbox.y1-l.bbox.y0,y0:l.bbox.y0,y1:l.bbox.y1,t:tx})})));if(!L.length)return '';L.sort((a,b)=>a.y0-b.y0);const mx=Math.max(...L.map(x=>x.h));if(mx<28)return '';let k=L.findIndex(x=>x.h>=mx*0.99);const g=[L[k]];for(let j=k+1;j<L.length;j++){const p=g[g.length-1];if(L[j].h>=mx*0.6&&L[j].y0-p.y1<mx*0.6)g.push(L[j]);else break}for(let j=k-1;j>=0;j--){const f=g[0];if(L[j].h>=mx*0.6&&f.y0-L[j].y1<mx*0.6)g.unshift(L[j]);else break}return g.map(x=>x.t).join(' ').replace(/\s+\d+(?:[.,]\d+)?\s?(?:kg|g|mg|ml|l)\s*$/i,'').replace(/\s+/g,' ').trim()}
Object.assign(ACTIONS,{
  "ocrPick_cam":function(event,a){ocrPick('cam')},
  "ocrPick_gal":function(event,a){ocrPick('gal')},
  "OCRX_closeSheet":function(event,a){Z.OCRX=1;Z.closeSheet()},
  "ocrInstall":function(event,a){ocrInstall()},
  "OCRF_closeSheet":function(event,a){Z.OCRF=null;Z.closeSheet()}
});
export const impGo_L3=undoWrap(impGo_L2,'impGo','Import übernommen');
export const restoreAll_L2=undoWrap(restoreAll_L1,'restoreAll','Sicherung eingelesen');
export const restoreMerge_L2=undoWrap(restoreMerge_L1,'restoreMerge','Sicherung ergänzt');
export const prodApply_L2=undoWrap(prodApply_L1,'prodApply','Produktdaten übernommen');
export const delFoto_L2=undoWrap(delFoto_L1,'delFoto','Foto entfernt');
export const setFoto_L2=undoWrap(setFoto_L1,'setFoto','Foto gespeichert');
export const saveLief_L2=undoWrap(saveLief_L1,'saveLief','Lieferant gespeichert');
export const delLief_L2=undoWrap(delLief_L1,'delLief','Lieferant entfernt');
export const NKd=s=>FOLD(String(s||'')).replace(/[^a-z0-9]/g,'');
export function dupOf(name,ean,cid){const a=NKd(name);return Z.S.items.find(i=>{if(cid&&i.cid===cid)return true;if(ean&&i.ean&&i.ean===ean)return true;const b=NKd(i.name);if(!a||!b)return false;if(a===b)return true;const mn=Math.min(a.length,b.length),mx=Math.max(a.length,b.length);return mn>=5&&mn/mx>=.6&&(a.includes(b)||b.includes(a))})||null}
export function prodApply_L3(){if(!Z.PP.id&&!Z.PP.dupOk){const r=Z.PP.r||{};const d=dupOf(r.name,r.ean,null);if(d){const e=$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">Du kannst die Angaben dort übernehmen. Du siehst vorher, was sich ändert.</div><button class="pill" data-click="PP_id_prodPrev" data-click-a0="${d.id}">In „${esc(d.name).slice(0,28)}“ übernehmen</button> <button class="pill" data-click="PP_dupOk_prodApply">Trotzdem neu anlegen</button></div>`;return}}}
return prodApply_L2()}
export const prodApply_L4=undoWrap(prodApply_L3,'prodApply','Produktdaten übernommen');
export function fmtRadios_L2(){return `<div class="cap" style="margin:14px 0 2px">Format</div>`+[['xlsx','Excel (.xlsx)','öffnet sich überall korrekt'],['csv','CSV (.csv)','UTF-8 mit Semikolon, für Tabellen-Programme'],['pdf','PDF','zum Ansehen, Drucken oder Senden'],['txt','Text','kopieren oder per E-Mail und Messenger teilen']].map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="xf" value="${f[0]}" ${Z.XF===f[0]?'checked':''} data-change="XF_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join('')}
export function outFile_L2(base,head,rows,fmt,txt,sheet){if(fmt==='pdf'){pdfOut(base,head,rows,sheet);return}return outFile_L1(base,head,rows,fmt,txt,sheet)}
export function pdfOut(base,head,rows,title){const h=`<!doctype html><html><head><meta charset="utf-8"><title>${esc(base)}</title><style>body{font:12px/1.4 sans-serif;margin:16px;color:#111}h1{font-size:16px;margin:0 0 10px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:4px 6px;text-align:left;vertical-align:top}th{background:#eee}</style></head><body><h1>${esc(title||'INCIheinz')} · ${dde(today())}</h1><table><tr>${head.map(x=>`<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(v=>`<td>${esc(String(csvNum(v==null?'':v)))}</td>`).join('')}</tr>`).join('')}</table></bo`+`dy></ht`+`ml>`;
Z.closeSheet();const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Drucken nicht möglich')}setTimeout(()=>f.remove(),120000)};f.srcdoc=h}
export function sheetBackup_L3(){const bk=Z.S.lastBackup?'Letzte Sicherung: '+dde(Z.S.lastBackup):'Noch keine Sicherung erstellt.';
openSheet(`<h2>Sicherung</h2><div class="s" style="margin-bottom:6px">Deine Daten liegen nur auf diesem Gerät, es gibt keine Cloud. Ein Backup ist eine einzige Datei mit allem, auch den Fotos. Du brauchst sie für ein neues Handy oder nach dem Löschen der App-Daten.</div><div class="s" style="font-weight:600">${bk}</div>
<div style="margin-top:6px">${rowH(['shield','Backup speichern','Datei im Ordner „Downloads“, danach an einen sicheren Ort kopieren',"doBackup"])}${rowH(['import','Backup laden','Stellt den Stand einer Sicherungsdatei wieder her (.json)',"__impb_click"])}${Z.UNDO?rowH(['refresh','Letzte Änderung rückgängig',esc(Z.UNDO.label),"closeSheet_doUndo_2"]):''}</div>
<input type="file" id="impb" accept=".json,application/json" style="display:none" data-change="doImport">
<div style="height:26px"></div><div class="cap" style="margin:0 0 2px;color:var(--err)">Gefahrenbereich</div>${rowH(['trash','Alle Daten löschen','Speichere vorher ein Backup',"sheetClear",'var(--err)'])}`)}
export function back_L2(){hideUndo();return back_L1.apply(this,arguments)}
export function sheetNeu_L2(pre,ean,foto){sheetNeu_L1(pre,ean,foto);const s=shEl();if(!s)return;const p=[...s.querySelectorAll('button.pill')].find(b=>/Produktseite/.test(b.textContent));if(!p)return;
if(Z.NEU.foto){p.insertAdjacentHTML('beforebegin',`<img src="${Z.NEU.foto}" alt="" style="width:44px;height:44px;border-radius:10px;object-fit:cover;vertical-align:middle;margin:8px 8px 0 0">`);p.textContent='Foto ändern'}else p.textContent='Mit Foto anlegen';p.setAttribute('data-click','neuFoto')}
export function cropOk_L2(){if(Z.PH&&Z.PH.neu){const n=Z.PH.neu;const cv=document.createElement('canvas');cv.width=cv.height=480;cropDraw(cv);const d=cv.toDataURL('image/jpeg',.82);try{URL.revokeObjectURL(Z.PH.url)}catch(_){}Z.PH.img=null;Z.PH.neu=null;sheetNeu(n.pre,n.ean,d);return}return cropOk_L1()}
export const RZABL0=['Einwiegen & Erhitzen','Emulgieren','Abkühlen & sanft rühren','Wirkstoffe einrühren','Qualitätskontrolle'];
export const rzAbl=()=>Array.isArray(Z.S.rzAbl)&&Z.S.rzAbl.length?Z.S.rzAbl:RZABL0;
export function rzDirty(){return (Z.R.name==='reze'&&Z.RE&&Z.RE.dirty)||(Z.R.name==='misch'&&Z.RM&&Z.RM.touched)}
export function rzAsk(title,text,ok,fn){Z.RZ_CB=fn;openSheet(`<h2>${title}</h2><div style="font-size:.92rem">${text}</div><div class="btns"><button class="btn" data-click="f_RZ_CB_RZ_CB">${ok}</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function back_L3(){if(rzDirty()){rzAsk('Ungespeicherte Arbeit','Wenn du zurückgehst, gehen die Änderungen verloren.','Verwerfen',()=>{Z.RE=null;Z.RM=null;draftClear();back_L2()});return}
if(Z.R.name==='reze'||Z.R.name==='misch'){Z.RE=null;Z.RM=null}back_L2()}
export function restoreMerge_L3(){const d=Z.IMP&&Z.IMP.json;restoreMerge_L2.apply(this,arguments);try{if(d){rzAll();(d.rez||[]).forEach(r=>{if(!Z.S.rez.find(x=>x.id===r.id))Z.S.rez.push(r)});rzChgAll();(d.chg||[]).forEach(c=>{if(!Z.S.chg.find(x=>x.id===c.id))Z.S.chg.push(c)});save()}}catch(e){}}
Z.SHARE22=0;
export function dl22(name,blob){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
export function outFile_L3(){Z.SHARE22=1;try{return outFile_L2.apply(this,arguments)}finally{Z.SHARE22=0}}
export function ckAll(){const cat=Z.R.id;const terms=CK.q.trim().toLowerCase().split(/\s+/).filter(Boolean);let l=CAT.filter(c=>c.k===cat);if(terms.length)l=l.filter(c=>score({n:c.n,a:c.a,i:c.i,k:''},terms));
const add=l.filter(c=>!Z.S.items.some(i=>i.cid===c.id));if(!add.length){toast('Alles schon im Lager');return}window.__ckadd=add.map(c=>c.id);
openSheet(`<h2>${add.length} Rohstoffe übernehmen?</h2><div class="s">Sie kommen ins Lager, die Mengen bleiben offen. Du kannst sie danach einzeln wieder abwählen.</div><div class="btns"><button class="btn" data-click="ckAllDo">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function ckAllDo(){const ids=window.__ckadd||[];ids.forEach(id=>{if(!Z.S.items.some(i=>i.cid===id)&&CM[id])Z.S.items.push(Z.mk(CM[id],{unk:true}))});save();Z.closeSheet();ckList();toast(ids.length+' Rohstoffe übernommen')}
export function inciConfirm(id){const i=getI(id);openSheet(`<h2>INCI als geprüft bestätigen?</h2><div style="overflow-wrap:anywhere;margin:8px 0;padding:10px;border:1px solid var(--line);border-radius:12px">${esc(i.inci)}</div><div class="s">Vergleiche den Text mit Etikett oder Datenblatt. Eingefügter Text allein ist noch keine Prüfung.</div><div class="btns"><button class="btn" data-click="inciConfirmDo" data-click-a0="${id}">Stimmt, geprüft</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function inciConfirmDo(id){const i=getI(id);i.ist='geprüft';i.chg=today();save();Z.closeSheet();draw();toast('INCI als geprüft bestätigt')}
export function pickArtOrt(){pick('Lagerort',[['','– kein Lagerort –']].concat(Z.S.orte.map(o=>[o,o])),Z.ED.ort||'',v=>{Z.ED.ort=v;$('#pk_ort').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
export function back_L4(){if(guard22())return;return back_L3.apply(this,arguments)}
export function prodRead_L2(){const n=s=>String(s||'').toLowerCase().replace(/[^a-z0-9äöüß]/g,'');const t=n(val('pt'));const m=Object.keys(Z.S.lief).find(l=>n(l).length>2&&t.includes(n(l)));if(m)Z.BZPRE=m;try{return prodRead_L1.apply(this,arguments)}finally{Z.BZPRE=''}}
Object.assign(ACTIONS,{
  "ckAllDo":function(event,a){ckAllDo()},
  "inciConfirmDo":function(event,a){inciConfirmDo(a[0])},
  "document_getElementById_esv":function(event,a){document.getElementById('esv').click()}
});
export function pick_L2(){const r=pick_L1.apply(this,arguments);hSync();return r}
export function closePick_L2(){const r=closePick_L1.apply(this,arguments);hSync();return r}
export const DR_KEY='inciheinz-draft';
export function draftClear(){Z.DR_LAST='';Z.DR_PEND=null;try{localStorage.removeItem(DR_KEY)}catch(_){}}
export const scap=t=>`<div class="cap" style="font-size:1rem;font-weight:700;color:var(--pri);letter-spacing:0;text-transform:none;border-bottom:2px solid var(--muted);padding-bottom:6px;margin:0 0 8px">${t}</div>`;
export function sheetAppSet(){return sheetAppSet_L3.apply(this,arguments)}
export function sheetLagerSet(){Z.SETCTX='lager';openSheet(`<h2>Lager-Einstellungen</h2>${scap('Lagerorte')}<div class="s" style="margin-bottom:6px">Diese Orte kannst du bei Artikeln und Gefäßen auswählen.</div>${Z.S.orte.map((o,n)=>`<div class="row" style="padding:0 2px;cursor:default"><div class="t"><b>${esc(o)}</b></div><button class="ib" style="color:var(--sub)" data-click="delOrt" data-click-a0="${n}" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`).join('')||'<div class="s">Noch keine Orte.</div>'}
<div style="display:flex;gap:8px;margin-top:12px"><input id="no" placeholder="Neuer Lagerort, z. B. Schuhkarton" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="addOrt">Hinzufügen</button></div>
<div style="height:30px"></div>${scap('Lieferanten')}<div class="s" style="margin-bottom:6px">Versandkosten und Webseite je Lieferant. Neue legst du auch direkt bei der Bezugsquelle an.</div>${liefsHtml()}<button class="pill" style="margin-top:10px" data-click="LIEFCB_sheetLiefEdit">+ Lieferant hinzufügen</button><div style="height:14px"></div>`)}
export function sheetRzSet(){Z.SETCTX='rez';const off=Z.S.rzModOff||[];
openSheet(`<h2>Module &amp; Ablauf</h2>${scap('Module')}<div class="s" style="margin-bottom:6px">Diese Bausteine bietest du beim Schreiben eines Rezepts an. Sie sind fest vorgegeben, weil die Dokumente zum Drucken sie verwenden. Bereits angelegte Module bleiben erhalten.</div>
${Object.keys(RZMT).map(k=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0;align-items:center"><input type="checkbox" ${off.includes(k)?'':'checked'} data-change="rzModTog_checked" data-change-a0="${k}"> <span style="display:inline-flex;width:28px;justify-content:center">${ic(RZMT[k][1],'var(--pri)',20)}</span> ${RZMT[k][0]}</label>`).join('')}
<div style="height:26px"></div>${scap('Standard-Ablauf')}<div class="s" style="margin-bottom:6px">Diese Titel setzt „Standard-Ablauf einfügen“ als leere Arbeitsschritte in ein Rezept ein. Zum Umsortieren ziehst du am Griff.</div>
<div id="rzablc">${rzAbl().map((x,n)=>`<div class="rz-aw" data-id="${n}" style="display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--line);background:var(--bg)"><span class="rz-grip" data-pointerdown="rzDrag_rz_aw">${rzGrip}</span><b class="nm" style="flex:1;padding:12px 2px">${esc(x)}</b><button class="ib" style="color:var(--sub)" data-click="rzAblDel" data-click-a0="${n}" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`).join('')}</div>
<div style="display:flex;gap:8px;margin-top:10px"><input id="rzab" placeholder="Neuer Schritt, z. B. Abfüllen" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="rzAblAdd">Hinzufügen</button></div>
${Z.S.rzAbl?`<button class="lnk" style="margin-top:8px" data-click="S_rzAbl_save">Auf Standard zurücksetzen</button>`:''}<div style="height:14px"></div>`)}
export function sheetProduct_L3(){Z.OCRCB=null;return sheetProduct_L2.apply(this,arguments)}
export function sheetSettings_L5(){return Z.SETCTX==='lager'?sheetLagerSet():Z.SETCTX==='rez'?sheetRzSet():sheetAppSet()}
export const LBSZ={S:'Klein 38×21',M:'Mittel 48×25',L:'Groß 63×38'};
export const lbSel=()=>Object.keys(LBSZ).filter(k=>LB.sizes[k]);
export function sheetLabels_L2(){if(!Z.S.items.length){sheetMsg('Keine Rohstoffe','Lege zuerst Rohstoffe an, dann kannst du Etiketten drucken.');return}
openSheet(`<h2>Etiketten</h2><div class="cap" style="margin:6px 0">Größen</div><div class="s" style="margin-bottom:6px">Du kannst mehrere wählen, zum Beispiel klein für die Flasche und groß für den Karton.</div><div id="lbs"></div>
<div id="lbp" style="margin:12px 0 4px;overflow:hidden"></div>
<div class="cap" style="margin:12px 0 4px">Rohstoffe wählen</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="pill" data-click="lbAll">Alle</button><button class="pill" data-click="lbAll_2">Keine</button><button class="pill" data-click="lbNew">Noch nicht gedruckt</button></div>
<div id="lbl" style="max-height:34vh;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px"></div>
<label class="chk"><input type="checkbox" ${LB.mark?'checked':''} data-change="LB_mark_checked"> Danach als gedruckt markieren</label>
<label class="chk"><input type="checkbox" ${LB.mix?'checked':''} data-change="LB_mix_checked"> Alle Größen platzsparend auf einem Bogen (zum Ausschneiden)</label>
<div class="btns"><button class="btn" id="lbgo" data-click="lbPrint">Drucken</button></div>
<div class="hint">Der Druckdialog deines Geräts öffnet sich. Wähle dort „Tatsächliche Größe“ bzw. 100 %, damit die Etiketten maßgetreu bleiben. Ohne Haken beginnt jede Größe auf einem neuen Bogen, damit du das passende Etikettenpapier einlegen kannst.</div>`);lbRender()}
export function lbRender_L2(){
$('#lbs').innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap">${Object.keys(LBSZ).map(k=>`<button class="pill" style="${LB.sizes[k]?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" aria-pressed="${!!LB.sizes[k]}" data-click="lbSizeTog" data-click-a0="${k}">${LB.sizes[k]?'✓ ':''}${LBSZ[k]} mm</button>`).join('')}</div>
${lbSel().length>1||LB.cnt[lbSel()[0]]>1||1?lbSel().map(k=>`<div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span style="flex:1;font-size:.9rem">${LBSZ[k]} mm · Stück je Rohstoff</span><button class="pill" style="width:40px;height:40px" data-click="lbCnt" data-click-a0="${k}" aria-label="weniger">−</button><b id="lbc_${k}" style="min-width:22px;text-align:center">${LB.cnt[k]}</b><button class="pill" style="width:40px;height:40px" data-click="lbCnt_2" data-click-a0="${k}" aria-label="mehr">+</button></div>`).join(''):''}`;
const l=Z.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name));
$('#lbl').innerHTML=l.map(i=>`<label class="chk" style="margin:0;padding:8px 0;align-items:center"><input type="checkbox" ${LB.sel[i.id]?'checked':''} data-change="LB_sel_checked" data-change-a0="${i.id}"> <span style="min-width:0;overflow-wrap:anywhere">${esc(i.name)}${i.gedr?` <span class="s">· gedruckt ${dde(i.gedr)}</span>`:''}</span></label>`).join('');lbRender2()}
export function lbRender2_L2(){const l=Z.S.items.filter(i=>LB.sel[i.id]);const first=l[0]||Z.S.items[0];
$('#lbp').innerHTML=first?`<div class="s" style="margin-bottom:4px">Vorschau</div>${lbSel().map(k=>`<div style="margin-bottom:8px"><div class="s" style="font-size:.78rem">${LBSZ[k]} mm</div>${labelHtml(first,k)}</div>`).join('')}`:'';
const n=l.length*lbSel().reduce((a,k)=>a+(LB.cnt[k]||1),0);$('#lbgo').textContent=n?`${n} ${n===1?'Etikett':'Etiketten'} drucken`:'Drucken'}
export function lbPrint_L2(){const l=Z.S.items.filter(i=>LB.sel[i.id]);if(!l.length){toast('Bitte Rohstoffe auswählen');return}
const ks=lbSel();let p=document.getElementById('prt');if(p)p.remove();p=document.createElement('div');p.id='prt';
if(LB.mix&&ks.length>1){const o=['L','M','S'].filter(k=>LB.sizes[k]);p.innerHTML=`<div class="lsheet">${o.map(k=>l.map(i=>Array(LB.cnt[k]||1).fill(labelHtml(i,k)).join('')).join('')).join('')}</div>`}else p.innerHTML=ks.map((k,n)=>`<div class="lsheet" style="${n<ks.length-1?'break-after:page;page-break-after:always':''}">${l.map(i=>Array(LB.cnt[k]||1).fill(labelHtml(i,k)).join('')).join('')}</div>`).join('');document.body.appendChild(p);
const done=()=>{window.removeEventListener('afterprint',done);const e=document.getElementById('prt');if(e)e.remove();if(LB.mark){l.forEach(i=>i.gedr=today());save();if(document.getElementById('lbl'))lbRender()}};
window.addEventListener('afterprint',done);setTimeout(()=>window.print(),80)}
export const setMain=function(){const L={de:'Deutsch',en:'English',es:'Español'}[Z.LANG]||'Deutsch';
return (`<h2>Einstellungen</h2><div class="s" style="margin-bottom:8px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>`
+rowH(['waves','Sprache',L,"pickLang"])
+rowH(['waves','Meine Sprache (Zielsprache)',{de:'Deutsch',en:'English',es:'Español'}[mutL()]||'Deutsch',"sheetMutLang"])
+rowH(['shield','Sichern und zurücknehmen','Sicherung der ganzen App, letzte Änderung rückgängig',"sheetSetSich"])
+rowH(['refresh','Katalog',(Z.S.catmeta&&Z.S.catmeta.version?'Katalog '+esc(Z.S.catmeta.version):'Grundkatalog der App')+' · '+CAT.length+' Einträge',"sheetCatUpd"])
+rowH(['cube','Mengeneinstellungen','Genauigkeit der Mengen',"sheetSetMengen"])
+rowH(['book','Hilfe','Anleitung und Info',"sheetSetHilfe"])+kiRow()
+rowH(['gear','Expertenmodus',Z.S.expert?'An':'Aus',"sheetSetExp"])
+(Z.S.expert?rowH(['flask','Testbetrieb','Testdaten laden und entfernen',"sheetSetTest"]):''))};
export function sheetAppSet_L3(){Z.SETCTX='app';openSheet(setMain())}
export function lbHead(){const n=Z.S.items.filter(i=>LB.sel[i.id]).length;const h=document.getElementById('lbhead');if(h)h.textContent=n?`Druckliste · ${n} ${n===1?'Rohstoff':'Rohstoffe'}`:'Druckliste'}
export function lbList(){const l=Z.S.items.filter(i=>LB.sel[i.id]).sort((a,b)=>a.name.localeCompare(b.name,'de'));const e=document.getElementById('lbl');if(!e)return;
e.innerHTML=l.length?l.map(i=>`<div class="row" style="padding:4px 0;cursor:default;align-items:center"><div class="t" style="min-width:0"><span style="overflow-wrap:anywhere">${esc(i.name)}</span>${i.gedr?` <span class="s">· gedruckt ${dde(i.gedr)}</span>`:''}</div><button class="ib" style="color:var(--sub)" data-click="LB_sel_lbList" data-click-a0="${i.id}" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`).join(''):'<div class="s" style="padding:8px 0">Noch nichts gewählt. Suche oben nach einem Rohstoff und tippe ihn an.</div>';lbHead()}
export function sheetLabels_L3(){sheetLabels_L2.apply(this,arguments);const l=document.getElementById('lbl');if(!l)return;
l.insertAdjacentHTML('beforebegin',`<div class="search" style="margin:4px 0 8px"><span style="padding:0 6px 0 12px;display:flex">${ic('search','var(--sub)',18)}</span><input id="lbq" placeholder="Rohstoff suchen" data-input="lbSearch_value"></div><div id="lbres"></div><div class="cap" id="lbhead" style="margin:10px 0 4px">Druckliste</div>`);
l.style.maxHeight='32vh';lbList();try{if(Z.LANG!=='de')trWalk(document.getElementById('sheet'))}catch(x){}}
export function lbRender_L3(){const l=document.getElementById('lbl');const keep=l?l.innerHTML:'';lbRender_L2.apply(this,arguments);lbList()}
export function densOf(i){if(i&&i.dens>0)return i.dens;const c=i&&i.cid&&CM[i.cid];return c&&c.d>0?c.d:0}
export const KI_MODEL='gemini-3.8-flash';
export const kiModel=()=>(kiCfg().model||KI_MODEL);
export function rowKI(){return rowH(['flask','KI-Funktionen',kiOn()?'An · '+esc(kiModel()):'Aus',"sheetKI"])}
export function kiRow(){return rowKI()}
export function eanOk(s){s=String(s||'');if(!/^\d+$/.test(s)||![8,12,13].includes(s.length))return false;const d=s.split('').map(Number),c=d.pop();let sum=0;d.reverse().forEach((x,i)=>{sum+=x*(i%2===0?3:1)});return (10-sum%10)%10===c}
export function eanFind(text){const out=[];(String(text||'').match(/(?<![\d])\d{8}(?:\d{4,5})?(?![\d])/g)||[]).forEach(x=>{if(eanOk(x)&&!out.includes(x))out.push(x)});return out}
export function parseProduct_L2(text){const r=parseProduct_L1.apply(this,arguments);if(!r.ean){const e=eanFind(text).filter(x=>x.length===13);if(e.length===1)r.ean=e[0]}return r}
export function sheetProduct_L4(){sheetProduct_L3.apply(this,arguments);if(!kiOn())return;const s=shEl();if(!s)return;s.insertAdjacentHTML('beforeend',`<div class="btns" style="margin-top:8px"><button class="btn sec" data-click="prodKiStep">Mit KI genauer lesen</button></div>`)}
export function sheetProduct_L5(){sheetProduct_L4.apply(this,arguments);if(!kiOn())return;const s=shEl();if(!s)return;const bt=s.querySelector('.btns');
const h=`<div class="two" style="margin:10px 0 0"><button class="btn sec kipb" data-click="prodKiFoto_cam">Foto mit KI lesen</button><button class="btn sec kipb" data-click="prodKiFoto_gal">Screenshots mit KI (bis 5)</button></div><div class="s" style="margin:4px 0 8px">Die Bilder werden verkleinert an den KI-Anbieter gesendet und nicht gespeichert. Du siehst vorher eine Vorschau.</div>`;
if(bt)bt.insertAdjacentHTML('beforebegin',h);else s.insertAdjacentHTML('beforeend',h)}
export const PX=[['dens','Dichte (g/ml)',i=>densOf(i)>0?nf(densOf(i),3):'',v=>nf(v,3)],['sapk','Verseifungszahl (mg KOH/g)',i=>fettOf(i).sapk.v,v=>v],['sapn','NaOH-Bedarf (g je g Fett)',i=>fettOf(i).sapn.v,v=>v],['iod','Jodzahl',i=>fettOf(i).iod.v,v=>v],['smp','Schmelzpunkt',i=>fettOf(i).smp.v,v=>v]];
export const pxLine=r=>(r.ext&&r.ext.sonst||[]).map(p=>p.name+': '+p.wert).join('; ');
export function prodPrev_L2(){prodPrev_L1.apply(this,arguments);const r=Z.PP.r,x=r&&r.ext;if(!x||!x.n)return;const i=Z.PP.id?getI(Z.PP.id):null;const er=document.getElementById('er');if(!er)return;
const ck=(id,l,v,old)=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="checkbox" id="px_${id}" checked> <span><b style="font-weight:600">${l}</b><br><span style="overflow-wrap:anywhere">${esc(v)}</span>${old&&old!==v?`<br><span class="s">bisher: ${esc(old)}</span>`:''}</span></label>`;
let h='<div class="cap" style="margin:16px 0 0">Technische Werte aus dem Datenblatt</div><div class="s">Bitte mit dem Original vergleichen. Abgewählte Werte werden nicht übernommen.</div>';
PX.forEach(([k,l,old,fm])=>{if(x[k]!=null&&x[k]!=='')h+=ck(k,l,fm(x[k]),i?old(i):'')});const sl=pxLine(r);if(sl)h+=ck('sonst','Weitere Angaben (kommen in die Notiz)',sl,'');
er.insertAdjacentHTML('beforebegin',h)}
export function prodApply_L5(){const r=Z.PP.r,x=r&&r.ext;const on=k=>{const e=document.getElementById('px_'+k);return !!(e&&e.checked)};const pick={};let sl='';
if(x&&x.n){PX.forEach(([k])=>{if(x[k]!=null&&x[k]!==''&&on(k))pick[k]=x[k]});if(on('sonst'))sl=pxLine(r)}
let closed=false;const cs=Z.closeSheet;Z.closeSheet=function(){closed=true;return cs.apply(this,arguments)};try{prodApply_L4.apply(this,arguments)}finally{Z.closeSheet=cs}
const og=r&&r.orig&&r.name&&r.orig!==r.name;if(!closed||(!Object.keys(pick).length&&!sl&&!og))return;const it=Z.R&&Z.R.name==='artikel'?getI(Z.R.id):null;if(!it)return;
if(og&&it.name===r.name&&!(it.notiz||'').includes(r.orig))it.notiz=(it.notiz?it.notiz+'\n\n':'')+'Originalname: '+r.orig;
if(pick.dens)it.dens=pick.dens;['sapk','sapn','iod','smp'].forEach(k=>{if(pick[k])it[k]=String(pick[k])});
if(sl)it.notiz=(it.notiz?it.notiz+'\n\n':'')+'Aus Datenblatt ('+dde(today())+'): '+sl;save();draw()}
export function sheetProduct_L6(){sheetProduct_L5.apply(this,arguments);if(!kiOn())return;const s=shEl();const b=s&&s.querySelector('.kipb');if(b&&b.parentElement)b.parentElement.insertAdjacentHTML('beforebegin','<div class="s" style="margin-top:10px">Auch Datenblätter und Sicherheitsdatenblätter gehen. Gelesen werden dann zusätzlich Dichte, Verseifungszahl, Jodzahl, Schmelzpunkt und weitere technische Angaben.</div>')}
export function draftsClear(){DR_IDS.forEach(id=>{try{localStorage.removeItem('inciheinz-draft-'+id)}catch(_){}})}
export function prodApply_L6(){const r=prodApply_L5.apply(this,arguments);if(!document.getElementById('sheet'))draftsClear();return r}
export function sheetNeu_L3(pre,ean,foto){sheetNeu_L2.apply(this,arguments);if(!kiOn()||pre||ean||foto)return;const s=shEl();if(!s||s.querySelector('#artki'))return;const h=s.querySelector('h2');if(!h)return;h.insertAdjacentHTML('afterend',`<div class="card" id="artki" style="overflow:hidden;margin:6px 0 10px"><div class="row" data-click="closeSheet_sheetProduct"><div class="chip">${ic('anleitung','var(--pri)',22)}</div><div class="t"><b>Artikel mit KI erfassen</b><div class="s">Aus Produktseite, Datenblatt, Screenshot oder Foto</div></div>${ic('chev','var(--sub)',18)}</div></div>`)}
export function rzAltTxt(i){const l=[];rzAltEntries(i.name).forEach(e=>(e.zu||[]).forEach(n=>{const t=String(n).split('|')[0];if(!l.includes(t))l.push(t)}));return l.join('; ')}
export function restoreMerge_L4(){const d=Z.IMP&&Z.IMP.json;restoreMerge_L3.apply(this,arguments);try{if(d&&d.alts){const db=rzAltDB();Object.keys(d.alts).forEach(k=>{if(!db[k])db[k]=d.alts[k]});save()}}catch(e){}}
