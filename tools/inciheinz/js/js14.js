import {NS} from './ns.js';
NS.fmtImp=fmtImp;NS.impU=impU;NS.densC=densC;NS.densB=densB;NS.unitSelD=unitSelD;NS.expertCard=expertCard;NS.colsAll=colsAll;NS.sheetColsX=sheetColsX;NS.colMv=colMv;NS.saveColsX=saveColsX;NS.sheetCols_L2=sheetCols_L2;NS.showUpd=showUpd;NS.updApply=updApply;NS.chkUpd=chkUpd;
/* ---------- Expertenmodus: Einheiten, Dichte, Menüleiste ---------- */
const EXPU={oz:1,lb:1,'fl oz':1,in:1,ft:1};
NS.EXPU=EXPU;const IMPK={w:1,v:1,l:1};
NS.IMPK=IMPK;
Object.assign(NS.U,{oz:{k:'w',f:28.349523125},lb:{k:'w',f:453.59237},'fl oz':{k:'v',f:29.5735295625},in:{k:'l',f:25.4},ft:{k:'l',f:304.8}});
NS.GROUPS[0][1].push('oz','lb');NS.GROUPS[1][1].push('fl oz');NS.GROUPS[2][1].push('in','ft');
function fmtImp(b,k){if(k==='w')return b>=453.59237?NS.nf(b/453.59237)+' lb':NS.nf(b/28.349523125)+' oz';if(k==='v')return NS.nf(b/29.5735295625)+' fl oz';if(k==='l')return b>=304.8?NS.nf(b/304.8)+' ft':NS.nf(b/25.4)+' in';return ''}
function impU(b,k){return k==='w'?(b>=453.59237?'lb':'oz'):k==='v'?'fl oz':(b>=304.8?'ft':'in')}
function densC(i,n,u){if(!i||!(i.dens>0)||n==null||!NS.U[u])return null;const k=NS.U[u].k;if(k===i.kind||!'wv'.includes(k)||!'wv'.includes(i.kind))return null;const b=n*NS.U[u].f;return {n:k==='w'?b/i.dens:b*i.dens,u:NS.BASE[i.kind]}}
function densB(i,n,u){const c=densC(i,n,u);return c?c.n*NS.U[c.u].f:NS.toB(n,u)}
const bzM=(i,m,u)=>densB(i,m,u);
NS.bzM=bzM;const bzK=(i,u)=>densC(i,1,u)?i.kind:NS.U[u].k;
NS.bzK=bzK;
function unitSelD(i,sel){let l=NS.unitsOf(i.kind);if(i.dens>0&&'wv'.includes(i.kind))l=l.concat(NS.unitsOf(i.kind==='w'?'v':'w'));return l.map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('')}
function expertCard(){return `<div class="card" style="padding:12px 14px;margin:8px 0 18px"><div class="cap" style="margin:0 0 2px">Einheitensystem</div>
<label class="chk" style="margin:6px 0"><input type="radio" name="us" ${!NS.S.imp?'checked':''} data-change="setImp"> Metrisch (g, ml, cm)</label>
<label class="chk" style="margin:6px 0"><input type="radio" name="us" ${NS.S.imp?'checked':''} data-change="setImp_2"> Imperial (oz, lb, fl oz, in, ft)</label>
<div class="s">Die Einheiten oz, lb, fl oz, in und ft stehen im Expertenmodus bei jeder Eingabe zur Verfügung. Preise je 100 g/ml bleiben metrisch.</div>
<div class="cap" style="margin:16px 0 2px">Dichte</div><div class="s">Trage beim Bearbeiten eines Rohstoffs die Dichte in g/ml ein. Dann kannst du Mengen und Preise wahlweise in g oder ml angeben, die App rechnet um.</div>
<div class="cap" style="margin:16px 0 2px">Listenspalten</div><div class="s">In der Listenansicht wählst du über den Spalten-Knopf bis zu 8 Spalten, ordnest sie und blätterst seitlich. Zusätzlich gibt es Kategorie, Form, Lieferant, Mindestmenge, EAN und Dichte.</div></div>`}

