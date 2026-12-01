import {NS} from './ns.js';
NS.numMid=numMid;NS.densOf=densOf;NS.pickGap_L2=pickGap_L2;NS.pickGapW=pickGapW;NS.viewCols_L2=viewCols_L2;NS.stepParts=stepParts;NS.stepPhase=stepPhase;NS.splitMods=splitMods;NS.rzMigSteps=rzMigSteps;NS.load_L2=load_L2;NS.rzParse_L3=rzParse_L3;NS.fldHead=fldHead;NS.artikel_L9=artikel_L9;NS.pickGapT=pickGapT;NS.tagGo=tagGo;NS.fields_L2=fields_L2;NS.tgDraw=tgDraw;NS.tgTog=tgTog;NS.tgAdd=tgAdd;NS.artikel_L10=artikel_L10;NS.saveArt_L7=saveArt_L7;NS.artikel_L11=artikel_L11;NS.ensureTagCols=ensureTagCols;NS.lbody_L2=lbody_L2;NS.pickSort_L2=pickSort_L2;NS.sheetColsX2=sheetColsX2;NS.ccTog=ccTog;NS.ccMv=ccMv;NS.ccSave=ccSave;NS.sheetCols_L3=sheetCols_L3;
/* ---------- Neue Werte als Spalten, Sortierung und Lückenfinder im Lager ---------- */
function numMid(s){const m=String(s==null?'':s).replace(/,/g,'.').match(/\d+(?:\.\d+)?/g);if(!m)return null;const a=m.slice(0,2).map(parseFloat);return a.reduce((x,y)=>x+y,0)/a.length}
function densOf(i){if(i&&i.dens>0)return i.dens;const c=i&&i.cid&&NS.CM[i.cid];return c&&c.d>0?c.d:0}
const VW={
dens:['Dichte',i=>{const d=densOf(i);return d>0?d:null},v=>NS.nf(v,3),-1,'Dichte'],
was:['WAS %',i=>{const w=NS.wasOf(i);return w.v===''?null:numMid(w.v)},(v,i)=>NS.esc(String(NS.wasOf(i).v).slice(0,14)),-1,'WAS'],
tkl:['Tensid',i=>{const t=(i.tkl||(i.cid&&NS.CM[i.cid]&&NS.CM[i.cid].tensidklasse)||'').toString();return t?t.toLowerCase():null},(v)=>NS.esc(v),1,'Tensidklasse'],
sapn:['NaOH',i=>{const f=NS.fettOf(i).sapn.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.fettOf(i).sapn.v),1,'NaOH-Bedarf'],
sapk:['KOH',i=>{const f=NS.fettOf(i).sapk.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.fettOf(i).sapk.v),1,'Verseifungszahl'],
iod:['Jodzahl',i=>{const f=NS.fettOf(i).iod.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.fettOf(i).iod.v),1,'Jodzahl'],
smp:['Schmelz',i=>{const f=NS.fettOf(i).smp.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.fettOf(i).smp.v),1,'Schmelzpunkt'],
rzf:['RZF',i=>{const f=NS.swOf(i).rzf.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.swOf(i).rzf.v),1,'Ranziditätsfaktor'],
hae:['Härte',i=>{const f=NS.swOf(i).hae.v;return f===''?null:numMid(f)},(v,i)=>NS.esc(NS.swOf(i).hae.v),-1,'Härte'],
sein:['Einsatz',i=>{const f=NS.swOf(i).sein.v;return f===''?null:String(f).toLowerCase()},(v,i)=>NS.esc(NS.swOf(i).sein.v),1,'Einsatz in Seife'],
spr:['Spreit',i=>{const s=i.spr!=null&&String(i.spr).trim()!==''?i.spr:(i.cid&&NS.CM[i.cid]&&NS.CM[i.cid].spr);return s==null||s===''?null:(numMid(s)==null?String(s).toLowerCase():numMid(s))},(v,i)=>NS.esc(String(i.spr||'').slice(0,12)),1,'Spreitwert']};
NS.VW=VW;
/* Ausschlussregeln: Lücken zählen nur bei Rohstoffen, für die der Wert überhaupt sinnvoll ist */
const APPL={sapn:NS.FZKAT,sapk:NS.FZKAT,iod:NS.FZKAT,smp:NS.FZKAT,rzf:NS.FZKAT,hae:NS.FZKAT,sein:NS.FZKAT,spr:['Pflanzenöl','Ester & Emollient'],was:['Tensid','Emulgator'],tkl:['Tensid','Emulgator']};
NS.APPL=APPL;
const appl=(k,i)=>!APPL[k]||APPL[k].includes(i.kat);
NS.appl=appl;
Object.keys(VW).forEach(k=>{const [lab,key,show,dir,full]=VW[k];
NS.COLS[k]=[lab,i=>{const v=key(i);return v==null?'':show(v,i)}];
NS.SORTS[k]=[full,dir];NS.SKEY[k]=key;
if(!NS.COLX.includes(k))NS.COLX.push(k);if(!NS.SXP.includes(k))NS.SXP.push(k);NS.CWID[k]=NS.CWID[k]||(k==='sein'||k==='was'?90:72);
NS.GAPS['v_'+k]=['Ohne '+full,i=>appl(k,i)&&key(i)==null]});
const VGAPS=Object.keys(VW).map(k=>'v_'+k);
NS.VGAPS=VGAPS;
/* Lückenfinder: Werte-Lücken nur im Expertenmodus, mit Anzahl (so sieht man sofort, wie viele Rohstoffe schon einen Wert haben) */
function pickGap_L2(){const own=NS.S.items;const base=Object.keys(NS.GAPS).filter(k=>!VGAPS.includes(k)&&k!=='tg_none'&&k.indexOf('t:')!==0);
const rows=[['','Kein Filter']].concat(base.map(k=>[k,NS.GAPS[k][0]+' ('+own.filter(NS.GAPS[k][1]).length+')']));
rows.splice(1,0,['__t','Schlagwort …'],['tg_none','Ohne Schlagwort ('+own.filter(NS.GAPS.tg_none[1]).length+')']);
if(NS.S.expert)rows.push(['__w','Fehlende Werte …']);
NS.pick('Lücken finden',rows,NS.Q.gap,v=>{if(v==='__w'){setTimeout(pickGapW,30);return}if(v==='__t'){setTimeout(pickGapT,30);return}NS.Q.gap=v;NS.Q.view='liste';NS.lager()})}
function pickGapW(){const own=NS.S.items;NS.pick('Wert fehlt bei',VGAPS.map(k=>[k,NS.GAPS[k][0].replace('Ohne ','')+' ('+own.filter(NS.GAPS[k][1]).length+' ohne, '+(own.filter(i=>appl(k.slice(2),i)).length-own.filter(NS.GAPS[k][1]).length)+' mit)']),NS.Q.gap,v=>{NS.Q.gap=v;NS.Q.view='liste';const k=v.slice(2);if(NS.COLS[k]&&!NS.Q.xcol)NS.Q.xcol=k;NS.lager()})}
/* Gap-Spalte automatisch einblenden, wenn nach einem Wert gefiltert wird */
function viewCols_L2(){const r=NS.viewCols_L1.apply(this,arguments);if(NS.S.expert&&NS.Q.gap&&NS.Q.gap.startsWith('v_')){const k=NS.Q.gap.slice(2);if(NS.COLS[k]&&!r.includes(k)){if(r.length>=8)r.pop();r.push(k)}}return r}

