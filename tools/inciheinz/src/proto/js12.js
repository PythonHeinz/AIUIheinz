import {NS} from './ns.js';
NS.pDate2=pDate2;NS.csvPlan_L2=csvPlan_L2;NS.sheetImpPrev_L2=sheetImpPrev_L2;NS.impGo_L2=impGo_L2;NS.lagerCatHits=lagerCatHits;NS.catSrc=catSrc;
/* ---------- Import: Preise zu vorhandenen Rohstoffen + Datumsspalte ---------- */
NS.COLMAP.datum=['datum','preisdatum','stand','erfasstam','preisstand'];
const NK=s=>NS.FOLD(s).replace(/[^a-z0-9]/g,'');
NS.NK=NK;
function pDate2(v){if(typeof v==='number'||/^\d{5}(\.\d+)?$/.test(String(v).trim())){const n=Math.floor(parseFloat(v));if(n>30000&&n<80000){const d=new Date(Date.UTC(1899,11,30)+n*864e5);return d.toISOString().slice(0,10)}}return NS.pDate(v)}
function csvPlan_L2(rows){const p=NS.csvPlan_L1(rows);if(p.error)return p;
const head=rows[0].map(h=>NS.FOLD(h).replace(/[^a-z0-9]/g,''));const col={};Object.keys(NS.COLMAP).forEach(k=>{for(let i=0;i<head.length;i++)if(NS.COLMAP[k].includes(head[i])&&col[k]==null)col[k]=i});
const byN={},byE={};NS.S.items.forEach(i=>{byN[NK(i.name)]=i;if(i.ean)byE[i.ean]=i});
p.upd=[];p.dup=0;
for(let r=1;r<rows.length;r++){const row=rows[r];const g=k=>col[k]==null?'':String(row[col[k]]==null?'':row[col[k]]).trim();
const name=g('name');if(!name)continue;const ean=g('ean').replace(/\s+/g,'');const it=byN[NK(name)]||(ean&&byE[ean])||null;if(!it)continue;
const eh=g('einheit');const u=Object.keys(NS.U).find(x=>NS.FOLD(x)===NS.FOLD(eh));const mg=NS.pNum(g('menge'));const pr=NS.pNum(g('preis').replace(/[€\s]/g,''));if(!u||!(mg>0)||pr==null)continue;
const q=g('quelle');const lief=q&&!/^https?:/i.test(q)?q:'Import';const dt=pDate2(col.datum==null?'':row[col.datum])||NS.today();const kind=NS.U[u].k;
if(kind!==it.kind){p.dup++;continue}
const m=NS.toB(mg,u);const same=it.bezug.concat(p.upd.filter(x=>x.it===it).map(x=>x.b)).some(b=>b.lief===lief&&Math.round(b.menge*1000)===Math.round(m*1000)&&Math.abs(b.preis-pr)<0.005&&b.datum===dt);
if(same){p.dup++;continue}
p.upd.push({it,b:{id:NS.uid(),lief,nr:'',preis:pr,menge:m,kind,datum:dt}})}
return p}
function sheetImpPrev_L2(){const p=NS.IMP.plan;const n=p.neu.length,u=(p.upd||[]).length;if(!n&&!u){NS.sheetMsg('Nichts Neues','Alle '+p.schon+' Einträge sind schon im Lager.'+(p.dup?' Die Preise dazu sind ebenfalls schon vorhanden.':''));return}
const names=[...new Set((p.upd||[]).map(x=>x.it.name))];
NS.openSheet(`<h2>Tabelle einlesen</h2><div style="font-size:1rem;font-weight:600">${n} neu, ${p.schon} schon vorhanden${u?', '+u+' Preise zum Ergänzen':''}</div><div class="s" style="margin-top:4px">Schon vorhandene Rohstoffe werden nicht verändert. Nur neue Preise (mit Datum) kommen zu den Bezugsquellen dazu.</div>
${n?`<div class="card" style="margin-top:10px;padding:4px 14px">${p.neu.slice(0,6).map(i=>`<div class="kv"><span>${NS.esc(i.name)}</span><span class="s">${i.unk?'Menge offen':NS.fmt(i.total,i.kind)}</span></div>`).join('')}${n>6?`<div class="s" style="padding:8px 0">… und ${n-6} weitere</div>`:''}</div>`:''}
${u?`<div class="cap" style="margin:12px 0 2px">Neue Preise für</div><div class="card" style="padding:4px 14px">${names.slice(0,6).map(nm=>`<div class="kv"><span>${NS.esc(nm)}</span><span class="s">${p.upd.filter(x=>x.it.name===nm).length} Preise</span></div>`).join('')}${names.length>6?`<div class="s" style="padding:8px 0">… und ${names.length-6} weitere</div>`:''}</div>`:''}
<div class="btns"><button class="btn" data-click="impGo">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function impGo_L2(){const p=NS.IMP.plan;p.neu.forEach(i=>NS.S.items.push(i));(p.upd||[]).forEach(x=>{x.it.bezug.push(x.b)});NS.adoptLief();NS.save();NS.closeSheet();NS.tab('lager');NS.toast(p.neu.length+' neu, '+(p.upd||[]).length+' Preise ergänzt')}

function lagerCatHits(q){const terms=q.toLowerCase().split(/\s+/).filter(Boolean);const l=NS.CAT.map(c=>({c,s:NS.score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s&&!NS.S.items.some(i=>i.cid===x.c.id)).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).slice(0,4).map(x=>x.c);if(!l.length)return '';return `<div class="cap" style="margin:14px 0 4px;text-align:left">Vorschläge aus dem Katalog</div>`+l.map(c=>`<div class="hit" style="text-align:left" data-click="sheetNeu_pickHit" data-click-a0="${c.id}" data-click-a1="${c.id}"><b>${NS.esc(c.n)}</b><div class="s">${NS.esc(c.k)} · zum Lager hinzufügen</div></div>`).join('')}

function catSrc(i){const c=i.cid&&NS.CM[i.cid];if(!c||(!c.q&&!c.p))return '';if(i.inci&&c.i&&i.inci!==c.i)return `<div class="s" style="margin-top:6px">Eigene Änderung gegenüber dem Katalog.</div>`;return `<div class="s" style="margin-top:6px">${c.q?'Quelle: '+(/^https?:\/\//i.test(c.q)?`<a href="${NS.esc(c.q)}" target="_blank" rel="noopener">${NS.esc(c.q.replace(/^https?:\/\/(www\.)?/i,'').split('/')[0])}</a>`:NS.esc(c.q)):''}${c.q&&c.p?' · ':''}${c.p?'geprüft am '+NS.dde(c.p):''}</div>`}
Object.assign(NS.ACTIONS,{
  "impGo":function(event,a){NS.impGo()},
  "closeSheet":function(event,a){NS.closeSheet()},
  "sheetNeu_pickHit":function(event,a){NS.sheetNeu(a[0]);NS.pickHit(a[1])}
});
