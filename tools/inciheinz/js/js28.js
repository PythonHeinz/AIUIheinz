import {NS} from './ns.js';
NS.einsatzOf=einsatzOf;NS.artikel_L4=artikel_L4;NS.saveArt_L3=saveArt_L3;NS.dosPage=dosPage;NS.dosList=dosList;NS.dosAct=dosAct;NS.dosGo=dosGo;NS.catFillOne=catFillOne;NS.catFill=catFill;NS.catFillDens=catFillDens;NS.mk_L2=mk_L2;NS.loadCatX_L2=loadCatX_L2;NS.artikel_L5=artikel_L5;NS.cidRemap=cidRemap;NS.loadCatX_L3=loadCatX_L3;NS.fettNum=fettNum;NS.fettOf=fettOf;NS.artikel_L6=artikel_L6;NS.saveArt_L4=saveArt_L4;NS.seiF=seiF;NS.seiCalc=seiCalc;NS.seiPage=seiPage;NS.seiBase=seiBase;NS.seiList=seiList;NS.seiRes=seiRes;NS.seiRes2=seiRes2;NS.seiAdd=seiAdd;NS.seiPick=seiPick;NS.seiTake=seiTake;NS.swOf=swOf;NS.artikel_L7=artikel_L7;NS.saveArt_L5=saveArt_L5;NS.seiVals=seiVals;NS.seiProps=seiProps;NS.seiStock=seiStock;NS.seiSug=seiSug;NS.seiSugCalc=seiSugCalc;NS.seiSugDraw=seiSugDraw;NS.seiSugTake=seiSugTake;
/* ---------- Einsatzkonzentration am Rohstoff und Rechner „Dosierung prüfen“ ---------- */
/* Datenmodell: i.dmin / i.dmax = Einsatz in % der Gesamtmenge (0 oder leer = nicht gesetzt).
   Ersatzweise liest die App e0 / e1 aus dem Katalog (CM[cid]), sobald der Katalog diese Felder enthält. */