/* ---------- Rezepte: Ablauf in einzelne Arbeitsschritte aufteilen (je Schritt ein Modul), Phase wenn erkennbar ---------- */
function stepParts(text){const t=String(text||'').replace(/\r/g,'').trim();if(!t)return [];
const re=/(?:^|[\s])(\d{1,2})\s*[.)]\s+(?=\S)/g;const hits=[];let m;while((m=re.exec(t))){hits.push({n:+m[1],i:m.index+(m[0].length-m[0].trimStart().length),e:re.lastIndex})}
let want=1;const lead=hits.length&&hits[0].n===2&&hits[0].i>2;if(lead)want=2;const seq=[];for(const h of hits){if(h.n===want){seq.push(h);want++}}
if(lead&&seq.length>=1){const o=[t.slice(0,seq[0].i).trim().replace(/[\s;]+$/,'')].concat(seq.map((h,k)=>t.slice(h.e,k+1<seq.length?seq[k+1].i:t.length).trim().replace(/[\s;]+$/,'')));return o.filter(Boolean)}
if(seq.length>=2&&seq[0].n===1){const pre=t.slice(0,seq[0].i).trim();const out=seq.map((h,k)=>t.slice(h.e,k+1<seq.length?seq[k+1].i:t.length).trim().replace(/[\s;]+$/,'')).filter(Boolean);if(pre&&out.length)out[0]=out[0];return out}
const ls=t.split('\n').map(x=>x.replace(/^\s*(?:schritt\s*)?\d{0,2}\s*[.)\-:•*·–]?\s*/i,'').trim()).filter(Boolean);return ls.length>=2?ls:[t]}
const PHK=[[/wasser/i,/wasser|aqua|hydro/i],[/öl|oel|fett|butter|wachs/i,/öl|oel|fett|butter|wachs|schmelz/i],[/wirkstoff|konservier|duft|abk(ü|ue)hl|zusatz/i,/wirkstoff|konservier|duft|abk(ü|ue)hl|zusatz/i]];
NS.PHK=PHK;
function stepPhase(text,phasen){if(!phasen||phasen.length<2)return '';const t=String(text);
const ex=/phase\s*([a-d])\b/i.exec(t);if(ex){const p=phasen.find(p=>p.typ===ex[1].toUpperCase());if(p)return p.name}
const hit=phasen.filter(p=>{const nm=p.name||'';return PHK.some(([a,b])=>a.test(nm)&&b.test(t))});return hit.length===1?hit[0].name:''}
function splitMods(mod,phasen){const out=[];(mod||[]).forEach(m=>{if(m&&(m.t==='schritt'||m.t==='notiz')&&!m.split){const ps=stepParts(m.text);if(m.t==='schritt'&&(ps.length>1||m.titel==='Herstellung')){const gen=!m.titel||/^(herstellung|ablauf|zubereitung|arbeitsschritt)$/i.test(m.titel);ps.forEach(tx=>{const ph=stepPhase(tx,phasen);out.push(Object.assign({},m,{id:NS.uid(),titel:ph||(gen?'':m.titel),text:tx,split:1}))});return}}
out.push(m)});return out}
try{NS.DEMO.rez.forEach(r=>{r.mod=splitMods(r.mod,r.phasen)})}catch(e){}
function rzMigSteps(){if(!NS.S||NS.S.migSteps||!Array.isArray(NS.S.rez))return;let n=0;NS.S.rez.filter(r=>r.demo).forEach(r=>(r.vers||[]).forEach(v=>{if(v.d&&Array.isArray(v.d.mod)){const a=v.d.mod.length;v.d.mod=splitMods(v.d.mod,v.d.phasen);n+=v.d.mod.length-a}}));NS.S.migSteps=1;if(n)NS.save()}
async function load_L2(){const r=await NS.load_L1.apply(this,arguments);try{rzMigSteps()}catch(e){}return r}
function rzParse_L3(){const r=NS.rzParse_L2.apply(this,arguments);try{if(r&&r.d)r.d.mod=splitMods(r.d.mod,r.d.phasen)}catch(e){}return r}

