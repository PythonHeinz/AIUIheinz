/* rez: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien 24 Dateien */
import {Z} from './zustand.js';
import {HK} from './haken.js';
import {CAT} from './katalog.js';
import {$, ACTIONS, CA, CM, DEMO, FOLD, RZMT, SP56, SP56T, TR3, V, dde, draw, esc, eur, fmt, getI, ic, kiOn, langName, locOf, nf, num, openSheet, rowH, rzAll, rzAltDB, rzAltEntries, rzAltKeyOf, rzAltMissing, rzAlts, rzCheck, rzChgAll, rzCurV, rzDensZ, rzEd, rzG, rzGet, rzHave, rzImpCount, rzItem, rzIv, rzList, rzList2, rzMinOf, rzName, rzPc, rzPhMods, rzPoolFix, rzR, rzRow, rzStDot, rzStars, rzSum, rzSumE, rzVer, rzVolBase, rzVolMiss, rzVolOk, rzWake, rzZState, save, tab, toast, today, trStr, trWalk, uid} from './basis.js';
import {closeDlg, expertCard, openDlg, rzClone, rzCost, rzEmpty, rzMischStart, rzOpen, shEl, undoOffer, val} from './fach.js';
import {back_L4, dl22, dlBlob, draftClear, draftsClear, liefsHtml, outFile, rzAbl, rzAsk, rzDirty, sheetMsg, sheetText} from './io.js';
import {demoBlockHtml_L3, demoCount} from './test.js';
export function back(){return back_L4.apply(this,arguments)}
export function hubPfad(){return /^\/tools\/inciheinz(\/|$)/.test(location.pathname)}
export function hubRueckweg(){if(!hubPfad())return;const s=document.getElementById('sheet');if(!s||s.querySelector('[data-click="hubZurueck"]'))return;const g=s.querySelector('.grab');if(!g)return;
g.insertAdjacentHTML('afterend','<div class="row" style="padding:6px 2px" data-click="hubZurueck"><div style="width:32px;display:flex;justify-content:center">'+ic('back','var(--pri)',22)+'</div><div class="t"><b>Heinz UI</b><div class="s">Zurück zur Startseite</div></div>'+ic('chev','var(--sub)',18)+'</div>');
try{trWalk(g.nextElementSibling)}catch(e){}}
export function sheetMehr(){const r=sheetMehr_L10.apply(this,arguments);hubRueckweg();return r}
export function sheetSettings_L1(){openSheet(`<h2>Einstellungen</h2><div class="cap" style="margin:0 0 4px">Sprache</div><button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[Z.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button><div style="height:18px"></div><div class="cap" style="margin:0 0 4px">Lagerorte</div><div class="s" style="margin-bottom:6px">Diese Orte kannst du bei Gefäßen auswählen.</div>${Z.S.orte.map((o,n)=>`<div class="row" style="padding:0 2px;cursor:default"><div class="t"><b>${esc(o)}</b></div><button class="ib" style="color:var(--sub)" data-click="delOrt" data-click-a0="${n}" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`).join('')||'<div class="s">Noch keine Orte.</div>'}
<div style="display:flex;gap:8px;margin-top:12px"><input id="no" placeholder="Neuer Lagerort, z. B. Schuhkarton" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="addOrt">Hinzufügen</button></div><div style="height:22px"></div><div class="cap" style="margin:0 0 4px">Lieferanten</div><div class="s" style="margin-bottom:6px">Versandkosten und Webseite je Lieferant. Neue legst du auch direkt bei der Bezugsquelle an.</div>${liefsHtml()}<button class="pill" style="margin-top:10px" data-click="LIEFCB_sheetLiefEdit">+ Lieferant hinzufügen</button><div style="height:22px"></div><label class="chk" style="margin:0 0 4px"><input type="checkbox" ${Z.S.expert?'checked':''} data-change="S_expert_checked_3"> Expertenmodus (Entwickleroptionen)</label>${Z.S.expert?expertCard():'<div style="height:14px"></div>'}`)}
export function sheetSettings_L2(){sheetSettings_L1();const s=shEl();if(!s)return;s.querySelectorAll('.cap').forEach(c=>{c.style.cssText+=';font-size:1rem;font-weight:700;color:var(--pri);letter-spacing:0;text-transform:none;border-bottom:2px solid var(--muted);padding-bottom:6px;margin-bottom:8px'});
s.querySelectorAll('div').forEach(d=>{const h=d.getAttribute('style')||'';if(/^height:(18|22)px$/.test(h.trim())){d.style.height='30px'}})}
Z.RE=null;
Z.RC={id:null,ver:0,total:0,anchor:null};
Z.RM=null;
Z.RZQ='';
Z.RZF='alle';
Z.RZ_CB=null;
export const RZPH={A:'Wasserphase',B:'Fett-/Ölphase',C:'Wärmeempfindliche Phase',D:'pH-Einstellung','':'Eigene Phase'};
export const rzZeit=s=>{const n=rzMinOf(s);if(n==null)return String(s||'');if(n>=60){const h=Math.floor(n/60),m=Math.round(n%60);return h+' h'+(m?' '+m+' min':'')}return Math.round(n)+' min'};
export function rzInciOf(z){const i=rzItem(z);if(i)return i.inci||'';const c=z.cid&&CM[z.cid];if(c)return c.i||'';return /^(wasser|aqua|dest|h2o|h₂o)/i.test(z.name||'')?'Aqua':''}
export function rzInci(d){const m={};d.phasen.forEach(p=>p.z.forEach(z=>{const k=FOLD(rzName(z));if(!k)return;(m[k]=m[k]||{z,g:0}).g+=(+z.g||0)}));
const list=Object.values(m).sort((a,b)=>b.g-a.g);const parts=[],un=[],no=[];
list.forEach(x=>{const i=rzItem(x.z);const t=rzInciOf(x.z).trim();if(!t){no.push(rzName(x.z));parts.push(rzName(x.z)+' [INCI fehlt]')}else{parts.push(t.replace(/\s*,\s*/g,', '));if(i&&i.ist!=='geprüft')un.push(i.name)}});
return {text:parts.join(', '),un,no}}
export function rzWorld(w){const f=()=>{Z.RE=null;Z.RM=null;draftClear();tab(w==='rez'?'rez':'lager')};
if(rzDirty())rzAsk('Ungespeicherte Arbeit','Wenn du jetzt wechselst, gehen die Änderungen verloren.','Trotzdem wechseln',f);else f()}
Z.RZW=null;
export function rzBan(c){if(c.ok){const u=c.rows.filter(x=>x.st==='unb').length,dn=c.rows.filter(x=>x.st==='dens');return {cls:u?'':'ok',h:u?'Menge im Lager offen':'Mischbar mit deinem Lager',s:[c.max!=null?'Reicht für bis zu '+nf(Math.floor(c.max))+' g.':'',u?`Bei ${u} Zutat${u>1?'en':''} ist keine Menge eingetragen.`:'',dn.length?`Dichte fehlt bei: ${dn.map(x=>esc(x.item.name)).join(', ')}. Trag sie ein, dann wird die Menge geprüft.`:''].filter(Boolean).join('</div><div>')}}
const l=c.miss.map(a=>esc(rzName(a.z))).concat(c.low.map(a=>esc(rzName(a.z))+' (−'+rzG(a.fehlt)+' g)'));
return {cls:'err',h:'Noch nicht mischbar',s:'Es fehlt: '+l.join(', ')+(c.max>0?'. Mit deinem Lager gehen höchstens '+nf(Math.floor(c.max))+' g.':'')}}
export function rzView_L1(){const r=rzGet(Z.R.id);if(!r){tab('rez');return}const cur=rzCurV(r);const vn=Z.R.ver||cur.n;const v=rzVer(r,vn);const d=v.d;
if(Z.RC.id!==r.id||Z.RC.ver!==vn)Z.RC={id:r.id,ver:vn,total:Math.round(rzSum(d)*100)/100||100,anchor:null,unit:'g'};
const m=$('#main');const c=rzCheck(d,Z.RC.total);const ban=rzBan(c);const cost=rzCost(c.rows);const inci=rzInci(d);const nch=rzChgAll().filter(x=>x.rez===r.id).length;
const meta=[d.zweck&&`<div class="kv"><span>Einsatzzweck</span><span class="nm">${esc(d.zweck)}</span></div>`,d.ph&&`<div class="kv"><span>Ziel-pH</span><span class="nm">${esc(d.ph)}</span></div>`,d.ergibt&&`<div class="kv"><span>Ergibt</span><span class="nm">${esc(d.ergibt)}</span></div>`,d.zeit&&`<div class="kv"><span>Zeitaufwand</span><span class="nm">${esc(rzZeit(d.zeit))}</span></div>`,d.grad&&`<div class="kv"><span>Schwierigkeit</span><span>${esc(d.grad)}</span></div>`].filter(Boolean).join('');
const ml=rzUnitOn(d),vok=rzVolOk(d),vm=rzVolMiss(d);
m.innerHTML=`${r.photo?`<button class="rz-photo" data-click="rzPhotoMenu" data-click-a0="${r.id}" aria-label="Foto ändern"><img src="${r.photo}" alt=""></button>`:''}<div class="rz-t nm">${esc(d.name)}</div>
<div class="s" style="margin-top:4px">Version ${vn} · ${dde(v.date.slice(0,10))}${nch?` · ${nch} ${nch===1?'Charge':'Chargen'}`:''}${v.st==='fav'?' · <b style="color:var(--pri)">Favorit</b>':v.st==='bad'?' · verworfen':''}</div>
${vn!==cur.n?`<div class="rz-old">Das ist eine ältere Version. <button class="lnk" data-click="rzOpen" data-click-a0="${r.id}">Zur aktuellen Version (v${cur.n})</button></div>`:''}
${v.note?`<div class="rz-note nm">${esc(v.note)}</div>`:''}
<div class="btns"><button class="btn" data-click="rzMischStart" data-click-a0="${r.id}" data-click-a1="${vn}">Mischen</button><button class="btn sec" data-click="rzEdit_2" data-click-a0="${r.id}" data-click-a1="${vn}">Bearbeiten</button><button class="btn sec" data-click="stack_push_R" data-click-a0="${r.id}">Versionen</button></div>
<div class="rz-lk" style="margin-top:6px"><button class="lnk" data-click="rzChgOf" data-click-a0="${r.id}">${nch?`Chargen (${nch})`:'Noch keine Chargen'}</button><button class="lnk" data-click="rzFork" data-click-a0="${r.id}" data-click-a1="${vn}">Als neues Rezept speichern</button>${r.photo?'':`<button class="lnk" data-click="rzPhotoMenu" data-click-a0="${r.id}">Foto hinzufügen</button>`}</div>
<div class="rz-ban ${ban.cls}" id="rzban"><b>${ban.h}</b><div>${ban.s}</div></div>
<div class="card rz-calc"><div style="padding:12px 14px 4px"><div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><label class="fld" style="margin:0;flex:1"><span>Gesamtmenge (${ml?'ml':'g'})</span><input id="rz_tot" inputmode="decimal" value="${rzIv(rzTotShow(d))}" data-input="rzTot_value"></label>${vok?`<div class="seg2" role="group" aria-label="Einheit"><button class="${ml?'':'on'}" data-click="rzUnit_g">g</button><button class="${ml?'on':''}" data-click="rzUnit_ml">ml</button></div>`:''}</div><div class="s" style="margin-top:6px">Ändere die Gesamtmenge, alle Zutaten rechnen sich mit. Mengen im Rezept änderst du unter Bearbeiten.${!vok&&vm.length&&rzSum(d)>0?` Anzeige in ml geht, sobald bei allen Zutaten die Dichte bekannt ist (fehlt bei ${esc(vm.map(x=>x.n).join(', '))}).`:''}</div></div>
${d.phasen.map((p,pi)=>`<div class="rz-ph-h">${p.typ?`<span class="rz-badge">${p.typ}</span>`:''}<span class="nm">${esc(p.name)}</span></div>${p.z.map((z,zi)=>rzCalcRow(c,pi,zi)).join('')}`).join('')}
<div class="rz-sum" id="rzsum">${rzSumTxt(c,cost)}</div></div>
${c.miss.concat(c.low).some(a=>rzItem(a.z))?`<div class="btns"><button class="btn sec" data-click="rzToShop">Fehlendes auf die Einkaufsliste</button></div>`:''}
<details class="acc"><summary>INCI-Deklaration <small>Entwurf</small></summary><div class="in"><div class="rz-inci nm">${esc(inci.text)||'–'}</div>
${inci.un.length||inci.no.length?`<div class="hint" style="margin-top:8px">${inci.no.length?'Ohne INCI: '+esc(inci.no.join(', '))+'. ':''}${inci.un.length?'INCI nicht geprüft bei: '+esc(inci.un.join(', '))+'.':''}</div>`:''}
<div class="hint" style="margin-top:8px">Sortiert nach Anteil, größter zuerst. Prüfe vor dem Verkauf selbst, was für dein Produkt gilt.</div><div class="btns"><button class="btn sec" data-click="xtCopyStr_rzInci_rzCurD">${ic('copy','currentColor',18)} Kopieren</button></div></div></details>
${meta?`<details class="acc"><summary>Eckdaten</summary><div class="in">${meta}</div></details>`:''}
${d.mod.length?`<details class="acc"><summary>Ablauf und Hinweise <small>${d.mod.length}</small></summary><div class="in">${d.mod.map((x,n)=>`<div class="rz-mv"><div class="rz-mvh">${x.t==='schritt'?`<span class="rz-badge">${d.mod.slice(0,n+1).filter(y=>y.t==='schritt').length}</span>`:''}<b class="nm">${esc(x.titel||RZMT[x.t][0])}</b>${x.t!=='schritt'?`<span class="s"> · ${RZMT[x.t][0]}</span>`:''}</div>${x.text?`<div class="nm" style="white-space:pre-wrap;font-size:.92rem">${esc(x.text)}</div>`:''}</div>`).join('')}</div></details>`:''}
<div class="btns"><button class="btn sec" data-click="rzPrint" data-click-a0="${r.id}" data-click-a1="${vn}">Rezeptkarte drucken</button><button class="btn sec" data-click="sheetRzShare" data-click-a0="${r.id}">Rezept teilen</button></div>`}
export function rzView(){return rzView_L4.apply(this,arguments)}
export const rzUnitOn=d=>Z.RC.unit==='ml'&&rzVolOk(d);
export const rzTotShow=d=>{const s=rzSum(d)||1;return rzUnitOn(d)?Z.RC.total/s*rzVolBase(d):Z.RC.total};
export function rzUnit(u){Z.RC.unit=u;rzView()}
export const rzCurD=()=>{const r=rzGet(Z.R.id);return rzVer(r,Z.R.ver||rzCurV(r).n).d};
export function xtCopyStr(t){try{navigator.clipboard.writeText(t).then(()=>toast('Kopiert'),()=>toast('Kopieren nicht möglich'))}catch(e){toast('Kopieren nicht möglich')}}
export function rzSumTxt(c,cost){const d=rzVer(rzGet(Z.RC.id),Z.RC.ver).d;const ml=rzUnitOn(d);return `<div class="kv"><span>Summe</span><span>${ml?rzIv(rzTotShow(d))+' ml · ':''}${rzG(Z.RC.total)} g</span></div>${cost.c>0?`<div class="kv"><span>Kosten ca.</span><span>${eur(cost.c)}${Z.RC.total>0?` · ${eur(cost.c/Z.RC.total*100)} je 100 g`:''}</span></div>${cost.n?`<div class="s">${cost.n} Zutat${cost.n>1?'en':''} ohne Preis nicht eingerechnet.</div>`:''}`:''}`}
export const rzShow=(z,need,ml)=>{if(ml){const dn=rzDensZ(z);return {v:rzIv(Math.round(need/dn*10)/10),u:'ml'}}return {v:rzIv(rzR(need)),u:'g'}};
export function rzCalcRow_L1(c,pi,zi){const x=c.rows.find(a=>a.pi===pi&&a.zi===zi);const z=x.z;const key=pi+'.'+zi;const d=rzVer(rzGet(Z.RC.id),Z.RC.ver).d;const sh=rzShow(z,x.need,rzUnitOn(d));
return `<div class="rz-r ${Z.RC.anchor===key?'anc':''}" id="rzr_${pi}_${zi}"><div class="rz-n" ${x.item?(x.st==='dens'?`data-click="rzDens_draw" data-click-a0="${x.item.id}"`:`data-click="go_artikel" data-click-a0="${x.item.id}"`):''}><span class="dot ${rzDot(x.st)}"></span><div style="min-width:0"><b class="nm">${esc(rzName(z)||'Zutat')}</b><div class="s" id="rzs_${pi}_${zi}">${rzStTxt(x)}</div></div></div><input class="rz-a" id="rza_${pi}_${zi}" inputmode="decimal" value="${sh.v}" readonly tabindex="-1" aria-label="Menge (nur Anzeige)"><span class="rz-u">${sh.u}</span></div>`}
export function rzCalcRow(){return rzCalcRow_L2.apply(this,arguments)}
export const rzDot=st=>st==='ok'?'ok':st==='knapp'?'warn':st==='fehlt'?'err':'';
export function rzStTxt(x){if(x.st==='ok')return 'Lager: '+fmt(x.item.total,x.item.kind);if(x.st==='knapp')return `Lager: ${rzG(x.have)} g · es fehlen ${rzG(x.need-x.have)} g`;
if(x.st==='fehlt')return x.item?'nicht vorrätig':'nicht im Lager';if(x.st==='unb')return 'Menge im Lager unbekannt';if(x.st==='dens')return 'Lager: '+fmt(x.item.total,'v')+' · Dichte fehlt, tippen zum Eintragen';return x.z.cid?'':''}
export function rzUpd(skip){const r=rzGet(Z.RC.id);if(!r)return;const d=rzVer(r,Z.RC.ver).d;const c=rzCheck(d,Z.RC.total);const cost=rzCost(c.rows);const ml=rzUnitOn(d);
c.rows.forEach(x=>{const k=x.pi+'_'+x.zi;const inp=document.getElementById('rza_'+k);if(inp&&('rza_'+k)!==skip)inp.value=rzShow(x.z,x.need,ml).v;const s=document.getElementById('rzs_'+k);if(s)s.textContent=rzStTxt(x);
const row=document.getElementById('rzr_'+k);if(row){const dot=row.querySelector('.dot');if(dot)dot.className='dot '+rzDot(x.st);row.classList.toggle('anc',Z.RC.anchor===x.pi+'.'+x.zi)}});
const t=document.getElementById('rz_tot');if(t&&skip!=='rz_tot')t.value=rzIv(rzTotShow(d));const ban=rzBan(c);const b=document.getElementById('rzban');if(b){b.className='rz-ban '+ban.cls;b.innerHTML=`<b>${ban.h}</b><div>${ban.s}</div>`}
const s=document.getElementById('rzsum');if(s)s.innerHTML=rzSumTxt(c,cost)}
export function rzTot(v){const n=num(v);if(!(n>0))return;const d=rzVer(rzGet(Z.RC.id),Z.RC.ver).d;Z.RC.total=rzUnitOn(d)?n/rzVolBase(d)*rzSum(d):n;Z.RC.anchor=null;rzUpd('rz_tot')}
export function rzAnch(pi,zi,v){let n=num(v);const r=rzGet(Z.RC.id);const d=rzVer(r,Z.RC.ver).d;const z=d.phasen[pi].z[zi];if(rzUnitOn(d))n=n*rzDensZ(z);if(!(n>0)||!(z.g>0))return;Z.RC.total=n/z.g*rzSum(d);Z.RC.anchor=pi+'.'+zi;rzUpd('rza_'+pi+'_'+zi)}
export function rzToShop(){const r=rzGet(Z.RC.id);const d=rzVer(r,Z.RC.ver).d;const c=rzCheck(d,Z.RC.total);let n=0;
c.miss.concat(c.low).forEach(a=>{const i=rzItem(a.z);if(!i||!'wv'.includes(i.kind))return;let need=a.fehlt!=null?a.fehlt:a.need;if(i.kind==='v')need=i.dens>0?need/i.dens:0;if(!(need>0))return;
if(Z.S.shop.some(s=>s.item===i.id))return;Z.S.shop.push({id:uid(),item:i.id,menge:Math.ceil(need),lief:''});n++});save();toast(n?n+' Posten auf der Einkaufsliste':'Nichts hinzugefügt, die Zutaten stehen schon auf der Liste oder sind nicht im Lager')}
Object.assign(ACTIONS,{
  "rzWorld_lager":function(event,a){rzWorld('lager')},
  "rzWorld_rez":function(event,a){rzWorld('rez')},
  "back":function(event,a){back()},
  "f_RZ_CB_RZ_CB":function(event,a){const f=Z.RZ_CB;Z.RZ_CB=null;Z.closeSheet();f()},
  "tab":function(event,a){tab(a[0])},
  "rzNew":function(event,a){rzNew()},
  "sheetMehr":function(event,a){sheetMehr()},
  "rzEdit":function(event,a){rzEdit(null)},
  "RZQ_value_rzList2":function(event,a){Z.RZQ=this.value;rzList2()},
  "RZF_alle_rzList":function(event,a){Z.RZF='alle';rzList()},
  "RZF_mix_rzList":function(event,a){Z.RZF='mix';rzList()},
  "rzOpen":function(event,a){rzOpen(a[0])},
  "rzMischStart":function(event,a){rzMischStart(a[0],V(a[1]))},
  "rzEdit_2":function(event,a){rzEdit(a[0],V(a[1]))},
  "stack_push_R":function(event,a){Z.stack.push(Z.R);Z.R={name:'verl',id:a[0]};draw()},
  "rzChgOf":function(event,a){rzChgOf(a[0])},
  "rzFork":function(event,a){rzFork(a[0],V(a[1]))},
  "rzTot_value":function(event,a){rzTot(this.value)},
  "xtCopyStr_rzInci_rzCurD":function(event,a){xtCopyStr(rzInci(rzCurD()).text)},
  "rzPrint":function(event,a){rzPrint(a[0],V(a[1]))},
  "sheetRzShare":function(event,a){sheetRzShare(a[0])},
  "rzPhotoMenu":function(event,a){rzPhotoMenu(a[0])},
  "rzUnit_g":function(event,a){rzUnit('g')},
  "rzUnit_ml":function(event,a){rzUnit('ml')},
  "rzToShop":function(event,a){rzToShop()},
  "rzDens_draw":function(event,a){rzDens(a[0],()=>draw())}
});
export const RZF2={zweck:'Einsatzzweck',ph:'Ziel-pH',ergibt:'Ergibt',zeit:'Zeitaufwand',grad:'Schwierigkeit'};
export function rzEdit(id,ver){const r=id?rzGet(id):null;const bn=r?(ver||rzCurV(r).n):0;
Z.RE={id:id||null,base:bn,d:rzPoolFix(r?rzClone(rzVer(r,bn).d):rzEmpty()),dirty:false,photo:r?(r.photo||''):''};
if(Z.R.name==='reze')Z.R={name:'reze',id:id||null};else{Z.stack.push(Z.R);Z.R={name:'reze',id:id||null}}draw()}
export function rzFork(id,ver){const r=rzGet(id);if(!r)return;const d=rzClone(rzVer(r,ver||rzCurV(r).n).d);d.name=(d.name||'Rezept')+' (Kopie)';rzPoolFix(d);
Z.RE={id:null,base:0,d,dirty:true,photo:''};Z.stack.push(Z.R);Z.R={name:'reze',id:null};draw();toast('Als neues Rezept geöffnet. Gib ihm einen Namen und speichere es.')}
export function rzPhaseChooser(){const used=Z.RE.d.phasen.map(p=>p.typ);return ['A','B','C','D'].map(t=>`<div class="row" style="padding:0 2px" data-click="rzNewPhase" data-click-a0="${t}"><span class="rz-badge">${t}</span><div class="t"><b>${RZPH[t]}</b>${used.includes(t)?'<div class="s">schon vorhanden</div>':''}</div></div>`).join('')+`<div class="row" style="padding:0 2px" data-click="rzNewPhase_2"><span class="rz-badge" style="background:var(--muted);color:var(--sub)">+</span><div class="t"><b>Eigene Phase</b></div></div>`}
Z.RZAS=null;
export function rzAssign(pi){const d=Z.RE.d;const src=[];d.phasen.forEach((p,qi)=>{if(qi!==pi)p.z.forEach(z=>src.push({z,from:p.pool?'':p.name}))});
if(!src.length){toast('Es gibt keine weiteren Zutaten. Trage sie oben in der Zutatenliste ein.');return}
src.sort((a,b)=>(a.from?1:0)-(b.from?1:0));Z.RZAS={pi,sel:new Set()};
openSheet(`<h2>Zutaten zuordnen</h2><div class="s" style="margin-bottom:6px">Wähle die Zutaten für <b class="nm">${esc(d.phasen[pi].name)}</b>. Sie wandern aus ihrer bisherigen Gruppe hierher, die Mengen bleiben.</div>
<div style="max-height:46vh;overflow:auto">${src.map(x=>`<label class="chk" style="padding:9px 0;border-bottom:1px solid var(--line);margin:0;align-items:flex-start"><input type="checkbox" data-change="rzAsTog_checked" data-change-a0="${x.z.id}"> <span><span class="nm">${esc(rzName(x.z)||'Zutat')}</span> <span class="s">${x.z.g>0?rzG(x.z.g)+' g':''}${x.from?' · aus '+esc(x.from):''}</span></span></label>`).join('')}</div>
<div class="btns"><button class="btn" id="rzasb" data-click="rzAssignDo" disabled>Zuordnen</button><button class="btn sec" data-click="closeSheet">Später</button></div>`)}
export function rzAsTog(id,on){if(on)Z.RZAS.sel.add(id);else Z.RZAS.sel.delete(id);const b=document.getElementById('rzasb');if(b){b.disabled=!Z.RZAS.sel.size;b.textContent=Z.RZAS.sel.size?Z.RZAS.sel.size+' zuordnen':'Zuordnen'}}
export function rzMoveZ(ids,toPi){const d=Z.RE.d;const moved=[];d.phasen.forEach((p,qi)=>{if(qi===toPi)return;p.z=p.z.filter(z=>{if(ids.has(z.id)){moved.push(z);return false}return true})});d.phasen[toPi].z.push(...moved);Z.RE.dirty=true;return moved.length}
export function rzAssignDo(){const n=rzMoveZ(Z.RZAS.sel,Z.RZAS.pi);Z.RZAS=null;Z.closeSheet();rzEd();toast(n+(n===1?' Zutat zugeordnet':' Zutaten zugeordnet'))}
export function rzMoveSheet(pi,zi){const d=Z.RE.d;const z=d.phasen[pi].z[zi];openSheet(`<h2 class="nm">${esc(rzName(z))}</h2><div class="cap" style="margin:6px 0 0">In welche Gruppe?</div>${d.phasen.map((p,qi)=>qi===pi?'':`<div class="row" style="padding:0 2px" data-click="rzMoveOne" data-click-a0="${pi}" data-click-a1="${zi}" data-click-a2="${qi}">${p.typ?`<span class="rz-badge">${p.typ}</span>`:''}<div class="t"><b class="nm">${p.pool?'Zutatenliste (nicht zugeordnet)':esc(p.name)}</b></div></div>`).join('')}`)}
export function rzMoveOne(pi,zi,qi){const z=Z.RE.d.phasen[pi].z[zi];rzMoveZ(new Set([z.id]),qi);Z.closeSheet();rzEd()}
export function rzEdPhoto(){rzPhotoSheet(u=>{Z.RE.photo=u;Z.RE.dirty=true;rzEd()})}
export function rzF(f,v){Z.RE.d[f]=v;Z.RE.dirty=true}
export function rzPh(pi,v){Z.RE.d.phasen[pi].name=v;Z.RE.dirty=true}
export function rzModO(mi,o){if(Z.RE&&Z.RE.d.mod[mi])Z.RE.d.mod[mi].o=o}
export function rzMod(mi,f,v){Z.RE.d.mod[mi][f]=v;Z.RE.dirty=true}
export function rzZg(pi,zi,v){const z=Z.RE.d.phasen[pi].z[zi];let n=num(v);if(z.u==='ml')n=n*rzDensZ(z);z.g=n>0?n:0;Z.RE.dirty=true;rzPcAll()}
export function rzZU(pi,zi){const z=Z.RE.d.phasen[pi].z[zi];if(z.u==='ml'){z.u='g';Z.RE.dirty=true;rzEd();return}
if(rzDensZ(z)>0){z.u='ml';Z.RE.dirty=true;rzEd();return}
const i=rzItem(z);if(i){Z.RZDN=null;rzDens(i.id,()=>rzEd())}else toast('Für ml muss der Rohstoff im Lager sein und eine Dichte haben')}
export function rzPcAll(){const d=Z.RE.d,sum=rzSum(d);d.phasen.forEach((p,pi)=>p.z.forEach((z,zi)=>{const e=document.getElementById('pc_'+pi+'_'+zi);if(e)e.textContent=rzPc(z,sum)}));const s=document.getElementById('rzsumE');if(s)s.textContent=rzSumE(d)}
export function rzNorm100(){const d=Z.RE.d,sum=rzSum(d);if(!(sum>0))return;const k=100/sum;d.phasen.forEach(p=>p.z.forEach(z=>z.g=Math.round(z.g*k*1000)/1000));Z.RE.dirty=true;rzEd()}
Z.RZSU='g';
export function rzScaleSheet(){const d=Z.RE.d,sum=rzSum(d);if(!(sum>0)){toast('Trage zuerst Mengen ein');return}Z.RZSU='g';const vok=rzVolOk(d);
openSheet(`<h2>Rezept umrechnen</h2><div class="s" style="margin-bottom:8px">Alle Zutaten werden im gleichen Verhältnis auf die neue Gesamtmenge gerechnet. Die Mengen in diesem Entwurf werden ersetzt. Zum Beispiel auf das, was in dein Gefäß passt.</div>
<div class="tb" style="gap:8px;flex-wrap:wrap">${[50,100,250,500].map(n=>`<button type="button" class="pill" style="width:auto;height:auto" data-click="document_getElementById_rzs_t" data-click-a0="${n}">${n}</button>`).join('')}</div>
<div style="display:flex;gap:10px;align-items:flex-end;margin-top:6px"><label class="fld" style="flex:1;margin-bottom:0"><span>Neue Gesamtmenge</span><input id="rzs_t" inputmode="decimal" value="${rzIv(sum)}"></label>${vok?`<div class="seg2" id="rzs_u"><button class="on" data-click="RZSU_g_parentNode">g</button><button data-click="RZSU_ml_parentNode">ml</button></div>`:`<div class="seg2"><button class="on" disabled>g</button></div>`}</div>
<div class="btns"><button class="btn" data-click="rzScaleDo">Umrechnen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function rzScaleDo(){const d=Z.RE.d,sum=rzSum(d);let t=num(val('rzs_t'));if(!(t>0)){toast('Bitte eine Menge eingeben');return}if(Z.RZSU==='ml'&&rzVolOk(d))t=t/rzVolBase(d)*sum;const k=t/sum;
d.phasen.forEach(p=>p.z.forEach(z=>{if(z.g>0)z.g=Math.round(z.g*k*1000)/1000}));Z.RE.dirty=true;Z.closeSheet();rzEd();toast('Umgerechnet auf '+nf(rzSum(d),2)+' g')}
export function rzAddPhase(){openSheet(`<h2>Phase hinzufügen</h2><div class="s" style="margin-bottom:4px">Danach wählst du die Zutaten aus deiner Liste.</div>${rzPhaseChooser()}`)}
export function rzNewPhase(t,nm){const d=Z.RE.d;const p={id:uid(),typ:t,name:nm||(t?'Phase '+t+' · '+RZPH[t]:'Neue Phase'),z:[]};d.phasen.push(p);Z.RE.dirty=true;Z.closeSheet();rzEd();
const ni=d.phasen.length-1;if(d.phasen.some((q,qi)=>qi!==ni&&q.z.length))rzAssign(ni);else setTimeout(()=>{const e=document.getElementById('rzph_'+ni);if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})},50)}
export const rzPhDef=p=>!p.name||/^(Zutaten|Neue Phase|Phase [A-D] · .*)$/.test(p.name);
export function rzPhMenu(pi){const a=Z.RE.d.phasen,p=a[pi],n=a.length;
openSheet(`<h2>${esc(p.name)||'Phase'}</h2><div class="cap" style="margin:6px 0 0">Art der Phase</div>${['A','B','C','D',''].map(t=>`<div class="row" style="padding:0 2px" data-click="rzPhType" data-click-a0="${pi}" data-click-a1="${t}">${t?`<span class="rz-badge">${t}</span>`:`<span class="rz-badge" style="background:var(--muted);color:var(--sub)">+</span>`}<div class="t"><b>${RZPH[t]}</b></div>${p.typ===t?ic('check','var(--pri)',18):''}</div>`).join('')}
<div class="cap" style="margin:12px 0 0">Zutaten, Reihenfolge, Entfernen</div><div class="row" data-click="closeSheet_rzAssign" data-click-a0="${pi}"><div class="t"><b>Zutaten zuordnen</b></div></div>${pi>(a[0].pool?1:0)?`<div class="row" data-click="rzPhMove" data-click-a0="${pi}"><div class="t"><b>Nach oben</b></div></div>`:''}${pi<n-1?`<div class="row" data-click="rzPhMove_2" data-click-a0="${pi}"><div class="t"><b>Nach unten</b></div></div>`:''}<div class="row" data-click="rzPhDel" data-click-a0="${pi}"><div class="t"><b style="color:var(--err)">Phase entfernen</b></div></div>`)}
export function rzPhType(pi,t){const p=Z.RE.d.phasen[pi];const wasDef=rzPhDef(p);p.typ=t;if(wasDef)p.name=t?'Phase '+t+' · '+RZPH[t]:'Neue Phase';Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzPhMove(pi,dr){const a=Z.RE.d.phasen;const j=pi+dr;if(j<(a[0].pool?1:0)||j>=a.length)return;[a[pi],a[j]]=[a[j],a[pi]];Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzPhDel(pi){const p=Z.RE.d.phasen[pi];const f=()=>{const pool=Z.RE.d.phasen.find(x=>x.pool);if(pool&&pool!==p)pool.z.push(...p.z);Z.RE.d.phasen.splice(pi,1);Z.RE.dirty=true;Z.closeSheet();rzEd()};
if(p.z.length)rzAsk('Phase entfernen?','Die '+p.z.length+' Zutat'+(p.z.length>1?'en':'')+' dieser Phase kommen zurück in die Zutatenliste.','Phase entfernen',f);else f()}
export function rzPhOrder(ids){const a=Z.RE.d.phasen;Z.RE.d.phasen=a.filter(p=>p.pool).concat(ids.map(id=>a.find(p=>p.id===id)).filter(Boolean));Z.RE.dirty=true;rzEd()}
export function rzModOrder(ids){const a=Z.RE.d.mod;Z.RE.d.mod=ids.map(id=>a.find(p=>p.id===id)).filter(Boolean);Z.RE.dirty=true;rzEd()}
export function rzZMenu_L1(pi,zi){const ph=Z.RE.d.phasen[pi],z=ph.z[zi],n=ph.z.length,s=rzZState(z);
const info=s==='l'?'Rohstoff im Lager':s==='k'?'Aus dem Katalog, noch nicht im Lager':'Nur Text, kein Rohstoff hinterlegt';
openSheet(`<h2 class="nm">${esc(rzName(z)||'Zutat')}</h2><div class="s" style="margin-bottom:4px;display:flex;align-items:center;gap:8px">${rzStDot(s)}${info}</div>
${z.imp?`<div class="row" data-click="rzConfirmZ" data-click-a0="${z.id}"><div class="t"><b>Bestätigen</b><div class="s">So übernehmen</div></div>${ic('check','var(--pri)',18)}</div>`:''}
<div class="row" data-click="closeSheet_rzPickZ" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Anderen Rohstoff wählen</b><div class="s">Aus Lager oder Katalog</div></div></div>
${s!=='l'?`<div class="row" data-click="rzNewRaw" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Als neuen Rohstoff anlegen</b><div class="s">Nur der Name, Menge offen</div></div></div>`:''}
${Z.RE.d.phasen.length>1?`<div class="row" data-click="rzMoveSheet" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>In andere Phase verschieben</b></div></div>`:''}${zi>0?`<div class="row" data-click="rzZMove" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Nach oben</b></div></div>`:''}${zi<n-1?`<div class="row" data-click="rzZMove_2" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Nach unten</b></div></div>`:''}<div class="row" data-click="rzZDel" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b style="color:var(--err)">Entfernen</b></div></div>`)}
export function rzZMenu(){return rzZMenu_L2.apply(this,arguments)}
export function rzZMove(pi,zi,dr){const a=Z.RE.d.phasen[pi].z;const j=zi+dr;if(j<0||j>=a.length)return;[a[zi],a[j]]=[a[j],a[zi]];Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzZDel(pi,zi){Z.RE.d.phasen[pi].z.splice(zi,1);Z.RE.dirty=true;Z.closeSheet();rzEd()}
Z.RZPK={pi:0,zi:-1};
export function rzPickZ_L1(pi,zi){const z=zi>=0?Z.RE.d.phasen[pi].z[zi]:null;if(zi>=0&&!rzName(z)){}Z.RZPK={pi,zi};
openSheet(`<h2>Zutat wählen</h2><div class="search"><span style="padding:0 6px 0 12px;display:flex">${ic('search','var(--sub)',18)}</span><input id="rzpq" placeholder="Name suchen" autocomplete="off" data-input="rzPickList"></div><div id="rzpl" style="margin-top:6px"></div>`);rzPickList();setTimeout(()=>{const e=document.getElementById('rzpq');if(e)e.focus()},60)}
export function rzPickZ(){return rzPickZ_L2.apply(this,arguments)}
export function rzPickList_L1(){const q=FOLD(val('rzpq'));const own=Z.S.items.filter(i=>!q||FOLD(i.name).includes(q)||FOLD(i.inci).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,40);
const have=new Set(Z.S.items.map(i=>i.cid).filter(Boolean));const cat=q.length>=2?CAT.filter(c=>!have.has(c.id)&&FOLD(c.n).includes(q)).slice(0,8):[];
const box=document.getElementById('rzpl');if(!box)return;
box.innerHTML=own.map(i=>`<div class="hit" data-click="rzSetZ_i" data-click-a0="${i.id}"><b class="nm">${esc(i.name)}</b><div class="s">${esc(i.kat||'')} · ${i.unk?'Menge unbekannt':fmt(i.total,i.kind)}</div></div>`).join('')
+cat.map(c=>`<div class="hit" data-click="rzSetZ_c" data-click-a0="${c.id}"><b class="nm">${esc(c.n)}</b><div class="s">Katalog · nicht im Lager</div></div>`).join('')
+(q?`<div class="hit" data-click="rzSetZ_t"><b>„<span class="nm">${esc(val('rzpq').trim())}</span>“ als freien Text verwenden</b><div class="s">ohne Lagerbezug, z. B. Wasser</div></div>`:'')
+(!own.length&&!q?'<div class="s" style="padding:12px 2px">Dein Lager ist noch leer. Tippe einen Namen, um etwas aus dem Katalog zu wählen.</div>':'')}
export function rzPickList(){return rzPickList_L2.apply(this,arguments)}
export function rzSetZ_L1(k,id){const d=Z.RE.d,p=d.phasen[Z.RZPK.pi];let z,zi=Z.RZPK.zi;if(zi>=0)z=p.z[zi];else{z={id:uid(),item:'',cid:'',name:'',g:0};p.z.push(z);zi=p.z.length-1}
if(k==='i'){const i=getI(id);z.item=i.id;z.cid=i.cid||'';z.name=i.name}else if(k==='c'){const c=CM[id];z.item='';z.cid=c.id;z.name=c.n}else{const t=val('rzpq').trim();if(!t)return;z.item='';z.cid='';z.name=t}
Z.RE.dirty=true;Z.closeSheet();rzEd();const e=document.getElementById('rzg_'+Z.RZPK.pi+'_'+zi);if(e&&!z.g)e.focus()}
export function rzSetZ(){return rzSetZ_L2.apply(this,arguments)}
Z.RZINS=null;
export function rzAddMod(at){Z.RZINS=at==null?null:at;openSheet(`<h2>Modul hinzufügen</h2><div class="vt" style="flex-wrap:wrap;gap:8px">${Object.keys(RZMT).filter(k=>!(Z.S.rzModOff||[]).includes(k)).map(k=>`<button type="button" style="flex:0 0 calc(33.3% - 6px)" data-click="rzNewMod" data-click-a0="${k}">${ic(RZMT[k][1],'currentColor',26)}${RZMT[k][0]}</button>`).join('')}</div>
<div class="row" style="padding:0 2px;margin-top:10px" data-click="rzAblauf"><div class="t"><b>Standard-Ablauf einfügen</b><div class="s">${rzAbl().length} Schritte zum Ausfüllen: ${esc(rzAbl().join(', '))}</div></div></div>`)}
export function rzModPut(o){const a=Z.RE.d.mod;if(Z.RZINS==null||Z.RZINS>a.length)a.push(o);else a.splice(Z.RZINS,0,o);Z.RZINS=Z.RZINS==null?null:Z.RZINS+1}
export function rzNewMod(t){rzModPut({id:uid(),t,titel:t==='hinweis'?'Achtung':'',text:'',o:true});Z.RZINS=null;Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzAblauf(){rzAbl().forEach(x=>rzModPut({id:uid(),t:'schritt',titel:x,text:'',o:false}));Z.RZINS=null;Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzModMove(mi,dr){const a=Z.RE.d.mod;const j=mi+dr;if(j<0||j>=a.length)return;[a[mi],a[j]]=[a[j],a[mi]];Z.RE.dirty=true;rzEd()}
export function rzModDel(mi){Z.RE.d.mod.splice(mi,1);Z.RE.dirty=true;rzEd()}
export function rzClean_L1(d){const c=rzClone(d);c.name=(c.name||'').trim();c.phasen.forEach(p=>{p.z=p.z.filter(z=>rzName(z).trim()||z.g>0)});c.phasen=c.phasen.filter(p=>p.z.length);{const only=c.phasen.length===1;c.phasen.forEach(p=>{if(p.pool){if(!only&&(!p.name||p.name==='Zutaten'))p.name='Weitere Zutaten';delete p.pool}})}c.mod=c.mod.filter(m=>(m.titel||'').trim()||(m.text||'').trim()).map(m=>{delete m.o;return m});return c}
export function rzClean(){return rzClean_L2.apply(this,arguments)}
export const rzNorm=d=>JSON.stringify(Object.assign({},d,{phasen:d.phasen.map(p=>Object.assign({},p,{z:p.z.map(z=>{const x=Object.assign({},z);delete x.u;return x})})),mod:d.mod.map(m=>{const x=Object.assign({},m);delete x.o;return x})}));
export function rzMap(d){const m={};d.phasen.forEach(p=>p.z.forEach(z=>{const n=rzName(z);if(!n)return;const k=z.item||(z.cid?'c'+z.cid:'n'+FOLD(z.name));(m[k]=m[k]||{n,p:0}).p+=(+z.g||0)}));return m}
export function rzDiff(a,b){const L=[];if(a.name!==b.name)L.push('Name: '+a.name+' → '+b.name);const A=rzMap(a),B=rzMap(b);
Object.keys(B).forEach(k=>{if(!A[k])L.push('+ '+B[k].n+' '+nf(B[k].p,2)+' g');else if(Math.abs(A[k].p-B[k].p)>=0.005)L.push(B[k].n+': '+nf(A[k].p,2)+' → '+nf(B[k].p,2)+' g')});
Object.keys(A).forEach(k=>{if(!B[k])L.push('− '+A[k].n)});
const ka=Object.keys(A).filter(k=>B[k]).join(),kb=Object.keys(B).filter(k=>A[k]).join();if(ka!==kb)L.push('Reihenfolge der Zutaten geändert');
if(a.phasen.map(p=>p.name).join('|')!==b.phasen.map(p=>p.name).join('|'))L.push('Phasen geändert');
const s=m=>m.t+'\n'+m.titel+'\n'+m.text;const sa=a.mod.map(s);
b.mod.forEach(m=>{if(!sa.includes(s(m))){const nm=m.titel||RZMT[m.t][0];L.push((a.mod.some(o=>o.t===m.t&&o.titel===m.titel)?'Geändert: ':'Neu: ')+nm)}});
a.mod.forEach(m=>{if(!b.mod.some(o=>o.t===m.t&&o.titel===m.titel))L.push('Entfernt: '+(m.titel||RZMT[m.t][0]))});
Object.keys(RZF2).forEach(f=>{if((a[f]||'')!==(b[f]||''))L.push('Eckdaten: '+RZF2[f])});return L}
export function rzSave_L1(){const d=rzClean(Z.RE.d);if(!d.name){toast('Bitte einen Rezeptnamen eingeben');const e=document.getElementById('re_name');if(e)e.focus();return}
if(!d.phasen.some(p=>p.z.length)){toast('Bitte mindestens eine Zutat eintragen');return}
const r=Z.RE.id?rzGet(Z.RE.id):null;const prev=r?rzCurV(r).d:null;
if(prev&&rzNorm(prev)===rzNorm(d)){if(r&&(r.photo||'')!==(Z.RE.photo||'')){if(Z.RE.photo)r.photo=Z.RE.photo;else delete r.photo;save();const id=r.id;Z.RE=null;draftClear();Z.stack=[{name:'rez',id:null}];Z.R={name:'rezv',id,ver:0};Z.RC={id:null,ver:0,total:0,anchor:null};draw();toast('Foto gespeichert');return}toast('Keine Änderung zum Speichern');return}
let diff=prev?rzDiff(prev,d):[];if(prev&&!diff.length)diff=['Mengenbasis oder Anordnung angepasst'];
Z.RE.pending={d,diff};const n=r?rzCurV(r).n+1:1;
openSheet(`<h2>${r?'Neue Version v'+n:'Rezept speichern'}</h2>${diff.length?`<div class="cap">Das hat sich geändert</div><div class="rz-diff nm">${diff.slice(0,10).map(x=>`<div>${esc(x)}</div>`).join('')}${diff.length>10?`<div class="s">und ${diff.length-10} weitere</div>`:''}</div>`:''}
<details class="acc" ${r?'open':''}><summary>${r?'Notiz zur Version':'Notiz zur ersten Fassung'} <small>optional</small></summary><div class="in"><textarea id="rn" placeholder="${r?'z. B. weniger Öl, damit es besser einzieht':'optional'}" style="width:100%;min-height:70px"></textarea></div></details>
<div class="hint">Jede Speicherung bleibt als eigene Version erhalten.</div>
<div class="btns"><button class="btn" data-click="rzDoSave">${r?'Als v'+n+' speichern':'Speichern'}</button><button class="btn sec" data-click="closeSheet">Zurück</button></div>`)}
export function rzSave(){return rzSave_L2.apply(this,arguments)}
export function rzDoSave_L1(){const {d,diff}=Z.RE.pending;const note=val('rn').trim();let r=Z.RE.id?rzGet(Z.RE.id):null;const now=new Date().toISOString();
if(!r){r={id:uid(),created:now,vers:[]};rzAll().push(r)}
const n=r.vers.length?rzCurV(r).n+1:1;r.vers.push({n,date:now,note:note||(n===1?'Erste Fassung':''),diff:n===1?[]:diff,d,from:Z.RE.base||0,st:''});if(Z.RE.photo)r.photo=Z.RE.photo;else delete r.photo;
save();const id=r.id;Z.RE=null;draftClear();Z.closeSheet();Z.stack=[{name:'rez',id:null}];Z.R={name:'rezv',id,ver:0};Z.RC={id:null,ver:0,total:0,anchor:null};draw();toast(n===1?'Rezept gespeichert':'Version v'+n+' gespeichert')}
export function rzDoSave(){return rzDoSave_L2.apply(this,arguments)}
export function rzVerl_L1(){const r=rzGet(Z.R.id);if(!r){tab('rez');return}const m=$('#main');const cur=rzCurV(r);
m.innerHTML=`<div class="rz-t nm" style="font-size:1.25rem">${esc(cur.d.name)}</div><div class="s">${r.vers.length} Version${r.vers.length>1?'en':''}</div><div style="margin-top:12px">${r.vers.slice().reverse().map(v=>{const nc=rzChgAll().filter(c=>c.rez===r.id&&c.ver===v.n).length;
const fl=(v.note||'').split('\n')[0];
return `<details class="acc rz-v"><summary><span class="rz-vs"><b>v${v.n}</b><span class="s">${dde(v.date.slice(0,10)).replace(/\.\d{4}$/,'.')}</span>${v.n===cur.n?'<span class="badge">aktuell</span>':''}${v.st==='fav'?'<span class="badge">Favorit</span>':''}${v.st==='bad'?'<span class="badge u">verworfen</span>':''}${nc?`<span class="badge">${nc}×</span>`:''}<span class="nm rz-vn">${esc(fl)}</span></span></summary><div class="in">
<div class="s">${dde(v.date.slice(0,10))} ${v.date.slice(11,16)}${nc?` · ${nc}× gemischt`:''}${v.from&&v.from!==v.n-1?` · aufbauend auf v${v.from}`:''}</div>
${v.note?`<div class="nm" style="margin-top:6px;white-space:pre-wrap">${esc(v.note)}</div>`:''}
${v.diff&&v.diff.length?`<div class="rz-diff nm">${v.diff.slice(0,6).map(x=>`<div>${esc(x)}</div>`).join('')}${v.diff.length>6?`<div class="s">und ${v.diff.length-6} weitere</div>`:''}</div>`:''}
<div class="rz-lk"><button class="lnk" data-click="rzOpen_2" data-click-a0="${r.id}" data-click-a1="${v.n}">Ansehen</button><button class="lnk" data-click="rzEdit_2" data-click-a0="${r.id}" data-click-a1="${v.n}">Als Ausgangspunkt bearbeiten</button><button class="lnk" data-click="rzFork" data-click-a0="${r.id}" data-click-a1="${v.n}">Als neues Rezept speichern</button>${v.n!==cur.n?`<button class="lnk" data-click="rzDiffSheet" data-click-a0="${r.id}" data-click-a1="${v.n}">Unterschied zur aktuellen</button>`:''}<button class="lnk" data-click="rzMarkMenu" data-click-a0="${r.id}" data-click-a1="${v.n}">Markieren</button></div></div></details>`}).join('')}</div>`}
export function rzVerl(){return rzVerl_L2.apply(this,arguments)}
export function rzDiffSheet_L1(id,n){const r=rzGet(id);const a=rzVer(r,n).d,b=rzCurV(r).d;const L=rzDiff(a,b);
openSheet(`<h2>v${n} → v${rzCurV(r).n}</h2><div class="rz-diff nm" style="border:0;padding:0">${L.length?L.map(x=>`<div>${esc(x)}</div>`).join(''):'<div class="s">Kein Unterschied.</div>'}</div>`)}
export function rzDiffSheet(){return rzDiffSheet_L2.apply(this,arguments)}
export function rzMarkMenu_L1(id,n){const v=rzVer(rzGet(id),n);openSheet(`<h2>Version v${n} markieren</h2><div class="row" data-click="rzMark_fav" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Favorit</b><div class="s">Die Version, die dir am besten gefällt</div></div>${v.st==='fav'?ic('check','var(--pri)',18):''}</div><div class="row" data-click="rzMark_bad" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Verworfen</b><div class="s">Nicht weiterverfolgen</div></div>${v.st==='bad'?ic('check','var(--pri)',18):''}</div>${v.st?`<div class="row" data-click="rzMark" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Markierung entfernen</b></div></div>`:''}`)}
export function rzMarkMenu(){return rzMarkMenu_L2.apply(this,arguments)}
export function rzMark_L1(id,n,st){const v=rzVer(rzGet(id),n);v.st=v.st===st?'':st;save();Z.closeSheet();rzVerl()}
export function rzMark(){return rzMark_L2.apply(this,arguments)}
export function rzMisch(){const r=rzGet(Z.R.id);if(!r){tab('rez');return}const v=rzVer(r,Z.R.ver);const d=v.d;
if(!Z.RM||Z.RM.id!==r.id||Z.RM.ver!==v.n){Z.RM={id:r.id,ver:v.n,total:(Z.RC.id===r.id&&Z.RC.ver===v.n)?Z.RC.total:(Math.round(rzSum(d)*100)/100||100),ist:{},done:{},steps:{},touched:false};rzWake(true)}
const m=$('#main');const steps=d.mod.filter(x=>x.t==='schritt');
m.innerHTML=`<div class="rz-t nm" style="font-size:1.3rem">${esc(d.name)}</div><div class="s">Version ${v.n} · Mischen</div>
<div class="card" style="padding:12px 14px;margin-top:12px"><label class="fld" style="margin:0"><span>Gesamtmenge (g)</span><input id="rm_tot" inputmode="decimal" value="${rzIv(Z.RM.total)}" data-input="rmTot_value"></label></div>
<div class="rz-prog" id="rm_prog"></div><div id="rm_list"></div>
${steps.length?`<div class="cap" style="margin:18px 0 8px">Arbeitsschritte</div><div class="card">${steps.map((x,n)=>`<label class="rm-s"><input type="checkbox" ${Z.RM.steps[x.id]?'checked':''} data-change="rmStep_checked" data-change-a0="${x.id}"><div><b class="nm">${n+1}. ${esc(x.titel||'Schritt')}</b>${x.text?`<div class="nm" style="font-size:.9rem;white-space:pre-wrap">${esc(x.text)}</div>`:''}</div></label>`).join('')}</div>`:''}<div style="height:80px"></div>`;
rmList();
const old=document.getElementById('rzbar');if(old)old.remove();
$('#view').insertAdjacentHTML('beforeend',`<div class="rz-bar" id="rzbar"><button class="btn sec" data-click="back">Abbrechen</button><button class="btn" data-click="rmFinish">Fertig gemischt</button></div>`)}
export function rmRows(){const r=rzGet(Z.RM.id);const d=rzVer(r,Z.RM.ver).d;return {d,c:rzCheck(d,Z.RM.total)}}
export function rmList(){const {d,c}=rmRows();const box=document.getElementById('rm_list');if(!box)return;
box.innerHTML=d.phasen.map((p,pi)=>`<div class="cap nm" style="margin:16px 0 8px;text-transform:none;letter-spacing:0;font-size:.9rem">${esc(p.name)}</div><div class="card">${p.z.map((z,zi)=>{const x=c.rows.find(a=>a.pi===pi&&a.zi===zi);const soll=rzR(x.need);const ist=Z.RM.ist[z.id];
return `<div class="rm-r"><input type="checkbox" id="rmc_${z.id}" ${Z.RM.done[z.id]?'checked':''} data-change="rmChk_checked" data-change-a0="${z.id}" aria-label="Eingewogen"><div class="t" ${x.st==='dens'?`data-click="rzDens_draw" data-click-a0="${x.item.id}"`:''}><b class="nm">${esc(rzName(z)||'Zutat')}</b><div class="s"><span class="dot ${rzDot(x.st)}"></span>${rzStTxt(x)||'&nbsp;'}</div></div><div class="rm-soll">${rzG(soll)}<small> g</small></div><input class="rm-ist" inputmode="decimal" enterkeyhint="next" placeholder="${rzIv(soll)}" value="${ist!=null?rzIv(ist):''}" data-input="rmIst_value" data-input-a0="${z.id}" data-focus="rmFoc" data-keydown="rmKey" aria-label="Ist-Einwaage"></div>`}).join('')}</div>`).join('');rmProg()}
export function rmProg(){const {d}=rmRows();const all=d.phasen.flatMap(p=>p.z);const n=all.filter(z=>Z.RM.done[z.id]).length;const e=document.getElementById('rm_prog');if(e)e.innerHTML=`<div class="s" style="margin:12px 0 4px">${n} von ${all.length} Zutaten eingewogen</div><div class="bar" style="margin-top:0"><div style="width:${all.length?n/all.length*100:0}%"></div></div>`}
export function rmTot(v){const n=num(v);if(!(n>0))return;Z.RM.total=n;Z.RM.ist={};rmList()}
export function rmChk(zid,on){Z.RM.done[zid]=on;Z.RM.touched=true;rmProg()}
export function rmIst(zid,v){const n=num(v);if(n>=0&&String(v).trim()!=='')Z.RM.ist[zid]=n;else delete Z.RM.ist[zid];Z.RM.touched=true;if(n>0&&!Z.RM.done[zid]){Z.RM.done[zid]=true;const c=document.getElementById('rmc_'+zid);if(c)c.checked=true;rmProg()}}
export function rmFoc(e){setTimeout(()=>{try{e.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}},320)}
export function rmKey(ev,e){if(ev.key!=='Enter')return;ev.preventDefault();const a=[...document.querySelectorAll('.rm-ist')];const j=a.indexOf(e)+1;if(a[j])a[j].focus();else e.blur()}
export function rmStep(id,on){Z.RM.steps[id]=on;Z.RM.touched=true}
export function rzBase(i,g){if(!i||i.unk||!(g>0))return null;if(i.kind==='w')return g;if(i.kind==='v'&&i.dens>0)return g/i.dens;return null}
export function rzTake(i,g){const b=rzBase(i,g);if(b==null)return;i.total=Math.max(0,i.total-b)}
export function rmFinish(){const {d,c}=rmRows();const lines=c.rows.map(x=>({x,use:Z.RM.ist[x.z.id]!=null?Z.RM.ist[x.z.id]:rzR(x.need)}));
const undone=lines.filter(l=>!Z.RM.done[l.x.z.id]).length;
const anyAb=lines.some(l=>l.x.item&&rzBase(l.x.item,l.use)!=null);
const prev=lines.filter(l=>l.x.item).map(l=>{const i=l.x.item;const b=rzBase(i,l.use);
if(b==null)return anyAb?`<div class="rz-dl"><span class="nm">${esc(i.name)}</span><span class="s">${i.unk?'Menge unbekannt':`<button class="lnk" data-click="rzDens_rmFinish" data-click-a0="${i.id}">Dichte eintragen</button>`}</span></div>`:'';
return `<div class="rz-dl"><span class="nm">${esc(i.name)}</span><span>−${rzG(l.use)} g${b>i.total+1e-9?' <small class="amb">Lager reicht nicht</small>':''}</span></div>`}).join('');
openSheet(`<h2>Fertig gemischt</h2>${undone?`<div class="hint" style="margin:0 0 8px">${undone} Zutat${undone>1?'en sind':' ist'} noch nicht abgehakt. Es gelten die Sollwerte, wenn du keine Ist-Einwaage eingetragen hast.</div>`:''}
<div class="cap">Lagerabzug</div>${anyAb?prev:'<div class="s">Im Lager sind für diese Zutaten keine abziehbaren Mengen bekannt. Es wird nichts abgezogen.</div>'}
<label class="chk"><input type="radio" name="rmab" value="1" ${anyAb?'checked':''} ${anyAb?'':'disabled'}> Menge vom Lager abziehen</label><label class="chk"><input type="radio" name="rmab" value="0" ${anyAb?'':'checked'}> Nur die Charge speichern, nichts abziehen</label>
<label class="fld"><span>Notiz zur Charge</span><textarea id="rmnote" placeholder="optional, z. B. Konsistenz, Duft"></textarea></label>
<div class="btns"><button class="btn" data-click="rmDone">Charge speichern</button><button class="btn sec" data-click="closeSheet">Zurück</button></div>`)}
export function rmDone(){const {d,c}=rmRows();const r=rzGet(Z.RM.id);const lines=c.rows.map(x=>({x,use:Z.RM.ist[x.z.id]!=null?Z.RM.ist[x.z.id]:rzR(x.need)}));
const ab=(document.querySelector('input[name=rmab]:checked')||{}).value==='1';const note=val('rmnote').trim();const snap=JSON.stringify(Z.S);
const ch={id:uid(),rez:r.id,ver:Z.RM.ver,date:new Date().toISOString(),total:Z.RM.total,note,stars:0,abz:ab,lines:lines.map(l=>({n:rzName(l.x.z),item:l.x.item?l.x.item.id:'',soll:rzR(l.x.need),ist:l.use}))};
if(ab)lines.forEach(l=>rzTake(l.x.item,l.use));rzChgAll().push(ch);save();Z.RM=null;draftClear();rzWake(false);Z.closeSheet();Z.stack=[{name:'chgs',id:null}];Z.R={name:'chg',id:ch.id};draw();
if(ab)undoOffer('Abzug vom Lager',snap,JSON.stringify(Z.S),true);else toast('Charge gespeichert')}
export function rzChgOf(id){Z.stack.push(Z.R);Z.R={name:'chgs',id:null,rez:id};draw()}
export function rzChg_L1(){const c=rzChgAll().find(x=>x.id===Z.R.id);if(!c){tab('chgs');return}const r=rzGet(c.rez);const m=$('#main');const d=r?rzVer(r,c.ver).d:null;
m.innerHTML=`<div class="rz-t nm">${esc(d?d.name:'Gelöschtes Rezept')}</div><div class="s" style="margin-top:4px">Charge vom ${dde(c.date.slice(0,10))}, ${c.date.slice(11,16)} Uhr · Version ${c.ver} · ${nf(c.total)} g · ${c.abz?'vom Lager abgezogen':'ohne Lagerabzug'}</div>
<div class="cap" style="margin:18px 0 6px">Wie ist es geworden?</div><div class="rz-stars" id="rzst">${[1,2,3,4,5].map(n=>`<button data-click="rzStar" data-click-a0="${c.id}" data-click-a1="${n}" aria-label="${n} Sterne">${n<=(c.stars||0)?'★':'☆'}</button>`).join('')}</div>
<label class="fld"><span>Notizen</span><textarea data-input="rzChgNote_value" data-input-a0="${c.id}" placeholder="Konsistenz, Duft, Hautgefühl, was du beim nächsten Mal ändern willst">${esc(c.note)}</textarea></label>
<div class="cap" style="margin:18px 0 6px">Eingewogen</div><div class="card">${c.lines.map(l=>`<div class="rz-dl" style="padding:8px 14px"><span class="nm">${esc(l.n)}</span><span>${rzG(l.ist)} g${Math.abs(l.ist-l.soll)>0.001?` <small class="s">Soll ${rzG(l.soll)}</small>`:''}</span></div>`).join('')}</div>
<div class="btns">${r?`<button class="btn sec" data-click="rzOpen_2" data-click-a0="${r.id}" data-click-a1="${c.ver}">Rezept ansehen</button><button class="btn sec" data-click="rzMischStart" data-click-a0="${r.id}" data-click-a1="${c.ver}">Noch einmal mischen</button>`:''}</div>
<div style="text-align:center;margin-top:14px"><button class="lnk" style="color:var(--err)" data-click="rzChgDel" data-click-a0="${c.id}">Charge löschen</button></div>`}
export function rzChg(){return rzChg_L2.apply(this,arguments)}
export function rzStar(id,n){const c=rzChgAll().find(x=>x.id===id);c.stars=c.stars===n?0:n;save();const e=document.getElementById('rzst');if(e)e.innerHTML=[1,2,3,4,5].map(k=>`<button data-click="rzStar" data-click-a0="${id}" data-click-a1="${k}" aria-label="${k} Sterne">${k<=c.stars?'★':'☆'}</button>`).join('')}
Z.rzNT=null;
export function rzChgNote(id,v){const c=rzChgAll().find(x=>x.id===id);c.note=v;clearTimeout(Z.rzNT);Z.rzNT=setTimeout(save,500)}
export function rzChgDel(id){rzAsk('Charge löschen?','Der Eintrag wird entfernt. Mengen, die vom Lager abgezogen wurden, kommen nicht zurück.','Löschen',()=>{Z.S.chg=rzChgAll().filter(x=>x.id!==id);save();back()})}
export function rzCardHtml_L1(id,vn,o){o=Object.assign({foto:1,inci:1,eck:1,ablauf:1,sh:1},o||{});const r=rzGet(id);const v=rzVer(r,vn);const d=v.d;const sum=rzSum(d)||1;const inci=rzInci(d);
const sh=[];d.phasen.forEach(p=>p.z.forEach(z=>{const i=rzItem(z);const t=((i&&CM[i.cid]&&CM[i.cid].sh)||(i&&i.sh)||'').trim();if(t&&!sh.some(a=>a[0]===rzName(z)))sh.push([rzName(z),t])}));
const css='body{font:13px/1.5 Georgia,serif;margin:20px;color:#111}h1{font-size:24px;margin:0 0 2px}h2{font:600 11px/1 sans-serif;letter-spacing:.12em;text-transform:uppercase;margin:18px 0 6px;padding-bottom:4px;border-bottom:1px solid #888}table{border-collapse:collapse;width:100%}td{padding:3px 6px;border-bottom:1px solid #ddd;vertical-align:top}td.r{text-align:right;white-space:nowrap}.s{color:#555;font-size:11px;font-family:sans-serif}.p{font:600 12px sans-serif;margin:10px 0 2px}p{margin:2px 0 8px;white-space:pre-wrap}';
const meta=!o.eck?'':[d.zweck&&'Einsatzzweck: '+d.zweck,d.ph&&'Ziel-pH: '+d.ph,d.ergibt&&'Ergibt: '+d.ergibt,d.zeit&&'Zeitaufwand: '+rzZeit(d.zeit),d.grad&&'Schwierigkeit: '+d.grad].filter(Boolean).join(' · ');
const ph=r.photo&&o.foto?`<img src="${r.photo}" alt="" style="float:right;max-width:38%;max-height:60mm;object-fit:cover;border-radius:6px;margin:0 0 8px 14px">`:'';
const body=`${ph}<h1>${esc(d.name)}</h1><div class="s">Version ${v.n} · ${dde(v.date.slice(0,10))}${meta?' · '+esc(meta):''}</div>
${rzHeadHtml(d,sum)}${d.phasen.map(p=>`${p.typ||d.phasen.length>1?`<div class="p">${esc(p.name)}</div>`:''}<table>${p.z.map(z=>`<tr><td>${esc(rzName(z))}</td><td class="r">${nf(z.g,2)} g</td><td class="r s">${nf(z.g/sum*100,1)} %</td></tr>`).join('')}</table>`).join('')}${rzHeadList(d).multi?'':`<div class="s" style="margin-top:4px">Summe ${nf(sum,2)} g</div>`}
${d.mod.length&&o.ablauf?`<h2>Ablauf und Hinweise</h2>${d.mod.map((x,n)=>`<div class="p">${x.t==='schritt'?d.mod.slice(0,n+1).filter(y=>y.t==='schritt').length+'. ':''}${esc(x.titel||RZMT[x.t][0])}${x.t!=='schritt'&&x.titel?` <span class="s">(${RZMT[x.t][0]})</span>`:''}</div>${x.text?`<p>${esc(x.text)}</p>`:''}`).join('')}`:''}
${inci.text&&o.inci?`<h2>INCI-Deklaration (Entwurf)</h2><p>${esc(inci.text)}</p>`:''}
${sh.length&&o.sh?`<h2>Hinweise zu Rohstoffen</h2>${sh.map(a=>`<div class="p">${esc(a[0])}</div><p>${esc(a[1])}</p>`).join('')}`:''}
<div class="s" style="margin-top:18px">INCIheinz · privates Rezeptbuch</div>`;return {css,body,title:d.name}}
export function rzCardHtml(){return rzCardHtml_L2.apply(this,arguments)}
export function rzPrintDoc_L1(css,title,body){const h='<!doctype html><html><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>'+css+'</style></head><body>'+body+'</bo'+'dy></ht'+'ml>';
const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Drucken nicht möglich')}setTimeout(()=>f.remove(),120000)};f.srcdoc=h}
export function rzPrintDoc(){return rzPrintDoc_L2.apply(this,arguments)}
export function rzPrint(id,vn){const x=rzCardHtml(id,vn);rzPrintDoc(x.css,x.title,x.body)}
export function rzPrintBook(){Z.RZX={kind:'book',ids:rzPubDefaultIds('book'),fmt:'pdf',o:{foto:1,eck:1,ablauf:1,inci:1,sh:1}};rzPubGo()}
Object.assign(ACTIONS,{
  "rzNewPhase":function(event,a){rzNewPhase(a[0])},
  "rzNewPhase_2":function(event,a){rzNewPhase('')},
  "rzF_name_value":function(event,a){rzF('name',this.value)},
  "rzEdPhoto":function(event,a){rzEdPhoto()},
  "rzF_zweck_value":function(event,a){rzF('zweck',this.value)},
  "rzF_ph_value":function(event,a){rzF('ph',this.value)},
  "rzF_zeit_value":function(event,a){rzF('zeit',this.value)},
  "rzF_ergibt_value":function(event,a){rzF('ergibt',this.value)},
  "rzAddPhase":function(event,a){rzAddPhase()},
  "rzAddMod":function(event,a){rzAddMod()},
  "RE_photo_RE":function(event,a){Z.RE.photo='';Z.RE.dirty=true;rzEd()},
  "rzF_grad_rzEd":function(event,a){rzF('grad',a[0]);rzEd()},
  "rzPickZ":function(event,a){rzPickZ(V(a[0]),-1)},
  "rzScaleSheet":function(event,a){rzScaleSheet()},
  "rzModO_open":function(event,a){rzModO(V(a[0]),this.open)},
  "rzDrag_rz_dw":function(event,a){rzDrag(event,'.rz-dw',rzModOrder)},
  "preventDefault_stopPropagation":function(event,a){event.preventDefault();event.stopPropagation()},
  "rzMod_titel_value":function(event,a){rzMod(V(a[0]),'titel',this.value)},
  "rzMod_text_value":function(event,a){rzMod(V(a[0]),'text',this.value)},
  "rzModMove":function(event,a){rzModMove(V(a[0]),-1)},
  "rzModMove_2":function(event,a){rzModMove(V(a[0]),1)},
  "rzModDel":function(event,a){rzModDel(V(a[0]))},
  "rzAddMod_2":function(event,a){rzAddMod(V(a[0]))},
  "rzMod_titel_rzEd":function(event,a){rzMod(V(a[0]),'titel',a[1]);rzEd()},
  "rzSave":function(event,a){rzSave()},
  "rzZMenu":function(event,a){rzZMenu(V(a[0]),V(a[1]))},
  "rzZg_value":function(event,a){rzZg(V(a[0]),V(a[1]),this.value)},
  "rzZU":function(event,a){rzZU(V(a[0]),V(a[1]))},
  "rzDrag_rz_ph":function(event,a){rzDrag(event,'.rz-ph',rzPhOrder)},
  "rzPh_value":function(event,a){rzPh(V(a[0]),this.value)},
  "rzPhMenu":function(event,a){rzPhMenu(V(a[0]))},
  "rzAssign":function(event,a){rzAssign(V(a[0]))},
  "rzAssignDo":function(event,a){rzAssignDo()},
  "rzAsTog_checked":function(event,a){rzAsTog(a[0],this.checked)},
  "rzMoveOne":function(event,a){rzMoveOne(V(a[0]),V(a[1]),V(a[2]))},
  "rzScaleDo":function(event,a){rzScaleDo()},
  "document_getElementById_rzs_t":function(event,a){document.getElementById('rzs_t').value=a[0]},
  "RZSU_g_parentNode":function(event,a){Z.RZSU='g';this.parentNode.children[0].className='on';this.parentNode.children[1].className=''},
  "RZSU_ml_parentNode":function(event,a){Z.RZSU='ml';this.parentNode.children[0].className='';this.parentNode.children[1].className='on'},
  "closeSheet_rzAssign":function(event,a){Z.closeSheet();rzAssign(V(a[0]))},
  "rzPhDel":function(event,a){rzPhDel(V(a[0]))},
  "rzPhType":function(event,a){rzPhType(V(a[0]),a[1])},
  "rzPhMove":function(event,a){rzPhMove(V(a[0]),-1)},
  "rzPhMove_2":function(event,a){rzPhMove(V(a[0]),1)},
  "closeSheet_rzPickZ":function(event,a){Z.closeSheet();rzPickZ(V(a[0]),V(a[1]))},
  "rzZDel":function(event,a){rzZDel(V(a[0]),V(a[1]))},
  "rzConfirmZ":function(event,a){rzConfirmZ(a[0])},
  "rzNewRaw":function(event,a){rzNewRaw(V(a[0]),V(a[1]))},
  "rzMoveSheet":function(event,a){rzMoveSheet(V(a[0]),V(a[1]))},
  "rzZMove":function(event,a){rzZMove(V(a[0]),V(a[1]),-1)},
  "rzZMove_2":function(event,a){rzZMove(V(a[0]),V(a[1]),1)},
  "rzPickList":function(event,a){rzPickList()},
  "rzSetZ_i":function(event,a){rzSetZ('i',a[0])},
  "rzSetZ_c":function(event,a){rzSetZ('c',a[0])},
  "rzSetZ_t":function(event,a){rzSetZ('t')},
  "rzAblauf":function(event,a){rzAblauf()},
  "rzNewMod":function(event,a){rzNewMod(a[0])},
  "rzDoSave":function(event,a){rzDoSave()},
  "rzOpen_2":function(event,a){rzOpen(a[0],V(a[1]))},
  "rzMarkMenu":function(event,a){rzMarkMenu(a[0],V(a[1]))},
  "rzDiffSheet":function(event,a){rzDiffSheet(a[0],V(a[1]))},
  "rzMark_fav":function(event,a){rzMark(a[0],V(a[1]),'fav')},
  "rzMark_bad":function(event,a){rzMark(a[0],V(a[1]),'bad')},
  "rzMark":function(event,a){rzMark(a[0],V(a[1]),'')},
  "rmTot_value":function(event,a){rmTot(this.value)},
  "rmStep_checked":function(event,a){rmStep(a[0],this.checked)},
  "rmFinish":function(event,a){rmFinish()},
  "rmChk_checked":function(event,a){rmChk(a[0],this.checked)},
  "rmIst_value":function(event,a){rmIst(a[0],this.value)},
  "rmFoc":function(event,a){rmFoc(this)},
  "rmKey":function(event,a){rmKey(event,this)},
  "rzDens_rmFinish":function(event,a){rzDens(a[0],()=>rmFinish())},
  "rmDone":function(event,a){rmDone()},
  "openChg":function(event,a){Z.stack.push(Z.R);Z.R={name:'chg',id:a[0]};draw()},
  "rzChgNote_value":function(event,a){rzChgNote(a[0],this.value)},
  "rzChgDel":function(event,a){rzChgDel(a[0])},
  "rzStar":function(event,a){rzStar(a[0],V(a[1]))}
});
export const DEMO_NOTE='Testdaten – Zusammensetzung nicht geprüft, nicht zum Nachmischen';
export function demoBlockHtml(){return demoBlockHtml_L3.apply(this,arguments)}
export function sheetSettings_L3(){sheetSettings_L2();const s=shEl();if(!s||!Z.S.expert)return;s.insertAdjacentHTML('beforeend',demoBlockHtml())}
export function demoAsk(){openSheet(`<h2>Testdaten laden?</h2><div style="font-size:.92rem">Es werden ${DEMO.rez.length} Beispielrezepte angelegt und die dafür nötigen Rohstoffe in üblichen Packungsgrößen als vorhanden eingetragen. Bei Rohstoffen, die du schon hast, wird höchstens eine fehlende Dichte ergänzt. Die Zusammensetzungen sind nicht geprüft und nicht zum Nachmischen gedacht. Du kannst alles wieder entfernen.</div><div class="btns"><button class="btn" data-click="demoLoad">Laden</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function demoLoad(){const snap=JSON.stringify(Z.S);if(!Z.S.rez)Z.S.rez=[];const ex=new Set(Z.S.rez.filter(r=>r.demo||r.bsp).map(r=>r.demo||r.bsp));
const today10=new Date().toISOString().slice(0,10);const mh=new Date();mh.setMonth(mh.getMonth()+20);const mhd=mh.toISOString().slice(0,10);
const idOf={};DEMO.stock.forEach(s=>{const c=CM[s.cid];if(!c)return;let it=Z.S.items.find(x=>x.cid===s.cid)||Z.S.items.find(x=>FOLD(x.name)===FOLD(c.n));
if(!it){it=Z.mk(c,{kind:s.kind,total:s.total,dens:s.dens||0,min:Math.round(s.total*0.2),mhd,demo:true,vessels:[{id:uid(),typ:s.kind==='v'?'flasche':'dose',nr:1,cap:s.pack,amount:s.total,ort:'Regal'}],verw:'Testdaten'});Z.S.items.push(it)}
else if(it.kind==='v'&&!(it.dens>0)&&s.dens)it.dens=s.dens;
idOf[s.cid]=it.id});
Z.S.rez.filter(r=>r.bsp).forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>{if(!z.item&&z.cid&&idOf[z.cid])z.item=idOf[z.cid]}))));
let nr=0;DEMO.rez.forEach(r=>{if(ex.has(r.key))return;const now=new Date().toISOString();
const d={name:r.name,zweck:r.zweck,ph:r.ph,ergibt:r.ergibt,zeit:r.zeit,grad:r.grad,phasen:r.phasen.map(p=>({id:uid(),typ:p.typ,name:p.name,z:p.z.map(z=>({id:uid(),item:z.cid?idOf[z.cid]||'':'',cid:z.cid||'',name:z.name||'',g:z.g}))})),mod:r.mod.map(m=>({id:uid(),t:m.t,titel:m.titel,text:m.text}))};
Z.S.rez.push({id:uid(),created:now,demo:r.key,vers:[{n:1,date:now,note:DEMO_NOTE,diff:[],from:0,st:'',d}]});nr++});
save();Z.closeSheet();undoOffer('Testdaten geladen',snap,JSON.stringify(Z.S),true);tab('rez');toast(nr+' Rezepte geladen')}
export function demoRmAsk(){const c=demoCount();openSheet(`<h2>Testdaten entfernen?</h2><div style="font-size:.92rem">Entfernt ${c.r} Testrezepte samt ihren Chargen und ${c.i} Testrohstoffe. Alles, was du selbst angelegt hast, bleibt.</div><div class="btns"><button class="btn danger" data-click="demoRm">Entfernen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function demoRm_L1(){const snap=JSON.stringify(Z.S);const ids=new Set(Z.S.rez.filter(r=>r.demo).map(r=>r.id));Z.S.rez=Z.S.rez.filter(r=>!r.demo);if(Z.S.chg)Z.S.chg=Z.S.chg.filter(c=>!ids.has(c.rez));
Z.S.rez.filter(r=>r.bsp).forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>{const it=z.item&&getI(z.item);if(it&&it.demo)z.item=''}))));
const mine=new Set();Z.S.rez.forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>z.item&&mine.add(z.item)))));
Z.S.items=Z.S.items.filter(i=>!i.demo||mine.has(i.id));
save();Z.closeSheet();undoOffer('Testdaten entfernt',snap,JSON.stringify(Z.S),true);tab('rez');toast('Testdaten entfernt')}
export function demoRm(){return demoRm_L2.apply(this,arguments)}
Z.RZDN=null;
export function rzDens(id,after){const i=getI(id);if(!i)return;Z.RZDN={id,after};
openSheet(`<h2 class="nm">${esc(i.name)}</h2><div style="font-size:.92rem;line-height:1.45">Mit der Dichte rechnet die App Gramm im Rezept in Milliliter im Lager um. Du findest sie auf dem Datenblatt, bei Ölen liegt sie meist bei 0,91 bis 0,93 g/ml.</div>
<label class="fld"><span>Dichte (g/ml)</span><input id="dn" inputmode="decimal" placeholder="z. B. 0,92" value="${i.dens>0?nf(i.dens,3):''}"></label>
<div class="btns"><button class="btn" data-click="rzDensSave">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function rzDensSave(){const i=getI(Z.RZDN.id);const n=num(val('dn'));if(!(n>0.3&&n<3)){toast('Bitte eine Dichte zwischen 0,3 und 3 eintragen');return}
i.dens=n;i.chg=today();save();Z.closeSheet();const a=Z.RZDN.after;Z.RZDN=null;toast('Dichte gespeichert');if(a)a()}
Object.assign(ACTIONS,{
  "demoAsk":function(event,a){demoAsk()},
  "freshAsk":function(event,a){freshAsk()},
  "demoRmAsk":function(event,a){demoRmAsk()},
  "demoLoad":function(event,a){demoLoad()},
  "demoRm":function(event,a){demoRm()},
  "rzDensSave":function(event,a){rzDensSave()}
});
export function rzDrag(ev,sel,done){if(ev.button>0)return;ev.preventDefault();ev.stopPropagation();const g=ev.currentTarget;const item=g.closest(sel);if(!item)return;const cont=item.parentElement;const main=document.getElementById('main');
cont.classList.add('rz-dragging');const r0=item.getBoundingClientRect();
Z.DRG={item,cont,sel,main,done,g,grab:Math.min(ev.clientY-r0.top,Math.max(r0.height-6,6)),y:ev.clientY,pid:ev.pointerId};item.classList.add('rz-drag-on');
window.addEventListener('pointermove',rzDragMove);window.addEventListener('pointerup',rzDragEnd);window.addEventListener('pointercancel',rzDragEnd);
try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
Z.DRG.timer=setInterval(rzDragTick,16);rzDragTick()}
export function rzDragMove(ev){if(Z.DRG)Z.DRG.y=ev.clientY}
export function rzDragTick(){const d=Z.DRG;if(!d)return;const mr=d.main.getBoundingClientRect();if(d.y<mr.top+70)d.main.scrollTop-=12;else if(d.y>mr.bottom-70)d.main.scrollTop+=12;
d.item.style.transform='';const h=d.item.getBoundingClientRect().height;const cy=d.y-d.grab+h/2;
const sibs=[...d.cont.children].filter(e=>e!==d.item&&e.matches(d.sel));let before=null;for(const s of sibs){const r=s.getBoundingClientRect();if(cy<r.top+r.height/2){before=s;break}}
const cur=d.item.nextElementSibling&&d.item.nextElementSibling.matches(d.sel)?d.item.nextElementSibling:(()=>{let n=d.item.nextElementSibling;while(n&&!n.matches(d.sel))n=n.nextElementSibling;return n})();
if(before!==cur){if(before)d.cont.insertBefore(d.item,before);else d.cont.appendChild(d.item)}
d.item.style.transform='';const top0=d.item.getBoundingClientRect().top;d.item.style.transform=`translateY(${d.y-d.grab-top0}px)`}
export function rzDragEnd(){const d=Z.DRG;if(!d)return;Z.DRG=null;clearInterval(d.timer);window.removeEventListener('pointermove',rzDragMove);window.removeEventListener('pointerup',rzDragEnd);window.removeEventListener('pointercancel',rzDragEnd);
d.item.style.transform='';d.item.classList.remove('rz-drag-on');d.cont.classList.remove('rz-dragging');
const ids=[...d.cont.children].filter(e=>e.matches(d.sel)).map(e=>e.dataset.id);d.done(ids)}
export function rzPhotoSheet(cb){Z.RZPHCB=cb;openSheet(`<h2>Foto des fertigen Produkts</h2><div class="s" style="margin:4px 0 10px">Das Foto liegt nur auf deinem Gerät. Du kannst es später auf Rezeptkarten und in Publikationen verwenden.</div><div class="btns col"><button class="btn" data-click="rzPhotoGo_cam">Kamera</button><button class="btn sec" data-click="rzPhotoGo_gal">Galerie</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
export function rzPhotoMenu(id){const r=rzGet(id);if(!r)return;
openSheet(`<h2>Foto</h2>${rowH(['photo',r.photo?'Foto ändern':'Foto hinzufügen','',["rzPhotoSheet_u_rzGet",id]])}${r.photo?rowH(['trash','Foto entfernen','',`closeSheet();delete rzGet('${id}').photo;save();draw()`,'var(--err)']):''}`)}
export const mcap=t=>`<div class="cap" style="margin:12px 0 0">${t}</div>`;
export const mrows=a=>a.map(x=>rowH([x[0],x[1],x[3]||'',x[2]])).join('');
export function rzImportOpen_L1(){if(!Z.RZIM)return;const d=Z.RZIM.d;Z.RZIM=null;Z.RE={id:null,base:0,d:rzPoolFix(d),dirty:true,photo:''};Z.closeSheet();if(Z.R.name==='reze')Z.R={name:'reze',id:null};else{Z.stack.push(Z.R);Z.R={name:'reze',id:null}}draw();toast('Rezept übernommen. Prüfe die Angaben und speichere es.')}
export const RZPUB={
card:{ic:'tag',t:'Rezeptkarte',s:'Ein Rezept pro Seite, zum Drucken oder als PDF speichern',need:'Zutaten, Eckdaten, Ablauf und Hinweise, Foto',fm:[['pdf','PDF / Drucken','zum Ansehen, Drucken oder Senden']],opts:[['foto','Foto'],['eck','Eckdaten'],['ablauf','Ablauf und Hinweise'],['inci','INCI-Entwurf'],['sh','Hinweise zu Rohstoffen']]},
book:{ic:'book',t:'Rezeptbuch',s:'Mehrere Rezepte in einem Dokument, mit Titelseite und Inhaltsverzeichnis',need:'Zutaten, Eckdaten, Ablauf und Hinweise, Foto',fm:[['pdf','PDF / Drucken','zum Ansehen, Drucken oder Senden']],opts:[['foto','Foto'],['eck','Eckdaten'],['ablauf','Ablauf und Hinweise'],['inci','INCI-Entwurf'],['sh','Hinweise zu Rohstoffen']]},
chg:{ic:'list',t:'Chargenprotokoll',s:'Tabelle deiner Chargen mit Soll- und Ist-Mengen',need:'Chargen aus der Werkbank, Bewertung und Notizen',fm:[['xlsx','Excel (.xlsx)','öffnet sich überall korrekt'],['csv','CSV (.csv)','UTF-8 mit Semikolon, für Tabellen-Programme'],['pdf','PDF','zum Ansehen, Drucken oder Senden'],['txt','Text','kopieren oder teilen']],opts:[]},
txt:{ic:'export',t:'Rezepte als Text',s:'Gut lesbar, zum Kopieren oder Ablegen. Die App kann ihn über Import wieder einlesen',need:'Zutaten, Phasen, Ablauf und Hinweise, Eckdaten',fm:[['view','Anzeigen und kopieren','zum Einfügen in Messenger oder Notizen'],['file','Datei (.txt)','speichern oder teilen']],opts:[]},
json:{ic:'shield',t:'Rezeptdaten (.json)',s:'Ausgewählte Rezepte mit allen Versionen als Datei, zum Übertragen auf ein anderes Gerät. Die Sicherung der ganzen App liegt unter Einstellungen',need:'alles, was du im Rezeptbuch gepflegt hast',fm:[],opts:[['chg','Chargen'],['foto','Fotos']]}};
export function rzPubDefaultIds(kind){const all=rzAll();let l=all.filter(r=>!r.demo);if(!l.length)l=all.slice();if(kind==='chg')l=l.filter(r=>rzChgAll().some(c=>c.rez===r.id));return new Set(l.map(r=>r.id))}
export function rzTextOf_L1(id,vn){const r=rzGet(id);const v=rzVer(r,vn||rzCurV(r).n);const d=v.d;const sum=rzSum(d);const L=[d.name,'Version '+v.n+' · '+dde(v.date.slice(0,10))];
if(d.zweck)L.push('Einsatzzweck: '+d.zweck);if(d.ph)L.push('Ziel-pH: '+d.ph);if(d.ergibt)L.push('Ergibt: '+d.ergibt);if(d.zeit)L.push('Zeitaufwand: '+rzZeit(d.zeit));if(d.grad)L.push('Schwierigkeit: '+d.grad);
const hl=rzHeadList(d);if(hl.multi){L.push('','Zutaten gesamt');hl.rows.forEach(x=>L.push(rzIv(x.g)+' g '+x.n));L.push('Summe: '+rzIv(sum)+' g','','Phasen')}else L.push('','Zutaten');d.phasen.forEach(p=>{if(!p.z.length)return;if(p.typ||d.phasen.length>1)L.push('',p.name+':');p.z.forEach(z=>L.push(rzIv(z.g)+' g '+rzName(z)))});if(!hl.multi)L.push('Summe: '+rzIv(sum)+' g');
const st=d.mod.filter(m=>m.t==='schritt');if(st.length){L.push('','Zubereitung');let n=0;d.mod.forEach(m=>{if(m.t==='schritt'){n++;L.push(n+'. '+[m.titel,m.text].filter(Boolean).join(': '))}})}
d.mod.filter(m=>m.t!=='schritt').forEach(m=>{const k={hinweis:m.titel||'Hinweis',halt:'Haltbarkeit',abfuell:'Abfüllung',notiz:m.titel||'Notiz'}[m.t];L.push('',k+': '+(m.text||''))});
const inci=rzInci(d).text;if(inci)L.push('','INCI (Entwurf): '+inci);return L.join('\n')}
export function rzTextOf(){return rzTextOf_L3.apply(this,arguments)}
export function rzPubGo_L1(){const p=RZPUB[Z.RZX.kind];const ids=[...Z.RZX.ids].filter(rzGet);if(!ids.length){toast('Bitte mindestens ein Rezept wählen');return}
const L=ids.map(rzGet).sort((a,b)=>FOLD(rzCurV(a).d.name)<FOLD(rzCurV(b).d.name)?-1:1);const o=Z.RZX.o;
if(Z.RZX.kind==='card'||Z.RZX.kind==='book'){if(Z.RZX.kind==='card'&&Z.RZX.fmt==='txt'){sheetText(L.map(r=>rzTextOf(r.id)).join('\n\n----------\n\n'));return}
let css='';const pages=L.map((r,n)=>{const x=rzCardHtml(r.id,rzCurV(r).n,o);css=x.css;return '<div style="'+(n<L.length-1?'page-break-after:always':'')+'">'+x.body+'</div>'}).join('');
let front='';if(Z.RZX.kind==='book'){front=`<div style="page-break-after:always;text-align:center;padding-top:70mm"><h1 style="font-size:34px">Mein Rezeptbuch</h1><div class="s">${L.length} Rezept${L.length===1?'':'e'} · ${dde(today())}</div></div><div style="page-break-after:always"><h2>Inhalt</h2>${L.map(r=>`<div style="padding:4px 0;border-bottom:1px solid #ddd">${esc(rzCurV(r).d.name)}</div>`).join('')}</div>`}
Z.closeSheet();rzPrintDoc(css,Z.RZX.kind==='book'?'INCIheinz Rezeptbuch':rzCurV(L[0]).d.name,front+pages);return}
if(Z.RZX.kind==='chg'){const cs=rzChgAll().filter(c=>Z.RZX.ids.has(c.rez)).sort((a,b)=>a.date<b.date?-1:1);if(!cs.length){toast('Für diese Auswahl gibt es noch keine Charge');return}
const head=['Datum','Rezept','Version','Gesamtmenge (g)','Zutat','Soll (g)','Ist (g)','Bewertung','Notiz'];const rows=[];
cs.forEach(c=>{const r=rzGet(c.rez);const nm=r?rzVer(r,c.ver).d.name:'Gelöschtes Rezept';c.lines.forEach((l,n)=>rows.push([dde(c.date.slice(0,10)),nm,'v'+c.ver,c.total,l.n,Math.round(l.soll*100)/100,Math.round(l.ist*100)/100,n===0&&c.stars?'★'.repeat(c.stars):'',n===0?c.note||'':'']))});
const txt=cs.map(c=>{const r=rzGet(c.rez);return (r?rzVer(r,c.ver).d.name:'Gelöschtes Rezept')+' · '+dde(c.date.slice(0,10))+' · v'+c.ver+' · '+nf(c.total)+' g'+(c.stars?' · '+'★'.repeat(c.stars):'')+'\n'+c.lines.map(l=>'  '+rzG(l.ist)+' g '+l.n+(Math.abs(l.ist-l.soll)>0.001?' (Soll '+rzG(l.soll)+' g)':'')).join('\n')+(c.note?'\n  Notiz: '+c.note:'')}).join('\n\n');
outFile('INCIheinz-Chargen-'+today(),head,rows,Z.RZX.fmt,txt,'Chargen');return}
if(Z.RZX.kind==='txt'){const txt=L.map(r=>rzTextOf(r.id)).join('\n\n----------\n\n');if(Z.RZX.fmt==='file'){dl22('INCIheinz-Rezepte-'+today()+'.txt',new Blob(['﻿'+txt],{type:'text/plain;charset=utf-8'}));Z.closeSheet();toast('Textdatei gespeichert')}else sheetText(txt);return}
if(Z.RZX.kind==='json'){const rez=L.map(r=>{const c=rzClone(r);if(!o.foto)delete c.photo;return c});const d={app:'INCIheinz-Rezepte',v:2,date:new Date().toISOString(),rez,chg:o.chg?rzChgAll().filter(c=>Z.RZX.ids.has(c.rez)):[]};
dl22('INCIheinz-Rezepte-'+today()+'.json',new Blob([JSON.stringify(d)],{type:'application/json'}));Z.closeSheet();toast('Rezeptdaten gespeichert')}}
export function rzPubGo(){return rzPubGo_L2.apply(this,arguments)}
export const mAppBlock2=()=>mcap('Für die ganze App')+mrows([['gear','Einstellungen',"sheetAppSet",'Sprache, Sicherung, Rückgängig, Anleitung, Info, Expertenmodus']]);
export function sheetMehr_L4(){const rz=document.getElementById('app')&&document.getElementById('app').classList.contains('rez');
if(rz)openSheet(mrows([['stat','Statistik',"rzStatSheet",'Rezepte, Chargen, häufige Zutaten']])+mcap('Drucken &amp; Gestalten')+mrows([['book','Rezepte &amp; Chargen',"sheetRzExport_pub",'Rezepte wählen, Vorlage wählen, drucken']])+mcap('Daten')+mrows([['import','Import',"sheetRzImport_2",'Rezepte aus Text, Foto oder Datei'],['export','Export',"sheetRzExport_data",'Listen: Rezepte als Text, Chargentabelle'],['export','Rezept teilen',"sheetRzShare_2",'Ein fertiges Rezept als schönes PDF verschicken']])+mcap('Voreinstellungen Rezeptbuch')+mrows([['gear','Module &amp; Ablauf',"sheetRzSet",'Bausteine und Standard-Ablauf']])+mAppBlock2());
else openSheet(mrows([['stat','Statistik',"closeSheet_go_stat"]])+mcap('Drucken &amp; Gestalten')+mrows([['tag','Etiketten',"sheetLabels",'Rohstoffe wählen, Vorlage wählen, drucken']])+mcap('Daten')+mrows([['import','Import',"sheetImport",'Artikel und Preise aus Listen'],['export','Export',"sheetExpOpen",'Listen: Einkaufsliste, Bestandstabelle']])+mcap('Voreinstellungen Lager')+mrows([['gear','Lagerorte &amp; Lieferanten',"sheetLagerSet",'Orte für Gefäße, Versandkosten je Lieferant']])+mAppBlock2())}
export const PDFX={A:[0.31,0.43,0.35],G:[0.42,0.42,0.42],K:[0.1,0.1,0.1],L:[0.82,0.84,0.82]};
export const CP1252={8364:128,8218:130,402:131,8222:132,8230:133,8224:134,8225:135,710:136,8240:137,352:138,8249:139,338:140,381:142,8216:145,8217:146,8220:147,8221:148,8226:149,8211:150,8212:151,732:152,8482:153,353:154,8250:155,339:156,382:158,376:159,8239:32,160:32,8201:32,8202:32};
export function pdfHex(s){let h='';for(const ch of String(s)){let c=ch.codePointAt(0);if(c>255||(c>=128&&c<160))c=CP1252[c]||63;else if(c<32)c=32;h+=(c<16?'0':'')+c.toString(16)}return '<'+h+'>'}
Z.PDFCTX=null;
export function pdfW(s,sz,b){if(!Z.PDFCTX)Z.PDFCTX=document.createElement('canvas').getContext('2d');Z.PDFCTX.font=(b?'bold ':'')+'100px Arial, Helvetica, "Liberation Sans", sans-serif';return Z.PDFCTX.measureText(String(s)).width*sz/100}
export function pdfWrap_L1(s,w,sz,b){const out=[];String(s==null?'':s).split(/\r?\n/).forEach(par=>{if(!par.trim()){out.push('');return}let line='';par.split(/\s+/).filter(Boolean).forEach(word=>{const t=line?line+' '+word:word;if(pdfW(t,sz,b)<=w||!line)line=t;else{out.push(line);line=word}
while(pdfW(line,sz,b)>w&&line.length>1){let k=line.length-1;while(k>1&&pdfW(line.slice(0,k),sz,b)>w)k--;out.push(line.slice(0,k));line=line.slice(k)}});out.push(line)});return out}
export function pdfWrap(){return pdfWrap_L2.apply(this,arguments)}
export function pdfJpeg(url){const m=/^data:image\/jpe?g;base64,(.+)$/.exec(url||'');if(!m)return null;const bin=atob(m[1]);const u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
let i=2;while(i<u.length){if(u[i]!==0xFF){i++;continue}const mk=u[i+1];if(mk>=0xC0&&mk<=0xC3){return {data:u,h:u[i+5]*256+u[i+6],w:u[i+7]*256+u[i+8],n:u[i+9]}}const len=u[i+2]*256+u[i+3];i+=2+len}return null}
export function pdfBuild(pages,imgs){const enc=new TextEncoder();const parts=[];let off=0;const offs=[];const add=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);off+=b.length};
const nI=imgs.length;const firstImg=5;const firstPage=firstImg+nI;const N=pages.length;
const obj=(n,body)=>{offs[n]=off;add(n+' 0 obj\n'+body+'\nendobj\n')};
add('%PDF-1.4\n%âãÏÓ\n');offs.length=0;
obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
obj(2,'<< /Type /Pages /Kids ['+pages.map((_,k)=>(firstPage+k*2)+' 0 R').join(' ')+'] /Count '+N+' >>');
obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
obj(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
imgs.forEach((im,k)=>{offs[firstImg+k]=off;add((firstImg+k)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /'+(im.n===1?'DeviceGray':'DeviceRGB')+' /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.data.length+' >>\nstream\n');add(im.data);add('\nendstream\nendobj\n')});
const xo=imgs.map((_,k)=>'/Im'+k+' '+(firstImg+k)+' 0 R').join(' ');
pages.forEach((c,k)=>{const pn=firstPage+k*2;obj(pn,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>'+(xo?' /XObject << '+xo+' >>':'')+' >> /Contents '+(pn+1)+' 0 R >>');
offs[pn+1]=off;add((pn+1)+' 0 obj\n<< /Length '+c.length+' >>\nstream\n'+c+'\nendstream\nendobj\n')});
const total=firstPage+N*2;const xr=off;let x='xref\n0 '+total+'\n0000000000 65535 f \n';for(let n=1;n<total;n++)x+=String(offs[n]).padStart(10,'0')+' 00000 n \n';
add(x+'trailer\n<< /Size '+total+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}
export const TT=s=>{try{return typeof trStr==='function'?trStr(s):s}catch(e){return s}};
export function rzPdf_L1(id,vn,o){o=Object.assign({foto:1,eck:1,ablauf:1,inci:1},o||{});const r=rzGet(id);const v=rzVer(r,vn||rzCurV(r).n);const d=v.d;const sum=rzSum(d)||1;
const M=54,CW=487,TOP=54,BOT=788;const pages=[];const imgs=[];let c='',y=TOP;
const col=a=>a.join(' ');
const T=(x,yy,s,sz,b,cl,al)=>{if(s===''||s==null)return;if(Z.DOCL)s=TT(String(s));let xx=x;if(al==='r')xx=x-pdfW(s,sz,b);c+='BT /'+(b?'F2':'F1')+' '+sz+' Tf '+col(cl||PDFX.K)+' rg '+xx.toFixed(2)+' '+(842-yy).toFixed(2)+' Td '+pdfHex(s)+' Tj ET\n'};
const LN=(x1,yy,x2,cl,w)=>{c+=col(cl||PDFX.L)+' RG '+(w||0.5)+' w '+x1+' '+(842-yy)+' m '+x2+' '+(842-yy)+' l S\n'};
const newPage=()=>{if(c)pages.push(c);c='';y=TOP};
const need=h=>{if(y+h>BOT)newPage()};
const para=(s,sz,b,cl,x,w,lh)=>{x=x==null?M:x;w=w||CW;lh=lh||sz*1.45;pdfWrap(s,w,sz,b).forEach(l=>{need(lh);T(x,y+sz,l,sz,b,cl);y+=lh})};
const head=s=>{need(40);y+=14;T(M,y+9,s.toUpperCase().split('').join(String.fromCharCode(8201)),8.5,true,PDFX.A);y+=15;LN(M,y,M+CW,PDFX.A,0.8);y+=10};
// Foto als Banner
if(o.foto&&r.photo){const im=pdfJpeg(r.photo);if(im){imgs.push(im);const k=imgs.length-1;const bh=165;const sc=Math.max(CW/im.w,bh/im.h);const dw=im.w*sc,dh=im.h*sc;const px=M+(CW-dw)/2,py=842-(y+bh)+(bh-dh)/2;
c+='q '+M+' '+(842-y-bh)+' '+CW+' '+bh+' re W n '+dw.toFixed(2)+' 0 0 '+dh.toFixed(2)+' '+px.toFixed(2)+' '+py.toFixed(2)+' cm /Im'+k+' Do Q\n';y+=bh+22}}
// Titel
pdfWrap(d.name||'Rezept',CW,26,true).forEach(l=>{need(32);T(M,y+24,l,26,true,PDFX.K);y+=31});
T(M,y+11,TT('Version')+' '+v.n+'  ·  '+dde(v.date.slice(0,10)),9.5,false,PDFX.G);y+=18;LN(M,y,M+CW,PDFX.A,1.2);y+=4;
// Eckdaten
if(o.eck){const cells=[[TT('Einsatzzweck'),d.zweck],[TT('Ergibt'),d.ergibt],[TT('Zeitaufwand'),d.zeit&&rzZeit(d.zeit)],[TT('Schwierigkeit'),d.grad],[TT('Ziel-pH'),d.ph],[TT('Gesamtmenge'),nf(sum,2)+' g']].filter(a=>a[1]);
for(let i=0;i<cells.length;i+=3){const row=cells.slice(i,i+3);const cw=CW/3;const ls=row.map(a=>pdfWrap(a[1],cw-12,11,true));const h=14+Math.max(...ls.map(l=>l.length))*14+8;need(h);y+=8;
row.forEach((a,k)=>{const x=M+k*cw;T(x,y+8,a[0].toUpperCase(),7.5,false,PDFX.G);ls[k].forEach((l,j)=>T(x,y+23+j*14,l,11,true,PDFX.K))});y+=h-8}}
// Zutaten
const hl=rzHeadList(d);head(TT('Zutaten'));
const rowZ=(n,g,pc)=>{need(18);T(M+2,y+12,n,10.5,false,PDFX.K);T(M+CW-62,y+12,nf(g,2)+' g',10.5,false,PDFX.K,'r');if(pc)T(M+CW,y+12,nf(g/sum*100,1)+' %',9,false,PDFX.G,'r');y+=18;LN(M,y,M+CW)};
const sumRow=()=>{need(24);y+=6;T(M+2,y+12,TT('Summe'),10.5,true,PDFX.K);T(M+CW-62,y+12,nf(sum,2)+' g',10.5,true,PDFX.K,'r');y+=20};
if(hl.multi){hl.rows.forEach(r=>rowZ(r.n,r.g,1));sumRow();head(TT('Phasen'))}
d.phasen.forEach(p=>{if(!p.z.length)return;const showName=p.typ||d.phasen.length>1;if(showName){need(40);y+=6;T(M,y+11,TT(p.name),11,true,PDFX.K);y+=18}
p.z.forEach(z=>rowZ(rzName(z),z.g,!hl.multi))});
if(!hl.multi)sumRow();
// Ablauf und Hinweise
if(o.ablauf&&d.mod.length){const steps=d.mod.filter(m=>m.t==='schritt'),notes=d.mod.filter(m=>m.t!=='schritt');
if(steps.length){head(TT('Zubereitung'));steps.forEach((m,n)=>{const ls=pdfWrap([m.titel,m.text].filter(Boolean).join('\n'),CW-26,10.5,false);need(Math.min(ls.length,3)*15+10);y+=3;T(M+2,y+13,(n+1)+'.',10.5,true,PDFX.A);
let first=true;ls.forEach(l=>{need(15);T(M+26,y+13,l,10.5,first&&!!m.titel,PDFX.K);first=false;y+=15});y+=5})}
if(notes.length){head(TT('Hinweise'));notes.forEach(m=>{const lab=RZMT[m.t]?TT(RZMT[m.t][0]):'';const ls=pdfWrap(m.text||'',CW-12,10.5,false);need(34);y+=3;T(M+2,y+10,((m.titel&&m.titel!==lab)?m.titel+' · ':'')+lab,9,true,PDFX.A);y+=15;ls.forEach(l=>{need(15);T(M+2,y+12,l,10.5,false,PDFX.K);y+=15});y+=6})}}
// INCI
if(o.inci){const inci=rzInci(d).text;if(inci){head(TT('INCI-Deklaration (Entwurf)'));para(inci,9.5,false,PDFX.G,M+2,CW-4,14)}}
if(c)pages.push(c);
// Fußzeile
const N=pages.length;const ft=pages.map((p,k)=>{c='';LN(M,806,M+CW);T(M,822,'INCIheinz  ·  '+TT('privates Rezeptbuch'),8,false,PDFX.G);T(M+CW,822,TT('Seite')+' '+(k+1)+' / '+N,8,false,PDFX.G,'r');return p+c});
return pdfBuild(ft,imgs)}
export function rzPdf(){return rzPdf_L2.apply(this,arguments)}
Z.RZS=null;
export function rzShareName(n){const a=String(n||'Rezept').replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue').replace(/Ä/g,'Ae').replace(/Ö/g,'Oe').replace(/Ü/g,'Ue').replace(/ß/g,'ss').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');return (a||'Rezept')+'.pdf'}
export function sheetRzShare_L1(id){const all=rzAll();if(!all.length){sheetMsg('Noch keine Rezepte','Lege zuerst ein Rezept an, dann kannst du es hier teilen.');return}
if(id)Z.RZS={id,fixed:1,o:{foto:1,eck:1,ablauf:1,inci:0}};else{Z.RZS={id:(Z.RZS&&rzGet(Z.RZS.id)?Z.RZS.id:(all.filter(r=>!r.demo)[0]||all[0]).id),o:(Z.RZS&&Z.RZS.o)||{foto:1,eck:1,ablauf:1,inci:0}}}
const L=all.slice().sort((a,b)=>FOLD(rzCurV(a).d.name)<FOLD(rzCurV(b).d.name)?-1:1);const opts=[['foto','Foto'],['eck','Eckdaten'],['ablauf','Ablauf und Hinweise'],['inci','INCI-Entwurf']];
openSheet(`<h2>Rezept teilen</h2><div class="s">Dein Rezept als gestaltetes PDF, zum Zeigen oder Verschicken, zum Beispiel per Messenger oder E-Mail.</div>
${Z.RZS.fixed?`<div style="margin-top:14px;font-weight:600" class="nm">${esc(rzCurV(rzGet(Z.RZS.id)).d.name)}</div>`:`<div class="cap" style="margin:14px 0 2px">Welches Rezept?</div><div style="max-height:30vh;overflow:auto">${L.map(r=>{const v=rzCurV(r);return `<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0;align-items:flex-start"><input type="radio" name="rzsr" ${Z.RZS.id===r.id?'checked':''} data-change="RZS_id" data-change-a0="${r.id}"> <span><span class="nm">${esc(v.d.name)}</span>${r.demo?' <span class="s">Testrezept</span>':''}<br><span class="s">Version ${v.n}${r.photo?' · Foto':''}</span></span></label>`}).join('')}</div>`}
<div class="cap" style="margin:14px 0 6px">Das soll enthalten sein</div><div class="tb" style="gap:8px;flex-wrap:wrap">${opts.map(x=>`<button type="button" class="pill ${Z.RZS.o[x[0]]?'on':''}" style="width:auto;height:auto" data-click="RZS_o_RZS" data-click-a0="${x[0]}" data-click-a1="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="btns"><button class="btn" data-click="rzShareGo">Als PDF teilen</button><button class="btn sec" data-click="rzShareGo_2">Als Datei speichern</button><button class="btn sec" data-click="sheetBack">Zurück</button></div>`)}
export function sheetRzShare(){return sheetRzShare_L2.apply(this,arguments)}
export function rzShareGo_L1(dl){const r=Z.RZS&&rzGet(Z.RZS.id);if(!r){toast('Bitte ein Rezept wählen');return}
let blob;try{blob=rzPdf(r.id,rzCurV(r).n,Z.RZS.o)}catch(e){console.error(e);toast('PDF konnte nicht erstellt werden');return}
const nm=rzShareName(rzCurV(r).d.name);Z.SHARE22=dl?0:1;try{dlBlob(nm,blob)}finally{Z.SHARE22=0}Z.closeSheet();toast(dl?'PDF gespeichert':'PDF erstellt')}
export function rzShareGo(){return rzShareGo_L2.apply(this,arguments)}
Object.assign(ACTIONS,{
  "rzShareGo":function(event,a){rzShareGo()},
  "rzShareGo_2":function(event,a){rzShareGo(1)},
  "RZS_id":function(event,a){Z.RZS.id=a[0]},
  "RZS_o_RZS":function(event,a){Z.RZS.o[a[0]]=Z.RZS.o[a[1]]?0:1;this.classList.toggle('on')}
});
{const st=document.createElement('style');st.textContent=`.dlgdim{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:60}
.dlg{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(380px,calc(100% - 28px));max-height:82vh;overflow:auto;background:var(--surf,#fff);color:var(--txt);border-radius:22px;padding:20px 18px 16px;z-index:61;box-shadow:0 12px 40px rgba(0,0,0,.28)}
.dlg h2{margin:0 36px 12px 0;font-size:1.15rem}.dlg .x{position:absolute;right:6px;top:6px;width:40px;height:40px;background:none;border:0;color:var(--sub);display:flex;align-items:center;justify-content:center;cursor:pointer}
.rz-ab{display:grid;gap:4px;margin-top:12px}.rz-ab button{background:none;border:0;padding:4px 0;display:flex;flex-direction:column;align-items:center;gap:4px;font:inherit;font-size:.68rem;color:var(--sub);cursor:pointer;min-width:0}
.rz-ab .ci{position:relative;width:44px;height:44px;border-radius:50%;background:var(--muted);color:var(--pri);display:flex;align-items:center;justify-content:center}
.rz-ab .ci i{position:absolute;top:-4px;right:-4px;font-style:normal;font-size:.62rem;min-width:18px;height:18px;border-radius:9px;background:var(--pri);color:var(--onpri);display:flex;align-items:center;justify-content:center;padding:0 4px}
.rz-ab.sm{margin-top:10px}.rz-ab.sm .ci{width:40px;height:40px}
.dtile{display:flex;align-items:center;gap:14px;width:100%;text-align:left;border:1.5px solid var(--line);background:var(--surf,#fff);border-radius:16px;padding:14px;margin-top:10px;font:inherit;color:var(--txt);cursor:pointer}
.dtile.on{border-color:var(--pri);background:var(--muted)}.dtile .ci{flex:none;width:44px;height:44px;border-radius:50%;background:var(--muted);color:var(--pri);display:flex;align-items:center;justify-content:center}
.dtile b{display:block}.dtile .s{font-size:.8rem}
.dr{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)}.dr:last-child{border:0}
.dr .dot{flex:none;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.9rem;margin-top:1px}
.dr .add{background:#dcefd9;color:#2e6b2a}.dr .del{background:#f6dcd7;color:#9b3326}.dr .chg{background:#f5e6c4;color:#8a5a00}.dr .inf{background:var(--muted);color:var(--sub)}
.dr .dl{font-size:.8rem;color:var(--sub)}.dd{display:inline-block;padding:1px 8px;border-radius:99px;font-size:.74rem;background:var(--muted);margin-left:6px}
.dch{display:inline-block;padding:2px 10px;border-radius:99px;background:var(--muted);font-weight:600;font-size:.82rem}`;document.head.appendChild(st)};
export const RZIC={eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',cmp:'<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>',star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9L3.5 9.7l5.9-.8z"/>',ban:'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',pen:'<path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z"/>'};
export const rzSvg=(k,c,s)=>`<svg width="${s||22}" height="${s||22}" viewBox="0 0 24 24" fill="none" stroke="${c||'currentColor'}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${RZIC[k]}</svg>`;
export const rzAb=(items,cls)=>`<div class="rz-ab ${cls||''}" style="grid-template-columns:repeat(${items.length},1fr)">${items.map(a=>`<button ${CA(a[3])} title="${a[4]||a[1]}" aria-label="${a[4]||a[1]}"><span class="ci">${a[0]}${a[2]?`<i>${a[2]}</i>`:''}</span><span>${a[1]}</span></button>`).join('')}</div>`;
export function rzView_L2(){rzView_L1();const r=rzGet(Z.R.id);if(!r)return;const vn=Z.R.ver||rzCurV(r).n;const nch=rzChgAll().filter(x=>x.rez===r.id).length;const lk=document.querySelector('#main .rz-lk');if(!lk)return;
lk.outerHTML=rzAb([[ic('list','currentColor',22),'Chargen',nch||'',["rzChgOf",r.id],nch?'Chargen ('+nch+')':'Noch keine Chargen'],[ic('kopieren','currentColor',22),'Als Kopie','',["rzFork",r.id,vn],'Als neues Rezept speichern'],[ic('kamera','currentColor',22),'Foto','',["rzPhotoMenu",r.id],r.photo?'Foto ändern':'Foto hinzufügen']]).replace('class="rz-ab "','class="rz-ab" style="width:264px;max-width:100%"').replace(/style="grid-template-columns:repeat\(3,1fr\)"/,'');
const ab=document.querySelector('#main .rz-ab');if(ab)ab.style.cssText='display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:12px;max-width:300px'}
export function rzVerl_L2(){rzVerl_L1();const r=rzGet(Z.R.id);if(!r)return;const cur=rzCurV(r);document.querySelectorAll('#main details.rz-v').forEach(d=>{const b=d.querySelector('.rz-lk button');if(!b)return;const m=b.getAttribute('data-click')==='rzOpen_2'?[0,b.getAttribute('data-click-a0'),b.getAttribute('data-click-a1')]:null;if(!m)return;const id=m[1],n=+m[2];
const it=[[rzSvg('eye'),'Ansehen','',["rzOpen_2",id,n],'Diese Version ansehen'],[rzSvg('pen'),'Bearbeiten','',["rzEdit_2",id,n],'Als Ausgangspunkt bearbeiten'],[ic('kopieren','currentColor',20),'Als Kopie','',["rzFork",id,n],'Als neues Rezept speichern']];
if(n!==cur.n)it.push([rzSvg('cmp'),'Vergleichen','',["rzDiffSheet",id,n],'Mit aktueller Version vergleichen']);it.push([rzSvg('star'),'Markieren','',["rzMarkMenu",id,n],'Version markieren']);
d.querySelector('.rz-lk').outerHTML=rzAb(it,'sm')});try{if(Z.LANG!=='de')trWalk($('#main'))}catch(e){}}
export function rzDiffParse(L){const o=[];const seen={};L.forEach(x=>{let m;seen[x]=(seen[x]||0)+1;if(seen[x]>1)return;
if(m=/^\+ (.+) ([\d.,]+) g$/.exec(x))o.push({g:'Zutaten',k:'add',t:m[1],d:m[2]+' g'});
else if(m=/^− (.+)$/.exec(x))o.push({g:'Zutaten',k:'del',t:m[1]});
else if(m=/^(.+): ([\d.,]+) → ([\d.,]+) g$/.exec(x)){const a=parseFloat(m[2].replace(/\./g,'').replace(',','.')),b=parseFloat(m[3].replace(/\./g,'').replace(',','.'));o.push({g:'Zutaten',k:'chg',t:m[1],d:m[2]+' → '+m[3]+' g',dl:isNaN(a+b)?'':(b>=a?'+':'−')+nf(Math.abs(b-a),2)+' g'})}
else if(m=/^Name: (.+) → (.+)$/.exec(x))o.push({g:'Rezept',k:'chg',t:'Name',d:m[1]+' → '+m[2]});
else if(m=/^Geändert: (.+)$/.exec(x))o.push({g:'Ablauf und Hinweise',k:'chg',t:m[1]});
else if(m=/^Neu: (.+)$/.exec(x))o.push({g:'Ablauf und Hinweise',k:'add',t:m[1]});
else if(m=/^Entfernt: (.+)$/.exec(x))o.push({g:'Ablauf und Hinweise',k:'del',t:m[1]});
else if(m=/^Eckdaten: (.+)$/.exec(x))o.push({g:'Eckdaten',k:'chg',t:m[1]});
else o.push({g:'Aufbau',k:'inf',t:x})});
Object.keys(seen).forEach(x=>{if(seen[x]>1){const e=o.find(y=>(y.k==='chg'&&y.g==='Ablauf und Hinweise'&&('Geändert: '+y.t)===x));if(e)e.n=seen[x]}});return o}
export function rzDiffSheet_L2(id,n){const r=rzGet(id);const a=rzVer(r,n).d,b=rzCurV(r).d;const L=rzDiff(a,b);const o=rzDiffParse(L);const gs=[];o.forEach(x=>{if(!gs.includes(x.g))gs.push(x.g)});
const sym={add:'+',del:'−',chg:'↔',inf:'•'};
openDlg(`<h2>Versionen vergleichen</h2><div style="margin-bottom:6px"><span class="dch">v${n}</span> <span class="s">→</span> <span class="dch">v${rzCurV(r).n} aktuell</span></div>`+(o.length?gs.map(g=>`<div class="cap" style="margin:14px 0 2px">${g}</div>`+o.filter(x=>x.g===g).map(x=>`<div class="dr"><span class="dot ${x.k}">${sym[x.k]}</span><div style="min-width:0"><div class="nm">${esc(x.t)}${x.dl?`<span class="dd">${x.dl}</span>`:''}${x.n>1?`<span class="dd">${x.n}×</span>`:''}</div>${x.d?`<div class="dl">${esc(x.d)}</div>`:''}</div></div>`).join('')).join('')+`<div class="s" style="margin-top:12px;display:flex;gap:12px;flex-wrap:wrap"><span>+ neu</span><span>↔ geändert</span><span>− entfernt</span></div>`:'<div class="s" style="padding:10px 0">Kein Unterschied.</div>')+`<div class="btns"><button class="btn sec" data-click="closeDlg">Schließen</button></div>`)}
export function rzMarkMenu_L2(id,n){const v=rzVer(rzGet(id),n);openDlg(`<h2>Version v${n} markieren</h2><button class="dtile ${v.st==='fav'?'on':''}" data-click="rzMark_fav" data-click-a0="${id}" data-click-a1="${n}"><span class="ci">${rzSvg('star','currentColor',22)}</span><span><b>Als Favorit markieren</b><span class="s">${v.st==='fav'?'Markiert. Erneut tippen entfernt die Markierung.':'Die Version, die dir am besten gefällt'}</span></span></button><button class="dtile ${v.st==='bad'?'on':''}" data-click="rzMark_bad" data-click-a0="${id}" data-click-a1="${n}"><span class="ci">${rzSvg('ban','currentColor',22)}</span><span><b>Als nicht verwendbar markieren</b><span class="s">${v.st==='bad'?'Markiert. Erneut tippen entfernt die Markierung.':'Nicht weiterverfolgen'}</span></span></button>`)}
export function rzMark_L2(id,n,st){const v=rzVer(rzGet(id),n);v.st=v.st===st?'':st;save();closeDlg();rzVerl()}
{const st=document.createElement('style');st.textContent=`.rz-ref{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid var(--line);cursor:pointer}.rz-ref .nm{flex:1;min-width:0}.rz-ref .rgm{font-weight:600;white-space:nowrap}.rz-ref .rtag{font-size:.72rem;padding:2px 9px;border-radius:99px;background:var(--muted);color:var(--sub);white-space:nowrap;max-width:40%;overflow:hidden;text-overflow:ellipsis}.rz-refcap{padding:10px 12px 2px;font-size:.72rem;letter-spacing:.06em;text-transform:uppercase;color:var(--sub);border-top:1px solid var(--line)}.rz-a[readonly]{background:none!important;border-color:transparent!important;box-shadow:none!important;pointer-events:none}`;document.head.appendChild(st)};
export function rzHeadList(d){const gs=d.phasen.filter(p=>p.z.length);const ord=gs.filter(p=>!p.pool).concat(gs.filter(p=>p.pool));const m=new Map();
ord.forEach(p=>p.z.forEach(z=>{const n=rzName(z);if(!n&&!(z.g>0))return;const k=z.item||(z.cid?'c'+z.cid:'n'+FOLD(z.name||n));const e=m.get(k)||{n,g:0};e.g+=(+z.g||0);m.set(k,e)}));return {multi:gs.length>1,rows:[...m.values()]}}
export function rzHeadHtml(d,sum){const h=rzHeadList(d);if(!h.multi)return '<h2>Zutaten</h2>';
return `<h2>Zutaten</h2><table>${h.rows.map(x=>`<tr><td>${esc(x.n)}</td><td class="r">${nf(x.g,2)} g</td><td class="r s">${nf(x.g/(sum||1)*100,1)} %</td></tr>`).join('')}</table><div class="s" style="margin-top:4px">Summe ${nf(sum,2)} g</div><h2>Phasen</h2>`}
export function rzGoPh(id){const e=document.querySelector('.rz-ph[data-id="'+id+'"]');if(e)e.scrollIntoView({behavior:'smooth',block:'center'})}
Object.assign(ACTIONS,{
  "closeDlg":function(event,a){closeDlg()},
  "stopPropagation_rzConfirmZ":function(event,a){event.stopPropagation();rzConfirmZ(a[0])}
});
export const BEWK=[['kons','Konsistenz'],['duft','Duft'],['aus','Aussehen'],['haut','Hautgefühl']];
Z.rzBewOpen=false;
Z.rzBN=null;
export const bewAll=c=>c.bew||(c.bew=[]);
export const bewDots=(n,fn,args)=>[1,2,3,4,5].map(k=>`<button ${CA([fn,...args,k])} aria-label="${k} von 5" style="background:none;border:0;font-size:1.5rem;line-height:1;color:var(--pri);padding:2px 5px;cursor:pointer">${k<=(n||0)?'●':'○'}</button>`).join('');
export const bewAvg=k=>{const v=BEWK.map(x=>(k||{})[x[0]]).filter(x=>x>0);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0};
export function rzChg_L2(){rzChg_L1();const c=rzChgAll().find(x=>x.id===Z.R.id);if(!c)return;const lab=document.querySelector('#main label.fld');if(!lab)return;
const k=c.k||{};const bl=(c.bew||[]).slice().sort((x,y)=>x.date<y.date?1:-1);
const body=`<div class="s" style="margin-bottom:6px">Wie war das Ergebnis im Einzelnen? Alle Angaben sind freiwillig.</div>`+BEWK.map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0"><span>${x[1]}</span><span id="bk-${x[0]}">${bewDots(k[x[0]],'bewK',[c.id,x[0]])}</span></div>`).join('')
+(bl.length?`<div class="cap" style="margin:14px 0 6px">Nachbewertungen</div>`+bl.map(b=>`<div class="rz-dl" style="padding:8px 0;align-items:flex-start"><span><b>${dde(b.date)}</b> <span class="rz-st">${b.stars?rzStars(b.stars):''}</span>${b.note?`<div class="s">${esc(b.note)}</div>`:''}</span><button class="lnk" style="color:var(--err)" data-click="bewDel" data-click-a0="${c.id}" data-click-a1="${b.id}">Entfernen</button></div>`).join(''):'')
+`<div style="margin-top:12px"><button class="btn sec" data-click="bewSheet" data-click-a0="${c.id}">Nachbewertung hinzufügen</button></div>`;
const st=bewAvg(k);
lab.insertAdjacentHTML('afterend',`<details class="acc" id="bewacc"${Z.rzBewOpen?' open':''} data-toggle="rzBewOpen_open"><summary>Bewertung${bl.length||st?` <small>${bl.length?bl.length+' Nachbewertung'+(bl.length>1?'en':''):'Kriterien'}</small>`:''}</summary><div class="in">${body}</div></details>`)}
export function bewK(id,key,n){const c=rzChgAll().find(x=>x.id===id);if(!c)return;c.k=c.k||{};c.k[key]=c.k[key]===n?0:n;save();Z.rzBewOpen=true;const e=document.getElementById('bk-'+key);if(e)e.innerHTML=bewDots(c.k[key],'bewK',[id,key])}
export function bewDel(id,bid){const c=rzChgAll().find(x=>x.id===id);if(!c)return;c.bew=bewAll(c).filter(b=>b.id!==bid);save();Z.rzBewOpen=true;draw()}
export function bewSheet(id){Z.rzBN={id,date:today(),stars:0,k:{},note:''};bewSheetDraw()}
export function bewSheetDraw(){const b=Z.rzBN;openSheet(`<h2>Nachbewertung</h2><div class="s" style="margin-bottom:8px">Wie wirkt das Ergebnis nach einiger Zeit?</div>
<label class="fld"><span>Datum</span><input type="date" value="${b.date}" data-change="rzBN_date_value"></label>
<div class="cap" style="margin:12px 0 4px">Gesamt</div><div class="rz-stars" id="bnst">${[1,2,3,4,5].map(n=>`<button data-click="bewNS" data-click-a0="${n}" aria-label="${n} Sterne">${n<=b.stars?'★':'☆'}</button>`).join('')}</div>
${BEWK.map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0"><span>${x[1]}</span><span id="bn-${x[0]}">${bewDots(b.k[x[0]],'bewNK',[x[0]])}</span></div>`).join('')}
<label class="fld"><span>Notiz</span><textarea data-input="rzBN_note_value" placeholder="Was ist nach Wochen anders?">${esc(b.note)}</textarea></label>
<div class="btns"><button class="btn" data-click="bewSave">Speichern</button></div>`)}
export function bewNS(n){Z.rzBN.stars=Z.rzBN.stars===n?0:n;document.getElementById('bnst').innerHTML=[1,2,3,4,5].map(k=>`<button data-click="bewNS" data-click-a0="${k}" aria-label="${k} Sterne">${k<=Z.rzBN.stars?'★':'☆'}</button>`).join('')}
export function bewNK(key,n){Z.rzBN.k[key]=Z.rzBN.k[key]===n?0:n;document.getElementById('bn-'+key).innerHTML=bewDots(Z.rzBN.k[key],'bewNK',[key])}
export function bewSave(){const b=Z.rzBN,c=rzChgAll().find(x=>x.id===b.id);if(!c)return;bewAll(c).push({id:uid(),date:b.date,stars:b.stars,k:b.k,note:b.note});save();Z.rzBewOpen=true;Z.closeSheet();toast('Nachbewertung gespeichert');draw()}
Object.assign(ACTIONS,{bewK:function(event,a){bewK(a[0],a[1],V(a[2]))},bewNK:function(event,a){bewNK(a[0],V(a[1]))}});
Object.assign(ACTIONS,{
  "bewDel":function(event,a){bewDel(a[0],a[1])},
  "bewSheet":function(event,a){bewSheet(a[0])},
  "rzBewOpen_open":function(event,a){Z.rzBewOpen=this.open},
  "rzBN_date_value":function(event,a){Z.rzBN.date=this.value||today()},
  "rzBN_note_value":function(event,a){Z.rzBN.note=this.value},
  "bewSave":function(event,a){bewSave()},
  "bewNS":function(event,a){bewNS(V(a[0]))}
});
export function demoRm_L2(){demoRm_L1.apply(this,arguments);Z.S.items.forEach(i=>{i.bezug=(i.bezug||[]).filter(b=>!b.demo)});save()}
export function sheetMehr_L5(){sheetMehr_L4.apply(this,arguments);if(!kiOn())return;const s=shEl();if(s)s.insertAdjacentHTML('beforeend',mcap('KI')+rowH(['flask','App-Guide','Fragen zur Bedienung',"sheetGuide"]))}
export function sheetMehr_L6(){sheetMehr_L5.apply(this,arguments);if(!kiOn())return;const s=shEl();if(s)s.insertAdjacentHTML('beforeend',rowH(['import','Rezept importieren','Aus Webseite, Text oder Foto',"sheetRzKi"])+rowH(['import','Rechnung importieren','Preise mit Rechnungsdatum eintragen',"sheetInv"]))}
export function rzDoSave_L2(){const chat=Z.RE&&Z.RE.chat,id=Z.RE&&Z.RE.id;rzDoSave_L1.apply(this,arguments);if(!chat)return;const r=id?rzGet(id):rzAll()[rzAll().length-1];if(r&&r.vers.length){r.vers[r.vers.length-1].chat=chat;save()}}
export function sheetMehr_L7(){sheetMehr_L6.apply(this,arguments);if(!kiOn())return;const s=shEl();if(s)s.insertAdjacentHTML('beforeend',rowH(['flask','Rezept-Chat','Rezepte im Gespräch planen',"sheetChat"]))}
export function rzImportOpen_L2(){const tm=Z.RZIM&&Z.RZIM.tm;rzImportOpen_L1.apply(this,arguments);if(tm){tmMerge(tm,'ki');save();trWalk($('#app'))}}
export function tmSet(orig,l,txt,st,src){Z.S.tm=Z.S.tm||{};const e=Z.S.tm[orig]=Z.S.tm[orig]||{src:src||''};if(!e.src&&src)e.src=src;e.st=e.st||{};if(txt){e[l]=txt;e.st[l]=st}else{delete e[l];delete e.st[l]}}
export function tmMerge(tm,st){Object.keys(tm).forEach(o=>{TR3.forEach(l=>{if(tm[o][l])tmSet(o,l,tm[o][l],st,tm[o].src)})})}
export function rzView_L3(){rzView_L2.apply(this,arguments);const r=rzGet(Z.R.id);if(!r)return;const v=rzVer(r,Z.R.ver||rzCurV(r).n),d=v&&v.d;if(!d)return;const lk=document.querySelector('#main .rz-lk');
if(d.lang){const sv=document.querySelector('#main .s');if(sv)sv.insertAdjacentHTML('afterend',`<div class="s">Originalsprache: <span class="nm" style="display:inline">${esc(langName(d.olang||d.lang))}</span></div>`)}
const ab=document.querySelector('#main .rz-ab');if(ab){const t=document.createElement('div');t.innerHTML=rzAb([[ic('book','currentColor',22),'Übersetzen','',["sheetRzTr",r.id],'Übersetzungen']]);const src=t.querySelector('.rz-ab')||t.firstElementChild;if(src)[...src.children].forEach(c=>ab.appendChild(c));ab.style.gridTemplateColumns='repeat(4,1fr)';ab.style.maxWidth='360px'}
else if(lk)lk.insertAdjacentHTML('beforeend',`<button class="lnk" data-click="sheetRzTr" data-click-a0="${r.id}">Übersetzungen</button>`)}
export function sheetMehr_L8(){sheetMehr_L7.apply(this,arguments);if(!kiOn())return;const s=shEl();if(s&&document.getElementById('app').classList.contains('rez'))s.insertAdjacentHTML('beforeend',rowH(['flask','Rezepte übersetzen','Fehlende Übersetzungen mit der KI ergänzen',"sheetTrAll"]))}
export function withLang(l,fn){const o=Z.LANG,ol=Z.LOC;try{Z.LANG=l;Z.LOC=locOf(l);return fn()}finally{Z.LANG=o;Z.LOC=ol}}
export const DOC_LANGS=[['de','Deutsch'],['en','English'],['es','Español']];
export function docTr(s){return (typeof s==='string'&&s.trim())?trStr(s):s}
export function docData(d,l){return withLang(l,()=>{const c=JSON.parse(JSON.stringify(d));['name','zweck','ergibt'].forEach(k=>{if(c[k])c[k]=docTr(c[k])});
(c.phasen||[]).forEach(p=>{p.name=docTr(p.name);(p.z||[]).forEach(z=>{if(!z.item&&!z.cid)z.name=docTr(z.name)})});
(c.mod||[]).forEach(m=>{if(m.titel)m.titel=docTr(m.titel);if(m.text)m.text=docTr(m.text)});return c})}
export const DOC_HEAD=/^(Zutaten gesamt|Zutaten|Phasen|Zubereitung)$/;
export function docTextLines(txt,l){return withLang(l,()=>txt.split('\n').map(z=>{if(!z.trim())return z;if(DOC_HEAD.test(z))return trStr(z);
let m=z.match(/^(Einsatzzweck|Ziel-pH|Ergibt|Zeitaufwand|Schwierigkeit|Haltbarkeit|Abfüllung|Hinweis|Notiz|INCI \(Entwurf\)|Summe): (.*)$/);if(m)return trStr(m[1])+': '+m[2];
m=z.match(/^Version (\d+)(.*)$/);if(m)return trStr('Version')+' '+m[1]+m[2];
m=z.match(/^([\d.,]+ g )(.+)$/);if(m)return m[1]+trStr(m[2]);return z}).join('\n'))}
export function rzTextOf_L2(id,vn){if(!Z.DOCL)return rzTextOf_L1(id,vn);const r=rzGet(id),v=rzVer(r,vn||rzCurV(r).n),old=v.d;v.d=docData(old,Z.DOCL);try{return docTextLines(rzTextOf_L1(id,vn),Z.DOCL)}finally{v.d=old}}
export function rzPdf_L2(id,vn,o){if(!Z.DOCL)return rzPdf_L1(id,vn,o);return withLang(Z.DOCL,()=>rzPdf_L1(id,vn,o))}
export function pdfWrap_L2(s,w,sz,b){return pdfWrap_L1(Z.DOCL?TT(String(s==null?'':s)):s,w,sz,b)}
export function rzPrintDoc_L2(css,title,body){if(!Z.DOCL)return rzPrintDoc_L1(css,title,body);const l=Z.DOCL;const doc=new DOMParser().parseFromString('<bo'+'dy>'+body+'</bo'+'dy>','text/html');withLang(l,()=>{trWalk(doc.body)});
return rzPrintDoc_L1(css,withLang(l,()=>trStr(title)),doc.body.innerHTML)}
export const docRun=(L,fn)=>{Z.DOCL=L||Z.LANG;try{return fn()}finally{Z.DOCL=null}};
export function rzPubGo_L2(){const k=Z.RZX&&Z.RZX.kind;return docRun(Z.RZX&&Z.RZX.lang,()=>rzPubGo_L1())}
export function rzShareGo_L2(dl){return docRun(Z.RZS&&Z.RZS.lang,()=>rzShareGo_L1(dl))}
export function docLangHtml(cur,fn){return `<div class="cap" style="margin:14px 0 6px">Sprache des Dokuments</div><div class="tb" style="gap:8px;flex-wrap:wrap">${DOC_LANGS.map(x=>`<button type="button" class="pill ${cur===x[0]?'on':''}" style="width:auto;height:auto" data-click="${fn}" data-click-a0="${x[0]}">${x[1]}</button>`).join('')}</div><div class="s" style="margin-top:6px">Texte ohne Übersetzung erscheinen in ihrer Originalsprache. Übersetzungen pflegst du am Rezept.</div>`}
export function docLangPut(o,fn){const s=shEl();if(!s||s.querySelector('#doclang'))return;if(!o.lang)o.lang=Z.LANG;const b=s.querySelector('.btns');const d=document.createElement('div');d.id='doclang';d.innerHTML=docLangHtml(o.lang,fn);if(b)b.parentNode.insertBefore(d,b);else s.appendChild(d);try{trWalk(d)}catch(e){}}
export function sheetRzShare_L2(id){sheetRzShare_L1(id);if(Z.RZS)docLangPut(Z.RZS,'rzsLang')}
export function rzCardHtml_L2(id,vn,o){return Z.DOCL?withLang(Z.DOCL,()=>rzCardHtml_L1(id,vn,o)):rzCardHtml_L1(id,vn,o)}
export function rzTextOf_L3(id,vn){return Z.DOCL?withLang(Z.DOCL,()=>rzTextOf_L2(id,vn)):rzTextOf_L2(id,vn)}
export function rzImportOpen_L3(){const r=rzImportOpen_L2.apply(this,arguments);if(!document.getElementById('sheet'))draftsClear();return r}
export function rzNew(){if(!kiOn()){rzEdit(null);return}
openSheet(`<h2>Neues Rezept</h2><div class="s" style="margin-bottom:8px;line-height:1.5">Schreibe das Rezept selbst, lies ein bestehendes mit der KI ein oder entwickle es im Gespräch. Du prüfst alles, bevor es gespeichert wird.</div>
<div class="card" style="overflow:hidden">${rzRow('plus','Ohne KI schreiben','Leeres Rezept im Editor',"closeSheet_rzEdit")}${rzRow('import','Rezept mit KI einlesen','Aus Webseite, Text oder Foto',"closeSheet_sheetRzKi")}${rzRow('flask','Rezept im Chat entwickeln','Im Gespräch planen',"closeSheet_sheetChat")}</div>`)}
export function freshAsk(){openSheet(`<h2>Auslieferzustand herstellen?</h2><div style="font-size:.92rem;line-height:1.5">Entfernt alle Rohstoffe, Preise, Rezepte, Chargen und die Einkaufsliste auf diesem Gerät. Danach ist die App leer, nur die Beispielrezepte sind wieder da, ohne Bestand. Der Katalog und deine Einstellungen bleiben. Das ist nur über „Rückgängig“ direkt danach umkehrbar. Lege vorher eine Sicherung an, wenn du Daten behalten willst.</div><div class="btns"><button class="btn danger" data-click="freshGo">Alles löschen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
{const st=document.createElement('style');st.textContent=`
.rz-zr.imp .nm,.rz-zr.imp .rz-g,.rz-zr.imp .rz-pc,.rz-ref.imp .nm,.rz-ref.imp .rgm,.rz-ph.imp .rz-phh input,.rz-dw.imp summary .rz-sl,.rz-dw.imp .in input,.rz-dw.imp .in textarea{color:#C2570C}
.rz-zr.imp:focus-within .nm,.rz-zr.imp:focus-within .rz-g,.rz-zr.imp:focus-within .rz-pc,.rz-ph.imp .rz-phh input:focus,.rz-dw.imp:focus-within summary .rz-sl,.rz-dw.imp .in input:focus,.rz-dw.imp .in textarea:focus,.rz-dw.imp[open] summary .rz-sl{color:var(--txt)}
.rz-ref .rkat{display:block;font-size:.72rem;font-weight:400;color:var(--sub);margin-top:1px}.rz-ref.imp .rkat{color:var(--sub)}
.rz-st{display:inline-block;width:12px;height:12px;border-radius:50%;flex:none;border:2px solid var(--pri);box-sizing:border-box}
.rz-st.l{background:var(--pri)}.rz-st.t{border-style:dashed;border-color:var(--sub)}
.rz-leg{display:flex;gap:14px;flex-wrap:wrap;padding:8px 12px;font-size:.74rem;color:var(--sub);border-top:1px solid var(--line)}.rz-leg span{display:inline-flex;align-items:center;gap:6px}
.rz-ref .rz-ok,.rz-phh .rz-ok{width:40px;height:40px;flex:none;border:0;background:none;color:var(--pri);display:flex;align-items:center;justify-content:center;border-radius:10px;cursor:pointer;margin:-6px -4px -6px 0}
.rz-txt{color:var(--sub);font-size:.74rem}
.rz-impb{display:flex;gap:12px;align-items:center;background:var(--muted);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:14px 0 0}.rz-impb>div{flex:1;min-width:0}.rz-impb .s{margin-top:2px;line-height:1.4}
.rz-okb{flex:1;height:44px;border:0;border-radius:12px;background:var(--muted);color:var(--pri);font:inherit;font-weight:600;cursor:pointer}
`;document.head.appendChild(st)};
export function rzFindZ(id){let r=null;Z.RE.d.phasen.forEach(p=>p.z.forEach(z=>{if(z.id===id)r=z}));return r}
export function rzMarkImp(d){d.phasen.forEach(p=>{p.imp=true;p.z.forEach(z=>{z.imp=true})});(d.mod||[]).forEach(m=>{m.imp=true});return d}
export function rzUnmark(d){d.phasen.forEach(p=>{delete p.imp;p.z.forEach(z=>{delete z.imp})});d.mod.forEach(m=>{delete m.imp});return d}
export function rzImportOpen_L4(){if(Z.RZIM&&Z.RZIM.d)rzMarkImp(Z.RZIM.d);return rzImportOpen_L3.apply(this,arguments)}
export function rzClean_L2(d){return rzUnmark(rzClean_L1.apply(this,arguments))}
export function rzSave_L2(){const n=Z.RE?rzImpCount(Z.RE.d):0;if(n>0&&!Z.RE.impAck){Z.RE.impAck=true;rzAsk('Noch nicht bestätigte Einträge',n+(n===1?' Eintrag aus dem Import ist':' Einträge aus dem Import sind')+' noch nicht bestätigt. Sie werden so gespeichert.','Trotzdem speichern',()=>rzSave_L1());return}return rzSave_L1.apply(this,arguments)}
export function rzRawMake(nm){nm=String(nm||'').replace(/\s+/g,' ').trim();if(!nm)return null;const f=FOLD(nm);
let it=Z.S.items.find(i=>FOLD(i.name)===f);if(it)return it;
const c=CAT.find(c=>FOLD(c.n)===f);it=c?Z.mk(c,{kind:'w',total:0}):Z.mk(null,{name:nm,kind:'w',total:0});
it.unk=true;it.verw=(it.verw?it.verw+' · ':'')+'Aus Rezept angelegt, Menge offen';Z.S.items.push(it);save();return it}
Z.RZNR=null;
export function rzNewRaw(pi,zi){const z=Z.RE.d.phasen[pi].z[zi];Z.RZNR={pi,zi};
openSheet(`<h2>Als Rohstoff anlegen</h2><div class="s" style="margin-bottom:6px">Nur der Name. Menge und Details trägst du später im Lager nach.</div><label class="fld"><span>Name</span><input id="rznn" value="${esc(rzName(z))}" autocomplete="off" data-keydown="key_Enter_rzNewRawGo"></label><div class="btns"><button class="btn" data-click="rzNewRawGo">Anlegen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
setTimeout(()=>{const e=document.getElementById('rznn');if(e){e.focus();e.select()}},60)}
export function rzNewRawGo(){const t=val('rznn').trim();if(!t){toast('Bitte einen Namen eingeben');return}const it=rzRawMake(t);if(!it)return;const z=Z.RE.d.phasen[Z.RZNR.pi].z[Z.RZNR.zi];
z.item=it.id;z.cid=it.cid||'';z.name=it.name;delete z.imp;Z.RE.dirty=true;Z.RZNR=null;Z.closeSheet();rzEd();toast('Rohstoff angelegt, Menge offen')}
export function rzPickZ_L2(pi,zi){rzPickZ_L1.apply(this,arguments);const z=zi>=0?Z.RE.d.phasen[pi].z[zi]:null;if(z&&rzZState(z)!=='l'){const e=document.getElementById('rzpq'),nm=rzName(z);if(e&&nm){e.value=nm;rzPickList()}}}
export function rzPickList_L2(){rzPickList_L1.apply(this,arguments);const box=document.getElementById('rzpl'),t=val('rzpq').trim();if(!box||!t)return;
if(Z.S.items.some(i=>FOLD(i.name)===FOLD(t)))return;const last=box.lastElementChild;const h=`<div class="hit" data-click="rzSetZ_n"><b>„<span class="nm">${esc(t)}</span>“ als neuen Rohstoff anlegen</b><div class="s">Nur der Name, Menge offen</div></div>`;if(last)last.insertAdjacentHTML('beforebegin',h);else box.insertAdjacentHTML('beforeend',h)}
export function rzSetZ_L2(k,id){const p=Z.RE.d.phasen[Z.RZPK.pi];const z0=Z.RZPK.zi>=0?p.z[Z.RZPK.zi]:null;
if(k==='n'){const t=val('rzpq').trim();if(!t)return;const it=rzRawMake(t);if(!it)return;k='i';id=it.id;toast('Rohstoff angelegt, Menge offen')}
if(z0)delete z0.imp;return rzSetZ_L1.call(this,k,id)}
export function rzConfirmZ(id){const z=rzFindZ(id);if(z)delete z.imp;Z.RE.dirty=true;Z.closeSheet();rzEd()}
export function rzConfirmPh(id){const p=Z.RE.d.phasen.find(x=>x.id===id);if(p)delete p.imp;Z.RE.dirty=true;rzEd()}
export function rzConfirmMod(id){const x=Z.RE.d.mod.find(y=>y.id===id);if(x)delete x.imp;Z.RE.dirty=true;rzEd()}
export function rzConfirmAll(){rzUnmark(Z.RE.d);Z.RE.dirty=true;rzEd()}
Object.assign(ACTIONS,{
  "key_Enter_rzNewRawGo":function(event,a){if(event.key==='Enter')rzNewRawGo()},
  "rzNewRawGo":function(event,a){rzNewRawGo()},
  "rzSetZ_n":function(event,a){rzSetZ('n')},
  "rzConfirmPh":function(event,a){rzConfirmPh(a[0])},
  "rzConfirmAll":function(event,a){rzConfirmAll()},
  "rzConfirmMod":function(event,a){rzConfirmMod(a[0])}
});
export function rzDelAsk(id){const r=rzGet(id);if(!r)return;
rzAsk('Rezept löschen?',`<b class="nm">${esc(rzCurV(r).d.name||'')}</b><br>Das Rezept wird mit allen Versionen entfernt. Chargen bleiben im Chargenbuch. Du kannst es danach rückgängig machen.`,'Löschen',()=>rzDelDo(id))}
export function rzDelDo(id){const snap=JSON.stringify(Z.S);Z.S.rez=(Z.S.rez||[]).filter(r=>r.id!==id);save();const now=JSON.stringify(Z.S);Z.stack=[{name:'rez',id:null}];Z.R={name:'rez',id:null};Z.RC={id:null,ver:0,total:0,anchor:null};draw();undoOffer('Rezept gelöscht',snap,now,true)}
export function rzView_L4(){rzView_L3.apply(this,arguments);const r=rzGet(Z.R.id);if(!r)return;const m=$('#main');if(!m)return;
m.insertAdjacentHTML('beforeend',`<div style="text-align:center;margin:22px 0 10px"><button class="lnk" style="color:var(--err)" data-click="rzDelAsk" data-click-a0="${r.id}">Rezept löschen</button></div>`)}
export function kiLinks(h){return String(h).replace(/<b>([^<]*›[^<]*)<\/b>/g,(m,p)=>`<button type="button" class="lnk kipath" style="font-weight:700;text-align:left;display:inline" data-p="${p}" data-click="kiPathGo_dataset_p">${p}</button>`)}
export async function kiPathGo(path){const seg=String(path).split('›').map(x=>x.trim()).filter(Boolean);if(!seg.length)return;Z.closeSheet();
const W=()=>new Promise(x=>setTimeout(x,420));await W();
for(let i=0;i<seg.length;i++){const f=FOLD(seg[i]);const root=(i>0&&shEl())||document;
const c=[...root.querySelectorAll('button,.row,.hit,[data-click]')].filter(e=>e.offsetParent!==null&&!e.classList.contains('kipath')).map(e=>({e,t:FOLD((e.innerText||'').split('\n')[0])})).filter(x=>x.t===f||x.t.startsWith(f)).sort((a,b)=>a.t.length-b.t.length);
if(!c.length){toast('Diesen Weg finde ich hier nicht. Bitte von Hand öffnen.');return}
c[0].e.click();await W()}}
Object.assign(ACTIONS,{
  "rzDelAsk":function(event,a){rzDelAsk(a[0])},
  "kiPathGo_dataset_p":function(event,a){kiPathGo(this.dataset.p)}
});
export function rzImportOpen_L5(){if(Z.RZIM&&Z.RZIM.d)try{rzPhMods(Z.RZIM.d)}catch(e){}return rzImportOpen_L4.apply(this,arguments)}
export const rzAltZ=(pi,zi)=>Z.RZAV?rzVer(rzGet(Z.RC.id),Z.RC.ver).d.phasen[pi].z[zi]:Z.RE.d.phasen[pi].z[zi];
export const rzAltQ=k=>encodeURIComponent(k);
export function rzAltEnsure(nm){const e=rzAltEntries(nm)[0];if(e)return rzAltKeyOf(e.von);const k=rzAltKeyOf(nm);rzAltDB()[k]={von:nm,zu:[],ed:1};return k}
export function rzAltEdit(kq,back){const k=decodeURIComponent(kq);const e=rzAltDB()[k];if(!e)return;Z.RZALTBK=back||Z.RZALTBK;
openSheet(`<h2 class="nm">Alternativen für ${esc(String(e.von).split('|')[0])}</h2><div class="s" style="margin-bottom:6px">Deine Liste gilt für alle Rezepte. Es sind nur Vorschläge, der Tausch braucht immer deine Bestätigung.</div>`+
((e.zu||[]).length?e.zu.map((n,x)=>`<div class="row"><div class="t"><b class="nm">${esc(String(n).split('|')[0])}</b></div><button class="ib" style="width:40px;height:40px" data-click="rzAltDel" data-click-a0="${kq}" data-click-a1="${x}" aria-label="Entfernen">${ic('trash','var(--err)',20)}</button></div>`).join(''):'<div class="s" style="margin:8px 0">Noch keine Alternativen eingetragen.</div>')+
`<div class="btns" style="margin-top:12px"><button class="btn sec" data-click="rzAltPick" data-click-a0="${kq}">+ Alternative hinzufügen</button>${Z.RZALTBK?`<button class="btn sec" ${CA(Z.RZALTBK)}>Zurück</button>`:''}</div>${e.tb&&!e.ed?'<div class="hint" style="margin-top:10px">Vorbefüllt aus Sonjas Notizen (Testbestand).</div>':''}`)}
export function rzAltOpen(pi,zi){const z=rzAltZ(pi,zi);const L=rzAlts(z);if(!L.length){Z.closeSheet();return}
openSheet(`<h2 class="nm">Alternativen für ${esc(rzName(z))}</h2><div class="s" style="margin-bottom:6px">Das sind nur Vorschläge. Im Rezept ändert sich erst etwas, wenn du eine Alternative bestätigst.</div>`+L.map(o=>{const h=rzHave({item:o.i.id});return `<div class="row ra-r" data-click="rzAltAsk" data-click-a0="${pi}" data-click-a1="${zi}" data-click-a2="${o.i.id}"><div class="t"><b class="nm">${esc(o.i.name)}</b><small>${o.why} · ${h.k==='ok'?'im Lager '+rzG(h.g)+' g':'im Lager, Menge unbekannt'}</small></div></div>`}).join('')+`<div class="btns" style="margin-top:10px"><button class="btn sec" data-click="rzAltEdit_rzAltOpen" data-click-a0="${rzAltQ(rzAltEnsure(rzName(z)))}" data-click-a1="${pi}" data-click-a2="${zi}">Liste für diese Zutat bearbeiten</button></div><div class="hint" style="margin-top:10px">Ob ein Tausch fachlich passt, prüfst du selbst. Mengen und Eigenschaften können sich ändern.</div>`)}
export function rzCalcRow_L2(c,pi,zi){let h=rzCalcRow_L1.apply(this,arguments);try{const x=c.rows.find(a=>a.pi===pi&&a.zi===zi);const n=x&&x.z?rzAlts(x.z).length:0;if(n){const k='id="rzs_'+pi+'_'+zi+'">';const a=h.indexOf(k);const e=a<0?-1:h.indexOf('</div>',a);if(e>0)h=h.slice(0,e+6)+`<small class="ralt" data-click="stopPropagation_RZAV_rzAltOpen_2" data-click-a0="${pi}" data-click-a1="${zi}">Alternativen im Lager: ${n}</small>`+h.slice(e+6)}}catch(e){}return h}
export function rzZMenu_L2(pi,zi){rzZMenu_L1.apply(this,arguments);try{const z=Z.RE.d.phasen[pi].z[zi];const n=rzAlts(z).length;const sh=document.querySelector('#sheet .row, .sheet .row');if((n||rzAltMissing(z))&&sh&&!document.getElementById('rzalm')){const r=document.createElement('div');r.className='row';r.id='rzalm';r.onclick=()=>{Z.RZAV=false;if(n)rzAltOpen(pi,zi);else rzAltEdit(rzAltQ(rzAltEnsure(rzName(z))),"closeSheet")};r.innerHTML=n?`<div class="t"><b>Alternativen im Lager (${n})</b><div class="s">Vorschläge, du bestätigst</div></div>`:`<div class="t"><b>Alternativen festlegen</b><div class="s">Eigene Liste für diese Zutat</div></div>`;sh.parentNode.insertBefore(r,sh);if(Z.LANG!=='de'&&typeof trWalk==='function')trWalk(r)}}catch(e){}}
export function upd55Ver(){const m=document.querySelector('meta[name="inci-build"]');return upd55Fmt(m&&m.content||'')}
export function upd55Fmt(b){const x=String(b).match(/^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)/);return x?x[3]+'.'+x[2]+'.'+x[1]+' '+x[4]+':'+x[5]:''}
export function upd55Row(){const v=upd55Ver();
return `<div class="cap" style="margin:12px 0 0">App</div><div class="upd55w"><button class="upd55" id="upd55b" data-click="upd55Go">${ic('refresh','var(--onpri)',20)}<span>Nach Update suchen</span></button><div class="upd55s" id="upd55s">${v?'Version vom '+v:''}</div></div>`}
export function sheetMehr_L9(){Z.UPD55=null;sheetMehr_L8.apply(this,arguments);const s=shEl();if(s)s.insertAdjacentHTML('beforeend',upd55Row())}
export function sp56Row(){const m=SP56T[SP56.st]||['',''];return `<div class="cap" style="margin:12px 0 0">Neuer Speicher (Test)</div><div class="upd55s ${m[1]}" id="sp56s" style="margin-top:2px">${m[0]}</div>`+(SP56.quelle?`<div class="upd55s" style="margin-top:0">${SP56.quelle==='neu'?'Beim Start aus dem neuen Speicher gelesen.':'Beim Start aus dem alten Speicher gelesen.'}</div>`:'')+(SP56.info?`<div class="upd55s" style="font-size:.7rem;word-break:break-all">${esc(SP56.info.slice(0,300))}</div>`:'')}
export function sheetMehr_L10(){sheetMehr_L9.apply(this,arguments);const s=shEl();if(s)s.insertAdjacentHTML('beforeend',sp56Row())}
HK.rzView=rzView;
HK.rzVerl=rzVerl;
HK.rzMisch=rzMisch;
HK.rzChg=rzChg;
