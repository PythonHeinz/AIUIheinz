import {NS} from './ns.js';
NS.rzEdit=rzEdit;NS.rzFork=rzFork;NS.rzPhaseChooser=rzPhaseChooser;NS.rzEd_L1=rzEd_L1;NS.rzEd=rzEd;NS.rzPoolFix=rzPoolFix;NS.rzRowHtml=rzRowHtml;NS.rzPhCard_L1=rzPhCard_L1;NS.rzPhCard=rzPhCard;NS.rzAssign=rzAssign;NS.rzAsTog=rzAsTog;NS.rzMoveZ=rzMoveZ;NS.rzAssignDo=rzAssignDo;NS.rzMoveSheet=rzMoveSheet;NS.rzMoveOne=rzMoveOne;NS.rzEdPhoto=rzEdPhoto;NS.rzF=rzF;NS.rzPh=rzPh;NS.rzModO=rzModO;NS.rzMod=rzMod;NS.rzZg=rzZg;NS.rzZU=rzZU;NS.rzPcAll=rzPcAll;NS.rzNorm100=rzNorm100;NS.rzScaleSheet=rzScaleSheet;NS.rzScaleDo=rzScaleDo;NS.rzAddPhase=rzAddPhase;NS.rzNewPhase=rzNewPhase;NS.rzPhMenu=rzPhMenu;NS.rzPhType=rzPhType;NS.rzPhMove=rzPhMove;NS.rzPhDel=rzPhDel;NS.rzPhOrder=rzPhOrder;NS.rzModOrder=rzModOrder;NS.rzZMenu_L1=rzZMenu_L1;NS.rzZMenu=rzZMenu;NS.rzZMove=rzZMove;NS.rzZDel=rzZDel;NS.rzPickZ_L1=rzPickZ_L1;NS.rzPickZ=rzPickZ;NS.rzPickList_L1=rzPickList_L1;NS.rzPickList=rzPickList;NS.rzSetZ_L1=rzSetZ_L1;NS.rzSetZ=rzSetZ;NS.rzAddMod=rzAddMod;NS.rzModPut=rzModPut;NS.rzNewMod=rzNewMod;NS.rzAblauf=rzAblauf;NS.rzModMove=rzModMove;NS.rzModDel=rzModDel;NS.rzClean_L1=rzClean_L1;NS.rzClean=rzClean;NS.rzMap=rzMap;NS.rzDiff=rzDiff;NS.rzSave_L1=rzSave_L1;NS.rzSave=rzSave;NS.rzDoSave_L1=rzDoSave_L1;NS.rzDoSave=rzDoSave;NS.rzVerl_L1=rzVerl_L1;NS.rzVerl=rzVerl;NS.rzDiffSheet_L1=rzDiffSheet_L1;NS.rzDiffSheet=rzDiffSheet;NS.rzMarkMenu_L1=rzMarkMenu_L1;NS.rzMarkMenu=rzMarkMenu;NS.rzMark_L1=rzMark_L1;NS.rzMark=rzMark;NS.rzMischStart=rzMischStart;NS.rzMisch=rzMisch;NS.rmRows=rmRows;NS.rmList=rmList;NS.rmProg=rmProg;NS.rmTot=rmTot;NS.rmChk=rmChk;NS.rmIst=rmIst;NS.rmFoc=rmFoc;NS.rmKey=rmKey;NS.rmStep=rmStep;NS.rzBase=rzBase;NS.rzTake=rzTake;NS.rmFinish=rmFinish;NS.rmDone=rmDone;NS.rzChgOf=rzChgOf;NS.rzChgs_L1=rzChgs_L1;NS.rzChgs=rzChgs;NS.rzChg_L1=rzChg_L1;NS.rzChg=rzChg;NS.rzStar=rzStar;NS.rzChgNote=rzChgNote;NS.rzChgDel=rzChgDel;NS.rzCardHtml_L1=rzCardHtml_L1;NS.rzCardHtml=rzCardHtml;NS.rzPrintDoc_L1=rzPrintDoc_L1;NS.rzPrintDoc=rzPrintDoc;NS.rzPrint=rzPrint;NS.rzPrintBook=rzPrintBook;

/* =====================================================================
   Rezeptbuch v1 (js19: Editor, Versionen, Werkbank, Chargen, Druck)
   ===================================================================== */
const RZF2={zweck:'Einsatzzweck',ph:'Ziel-pH',ergibt:'Ergibt',zeit:'Zeitaufwand',grad:'Schwierigkeit'};
NS.RZF2=RZF2;
const RZGRAD=['leicht','mittel','anspruchsvoll'];
NS.RZGRAD=RZGRAD;