/* ---------- Artikelseite: Überschriften der Freitextfelder hierarchisch klar, Hilfetext immer in zweiter Zeile ---------- */
function fldHead(el,bold){if(!el||el.dataset.fh)return;const t=el.textContent.trim();const k=t.indexOf(' · ');const ti=k<0?t:t.slice(0,k),hi=k<0?'':t.slice(k+3);
el.dataset.fh=1;el.innerHTML=`<span style="display:block;font-size:.74rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--ink,inherit)">${NS.esc(ti)}</span>${hi?`<span style="display:block;font-size:.78rem;font-weight:400;text-transform:none;letter-spacing:0;color:var(--sub);margin-top:2px">${NS.esc(hi)}</span>`:''}`}
function artikel_L9(i){NS.artikel_L8.apply(this,arguments);try{
if(NS.R.edit){['f_beschr','f_verw','f_notiz'].forEach(id=>{const e=document.getElementById(id);const l=e&&e.closest('label');const sp=l&&l.querySelector('span');if(sp)fldHead(sp)})}
else{document.querySelectorAll('#af2 .txt').forEach(b=>{const s=b.querySelector(':scope > .s');if(!s)return;const t=s.textContent.trim();if(!/^(Beschreibung|Verwendung|Notiz)/.test(t))return;fldHead(s);s.style.marginBottom='4px';if(/^Notiz/.test(t))b.style.fontWeight='600'})}
if(NS.LANG!=='de')NS.trWalk(document.getElementById('main')||document.body)}catch(e){}}