function einsatzOf(i){if(!i)return {lo:0,hi:0,src:''};const lo=i.dmin>0?i.dmin:0,hi=i.dmax>0?i.dmax:0;if(lo||hi)return {lo,hi,src:'own'};const c=i.cid&&NS.CM[i.cid];if(c&&(c.e0>0||c.e1>0))return {lo:c.e0>0?c.e0:0,hi:c.e1>0?c.e1:0,src:'cat'};return {lo:0,hi:0,src:''}}
const einsatzTxt=e=>e.lo&&e.hi?(e.lo===e.hi?NS.nf(e.lo,2)+' %':NS.nf(e.lo,2)+' bis '+NS.nf(e.hi,2)+' %'):e.lo?'ab '+NS.nf(e.lo,2)+' %':e.hi?'bis '+NS.nf(e.hi,2)+' %':'';
NS.einsatzTxt=einsatzTxt;
function artikel_L4(i){NS.artikel_L3.apply(this,arguments);const box=document.querySelector('#af2');if(!box)return;const e=einsatzOf(i);
if(NS.R.edit){const lab=document.getElementById('f_verw');const host=lab&&lab.closest('label');const h=`<div class="hint">Felder mit „Vorschlag aus dem Katalog“ gelten, bis du etwas änderst. Dein Text hat immer Vorrang.</div><div class="cap" style="margin:12px 0 2px">Einsatzkonzentration</div><div class="two"><label class="fld"><span>von (%)</span><input id="f_e0" inputmode="decimal" value="${i.dmin>0?NS.nf(i.dmin,2):''}" placeholder="${e.src==='cat'&&e.lo?NS.nf(e.lo,2):'z. B. 2'}"></label><label class="fld"><span>bis (%)</span><input id="f_e1" inputmode="decimal" value="${i.dmax>0?NS.nf(i.dmax,2):''}" placeholder="${e.src==='cat'&&e.hi?NS.nf(e.hi,2):'z. B. 4'}"></label></div><div class="hint">Anteil an der Gesamtmenge im Rezept, den du für diesen Rohstoff als passend ansiehst, zum Beispiel aus dem Datenblatt. Die App gibt keine eigenen Grenzen vor. Wenn nur ein Wert eingetragen ist, wird nur diese Seite geprüft.</div>`;if(host)host.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('beforeend',h)}
else if(einsatzTxt(e)){const h=`<div class="txt"><div class="s">Einsatzkonzentration</div>${einsatzTxt(e)}${e.src==='cat'?' <span class="s">· Richtwert aus dem Katalog, ungeprüft</span>':''}</div>`;const t=[...box.querySelectorAll('.txt')].find(x=>/Verwendung/.test(x.innerText));const ph=[...box.children].find(x=>/Noch nichts eingetragen/.test(x.innerText)&&!x.classList.contains('txt'));if(ph)ph.remove();if(t)t.insertAdjacentHTML('afterend',h);else box.insertAdjacentHTML('beforeend',h)}}
function saveArt_L3(id){const i=NS.getI(id);const a=document.getElementById('f_e0'),b=document.getElementById('f_e1');if(i&&a&&b&&NS.val('f_name').trim()){const lo=NS.num(a.value)||0,hi=NS.num(b.value)||0;if(lo&&hi&&lo>hi){NS.toast('„von“ darf nicht größer sein als „bis“');return}i.dmin=lo;i.dmax=hi}return NS.saveArt_L2.apply(this,arguments)}
/* Dosierung prüfen */
function dosPage(){const X=NS.RCH.dos,m=NS.$('#main');const all=NS.rzAll();let h=NS.rumBack+`<div class="rz-t" style="font-size:1.25rem">Dosierung prüfen</div>`;
if(!all.length){m.innerHTML=h+`<div class="card rz-empty"><div class="s" style="font-size:.92rem">Lege zuerst ein Rezept an, dann kannst du es hier prüfen.</div><div class="btns"><button class="btn" data-click="rzEdit">Rezept anlegen</button></div></div>`;return}
const r=NS.rzGet(X.id);if(!r){X.id=null;h+=`<div class="s" style="margin:4px 0 8px">Welches Rezept willst du prüfen?</div><div class="search"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input value="${NS.esc(X.q)}" placeholder="Rezept suchen" data-input="RCH_dos_q"></div><div id="doslist" style="margin-top:12px"></div>`;m.innerHTML=h;dosList();try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}return}
const v=NS.rzCurV(r),d=v.d,sum=NS.rzSum(d);
h+=`<div class="card" style="margin-top:10px"><div class="row" data-click="RCH_dos_id"><div class="t"><b class="nm">${NS.esc(d.name)}</b><div class="s">Version ${v.n} · ${NS.nf(sum,2)} g</div></div><span class="lnk">Ändern</span></div></div>`;
if(!(sum>0)){m.innerHTML=h+'<div class="s" style="padding:12px 4px">Dieses Rezept hat noch keine Mengen.</div>';return}
const rows=[];d.phasen.forEach(p=>p.z.forEach(z=>{if(!(z.g>0))return;const i=NS.rzItem(z);const e=einsatzOf(i);const pc=z.g/sum*100;const eps=1e-9;let st='ok';if(!i)st='frei';else if(!(e.lo||e.hi))st='leer';else if(e.lo&&pc<e.lo-eps)st='low';else if(e.hi&&pc>e.hi+eps)st='high';rows.push({z,i,e,pc,st,n:NS.rzName(z)||'Zutat'})}));
const grp=k=>rows.filter(x=>x.st===k);const bad=rows.filter(x=>x.st==='low'||x.st==='high').sort((a,b)=>b.pc-a.pc);window.__dos=rows;
const R2=v=>NS.nf(Math.round(v*100)/100,2);const rw=x=>x.e.src==='cat'?' · Katalog-Richtwert':'';
const line=x=>{const b=x.st==='low'||x.st==='high';const dl=x.st==='low'?x.e.lo-x.pc:x.st==='high'?x.pc-x.e.hi:0;return `<div class="row" style="border-left:4px solid ${b?'var(--err)':'#5E9440'}" data-click="dosAct" data-click-a0="${rows.indexOf(x)}"><div class="t"><b class="nm">${NS.esc(x.n)}</b><div class="s">im Rezept ${R2(x.pc)} % · Bereich ${einsatzTxt(x.e)||'–'}${rw(x)}</div>${b?`<div class="s" style="color:var(--err)">${R2(dl)} %-Punkte ${x.st==='low'?'unter der Untergrenze':'über der Obergrenze'}</div>`:''}</div>${b?`<b style="color:var(--err)">${x.st==='low'?'zu niedrig':'zu hoch'}</b>`:NS.ic('check','#5E9440',20)}</div>`};
h+=`<div class="rz-ban ${bad.length?'':'ok'}" style="margin-top:14px;${bad.length?'background:#F8E4E0;color:var(--err)':''}"><b>${bad.length?(bad.length===1?'1 Zutat außerhalb deines Bereichs':bad.length+' Zutaten außerhalb deines Bereichs'):'Alle hinterlegten Bereiche passen'}</b><div class="s">${grp('ok').length+bad.length} von ${rows.length} Zutaten haben einen Einsatzbereich.</div></div>`;
if(bad.length)h+=`<div class="cap" style="margin:16px 0 6px;color:var(--err)">Prüfen</div><div class="card">${bad.map(line).join('')}</div>`;
if(grp('ok').length)h+=`<div class="cap" style="margin:16px 0 6px;color:#2F5420">Im Bereich</div><div class="card">${grp('ok').map(line).join('')}</div>`;
const miss=rows.filter(x=>x.st==='leer'||x.st==='frei');
if(miss.length)h+=`<div class="cap" style="margin:16px 0 6px">Ohne Einsatzbereich</div><div class="card">${miss.map(x=>`<div class="row" ${x.i?`data-click="dosAct" data-click-a0="${rows.indexOf(x)}"`:''}><div class="t"><b class="nm">${NS.esc(x.n)}</b><div class="s">im Rezept ${NS.nf(Math.round(x.pc*100)/100,2)} %${x.i?'':' · nicht im Lager'}</div></div>${x.i?'<span class="lnk">Eintragen</span>':''}</div>`).join('')}</div>`;
h+=`<div class="hint" style="margin:10px 0 30px">Geprüft wird der Anteil an der Gesamtmenge des Rezepts gegen den Bereich, den du am Rohstoff eingetragen hast. Die App enthält keine eigenen Grenzwerte.</div>`;
m.innerHTML=h;try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}}
function dosList(){const X=NS.RCH.dos,q=NS.FOLD(X.q||'');const l=NS.rzAll().slice().sort((a,b)=>NS.FOLD(NS.rzCurV(a).d.name)<NS.FOLD(NS.rzCurV(b).d.name)?-1:1).filter(r=>!q||NS.FOLD(NS.rzCurV(r).d.name).includes(q));const e=document.getElementById('doslist');if(!e)return;
e.innerHTML=l.length?`<div class="card">${l.map(r=>{const v=NS.rzCurV(r);return `<div class="row" data-click="RCH_dos_id_2" data-click-a0="${r.id}"><div class="t"><b class="nm">${NS.esc(v.d.name)}</b><div class="s">Version ${v.n} · ${NS.nf(NS.rzSum(v.d),2)} g${r.demo?' · Testrezept':''}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`}).join('')}</div>`:'<div class="s" style="padding:10px 4px">Nichts gefunden.</div>'}
function dosAct(n){const x=(window.__dos||[])[n];if(!x||!x.i)return;const r=NS.rzGet(NS.RCH.dos.id);const bad=x.st==='low'||x.st==='high';
NS.openDlg(`<h2 class="nm">${NS.esc(x.n)}</h2><div class="s" style="margin:4px 0 12px">${bad?`Im Rezept ${NS.nf(Math.round(x.pc*100)/100,2)} %, dein Bereich ${einsatzTxt(x.e)}. Was stimmt nicht: der Bereich oder die Menge im Rezept?`:x.st==='leer'?`Im Rezept ${NS.nf(Math.round(x.pc*100)/100,2)} %. Für diesen Rohstoff ist noch kein Einsatzbereich eingetragen.`:`Im Rezept ${NS.nf(Math.round(x.pc*100)/100,2)} %, dein Bereich ${einsatzTxt(x.e)}.`}</div>
<button class="dtile" data-click="dosGo" data-click-a0="${x.i.id}"><span class="ci">${NS.ic('pencil','currentColor',22)}</span><span><b>${x.st==='leer'?'Einsatzbereich eintragen':'Bereich am Rohstoff ändern'}</b><span class="s">Öffnet den Rohstoff im Bearbeiten-Modus.</span></span></button>
${r?`<button class="dtile" data-click="closeDlg_rzOpen" data-click-a0="${r.id}"><span class="ci">${NS.ic('book','currentColor',22)}</span><span><b>Rezept ansehen</b><span class="s">Menge im Rezept prüfen oder ändern.</span></span></button>`:''}`);try{if(NS.LANG!=='de')NS.trWalk(document.getElementById('dlg'))}catch(e){}}
function dosGo(id,edit){NS.closeDlg();NS.stack.push(NS.R);NS.R={name:'artikel',id,edit:!!edit};NS.draw()}

/* Katalogvorschläge: b = Beschreibung/Funktion, v = Verwendung, f = Form, d = Dichte (g/ml).
   Sie werden in den Rohstoff kopiert, wenn dessen Feld leer ist. it.fc merkt sich den kopierten Katalogwert.
   Solange das Feld noch genau diesem Wert entspricht, folgt es späteren Katalogänderungen; sobald der Nutzer etwas ändert, gilt sein Wert. */
