/* fach: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 16 Dateien */
import {Z} from './zustand.js';
import {CAT} from './katalog.js';
import {$, ACTIONS, BASE, COLORDER, COLS, FOLD, FZK, FZKAT, GROUPS, P, RCHG, RCHT, RCX, SORTS, SWK, U, V, anaList, anaPage, ausData, ausSev, ausTol, catFill, catFillOne, cheapest, dosList, dosPage, draw, einsatzTxt, esc, eur, fettNum, fettOf, fmt, getI, hideUndo, hsh, ic, kiOn, lbody, nf, normI, num, openSheet, rchRes, rumList, rumPage, rumRes, rumTarget, rzAll, rzBau, rzCheck, rzCurV, rzGet, rzPoolFix, rzSum, save, seiCalc, seiF, seiFarbig, seiList, seiPage, seiRes, seiVals, toast, today, trWalk, uid, wasOf} from './basis.js';
export const unitsOf=k=>Object.keys(U).filter(u=>U[u].k===k&&(Z.S.expert||!EXPU[u]));
export function mk_L1(c,o){return normI(Object.assign({neu:today(),id:uid(),cid:c?c.id:null,name:c?c.n:'',inci:c?c.i:'',ist:c?c.s:'eigen',kat:c?c.k:'Eigene',hint:c?c.h:'',kind:c?(c.u==='ml'?'v':'w'):'w'},o))}
export const val=id=>document.getElementById(id).value;
export const toB=(n,u)=>n*U[u].f;
export function sheetCols_L1(){const ex=Z.S.cols||['menge'];openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:6px">Bis zu drei Spalten neben dem Namen. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>${COLORDER.map(k=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="cc" value="${k}" ${ex.includes(k)?'checked':''}><span>${COLS[k][0]==='€/100'?'Preis je 100 g/ml':COLS[k][0]}</span></label>`).join('')}<div class="btns"><button class="btn" data-click="saveCols">Fertig</button></div>`)}
export function saveArt_L1(id){const i=getI(id);const n=val('f_name').trim();if(!n){toast('Der Name darf nicht leer sein');return}
i.name=n;i.inci=val('f_inci').trim();i.ist=$('#f_ok').checked&&i.inci?'geprüft':i.inci?'ungeprüft':'eigen';i.kat=Z.ED.kat;i.form=Z.ED.form;i.beschr=val('f_beschr');i.verw=val('f_verw');i.notiz=val('f_notiz');i.mhd=val('f_mhd');i.quelle=val('f_quelle').trim();i.ean=val('f_ean').trim();i.min=num(val('f_min'))||0;i.ort=Z.ED.ort||'';if(document.getElementById('f_dens'))i.dens=num(val('f_dens'))||0;Z.R.edit=false;save();draw();toast('Gespeichert')}
export const VS={typ:'dose',ort:''};
export function pNum(s){s=String(s||'').replace(/[^\d,.\-]/g,'');if(!s)return null;if(s.includes(',')&&s.includes('.'))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(',','.');const n=parseFloat(s);return isNaN(n)?null:n}
export const EXPU={oz:1,lb:1,'fl oz':1,in:1,ft:1};
export const IMPK={w:1,v:1,l:1};
Object.assign(U,{oz:{k:'w',f:28.349523125},lb:{k:'w',f:453.59237},'fl oz':{k:'v',f:29.5735295625},in:{k:'l',f:25.4},ft:{k:'l',f:304.8}});
GROUPS[0][1].push('oz','lb');
GROUPS[1][1].push('fl oz');
GROUPS[2][1].push('in','ft');
export function impU(b,k){return k==='w'?(b>=453.59237?'lb':'oz'):k==='v'?'fl oz':(b>=304.8?'ft':'in')}
export function densC(i,n,u){if(!i||!(i.dens>0)||n==null||!U[u])return null;const k=U[u].k;if(k===i.kind||!'wv'.includes(k)||!'wv'.includes(i.kind))return null;const b=n*U[u].f;return {n:k==='w'?b/i.dens:b*i.dens,u:BASE[i.kind]}}
export function densB(i,n,u){const c=densC(i,n,u);return c?c.n*U[c.u].f:toB(n,u)}
export const bzM=(i,m,u)=>densB(i,m,u);
export const bzK=(i,u)=>densC(i,1,u)?i.kind:U[u].k;
export function unitSelD(i,sel){let l=unitsOf(i.kind);if(i.dens>0&&'wv'.includes(i.kind))l=l.concat(unitsOf(i.kind==='w'?'v':'w'));return l.map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('')}
export function expertCard(){return `<div class="card" style="padding:12px 14px;margin:8px 0 18px"><div class="cap" style="margin:0 0 2px">Einheitensystem</div>
<label class="chk" style="margin:6px 0"><input type="radio" name="us" ${!Z.S.imp?'checked':''} data-change="setImp"> Metrisch (g, ml, cm)</label>
<label class="chk" style="margin:6px 0"><input type="radio" name="us" ${Z.S.imp?'checked':''} data-change="setImp_2"> Imperial (oz, lb, fl oz, in, ft)</label>
<div class="s">Die Einheiten oz, lb, fl oz, in und ft stehen im Expertenmodus bei jeder Eingabe zur Verfügung. Preise je 100 g/ml bleiben metrisch.</div>
<div class="cap" style="margin:16px 0 2px">Dichte</div><div class="s">Trage beim Bearbeiten eines Rohstoffs die Dichte in g/ml ein. Dann kannst du Mengen und Preise wahlweise in g oder ml angeben, die App rechnet um.</div>
<div class="cap" style="margin:16px 0 2px">Listenspalten</div><div class="s">In der Listenansicht wählst du über den Spalten-Knopf bis zu 8 Spalten, ordnest sie und blätterst seitlich. Zusätzlich gibt es Kategorie, Form, Lieferant, Mindestmenge, EAN und Dichte.</div></div>`}
Object.assign(COLS,{kat:['Kategorie',i=>esc(i.kat||'–')],form:['Form',i=>esc(i.form||'–')],lief:['Lieferant',i=>{const c=cheapest(i);return c?esc(c.x.lief):'–'}],min:['Mindest',i=>i.min>0?fmt(i.min,i.kind):'–'],ean:['EAN',i=>esc(i.ean||'–')],dens:['Dichte',i=>i.dens>0?nf(i.dens,3)+' g/ml':'–']});
export const COLX=['kat','form','lief','min','ean','dens'];
Z.CCL=[];
export function colsAll(){const ex=Z.S.cols||['menge'];const all=COLORDER.concat(COLX);return ex.filter(k=>all.includes(k)).concat(all.filter(k=>!ex.includes(k)))}
export function sheetColsX(){const ex=Z.S.cols||['menge'];if(!Z.CCL.length)Z.CCL=colsAll().map(k=>({k,on:ex.includes(k)}));
openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:6px">Bis zu 8 Spalten neben dem Namen, in der Reihenfolge von oben nach unten. Mehr als drei Spalten blätterst du seitlich. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>${Z.CCL.map((c,n)=>`<div class="chk" style="padding:6px 0;border-bottom:1px solid var(--line);margin:0;display:flex;align-items:center;gap:8px"><input type="checkbox" ${c.on?'checked':''} data-change="CCL_on_checked" data-change-a0="${n}"><span style="flex:1">${COLS[c.k][0]==='€/100'?'Preis je 100 g/ml':COLS[c.k][0]}</span><button class="ib" aria-label="Nach oben" data-click="colMv" data-click-a0="${n}" style="width:36px;height:36px">↑</button><button class="ib" aria-label="Nach unten" data-click="colMv_2" data-click-a0="${n}" style="width:36px;height:36px">↓</button></div>`).join('')}<div class="btns"><button class="btn" data-click="saveColsX">Fertig</button></div>`)}
export function colMv(n,d){const m=n+d;if(m<0||m>=Z.CCL.length)return;const t=Z.CCL[n];Z.CCL[n]=Z.CCL[m];Z.CCL[m]=t;sheetColsX()}
export function saveColsX(){const v=Z.CCL.filter(c=>c.on).map(c=>c.k).slice(0,8);Z.S.cols=v.length?v:['menge'];Z.CCL=[];save();Z.closeSheet();lbody()}
export function sheetCols_L2(){if(Z.S.expert){Z.CCL=[];sheetColsX()}else sheetCols_L1()}
Object.assign(SORTS,{form:['Form',1],lief:['Lieferant',1],min:['Mindestmenge',-1],ean:['EAN',1],dens:['Dichte',-1]});
P.cols='<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>';
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(_){};
export function showUpd(res){if(document.getElementById('updb'))return;const d=document.createElement('div');d.id='updb';d.style.cssText='position:fixed;left:12px;right:12px;bottom:150px;z-index:120;background:#24332b;color:#fff;border-radius:14px;padding:12px 14px;display:flex;gap:10px;align-items:center;font-size:.9rem;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML='<span style="flex:1">Neue Version verfügbar.</span><button style="background:#fff;color:#24332b;border:0;border-radius:10px;padding:8px 14px;font:inherit;font-weight:600">Aktualisieren</button>';
d.querySelector('button').onclick=()=>updApply();document.body.appendChild(d)}
export async function updApply(){try{if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();if(reg){await reg.update();const w=reg.installing||reg.waiting;if(w&&w.state!=='activated')await new Promise(ok=>{const f=()=>{if(w.state==='activated'||w.state==='redundant'){w.removeEventListener('statechange',f);ok()}};w.addEventListener('statechange',f);setTimeout(ok,25000)})}}}catch(e){}location.reload()}
export async function chkUpd(){try{if(!navigator.onLine||!location.protocol.startsWith('http'))return;const r=await fetch('index.html?u='+Date.now(),{cache:'no-store'});if(!r.ok)return;const t=await r.clone().text();const m=t.match(/name="inci-build" content="([^"]+)"/);const cur=document.querySelector('meta[name="inci-build"]');if(!m||!cur||m[1]===cur.content)return;showUpd(r)}catch(e){}}
setTimeout(chkUpd,3000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chkUpd()});
Object.assign(ACTIONS,{
  "setImp":function(event,a){setImp(0)},
  "setImp_2":function(event,a){setImp(1)},
  "saveColsX":function(event,a){saveColsX()},
  "CCL_on_checked":function(event,a){Z.CCL[V(a[0])].on=this.checked},
  "colMv":function(event,a){colMv(V(a[0]),-1)},
  "colMv_2":function(event,a){colMv(V(a[0]),1)}
});
export function undoWrap(f,n,label){return function(){const a0=arguments[0];const it=typeof a0==='string'&&getI?getI(a0):null;const lb=it&&it.name?'„'+it.name+'“: '+label:label;const snap=JSON.stringify(Z.S);Z.TOASTED=0;const r=f.apply(this,arguments);const fin=()=>{const now=JSON.stringify(Z.S);if(now!==snap){undoOffer(lb,snap,now,UNDO_BAR.has(n));if(!UNDO_BAR.has(n)&&!Z.TOASTED)toast('✓ '+lb)}};if(r&&typeof r.then==='function')r.then(fin);else fin();return r}}
export function undoOffer(label,snap,now,bar){hideUndo();Z.UNDO={label,snap,post:hsh(now)};if(bar)showUndo()}
export function showUndo(){hideUndo();const d=document.createElement('div');d.id='undob';d.style.cssText='position:fixed;left:12px;right:12px;bottom:88px;z-index:130;background:#24332b;color:#fff;border-radius:12px;padding:8px 6px 8px 14px;display:flex;gap:6px;align-items:center;font-size:.88rem;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML=`<span style="flex:1;overflow-wrap:anywhere">${esc(Z.UNDO.label)}</span><button style="background:transparent;color:#bfe3cf;border:1px solid #5f7a6b;border-radius:10px;padding:7px 12px;font:inherit;font-weight:600">Rückgängig</button><button aria-label="Schließen" style="background:transparent;border:0;color:#fff;padding:6px 10px;font-size:1.1rem">✕</button>`;
const b=d.querySelectorAll('button');b[0].onclick=()=>{hideUndo();doUndo(true)};b[1].onclick=hideUndo;document.body.appendChild(d);clearTimeout(showUndo.t);showUndo.t=setTimeout(hideUndo,6000)}
export function doUndo(ask){if(!Z.UNDO)return;if(ask&&hsh(JSON.stringify(Z.S))!==Z.UNDO.post){openSheet(`<h2>Rückgängig machen?</h2><div style="font-size:.92rem">Seit „${esc(Z.UNDO.label)}“ wurde noch etwas geändert. Wenn du zurückgehst, gehen diese späteren Änderungen auch verloren.</div><div class="btns"><button class="btn" data-click="closeSheet_doUndo">Trotzdem zurückgehen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);return}
const u=Z.UNDO;Z.UNDO=null;hideUndo();Z.S=JSON.parse(u.snap);save();Z.closeSheet();Z.stack=[];draw();toast(u.label+': rückgängig gemacht')}
export const saveArt_L2=undoWrap(saveArt_L1,'saveArt','Rohstoff bearbeitet');
export const shEl=()=>document.getElementById('sheet');
export const UNDO_BAR=new Set(['doDel','delVessel','impGo','restoreAll','restoreMerge','prodApply','delFoto','delLief','delShop']);
export const rzClone=o=>JSON.parse(JSON.stringify(o));
export const rzEmpty=()=>({name:'',zweck:'',ph:'',ergibt:'',zeit:'',grad:'',phasen:[{id:uid(),typ:'',name:'Zutaten',pool:true,z:[]}],mod:[]});
export function rzCost(rows){let c=0,n=0;rows.forEach(x=>{const i=x.item;if(!i){if(x.z.cid)n++;return}const ch=cheapest(i);if(!ch){n++;return}let pg=ch.p/100;
if(i.kind==='v'){if(i.dens>0)pg=pg/i.dens;else{n++;return}}else if(i.kind!=='w'){n++;return}c+=pg*x.need});return {c,n}}
export function rzOpen(id,ver){Z.stack.push(Z.R);Z.R={name:'rezv',id,ver:ver||0,edit:false};Z.RC={id:null,ver:0,total:0,anchor:null};draw()}
export function rzMischStart(id,vn){Z.stack.push(Z.R);Z.R={name:'misch',id,ver:vn};Z.RM=null;draw()}
export function saveVessEdit(id,vid){const i=getI(id);const v=i.vessels.find(x=>x.id===vid);const c=num(val('vc'));if(!(c>0)){$('#er').textContent='Bitte den Nenninhalt eingeben.';return}
v.cap=toB(c,val('vu'));v.ort=VS.ort;save();draw();toast('Gefäß geändert')}
export function rziMatch(n){const f=FOLD(n);if(!f)return {k:'t'};const own=Z.S.items.find(x=>FOLD(x.name)===f)||Z.S.items.find(x=>{const o=FOLD(x.name);return o.length>=4&&(o.startsWith(f+' ')||f.startsWith(o+' '))});if(own)return {k:'i',i:own};
const c=CAT.find(c=>FOLD(c.n)===f)||CAT.find(c=>FOLD(c.n).startsWith(f+' '));if(c)return {k:'c',c};return {k:'t'}}
export function closeDlg(){['dlgdim','dlg'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
export function openDlg(html){closeDlg();$('#app').insertAdjacentHTML('beforeend',`<div class="dlgdim" id="dlgdim" data-click="closeDlg"></div><div class="dlg" id="dlg" role="dialog"><button class="x" data-click="closeDlg" aria-label="Schließen">${ic('x','currentColor',22)}</button>${html}</div>`);try{if(typeof trWalk==='function'&&Z.LANG!=='de')trWalk(document.getElementById('dlg'))}catch(e){}}
P.calc='<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>';
Z.RCH={tool:null,v:{},ord:[],u:'g'};
export function rchOpen_L1(k){Z.RCH={tool:k,v:{},ord:[],u:'g'};if(k==='ana')Z.RCH.ana={id:null,q:''};if(k==='dos')Z.RCH.dos={id:null,q:''};if(k==='sei')Z.RCH.sei={fats:[],base:'NaOH',unt:'8',fl:'33',pur:'100',duft:'3',amt:'',mode:'fett',zus:[],notes:'',q:''};if(k==='rum')Z.RCH.rum={id:null,mode:'ziel',unit:'g',ziel:'',n:'',fill:'',loss:'10',q:''};rzBau()}
export function rchOpen(){return rchOpen_L2.apply(this,arguments)}
export function rchIn(k,v){Z.RCH.v[k]=v;if(Z.RCH.tool==='proz'){Z.RCH.ord=Z.RCH.ord.filter(x=>x!==k);if(String(v).trim()!=='')Z.RCH.ord.push(k)}rchRes()}
export function rumScaled(){const r=rzGet(Z.RCH.rum.id),T=rumTarget();if(!r||!T)return null;const v=rzCurV(r);const d=rzClone(v.d);const k=T.t/rzSum(v.d);d.phasen.forEach(p=>p.z.forEach(z=>{if(z.g>0)z.g=Math.round(z.g*k*1000)/1000}));return {r,v,d,T}}
export function rumTake(mode){const s=rumScaled();if(!s)return;const {r,v,d,T}=s;rzPoolFix(d);
if(mode==='new'){d.name=(d.name||'Rezept')+' ('+nf(Math.round(T.t*10)/10,1)+' g)';Z.RE={id:null,base:0,d,dirty:true,photo:''};Z.stack.push(Z.R);Z.R={name:'reze',id:null};draw();toast('Als neues Rezept geöffnet. Prüfe die Mengen und speichere.')}
else{Z.RE={id:r.id,base:v.n,d,dirty:true,photo:r.photo||''};Z.stack.push(Z.R);Z.R={name:'reze',id:r.id};draw();toast('Als neue Version geöffnet. Prüfe die Mengen und speichere.')}}
export function rumMix(){const r=rzGet(Z.RCH.rum.id),T=rumTarget();if(!r||!T)return;const v=rzCurV(r);Z.RC={id:r.id,ver:v.n,total:Math.round(T.t*100)/100,anchor:null,unit:'g'};rzMischStart(r.id,v.n)}
Object.assign(ACTIONS,{
  "rchIn_value":function(event,a){rchIn(a[0],this.value)},
  "RCH_u_rzBau":function(event,a){Z.RCH.u=a[0];rzBau()},
  "RCH_rum_q":function(event,a){Z.RCH.rum.q=this.value;rumList()},
  "RCH_rum_id":function(event,a){Z.RCH.rum.id=null;rumPage()},
  "RCH_rum_mode":function(event,a){Z.RCH.rum.mode='ziel';rumPage()},
  "RCH_rum_mode_2":function(event,a){Z.RCH.rum.mode='gef';rumPage()},
  "RCH_rum_unit":function(event,a){Z.RCH.rum.unit='g';rumPage()},
  "RCH_rum_unit_2":function(event,a){Z.RCH.rum.unit='ml';rumPage()},
  "RCH_rum_value":function(event,a){Z.RCH.rum[a[0]]=this.value;rumRes()},
  "RCH_rum_id_2":function(event,a){Z.RCH.rum.id=a[0];rumPage()},
  "rumMix":function(event,a){rumMix()},
  "rumTake":function(event,a){rumTake('new')},
  "rumTake_ver":function(event,a){rumTake('ver')},
  "RCH_ana_id":function(event,a){Z.RCH.ana.id=a[0];anaPage()},
  "RCH_ana_q":function(event,a){Z.RCH.ana.q=this.value;anaList()},
  "RCH_ana_id_2":function(event,a){Z.RCH.ana.id=null;anaPage()}
});
export function saveArt_L3(id){const i=getI(id);const a=document.getElementById('f_e0'),b=document.getElementById('f_e1');if(i&&a&&b&&val('f_name').trim()){const lo=num(a.value)||0,hi=num(b.value)||0;if(lo&&hi&&lo>hi){toast('„von“ darf nicht größer sein als „bis“');return}i.dmin=lo;i.dmax=hi}return saveArt_L2.apply(this,arguments)}
export function dosAct(n){const x=(window.__dos||[])[n];if(!x||!x.i)return;const r=rzGet(Z.RCH.dos.id);const bad=x.st==='low'||x.st==='high';
openDlg(`<h2 class="nm">${esc(x.n)}</h2><div class="s" style="margin:4px 0 12px">${bad?`Im Rezept ${nf(Math.round(x.pc*100)/100,2)} %, dein Bereich ${einsatzTxt(x.e)}. Was stimmt nicht: der Bereich oder die Menge im Rezept?`:x.st==='leer'?`Im Rezept ${nf(Math.round(x.pc*100)/100,2)} %. Für diesen Rohstoff ist noch kein Einsatzbereich eingetragen.`:`Im Rezept ${nf(Math.round(x.pc*100)/100,2)} %, dein Bereich ${einsatzTxt(x.e)}.`}</div>
<button class="dtile" data-click="dosGo" data-click-a0="${x.i.id}"><span class="ci">${ic('pencil','currentColor',22)}</span><span><b>${x.st==='leer'?'Einsatzbereich eintragen':'Bereich am Rohstoff ändern'}</b><span class="s">Öffnet den Rohstoff im Bearbeiten-Modus.</span></span></button>
${r?`<button class="dtile" data-click="closeDlg_rzOpen" data-click-a0="${r.id}"><span class="ci">${ic('book','currentColor',22)}</span><span><b>Rezept ansehen</b><span class="s">Menge im Rezept prüfen oder ändern.</span></span></button>`:''}`);try{if(Z.LANG!=='de')trWalk(document.getElementById('dlg'))}catch(e){}}
export function dosGo(id,edit){closeDlg();Z.stack.push(Z.R);Z.R={name:'artikel',id,edit:!!edit};draw()}
export function catFillDens(){return catFill()}
export function mk_L2(c,o){const it=mk_L1.apply(this,arguments);catFillOne(it);return it}
export const dz=s=>String(s).replace(/(\d)\.(\d)/g,'$1,$2');
export function saveArt_L4(id){const i=getI(id);if(i&&document.getElementById('f_name')&&val('f_name').trim()){FZK.forEach(([k])=>{const e=document.getElementById('f_'+k);if(e)i[k]=e.value.trim()})}return saveArt_L3.apply(this,arguments)}
export function seiBase(k){const X=Z.RCH.sei;X.base=k;X.pur=k==='KOH'?'90':'100';seiPage()}
export function seiRes2(){/* Eingabe in Zusatzzeilen ohne Neuaufbau, damit der Cursor bleibt */const X=Z.RCH.sei;const c=seiCalc();const sm=document.querySelector('#seis5 .s:last-of-type');if(sm)sm.textContent='Seifenmasse gesamt ca. '+nf(c.mass,1)+' g'}
export function seiAdd(){const X=Z.RCH.sei;window.__seiq='';const draw_=()=>{const q=FOLD(window.__seiq||'');const l=Z.S.items.filter(i=>!X.fats.some(z=>z.id===i.id)&&(FZKAT.includes(i.kat)||fettOf(i).any)&&(!q||FOLD(i.name).includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'de'));const el=document.getElementById('seipick');if(el)el.innerHTML=l.map(i=>{const f=seiF(i);return f.n?`<div class="row" style="cursor:pointer" data-click="seiPick" data-click-a0="${i.id}"><div class="t"><b>${esc(i.name)}</b><div class="s">NaOH-Bedarf ${nf(f.n,3)} g/g · ${f.src==='own'?'eigener Wert':'Katalog'}</div></div></div>`:`<div class="row" style="cursor:default;opacity:.55"><div class="t"><b>${esc(i.name)}</b><div class="s">Keine Verseifungszahl, bitte am Artikel eintragen</div></div></div>`}).join('')||'<div class="s">Nichts gefunden.</div>'};window.__seiDraw=draw_;
openDlg(`<h3 style="margin:0 0 8px">Öl oder Fett wählen</h3><div class="search"><span style="padding:0 6px 0 12px;display:flex">${ic('search','var(--sub)',18)}</span><input placeholder="Suchen" data-input="window___seiq_value"></div><div id="seipick" style="max-height:50vh;overflow:auto;margin-top:8px"></div>`);draw_();try{if(Z.LANG!=='de')trWalk(document.getElementById('dlg'))}catch(x){}}
export function seiPick(id){Z.RCH.sei.fats.push({id,p:''});closeDlg();seiList();seiRes()}
export function seiTake(){const X=Z.RCH.sei,c=seiCalc();if(!c.gfm)return;const r1=a=>Math.round(a*10)/10;const mkz=(name,g,i)=>{const m=i?{k:'i',i}:rziMatch(name);return {id:uid(),item:m.k==='i'?m.i.id:'',cid:m.k==='i'?(m.i.cid||''):m.k==='c'?m.c.id:'',name:m.k==='i'?m.i.name:m.k==='c'?m.c.n:name,g:r1(g)}};
const d=rzEmpty();d.name='Seife ('+Math.round(c.mass)+' g)';d.zweck='Seife';d.ergibt=Math.round(c.mass);const L=X.base==='KOH'?'Kaliumhydroxid':'Natriumhydroxid';
d.phasen=[{id:uid(),typ:'',name:'Fettphase',z:c.rows.map(r=>mkz(r.i.name,r.g,r.i))},{id:uid(),typ:'',name:'Lauge',z:[mkz('Wasser',c.water),mkz(L,c.need)]}];
const zz=[...(c.duft?[mkz('Duft',c.duft)]:[]),...X.zus.filter(z=>z.n&&(num(z.g)||0)>0).map(z=>mkz(z.n,num(z.g)))];if(zz.length)d.phasen.push({id:uid(),typ:'',name:'Zusätze',z:zz});
d.mod=[{id:uid(),t:'hinweis',titel:'Achtung',text:'Lauge ist ätzend. Schutzbrille und Handschuhe tragen, die Lauge immer ins Wasser geben und gut lüften.',o:true}];if(X.notes&&X.notes.trim())d.mod.push({id:uid(),t:'hinweis',titel:'Notizen',text:X.notes.trim(),o:true});
rzPoolFix(d);Z.RE={id:null,base:0,d,dirty:true,photo:''};Z.stack.push(Z.R);Z.R={name:'reze',id:null};draw();toast('Als neues Rezept geöffnet. Prüfe die Mengen und speichere.')}
export function saveArt_L5(id){const i=getI(id);if(i&&document.getElementById('f_name')&&val('f_name').trim()){const d=document.getElementById('f_dens');if(d){const n=pNum(d.value);i.dens=n>0?n:0}SWK.forEach(([k])=>{const e=document.getElementById('f_'+k);if(e)i[k]=e.value.trim()})}return saveArt_L4.apply(this,arguments)}
export const SEIG={weiss:{t:'Weiß',h:[80,90],r:40,unt:'10',rein:[0,100]},rueck:{t:'Rückfettend (milder)',h:[65,85],r:40,unt:'12',rein:[0,10]},rein:{t:'Hohe Reinigungskraft',h:[85,100],r:60,unt:'8',rein:[25,100]}};
export function seiStock(i){if(i.unk)return null;const t=i.total||0;if(i.kind==='v')return i.dens>0?t*i.dens:null;return t}
export function seiSug(){const X=Z.RCH.sei;if(!X.goal)X.goal='weiss';seiSugDraw()}
export function seiSugCalc(goal){const X=Z.RCH.sei,G=SEIG[goal];const pur=Math.min(100,Math.max(1,num(X.pur)||100)),fl=Math.max(0,num(X.fl)||0),du=Math.max(0,num(X.duft)||0),amt=num(X.amt)||0,unt=num(G.unt);
let pool=Z.S.items.filter(i=>(FZKAT.includes(i.kat)||fettOf(i).any)).map(i=>({i,v:seiVals(i)})).filter(o=>o.v.h!=null&&o.v.r!=null&&o.v.n>0&&o.v.k>=150&&(goal!=='weiss'||!seiFarbig(o.i)));
const noStock=[];pool=pool.filter(o=>{o.st=seiStock(o.i);if(o.st!=null&&o.st<=0){noStock.push(o.i.name);return false}return true});
if(pool.length>12){const mid=(G.h[0]+G.h[1])/2;pool.sort((a,b)=>(Math.abs(a.v.h-mid)+Math.max(0,a.v.r-G.r))-(Math.abs(b.v.h-mid)+Math.max(0,b.v.r-G.r))||b.v.k-a.v.k);const keep=pool.slice(0,9);pool.filter(o=>o.v.k>=240&&!keep.includes(o)).slice(0,3).forEach(o=>keep.push(o));pool=keep}
const best=new Map();const base=X.base==='KOH';
const test=(sel,pc)=>{let h=0,r=0,rein=0,full=0;for(let t=0;t<sel.length;t++){const q=pc[t]/100,v=sel[t].v;h+=q*v.h;r+=q*v.r;if(v.k>=240)rein+=q;full+=q*(base?v.k/1000:v.n)}
if(sel.some((o,t)=>pc[t]>Math.min(30,o.v.cap)&&(o.v.k>=240||o.v.cap<100)))return;
if(amt>0){const rn=full*(1-unt/100)/(pur/100);const gfm=X.mode==='masse'?amt/(1+rn+fl/100+du/100):amt;for(let t=0;t<sel.length;t++){const st=sel[t].st;if(st!=null&&gfm*pc[t]/100>st)return}}
const dh=h<G.h[0]?G.h[0]-h:h>G.h[1]?h-G.h[1]:0;const pr=rein*100;const dr=pr<G.rein[0]?G.rein[0]-pr:pr>G.rein[1]?pr-G.rein[1]:0;
const sc=dh*2+Math.max(0,r-G.r)*0.6+dr*(goal==='rein'?1.5:1)+sel.length*1.5;const key=sel.map(o=>o.i.id).sort().join();const b=best.get(key);if(!b||sc<b.sc)best.set(key,{sc,sel:sel.map(o=>o.i),pc:pc.slice(),h,r,rein:pr})};
const N=pool.length;const comp=(k,sum,min,cb,cur=[])=>{if(k===1){if(sum>=min)cb(cur.concat(sum));return}for(let x=min;x<=sum-min*(k-1);x+=5)comp(k-1,sum-x,min,cb,cur.concat(x))};
const pick=(k,start,sel)=>{if(sel.length===k){comp(k,100,5,pc=>test(sel,pc));return}for(let a=start;a<N;a++)pick(k,a+1,sel.concat(pool[a]))};
for(let k=1;k<=Math.min(4,N);k++)pick(k,0,[]);
return {list:[...best.values()].sort((a,b)=>a.sc-b.sc).slice(0,3),N,noStock,G}}
export function seiSugDraw(){const X=Z.RCH.sei,goal=X.goal||'weiss';const R_=seiSugCalc(goal);
const pills=Object.keys(SEIG).map(k=>`<button class="pill" style="${goal===k?'background:var(--pri);color:var(--onpri)':''}" data-click="RCH_sei_goal" data-click-a0="${k}">${SEIG[k].t}</button>`).join(' ');
const hint={weiss:'Ohne Fette mit gelber, grüner oder brauner Seifenfarbe. Eine Faustregel, das genaue Weiß hängt von Charge und Rezept ab.',rueck:'Niedrigerer Härtebereich und höherer Laugenunterschuss (12 %), wenig stark reinigende Fette.',rein:'Mindestens 25 % stark reinigende Fette wie Kokos oder Babassu (App-Faustregel: höchstens 30 % je Fett).'}[goal];
const fmt=o=>{const sorted=o.sel.map((i,t)=>({i,p:o.pc[t]})).sort((a,b)=>b.p-a.p);return `<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0">${sorted.map(x=>`<div class="kv"><span>${esc(x.i.name)}</span><span><b>${x.p} %</b></span></div>`).join('')}<div class="s" style="margin-top:4px">Härte</div> <b>${nf(o.h,0)}</b> <span class="s">· RZF</span> <b>${nf(o.r,0)}</b> <span class="s">· Reinigende Fette</span> <b>${nf(o.rein,0)} %</b><button class="btn" style="margin-top:8px" data-click="seiSugTake" data-click-a0="${R_.list.indexOf(o)}">Übernehmen</button></div>`};
window.__seiSug=R_.list;
const body=R_.list.length?R_.list.map(fmt).join(''):'<div class="s">Für dieses Ziel finden sich in deinem Bestand zu wenig Öle und Fette mit Härte und RZF. Trage die Werte am Artikel unter „Seifenwerte“ ein.</div>';
openDlg(`<h3 style="margin:0 0 8px">Vorschlag aus meinem Bestand</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${pills}</div><div class="s" style="margin:8px 0">${hint}</div><div style="max-height:52vh;overflow:auto">${body}</div>${(num(X.amt)||0)>0?'<div class="s">Die Vorschläge passen zur Menge aus Schritt 1 und zu deinem Bestand.</div>':'<div class="s">Gib in Schritt 1 eine Menge ein, dann prüft die App auch, ob dein Bestand reicht.</div>'}<div class="s" style="margin-top:4px">Aus ${R_.N} Fetten mit Härte und RZF im Bestand. Rechenvorschlag ohne Gewähr; prüfe Rezept und Mengen vor dem Ansatz.</div>`);try{if(Z.LANG!=='de')trWalk(document.getElementById('dlg'))}catch(x){}}
export function seiSugTake(n){const X=Z.RCH.sei,o=(window.__seiSug||[])[n];if(!o)return;X.fats=o.sel.map((i,t)=>({id:i.id,p:String(o.pc[t])}));X.unt=SEIG[X.goal||'weiss'].unt;closeDlg();seiPage();toast('Vorschlag übernommen. Du kannst die Anteile noch ändern.')}
Object.assign(ACTIONS,{
  "RCH_dos_q":function(event,a){Z.RCH.dos.q=this.value;dosList()},
  "RCH_dos_id":function(event,a){Z.RCH.dos.id=null;dosPage()},
  "dosAct":function(event,a){dosAct(V(a[0]))},
  "RCH_dos_id_2":function(event,a){Z.RCH.dos.id=a[0];dosPage()},
  "dosGo":function(event,a){dosGo(a[0],1)},
  "closeDlg_rzOpen":function(event,a){closeDlg();rzOpen(a[0])},
  "seiBase":function(event,a){seiBase(a[0])},
  "RCH_sei_mode":function(event,a){Z.RCH.sei.mode=a[0];seiPage()},
  "RCH_sei_amt":function(event,a){Z.RCH.sei.amt=this.value;seiRes()},
  "RCH_sei_pur":function(event,a){Z.RCH.sei.pur=this.value;seiRes()},
  "RCH_sei_unt":function(event,a){Z.RCH.sei.unt=this.value;seiRes()},
  "RCH_sei_fl":function(event,a){Z.RCH.sei.fl=this.value;seiRes()},
  "RCH_sei_duft":function(event,a){Z.RCH.sei.duft=this.value;seiRes()},
  "seiAdd":function(event,a){seiAdd()},
  "seiSug":function(event,a){seiSug()},
  "RCH_sei_fats":function(event,a){Z.RCH.sei.fats[V(a[0])].p=this.value;seiRes()},
  "RCH_sei_fats_2":function(event,a){Z.RCH.sei.fats.splice(V(a[0]),1);seiList();seiRes()},
  "RCH_sei_unt_2":function(event,a){Z.RCH.sei.unt=a[0];seiPage()},
  "RCH_sei_zus":function(event,a){Z.RCH.sei.zus.push({n:'',g:''});seiRes()},
  "RCH_sei_notes":function(event,a){Z.RCH.sei.notes=this.value},
  "seiTake":function(event,a){seiTake()},
  "RCH_sei_zus_2":function(event,a){Z.RCH.sei.zus[V(a[0])].n=this.value;seiRes2()},
  "RCH_sei_zus_3":function(event,a){Z.RCH.sei.zus[V(a[0])].g=this.value;seiRes2()},
  "RCH_sei_zus_4":function(event,a){Z.RCH.sei.zus.splice(V(a[0]),1);seiRes()},
  "seiPick":function(event,a){seiPick(a[0])},
  "window___seiq_value":function(event,a){window.__seiq=this.value;window.__seiDraw()},
  "RCH_sei_goal":function(event,a){Z.RCH.sei.goal=a[0];seiSugDraw()},
  "seiSugTake":function(event,a){seiSugTake(V(a[0]))}
});
RCHG[3]='Öle und Pflege';
export const xg=a=>nf(Math.round(a*100)/100,2);
export const xv=k=>num(Z.RCH.v[k]);
export const xbox=(a,b,c)=>`<div class="rz-ban ok" style="margin-top:8px"><div class="s">${a}</div><b style="font-size:1.4rem">${b}</b>${c?`<div class="s">${c}</div>`:''}</div>`;
export const xrow=(a,b)=>`<div class="kv"><span>${a}</span><span><b>${b}</b></span></div>`;
export function xIn(k,v){Z.RCH.v[k]=v;rchRes()}
export function rchOpen_L2(k){rchOpen_L1.apply(this,arguments);if(RCX[k]&&RCX[k].def){Z.RCH.v=Object.assign({},RCX[k].def);if(RCX[k].init)RCX[k].init();rzBau()}}
export const xdef=(k,o)=>{Object.assign(RCHT[k],o,{plan:0});};
RCX.alk={def:{c1:'96',c2:'70',m:'100'},f:[['c1','Stärke des Alkohols','Vol.-%'],['c2','Gewünschte Stärke','Vol.-%'],['m','Gewünschte Gesamtmenge','ml']],hint:'Gerechnet nach Volumen mit Ethanol (Dichte 0,789 g/ml). Beim Mischen schrumpft das Volumen etwas.',
r(){const c1=xv('c1'),c2=xv('c2'),m=xv('m');if(!(c1>0&&c2>0&&m>0))return'';if(!(c1>c2))return'<div class="s">Der Alkohol muss stärker sein als die gewünschte Stärke.</div>';const a=m*c2/c1,w=m-a;return xbox('Alkohol',xg(a)+' ml',xg(a*0.789)+' g')+`<div class="card" style="margin-top:8px">${xrow('Wasser, auf die Gesamtmenge auffüllen','ca. '+xg(w)+' ml')}${xrow('Gesamtmenge',xg(m)+' ml')}</div><div class="s" style="margin-top:8px">Erst den Alkohol abmessen, dann mit Wasser bis zur Gesamtmenge auffüllen.</div>`}};
xdef('alk',{s:'Vol.-%, zum Beispiel 96 % auf 70 %'});
RCX.trp={def:{tg:'0.05',d:'0.9'},f:[['n','Tropfen','Stück'],['tg','Größe eines Tropfens','ml'],['d','Dichte des Rohstoffs','g/ml'],['tot','Produktmenge','g'],['pct','Gewünschter Anteil','%']],hint:'Die Tropfengröße hängt von der Flasche ab. Wiege zum Beispiel 20 Tropfen und teile durch 20. Gib nur an, was du wissen willst.',
r(){const n=xv('n'),tg=xv('tg'),d=xv('d'),tot=xv('tot'),pct=xv('pct');if(!(tg>0&&d>0))return'';const gd=tg*d;let h='';if(n>0){const g=n*gd;h+=xbox(nf(n,0)+' Tropfen',xg(g)+' g',xg(n*tg)+' ml');if(tot>0)h+=`<div class="card" style="margin-top:8px">${xrow('Anteil im Produkt',xg(g/tot*100)+' %')}</div>`}if(tot>0&&pct>0){const dr=tot*pct/100/gd;h+=xbox('Für '+xg(pct)+' % in '+xg(tot)+' g',nf(Math.round(dr*10)/10,1)+' Tropfen',xg(tot*pct/100)+' g')}return h}};
xdef('trp',{s:'Duftstoffe und Wirkstoffe zwischen Tropfen und Gramm umrechnen'});
RCX.emu={def:{tot:'100',fp:'25',ep:'20'},f:[['tot','Gesamtmenge','g'],['fp','Fettphase mit Emulgator','%'],['ep','Emulgator, bezogen auf die Fettphase','%']],hint:'Der Einsatzbereich steht im Datenblatt deines Emulgators. Der Rechner prüft ihn nicht.',
r(){const tot=xv('tot'),fp=xv('fp'),ep=xv('ep');if(!(tot>0&&fp>0&&fp<100&&ep>=0&&ep<=100))return'';const fat=tot*fp/100,em=fat*ep/100;return xbox('Wasserphase',xg(tot-fat)+' g')+`<div class="card" style="margin-top:8px">${xrow('Fettphase gesamt',xg(fat)+' g')}${xrow('davon Emulgator',xg(em)+' g')}${xrow('davon Öle, Fette, Wachse',xg(fat-em)+' g')}${xrow('Emulgator an der Gesamtmenge',xg(em/tot*100)+' %')}</div>`}};
xdef('emu',{s:'Fettphasenanteil und Emulgator-% ergeben die Mengen'});
RCX.hlb={def:{},f:[['h1','HLB des ersten Emulgators','HLB'],['h2','HLB des zweiten Emulgators','HLB'],['ht','Ziel-HLB','HLB'],['m','Menge Emulgator gesamt','g']],hint:'Die beiden Emulgatoren werden so gemischt, dass die Mischung den Ziel-HLB erreicht. Den benötigten HLB der Fettphase liefert dein Datenblatt oder deine Quelle.',
r(){const a=xv('h1'),b=xv('h2'),t=xv('ht'),m=xv('m');if(a==null||b==null||t==null)return'';if(a===b)return'<div class="s">Die beiden HLB-Werte müssen verschieden sein.</div>';const x=(t-b)/(a-b);if(x<0||x>1)return'<div class="s">Der Ziel-HLB liegt außerhalb der beiden HLB-Werte. Mit diesen zwei Emulgatoren ist er nicht erreichbar.</div>';let h=xbox('Anteil des ersten Emulgators',xg(x*100)+' %','zweiter Emulgator '+xg((1-x)*100)+' %');if(m>0)h+=`<div class="card" style="margin-top:8px">${xrow('Erster Emulgator',xg(m*x)+' g')}${xrow('Zweiter Emulgator',xg(m*(1-x))+' g')}</div>`;return h}};
RCHT.hlb={g:1,ic:'flask',t:'HLB-Mischung',s:'Zwei Emulgatoren mischen, bis der Ziel-HLB erreicht ist',d:'',rez:0};
RCX.prv={def:{},f:[['pa','Angebot A: Preis','€'],['ma','Angebot A: Menge','g'],['pb','Angebot B: Preis','€'],['mb','Angebot B: Menge','g']],hint:'Gerechnet in Gramm. Für Milliliter kannst du die Dichte vorher mit dem Einheitenrechner umrechnen.',
r(){const a=xv('pa')/xv('ma'),b=xv('pb')/xv('mb');const ok=x=>isFinite(x)&&x>0;let h='';if(ok(a))h+=`<div class="card" style="margin-top:8px">${xrow('Angebot A je 100 g',xg(a*100)+' €')}${xrow('Angebot A je kg',xg(a*1000)+' €')}</div>`;if(ok(b))h+=`<div class="card" style="margin-top:8px">${xrow('Angebot B je 100 g',xg(b*100)+' €')}${xrow('Angebot B je kg',xg(b*1000)+' €')}</div>`;if(ok(a)&&ok(b)){const d=Math.abs(a-b)/Math.max(a,b)*100;h+=a===b?'<div class="s" style="margin-top:8px">Beide kosten gleich viel.</div>':xbox(a<b?'Angebot A ist günstiger':'Angebot B ist günstiger','um '+xg(d)+' %')}return h}};
RCHT.prv={g:0,ic:'calc',t:'Preisvergleich',s:'Zwei Angebote auf Preis je 100 g und je kg bringen'};
RCX.mhd={def:{mo:'6'},pre(){return `<label class="fld"><span>Hergestellt am</span><input type="date" value="${esc(Z.RCH.v.dt||'')}" data-input="xIn_dt_value"></label>`},f:[['mo','Haltbar für','Monate']],hint:'Die Monate legst du selbst fest, zum Beispiel nach Konservierung und Verpackung. Der Rechner gibt keine Zusicherung.',
r(){const dt=Z.RCH.v.dt,mo=xv('mo');if(!dt||!(mo>=0))return'';const p=dt.split('-').map(Number);if(p.length<3||!p[0])return'';const d=new Date(p[0],p[1]-1+Math.floor(mo),1);d.setDate(Math.min(p[2],new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));const rest=mo-Math.floor(mo);if(rest>0)d.setDate(d.getDate()+Math.round(rest*30.4));const f=x=>String(x).padStart(2,'0');return xbox('Mindestens haltbar bis',f(d.getDate())+'.'+f(d.getMonth()+1)+'.'+d.getFullYear())}};
RCHT.mhd={g:1,ic:'checklist',t:'Haltbarkeit berechnen',s:'Aus Herstelldatum und Monaten das Datum für das Etikett'};
RCX.kal={def:{n:'',pk:'',et:'',mk:''},pre(){const l=rzAll();return `<label class="fld"><span>Rezept</span><select data-change="RCH_v_rid"><option value="">Rezept wählen</option>${l.map(r=>`<option value="${r.id}"${Z.RCH.v.rid===r.id?' selected':''}>${esc(rzCurV(r).d.name||'Rezept')}</option>`).join('')}</select></label>`},
f:[['tot','Chargenmenge','g','wie im Rezept'],['n','Anzahl Gefäße','Stück'],['pk','Gefäß, Preis je Stück','€'],['et','Etikett und Verpackung, je Stück','€'],['mk','Aufschlag auf die Kosten','%']],hint:'Die Rohstoffkosten kommen aus deinen günstigsten Einkaufspreisen. Zutaten ohne Preis oder ohne Dichte werden nicht eingerechnet.',
r(){const r=rzGet(Z.RCH.v.rid);if(!r)return'<div class="s">Wähle ein Rezept.</div>';const d=rzCurV(r).d,sum=rzSum(d),tot=xv('tot')>0?xv('tot'):sum;if(!(tot>0))return'<div class="s">Das Rezept hat noch keine Mengen.</div>';const c=rzCheck(d,tot),co=rzCost(c.rows),n=xv('n')||0,pk=(xv('pk')||0)+(xv('et')||0),pack=n*pk,all=co.c+pack,mk=xv('mk')||0;
let h=xbox('Kosten je Charge',eur(all),'Rohstoffe '+eur(co.c)+(pack?' · Verpackung '+eur(pack):''))+`<div class="card" style="margin-top:8px">${xrow('Kosten je 100 g',eur(all/tot*100))}${n>0?xrow('Kosten je Gefäß',eur(all/n)):''}${mk>0?xrow('Preis mit Aufschlag, je 100 g',eur(all*(1+mk/100)/tot*100)):''}${mk>0&&n>0?xrow('Preis mit Aufschlag, je Gefäß',eur(all*(1+mk/100)/n)):''}</div>`;if(co.n)h+=`<div class="s" style="margin-top:8px">${co.n} Zutat${co.n>1?'en':''} ohne Preis nicht eingerechnet.</div>`;return h}};
xdef('kal',{s:'Kosten je Charge und je 100 g, mit Verpackung'});
export function wasNum(i){const w=wasOf(i);if(w.multi||w.v==='')return 0;return fettNum(String(w.v).replace(/%/g,''))}
export function xLines(key,field,cats,unit,lbl){const PH=i=>field==='was'?(wasOf(i).cat||unit):unit;const L=Z.RCH[key]=Z.RCH[key]||[];const opts=Z.S.items.filter(i=>cats.includes(i.kat)&&!L.some(z=>z.id===i.id)).sort((a,b)=>a.name.localeCompare(b.name,'de'));
return `<div class="cap" style="margin:12px 0 4px">${lbl}</div>`+L.map((z,n)=>{const i=getI(z.id);if(!i)return'';return `<div class="row" style="padding:6px 2px;cursor:default;align-items:center"><div class="t"><b>${esc(i.name)}</b></div><input style="width:64px;text-align:right" inputmode="decimal" aria-label="${unit}" value="${esc(i[field]!=null?String(i[field]):'')}" placeholder="${esc(PH(i))}" data-input="xOwn_value" data-input-a0="${i.id}" data-input-a1="${field}"><span class="s" style="margin:0 4px 0 2px">${unit}</span><input style="width:56px;text-align:right" inputmode="decimal" aria-label="Anteil" value="${esc(z.p||'')}" placeholder="%" data-input="RCH_p_value" data-input-a0="${key}" data-input-a1="${n}"><span class="s" style="margin:0 6px 0 2px">%</span><button class="ib" data-click="RCH_splice_rzBau" data-click-a0="${key}" data-click-a1="${n}" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`}).join('')+`<select data-change="value_RCH_push" data-change-a0="${key}" style="margin:8px 0;width:100%"><option value="">+ Aus dem Lager hinzufügen</option>${opts.map(i=>`<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select>`}
export function xOwn(id,f,v){const i=getI(id);if(!i)return;const n=num(v);i[f]=String(v).trim()===''?'':(f==='was'?String(v).trim():n);try{save()}catch(x){}rchRes()}
RCX.was={def:{tot:'100',t:'12'},f:[['tot','Gesamtmenge','g'],['t','Ziel-WAS im Produkt','%']],pre:()=>'',init(){Z.RCH.was=Z.RCH.was||[]},
hint:'WAS ist die waschaktive Substanz. Den WAS-Gehalt jedes Tensids bringt der Katalog mit, wenn er bekannt ist (grau in der Zeile). Du kannst ihn in der Zeile mit deinem Datenblattwert überschreiben. Er wird am Artikel gespeichert. Der Anteil ist der Anteil des Tensids an der gesamten WAS.',
r(){const L=Z.RCH.was||[],tot=xv('tot'),t=xv('t');const rows=L.map(z=>({i:getI(z.id),p:num(z.p)||0})).filter(o=>o.i);const sp=rows.reduce((a,o)=>a+o.p,0);if(!(tot>0&&t>0)||!rows.length)return'<div class="s">Wähle Tenside, trage WAS-Gehalt und Anteil ein.</div>';const was=tot*t/100;let sum=0,miss=[];const lines=rows.map(o=>{const w=wasNum(o.i);if(!(w>0)){miss.push(o.i.name);return''}const g=was*(sp?o.p/sp:1/rows.length)/(w/100);sum+=g;return xrow(esc(o.i.name),xg(g)+' g')}).join('');
return (miss.length?`<div class="s">Für ${esc(miss.join(', '))} fehlt der WAS-Gehalt oder er gilt für mehrere Lieferformen. Trage den Wert deiner Ware in der Zeile ein.</div>`:'')+`<div class="card" style="margin-top:8px">${lines}</div>`+(sum>tot?`<div class="s" style="margin-top:8px">Die Tenside wiegen zusammen mehr als die Gesamtmenge. Senke das Ziel-WAS oder wähle konzentriertere Tenside.</div>`:xbox('Wasserphase und Rest',xg(tot-sum)+' g','Tenside zusammen '+xg(sum)+' g'))+(sp&&Math.abs(sp-100)>0.05?'<div class="s" style="margin-top:8px">Die Anteile ergeben '+xg(sp)+' %, die App rechnet auf 100 % um.</div>':'')}};
{const p0=RCX.was.pre;RCX.was.pre=()=>xLines('was','was',['Tensid'],'% WAS','Tenside')};
xdef('was',{s:'Ziel-WAS, Tenside aus deinem Lager, Mengen und Wasserphase'});
RCX.spr={def:{lo:'500',hi:'1000'},init(){Z.RCH.spr=Z.RCH.spr||[]},pre:()=>xLines('spr','spr',['Pflanzenöl','Butter & Wachs','Ester & Emollient'],'mm²','Öle und Ester'),f:[['lo','Grenze niedrig/mittel','mm²'],['hi','Grenze mittel/hoch','mm²']],
hint:'Den Spreitwert jedes Öls trägst du selbst ein (Angabe in mm² nach 10 Minuten aus deiner Quelle). Er wird am Artikel gespeichert. Die Grenzen unterscheiden sich je Quelle, darum kannst du sie ändern.',
r(){const L=Z.RCH.spr||[],lo=xv('lo'),hi=xv('hi');const rows=L.map(z=>({i:getI(z.id),p:num(z.p)||0})).filter(o=>o.i&&num(o.i.spr)>0&&o.p>0);if(!rows.length)return'<div class="s">Wähle Öle und trage Spreitwert und Anteil ein.</div>';const sp=rows.reduce((a,o)=>a+o.p,0);const cl={n:0,m:0,h:0};let w=0;rows.forEach(o=>{const v=num(o.i.spr),q=o.p/sp;w+=q*v;(v<lo?cl.n+=q:v<=hi?cl.m+=q:cl.h+=q)});
const bar=(l,x)=>xrow(l,xg(x*100)+' %');return xbox('Mittlerer Spreitwert',xg(w)+' mm²')+`<div class="card" style="margin-top:8px">${bar('Niedrigspreitend',cl.n)}${bar('Mittelspreitend',cl.m)}${bar('Hochspreitend',cl.h)}</div>`+(rows.length<L.length?'<div class="s" style="margin-top:8px">Öle ohne Spreitwert oder ohne Anteil sind nicht eingerechnet.</div>':'')}};
xdef('spr',{s:'Verteilung von hoch-, mittel- und niedrigspreitenden Ölen'});
Object.assign(RCHT.spr,{g:3});
export function saveArt_L6(id){const i=getI(id);if(i&&document.getElementById('f_name')&&val('f_name').trim()){const a=document.getElementById('f_was'),b=document.getElementById('f_tkl');if(a)i.was=a.value.trim();if(b)i.tkl=b.value.trim()}return saveArt_L5.apply(this,arguments)}
Object.assign(ACTIONS,{
  "xIn_value":function(event,a){xIn(a[0],this.value)},
  "xIn_dt_value":function(event,a){xIn('dt',this.value)},
  "RCH_v_rid":function(event,a){Z.RCH.v.rid=this.value;Z.RCH.v.tot='';rzBau()},
  "xOwn_value":function(event,a){xOwn(a[0],a[1],this.value)},
  "RCH_p_value":function(event,a){Z.RCH[a[0]][V(a[1])].p=this.value;rchRes()},
  "RCH_splice_rzBau":function(event,a){Z.RCH[a[0]].splice(V(a[1]),1);rzBau()},
  "value_RCH_push":function(event,a){if(this.value){Z.RCH[a[0]].push({id:this.value,p:''});rzBau()}}
});
export const setSub=(t,body)=>openSheet(`<h2>${t}</h2>${body}`);
export function ausRow(f){return `<div class="rz-dl" style="padding:8px 0;align-items:flex-start"><span><span style="color:${ausSev[f.sev]}">●</span> <b>${esc(f.t)}</b><div class="s">${esc(f.d)}</div>${f.n2?`<div class="s">${esc(f.n2)}</div>`:''}</span></div>`}
export function sheetAus_L1(){const L=ausData();const rez=[...new Set(L.filter(f=>f.rez).map(f=>f.rez))];const rest=L.filter(f=>!f.rez);
const pr=rest.filter(f=>f.typ==='preis'||f.typ==='lieferant'),be=rest.filter(f=>f.typ==='abgelaufen');
setSub('Auffälligkeiten',`<div class="s" style="margin-bottom:8px;line-height:1.5">Alles wird auf diesem Gerät berechnet. Das sind Hinweise zum Nachsehen, kein Urteil und kein Beweis für Ursachen.</div>
<label class="fld"><span>Toleranz bei der Einwaage (g)</span><input type="number" inputmode="decimal" min="0" step="0.1" value="${ausTol()}" data-change="S_ausTol_value"></label>`
+(L.length?'':`<div class="card" style="padding:12px 14px;margin-top:10px"><b>Keine Auffälligkeiten gefunden</b><div class="s">Dafür braucht die App Chargen mit Bewertung und Preise mit Datum.</div></div>`)
+rez.map(n=>`<div class="cap" style="margin:14px 0 2px">${esc(n)}</div>`+L.filter(f=>f.rez===n).map(ausRow).join('')).join('')
+(pr.length?`<div class="cap" style="margin:14px 0 2px">Preise und Lieferanten</div>`+pr.map(ausRow).join(''):'')
+(be.length?`<div class="cap" style="margin:14px 0 2px">Bestand</div>`+be.map(ausRow).join(''):''))}
export function sheetAus(){return sheetAus_L2.apply(this,arguments)}
Object.assign(ACTIONS,{
  "S_ausTol_value":function(event,a){Z.S.ausTol=this.value===''?'':parseFloat(this.value);save();sheetAus()},
  "sheetAus":function(event,a){sheetAus()}
});
export function sheetAus_L2(){sheetAus_L1.apply(this,arguments);if(!kiOn())return;const s=shEl();if(!s)return;const L=ausData().filter(f=>f.sev>0||f.typ==='wenig');if(!L.length)return;
s.insertAdjacentHTML('beforeend',`<div class="btns" style="margin-top:14px"><button class="btn sec" id="auskib" data-click="ausKi">Mit KI erklären</button></div><div class="s" style="margin-top:4px">Gesendet werden nur die Hinweise dieser Tabelle (Rezeptnamen, Rohstoffnamen, Zahlen), keine Adressen oder Kontodaten.</div><div id="ausk"></div>`)}