/* ---------- Schlagwörter (Tags) ---------- */
const TAGS_BASE=['Favorit','Bio','Vegan','Nachbestellen','Aufbrauchen','Testen','Seife','Creme','Lotion','Lippenpflege','Haarpflege','Gesichtspflege','Körperpflege','Duschgel','Shampoo','Deo','Badezusatz','Peeling','Geschenk','Sommer','Winter'];
NS.TAGS_BASE=TAGS_BASE;
NS.GAPS.tg_none=['Ohne Schlagwort',i=>!(i.tags&&i.tags.length)];
const tagsUsed=()=>{const m={};NS.S.items.forEach(i=>(i.tags||[]).forEach(t=>m[t]=(m[t]||0)+1));return m};
NS.tagsUsed=tagsUsed;
const tagsAll=()=>{const u=tagsUsed();const seen=new Set();return TAGS_BASE.concat(NS.S.tags||[],Object.keys(u)).filter(t=>t&&!seen.has(NS.FOLD(t))&&seen.add(NS.FOLD(t)))};
NS.tagsAll=tagsAll;
function pickGapT(){const u=tagsUsed();const ks=Object.keys(u).sort((a,b)=>a.localeCompare(b,'de'));
if(!ks.length){NS.toast('Noch kein Schlagwort vergeben');return}
NS.pick('Schlagwort',ks.map(t=>[t,t+' ('+u[t]+')']),'',v=>tagGo(v))}
function tagGo(t){const k='t:'+t;NS.GAPS[k]=['Schlagwort: '+t,i=>(i.tags||[]).includes(t)];NS.Q.gap=k;NS.Q.view='liste';NS.Q.xcol='tags';if(NS.R.id||NS.R.name!=='lager')NS.stack=[];NS.go('lager','');NS.lager()}
NS.COLS.tags=['Schlagwörter',i=>NS.esc((i.tags||[]).join(', '))];NS.SORTS.tags=['Schlagwörter',1];NS.SKEY.tags=i=>(i.tags&&i.tags.length)?i.tags.slice().sort((a,b)=>a.localeCompare(b,'de')).join(', ').toLowerCase():null;
if(!NS.COLX.includes('tags'))NS.COLX.push('tags');if(!NS.SXP.includes('tags'))NS.SXP.push('tags');NS.CWID.tags=140;
function fields_L2(i){const f=NS.fields_L1.apply(this,arguments);f.a=(f.a||'')+' '+((i&&i.tags)||[]).join(' ');return f}
function tgDraw(){const e=document.getElementById('tgchips');if(!e)return;const on=new Set((window.__tg||[]).map(NS.FOLD));
e.innerHTML=tagsAll().concat((window.__tg||[]).filter(t=>!tagsAll().some(x=>NS.FOLD(x)===NS.FOLD(t)))).map(t=>{const a=on.has(NS.FOLD(t));return `<button type="button" class="pill" style="${a?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" aria-pressed="${a}" data-t="${NS.esc(t)}" data-click="tgTog_dataset_t">${NS.esc(t)}</button>`}).join('');try{if(NS.LANG!=='de')NS.trWalk(e)}catch(x){}}
function tgTog(t){const a=window.__tg=window.__tg||[];const k=a.findIndex(x=>NS.FOLD(x)===NS.FOLD(t));if(k>=0)a.splice(k,1);else a.push(t);tgDraw()}
function tgAdd(){const e=document.getElementById('tgnew');const t=(e.value||'').trim().replace(/[,;]+/g,' ').slice(0,30);if(!t)return;NS.S.tags=NS.S.tags||[];if(!tagsAll().some(x=>NS.FOLD(x)===NS.FOLD(t)))NS.S.tags.push(t);const a=window.__tg=window.__tg||[];if(!a.some(x=>NS.FOLD(x)===NS.FOLD(t)))a.push(t);e.value='';tgDraw()}
function artikel_L10(i){artikel_L9.apply(this,arguments);try{
if(NS.R.edit){const n=document.getElementById('f_notiz');const l=n&&n.closest('label');if(l&&!document.getElementById('tgbox')){window.__tg=(i.tags||[]).slice();
l.insertAdjacentHTML('afterend',`<div id="tgbox" class="fld"><span><span style="display:block;font-size:.74rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase">Schlagwörter</span><span style="display:block;font-size:.78rem;color:var(--sub);margin-top:2px">Zum Sortieren, Filtern und Suchen. Antippen zum Setzen.</span></span><div id="tgchips" style="display:flex;flex-wrap:wrap;gap:8px;margin:8px 0"></div><div style="display:flex;gap:8px"><input id="tgnew" placeholder="Eigenes Schlagwort" maxlength="30" data-keydown="key_Enter_preventDefault"><button type="button" class="pill" data-click="tgAdd">Hinzufügen</button></div></div>`);tgDraw()}}
else if(i.tags&&i.tags.length){const box=document.getElementById('af2');if(box&&!document.getElementById('tgview')){box.insertAdjacentHTML('beforeend',`<div id="tgview" class="txt" style="margin-top:10px"><div class="s"><span style="display:block;font-size:.74rem;font-weight:700;letter-spacing:.07em;text-transform:uppercase">Schlagwörter</span></div><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">${i.tags.map(t=>`<button type="button" class="pill" data-t="${NS.esc(t)}" data-click="tagGo_dataset_t">${NS.esc(t)}</button>`).join('')}</div></div>`)}}
if(NS.LANG!=='de')NS.trWalk(document.getElementById('main')||document.body)}catch(e){}}
function saveArt_L7(id){const i=NS.getI(id);if(i&&document.getElementById('tgbox')&&window.__tg){i.tags=window.__tg.slice();const tg=new Set(NS.S.tags||[]);i.tags.forEach(t=>{if(!TAGS_BASE.includes(t))tg.add(t)});NS.S.tags=[...tg]}return NS.saveArt_L6.apply(this,arguments)}