const CATP=[['beschr','b'],['verw','v'],['form','f'],['dens','d']];
NS.CATP=CATP;
function catFillOne(it){const c=it&&it.cid&&NS.CM[it.cid];if(!c)return 0;let n=0;CATP.forEach(([x,y])=>{const cv=c[y];if(cv==null||cv===''||cv===0)return;if(y==='f'&&!NS.FORMS.includes(cv))return;const cur=it[x];const empty=x==='dens'?!(cur>0):!cur;it.fc=it.fc||{};const same=it.fc[x]!==undefined&&it.fc[x]===cur;if(empty||same){if(cur!==cv){it[x]=cv;n++}it.fc[x]=cv}});return n}
function catFill(){let n=0;NS.S.items.forEach(it=>{n+=catFillOne(it)});return n}
function catFillDens(){return catFill()}
function mk_L2(c,o){const it=NS.mk_L1.apply(this,arguments);catFillOne(it);return it}
function loadCatX_L2(){NS.loadCatX_L1.apply(this,arguments);try{if(catFill())NS.save()}catch(e){}}
const fcSame=(i,x)=>!!(i.fc&&i.fc[x]!==undefined&&i.fc[x]===i[x]);
NS.fcSame=fcSame;
const VTAG=' · Vorschlag aus dem Katalog, ungeprüft';
NS.VTAG=VTAG;
function artikel_L5(i){artikel_L4.apply(this,arguments);const box=document.getElementById('af2'),af1=document.getElementById('af1');if(!box)return;
if(NS.R.edit){const lb=document.getElementById('f_beschr'),lv=document.getElementById('f_verw');
if(lb){lb.placeholder='z. B. Emulgator für Öl-in-Wasser-Cremes';const sp=lb.closest('label').querySelector('span');if(sp)sp.textContent='Beschreibung / Funktion'+(fcSame(i,'beschr')?VTAG:'')}
if(lv){const sp=lv.closest('label').querySelector('span');if(sp&&fcSame(i,'verw'))sp.textContent+=VTAG}
if(af1&&fcSame(i,'form')){const sp=af1.querySelector('#pk_form')&&af1.querySelector('#pk_form').closest('.fld').querySelector('span');if(sp)sp.textContent='Form'+VTAG}}
else{[...box.querySelectorAll('.txt .s')].forEach(e=>{const t=e.textContent.trim();if(t==='Beschreibung')e.textContent='Beschreibung / Funktion'+(fcSame(i,'beschr')?VTAG:'');else if(t==='Verwendung / Wirkweise'&&fcSame(i,'verw'))e.textContent+=VTAG});
if(af1&&fcSame(i,'form')){const kv=[...af1.querySelectorAll('.kv')].find(k=>k.firstChild&&k.firstChild.textContent==='Form');if(kv&&kv.lastElementChild)kv.lastElementChild.insertAdjacentHTML('beforeend','<div class="s">Vorschlag aus dem Katalog, ungeprüft</div>')}}}

/* ---------- Katalog 1.3: Fettkennzahlen, Rechtshinweis, zusammengeführte Einträge ---------- */
const CIDMAP={K0194:'K0222'};
NS.CIDMAP=CIDMAP;
function cidRemap(){let n=0;(NS.S.items||[]).forEach(i=>{if(CIDMAP[i.cid]){i.cid=CIDMAP[i.cid];n++}});(NS.S.rez||[]).forEach(r=>(r.phasen||[]).forEach(p=>(p.z||[]).forEach(z=>{if(CIDMAP[z.cid]){z.cid=CIDMAP[z.cid];n++}})));return n}
function loadCatX_L3(){loadCatX_L2.apply(this,arguments);try{if(cidRemap())NS.save()}catch(e){}}
const dz=s=>String(s).replace(/(\d)\.(\d)/g,'$1,$2');
NS.dz=dz;
/* Fettkennzahlen: eigener Wert am Artikel (i.sapk, i.sapn, i.iod, i.smp) vor Katalogwert; derselbe Wert geht in die Rechner */
const FZK=[['sapk','sap_koh','Verseifungszahl (mg KOH/g)','z. B. 185–200'],['sapn','sap_naoh','NaOH-Bedarf (g je g Fett)','z. B. 0,132–0,143'],['iod','jodzahl','Jodzahl','z. B. 95–105'],['smp','schmelzpunkt','Schmelzpunkt','z. B. 61–66 °C']];
NS.FZK=FZK;
const FZKAT=['Pflanzenöl','Butter & Wachs','Ester & Emollient','Seifenrohstoff'];
NS.FZKAT=FZKAT;
function fettNum(t){if(t==null||t==='')return 0;if(typeof t==='number')return t;const m=String(t).replace(/,/g,'.').replace(/(\d)\s*-\s*(\d)/g,'$1–$2').match(/-?\d+(?:\.\d+)?/g);if(!m)return 0;const v=m.slice(0,2).map(Number);return v.length>1?(v[0]+v[1])/2:v[0]}
function fettOf(i){const c=(i&&i.cid&&NS.CM[i.cid])||{};const o={};FZK.forEach(([k,ck])=>{const own=i&&i[k]!=null&&String(i[k]).trim()!==''?String(i[k]).trim():'';const cv=c[ck]!=null&&c[ck]!==''?String(c[ck]):'';o[k]={v:own||cv,src:own?'own':cv?'cat':'',cat:cv}});
if(o.sapn.src!=='own'&&o.sapk.src==='own'){const k=fettNum(o.sapk.v);if(k>0)o.sapn={v:String(Math.round(k*0.7130)/1000).replace(/^0$/,''),src:'calc',cat:o.sapn.cat}}
o.any=FZK.some(([k])=>o[k].v!=='');o.src=o.sapk.src||o.sapn.src||o.iod.src||o.smp.src;return o}
const fz=v=>String(v).replace(/(\d)\.(\d)/g,'$1,$2');
NS.fz=fz;
function artikel_L6(i){artikel_L5.apply(this,arguments);const box=document.getElementById('af2');if(!box)return;const c=i&&i.cid&&NS.CM[i.cid]||{};const f=fettOf(i);
if(NS.R.edit){if(!(FZKAT.includes(i.kat)||f.any))return;const h=`<div class="cap" style="margin:16px 0 2px">Fettkennzahlen</div><div class="two"><label class="fld"><span>Verseifungszahl (mg KOH/g)</span><input id="f_sapk" value="${NS.esc(i.sapk||'')}" placeholder="${NS.esc(f.sapk.cat?fz(f.sapk.cat):'z. B. 185–200')}"></label><label class="fld"><span>NaOH-Bedarf (g je g Fett)</span><input id="f_sapn" value="${NS.esc(i.sapn||'')}" placeholder="${NS.esc(f.sapn.v?fz(f.sapn.v):'z. B. 0,135')}"></label></div><div class="two"><label class="fld"><span>Jodzahl</span><input id="f_iod" value="${NS.esc(i.iod||'')}" placeholder="${NS.esc(f.iod.cat?fz(f.iod.cat):'z. B. 95–105')}"></label><label class="fld"><span>Schmelzpunkt</span><input id="f_smp" value="${NS.esc(i.smp||'')}" placeholder="${NS.esc(f.smp.cat?fz(f.smp.cat):'z. B. 61–66 °C')}"></label></div><div class="hint">Wert oder Spanne (zum Beispiel 185–200). Der Rechner nimmt bei einer Spanne die Mitte. Leer lassen heißt: Richtwert aus dem Katalog. Trägst du nur die Verseifungszahl ein, rechnet die App den NaOH-Bedarf daraus.</div>`;box.insertAdjacentHTML('beforeend',h);return}
if(c.w){const w=document.createElement('div');w.id='warnbox';w.setAttribute('role','alert');w.style.cssText='background:#FBE9E7;border:1.5px solid var(--err);color:#7A1F16;border-radius:12px;padding:10px 12px;margin:0 0 12px;font-size:14px;line-height:1.4';w.innerHTML='<b>Warnhinweis</b><br>'+NS.esc(c.w);box.insertAdjacentElement('beforebegin',w)}
if(f.any){const rows=FZK.filter(([k])=>f[k].v!=='').map(([k,,l])=>`<div class="kv"><span>${l}</span><span>${NS.esc(fz(f[k].v))}${f[k].src==='own'?' <span class="s">· eigener Wert</span>':f[k].src==='calc'?' <span class="s">· berechnet</span>':''}</span></div>`).join('');const nur=FZK.every(([k])=>f[k].src!=='own');box.insertAdjacentHTML('beforeend',`<div class="txt" id="fettbox"><div class="s">Fettkennzahlen</div>${rows}${nur?'<div class="s">Richtwerte aus dem Katalog, ungeprüft</div>':'<div class="s">Eigene Werte haben Vorrang vor dem Katalog.</div>'}${c.sap_quelle&&nur?'<div class="s">'+NS.esc(c.sap_quelle)+'</div>':''}</div>`)}}
function saveArt_L4(id){const i=NS.getI(id);if(i&&document.getElementById('f_name')&&NS.val('f_name').trim()){FZK.forEach(([k])=>{const e=document.getElementById('f_'+k);if(e)i[k]=e.value.trim()})}return saveArt_L3.apply(this,arguments)}

