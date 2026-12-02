/* lager: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 7 Dateien */
import {Z} from './zustand.js';
import {CAT} from './katalog.js';
import {ACTIONS, CM, COLS, CWID, DEMO, FOLD, FZKAT, GAPS, P, Q, SKEY, SORTS, SXP, TAGS_BASE, V, WC, catFillOne, ckOpenL, dde, draw, ensureTagCols, esc, eur, fettOf, fmt, getI, hbars, ic, lager, lbody, lineM, nf, openSheet, pctT, per, priceSeries, ring, rzAltDB, rzEd, rzG, rzHave, rzName, save, score, splitMods, stat, statData, swOf, tab, tagsAll, tagsUsed, tgDraw, tiers, toast, trWalk, wMode, wPts, wasOf} from './basis.js';
import {COLX, saveArt_L6, sheetCols_L2, val} from './fach.js';
import {densOf, pick, sheetFind} from './io.js';
import {rzAltEdit, rzAltEnsure, rzAltOpen, rzAltQ, rzAltZ, rzEdit} from './rez.js';
import {go} from './ui.js';
export const xcOf=k=>{if(COLS[k])Q.xcol=k};
P.stat='<path d="M4 20V11M10 20V5M16 20v-6M22 20H2"/>';
export function watchSet(a){Z.S.watch=a.map(i=>i.id).slice(0,5);save()}
export function lineC(pts,h){if(!pts.length)return '';const w=300,pd=8;const xs=pts.map(p=>p.t),ys=pts.map(p=>p.v);let x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);if(x1===x0){x0-=864e5*15;x1+=864e5*15}if(y1===y0){y0*=.9;y1*=1.1}if(y1===y0){y0-=1;y1+=1}
const X=t=>pd+(t-x0)/(x1-x0)*(w-2*pd),Y=v=>h-pd-(v-y0)/(y1-y0)*(h-2*pd);return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="display:block"><polyline points="${pts.map(p=>X(p.t)+','+Y(p.v)).join(' ')}" fill="none" stroke="#2D5A43" stroke-width="2" stroke-linejoin="round"/>${pts.map(p=>`<circle cx="${X(p.t)}" cy="${Y(p.v)}" r="3.2" fill="#fff" stroke="#2D5A43" stroke-width="1.8"/>`).join('')}</svg>`}
export function listRows(rows){return rows.map(r=>`<div class="kv" ${r.id?`style="cursor:pointer" data-click="go_artikel" data-click-a0="${r.id}"`:''}><span>${esc(r.l)}</span><span>${r.r}</span></div>`).join('')}
export function sheetStat(k){const D=window.SD||statData();let h='';
if(k==='wert'){h=`<h2>Lagerwert</h2><div class="s">Menge × günstigster erfasster Preis. Nur Rohstoffe mit bekannter Menge und Preis.</div><div class="big" style="margin:8px 0">${eur(D.total)}</div><div class="cap">Die wertvollsten Rohstoffe</div>${listRows(D.vals.slice(0,10).map(x=>({id:x.i.id,l:x.i.name,r:eur(x.v)})))||'<div class="s">Noch keine Daten.</div>'}<div class="cap" style="margin-top:12px">Nach Kategorie</div>${hbars(D.kat.filter(x=>x.v>0).sort((a,b)=>b.v-a.v).map(x=>({l:x.k,v:x.v,t:eur(x.v)})))}`}
else if(k==='kat'){h=`<h2>Kategorien</h2>${hbars(D.kat.map(x=>({l:x.k,v:x.n,t:x.n+(x.v?' · '+eur(x.v):'')})))}`}
else if(k==='ablauf'){h=`<h2>Ablaufkalender</h2>${D.expired.length?`<div class="cap">Abgelaufen</div>${listRows(D.expired.map(i=>({id:i.id,l:i.name,r:dde(i.mhd)})))}`:''}<div class="cap" style="margin-top:12px">Demnächst</div>${listRows(D.mhdList.filter(i=>!D.expired.includes(i)).map(i=>({id:i.id,l:i.name,r:dde(i.mhd)}))).slice(0,6000)||'<div class="s">Nichts.</div>'}`}
else if(k==='preis'){const W5=D.watch||[];const md=wMode(W5.length);h=`<h2>Preisentwicklung</h2><div class="s">Verfolge bis zu 5 Rohstoffe (${W5.length} / 5). ${W5.length>1?'Mehrere Linien werden als Änderung in Prozent seit dem ersten Preis verglichen.':'Mit einem Rohstoff siehst du den Preis je 100 g/ml.'}</div>${W5.length>1?`<div style="display:flex;gap:8px;margin:10px 0"><button class="pill" style="${md==='rel'?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="S_wmode_rel">Änderung in %</button><button class="pill" style="${md==='abs'?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" data-click="S_wmode_abs">Preis in €</button></div>`:''}${W5.length?lineM(W5,W5.length>1?md:'abs',140):''}<div style="margin-top:8px">${W5.map((i,k)=>{const p=wPts(i,'abs');const f=p[0],l=p[p.length-1];return `<div style="display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)"><span style="width:12px;height:12px;border-radius:50%;background:${WC[k]};flex:none"></span><div style="flex:1;min-width:0" data-click="go_artikel" data-click-a0="${i.id}"><div style="font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(i.name)}</div><div class="s">${p.length?(p.length>1?eur(f.raw)+' → '+eur(l.raw):eur(l.raw))+' '+per({preis:1,menge:1,kind:i.kind}).u+' · '+p.length+' Preis'+(p.length>1?'e':''):'Noch kein Preis erfasst'}</div></div><button class="ib" aria-label="Entfernen" data-click="watchDel" data-click-a0="${i.id}">${ic('x','currentColor',18)}</button></div>`}).join('')||'<div class="s" style="margin-top:8px">Noch kein Rohstoff gewählt.</div>'}</div>${W5.length===1?curPrices(W5[0]):''}${W5.every(i=>priceSeries(i).length<2)&&W5.length?`<div class="hint" style="margin-top:8px">Alle Preise sind von einem Tag. Der Verlauf entsteht, sobald an einem anderen Tag ein neuer Preis eingetragen wird.</div>`:''}${W5.length<5?`<div class="btns"><button class="btn" data-click="watchAdd">Rohstoff hinzufügen</button></div>`:''}`}
else if(k==='chg'){h=`<h2>Preisänderungen</h2><div class="s" style="margin-bottom:6px">Gleiche Packungsgröße beim gleichen Lieferanten, erster gegen letzten Preis.</div>${D.chg.length?D.chg.map(c=>`<div class="kv" style="cursor:pointer" data-click="go_artikel" data-click-a0="${c.i.id}"><span>${esc(c.i.name)}<div class="s">${esc(c.lief)} · ${fmt(c.m,c.i.kind)} · ${eur(c.from)} → ${eur(c.to)}</div></span><b style="font-weight:600;color:${c.pct>0?'var(--ambt)':'var(--pri)'}">${pctT(c.pct)}</b></div>`).join(''):'<div class="s">Noch keine Änderungen erfasst.</div>'}`}
else if(k==='lief'){h=`<h2>Günstigster Lieferant</h2><div class="s">Bei wie vielen Rohstoffen ist der Lieferant der günstigste?</div>${hbars(D.lief.map(x=>({l:x.l,v:x.n})))}${D.single?`<div class="s" style="margin-top:10px">${D.single} Rohstoffe haben nur einen Lieferanten, dort gibt es keinen Vergleich.</div>`:''}`}
else if(k==='voll'){h=`<h2>Vollständigkeit</h2><div style="display:flex;justify-content:center;margin:6px 0">${ring(D.pct,110)}</div><div class="s" style="text-align:center;margin:0 0 10px">Je mehr du einträgst, desto nützlicher werden dein Lager und später dein Katalog. Ab 80 % wird der Kreis grün.</div>${D.crit.map(c=>`<div ${c.gap?`style="cursor:pointer" data-click="closeSheet_tab_lager" data-click-a0="${c.gap}"`:''}>${hbars([{l:c.l,v:c.n,t:c.n+' / '+D.nItems}])}</div>`).join('')}<div class="hint" style="margin-top:10px">Tippe eine Zeile, um die Rohstoffe mit Lücken zu sehen.</div>`}
else if(k==='einkauf'){h=`<h2>Einkauf</h2>${D.shop.length?D.shop.map(x=>{const rest=x.frei-x.sum;return `<div class="card" style="margin-top:10px;padding:12px 14px"><div style="display:flex;justify-content:space-between"><b style="font-weight:600">${x.l?esc(x.l):'Lieferant offen'}</b><b style="font-weight:600">${eur(x.sum)}</b></div><div class="s">${x.n} ${x.n===1?'Rohstoff':'Rohstoffe'}${x.miss?' · '+x.miss+' ohne Preis':''}</div>${x.l&&x.frei>0?`<div class="bar"><div style="width:${Math.min(100,x.sum/x.frei*100)}%"></div></div><div class="s" style="margin-top:6px;color:${rest>0?'var(--ambt)':'var(--pri)'}">${rest>0?'Noch '+eur(rest)+' bis versandkostenfrei':'Versandkostenfrei erreicht'}</div>`:''}</div>`}).join(''):'<div class="s">Die Einkaufsliste ist leer.</div>'}${D.low?`<div class="s" style="margin-top:10px">${D.low} Rohstoffe sind leer oder unter dem Mindestbestand.</div>`:''}<div class="btns"><button class="btn" data-click="closeSheet_tab_einkauf">Zur Einkaufsliste</button></div>`}
openSheet(h)}
export function watchDel(id){const D=statData();watchSet((D.watch||[]).filter(i=>i.id!==id));stat();sheetStat('preis')}
export function watchAdd(){sheetFind('Rohstoff wählen',null,id=>{const D=statData();const a=(D.watch||[]).slice();if(!a.some(i=>i.id===id)&&a.length<5)a.push(getI(id));watchSet(a);Z.closeSheet();stat();sheetStat('preis')})}
export function curPrices(i){const a=tiers(i).filter(b=>b.kind===i.kind).sort((x,y)=>per(x).v-per(y).v);if(!a.length)return '';return `<div class="cap" style="margin:14px 0 2px">Aktuelle Preise ${per({preis:1,menge:1,kind:i.kind}).u}</div>`+a.map(b=>`<div class="kv"><span>${esc(b.lief)} · ${fmt(b.menge,b.kind)}</span><span>${eur(per(b).v)}</span></div>`).join('')}
Object.assign(ACTIONS,{
  "sheetStat":function(event,a){sheetStat(a[0])},
  "go_artikel":function(event,a){go('artikel',a[0])},
  "S_wmode_rel":function(event,a){Z.S.wmode='rel';save();sheetStat('preis')},
  "S_wmode_abs":function(event,a){Z.S.wmode='abs';save();sheetStat('preis')},
  "watchDel":function(event,a){watchDel(a[0])},
  "watchAdd":function(event,a){watchAdd()},
  "closeSheet_tab_lager":function(event,a){Z.closeSheet();tab('lager');Q.gap=a[0];Q.view='liste';lager()},
  "closeSheet_tab_einkauf":function(event,a){Z.closeSheet();tab('einkauf')}
});
export function numMid(s){const m=String(s==null?'':s).replace(/,/g,'.').match(/\d+(?:\.\d+)?/g);if(!m)return null;const a=m.slice(0,2).map(parseFloat);return a.reduce((x,y)=>x+y,0)/a.length}
export const VW={
dens:['Dichte',i=>{const d=densOf(i);return d>0?d:null},v=>nf(v,3),-1,'Dichte'],
was:['WAS %',i=>{const w=wasOf(i);return w.v===''?null:numMid(w.v)},(v,i)=>esc(String(wasOf(i).v).slice(0,14)),-1,'WAS'],
tkl:['Tensid',i=>{const t=(i.tkl||(i.cid&&CM[i.cid]&&CM[i.cid].tensidklasse)||'').toString();return t?t.toLowerCase():null},(v)=>esc(v),1,'Tensidklasse'],
sapn:['NaOH',i=>{const f=fettOf(i).sapn.v;return f===''?null:numMid(f)},(v,i)=>esc(fettOf(i).sapn.v),1,'NaOH-Bedarf'],
sapk:['KOH',i=>{const f=fettOf(i).sapk.v;return f===''?null:numMid(f)},(v,i)=>esc(fettOf(i).sapk.v),1,'Verseifungszahl'],
iod:['Jodzahl',i=>{const f=fettOf(i).iod.v;return f===''?null:numMid(f)},(v,i)=>esc(fettOf(i).iod.v),1,'Jodzahl'],
smp:['Schmelz',i=>{const f=fettOf(i).smp.v;return f===''?null:numMid(f)},(v,i)=>esc(fettOf(i).smp.v),1,'Schmelzpunkt'],
rzf:['RZF',i=>{const f=swOf(i).rzf.v;return f===''?null:numMid(f)},(v,i)=>esc(swOf(i).rzf.v),1,'Ranziditätsfaktor'],
hae:['Härte',i=>{const f=swOf(i).hae.v;return f===''?null:numMid(f)},(v,i)=>esc(swOf(i).hae.v),-1,'Härte'],
sein:['Einsatz',i=>{const f=swOf(i).sein.v;return f===''?null:String(f).toLowerCase()},(v,i)=>esc(swOf(i).sein.v),1,'Einsatz in Seife'],
spr:['Spreit',i=>{const s=i.spr!=null&&String(i.spr).trim()!==''?i.spr:(i.cid&&CM[i.cid]&&CM[i.cid].spr);return s==null||s===''?null:(numMid(s)==null?String(s).toLowerCase():numMid(s))},(v,i)=>esc(String(i.spr||'').slice(0,12)),1,'Spreitwert']};
export const APPL={sapn:FZKAT,sapk:FZKAT,iod:FZKAT,smp:FZKAT,rzf:FZKAT,hae:FZKAT,sein:FZKAT,spr:['Pflanzenöl','Ester & Emollient'],was:['Tensid','Emulgator'],tkl:['Tensid','Emulgator']};
export const appl=(k,i)=>!APPL[k]||APPL[k].includes(i.kat);
Object.keys(VW).forEach(k=>{const [lab,key,show,dir,full]=VW[k];
COLS[k]=[lab,i=>{const v=key(i);return v==null?'':show(v,i)}];
SORTS[k]=[full,dir];SKEY[k]=key;
if(!COLX.includes(k))COLX.push(k);if(!SXP.includes(k))SXP.push(k);CWID[k]=CWID[k]||(k==='sein'||k==='was'?90:72);
GAPS['v_'+k]=['Ohne '+full,i=>appl(k,i)&&key(i)==null]});
export const VGAPS=Object.keys(VW).map(k=>'v_'+k);
export function pickGap_L2(){const own=Z.S.items;const base=Object.keys(GAPS).filter(k=>!VGAPS.includes(k)&&k!=='tg_none'&&k.indexOf('t:')!==0);
const rows=[['','Kein Filter']].concat(base.map(k=>[k,GAPS[k][0]+' ('+own.filter(GAPS[k][1]).length+')']));
rows.splice(1,0,['__t','Schlagwort …'],['tg_none','Ohne Schlagwort ('+own.filter(GAPS.tg_none[1]).length+')']);
if(Z.S.expert)rows.push(['__w','Fehlende Werte …']);
pick('Lücken finden',rows,Q.gap,v=>{if(v==='__w'){setTimeout(pickGapW,30);return}if(v==='__t'){setTimeout(pickGapT,30);return}Q.gap=v;Q.view='liste';lager()})}
export function pickGapW(){const own=Z.S.items;pick('Wert fehlt bei',VGAPS.map(k=>[k,GAPS[k][0].replace('Ohne ','')+' ('+own.filter(GAPS[k][1]).length+' ohne, '+(own.filter(i=>appl(k.slice(2),i)).length-own.filter(GAPS[k][1]).length)+' mit)']),Q.gap,v=>{Q.gap=v;Q.view='liste';const k=v.slice(2);if(COLS[k]&&!Q.xcol)Q.xcol=k;lager()})}
try{DEMO.rez.forEach(r=>{r.mod=splitMods(r.mod,r.phasen)})}catch(e){};
GAPS.tg_none=['Ohne Schlagwort',i=>!(i.tags&&i.tags.length)];
export function pickGapT(){const u=tagsUsed();const ks=Object.keys(u).sort((a,b)=>a.localeCompare(b,'de'));
if(!ks.length){toast('Noch kein Schlagwort vergeben');return}
pick('Schlagwort',ks.map(t=>[t,t+' ('+u[t]+')']),'',v=>tagGo(v))}
export function tagGo(t){const k='t:'+t;GAPS[k]=['Schlagwort: '+t,i=>(i.tags||[]).includes(t)];Q.gap=k;Q.view='liste';Q.xcol='tags';if(Z.R.id||Z.R.name!=='lager')Z.stack=[];go('lager','');lager()}
COLS.tags=['Schlagwörter',i=>esc((i.tags||[]).join(', '))];
SORTS.tags=['Schlagwörter',1];
SKEY.tags=i=>(i.tags&&i.tags.length)?i.tags.slice().sort((a,b)=>a.localeCompare(b,'de')).join(', ').toLowerCase():null;
if(!COLX.includes('tags'))COLX.push('tags');;
if(!SXP.includes('tags'))SXP.push('tags');;
CWID.tags=140;
export function tgTog(t){const a=window.__tg=window.__tg||[];const k=a.findIndex(x=>FOLD(x)===FOLD(t));if(k>=0)a.splice(k,1);else a.push(t);tgDraw()}
export function tgAdd(){const e=document.getElementById('tgnew');const t=(e.value||'').trim().replace(/[,;]+/g,' ').slice(0,30);if(!t)return;Z.S.tags=Z.S.tags||[];if(!tagsAll().some(x=>FOLD(x)===FOLD(t)))Z.S.tags.push(t);const a=window.__tg=window.__tg||[];if(!a.some(x=>FOLD(x)===FOLD(t)))a.push(t);e.value='';tgDraw()}
export function saveArt_L7(id){const i=getI(id);if(i&&document.getElementById('tgbox')&&window.__tg){i.tags=window.__tg.slice();const tg=new Set(Z.S.tags||[]);i.tags.forEach(t=>{if(!TAGS_BASE.includes(t))tg.add(t)});Z.S.tags=[...tg]}return saveArt_L6.apply(this,arguments)}
export function pickSort_L2(){pick('Sortieren nach',Object.keys(SORTS).filter(k=>k.indexOf('tag:')!==0&&(Z.S.expert||!SXP.includes(k))).map(k=>[k,SORTS[k][0]]),Q.sort,v=>{Q.sort=v;Q.dir=SORTS[v][1];xcOf(v);lbody()})}
export const CGRP=[['Bestand und Preise',['menge','preis','min','mhd','ordered','neu','chg','lief']],['Artikeldaten',['kat','form','ean','inci','verw','dens']],['Seifen- und Fettwerte',['sapn','sapk','iod','smp','rzf','hae','sein','spr']],['Tensidwerte',['was','tkl']],['Schlagwörter',['tags']]];
Z.CCO=null;
export const CCOPEN={};
export const cLab=k=>k.indexOf('tag:')===0?k.slice(4):(COLS[k]?(COLS[k][0]==='€/100'?'Preis je 100 g/ml':COLS[k][0]):k);
export function sheetColsX2(){ensureTagCols();if(!Z.CCO)Z.CCO=(Z.S.cols||['menge']).filter(k=>COLS[k]);
const grp=CGRP.map(([n,ks])=>[n,n==='Schlagwörter'?ks.concat(tagsAll().map(t=>'tag:'+t)):ks.slice()]);
openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:8px">Bis zu 8 Spalten neben dem Namen. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>
<div class="cap" style="margin:6px 0">Gewählt (${Z.CCO.length} von 8)</div><div style="border:1px solid var(--line);border-radius:12px;padding:2px 12px">${Z.CCO.length?Z.CCO.map((k,n)=>`<div style="display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${esc(cLab(k))}</span><button class="ib" aria-label="Nach oben" data-click="ccMv" data-click-a0="${n}" style="width:36px;height:36px">↑</button><button class="ib" aria-label="Nach unten" data-click="ccMv_2" data-click-a0="${n}" style="width:36px;height:36px">↓</button><button class="ib" aria-label="Entfernen" data-click="ccTog_CCO" data-click-a0="${n}" style="width:36px;height:36px">×</button></div>`).join(''):'<div class="s" style="padding:8px 0">Keine Spalte gewählt, es wird die Menge gezeigt.</div>'}</div>
<div class="cap" style="margin:14px 0 6px">Spalte hinzufügen</div>${grp.map(([n,ks])=>{const c=ks.filter(k=>Z.CCO.includes(k)).length;return `<details class="acc" ${CCOPEN[n]?'open':''} data-toggle="CCOPEN_open" data-toggle-a0="${n}"><summary>${n}${c?` <small>${c}</small>`:''}</summary><div class="in">${ks.map(k=>`<label class="chk" style="padding:7px 0;margin:0;border-bottom:1px solid var(--line)"><input type="checkbox" ${Z.CCO.includes(k)?'checked':''} data-k="${esc(k)}" data-change="ccTog_dataset_k"><span>${esc(cLab(k))}</span></label>`).join('')}</div></details>`}).join('')}
<div class="btns"><button class="btn" data-click="ccSave">Fertig</button></div>`);try{if(Z.LANG!=='de')trWalk(document.getElementById('sheet'))}catch(e){}}
export function ccTog(k){const n=Z.CCO.indexOf(k);if(n>=0)Z.CCO.splice(n,1);else{if(Z.CCO.length>=8){toast('Höchstens 8 Spalten');sheetColsX2();return}Z.CCO.push(k)}const y=(document.getElementById('sheet')||{}).scrollTop||0;sheetColsX2();const sh=document.getElementById('sheet');if(sh)sh.scrollTop=y}
export function ccMv(n,d){const m=n+d;if(m<0||m>=Z.CCO.length)return;const t=Z.CCO[n];Z.CCO[n]=Z.CCO[m];Z.CCO[m]=t;const y=(document.getElementById('sheet')||{}).scrollTop||0;sheetColsX2();const sh=document.getElementById('sheet');if(sh)sh.scrollTop=y}
export function ccSave(){Z.S.cols=Z.CCO.length?Z.CCO.slice(0,8):['menge'];Z.CCO=null;save();Z.closeSheet();lbody()}
export function sheetCols_L3(){if(Z.S.expert){Z.CCO=null;sheetColsX2()}else sheetCols_L2.apply(this,arguments)}
Object.assign(ACTIONS,{
  "tgTog_dataset_t":function(event,a){tgTog(this.dataset.t)},
  "key_Enter_preventDefault":function(event,a){if(event.key==='Enter'){event.preventDefault();tgAdd()}},
  "tgAdd":function(event,a){tgAdd()},
  "tagGo_dataset_t":function(event,a){tagGo(this.dataset.t)},
  "ccSave":function(event,a){ccSave()},
  "ccMv":function(event,a){ccMv(V(a[0]),-1)},
  "ccMv_2":function(event,a){ccMv(V(a[0]),1)},
  "ccTog_CCO":function(event,a){ccTog(Z.CCO[V(a[0])])},
  "CCOPEN_open":function(event,a){CCOPEN[a[0]]=this.open},
  "ccTog_dataset_k":function(event,a){ccTog(this.dataset.k)}
});
export function ckOpenSheet(){const l=ckOpenL().sort((a,b)=>a.name.localeCompare(b.name,'de'));
if(!l.length){Z.closeSheet();toast('Alles zugeordnet');return}
openSheet(`<h2>Noch zuzuordnen</h2><div class="s" style="margin-bottom:6px">Tippe einen Rohstoff an und wähle den passenden Katalogeintrag.</div>${l.map(i=>`<div class="row" style="padding:8px 2px" data-click="ckLinkSheet" data-click-a0="${i.id}"><div class="t"><b>${esc(i.name)}</b><div class="s">${esc(i.kat||'')} · ohne Katalog</div></div>${ic('chev','var(--sub)',16)}</div>`).join('')}`)}
export function ckLinkSheet(id){const i=getI(id);if(!i)return;const terms=i.name.toLowerCase().replace(/[()®™,]/g,' ').split(/\s+/).filter(x=>x.length>1);
const l=terms.length?CAT.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).slice(0,6).map(x=>x.c):[];
openSheet(`<h2>${esc(i.name)}</h2><div class="s">Welcher Katalogeintrag passt?</div><div class="cap" style="margin:12px 0 2px">Katalog-Treffer</div>${l.length?l.map(c=>{const used=Z.S.items.some(x=>x.cid===c.id);return `<div class="hit" ${used?'style="opacity:.55"':`data-click="ckLinkDo" data-click-a0="${i.id}" data-click-a1="${c.id}"`}><b>${esc(c.n)}</b><div class="s">Katalog · ${esc(c.k)}${used?' · schon im Lager':''}</div></div>`}).join(''):'<div class="hint" style="padding:8px 0">Kein Treffer im Katalog.</div>'}
<div class="btns col" style="margin-top:12px"><button class="btn sec" data-click="ckEigen" data-click-a0="${i.id}">Bleibt eigener Rohstoff</button><button class="btn sec" data-click="closeSheet_go_artikel" data-click-a0="${i.id}">Rohstoff öffnen und bearbeiten</button><button class="btn sec" data-click="ckOpenSheet">Zurück</button></div>`)}
export function ckLinkDo(id,cid){const i=getI(id),c=CM[cid];if(!i||!c)return;if(Z.S.items.some(x=>x.cid===cid&&x!==i)){toast('Dieser Katalogeintrag ist schon im Lager');return}
i.cid=cid;delete i.eig;if(!i.inci&&c.i)i.inci=c.i;try{catFillOne(i)}catch(e){}save();toast('Zugeordnet: '+c.n);if(ckOpenL().length)ckOpenSheet();else Z.closeSheet();draw()}
export function ckEigen(id){const i=getI(id);if(!i)return;i.eig=true;save();toast('Bleibt eigener Rohstoff');if(ckOpenL().length)ckOpenSheet();else Z.closeSheet();draw()}
Object.assign(ACTIONS,{
  "ckOpenSheet":function(event,a){ckOpenSheet()},
  "ckLinkSheet":function(event,a){ckLinkSheet(a[0])},
  "ckEigen":function(event,a){ckEigen(a[0])},
  "ckLinkDo":function(event,a){ckLinkDo(a[0],a[1])},
  "stopPropagation_go_artikel":function(event,a){event.stopPropagation();go('artikel',a[0])}
});
export function lgLegend(){const ro=(ico,t,d)=>`<div class="row" style="padding:8px 2px;align-items:flex-start"><div style="width:74px;flex:none;display:flex;justify-content:center;padding-top:2px;white-space:nowrap">${ico}</div><div class="t"><b>${t}</b><div class="s">${d}</div></div></div>`;
openSheet(`<h2>Symbole erklärt</h2><div class="cap" style="margin:6px 0 0">Bestand</div>
${ro(ic('emptyc','var(--ambt)',18),'leer','Der Bestand ist 0. Der Rohstoff ist angelegt, aber aufgebraucht.')}
${ro(ic('pie','var(--ambt)',18),'knapp','Der Bestand liegt unter der Mindestmenge.')}
${ro(ic('cart','var(--pri)',18),'auf der Einkaufsliste','Der Rohstoff steht auf deiner Einkaufsliste.')}
${ro(ic('alarm','var(--ambt)',18),'läuft ab','Das Ablaufdatum (MHD) ist bald erreicht.')}
${ro('<b>?</b>','Menge offen','Der Rohstoff ist im Lager, die Menge ist noch nicht eingetragen. Das geht mit „Bestand ändern“ oder im Regal-Check.')}
<div class="cap" style="margin:12px 0 0">Katalog</div>
${ro('<span class="badge u" style="font-size:.66rem;padding:1px 7px">ohne Katalog</span>','ohne Katalog','Der Rohstoff hat nur einen Namen und ist noch keinem Katalogeintrag zugeordnet. Ihn zuzuordnen geht im Regal-Check unter „Jetzt zuordnen“.')}
${ro('<span class="badge" style="font-size:.66rem;padding:1px 7px">eigen</span>','eigen','Eigener Rohstoff, den es nicht im Katalog gibt, zum Beispiel eine Eigenkreation.')}
${ro('<span class="s">kein Tag</span>','mit Katalog verknüpft','Der Rohstoff ist ein angelegter Artikel mit Katalogdaten wie INCI und Kategorie.')}
<div class="hint" style="margin-top:8px">Zutaten in einem Rezept, die nicht im Lager sind, stehen dort nur als Text und zeigen „fehlt“, bis du den Rohstoff anlegst.</div>
<div class="btns"><button class="btn" data-click="closeSheet">Schließen</button></div>`)}
Object.assign(ACTIONS,{
  "lgLegend":function(event,a){lgLegend();return false}
});
{const st=document.createElement('style');st.textContent=`.ralt{display:block;font-size:.74rem;font-weight:600;color:#C2570C;margin-top:2px}.ralt.sw{font-weight:400}.ralt u{text-decoration:underline}
.ra-r small{display:block;color:var(--sub);font-size:.78rem;margin-top:2px}.ra-w{color:#C2570C;font-size:.82rem;margin-top:6px}`;document.head.appendChild(st)};
Z.RZAV=false;
Z.RZALTBK='';
export function rzAltDel(kq,x){const e=rzAltDB()[decodeURIComponent(kq)];if(!e)return;e.zu.splice(x,1);e.ed=1;save();rzAltEdit(kq)}
export function rzAltPick(kq){openSheet(`<h2>Alternative hinzufügen</h2><label class="fld"><span>Rohstoff suchen</span><input id="raq" autocomplete="off" data-input="rzAltPickList" data-input-a0="${kq}" placeholder="Name"></label><div id="ral"></div>`);rzAltPickList(kq);setTimeout(()=>{const e=document.getElementById('raq');if(e)e.focus()},60)}
export function rzAltPickList(kq){const q=FOLD(val('raq'));const own=Z.S.items.filter(i=>!q||FOLD(i.name).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,30);const have=new Set(own.map(i=>FOLD(i.name)));
const cat=q?CAT.filter(c=>FOLD(c.n).includes(q)&&!have.has(FOLD(c.n))).slice(0,10):[];const t=val('raq').trim();
const row=(n,s)=>`<div class="row" data-click="rzAltAdd_decodeURIComponent" data-click-a0="${kq}" data-click-a1="${encodeURIComponent(n)}"><div class="t"><b class="nm">${esc(n)}</b>${s?`<div class="s">${s}</div>`:''}</div></div>`;
const el=document.getElementById('ral');if(el)el.innerHTML=own.map(i=>row(i.name,'im Lager')).join('')+cat.map(c=>row(c.n,'Katalog')).join('')+(t&&!have.has(FOLD(t))?row(t,'Eigenen Namen verwenden'):'')}
export function rzAltAdd(kq,n){const e=rzAltDB()[decodeURIComponent(kq)];if(!e)return;e.zu=e.zu||[];if(!e.zu.some(x=>FOLD(String(x).split('|')[0])===FOLD(n)))e.zu.push(n);e.ed=1;save();rzAltEdit(kq)}
export function rzAltAsk(pi,zi,id){const z=rzAltZ(pi,zi);const i=getI(id);if(!i)return;const h=rzHave({item:i.id});const low=h.k==='ok'&&z.g>0&&h.g<z.g;
openSheet(`<h2>Ersetzen?</h2><div class="nm" style="margin:6px 0"><b>${esc(rzName(z))}</b> wird durch <b>${esc(i.name)}</b> ersetzt.</div><div class="s">Die Menge bleibt ${z.g>0?rzG(z.g)+' g':'unverändert'}. ${Z.RZAV?'Das Rezept öffnet sich dafür im Editor. Gespeichert wird erst, wenn du es als neue Version speicherst, bis dahin bleibt alles wie es ist.':'Du kannst den Tausch im Editor mit „Zurück“ rückgängig machen. Gespeichert wird erst, wenn du das Rezept speicherst.'}</div>${low?`<div class="ra-w">Im Lager sind nur ${rzG(h.g)} g.</div>`:''}
<div class="btns" style="margin-top:14px"><button class="btn" data-click="rzAltDo" data-click-a0="${pi}" data-click-a1="${zi}" data-click-a2="${id}">Ersetzen</button><button class="btn sec" data-click="rzAltOpen" data-click-a0="${pi}" data-click-a1="${zi}">Zurück</button></div>`)}
export function rzAltDo(pi,zi,id){let z;const i=getI(id);if(!i)return;if(Z.RZAV){const zid=rzAltZ(pi,zi).id,rid=Z.RC.id,vn=Z.RC.ver;Z.RZAV=false;Z.closeSheet();rzEdit(rid,vn);Z.RE.d.phasen.forEach((p,qi)=>p.z.forEach((x,xi)=>{if(x.id===zid){pi=qi;zi=xi}}));z=Z.RE.d.phasen[pi].z[zi];toast('Rezept im Editor geöffnet. Prüfe den Tausch und speichere.')}else z=Z.RE.d.phasen[pi].z[zi];z.sw={von:rzName(z),item:z.item||'',cid:z.cid||'',name:z.name||''};z.item=i.id;z.cid=i.cid||'';z.name=i.name;Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzAltUndo(pi,zi){const z=Z.RE.d.phasen[pi].z[zi];if(!z.sw)return;z.item=z.sw.item;z.cid=z.sw.cid;z.name=z.sw.name;delete z.sw;Z.RE.dirty=true;rzEd()}
Object.assign(ACTIONS,{
  "rzAltDel":function(event,a){rzAltDel(a[0],V(a[1]))},
  "rzAltPick":function(event,a){rzAltPick(a[0])},
  "rzAltPickList":function(event,a){rzAltPickList(a[0])},
  "rzAltAdd_decodeURIComponent":function(event,a){rzAltAdd(a[0],decodeURIComponent(a[1]))},
  "stopPropagation_rzAltUndo":function(event,a){event.stopPropagation();rzAltUndo(V(a[0]),V(a[1]))},
  "stopPropagation_RZAV_rzAltOpen":function(event,a){event.stopPropagation();Z.RZAV=false;rzAltOpen(V(a[0]),V(a[1]))},
  "rzAltAsk":function(event,a){rzAltAsk(V(a[0]),V(a[1]),a[2])},
  "rzAltEdit_rzAltOpen":function(event,a){rzAltEdit(a[0],'rzAltOpen('+a[1]+','+a[2]+')')},
  "rzAltDo":function(event,a){rzAltDo(V(a[0]),V(a[1]),a[2])},
  "rzAltOpen":function(event,a){rzAltOpen(V(a[0]),V(a[1]))},
  "stopPropagation_RZAV_rzAltOpen_2":function(event,a){event.stopPropagation();Z.RZAV=true;rzAltOpen(V(a[0]),V(a[1]))}
});
Object.assign(ACTIONS,{
  "rzAltEdit_rzAltQ_rzAltEnsure":function(event,a){rzAltEdit(rzAltQ(rzAltEnsure(V(a[0]))),'closeSheet()')}
});