/* ---------- Form: kein Katalog-Hinweis mehr (Bestätigungsstatus wird nicht gepflegt) ---------- */
function artikel_L11(i){artikel_L10.apply(this,arguments);try{
const sp=document.getElementById('pk_form')&&document.getElementById('pk_form').closest('.fld')&&document.getElementById('pk_form').closest('.fld').querySelector('span');if(sp&&sp.textContent.indexOf(' · ')>0)sp.textContent='Form';
const af1=document.getElementById('af1');if(af1)[...af1.querySelectorAll('.kv .s')].forEach(e=>{if(e.textContent.trim()==='Vorschlag aus dem Katalog, ungeprüft')e.remove()})}catch(e){}}

/* ---------- Spalten-Menü: gewählte Spalten oben (Reihenfolge), Gruppen darunter einklappbar, Schlagwörter als Spalten ---------- */
function ensureTagCols(){tagsAll().forEach(t=>{const k='tag:'+t;if(NS.COLS[k])return;NS.COLS[k]=[t,i=>(i.tags||[]).includes(t)?NS.ic('check','var(--pri)',16):''];NS.SORTS[k]=[t,-1];NS.SKEY[k]=i=>(i.tags||[]).includes(t)?1:null;NS.CWID[k]=72;if(!NS.SXP.includes(k))NS.SXP.push(k)})}
function lbody_L2(){try{ensureTagCols()}catch(e){}return NS.lbody_L1.apply(this,arguments)}
function pickSort_L2(){NS.pick('Sortieren nach',Object.keys(NS.SORTS).filter(k=>k.indexOf('tag:')!==0&&(NS.S.expert||!NS.SXP.includes(k))).map(k=>[k,NS.SORTS[k][0]]),NS.Q.sort,v=>{NS.Q.sort=v;NS.Q.dir=NS.SORTS[v][1];NS.xcOf(v);NS.lbody()})}
const CGRP=[['Bestand und Preise',['menge','preis','min','mhd','ordered','neu','chg','lief']],['Artikeldaten',['kat','form','ean','inci','verw','dens']],['Seifen- und Fettwerte',['sapn','sapk','iod','smp','rzf','hae','sein','spr']],['Tensidwerte',['was','tkl']],['Schlagwörter',['tags']]];
NS.CGRP=CGRP;
NS.CCO=null,NS.CCOPEN={};
const cLab=k=>k.indexOf('tag:')===0?k.slice(4):(NS.COLS[k]?(NS.COLS[k][0]==='€/100'?'Preis je 100 g/ml':NS.COLS[k][0]):k);
NS.cLab=cLab;
function sheetColsX2(){ensureTagCols();if(!NS.CCO)NS.CCO=(NS.S.cols||['menge']).filter(k=>NS.COLS[k]);
const grp=CGRP.map(([n,ks])=>[n,n==='Schlagwörter'?ks.concat(tagsAll().map(t=>'tag:'+t)):ks.slice()]);
NS.openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:8px">Bis zu 8 Spalten neben dem Namen. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>
<div class="cap" style="margin:6px 0">Gewählt (${NS.CCO.length} von 8)</div><div style="border:1px solid var(--line);border-radius:12px;padding:2px 12px">${NS.CCO.length?NS.CCO.map((k,n)=>`<div style="display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid var(--line)"><span style="flex:1">${NS.esc(cLab(k))}</span><button class="ib" aria-label="Nach oben" data-click="ccMv" data-click-a0="${n}" style="width:36px;height:36px">↑</button><button class="ib" aria-label="Nach unten" data-click="ccMv_2" data-click-a0="${n}" style="width:36px;height:36px">↓</button><button class="ib" aria-label="Entfernen" data-click="ccTog_CCO" data-click-a0="${n}" style="width:36px;height:36px">×</button></div>`).join(''):'<div class="s" style="padding:8px 0">Keine Spalte gewählt, es wird die Menge gezeigt.</div>'}</div>
<div class="cap" style="margin:14px 0 6px">Spalte hinzufügen</div>${grp.map(([n,ks])=>{const c=ks.filter(k=>NS.CCO.includes(k)).length;return `<details class="acc" ${NS.CCOPEN[n]?'open':''} data-toggle="CCOPEN_open" data-toggle-a0="${n}"><summary>${n}${c?` <small>${c}</small>`:''}</summary><div class="in">${ks.map(k=>`<label class="chk" style="padding:7px 0;margin:0;border-bottom:1px solid var(--line)"><input type="checkbox" ${NS.CCO.includes(k)?'checked':''} data-k="${NS.esc(k)}" data-change="ccTog_dataset_k"><span>${NS.esc(cLab(k))}</span></label>`).join('')}</div></details>`}).join('')}
<div class="btns"><button class="btn" data-click="ccSave">Fertig</button></div>`);try{if(NS.LANG!=='de')NS.trWalk(document.getElementById('sheet'))}catch(e){}}
function ccTog(k){const n=NS.CCO.indexOf(k);if(n>=0)NS.CCO.splice(n,1);else{if(NS.CCO.length>=8){NS.toast('Höchstens 8 Spalten');sheetColsX2();return}NS.CCO.push(k)}const y=(document.getElementById('sheet')||{}).scrollTop||0;sheetColsX2();const sh=document.getElementById('sheet');if(sh)sh.scrollTop=y}
function ccMv(n,d){const m=n+d;if(m<0||m>=NS.CCO.length)return;const t=NS.CCO[n];NS.CCO[n]=NS.CCO[m];NS.CCO[m]=t;const y=(document.getElementById('sheet')||{}).scrollTop||0;sheetColsX2();const sh=document.getElementById('sheet');if(sh)sh.scrollTop=y}
function ccSave(){NS.S.cols=NS.CCO.length?NS.CCO.slice(0,8):['menge'];NS.CCO=null;NS.save();NS.closeSheet();NS.lbody()}
function sheetCols_L3(){if(NS.S.expert){NS.CCO=null;sheetColsX2()}else NS.sheetCols_L2.apply(this,arguments)}
Object.assign(NS.ACTIONS,{
  "tgTog_dataset_t":function(event,a){tgTog(this.dataset.t)},
  "key_Enter_preventDefault":function(event,a){if(event.key==='Enter'){event.preventDefault();tgAdd()}},
  "tgAdd":function(event,a){tgAdd()},
  "tagGo_dataset_t":function(event,a){tagGo(this.dataset.t)},
  "ccSave":function(event,a){ccSave()},
  "ccMv":function(event,a){ccMv(NS.V(a[0]),-1)},
  "ccMv_2":function(event,a){ccMv(NS.V(a[0]),1)},
  "ccTog_CCO":function(event,a){ccTog(NS.CCO[NS.V(a[0])])},
  "CCOPEN_open":function(event,a){NS.CCOPEN[a[0]]=this.open},
  "ccTog_dataset_k":function(event,a){ccTog(this.dataset.k)}
});