/* ---------- Rechner Kaltverseifung (sei) ----------
   Laugenmenge = Summe(Fett g × Verseifungszahl) × (1 − Laugenunterschuss). Die Zahlen kommen aus fettOf(i), also genau die Werte der Artikelseite. */
function seiF(i){const f=fettOf(i);let n=fettNum(f.sapn.v),k=fettNum(f.sapk.v);if(!n&&k)n=k*0.7130/1000;if(!k&&n)k=n/0.7130*1000;return {n,k,src:f.sapk.src==='own'||f.sapn.src==='own'?'own':'cat',range:/[–-]/.test(String(f.sapn.v||f.sapk.v))}}
function seiCalc(){const X=NS.RCH.sei;const unt=Math.min(100,Math.max(0,NS.num(X.unt)||0)),fl=Math.max(0,NS.num(X.fl)||0),pur=Math.min(100,Math.max(1,NS.num(X.pur)||100)),du=Math.max(0,NS.num(X.duft)||0),amt=NS.num(X.amt)||0;
const rows=X.fats.map(z=>{const i=NS.getI(z.id);if(!i)return null;const f=seiF(i);return {z,i,f,p:NS.num(z.p)||0,b:X.base==='KOH'?f.k/1000:f.n}}).filter(Boolean);const sp=rows.reduce((a,r)=>a+r.p,0);rows.forEach(r=>r.q=sp?r.p/sp:0);
const full=rows.reduce((a,r)=>a+r.q*r.b,0);const rn=full*(1-unt/100)/(pur/100);
const gfm=!sp?0:X.mode==='masse'?amt/(1+rn+fl/100+du/100):amt;rows.forEach(r=>r.g=gfm*r.q);
const lye=g=>gfm*full*(1-g/100)/(pur/100);const ex=(X.zus||[]).reduce((a,z)=>a+(NS.num(z.g)||0),0);
return {rows,sp,gfm,need:lye(unt),full:gfm*full/(pur/100),lye,water:gfm*fl/100,duft:gfm*du/100,unt,fl,pur,du,mass:gfm*(1+rn+fl/100+du/100)+ex}}
const SEIC=(t,o,id)=>`<details ${o?'open':''} id="${id}" style="margin:0 0 12px;border-top:1px solid var(--line);padding-top:8px"><summary class="cap" style="cursor:pointer;padding:6px 0;list-style:none;display:flex;justify-content:space-between"><span>${t}</span><span style="color:var(--sub)">▾</span></summary>`;
NS.SEIC=SEIC;
function seiPage(){const X=NS.RCH.sei,m=NS.$('#main');if(!X.zus)X.zus=[];const seg=(k,l)=>`<button class="pill${X.base===k?' on':''}" style="${X.base===k?'background:var(--pri);color:var(--onpri)':''}" data-click="seiBase" data-click-a0="${k}">${l}</button>`,sg2=(k,l)=>`<button class="pill" style="${X.mode===k?'background:var(--pri);color:var(--onpri)':''}" data-click="RCH_sei_mode" data-click-a0="${k}">${l}</button>`;
m.innerHTML=NS.rumBack+`<div class="rz-t" style="font-size:1.25rem">Kaltverseifung</div>
<div style="background:#FFF4E0;border:1.5px solid var(--amb);color:var(--ambt);border-radius:12px;padding:10px 12px;margin:8px 0 12px;font-size:13.5px;line-height:1.4"><b>Sicherheit</b><br>Lauge ist ätzend. Schutzbrille, Handschuhe und lange Ärmel tragen. Immer die Lauge ins Wasser geben, nie umgekehrt, und nur in einem gut belüfteten Raum arbeiten. Das Ergebnis ist eine Rechenhilfe; die Verseifungszahlen sind Richtwerte und schwanken je Charge.</div>
${SEIC('1 · Menge und Einstellungen',1,'seis1')}<div style="display:flex;gap:8px;margin-bottom:8px">${sg2('fett','Fettmenge vorgeben')}${sg2('masse','Seifenmasse vorgeben')}</div>
<label class="fld"><span>${X.mode==='masse'?'Seifenmasse (g), Fett, Lauge, Flüssigkeit und Duft':'Fettmenge (g)'}</span><input inputmode="decimal" value="${NS.esc(X.amt||'')}" data-input="RCH_sei_amt"></label>
<div style="display:flex;gap:8px;margin:8px 0">${seg('NaOH','NaOH (feste Seife)')}${seg('KOH','KOH (weiche Seife)')}</div>
<div class="two"><label class="fld"><span>${X.base} Reinheit (%)</span><input inputmode="decimal" value="${NS.esc(X.pur)}" data-input="RCH_sei_pur"></label><label class="fld"><span>Laugenunterschuss (%)</span><input inputmode="decimal" value="${NS.esc(X.unt)}" data-input="RCH_sei_unt"></label></div>
<div class="two"><label class="fld"><span>Flüssigkeit (% der Fettmenge)</span><input inputmode="decimal" value="${NS.esc(X.fl)}" data-input="RCH_sei_fl"></label><label class="fld"><span>Duft (% der Fettmenge)</span><input inputmode="decimal" value="${NS.esc(X.duft)}" data-input="RCH_sei_duft"></label></div>
<div class="hint">Laugenunterschuss: Anteil, um den die Lauge unter der vollständigen Verseifung bleibt (früher „Überfettung“). Das Grundrezept im Buch von Neumann nutzt 10 %, 33 % Flüssigkeit und 3 % Duft. KOH wird meist nur mit etwa 90 % Reinheit geliefert.</div></details>
${SEIC('2 · Öle und Fette',1,'seis2')}<div id="seifats"></div><button class="pill" style="margin:8px 0 6px" data-click="seiAdd">+ Öl oder Fett hinzufügen</button><button class="pill" style="margin:8px 0 6px 6px" data-click="seiSug">Vorschlag aus meinem Bestand</button><div id="seisum" class="s"></div></details>
<div id="seires"></div>`;seiList();seiRes();try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}}
function seiBase(k){const X=NS.RCH.sei;X.base=k;X.pur=k==='KOH'?'90':'100';seiPage()}
function seiList(){const X=NS.RCH.sei,h=document.getElementById('seifats');if(!h)return;const c=seiCalc();h.innerHTML=c.rows.length?c.rows.map((r,n)=>`<div class="row" style="padding:6px 2px;cursor:default;align-items:center"><div class="t"><b>${NS.esc(r.i.name)}</b><div class="s">${X.base==='KOH'?'Verseifungszahl '+NS.nf(r.f.k,0)+' mg KOH/g':'NaOH-Bedarf '+NS.nf(r.f.n,3)+' g/g'}${r.f.range?' (Mitte der Spanne)':''} · ${r.f.src==='own'?'eigener Wert':'Katalog'}</div></div><input style="width:72px;text-align:right" inputmode="decimal" value="${NS.esc(String(r.z.p))}" aria-label="Prozent" data-input="RCH_sei_fats" data-input-a0="${n}"><span class="s" style="margin:0 6px">%</span><button class="ib" style="color:var(--sub)" data-click="RCH_sei_fats_2" data-click-a0="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join(''):'<div class="s">Noch keine Öle gewählt.</div>'}
const seiFl=i=>{const f=(i.form||(i.cid&&NS.CM[i.cid]&&NS.CM[i.cid].f)||'');return /^(flüssig|Öl)$/i.test(f)?'fl':f?'fest':'?'};
NS.seiFl=seiFl;
function seiRes(){const X=NS.RCH.sei,h=document.getElementById('seires');if(!h)return;const c=seiCalc();const sm=document.getElementById('seisum');if(sm)sm.innerHTML=c.rows.length?`Summe der Anteile: ${NS.nf(c.sp,1)} %${Math.abs(c.sp-100)>0.05?' · Die App rechnet auf 100 % um.':''}`:'';
if(!c.gfm){h.innerHTML='<div class="s" style="margin:8px 0">Gib eine Menge und die Anteile der Öle ein, dann erscheinen Abwiegen, Lauge und Etikett.</div>';return}
const st={};h.querySelectorAll('details').forEach(d=>st[d.id]=d.open);const L=X.base,conc=c.need+c.water>0?c.need/(c.need+c.water)*100:0;const g1=a=>NS.nf(a,1)+' g';
const grp=(k,t)=>{const r=c.rows.filter(r=>seiFl(r.i)===k);return r.length?`<div class="s" style="margin-top:6px">${t}</div>`+r.map(r=>`<div class="kv"><span>${NS.esc(r.i.name)}</span><span><b>${g1(r.g)}</b></span></div>`).join(''):''};
const lt=[];for(let u=0;u<=15;u++){const bg=u<=3?'#F8E3B8':u<=10?'#E6D8F2':'#D9E6D5';lt.push(`<div class="kv" style="background:${bg};border-radius:6px;padding:2px 8px;margin:2px 0;${u===c.unt?'outline:2px solid var(--pri)':''};cursor:pointer" data-click="RCH_sei_unt_2" data-click-a0="${u}"><span>${u} %</span><span>${g1(c.lye(u))}</span></div>`)}
const ing=[...c.rows.map(r=>[(r.i.inci||r.i.name),r.g]),['Aqua',c.water],[L==='KOH'?'Potassium Hydroxide':'Sodium Hydroxide',c.need],...(c.duft?[['Parfum',c.duft]]:[]),...X.zus.filter(z=>(NS.num(z.g)||0)>0&&z.n).map(z=>[z.n,NS.num(z.g)])].sort((a,b)=>b[1]-a[1]);
h.innerHTML=`${SEIC('3 · Abwiegen',1,'seis3')}<div class="s">Fettmenge gesamt ${g1(c.gfm)}</div>${grp('fl','Flüssige Öle')}${grp('fest','Feste Fette (zum Schmelzen)')}${grp('?','Ohne Angabe der Form')}</details>
${seiProps(c)}${SEIC('4 · Lauge anrühren',1,'seis4')}<div class="kv"><span>${L}</span><span><b>${g1(c.need)}</b></span></div><div class="kv"><span>Flüssigkeit (Wasser)</span><span><b>${g1(c.water)}</b></span></div><div class="s" style="margin-top:6px">Laugenkonzentration ${NS.nf(conc,0)} % · Laugenunterschuss ${NS.nf(c.unt,0)} %. Bei vollständiger Verseifung wären es ${g1(c.full)} ${L}. Erst das Wasser ins Gefäß, dann ${L} langsam einrühren.</div></details>
${SEIC('5 · Zusätze',1,'seis5')}${c.duft?`<div class="kv"><span>Duft</span><span><b>${g1(c.duft)}</b></span></div>`:''}${X.zus.map((z,n)=>`<div class="row" style="padding:4px 2px;cursor:default;align-items:center"><input style="flex:1;min-width:0" placeholder="Zusatz, z. B. Milchpulver" value="${NS.esc(z.n||'')}" data-input="RCH_sei_zus_2" data-input-a0="${n}"><input style="width:72px;text-align:right;margin-left:6px" inputmode="decimal" value="${NS.esc(z.g||'')}" data-input="RCH_sei_zus_3" data-input-a0="${n}"><span class="s" style="margin:0 6px">g</span><button class="ib" data-click="RCH_sei_zus_4" data-click-a0="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join('')}<button class="pill" style="margin:6px 0" data-click="RCH_sei_zus">+ Zusatz hinzufügen</button><div class="s">Seifenmasse gesamt ca. ${g1(c.mass)}</div></details>
${SEIC('Laugentabelle (Laugenunterschuss 0 bis 15 %)',0,'seis6')}<div class="s" style="margin-bottom:6px">Tippe eine Zeile an, um den Wert zu übernehmen. 0 bis 3 %: kaum Reserve, die Seife kann beim Waschen scharf wirken. 4 bis 10 %: üblicher Bereich. 11 bis 15 %: weichere Seife, die eher ranzig wird.</div>${lt.join('')}</details>
${SEIC('Inhaltsstoffe für das Etikett',0,'seis7')}<div class="s" id="seiing">${ing.map(a=>NS.esc(a[0])).join(', ')}</div><div class="s" style="margin-top:6px">Nach Menge sortiert, als Hilfe ohne Gewähr. Welche Namen für verseifte Öle üblich sind, prüfst du vor dem Druck.</div></details>
${SEIC('Notizen',0,'seis8')}<textarea style="width:100%;min-height:90px" data-input="RCH_sei_notes" placeholder="Temperaturen, Gießform, Reifezeit …">${NS.esc(X.notes||'')}</textarea></details>
<button class="btn" style="margin:8px 0 20px" data-click="seiTake">Als Rezept übernehmen</button>`;Object.keys(st).forEach(k=>{const d=document.getElementById(k);if(d)d.open=st[k]});try{if(NS.LANG!=='de')NS.trWalk(h)}catch(x){}}
function seiRes2(){/* Eingabe in Zusatzzeilen ohne Neuaufbau, damit der Cursor bleibt */const X=NS.RCH.sei;const c=seiCalc();const sm=document.querySelector('#seis5 .s:last-of-type');if(sm)sm.textContent='Seifenmasse gesamt ca. '+NS.nf(c.mass,1)+' g'}
function seiAdd(){const X=NS.RCH.sei;window.__seiq='';const draw_=()=>{const q=NS.FOLD(window.__seiq||'');const l=NS.S.items.filter(i=>!X.fats.some(z=>z.id===i.id)&&(FZKAT.includes(i.kat)||fettOf(i).any)&&(!q||NS.FOLD(i.name).includes(q))).sort((a,b)=>a.name.localeCompare(b.name,'de'));const el=document.getElementById('seipick');if(el)el.innerHTML=l.map(i=>{const f=seiF(i);return f.n?`<div class="row" style="cursor:pointer" data-click="seiPick" data-click-a0="${i.id}"><div class="t"><b>${NS.esc(i.name)}</b><div class="s">NaOH-Bedarf ${NS.nf(f.n,3)} g/g · ${f.src==='own'?'eigener Wert':'Katalog'}</div></div></div>`:`<div class="row" style="cursor:default;opacity:.55"><div class="t"><b>${NS.esc(i.name)}</b><div class="s">Keine Verseifungszahl, bitte am Artikel eintragen</div></div></div>`}).join('')||'<div class="s">Nichts gefunden.</div>'};window.__seiDraw=draw_;
NS.openDlg(`<h3 style="margin:0 0 8px">Öl oder Fett wählen</h3><div class="search"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input placeholder="Suchen" data-input="window___seiq_value"></div><div id="seipick" style="max-height:50vh;overflow:auto;margin-top:8px"></div>`);draw_();try{if(NS.LANG!=='de')NS.trWalk(document.getElementById('dlg'))}catch(x){}}
function seiPick(id){NS.RCH.sei.fats.push({id,p:''});NS.closeDlg();seiList();seiRes()}

function seiTake(){const X=NS.RCH.sei,c=seiCalc();if(!c.gfm)return;const r1=a=>Math.round(a*10)/10;const mkz=(name,g,i)=>{const m=i?{k:'i',i}:NS.rziMatch(name);return {id:NS.uid(),item:m.k==='i'?m.i.id:'',cid:m.k==='i'?(m.i.cid||''):m.k==='c'?m.c.id:'',name:m.k==='i'?m.i.name:m.k==='c'?m.c.n:name,g:r1(g)}};
const d=NS.rzEmpty();d.name='Seife ('+Math.round(c.mass)+' g)';d.zweck='Seife';d.ergibt=Math.round(c.mass);const L=X.base==='KOH'?'Kaliumhydroxid':'Natriumhydroxid';
d.phasen=[{id:NS.uid(),typ:'',name:'Fettphase',z:c.rows.map(r=>mkz(r.i.name,r.g,r.i))},{id:NS.uid(),typ:'',name:'Lauge',z:[mkz('Wasser',c.water),mkz(L,c.need)]}];
const zz=[...(c.duft?[mkz('Duft',c.duft)]:[]),...X.zus.filter(z=>z.n&&(NS.num(z.g)||0)>0).map(z=>mkz(z.n,NS.num(z.g)))];if(zz.length)d.phasen.push({id:NS.uid(),typ:'',name:'Zusätze',z:zz});
d.mod=[{id:NS.uid(),t:'hinweis',titel:'Achtung',text:'Lauge ist ätzend. Schutzbrille und Handschuhe tragen, die Lauge immer ins Wasser geben und gut lüften.',o:true}];if(X.notes&&X.notes.trim())d.mod.push({id:NS.uid(),t:'hinweis',titel:'Notizen',text:X.notes.trim(),o:true});
NS.rzPoolFix(d);NS.RE={id:null,base:0,d,dirty:true,photo:''};NS.stack.push(NS.R);NS.R={name:'reze',id:null};NS.draw();NS.toast('Als neues Rezept geöffnet. Prüfe die Mengen und speichere.')}

/* ---------- Artikelseite: Dichte, Fettkennzahlen und Seifenwerte als einklappbare Menüs am Seitenende ---------- */
/* Seifenwerte: eigener Wert am Artikel (i.rzf, i.hae, i.sfar, i.sch, i.sein) vor Katalogwert (rzf, haerte, seifenfarbe, schaum, seifeneinsatz) */
const SWK=[['rzf','rzf','Ranziditätsfaktor (RZF)','z. B. 30'],['hae','haerte','Härte','z. B. 87'],['sfar','seifenfarbe','Seifenfarbe','z. B. weiß bis cremefarben'],['sch','schaum','Schaum','z. B. cremig, stabil'],['sein','seifeneinsatz','Einsatz in Seife','z. B. bis 100 %']];
NS.SWK=SWK;
function swOf(i){const c=(i&&i.cid&&NS.CM[i.cid])||{};const o={};SWK.forEach(([k,ck])=>{const own=i&&i[k]!=null&&String(i[k]).trim()!==''?String(i[k]).trim():'';const cv=c[ck]!=null&&c[ck]!==''?String(c[ck]):'';o[k]={v:own||cv,src:own?'own':cv?'cat':'',cat:cv}});o.any=SWK.some(([k])=>o[k].v!=='');o.own=SWK.some(([k])=>o[k].src==='own');return o}
function artikel_L7(i){artikel_L6.apply(this,arguments);const box=document.getElementById('af2'),m=document.getElementById('main');if(!box||!m||!i)return;
/* lose Blöcke aus „Meine Angaben“ entfernen */
const fb=box.querySelector('#fettbox');if(fb)fb.remove();
[...box.querySelectorAll('.cap')].forEach(c=>{if(c.textContent.trim()==='Fettkennzahlen'){let n=c.nextElementSibling;while(n&&(n.classList.contains('two')||n.classList.contains('hint'))){const x=n.nextElementSibling;n.remove();n=x}c.remove()}});
const f=fettOf(i),sw=swOf(i),c=(i.cid&&NS.CM[i.cid])||{},ed=!!NS.R.edit,seife=FZKAT.includes(i.kat)||f.any||sw.any;
const tag=s=>s==='own'?' <span class="s">· eigener Wert</span>':s==='calc'?' <span class="s">· berechnet</span>':'';
const acc=(t,sm,body,open)=>`<details class="acc"${open?' open':''}><summary>${t}${sm?' <small>'+sm+'</small>':''}</summary><div class="in">${body}</div></details>`;
const parts=[];
/* Dichte */
const dn=i.dens>0?fz(String(i.dens)):'';
parts.push(acc('Dichte','g/ml',ed?`<label class="fld"><span>Dichte (g/ml)</span><input id="f_dens" inputmode="decimal" value="${NS.esc(dn)}" placeholder="z. B. 0,91"></label><div class="hint">Damit rechnet die App zwischen Gramm und Millilitern um. Leer lassen, wenn du die Dichte nicht kennst.</div>`:(dn?`<div class="kv"><span>Dichte</span><span>${NS.esc(dn)} g/ml</span></div>`:'<div class="s">Noch keine Dichte angegeben. Du kannst sie beim Bearbeiten eintragen.</div>')));
if(seife){
/* Fettkennzahlen */
if(ed)parts.push(acc('Fettkennzahlen','Verseifung',`<div class="two"><label class="fld"><span>Verseifungszahl (mg KOH/g)</span><input id="f_sapk" value="${NS.esc(i.sapk||'')}" placeholder="${NS.esc(f.sapk.cat?fz(f.sapk.cat):'z. B. 185–200')}"></label><label class="fld"><span>NaOH-Bedarf (g je g Fett)</span><input id="f_sapn" value="${NS.esc(i.sapn||'')}" placeholder="${NS.esc(f.sapn.v?fz(f.sapn.v):'z. B. 0,135')}"></label></div><div class="two"><label class="fld"><span>Jodzahl</span><input id="f_iod" value="${NS.esc(i.iod||'')}" placeholder="${NS.esc(f.iod.cat?fz(f.iod.cat):'z. B. 95–105')}"></label><label class="fld"><span>Schmelzpunkt</span><input id="f_smp" value="${NS.esc(i.smp||'')}" placeholder="${NS.esc(f.smp.cat?fz(f.smp.cat):'z. B. 61–66 °C')}"></label></div><div class="hint">Wert oder Spanne (zum Beispiel 185–200). Der Rechner nimmt bei einer Spanne die Mitte. Leer lassen heißt: Richtwert aus dem Katalog. Trägst du nur die Verseifungszahl ein, rechnet die App den NaOH-Bedarf daraus.</div>`));
else if(f.any){const nur=FZK.every(([k])=>f[k].src!=='own');parts.push(acc('Fettkennzahlen','Verseifung',`<div id="fettbox">${FZK.filter(([k])=>f[k].v!=='').map(([k,,l])=>`<div class="kv"><span>${l}</span><span>${NS.esc(fz(f[k].v))}${tag(f[k].src)}</span></div>`).join('')}${nur?'<div class="s">Richtwerte aus dem Katalog, ungeprüft</div>':'<div class="s">Eigene Werte haben Vorrang vor dem Katalog.</div>'}</div>`))}
else parts.push(acc('Fettkennzahlen','Verseifung','<div class="s">Noch keine Werte. Du kannst sie beim Bearbeiten eintragen.</div>'));
/* Seifenwerte */
if(ed)parts.push(acc('Seifenwerte','Härte, RZF, Einsatz',SWK.map(([k,,l,ph])=>`<label class="fld"><span>${l}</span><input id="f_${k}" value="${NS.esc(i[k]||'')}" placeholder="${NS.esc(sw[k].cat||ph)}"></label>`).join('')+'<div class="hint">Leer lassen heißt: Richtwert aus dem Katalog. Härte und RZF verwendet der Seifenrechner für die Eigenschaften der Seife.</div>'));
else if(sw.any){const nur=!sw.own;parts.push(acc('Seifenwerte','Härte, RZF, Einsatz',`<div id="swbox">${SWK.filter(([k])=>sw[k].v!=='').map(([k,,l])=>`<div class="kv"><span>${l}</span><span>${NS.esc(fz(sw[k].v))}${tag(sw[k].src)}</span></div>`).join('')}${nur?'<div class="s">Richtwerte aus dem Katalog, ungeprüft</div>':'<div class="s">Eigene Werte haben Vorrang vor dem Katalog.</div>'}${c.sq&&nur?'<div class="s">'+NS.esc(c.sq)+'</div>':''}</div>`))}
else parts.push(acc('Seifenwerte','Härte, RZF, Einsatz','<div class="s">Noch keine Werte. Du kannst sie beim Bearbeiten eintragen.</div>'));
}
const ds=[...m.querySelectorAll(':scope > details.acc')];const last=ds[ds.length-1];if(last)last.insertAdjacentHTML('afterend',parts.join(''))}
function saveArt_L5(id){const i=NS.getI(id);if(i&&document.getElementById('f_name')&&NS.val('f_name').trim()){const d=document.getElementById('f_dens');if(d){const n=NS.pNum(d.value);i.dens=n>0?n:0}SWK.forEach(([k])=>{const e=document.getElementById('f_'+k);if(e)i[k]=e.value.trim()})}return saveArt_L4.apply(this,arguments)}


/* ---------- Seifenrechner Teil B: Eigenschaften (Härte, RZF) und Vorschlag aus dem Bestand ---------- */
/* Methode nach Neumann: Härte und Ranziditätsfaktor je Öl, nach Anteil gewichtet und summiert. Zielwerte: Härte 80–90 (feste Seife), RZF möglichst unter 40. */
const SEIG={weiss:{t:'Weiß',h:[80,90],r:40,unt:'10',rein:[0,100]},rueck:{t:'Rückfettend (milder)',h:[65,85],r:40,unt:'12',rein:[0,10]},rein:{t:'Hohe Reinigungskraft',h:[85,100],r:60,unt:'8',rein:[25,100]}};
NS.SEIG=SEIG;
const seiFarbig=i=>{const f=swOf(i).sfar.v;return /gelb|orange|grün|rot|braun|dunkel/i.test(f||'')};
NS.seiFarbig=seiFarbig;
function seiVals(i){const w=swOf(i),f=seiF(i);return {h:w.hae.v!==''?fettNum(w.hae.v):null,r:w.rzf.v!==''?fettNum(w.rzf.v):null,k:f.k,n:f.n,cap:(()=>{const m=/bis\s*(\d+)\s*%/i.exec(w.sein.v||'');return m?+m[1]:100})()}}
function seiProps(c){if(!c.rows.length)return'';const X=NS.RCH.sei;let sh=0,hc=0,sr=0,rc=0,rein=0,tot=0;const fa=[];c.rows.forEach(r=>{const v=seiVals(r.i);tot+=r.q;if(v.h!=null){sh+=r.q*v.h;hc+=r.q}if(v.r!=null){sr+=r.q*v.r;rc+=r.q}if(v.k>=240)rein+=r.q;if(seiFarbig(r.i))fa.push(r.i.name)});
if(!hc&&!rc)return SEIC('Eigenschaften der Seife',1,'seis9')+'<div class="s">Für diese Öle sind noch keine Härte und kein RZF hinterlegt. Du kannst sie am Artikel unter „Seifenwerte“ eintragen.</div></details>';
const H=hc?sh/hc:null,Rz=rc?sr/rc:null;const hb=H==null?'':H<60?'sehr weich':H<80?'eher weich':Math.round(H)<=90?'fest, im Zielbereich':'sehr hart';const rb=Rz==null?'':Rz<=40?'gut haltbar':Rz<=70?'mäßig haltbar':'begrenzt haltbar';
const cov=Math.round(Math.min(hc,rc||hc)*100);
return SEIC('Eigenschaften der Seife',1,'seis9')+(H!=null?`<div class="kv"><span>Härte</span><span><b>${NS.nf(H,0)}</b> <span class="s">${hb}</span></span></div>`:'')+(Rz!=null?`<div class="kv"><span>Ranziditätsfaktor (RZF)</span><span><b>${NS.nf(Rz,0)}</b> <span class="s">${rb}</span></span></div>`:'')+`<div class="kv"><span>Anteil stark reinigender Fette</span><span><b>${NS.nf(rein/(tot||1)*100,0)} %</b></span></div>`+(fa.length?`<div class="kv"><span>Farbige Fette</span><span>${NS.esc(fa.join(', '))}</span></div>`:'')+(cov<100?`<div class="s">Berechnet aus den Fetten mit Angaben (${cov} % der Menge). Bei den übrigen fehlen Werte.</div>`:'')+`<div class="s" style="margin-top:6px">Richtwerte nach Neumann: Härte 80 bis 90 für feste Seife, RZF möglichst unter 40. Erfahrungswerte aus dem Buch, ohne Gewähr.${X.base==='KOH'?' <span>Die Zielwerte gelten für feste Seife (NaOH).</span>':''}</div></details>`}
function seiStock(i){if(i.unk)return null;const t=i.total||0;if(i.kind==='v')return i.dens>0?t*i.dens:null;return t}
function seiSug(){const X=NS.RCH.sei;if(!X.goal)X.goal='weiss';seiSugDraw()}
function seiSugCalc(goal){const X=NS.RCH.sei,G=SEIG[goal];const pur=Math.min(100,Math.max(1,NS.num(X.pur)||100)),fl=Math.max(0,NS.num(X.fl)||0),du=Math.max(0,NS.num(X.duft)||0),amt=NS.num(X.amt)||0,unt=NS.num(G.unt);
let pool=NS.S.items.filter(i=>(FZKAT.includes(i.kat)||fettOf(i).any)).map(i=>({i,v:seiVals(i)})).filter(o=>o.v.h!=null&&o.v.r!=null&&o.v.n>0&&o.v.k>=150&&(goal!=='weiss'||!seiFarbig(o.i)));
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
function seiSugDraw(){const X=NS.RCH.sei,goal=X.goal||'weiss';const R_=seiSugCalc(goal);
const pills=Object.keys(SEIG).map(k=>`<button class="pill" style="${goal===k?'background:var(--pri);color:var(--onpri)':''}" data-click="RCH_sei_goal" data-click-a0="${k}">${SEIG[k].t}</button>`).join(' ');
const hint={weiss:'Ohne Fette mit gelber, grüner oder brauner Seifenfarbe. Eine Faustregel, das genaue Weiß hängt von Charge und Rezept ab.',rueck:'Niedrigerer Härtebereich und höherer Laugenunterschuss (12 %), wenig stark reinigende Fette.',rein:'Mindestens 25 % stark reinigende Fette wie Kokos oder Babassu (App-Faustregel: höchstens 30 % je Fett).'}[goal];
const fmt=o=>{const sorted=o.sel.map((i,t)=>({i,p:o.pc[t]})).sort((a,b)=>b.p-a.p);return `<div style="border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:8px 0">${sorted.map(x=>`<div class="kv"><span>${NS.esc(x.i.name)}</span><span><b>${x.p} %</b></span></div>`).join('')}<div class="s" style="margin-top:4px">Härte</div> <b>${NS.nf(o.h,0)}</b> <span class="s">· RZF</span> <b>${NS.nf(o.r,0)}</b> <span class="s">· Reinigende Fette</span> <b>${NS.nf(o.rein,0)} %</b><button class="btn" style="margin-top:8px" data-click="seiSugTake" data-click-a0="${R_.list.indexOf(o)}">Übernehmen</button></div>`};
window.__seiSug=R_.list;
const body=R_.list.length?R_.list.map(fmt).join(''):'<div class="s">Für dieses Ziel finden sich in deinem Bestand zu wenig Öle und Fette mit Härte und RZF. Trage die Werte am Artikel unter „Seifenwerte“ ein.</div>';
NS.openDlg(`<h3 style="margin:0 0 8px">Vorschlag aus meinem Bestand</h3><div style="display:flex;gap:6px;flex-wrap:wrap">${pills}</div><div class="s" style="margin:8px 0">${hint}</div><div style="max-height:52vh;overflow:auto">${body}</div>${(NS.num(X.amt)||0)>0?'<div class="s">Die Vorschläge passen zur Menge aus Schritt 1 und zu deinem Bestand.</div>':'<div class="s">Gib in Schritt 1 eine Menge ein, dann prüft die App auch, ob dein Bestand reicht.</div>'}<div class="s" style="margin-top:4px">Aus ${R_.N} Fetten mit Härte und RZF im Bestand. Rechenvorschlag ohne Gewähr; prüfe Rezept und Mengen vor dem Ansatz.</div>`);try{if(NS.LANG!=='de')NS.trWalk(document.getElementById('dlg'))}catch(x){}}
function seiSugTake(n){const X=NS.RCH.sei,o=(window.__seiSug||[])[n];if(!o)return;X.fats=o.sel.map((i,t)=>({id:i.id,p:String(o.pc[t])}));X.unt=SEIG[X.goal||'weiss'].unt;NS.closeDlg();seiPage();NS.toast('Vorschlag übernommen. Du kannst die Anteile noch ändern.')}
Object.assign(NS.ACTIONS,{
  "RCH_dos_q":function(event,a){NS.RCH.dos.q=this.value;dosList()},
  "RCH_dos_id":function(event,a){NS.RCH.dos.id=null;dosPage()},
  "dosAct":function(event,a){dosAct(NS.V(a[0]))},
  "RCH_dos_id_2":function(event,a){NS.RCH.dos.id=a[0];dosPage()},
  "dosGo":function(event,a){dosGo(a[0],1)},
  "closeDlg_rzOpen":function(event,a){NS.closeDlg();NS.rzOpen(a[0])},
  "seiBase":function(event,a){seiBase(a[0])},
  "RCH_sei_mode":function(event,a){NS.RCH.sei.mode=a[0];seiPage()},
  "RCH_sei_amt":function(event,a){NS.RCH.sei.amt=this.value;seiRes()},
  "RCH_sei_pur":function(event,a){NS.RCH.sei.pur=this.value;seiRes()},
  "RCH_sei_unt":function(event,a){NS.RCH.sei.unt=this.value;seiRes()},
  "RCH_sei_fl":function(event,a){NS.RCH.sei.fl=this.value;seiRes()},
  "RCH_sei_duft":function(event,a){NS.RCH.sei.duft=this.value;seiRes()},
  "seiAdd":function(event,a){seiAdd()},
  "seiSug":function(event,a){seiSug()},
  "RCH_sei_fats":function(event,a){NS.RCH.sei.fats[NS.V(a[0])].p=this.value;seiRes()},
  "RCH_sei_fats_2":function(event,a){NS.RCH.sei.fats.splice(NS.V(a[0]),1);seiList();seiRes()},
  "RCH_sei_unt_2":function(event,a){NS.RCH.sei.unt=a[0];seiPage()},
  "RCH_sei_zus":function(event,a){NS.RCH.sei.zus.push({n:'',g:''});seiRes()},
  "RCH_sei_notes":function(event,a){NS.RCH.sei.notes=this.value},
  "seiTake":function(event,a){seiTake()},
  "RCH_sei_zus_2":function(event,a){NS.RCH.sei.zus[NS.V(a[0])].n=this.value;seiRes2()},
  "RCH_sei_zus_3":function(event,a){NS.RCH.sei.zus[NS.V(a[0])].g=this.value;seiRes2()},
  "RCH_sei_zus_4":function(event,a){NS.RCH.sei.zus.splice(NS.V(a[0]),1);seiRes()},
  "seiPick":function(event,a){seiPick(a[0])},
  "window___seiq_value":function(event,a){window.__seiq=this.value;window.__seiDraw()},
  "RCH_sei_goal":function(event,a){NS.RCH.sei.goal=a[0];seiSugDraw()},
  "seiSugTake":function(event,a){seiSugTake(NS.V(a[0]))}
});