/* Listenspalten (Expertenmodus) */
Object.assign(NS.COLS,{kat:['Kategorie',i=>NS.esc(i.kat||'–')],form:['Form',i=>NS.esc(i.form||'–')],lief:['Lieferant',i=>{const c=NS.cheapest(i);return c?NS.esc(c.x.lief):'–'}],min:['Mindest',i=>i.min>0?NS.fmt(i.min,i.kind):'–'],ean:['EAN',i=>NS.esc(i.ean||'–')],dens:['Dichte',i=>i.dens>0?NS.nf(i.dens,3)+' g/ml':'–']});
const COLX=['kat','form','lief','min','ean','dens'];
NS.COLX=COLX;const CWID={kat:104,form:84,lief:80,min:70,ean:112,dens:84,menge:60,preis:64,mhd:64,ordered:64,inci:84,verw:96};
NS.CWID=CWID;
const cw=k=>CWID[k]||62;
NS.cw=cw;
const cellSt=k=>`flex:0 0 ${cw(k)}px!important;width:${cw(k)}px;min-width:0;display:block!important;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap`;
NS.cellSt=cellSt;
const colW=cols=>cols.length>3?170+cols.reduce((a,k)=>a+cw(k)+8,0)+60:0;
NS.colW=colW;
NS.CCL=[];
function colsAll(){const ex=NS.S.cols||['menge'];const all=NS.COLORDER.concat(COLX);return ex.filter(k=>all.includes(k)).concat(all.filter(k=>!ex.includes(k)))}
function sheetColsX(){const ex=NS.S.cols||['menge'];if(!NS.CCL.length)NS.CCL=colsAll().map(k=>({k,on:ex.includes(k)}));
NS.openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:6px">Bis zu 8 Spalten neben dem Namen, in der Reihenfolge von oben nach unten. Mehr als drei Spalten blätterst du seitlich. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>${NS.CCL.map((c,n)=>`<div class="chk" style="padding:6px 0;border-bottom:1px solid var(--line);margin:0;display:flex;align-items:center;gap:8px"><input type="checkbox" ${c.on?'checked':''} data-change="CCL_on_checked" data-change-a0="${n}"><span style="flex:1">${NS.COLS[c.k][0]==='€/100'?'Preis je 100 g/ml':NS.COLS[c.k][0]}</span><button class="ib" aria-label="Nach oben" data-click="colMv" data-click-a0="${n}" style="width:36px;height:36px">↑</button><button class="ib" aria-label="Nach unten" data-click="colMv_2" data-click-a0="${n}" style="width:36px;height:36px">↓</button></div>`).join('')}<div class="btns"><button class="btn" data-click="saveColsX">Fertig</button></div>`)}
function colMv(n,d){const m=n+d;if(m<0||m>=NS.CCL.length)return;const t=NS.CCL[n];NS.CCL[n]=NS.CCL[m];NS.CCL[m]=t;sheetColsX()}
function saveColsX(){const v=NS.CCL.filter(c=>c.on).map(c=>c.k).slice(0,8);NS.S.cols=v.length?v:['menge'];NS.CCL=[];NS.save();NS.closeSheet();NS.lbody()}
function sheetCols_L2(){if(NS.S.expert){NS.CCL=[];sheetColsX()}else NS.sheetCols_L1()}

const SXP=['form','lief','min','ean','dens'];
NS.SXP=SXP;
Object.assign(NS.SORTS,{form:['Form',1],lief:['Lieferant',1],min:['Mindestmenge',-1],ean:['EAN',1],dens:['Dichte',-1]});
const SKEY={form:i=>(i.form||'').toLowerCase()||null,lief:i=>{const c=NS.cheapest(i);return c?String(c.x.lief).toLowerCase():null},min:i=>i.min>0?i.min:null,ean:i=>i.ean||null,dens:i=>i.dens>0?i.dens:null};
NS.SKEY=SKEY;

NS.P.cols='<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>';

/* ---------- Robustheit: dauerhafter Speicher, Update-Hinweis ---------- */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(_){}
function showUpd(res){if(document.getElementById('updb'))return;const d=document.createElement('div');d.id='updb';d.style.cssText='position:fixed;left:12px;right:12px;bottom:150px;z-index:120;background:#24332b;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;font-size:.9rem;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML='<span style="flex:1">Neue Version verfügbar.</span><button style="background:#fff;color:#24332b;border:0;border-radius:10px;padding:8px 14px;font:inherit;font-weight:600">Aktualisieren</button>';
d.querySelector('button').onclick=()=>updApply();document.body.appendChild(d)}
/* Neue Version einspielen: Der Service Worker (sw.js) holt alle Dateien der neuen Version in einen eigenen Cache und übernimmt dann; erst danach wird neu geladen. So entsteht nie ein Mischstand aus alten und neuen Dateien. */
async function updApply(){try{if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg){await reg.update();const w=reg.installing||reg.waiting;if(w&&w.state!=='activated')await new Promise(ok=>{const f=()=>{if(w.state==='activated'||w.state==='redundant'){w.removeEventListener('statechange',f);ok()}};w.addEventListener('statechange',f);setTimeout(ok,25000)})}}}catch(e){}location.reload()}
async function chkUpd(){try{if(!navigator.onLine||!location.protocol.startsWith('http'))return;const r=await fetch('index.html?u='+Date.now(),{cache:'no-store'});if(!r.ok)return;const t=await r.clone().text();const m=t.match(/name="inci-build" content="([^"]+)"/);const cur=document.querySelector('meta[name="inci-build"]');if(!m||!cur||m[1]===cur.content)return;showUpd(r)}catch(e){}}
setTimeout(chkUpd,3000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chkUpd()});
Object.assign(NS.ACTIONS,{
  "setImp":function(event,a){setImp(0)},
  "setImp_2":function(event,a){setImp(1)},
  "saveColsX":function(event,a){saveColsX()},
  "CCL_on_checked":function(event,a){NS.CCL[NS.V(a[0])].on=this.checked},
  "colMv":function(event,a){colMv(NS.V(a[0]),-1)},
  "colMv_2":function(event,a){colMv(NS.V(a[0]),1)}
});