/* ---------- Editor ---------- */
function rzEdit(id,ver){const r=id?NS.rzGet(id):null;const bn=r?(ver||NS.rzCurV(r).n):0;
NS.RE={id:id||null,base:bn,d:rzPoolFix(r?NS.rzClone(NS.rzVer(r,bn).d):NS.rzEmpty()),dirty:false,photo:r?(r.photo||''):''};
if(NS.R.name==='reze')NS.R={name:'reze',id:id||null};else{NS.stack.push(NS.R);NS.R={name:'reze',id:id||null}}NS.draw()}
function rzFork(id,ver){const r=NS.rzGet(id);if(!r)return;const d=NS.rzClone(NS.rzVer(r,ver||NS.rzCurV(r).n).d);d.name=(d.name||'Rezept')+' (Kopie)';rzPoolFix(d);
NS.RE={id:null,base:0,d,dirty:true,photo:''};NS.stack.push(NS.R);NS.R={name:'reze',id:null};NS.draw();NS.toast('Als neues Rezept geöffnet. Gib ihm einen Namen und speichere es.')}
const rzPc=(z,sum)=>sum>0&&z.g>0?NS.nf((+z.g)/sum*100,1)+' %':'';
NS.rzPc=rzPc;
const rzZv=z=>{if(!(z.g>0))return '';if(z.u==='ml'){const dn=NS.rzDensZ(z);if(dn>0)return NS.rzIv(Math.round(z.g/dn*100)/100)}return NS.rzIv(z.g)};
NS.rzZv=rzZv;
const rzGrip=`<svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true"><g fill="currentColor"><circle cx="4" cy="4" r="1.7"/><circle cx="10" cy="4" r="1.7"/><circle cx="4" cy="10" r="1.7"/><circle cx="10" cy="10" r="1.7"/><circle cx="4" cy="16" r="1.7"/><circle cx="10" cy="16" r="1.7"/></g></svg>`;
NS.rzGrip=rzGrip;
function rzPhaseChooser(){const used=NS.RE.d.phasen.map(p=>p.typ);return ['A','B','C','D'].map(t=>`<div class="row" style="padding:0 2px" data-click="rzNewPhase" data-click-a0="${t}"><span class="rz-badge">${t}</span><div class="t"><b>${NS.RZPH[t]}</b>${used.includes(t)?'<div class="s">schon vorhanden</div>':''}</div></div>`).join('')+`<div class="row" style="padding:0 2px" data-click="rzNewPhase_2"><span class="rz-badge" style="background:var(--muted);color:var(--sub)">+</span><div class="t"><b>Eigene Phase</b></div></div>`}
function rzEd_L1(){const m=NS.$('#main');const st=m.scrollTop;const d=rzPoolFix(NS.RE.d);const sum=NS.rzSum(d);
const pool=d.phasen.find(p=>p.pool),rest=d.phasen.filter(p=>!p.pool),pi0=d.phasen.indexOf(pool),poolShow=pool.z.length||!rest.length||rest.some(p=>p.z.length);
const eck=(d.zweck||d.ph||d.ergibt||d.zeit||d.grad);const zm=NS.rzMinOf(d.zeit);const zv=zm!=null?String(zm).replace('.',','):(d.zeit||'');
m.innerHTML=`<label class="fld" style="margin-top:0"><span>Rezeptname</span><input id="re_name" class="rz-nameinp" value="${NS.esc(d.name)}" placeholder="z. B. Körperbutter" data-input="rzF_name_value"></label>
<div class="rz-phb">${NS.RE.photo?`<img src="${NS.RE.photo}" alt="">`:`<div class="rz-phph">${NS.ic('photo','var(--sub)',26)}</div>`}<div style="min-width:0"><b>Foto des fertigen Produkts</b><div class="s">optional</div><div class="rz-lk"><button class="lnk" data-click="rzEdPhoto">${NS.RE.photo?'Ändern':'Hinzufügen'}</button>${NS.RE.photo?`<button class="lnk" style="color:var(--err)" data-click="RE_photo_RE">Entfernen</button>`:''}</div></div></div>
<details class="acc" ${eck?'open':''}><summary>Eckdaten <small>optional</small></summary><div class="in">
<label class="fld"><span>Einsatzzweck</span><input value="${NS.esc(d.zweck)}" data-input="rzF_zweck_value" placeholder="z. B. Körperpflege, Handcreme"></label>
<div class="two"><label class="fld"><span>Ziel-pH</span><input value="${NS.esc(d.ph)}" data-input="rzF_ph_value" placeholder="z. B. 5,5"></label><label class="fld"><span>Zeitaufwand</span><div class="inwu"><input inputmode="numeric" value="${NS.esc(zv)}" data-input="rzF_zeit_value" placeholder="z. B. 45"><b>min</b></div></label></div>
<label class="fld"><span>Ergibt</span><input value="${NS.esc(d.ergibt)}" data-input="rzF_ergibt_value" placeholder="z. B. 3 Tiegel"></label>
<div class="fld"><span>Schwierigkeit</span><div class="tb" style="margin-top:0;gap:6px">${RZGRAD.map(g=>`<button type="button" class="pill ${d.grad===g?'on':''}" style="width:auto;height:auto" data-click="rzF_grad_rzEd" data-click-a0="${d.grad===g?'':g}">${g}</button>`).join('')}</div></div></div></details>
<div class="cap" style="margin:18px 0 8px">Zutaten <span style="text-transform:none;letter-spacing:0;font-weight:400">${rest.length?'alle Zutaten des Rezepts':'einmal hier eintragen'}</span></div>
${poolShow?rzPhCard(pool,pi0,sum,true,rest.length):`<button class="pill" style="width:auto;height:auto" data-click="rzPickZ" data-click-a0="${pi0}">+ Zutat</button>`}
<div class="cap" style="margin:20px 0 8px">Phasen <span style="text-transform:none;letter-spacing:0;font-weight:400">optional</span></div>
${rest.length?'':`<div class="s" style="margin-bottom:8px;line-height:1.45">Teile die Zutaten in Phasen auf, so wie du arbeitest: zuerst Phase A, dann B und so weiter. Beim Anlegen einer Phase wählst du die Zutaten aus deiner Liste, du musst sie nicht neu suchen.</div>`}
<div id="rz_phs">${rest.map(p=>rzPhCard(p,d.phasen.indexOf(p),sum,false,1)).join('')}</div>
<div class="rz-sumline"><span>Summe</span><b id="rzsumE">${rzSumE(d)}</b></div>
<div class="tb" style="gap:8px;flex-wrap:wrap"><button class="pill" style="width:auto;height:auto" data-click="rzAddPhase">+ Phase</button>${sum>0?`<button class="pill" style="width:auto;height:auto" data-click="rzScaleSheet">Umrechnen auf …</button>`:''}</div>
<div class="cap" style="margin:22px 0 8px">Ablauf und Hinweise <span style="text-transform:none;letter-spacing:0;font-weight:400">optional</span></div>
<div id="rz_mods">${d.mod.map((x,mi)=>`<div class="rz-dw" data-id="${x.id}"><details class="acc" ${x.o?'open':''} data-toggle="rzModO_open" data-toggle-a0="${mi}"><summary><span class="rz-grip" data-pointerdown="rzDrag_rz_dw" data-click="preventDefault_stopPropagation" aria-label="Modul verschieben">${rzGrip}</span><span class="rz-sl">${NS.ic(NS.RZMT[x.t][1],'var(--pri)',18)} ${x.t==='schritt'?'Schritt '+d.mod.slice(0,mi+1).filter(y=>y.t==='schritt').length:NS.RZMT[x.t][0]}${x.titel?` <small class="nm">${NS.esc(x.titel)}</small>`:''}</span></summary><div class="in">
${x.t==='hinweis'?`<div class="tb" style="gap:6px;margin:0 0 8px">${['Achtung','Tipp','Sicherheit'].map(c=>`<button type="button" class="pill ${x.titel===c?'on':''}" style="width:auto;height:auto" data-click="rzMod_titel_rzEd" data-click-a0="${mi}" data-click-a1="${c}">${c}</button>`).join('')}</div>`:''}<label class="fld" style="margin-top:0"><span>Titel</span><input value="${NS.esc(x.titel)}" data-input="rzMod_titel_value" data-input-a0="${mi}" placeholder="${x.t==='schritt'?'z. B. Erhitzen':'Überschrift'}"></label>
<label class="fld"><span>Text</span><textarea data-input="rzMod_text_value" data-input-a0="${mi}" placeholder="Zwei, drei Sätze reichen.">${NS.esc(x.text)}</textarea></label>
<div class="rz-mt"><button type="button" data-click="rzModMove" data-click-a0="${mi}" aria-label="Nach oben" ${mi===0?'disabled':''}><span style="display:flex;transform:rotate(-90deg)">${NS.ic('chev','currentColor',22)}</span></button><button type="button" data-click="rzModMove_2" data-click-a0="${mi}" aria-label="Nach unten" ${mi===d.mod.length-1?'disabled':''}><span style="display:flex;transform:rotate(90deg)">${NS.ic('chev','currentColor',22)}</span></button><button type="button" style="color:var(--err)" data-click="rzModDel" data-click-a0="${mi}" aria-label="Entfernen">${NS.ic('trash','currentColor',22)}</button></div></div></details><div class="rz-ins"><button type="button" data-click="rzAddMod_2" data-click-a0="${mi+1}" aria-label="Modul hier einfügen">${NS.ic('plus','currentColor',18)}</button></div></div>`).join('')}</div>
<div class="tb"><button class="pill" style="width:auto;height:auto" data-click="rzAddMod">+ Modul</button></div>
<div class="hint" style="margin-top:18px">Deine Eingaben werden laufend als Entwurf auf dem Gerät gesichert. Zum Rezept wird es erst mit „Speichern“.</div><div style="height:70px"></div>`;
m.scrollTop=st;
const v=NS.$('#view');const old=document.getElementById('rzbar');if(old)old.remove();
v.insertAdjacentHTML('beforeend',`<div class="rz-bar" id="rzbar"><button class="btn sec" data-click="back">Abbrechen</button><button class="btn" data-click="rzSave">Speichern</button></div>`)}
function rzEd(){return NS.rzEd_L4.apply(this,arguments)}
const rzSumE=d=>{const s=NS.rzSum(d);return NS.nf(s,2)+' g'+(s>0&&NS.rzVolOk(d)?' · '+NS.nf(NS.rzVolBase(d),1)+' ml':'')};
NS.rzSumE=rzSumE;
function rzPoolFix(d){if(d.phasen.some(p=>p.pool))return d;
if(d.phasen.length===1&&!d.phasen[0].typ&&/^(Zutaten|Neue Phase)?$/.test(d.phasen[0].name||'')){d.phasen[0].pool=true;d.phasen[0].name=d.phasen[0].name||'Zutaten';return d}
d.phasen.unshift({id:NS.uid(),typ:'',name:'Zutaten',pool:true,z:[]});return d}
function rzRowHtml(pi,zi,z,sum){const dn=NS.rzDensZ(z);const s=NS.rzZState(z);return `<div class="rz-zr${z.imp?' imp':''}"><button class="rz-zn" data-click="rzZMenu" data-click-a0="${pi}" data-click-a1="${zi}"><span class="nm">${NS.esc(NS.rzName(z))||'Zutat wählen'}</span>${s==='k'?'<small class="amb">nicht im Lager</small>':s==='t'?'<small class="rz-txt">nur Text</small>':''}${NS.rzAltTag(pi,zi,z)}</button><input class="rz-g" id="rzg_${pi}_${zi}" inputmode="decimal" value="${rzZv(z)}" placeholder="0" data-input="rzZg_value" data-input-a0="${pi}" data-input-a1="${zi}"><button class="rz-un ${z.u==='ml'?'on':''}" data-click="rzZU" data-click-a0="${pi}" data-click-a1="${zi}" aria-label="Einheit wechseln, ${dn>0?'g oder ml':'ml braucht die Dichte'}">${z.u==='ml'?'ml':'g'}</button><span class="rz-pc" id="pc_${pi}_${zi}">${rzPc(z,sum)}</span></div>`}
function rzPhCard_L1(p,pi,sum,isPool,hasRest){
const refs=isPool?NS.rzRefRows(sum):'';const head=isPool?`<div class="rz-phh"><b style="padding:8px 4px;font-size:.95rem">Zutaten</b></div>${refs}${refs&&p.z.length?`<div class="rz-refcap">Noch nicht zugeordnet</div>`:''}`:`<div class="rz-phh"><span class="rz-grip" data-pointerdown="rzDrag_rz_ph" data-click="preventDefault_stopPropagation" aria-label="Phase verschieben">${rzGrip}</span>${p.typ?`<span class="rz-badge">${p.typ}</span>`:''}<input value="${NS.esc(p.name)}" placeholder="Name der Phase" data-input="rzPh_value" data-input-a0="${pi}"><button class="ib" style="width:36px;height:36px" data-click="rzPhMenu" data-click-a0="${pi}" aria-label="Phase">${NS.ic('more')}</button></div>`;
return `<div class="card rz-ph${isPool?' rz-pool':''}" id="rzph_${pi}" data-id="${p.id}">${head}${p.z.map((z,zi)=>rzRowHtml(pi,zi,z,sum)).join('')}<div class="rz-addrow"><button class="lnk" data-click="rzPickZ" data-click-a0="${pi}">+ Zutat</button>${isPool?'':`<button class="lnk" data-click="rzAssign" data-click-a0="${pi}">Zutaten zuordnen</button>`}</div></div>`}
function rzPhCard(){return NS.rzPhCard_L2.apply(this,arguments)}
NS.RZAS=null;
function rzAssign(pi){const d=NS.RE.d;const src=[];d.phasen.forEach((p,qi)=>{if(qi!==pi)p.z.forEach(z=>src.push({z,from:p.pool?'':p.name}))});
if(!src.length){NS.toast('Es gibt keine weiteren Zutaten. Trage sie oben in der Zutatenliste ein.');return}
src.sort((a,b)=>(a.from?1:0)-(b.from?1:0));NS.RZAS={pi,sel:new Set()};
NS.openSheet(`<h2>Zutaten zuordnen</h2><div class="s" style="margin-bottom:6px">Wähle die Zutaten für <b class="nm">${NS.esc(d.phasen[pi].name)}</b>. Sie wandern aus ihrer bisherigen Gruppe hierher, die Mengen bleiben.</div>
<div style="max-height:46vh;overflow:auto">${src.map(x=>`<label class="chk" style="padding:9px 0;border-bottom:1px solid var(--line);margin:0;align-items:flex-start"><input type="checkbox" data-change="rzAsTog_checked" data-change-a0="${x.z.id}"> <span><span class="nm">${NS.esc(NS.rzName(x.z)||'Zutat')}</span> <span class="s">${x.z.g>0?NS.rzG(x.z.g)+' g':''}${x.from?' · aus '+NS.esc(x.from):''}</span></span></label>`).join('')}</div>
<div class="btns"><button class="btn" id="rzasb" data-click="rzAssignDo" disabled>Zuordnen</button><button class="btn sec" data-click="closeSheet">Später</button></div>`)}
function rzAsTog(id,on){if(on)NS.RZAS.sel.add(id);else NS.RZAS.sel.delete(id);const b=document.getElementById('rzasb');if(b){b.disabled=!NS.RZAS.sel.size;b.textContent=NS.RZAS.sel.size?NS.RZAS.sel.size+' zuordnen':'Zuordnen'}}
function rzMoveZ(ids,toPi){const d=NS.RE.d;const moved=[];d.phasen.forEach((p,qi)=>{if(qi===toPi)return;p.z=p.z.filter(z=>{if(ids.has(z.id)){moved.push(z);return false}return true})});d.phasen[toPi].z.push(...moved);NS.RE.dirty=true;return moved.length}
function rzAssignDo(){const n=rzMoveZ(NS.RZAS.sel,NS.RZAS.pi);NS.RZAS=null;NS.closeSheet();rzEd();NS.toast(n+(n===1?' Zutat zugeordnet':' Zutaten zugeordnet'))}
function rzMoveSheet(pi,zi){const d=NS.RE.d;const z=d.phasen[pi].z[zi];NS.openSheet(`<h2 class="nm">${NS.esc(NS.rzName(z))}</h2><div class="cap" style="margin:6px 0 0">In welche Gruppe?</div>${d.phasen.map((p,qi)=>qi===pi?'':`<div class="row" style="padding:0 2px" data-click="rzMoveOne" data-click-a0="${pi}" data-click-a1="${zi}" data-click-a2="${qi}">${p.typ?`<span class="rz-badge">${p.typ}</span>`:''}<div class="t"><b class="nm">${p.pool?'Zutatenliste (nicht zugeordnet)':NS.esc(p.name)}</b></div></div>`).join('')}`)}
function rzMoveOne(pi,zi,qi){const z=NS.RE.d.phasen[pi].z[zi];rzMoveZ(new Set([z.id]),qi);NS.closeSheet();rzEd()}
function rzEdPhoto(){NS.rzPhotoSheet(u=>{NS.RE.photo=u;NS.RE.dirty=true;rzEd()})}
function rzF(f,v){NS.RE.d[f]=v;NS.RE.dirty=true}
function rzPh(pi,v){NS.RE.d.phasen[pi].name=v;NS.RE.dirty=true}
function rzModO(mi,o){if(NS.RE&&NS.RE.d.mod[mi])NS.RE.d.mod[mi].o=o}
function rzMod(mi,f,v){NS.RE.d.mod[mi][f]=v;NS.RE.dirty=true}
function rzZg(pi,zi,v){const z=NS.RE.d.phasen[pi].z[zi];let n=NS.num(v);if(z.u==='ml')n=n*NS.rzDensZ(z);z.g=n>0?n:0;NS.RE.dirty=true;rzPcAll()}
function rzZU(pi,zi){const z=NS.RE.d.phasen[pi].z[zi];if(z.u==='ml'){z.u='g';NS.RE.dirty=true;rzEd();return}
if(NS.rzDensZ(z)>0){z.u='ml';NS.RE.dirty=true;rzEd();return}
const i=NS.rzItem(z);if(i){NS.RZDN=null;NS.rzDens(i.id,()=>rzEd())}else NS.toast('Für ml muss der Rohstoff im Lager sein und eine Dichte haben')}
function rzPcAll(){const d=NS.RE.d,sum=NS.rzSum(d);d.phasen.forEach((p,pi)=>p.z.forEach((z,zi)=>{const e=document.getElementById('pc_'+pi+'_'+zi);if(e)e.textContent=rzPc(z,sum)}));const s=document.getElementById('rzsumE');if(s)s.textContent=rzSumE(d)}
function rzNorm100(){const d=NS.RE.d,sum=NS.rzSum(d);if(!(sum>0))return;const k=100/sum;d.phasen.forEach(p=>p.z.forEach(z=>z.g=Math.round(z.g*k*1000)/1000));NS.RE.dirty=true;rzEd()}
NS.RZSU='g';
function rzScaleSheet(){const d=NS.RE.d,sum=NS.rzSum(d);if(!(sum>0)){NS.toast('Trage zuerst Mengen ein');return}NS.RZSU='g';const vok=NS.rzVolOk(d);
NS.openSheet(`<h2>Rezept umrechnen</h2><div class="s" style="margin-bottom:8px">Alle Zutaten werden im gleichen Verhältnis auf die neue Gesamtmenge gerechnet. Die Mengen in diesem Entwurf werden ersetzt. Zum Beispiel auf das, was in dein Gefäß passt.</div>
<div class="tb" style="gap:8px;flex-wrap:wrap">${[50,100,250,500].map(n=>`<button type="button" class="pill" style="width:auto;height:auto" data-click="document_getElementById_rzs_t" data-click-a0="${n}">${n}</button>`).join('')}</div>
<div style="display:flex;gap:10px;align-items:flex-end;margin-top:6px"><label class="fld" style="flex:1;margin-bottom:0"><span>Neue Gesamtmenge</span><input id="rzs_t" inputmode="decimal" value="${NS.rzIv(sum)}"></label>${vok?`<div class="seg2" id="rzs_u"><button class="on" data-click="RZSU_g_parentNode">g</button><button data-click="RZSU_ml_parentNode">ml</button></div>`:`<div class="seg2"><button class="on" disabled>g</button></div>`}</div>
<div class="btns"><button class="btn" data-click="rzScaleDo">Umrechnen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function rzScaleDo(){const d=NS.RE.d,sum=NS.rzSum(d);let t=NS.num(NS.val('rzs_t'));if(!(t>0)){NS.toast('Bitte eine Menge eingeben');return}if(NS.RZSU==='ml'&&NS.rzVolOk(d))t=t/NS.rzVolBase(d)*sum;const k=t/sum;
d.phasen.forEach(p=>p.z.forEach(z=>{if(z.g>0)z.g=Math.round(z.g*k*1000)/1000}));NS.RE.dirty=true;NS.closeSheet();rzEd();NS.toast('Umgerechnet auf '+NS.nf(NS.rzSum(d),2)+' g')}
function rzAddPhase(){NS.openSheet(`<h2>Phase hinzufügen</h2><div class="s" style="margin-bottom:4px">Danach wählst du die Zutaten aus deiner Liste.</div>${rzPhaseChooser()}`)}
function rzNewPhase(t,nm){const d=NS.RE.d;const p={id:NS.uid(),typ:t,name:nm||(t?'Phase '+t+' · '+NS.RZPH[t]:'Neue Phase'),z:[]};d.phasen.push(p);NS.RE.dirty=true;NS.closeSheet();rzEd();
const ni=d.phasen.length-1;if(d.phasen.some((q,qi)=>qi!==ni&&q.z.length))rzAssign(ni);else setTimeout(()=>{const e=document.getElementById('rzph_'+ni);if(e)e.scrollIntoView({block:'nearest',behavior:'smooth'})},50)}
const rzPhDef=p=>!p.name||/^(Zutaten|Neue Phase|Phase [A-D] · .*)$/.test(p.name);
NS.rzPhDef=rzPhDef;
function rzPhMenu(pi){const a=NS.RE.d.phasen,p=a[pi],n=a.length;
NS.openSheet(`<h2>${NS.esc(p.name)||'Phase'}</h2><div class="cap" style="margin:6px 0 0">Art der Phase</div>${['A','B','C','D',''].map(t=>`<div class="row" style="padding:0 2px" data-click="rzPhType" data-click-a0="${pi}" data-click-a1="${t}">${t?`<span class="rz-badge">${t}</span>`:`<span class="rz-badge" style="background:var(--muted);color:var(--sub)">+</span>`}<div class="t"><b>${NS.RZPH[t]}</b></div>${p.typ===t?NS.ic('check','var(--pri)',18):''}</div>`).join('')}
<div class="cap" style="margin:12px 0 0">Zutaten, Reihenfolge, Entfernen</div><div class="row" data-click="closeSheet_rzAssign" data-click-a0="${pi}"><div class="t"><b>Zutaten zuordnen</b></div></div>${pi>(a[0].pool?1:0)?`<div class="row" data-click="rzPhMove" data-click-a0="${pi}"><div class="t"><b>Nach oben</b></div></div>`:''}${pi<n-1?`<div class="row" data-click="rzPhMove_2" data-click-a0="${pi}"><div class="t"><b>Nach unten</b></div></div>`:''}<div class="row" data-click="rzPhDel" data-click-a0="${pi}"><div class="t"><b style="color:var(--err)">Phase entfernen</b></div></div>`)}
function rzPhType(pi,t){const p=NS.RE.d.phasen[pi];const wasDef=rzPhDef(p);p.typ=t;if(wasDef)p.name=t?'Phase '+t+' · '+NS.RZPH[t]:'Neue Phase';NS.RE.dirty=true;NS.closeSheet();rzEd()}
function rzPhMove(pi,dr){const a=NS.RE.d.phasen;const j=pi+dr;if(j<(a[0].pool?1:0)||j>=a.length)return;[a[pi],a[j]]=[a[j],a[pi]];NS.RE.dirty=true;NS.closeSheet();rzEd()}
function rzPhDel(pi){const p=NS.RE.d.phasen[pi];const f=()=>{const pool=NS.RE.d.phasen.find(x=>x.pool);if(pool&&pool!==p)pool.z.push(...p.z);NS.RE.d.phasen.splice(pi,1);NS.RE.dirty=true;NS.closeSheet();rzEd()};
if(p.z.length)NS.rzAsk('Phase entfernen?','Die '+p.z.length+' Zutat'+(p.z.length>1?'en':'')+' dieser Phase kommen zurück in die Zutatenliste.','Phase entfernen',f);else f()}
function rzPhOrder(ids){const a=NS.RE.d.phasen;NS.RE.d.phasen=a.filter(p=>p.pool).concat(ids.map(id=>a.find(p=>p.id===id)).filter(Boolean));NS.RE.dirty=true;rzEd()}
function rzModOrder(ids){const a=NS.RE.d.mod;NS.RE.d.mod=ids.map(id=>a.find(p=>p.id===id)).filter(Boolean);NS.RE.dirty=true;rzEd()}
function rzZMenu_L1(pi,zi){const ph=NS.RE.d.phasen[pi],z=ph.z[zi],n=ph.z.length,s=NS.rzZState(z);
const info=s==='l'?'Rohstoff im Lager':s==='k'?'Aus dem Katalog, noch nicht im Lager':'Nur Text, kein Rohstoff hinterlegt';
NS.openSheet(`<h2 class="nm">${NS.esc(NS.rzName(z)||'Zutat')}</h2><div class="s" style="margin-bottom:4px;display:flex;align-items:center;gap:8px">${NS.rzStDot(s)}${info}</div>
${z.imp?`<div class="row" data-click="rzConfirmZ" data-click-a0="${z.id}"><div class="t"><b>Bestätigen</b><div class="s">So übernehmen</div></div>${NS.ic('check','var(--pri)',18)}</div>`:''}
<div class="row" data-click="closeSheet_rzPickZ" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Anderen Rohstoff wählen</b><div class="s">Aus Lager oder Katalog</div></div></div>
${s!=='l'?`<div class="row" data-click="rzNewRaw" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Als neuen Rohstoff anlegen</b><div class="s">Nur der Name, Menge offen</div></div></div>`:''}
${NS.RE.d.phasen.length>1?`<div class="row" data-click="rzMoveSheet" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>In andere Phase verschieben</b></div></div>`:''}${zi>0?`<div class="row" data-click="rzZMove" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Nach oben</b></div></div>`:''}${zi<n-1?`<div class="row" data-click="rzZMove_2" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b>Nach unten</b></div></div>`:''}<div class="row" data-click="rzZDel" data-click-a0="${pi}" data-click-a1="${zi}"><div class="t"><b style="color:var(--err)">Entfernen</b></div></div>`)}
function rzZMenu(){return NS.rzZMenu_L2.apply(this,arguments)}
function rzZMove(pi,zi,dr){const a=NS.RE.d.phasen[pi].z;const j=zi+dr;if(j<0||j>=a.length)return;[a[zi],a[j]]=[a[j],a[zi]];NS.RE.dirty=true;NS.closeSheet();rzEd()}
function rzZDel(pi,zi){NS.RE.d.phasen[pi].z.splice(zi,1);NS.RE.dirty=true;NS.closeSheet();rzEd()}
NS.RZPK={pi:0,zi:-1};
function rzPickZ_L1(pi,zi){const z=zi>=0?NS.RE.d.phasen[pi].z[zi]:null;if(zi>=0&&!NS.rzName(z)){}NS.RZPK={pi,zi};
NS.openSheet(`<h2>Zutat wählen</h2><div class="search"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input id="rzpq" placeholder="Name suchen" autocomplete="off" data-input="rzPickList"></div><div id="rzpl" style="margin-top:6px"></div>`);rzPickList();setTimeout(()=>{const e=document.getElementById('rzpq');if(e)e.focus()},60)}
function rzPickZ(){return NS.rzPickZ_L2.apply(this,arguments)}
function rzPickList_L1(){const q=NS.FOLD(NS.val('rzpq'));const own=NS.S.items.filter(i=>!q||NS.FOLD(i.name).includes(q)||NS.FOLD(i.inci).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)).slice(0,40);
const have=new Set(NS.S.items.map(i=>i.cid).filter(Boolean));const cat=q.length>=2?NS.CAT.filter(c=>!have.has(c.id)&&NS.FOLD(c.n).includes(q)).slice(0,8):[];
const box=document.getElementById('rzpl');if(!box)return;
box.innerHTML=own.map(i=>`<div class="hit" data-click="rzSetZ_i" data-click-a0="${i.id}"><b class="nm">${NS.esc(i.name)}</b><div class="s">${NS.esc(i.kat||'')} · ${i.unk?'Menge unbekannt':NS.fmt(i.total,i.kind)}</div></div>`).join('')
+cat.map(c=>`<div class="hit" data-click="rzSetZ_c" data-click-a0="${c.id}"><b class="nm">${NS.esc(c.n)}</b><div class="s">Katalog · nicht im Lager</div></div>`).join('')
+(q?`<div class="hit" data-click="rzSetZ_t"><b>„<span class="nm">${NS.esc(NS.val('rzpq').trim())}</span>“ als freien Text verwenden</b><div class="s">ohne Lagerbezug, z. B. Wasser</div></div>`:'')
+(!own.length&&!q?'<div class="s" style="padding:12px 2px">Dein Lager ist noch leer. Tippe einen Namen, um etwas aus dem Katalog zu wählen.</div>':'')}
function rzPickList(){return NS.rzPickList_L2.apply(this,arguments)}
function rzSetZ_L1(k,id){const d=NS.RE.d,p=d.phasen[NS.RZPK.pi];let z,zi=NS.RZPK.zi;if(zi>=0)z=p.z[zi];else{z={id:NS.uid(),item:'',cid:'',name:'',g:0};p.z.push(z);zi=p.z.length-1}
if(k==='i'){const i=NS.getI(id);z.item=i.id;z.cid=i.cid||'';z.name=i.name}else if(k==='c'){const c=NS.CM[id];z.item='';z.cid=c.id;z.name=c.n}else{const t=NS.val('rzpq').trim();if(!t)return;z.item='';z.cid='';z.name=t}
NS.RE.dirty=true;NS.closeSheet();rzEd();const e=document.getElementById('rzg_'+NS.RZPK.pi+'_'+zi);if(e&&!z.g)e.focus()}
function rzSetZ(){return NS.rzSetZ_L2.apply(this,arguments)}
NS.RZINS=null;
function rzAddMod(at){NS.RZINS=at==null?null:at;NS.openSheet(`<h2>Modul hinzufügen</h2><div class="vt" style="flex-wrap:wrap;gap:8px">${Object.keys(NS.RZMT).filter(k=>!(NS.S.rzModOff||[]).includes(k)).map(k=>`<button type="button" style="flex:0 0 calc(33.3% - 6px)" data-click="rzNewMod" data-click-a0="${k}">${NS.ic(NS.RZMT[k][1],'currentColor',26)}${NS.RZMT[k][0]}</button>`).join('')}</div>
<div class="row" style="padding:0 2px;margin-top:10px" data-click="rzAblauf"><div class="t"><b>Standard-Ablauf einfügen</b><div class="s">${NS.rzAbl().length} Schritte zum Ausfüllen: ${NS.esc(NS.rzAbl().join(', '))}</div></div></div>`)}
function rzModPut(o){const a=NS.RE.d.mod;if(NS.RZINS==null||NS.RZINS>a.length)a.push(o);else a.splice(NS.RZINS,0,o);NS.RZINS=NS.RZINS==null?null:NS.RZINS+1}
function rzNewMod(t){rzModPut({id:NS.uid(),t,titel:t==='hinweis'?'Achtung':'',text:'',o:true});NS.RZINS=null;NS.RE.dirty=true;NS.closeSheet();rzEd()}
function rzAblauf(){NS.rzAbl().forEach(x=>rzModPut({id:NS.uid(),t:'schritt',titel:x,text:'',o:false}));NS.RZINS=null;NS.RE.dirty=true;NS.closeSheet();rzEd()}
function rzModMove(mi,dr){const a=NS.RE.d.mod;const j=mi+dr;if(j<0||j>=a.length)return;[a[mi],a[j]]=[a[j],a[mi]];NS.RE.dirty=true;rzEd()}
function rzModDel(mi){NS.RE.d.mod.splice(mi,1);NS.RE.dirty=true;rzEd()}

/* ---------- Speichern als neue Version ---------- */
function rzClean_L1(d){const c=NS.rzClone(d);c.name=(c.name||'').trim();c.phasen.forEach(p=>{p.z=p.z.filter(z=>NS.rzName(z).trim()||z.g>0)});c.phasen=c.phasen.filter(p=>p.z.length);{const only=c.phasen.length===1;c.phasen.forEach(p=>{if(p.pool){if(!only&&(!p.name||p.name==='Zutaten'))p.name='Weitere Zutaten';delete p.pool}})}c.mod=c.mod.filter(m=>(m.titel||'').trim()||(m.text||'').trim()).map(m=>{delete m.o;return m});return c}
function rzClean(){return NS.rzClean_L2.apply(this,arguments)}
const rzNorm=d=>JSON.stringify(Object.assign({},d,{phasen:d.phasen.map(p=>Object.assign({},p,{z:p.z.map(z=>{const x=Object.assign({},z);delete x.u;return x})})),mod:d.mod.map(m=>{const x=Object.assign({},m);delete x.o;return x})}));
NS.rzNorm=rzNorm;
function rzMap(d){const m={};d.phasen.forEach(p=>p.z.forEach(z=>{const n=NS.rzName(z);if(!n)return;const k=z.item||(z.cid?'c'+z.cid:'n'+NS.FOLD(z.name));(m[k]=m[k]||{n,p:0}).p+=(+z.g||0)}));return m}
function rzDiff(a,b){const L=[];if(a.name!==b.name)L.push('Name: '+a.name+' → '+b.name);const A=rzMap(a),B=rzMap(b);
Object.keys(B).forEach(k=>{if(!A[k])L.push('+ '+B[k].n+' '+NS.nf(B[k].p,2)+' g');else if(Math.abs(A[k].p-B[k].p)>=0.005)L.push(B[k].n+': '+NS.nf(A[k].p,2)+' → '+NS.nf(B[k].p,2)+' g')});
Object.keys(A).forEach(k=>{if(!B[k])L.push('− '+A[k].n)});
const ka=Object.keys(A).filter(k=>B[k]).join(),kb=Object.keys(B).filter(k=>A[k]).join();if(ka!==kb)L.push('Reihenfolge der Zutaten geändert');
if(a.phasen.map(p=>p.name).join('|')!==b.phasen.map(p=>p.name).join('|'))L.push('Phasen geändert');
const s=m=>m.t+'\n'+m.titel+'\n'+m.text;const sa=a.mod.map(s);
b.mod.forEach(m=>{if(!sa.includes(s(m))){const nm=m.titel||NS.RZMT[m.t][0];L.push((a.mod.some(o=>o.t===m.t&&o.titel===m.titel)?'Geändert: ':'Neu: ')+nm)}});
a.mod.forEach(m=>{if(!b.mod.some(o=>o.t===m.t&&o.titel===m.titel))L.push('Entfernt: '+(m.titel||NS.RZMT[m.t][0]))});
Object.keys(RZF2).forEach(f=>{if((a[f]||'')!==(b[f]||''))L.push('Eckdaten: '+RZF2[f])});return L}
function rzSave_L1(){const d=rzClean(NS.RE.d);if(!d.name){NS.toast('Bitte einen Rezeptnamen eingeben');const e=document.getElementById('re_name');if(e)e.focus();return}
if(!d.phasen.some(p=>p.z.length)){NS.toast('Bitte mindestens eine Zutat eintragen');return}
const r=NS.RE.id?NS.rzGet(NS.RE.id):null;const prev=r?NS.rzCurV(r).d:null;
if(prev&&rzNorm(prev)===rzNorm(d)){if(r&&(r.photo||'')!==(NS.RE.photo||'')){if(NS.RE.photo)r.photo=NS.RE.photo;else delete r.photo;NS.save();const id=r.id;NS.RE=null;NS.draftClear();NS.stack=[{name:'rez',id:null}];NS.R={name:'rezv',id,ver:0};NS.RC={id:null,ver:0,total:0,anchor:null};NS.draw();NS.toast('Foto gespeichert');return}NS.toast('Keine Änderung zum Speichern');return}
let diff=prev?rzDiff(prev,d):[];if(prev&&!diff.length)diff=['Mengenbasis oder Anordnung angepasst'];
NS.RE.pending={d,diff};const n=r?NS.rzCurV(r).n+1:1;
NS.openSheet(`<h2>${r?'Neue Version v'+n:'Rezept speichern'}</h2>${diff.length?`<div class="cap">Das hat sich geändert</div><div class="rz-diff nm">${diff.slice(0,10).map(x=>`<div>${NS.esc(x)}</div>`).join('')}${diff.length>10?`<div class="s">und ${diff.length-10} weitere</div>`:''}</div>`:''}
<details class="acc" ${r?'open':''}><summary>${r?'Notiz zur Version':'Notiz zur ersten Fassung'} <small>optional</small></summary><div class="in"><textarea id="rn" placeholder="${r?'z. B. weniger Öl, damit es besser einzieht':'optional'}" style="width:100%;min-height:70px"></textarea></div></details>
<div class="hint">Jede Speicherung bleibt als eigene Version erhalten.</div>
<div class="btns"><button class="btn" data-click="rzDoSave">${r?'Als v'+n+' speichern':'Speichern'}</button><button class="btn sec" data-click="closeSheet">Zurück</button></div>`)}
function rzSave(){return NS.rzSave_L2.apply(this,arguments)}
function rzDoSave_L1(){const {d,diff}=NS.RE.pending;const note=NS.val('rn').trim();let r=NS.RE.id?NS.rzGet(NS.RE.id):null;const now=new Date().toISOString();
if(!r){r={id:NS.uid(),created:now,vers:[]};NS.rzAll().push(r)}
const n=r.vers.length?NS.rzCurV(r).n+1:1;r.vers.push({n,date:now,note:note||(n===1?'Erste Fassung':''),diff:n===1?[]:diff,d,from:NS.RE.base||0,st:''});if(NS.RE.photo)r.photo=NS.RE.photo;else delete r.photo;
NS.save();const id=r.id;NS.RE=null;NS.draftClear();NS.closeSheet();NS.stack=[{name:'rez',id:null}];NS.R={name:'rezv',id,ver:0};NS.RC={id:null,ver:0,total:0,anchor:null};NS.draw();NS.toast(n===1?'Rezept gespeichert':'Version v'+n+' gespeichert')}
function rzDoSave(){return NS.rzDoSave_L2.apply(this,arguments)}

/* ---------- Versionen ---------- */
function rzVerl_L1(){const r=NS.rzGet(NS.R.id);if(!r){NS.tab('rez');return}const m=NS.$('#main');const cur=NS.rzCurV(r);
m.innerHTML=`<div class="rz-t nm" style="font-size:1.25rem">${NS.esc(cur.d.name)}</div><div class="s">${r.vers.length} Version${r.vers.length>1?'en':''}</div><div style="margin-top:12px">${r.vers.slice().reverse().map(v=>{const nc=NS.rzChgAll().filter(c=>c.rez===r.id&&c.ver===v.n).length;
const fl=(v.note||'').split('\n')[0];
return `<details class="acc rz-v"><summary><span class="rz-vs"><b>v${v.n}</b><span class="s">${NS.dde(v.date.slice(0,10)).replace(/\.\d{4}$/,'.')}</span>${v.n===cur.n?'<span class="badge">aktuell</span>':''}${v.st==='fav'?'<span class="badge">Favorit</span>':''}${v.st==='bad'?'<span class="badge u">verworfen</span>':''}${nc?`<span class="badge">${nc}×</span>`:''}<span class="nm rz-vn">${NS.esc(fl)}</span></span></summary><div class="in">
<div class="s">${NS.dde(v.date.slice(0,10))} ${v.date.slice(11,16)}${nc?` · ${nc}× gemischt`:''}${v.from&&v.from!==v.n-1?` · aufbauend auf v${v.from}`:''}</div>
${v.note?`<div class="nm" style="margin-top:6px;white-space:pre-wrap">${NS.esc(v.note)}</div>`:''}
${v.diff&&v.diff.length?`<div class="rz-diff nm">${v.diff.slice(0,6).map(x=>`<div>${NS.esc(x)}</div>`).join('')}${v.diff.length>6?`<div class="s">und ${v.diff.length-6} weitere</div>`:''}</div>`:''}
<div class="rz-lk"><button class="lnk" data-click="rzOpen_2" data-click-a0="${r.id}" data-click-a1="${v.n}">Ansehen</button><button class="lnk" data-click="rzEdit_2" data-click-a0="${r.id}" data-click-a1="${v.n}">Als Ausgangspunkt bearbeiten</button><button class="lnk" data-click="rzFork" data-click-a0="${r.id}" data-click-a1="${v.n}">Als neues Rezept speichern</button>${v.n!==cur.n?`<button class="lnk" data-click="rzDiffSheet" data-click-a0="${r.id}" data-click-a1="${v.n}">Unterschied zur aktuellen</button>`:''}<button class="lnk" data-click="rzMarkMenu" data-click-a0="${r.id}" data-click-a1="${v.n}">Markieren</button></div></div></details>`}).join('')}</div>`}
function rzVerl(){return NS.rzVerl_L2.apply(this,arguments)}
function rzDiffSheet_L1(id,n){const r=NS.rzGet(id);const a=NS.rzVer(r,n).d,b=NS.rzCurV(r).d;const L=rzDiff(a,b);
NS.openSheet(`<h2>v${n} → v${NS.rzCurV(r).n}</h2><div class="rz-diff nm" style="border:0;padding:0">${L.length?L.map(x=>`<div>${NS.esc(x)}</div>`).join(''):'<div class="s">Kein Unterschied.</div>'}</div>`)}
function rzDiffSheet(){return NS.rzDiffSheet_L2.apply(this,arguments)}
function rzMarkMenu_L1(id,n){const v=NS.rzVer(NS.rzGet(id),n);NS.openSheet(`<h2>Version v${n} markieren</h2><div class="row" data-click="rzMark_fav" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Favorit</b><div class="s">Die Version, die dir am besten gefällt</div></div>${v.st==='fav'?NS.ic('check','var(--pri)',18):''}</div><div class="row" data-click="rzMark_bad" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Verworfen</b><div class="s">Nicht weiterverfolgen</div></div>${v.st==='bad'?NS.ic('check','var(--pri)',18):''}</div>${v.st?`<div class="row" data-click="rzMark" data-click-a0="${id}" data-click-a1="${n}"><div class="t"><b>Markierung entfernen</b></div></div>`:''}`)}
function rzMarkMenu(){return NS.rzMarkMenu_L2.apply(this,arguments)}
function rzMark_L1(id,n,st){const v=NS.rzVer(NS.rzGet(id),n);v.st=v.st===st?'':st;NS.save();NS.closeSheet();rzVerl()}
function rzMark(){return NS.rzMark_L2.apply(this,arguments)}

/* ---------- Werkbank (Mischen) ---------- */
function rzMischStart(id,vn){NS.stack.push(NS.R);NS.R={name:'misch',id,ver:vn};NS.RM=null;NS.draw()}
function rzMisch(){const r=NS.rzGet(NS.R.id);if(!r){NS.tab('rez');return}const v=NS.rzVer(r,NS.R.ver);const d=v.d;
if(!NS.RM||NS.RM.id!==r.id||NS.RM.ver!==v.n){NS.RM={id:r.id,ver:v.n,total:(NS.RC.id===r.id&&NS.RC.ver===v.n)?NS.RC.total:(Math.round(NS.rzSum(d)*100)/100||100),ist:{},done:{},steps:{},touched:false};NS.rzWake(true)}
const m=NS.$('#main');const steps=d.mod.filter(x=>x.t==='schritt');
m.innerHTML=`<div class="rz-t nm" style="font-size:1.3rem">${NS.esc(d.name)}</div><div class="s">Version ${v.n} · Mischen</div>
<div class="card" style="padding:12px 14px;margin-top:12px"><label class="fld" style="margin:0"><span>Gesamtmenge (g)</span><input id="rm_tot" inputmode="decimal" value="${NS.rzIv(NS.RM.total)}" data-input="rmTot_value"></label></div>
<div class="rz-prog" id="rm_prog"></div><div id="rm_list"></div>
${steps.length?`<div class="cap" style="margin:18px 0 8px">Arbeitsschritte</div><div class="card">${steps.map((x,n)=>`<label class="rm-s"><input type="checkbox" ${NS.RM.steps[x.id]?'checked':''} data-change="rmStep_checked" data-change-a0="${x.id}"><div><b class="nm">${n+1}. ${NS.esc(x.titel||'Schritt')}</b>${x.text?`<div class="nm" style="font-size:.9rem;white-space:pre-wrap">${NS.esc(x.text)}</div>`:''}</div></label>`).join('')}</div>`:''}<div style="height:80px"></div>`;
rmList();
const old=document.getElementById('rzbar');if(old)old.remove();
NS.$('#view').insertAdjacentHTML('beforeend',`<div class="rz-bar" id="rzbar"><button class="btn sec" data-click="back">Abbrechen</button><button class="btn" data-click="rmFinish">Fertig gemischt</button></div>`)}
function rmRows(){const r=NS.rzGet(NS.RM.id);const d=NS.rzVer(r,NS.RM.ver).d;return {d,c:NS.rzCheck(d,NS.RM.total)}}
function rmList(){const {d,c}=rmRows();const box=document.getElementById('rm_list');if(!box)return;
box.innerHTML=d.phasen.map((p,pi)=>`<div class="cap nm" style="margin:16px 0 8px;text-transform:none;letter-spacing:0;font-size:.9rem">${NS.esc(p.name)}</div><div class="card">${p.z.map((z,zi)=>{const x=c.rows.find(a=>a.pi===pi&&a.zi===zi);const soll=NS.rzR(x.need);const ist=NS.RM.ist[z.id];
return `<div class="rm-r"><input type="checkbox" id="rmc_${z.id}" ${NS.RM.done[z.id]?'checked':''} data-change="rmChk_checked" data-change-a0="${z.id}" aria-label="Eingewogen"><div class="t" ${x.st==='dens'?`data-click="rzDens_draw" data-click-a0="${x.item.id}"`:''}><b class="nm">${NS.esc(NS.rzName(z)||'Zutat')}</b><div class="s"><span class="dot ${NS.rzDot(x.st)}"></span>${NS.rzStTxt(x)||'&nbsp;'}</div></div><div class="rm-soll">${NS.rzG(soll)}<small> g</small></div><input class="rm-ist" inputmode="decimal" enterkeyhint="next" placeholder="${NS.rzIv(soll)}" value="${ist!=null?NS.rzIv(ist):''}" data-input="rmIst_value" data-input-a0="${z.id}" data-focus="rmFoc" data-keydown="rmKey" aria-label="Ist-Einwaage"></div>`}).join('')}</div>`).join('');rmProg()}
function rmProg(){const {d}=rmRows();const all=d.phasen.flatMap(p=>p.z);const n=all.filter(z=>NS.RM.done[z.id]).length;const e=document.getElementById('rm_prog');if(e)e.innerHTML=`<div class="s" style="margin:12px 0 4px">${n} von ${all.length} Zutaten eingewogen</div><div class="bar" style="margin-top:0"><div style="width:${all.length?n/all.length*100:0}%"></div></div>`}
function rmTot(v){const n=NS.num(v);if(!(n>0))return;NS.RM.total=n;NS.RM.ist={};rmList()}
function rmChk(zid,on){NS.RM.done[zid]=on;NS.RM.touched=true;rmProg()}
function rmIst(zid,v){const n=NS.num(v);if(n>=0&&String(v).trim()!=='')NS.RM.ist[zid]=n;else delete NS.RM.ist[zid];NS.RM.touched=true;if(n>0&&!NS.RM.done[zid]){NS.RM.done[zid]=true;const c=document.getElementById('rmc_'+zid);if(c)c.checked=true;rmProg()}}
function rmFoc(e){setTimeout(()=>{try{e.scrollIntoView({block:'center',behavior:'smooth'})}catch(_){}},320)}
function rmKey(ev,e){if(ev.key!=='Enter')return;ev.preventDefault();const a=[...document.querySelectorAll('.rm-ist')];const j=a.indexOf(e)+1;if(a[j])a[j].focus();else e.blur()}
function rmStep(id,on){NS.RM.steps[id]=on;NS.RM.touched=true}
function rzBase(i,g){if(!i||i.unk||!(g>0))return null;if(i.kind==='w')return g;if(i.kind==='v'&&i.dens>0)return g/i.dens;return null}
function rzTake(i,g){const b=rzBase(i,g);if(b==null)return;i.total=Math.max(0,i.total-b)}
function rmFinish(){const {d,c}=rmRows();const lines=c.rows.map(x=>({x,use:NS.RM.ist[x.z.id]!=null?NS.RM.ist[x.z.id]:NS.rzR(x.need)}));
const undone=lines.filter(l=>!NS.RM.done[l.x.z.id]).length;
const anyAb=lines.some(l=>l.x.item&&rzBase(l.x.item,l.use)!=null);
const prev=lines.filter(l=>l.x.item).map(l=>{const i=l.x.item;const b=rzBase(i,l.use);
if(b==null)return anyAb?`<div class="rz-dl"><span class="nm">${NS.esc(i.name)}</span><span class="s">${i.unk?'Menge unbekannt':`<button class="lnk" data-click="rzDens_rmFinish" data-click-a0="${i.id}">Dichte eintragen</button>`}</span></div>`:'';
return `<div class="rz-dl"><span class="nm">${NS.esc(i.name)}</span><span>−${NS.rzG(l.use)} g${b>i.total+1e-9?' <small class="amb">Lager reicht nicht</small>':''}</span></div>`}).join('');
NS.openSheet(`<h2>Fertig gemischt</h2>${undone?`<div class="hint" style="margin:0 0 8px">${undone} Zutat${undone>1?'en sind':' ist'} noch nicht abgehakt. Es gelten die Sollwerte, wenn du keine Ist-Einwaage eingetragen hast.</div>`:''}
<div class="cap">Lagerabzug</div>${anyAb?prev:'<div class="s">Im Lager sind für diese Zutaten keine abziehbaren Mengen bekannt. Es wird nichts abgezogen.</div>'}
<label class="chk"><input type="radio" name="rmab" value="1" ${anyAb?'checked':''} ${anyAb?'':'disabled'}> Menge vom Lager abziehen</label><label class="chk"><input type="radio" name="rmab" value="0" ${anyAb?'':'checked'}> Nur die Charge speichern, nichts abziehen</label>
<label class="fld"><span>Notiz zur Charge</span><textarea id="rmnote" placeholder="optional, z. B. Konsistenz, Duft"></textarea></label>
<div class="btns"><button class="btn" data-click="rmDone">Charge speichern</button><button class="btn sec" data-click="closeSheet">Zurück</button></div>`)}
function rmDone(){const {d,c}=rmRows();const r=NS.rzGet(NS.RM.id);const lines=c.rows.map(x=>({x,use:NS.RM.ist[x.z.id]!=null?NS.RM.ist[x.z.id]:NS.rzR(x.need)}));
const ab=(document.querySelector('input[name=rmab]:checked')||{}).value==='1';const note=NS.val('rmnote').trim();const snap=JSON.stringify(NS.S);
const ch={id:NS.uid(),rez:r.id,ver:NS.RM.ver,date:new Date().toISOString(),total:NS.RM.total,note,stars:0,abz:ab,lines:lines.map(l=>({n:NS.rzName(l.x.z),item:l.x.item?l.x.item.id:'',soll:NS.rzR(l.x.need),ist:l.use}))};
if(ab)lines.forEach(l=>rzTake(l.x.item,l.use));NS.rzChgAll().push(ch);NS.save();NS.RM=null;NS.draftClear();NS.rzWake(false);NS.closeSheet();NS.stack=[{name:'chgs',id:null}];NS.R={name:'chg',id:ch.id};NS.draw();
if(ab)NS.undoOffer('Abzug vom Lager',snap,JSON.stringify(NS.S),true);else NS.toast('Charge gespeichert')}

/* ---------- Chargenbuch ---------- */
const rzStars=n=>'★'.repeat(n||0)+'☆'.repeat(5-(n||0));
NS.rzStars=rzStars;
function rzChgOf(id){NS.stack.push(NS.R);NS.R={name:'chgs',id:null,rez:id};NS.draw()}
function rzChgs_L1(){const m=NS.$('#main');const fr=NS.R.rez?NS.rzGet(NS.R.rez):null;const l=NS.rzChgAll().filter(c=>!NS.R.rez||c.rez===NS.R.rez).sort((a,b)=>a.date<b.date?1:-1);
const hd=NS.R.rez?`<div class="rz-t nm" style="font-size:1.25rem">${NS.esc(fr?NS.rzCurV(fr).d.name:'Rezept')}</div><div class="s" style="margin-bottom:12px">${l.length} ${l.length===1?'Charge':'Chargen'}</div>`:'';
if(!l.length){m.innerHTML=hd+`<div class="card rz-empty"><div class="rz-t" style="margin-bottom:6px">${NS.R.rez?'Noch keine Charge':'Chargenbuch'}</div><div class="s" style="font-size:.92rem;line-height:1.5">Jedes Mal, wenn du ein Rezept mischst, entsteht hier eine Charge: mit Datum, den Mengen, die du wirklich eingewogen hast, deiner Bewertung und deinen Notizen.</div></div>`;return}
m.innerHTML=hd+`<div class="card">${l.map(c=>{const r=NS.rzGet(c.rez);return `<div class="row" data-click="openChg" data-click-a0="${c.id}"><div class="t"><b class="nm rz-rn">${NS.esc(r?NS.rzVer(r,c.ver).d.name:'Gelöschtes Rezept')}</b><div class="s">${NS.dde(c.date.slice(0,10))} · v${c.ver} · ${NS.nf(c.total)} g</div></div><span class="rz-st">${c.stars?rzStars(c.stars):''}</span></div>`}).join('')}</div>`}
function rzChgs(){return NS.rzChgs_L2.apply(this,arguments)}
function rzChg_L1(){const c=NS.rzChgAll().find(x=>x.id===NS.R.id);if(!c){NS.tab('chgs');return}const r=NS.rzGet(c.rez);const m=NS.$('#main');const d=r?NS.rzVer(r,c.ver).d:null;
m.innerHTML=`<div class="rz-t nm">${NS.esc(d?d.name:'Gelöschtes Rezept')}</div><div class="s" style="margin-top:4px">Charge vom ${NS.dde(c.date.slice(0,10))}, ${c.date.slice(11,16)} Uhr · Version ${c.ver} · ${NS.nf(c.total)} g · ${c.abz?'vom Lager abgezogen':'ohne Lagerabzug'}</div>
<div class="cap" style="margin:18px 0 6px">Wie ist es geworden?</div><div class="rz-stars" id="rzst">${[1,2,3,4,5].map(n=>`<button data-click="rzStar" data-click-a0="${c.id}" data-click-a1="${n}" aria-label="${n} Sterne">${n<=(c.stars||0)?'★':'☆'}</button>`).join('')}</div>
<label class="fld"><span>Notizen</span><textarea data-input="rzChgNote_value" data-input-a0="${c.id}" placeholder="Konsistenz, Duft, Hautgefühl, was du beim nächsten Mal ändern willst">${NS.esc(c.note)}</textarea></label>
<div class="cap" style="margin:18px 0 6px">Eingewogen</div><div class="card">${c.lines.map(l=>`<div class="rz-dl" style="padding:8px 14px"><span class="nm">${NS.esc(l.n)}</span><span>${NS.rzG(l.ist)} g${Math.abs(l.ist-l.soll)>0.001?` <small class="s">Soll ${NS.rzG(l.soll)}</small>`:''}</span></div>`).join('')}</div>
<div class="btns">${r?`<button class="btn sec" data-click="rzOpen_2" data-click-a0="${r.id}" data-click-a1="${c.ver}">Rezept ansehen</button><button class="btn sec" data-click="rzMischStart" data-click-a0="${r.id}" data-click-a1="${c.ver}">Noch einmal mischen</button>`:''}</div>
<div style="text-align:center;margin-top:14px"><button class="lnk" style="color:var(--err)" data-click="rzChgDel" data-click-a0="${c.id}">Charge löschen</button></div>`}
function rzChg(){return NS.rzChg_L2.apply(this,arguments)}
function rzStar(id,n){const c=NS.rzChgAll().find(x=>x.id===id);c.stars=c.stars===n?0:n;NS.save();const e=document.getElementById('rzst');if(e)e.innerHTML=[1,2,3,4,5].map(k=>`<button data-click="rzStar" data-click-a0="${id}" data-click-a1="${k}" aria-label="${k} Sterne">${k<=c.stars?'★':'☆'}</button>`).join('')}
NS.rzNT=null;function rzChgNote(id,v){const c=NS.rzChgAll().find(x=>x.id===id);c.note=v;clearTimeout(NS.rzNT);NS.rzNT=setTimeout(NS.save,500)}
function rzChgDel(id){NS.rzAsk('Charge löschen?','Der Eintrag wird entfernt. Mengen, die vom Lager abgezogen wurden, kommen nicht zurück.','Löschen',()=>{NS.S.chg=NS.rzChgAll().filter(x=>x.id!==id);NS.save();NS.back()})}

/* ---------- Rezeptkarte drucken ---------- */
function rzCardHtml_L1(id,vn,o){o=Object.assign({foto:1,inci:1,eck:1,ablauf:1,sh:1},o||{});const r=NS.rzGet(id);const v=NS.rzVer(r,vn);const d=v.d;const sum=NS.rzSum(d)||1;const inci=NS.rzInci(d);
const sh=[];d.phasen.forEach(p=>p.z.forEach(z=>{const i=NS.rzItem(z);const t=((i&&NS.CM[i.cid]&&NS.CM[i.cid].sh)||(i&&i.sh)||'').trim();if(t&&!sh.some(a=>a[0]===NS.rzName(z)))sh.push([NS.rzName(z),t])}));
const css='body{font:13px/1.5 Georgia,serif;margin:20px;color:#111}h1{font-size:24px;margin:0 0 2px}h2{font:600 11px/1 sans-serif;letter-spacing:.12em;text-transform:uppercase;margin:18px 0 6px;padding-bottom:4px;border-bottom:1px solid #888}table{border-collapse:collapse;width:100%}td{padding:3px 6px;border-bottom:1px solid #ddd;vertical-align:top}td.r{text-align:right;white-space:nowrap}.s{color:#555;font-size:11px;font-family:sans-serif}.p{font:600 12px sans-serif;margin:10px 0 2px}p{margin:2px 0 8px;white-space:pre-wrap}';
const meta=!o.eck?'':[d.zweck&&'Einsatzzweck: '+d.zweck,d.ph&&'Ziel-pH: '+d.ph,d.ergibt&&'Ergibt: '+d.ergibt,d.zeit&&'Zeitaufwand: '+NS.rzZeit(d.zeit),d.grad&&'Schwierigkeit: '+d.grad].filter(Boolean).join(' · ');
const ph=r.photo&&o.foto?`<img src="${r.photo}" alt="" style="float:right;max-width:38%;max-height:60mm;object-fit:cover;border-radius:6px;margin:0 0 8px 14px">`:'';
const body=`${ph}<h1>${NS.esc(d.name)}</h1><div class="s">Version ${v.n} · ${NS.dde(v.date.slice(0,10))}${meta?' · '+NS.esc(meta):''}</div>
${NS.rzHeadHtml(d,sum)}${d.phasen.map(p=>`${p.typ||d.phasen.length>1?`<div class="p">${NS.esc(p.name)}</div>`:''}<table>${p.z.map(z=>`<tr><td>${NS.esc(NS.rzName(z))}</td><td class="r">${NS.nf(z.g,2)} g</td><td class="r s">${NS.nf(z.g/sum*100,1)} %</td></tr>`).join('')}</table>`).join('')}${NS.rzHeadList(d).multi?'':`<div class="s" style="margin-top:4px">Summe ${NS.nf(sum,2)} g</div>`}
${d.mod.length&&o.ablauf?`<h2>Ablauf und Hinweise</h2>${d.mod.map((x,n)=>`<div class="p">${x.t==='schritt'?d.mod.slice(0,n+1).filter(y=>y.t==='schritt').length+'. ':''}${NS.esc(x.titel||NS.RZMT[x.t][0])}${x.t!=='schritt'&&x.titel?` <span class="s">(${NS.RZMT[x.t][0]})</span>`:''}</div>${x.text?`<p>${NS.esc(x.text)}</p>`:''}`).join('')}`:''}
${inci.text&&o.inci?`<h2>INCI-Deklaration (Entwurf)</h2><p>${NS.esc(inci.text)}</p>`:''}
${sh.length&&o.sh?`<h2>Hinweise zu Rohstoffen</h2>${sh.map(a=>`<div class="p">${NS.esc(a[0])}</div><p>${NS.esc(a[1])}</p>`).join('')}`:''}
<div class="s" style="margin-top:18px">INCIheinz · privates Rezeptbuch</div>`;return {css,body,title:d.name}}
function rzCardHtml(){return NS.rzCardHtml_L2.apply(this,arguments)}
function rzPrintDoc_L1(css,title,body){const h='<!doctype html><html><head><meta charset="utf-8"><title>'+NS.esc(title)+'</title><style>'+css+'</style></head><body>'+body+'</bo'+'dy></ht'+'ml>';
const f=document.createElement('iframe');f.style.cssText='position:fixed;right:0;bottom:0;width:0;height:0;border:0';document.body.appendChild(f);f.onload=()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){NS.toast('Drucken nicht möglich')}setTimeout(()=>f.remove(),120000)};f.srcdoc=h}
function rzPrintDoc(){return NS.rzPrintDoc_L2.apply(this,arguments)}
function rzPrint(id,vn){const x=rzCardHtml(id,vn);rzPrintDoc(x.css,x.title,x.body)}
function rzPrintBook(){NS.RZX={kind:'book',ids:NS.rzPubDefaultIds('book'),fmt:'pdf',o:{foto:1,eck:1,ablauf:1,inci:1,sh:1}};NS.rzPubGo()}
Object.assign(NS.ACTIONS,{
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
  "RE_photo_RE":function(event,a){NS.RE.photo='';NS.RE.dirty=true;rzEd()},
  "rzF_grad_rzEd":function(event,a){rzF('grad',a[0]);rzEd()},
  "rzPickZ":function(event,a){rzPickZ(NS.V(a[0]),-1)},
  "rzScaleSheet":function(event,a){rzScaleSheet()},
  "rzModO_open":function(event,a){rzModO(NS.V(a[0]),this.open)},
  "rzDrag_rz_dw":function(event,a){NS.rzDrag(event,'.rz-dw',rzModOrder)},
  "preventDefault_stopPropagation":function(event,a){event.preventDefault();event.stopPropagation()},
  "rzMod_titel_value":function(event,a){rzMod(NS.V(a[0]),'titel',this.value)},
  "rzMod_text_value":function(event,a){rzMod(NS.V(a[0]),'text',this.value)},
  "rzModMove":function(event,a){rzModMove(NS.V(a[0]),-1)},
  "rzModMove_2":function(event,a){rzModMove(NS.V(a[0]),1)},
  "rzModDel":function(event,a){rzModDel(NS.V(a[0]))},
  "rzAddMod_2":function(event,a){rzAddMod(NS.V(a[0]))},
  "rzMod_titel_rzEd":function(event,a){rzMod(NS.V(a[0]),'titel',a[1]);rzEd()},
  "rzSave":function(event,a){rzSave()},
  "rzZMenu":function(event,a){rzZMenu(NS.V(a[0]),NS.V(a[1]))},
  "rzZg_value":function(event,a){rzZg(NS.V(a[0]),NS.V(a[1]),this.value)},
  "rzZU":function(event,a){rzZU(NS.V(a[0]),NS.V(a[1]))},
  "rzDrag_rz_ph":function(event,a){NS.rzDrag(event,'.rz-ph',rzPhOrder)},
  "rzPh_value":function(event,a){rzPh(NS.V(a[0]),this.value)},
  "rzPhMenu":function(event,a){rzPhMenu(NS.V(a[0]))},
  "rzAssign":function(event,a){rzAssign(NS.V(a[0]))},
  "rzAssignDo":function(event,a){rzAssignDo()},
  "rzAsTog_checked":function(event,a){rzAsTog(a[0],this.checked)},
  "rzMoveOne":function(event,a){rzMoveOne(NS.V(a[0]),NS.V(a[1]),NS.V(a[2]))},
  "rzScaleDo":function(event,a){rzScaleDo()},
  "document_getElementById_rzs_t":function(event,a){document.getElementById('rzs_t').value=a[0]},
  "RZSU_g_parentNode":function(event,a){NS.RZSU='g';this.parentNode.children[0].className='on';this.parentNode.children[1].className=''},
  "RZSU_ml_parentNode":function(event,a){NS.RZSU='ml';this.parentNode.children[0].className='';this.parentNode.children[1].className='on'},
  "closeSheet_rzAssign":function(event,a){NS.closeSheet();rzAssign(NS.V(a[0]))},
  "rzPhDel":function(event,a){rzPhDel(NS.V(a[0]))},
  "rzPhType":function(event,a){rzPhType(NS.V(a[0]),a[1])},
  "rzPhMove":function(event,a){rzPhMove(NS.V(a[0]),-1)},
  "rzPhMove_2":function(event,a){rzPhMove(NS.V(a[0]),1)},
  "closeSheet_rzPickZ":function(event,a){NS.closeSheet();rzPickZ(NS.V(a[0]),NS.V(a[1]))},
  "rzZDel":function(event,a){rzZDel(NS.V(a[0]),NS.V(a[1]))},
  "rzConfirmZ":function(event,a){NS.rzConfirmZ(a[0])},
  "rzNewRaw":function(event,a){NS.rzNewRaw(NS.V(a[0]),NS.V(a[1]))},
  "rzMoveSheet":function(event,a){rzMoveSheet(NS.V(a[0]),NS.V(a[1]))},
  "rzZMove":function(event,a){rzZMove(NS.V(a[0]),NS.V(a[1]),-1)},
  "rzZMove_2":function(event,a){rzZMove(NS.V(a[0]),NS.V(a[1]),1)},
  "rzPickList":function(event,a){rzPickList()},
  "rzSetZ_i":function(event,a){rzSetZ('i',a[0])},
  "rzSetZ_c":function(event,a){rzSetZ('c',a[0])},
  "rzSetZ_t":function(event,a){rzSetZ('t')},
  "rzAblauf":function(event,a){rzAblauf()},
  "rzNewMod":function(event,a){rzNewMod(a[0])},
  "rzDoSave":function(event,a){rzDoSave()},
  "rzOpen_2":function(event,a){NS.rzOpen(a[0],NS.V(a[1]))},
  "rzMarkMenu":function(event,a){rzMarkMenu(a[0],NS.V(a[1]))},
  "rzDiffSheet":function(event,a){rzDiffSheet(a[0],NS.V(a[1]))},
  "rzMark_fav":function(event,a){rzMark(a[0],NS.V(a[1]),'fav')},
  "rzMark_bad":function(event,a){rzMark(a[0],NS.V(a[1]),'bad')},
  "rzMark":function(event,a){rzMark(a[0],NS.V(a[1]),'')},
  "rmTot_value":function(event,a){rmTot(this.value)},
  "rmStep_checked":function(event,a){rmStep(a[0],this.checked)},
  "rmFinish":function(event,a){rmFinish()},
  "rmChk_checked":function(event,a){rmChk(a[0],this.checked)},
  "rmIst_value":function(event,a){rmIst(a[0],this.value)},
  "rmFoc":function(event,a){rmFoc(this)},
  "rmKey":function(event,a){rmKey(event,this)},
  "rzDens_rmFinish":function(event,a){NS.rzDens(a[0],()=>rmFinish())},
  "rmDone":function(event,a){rmDone()},
  "openChg":function(event,a){NS.stack.push(NS.R);NS.R={name:'chg',id:a[0]};NS.draw()},
  "rzChgNote_value":function(event,a){rzChgNote(a[0],this.value)},
  "rzChgDel":function(event,a){rzChgDel(a[0])},
  "rzStar":function(event,a){rzStar(a[0],NS.V(a[1]))}
});
