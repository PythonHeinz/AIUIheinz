import {NS} from './ns.js';
NS.kbSync=kbSync;NS.hSync=hSync;NS.hDo=hDo;NS.openSheet_L2=openSheet_L2;NS.closeSheet_L2=closeSheet_L2;NS.draw_L5=draw_L5;NS.pick_L2=pick_L2;NS.closePick_L2=closePick_L2;NS.draftSnap=draftSnap;NS.draftPut=draftPut;NS.draftFlush=draftFlush;NS.draftClear=draftClear;NS.draftCheck=draftCheck;NS.draftRestore=draftRestore;NS.draftDrop=draftDrop;NS.rzDrag=rzDrag;NS.rzDragMove=rzDragMove;NS.rzDragTick=rzDragTick;NS.rzDragEnd=rzDragEnd;NS.rzImgScale=rzImgScale;NS.rzPhotoSheet=rzPhotoSheet;NS.rzPhotoGo=rzPhotoGo;NS.rzPhotoMenu=rzPhotoMenu;NS.sheetMehr_L3=sheetMehr_L3;NS.sheetExpOpen=sheetExpOpen;NS.sheetAppSet_L1=sheetAppSet_L1;NS.sheetAppSet=sheetAppSet;NS.sheetLagerSet=sheetLagerSet;NS.sheetSettings_L4=sheetSettings_L4;NS.sheetRzSet=sheetRzSet;NS.rzAblOrder=rzAblOrder;NS.rzModTog=rzModTog;NS.rzAblAdd=rzAblAdd;NS.rzAblDel=rzAblDel;NS.rzStepSet=rzStepSet;NS.rziAmount=rziAmount;NS.rziMatch=rziMatch;NS.rzParse_L1=rzParse_L1;NS.rzParse=rzParse;NS.rzPre=rzPre;NS.rzParse_L2=rzParse_L2;NS.sheetRzImport_L1=sheetRzImport_L1;NS.sheetRzImport=sheetRzImport;NS.rzOcr=rzOcr;NS.sheetProduct_L3=sheetProduct_L3;NS.rzImportRun=rzImportRun;NS.rzImportPrev_L1=rzImportPrev_L1;NS.rzImportPrev=rzImportPrev;NS.rzImportOpen_L1=rzImportOpen_L1;NS.rzImportOpen=rzImportOpen;NS.rzImportFile=rzImportFile;NS.rzpOf=rzpOf;NS.sheetRzExport_L1=sheetRzExport_L1;NS.sheetRzExport=sheetRzExport;NS.rzPubDefaultIds=rzPubDefaultIds;NS.sheetRzPub_L1=sheetRzPub_L1;NS.sheetRzPub=sheetRzPub;NS.rzxTog=rzxTog;NS.rzxAll=rzxAll;NS.rzxCnt=rzxCnt;NS.rzTextOf_L1=rzTextOf_L1;NS.rzTextOf=rzTextOf;NS.rzPubGo_L1=rzPubGo_L1;NS.rzPubGo=rzPubGo;NS.sheetMehr_L4=sheetMehr_L4;NS.sheetRzExport_L2=sheetRzExport_L2;NS.rzStatData=rzStatData;NS.rzStatSheet=rzStatSheet;NS.rzStatPage=rzStatPage;NS.rzStatDet=rzStatDet;NS.sheetAppSet_L2=sheetAppSet_L2;NS.sheetSettings_L5=sheetSettings_L5;NS.sheetExport_L3=sheetExport_L3;NS.lagerDec=lagerDec;NS.fmt_L2=fmt_L2;NS.accSet_L1=accSet_L1;NS.accSet=accSet;NS.setLang_L2=setLang_L2;NS.accHtml=accHtml;NS.lbSizeTog=lbSizeTog;NS.lbCnt=lbCnt;NS.lbCntShow=lbCntShow;NS.sheetLabels_L2=sheetLabels_L2;NS.lbRender_L2=lbRender_L2;NS.lbRender2_L2=lbRender2_L2;NS.lbPrint_L2=lbPrint_L2;
/* =====================================================================
   js23: Entwurf, Zurück-Geste, Tastatur, Ziehen, Foto, Menüs, Rezept-Import/Export
   ===================================================================== */
/* ---------- Tastatur: Speichern-Leiste und Kopf weichen ---------- */
NS.HMAX=window.innerHeight;
const isTxt=e=>!!e&&((e.tagName==='INPUT'&&!/^(checkbox|radio|file|button|submit|range|color)$/i.test(e.type))||e.tagName==='TEXTAREA');
NS.isTxt=isTxt;
function kbSync(){const foc=isTxt(document.activeElement);if(!foc||window.innerHeight>NS.HMAX)NS.HMAX=window.innerHeight;document.documentElement.classList.toggle('kb',foc&&window.innerHeight<NS.HMAX-120)}
['focusin','focusout','resize'].forEach(ev=>window.addEventListener(ev,()=>setTimeout(kbSync,60)));

/* ---------- Zurück-Geste von Android: einen Schritt zurück, nie die App schließen ---------- */
NS.HD=0,NS.HIGN=0,NS.HBUSY=false,NS.HT=null;
try{history.replaceState({n:0},'')}catch(_){}
const hDepth=()=>NS.stack.length+(document.getElementById('sheet')?1:0)+(document.getElementById('sheet2')?1:0);
NS.hDepth=hDepth;
function hSync(){clearTimeout(NS.HT);NS.HT=setTimeout(hDo,30)}
function hDo(){if(NS.HBUSY)return;const d=hDepth();try{if(d>NS.HD){for(let k=NS.HD+1;k<=d;k++)history.pushState({n:k},'');NS.HD=d}else if(d<NS.HD){NS.HBUSY=true;NS.HIGN=1;const k=NS.HD-d;NS.HD=d;history.go(-k)}}catch(_){NS.HBUSY=false;NS.HIGN=0}}
window.addEventListener('popstate',e=>{if(NS.HIGN){NS.HIGN=0;NS.HBUSY=false;hSync();return}
const k=(e.state&&e.state.n)||0;NS.HD=k;
if(document.getElementById('sheet2'))NS.closePick();else if(document.getElementById('sheet'))NS.closeSheet();else if(NS.stack.length)NS.back();
hSync()});
function openSheet_L2(){const r=NS.openSheet_L1.apply(this,arguments);hSync();return r}
function closeSheet_L2(){const r=NS.closeSheet_L1.apply(this,arguments);hSync();return r}
function draw_L5(){const r=NS.draw_L4.apply(this,arguments);hSync();return r}
function pick_L2(){const r=NS.pick_L1.apply(this,arguments);hSync();return r}
function closePick_L2(){const r=NS.closePick_L1.apply(this,arguments);hSync();return r}

/* ---------- Entwurf: nichts geht verloren, auch wenn Android die App beendet ---------- */
NS.OCRCB=null;
NS.DR_LAST='',NS.DR_PEND=null;
const DR_KEY='inciheinz-draft';
NS.DR_KEY=DR_KEY;
function draftSnap(){if(NS.R.name==='reze'&&NS.RE&&NS.RE.dirty)return JSON.stringify({v:1,kind:'reze',RE:NS.RE,R:{name:'reze',id:NS.RE.id}});
if(NS.R.name==='misch'&&NS.RM&&NS.RM.touched)return JSON.stringify({v:1,kind:'misch',RM:NS.RM,R:{name:'misch',id:NS.R.id,ver:NS.R.ver}});return ''}
function draftPut(s){const o=JSON.parse(s);o.t=Date.now();try{localStorage.setItem(DR_KEY,JSON.stringify(o))}catch(e){try{if(o.RE){o.RE.photo='';localStorage.setItem(DR_KEY,JSON.stringify(o))}}catch(_){}}}
function draftFlush(){const s=draftSnap();if(s&&s!==NS.DR_LAST){NS.DR_LAST=s;draftPut(s)}}
function draftClear(){NS.DR_LAST='';NS.DR_PEND=null;try{localStorage.removeItem(DR_KEY)}catch(_){}}
setInterval(()=>{const s=draftSnap();if(s){if(s!==NS.DR_LAST){NS.DR_LAST=s;draftPut(s)}}else if(!NS.DR_PEND&&NS.DR_LAST)draftClear()},1200);
window.addEventListener('pagehide',draftFlush);document.addEventListener('visibilitychange',()=>{if(document.hidden)draftFlush()});
function draftCheck(){let d=null;try{d=JSON.parse(localStorage.getItem(DR_KEY)||'null')}catch(_){}
if(!d||!d.kind||Date.now()-d.t>14*864e5||(d.kind==='misch'&&!NS.rzGet(d.R.id))){if(d)draftClear();return}
if(NS.RE||NS.RM)return;NS.DR_PEND=d;const dt=new Date(d.t);const when=NS.dde(dt.toISOString().slice(0,10))+', '+String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0')+' Uhr';
const nm=d.kind==='reze'?(d.RE.d.name||''):(()=>{const r=NS.rzGet(d.R.id);return r?NS.rzCurV(r).d.name:''})();
NS.openSheet(`<h2>Entwurf gefunden</h2><div style="font-size:.92rem;line-height:1.45">${d.kind==='reze'?'Dein Rezept':'Deine Mischung'}${nm?` <b class="nm">${NS.esc(nm)}</b>`:''} war noch in Arbeit (${when}). Möchtest du dort weitermachen?</div><div class="btns"><button class="btn" data-click="draftRestore">Weiter bearbeiten</button><button class="btn sec" data-click="draftDrop">Verwerfen</button></div>`)}
function draftRestore(){const d=NS.DR_PEND;NS.DR_PEND=null;if(!d)return;NS.closeSheet();
if(d.kind==='reze'){NS.RE=d.RE;NS.RE.dirty=true;NS.stack=[{name:'rez',id:null}];NS.R={name:'reze',id:NS.RE.id}}else{NS.RM=d.RM;NS.stack=[{name:'rez',id:null}];NS.R={name:'misch',id:d.R.id,ver:d.R.ver};NS.rzWake(true)}NS.draw()}
function draftDrop(){draftClear();NS.closeSheet()}
(async()=>{for(let k=0;k<150;k++){let ok=false;try{ok=NS.S&&NS.S.seeded&&document.getElementById('view')&&document.getElementById('view').children.length}catch(_){}if(ok)break;await new Promise(r=>setTimeout(r,100))}try{draftCheck()}catch(_){}})();

/* ---------- Ziehen am Griff (Module und Phasen) ---------- */
NS.DRG=null;
function rzDrag(ev,sel,done){if(ev.button>0)return;ev.preventDefault();ev.stopPropagation();const g=ev.currentTarget;const item=g.closest(sel);if(!item)return;const cont=item.parentElement;const main=document.getElementById('main');
cont.classList.add('rz-dragging');const r0=item.getBoundingClientRect();
NS.DRG={item,cont,sel,main,done,g,grab:Math.min(ev.clientY-r0.top,Math.max(r0.height-6,6)),y:ev.clientY,pid:ev.pointerId};item.classList.add('rz-drag-on');
window.addEventListener('pointermove',rzDragMove);window.addEventListener('pointerup',rzDragEnd);window.addEventListener('pointercancel',rzDragEnd);
try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
NS.DRG.timer=setInterval(rzDragTick,16);rzDragTick()}
function rzDragMove(ev){if(NS.DRG)NS.DRG.y=ev.clientY}
function rzDragTick(){const d=NS.DRG;if(!d)return;const mr=d.main.getBoundingClientRect();if(d.y<mr.top+70)d.main.scrollTop-=12;else if(d.y>mr.bottom-70)d.main.scrollTop+=12;
d.item.style.transform='';const h=d.item.getBoundingClientRect().height;const cy=d.y-d.grab+h/2;
const sibs=[...d.cont.children].filter(e=>e!==d.item&&e.matches(d.sel));let before=null;for(const s of sibs){const r=s.getBoundingClientRect();if(cy<r.top+r.height/2){before=s;break}}
const cur=d.item.nextElementSibling&&d.item.nextElementSibling.matches(d.sel)?d.item.nextElementSibling:(()=>{let n=d.item.nextElementSibling;while(n&&!n.matches(d.sel))n=n.nextElementSibling;return n})();
if(before!==cur){if(before)d.cont.insertBefore(d.item,before);else d.cont.appendChild(d.item)}
d.item.style.transform='';const top0=d.item.getBoundingClientRect().top;d.item.style.transform=`translateY(${d.y-d.grab-top0}px)`}
function rzDragEnd(){const d=NS.DRG;if(!d)return;NS.DRG=null;clearInterval(d.timer);window.removeEventListener('pointermove',rzDragMove);window.removeEventListener('pointerup',rzDragEnd);window.removeEventListener('pointercancel',rzDragEnd);
d.item.style.transform='';d.item.classList.remove('rz-drag-on');d.cont.classList.remove('rz-dragging');
const ids=[...d.cont.children].filter(e=>e.matches(d.sel)).map(e=>e.dataset.id);d.done(ids)}

/* ---------- Foto des fertigen Produkts ---------- */
NS.RZPHCB=null;
function rzImgScale(f,max,q){return createImageBitmap(f).then(bm=>{const k=Math.min(1,max/Math.max(bm.width,bm.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*k));c.height=Math.max(1,Math.round(bm.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q||.82)})}
function rzPhotoSheet(cb){NS.RZPHCB=cb;NS.openSheet(`<h2>Foto des fertigen Produkts</h2><div class="s" style="margin:4px 0 10px">Das Foto liegt nur auf deinem Gerät. Du kannst es später auf Rezeptkarten und in Publikationen verwenden.</div><div class="btns col"><button class="btn" data-click="rzPhotoGo_cam">Kamera</button><button class="btn sec" data-click="rzPhotoGo_gal">Galerie</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function rzPhotoGo(m){const i=document.createElement('input');i.type='file';i.accept='image/*';if(m==='cam')i.setAttribute('capture','environment');i.style.display='none';
i.onchange=async()=>{const f=i.files&&i.files[0];i.remove();if(!f)return;try{const u=await rzImgScale(f,1000,.82);NS.closeSheet();const cb=NS.RZPHCB;NS.RZPHCB=null;if(cb)cb(u)}catch(e){NS.toast('Das Bild konnte nicht gelesen werden')}};document.body.appendChild(i);i.click()}
function rzPhotoMenu(id){const r=NS.rzGet(id);if(!r)return;
NS.openSheet(`<h2>Foto</h2>${NS.rowH(['photo',r.photo?'Foto ändern':'Foto hinzufügen','',["rzPhotoSheet_u_rzGet",id]])}${r.photo?NS.rowH(['trash','Foto entfernen','',`closeSheet();delete rzGet('${id}').photo;save();draw()`,'var(--err)']):''}`)}

/* ---------- Mehr-Menüs: je Bereich eigene Einträge, unten die gemeinsamen Einstellungen ---------- */
NS.SETCTX='app';
const mcap=t=>`<div class="cap" style="margin:12px 0 0">${t}</div>`;
NS.mcap=mcap;
const mrows=a=>a.map(x=>NS.rowH([x[0],x[1],x[3]||'',x[2]])).join('');
NS.mrows=mrows;
const mAppBlock=()=>mcap('Für die ganze App')+`<div class="s" style="margin:2px 0 2px">Gilt für Lager und Rezeptbuch gleichermaßen, hier und dort dasselbe.</div>`+mrows([['gear','Einstellungen',"sheetAppSet",'Sprache, Expertenmodus'],['shield','Sicherung der ganzen App',"sheetBackup",'Backup speichern und laden, Schritt zurück'],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]]);
NS.mAppBlock=mAppBlock;
function sheetMehr_L3(){const rz=document.getElementById('app')&&document.getElementById('app').classList.contains('rez');
if(rz)NS.openSheet(mcap('Rezeptbuch')+mrows([['import','Rezepte importieren',"sheetRzImport_2",'Aus Notizen: Text einfügen oder Foto lesen'],['export','Exportieren &amp; Publizieren',"sheetRzExport",'Rezeptkarte, Rezeptbuch, Chargenprotokoll, Sicherung']])+mcap('Rezept-Einstellungen')+mrows([['gear','Module &amp; Rundung',"sheetRzSet",'Welche Bausteine du beim Schreiben nutzt']])+mAppBlock());
else NS.openSheet(mcap('Arbeiten')+mrows([['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"tab_einkauf_closeSheet"],['stat','Statistik',"closeSheet_go_stat"]])+mcap('Daten')+mrows([['import','Import',"sheetImport"],['export','Export',"sheetExpOpen"],['refresh','Katalog aktualisieren',"sheetCatUpd"]])+mcap('Lager-Einstellungen')+mrows([['gear','Lagerorte &amp; Lieferanten',"sheetLagerSet",'Orte für Gefäße, Versandkosten je Lieferant']])+mAppBlock())}
function sheetExpOpen(){NS.sheetExport()}
const scap=t=>`<div class="cap" style="font-size:1rem;font-weight:700;color:var(--pri);letter-spacing:0;text-transform:none;border-bottom:2px solid var(--muted);padding-bottom:6px;margin:0 0 8px">${t}</div>`;
NS.scap=scap;
function sheetAppSet_L1(){NS.SETCTX='app';NS.openSheet(`<h2>Einstellungen</h2><div class="s" style="margin-bottom:12px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>
${scap('Sprache')}<button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[NS.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button>
<div style="height:26px"></div>${scap('Sichern und zurücknehmen')}${NS.rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])}${NS.UNDO?NS.rowH(['refresh','Letzte Änderung rückgängig',NS.esc(NS.UNDO.label),"closeSheet_doUndo_2"]):''}
<div style="height:26px"></div><label class="chk" style="margin:0 0 4px"><input type="checkbox" ${NS.S.expert?'checked':''} data-change="S_expert_checked"> Expertenmodus (Entwickleroptionen)</label>${NS.S.expert?NS.expertCard():'<div style="height:14px"></div>'}${NS.demoBlockHtml()}`)}
function sheetAppSet(){return NS.sheetAppSet_L3.apply(this,arguments)}
function sheetLagerSet(){NS.SETCTX='lager';NS.openSheet(`<h2>Lager-Einstellungen</h2>${scap('Lagerorte')}<div class="s" style="margin-bottom:6px">Diese Orte kannst du bei Artikeln und Gefäßen auswählen.</div>${NS.S.orte.map((o,n)=>`<div class="row" style="padding:0 2px;cursor:default"><div class="t"><b>${NS.esc(o)}</b></div><button class="ib" style="color:var(--sub)" data-click="delOrt" data-click-a0="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join('')||'<div class="s">Noch keine Orte.</div>'}
<div style="display:flex;gap:8px;margin-top:12px"><input id="no" placeholder="Neuer Lagerort, z. B. Schuhkarton" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="addOrt">Hinzufügen</button></div>
<div style="height:30px"></div>${scap('Lieferanten')}<div class="s" style="margin-bottom:6px">Versandkosten und Webseite je Lieferant. Neue legst du auch direkt bei der Bezugsquelle an.</div>${NS.liefsHtml()}<button class="pill" style="margin-top:10px" data-click="LIEFCB_sheetLiefEdit">+ Lieferant hinzufügen</button><div style="height:14px"></div>`)}
function sheetSettings_L4(){return NS.SETCTX==='lager'?sheetLagerSet():sheetAppSet()}
/* Sicherung: Hinweis auf die getrennten Rezept-Exporte */

/* ---------- Rezept-Einstellungen: Module verwalten, Rundung ---------- */
function sheetRzSet(){NS.SETCTX='rez';const off=NS.S.rzModOff||[];
NS.openSheet(`<h2>Module &amp; Ablauf</h2>${scap('Module')}<div class="s" style="margin-bottom:6px">Diese Bausteine bietest du beim Schreiben eines Rezepts an. Sie sind fest vorgegeben, weil die Dokumente zum Drucken sie verwenden. Bereits angelegte Module bleiben erhalten.</div>
${Object.keys(NS.RZMT).map(k=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0;align-items:center"><input type="checkbox" ${off.includes(k)?'':'checked'} data-change="rzModTog_checked" data-change-a0="${k}"> <span style="display:inline-flex;width:28px;justify-content:center">${NS.ic(NS.RZMT[k][1],'var(--pri)',20)}</span> ${NS.RZMT[k][0]}</label>`).join('')}
<div style="height:26px"></div>${scap('Standard-Ablauf')}<div class="s" style="margin-bottom:6px">Diese Titel setzt „Standard-Ablauf einfügen“ als leere Arbeitsschritte in ein Rezept ein. Zum Umsortieren ziehst du am Griff.</div>
<div id="rzablc">${NS.rzAbl().map((x,n)=>`<div class="rz-aw" data-id="${n}" style="display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--line);background:var(--bg)"><span class="rz-grip" data-pointerdown="rzDrag_rz_aw">${NS.rzGrip}</span><b class="nm" style="flex:1;padding:12px 2px">${NS.esc(x)}</b><button class="ib" style="color:var(--sub)" data-click="rzAblDel" data-click-a0="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join('')}</div>
<div style="display:flex;gap:8px;margin-top:10px"><input id="rzab" placeholder="Neuer Schritt, z. B. Abfüllen" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="rzAblAdd">Hinzufügen</button></div>
${NS.S.rzAbl?`<button class="lnk" style="margin-top:8px" data-click="S_rzAbl_save">Auf Standard zurücksetzen</button>`:''}<div style="height:14px"></div>`)}
function rzAblOrder(ids){const a=NS.rzAbl().slice();NS.S.rzAbl=ids.map(n=>a[+n]);NS.save()}
function rzModTog(k,on){const a=new Set(NS.S.rzModOff||[]);if(on)a.delete(k);else a.add(k);NS.S.rzModOff=[...a];NS.save()}
function rzAblAdd(){const v=NS.val('rzab').trim();if(!v)return;const a=NS.rzAbl().slice();a.push(v);NS.S.rzAbl=a;NS.save();sheetRzSet()}
function rzAblDel(n){const a=NS.rzAbl().slice();a.splice(n,1);NS.S.rzAbl=a.length?a:null;NS.save();sheetRzSet()}
function rzStepSet(v){NS.S.rezStep=v;NS.save();sheetRzSet()}

/* ---------- Rezepte importieren: Text oder Bild (Notizen) ---------- */
const RZI_U='kg|g|gr|mg|ml|l|%|prozent|tropfen|tr\\.?|el|tl|msp\\.?|prise|stk\\.?|stück';
NS.RZI_U=RZI_U;
const rzNum='\\d+(?:[.,]\\d+)?';
NS.rzNum=rzNum;
const rziA=new RegExp('^(?:[-•*·–]\\s*)?('+rzNum+')\\s*('+RZI_U+')\\s*(?:von\\s+|[:\\-–]\\s*)?(.+?)\\s*$','i');
NS.rziA=rziA;
const rziB=new RegExp('^(?:[-•*·–]\\s*)?([^\\d].*?)[\\s.:–\\-]*\\s('+rzNum+')\\s*('+RZI_U+')\\s*$','i');
NS.rziB=rziB;
const rziPhaseTyp=t=>{t=NS.FOLD(t);if(/wasser|aqua|hydro/.test(t))return 'A';if(/oel|fett|lipid|butter|wachs|heiss|hei(ss|ß)/.test(t))return 'B';if(/kalt|abkuehl|wirkstoff|duft|konserv|waermeempfind/.test(t))return 'C';if(/\bph\b|ph-?einstell/.test(t))return 'D';return ''};
NS.rziPhaseTyp=rziPhaseTyp;
function rziAmount(n,u,name){u=u.toLowerCase().replace(/\.$/,'');let g=NS.num(n)||0,warn='',un='';
if(u==='kg')g*=1000;else if(u==='mg')g/=1000;else if(u==='g'||u==='gr'){}else if(u==='%'||u==='prozent'){warn='Prozentwert als Gramm übernommen'}else if(u==='ml'||u==='l'){if(u==='l')g*=1000;un='ml'}
else{warn='Menge in „'+n+' '+u+'“ bitte in Gramm eintragen';g=0}
return {g,warn,un}}
function rziMatch(n){const f=NS.FOLD(n);if(!f)return {k:'t'};const own=NS.S.items.find(x=>NS.FOLD(x.name)===f)||NS.S.items.find(x=>{const o=NS.FOLD(x.name);return o.length>=4&&(o.startsWith(f+' ')||f.startsWith(o+' '))});if(own)return {k:'i',i:own};
const c=NS.CAT.find(c=>NS.FOLD(c.n)===f)||NS.CAT.find(c=>NS.FOLD(c.n).startsWith(f+' '));if(c)return {k:'c',c};return {k:'t'}}
function rzParse_L1(raw){const lines=String(raw||'').replace(/\r/g,'').split('\n').map(l=>l.replace(/[\u00a0\t]+/g,' ').trim()).filter(Boolean);
const d={name:'',zweck:'',ph:'',ergibt:'',zeit:'',grad:'',phasen:[],mod:[]};const warn=[];let cur=null,mode='z',ing=0;
const newPh=(typ,name)=>{cur={id:NS.uid(),typ,name:name||(typ?'Phase '+typ+' · '+NS.RZPH[typ]:'Zutaten'),z:[]};d.phasen.push(cur);return cur};
const addZ=(name,g,warnTxt,un)=>{if(!cur)newPh('','Zutaten');const m=rziMatch(name);const z={id:NS.uid(),item:m.k==='i'?m.i.id:'',cid:m.k==='i'?(m.i.cid||''):m.k==='c'?m.c.id:'',name:m.k==='i'?m.i.name:m.k==='c'?m.c.n:name,g};
if(un==='ml'){const dn=m.k==='i'&&m.i.dens>0?m.i.dens:(/^(wasser|aqua|dest|h2o|h₂o)/i.test(name)?1:0);if(dn>0)z.g=Math.round(g*dn*1000)/1000;else warn.push(name+': ml ohne Dichte als Gramm übernommen')}
if(warnTxt)warn.push(name+': '+warnTxt);cur.z.push(z);ing++};
for(let line of lines){let m;
if(/^(summe|gesamt|gesamtmenge|total|insgesamt)\b/i.test(line))continue;
if(/^(zutaten|inhaltsstoffe|zutatenliste)\s*:?$/i.test(line)){mode='z';continue}
if(/^(zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf|so geht['’]?s)\s*:?$/i.test(line)){mode='s';continue}
if(m=line.match(/^(?:rezept|name|titel)\s*:\s*(.+)$/i)){d.name=m[1].trim();continue}
if((m=line.match(/^(?:ergibt|menge|ausbeute)\s*:\s*(.+)$/i))&&!/^\d/.test(line)){d.ergibt=m[1].trim();continue}
if(m=line.match(/^(?:dauer|zeit|zeitaufwand)\s*:\s*(.+)$/i)){d.zeit=m[1].trim();continue}
if(m=line.match(/^(?:ziel-?)?ph(?:-wert)?\s*:\s*(.+)$/i)){d.ph=m[1].trim();continue}
if(m=line.match(/^(?:einsatz(?:zweck)?|zweck|verwendung)\s*:\s*(.+)$/i)){d.zweck=m[1].trim();continue}
if(m=line.match(/^haltbarkeit\s*:\s*(.+)$/i)){d.mod.push({id:NS.uid(),t:'halt',titel:'Haltbarkeit',text:m[1].trim()});continue}
if(m=line.match(/^(achtung|tipp|hinweis|sicherheit|wichtig)\s*:\s*(.+)$/i)){const k=m[1].toLowerCase();d.mod.push({id:NS.uid(),t:'hinweis',titel:k==='tipp'?'Tipp':k==='sicherheit'?'Sicherheit':'Achtung',text:m[2].trim()});continue}
if(m=line.match(/^abf(?:ü|ue)llung\s*:\s*(.+)$/i)){d.mod.push({id:NS.uid(),t:'abfuell',titel:'Abfüllung',text:m[1].trim()});continue}
/* Zutat? */
const bare=line.replace(/^\d+\s*[.)]\s+/,'');let a=line.match(rziA)||bare.match(rziA),b=null;if(!a)b=line.match(rziB)||bare.match(rziB);
if(a&&mode==='z'){const r=rziAmount(a[1],a[2],a[3]);addZ(a[3].replace(/[.,;:]+$/,''),r.g,r.warn,r.un);continue}
if(b&&mode==='z'){const r=rziAmount(b[2],b[3],b[1]);addZ(b[1].replace(/[.,;:\-–]+$/,'').trim(),r.g,r.warn,r.un);continue}
/* Phase? */
if(m=line.match(/^phase\s*([a-d1-4])\b\s*[:.\-–·)]*\s*(.*)$/i)){const t=/[a-d]/i.test(m[1])?m[1].toUpperCase():'ABCD'[+m[1]-1];newPh(t,m[2]?'Phase '+t+' · '+m[2].replace(/:$/,'').trim():'');mode='z';continue}
if(m=line.match(/^([a-d])\s*[:.)]\s*(.{0,40})$/i)){const t=m[1].toUpperCase();newPh(t,m[2]?'Phase '+t+' · '+m[2].replace(/:$/,'').trim():'');mode='z';continue}
if(m=line.match(/^(wasser|öl|oel|fett|heiß|heiss|kalt|wirkstoff|abkühl|duft|konservier)[\wäöüß\- \/]{0,24}?(phase)\s*:?\s*$/i)){const t=rziPhaseTyp(line);newPh(t,line.replace(/:$/,''));mode='z';continue}
if(/^[^\d]{2,40}:$/.test(line)&&mode==='z'&&!/^(rezept|name|titel)/i.test(line)){const nm=line.slice(0,-1).trim();newPh(rziPhaseTyp(nm),nm);continue}
/* Schritt */
const sm=line.match(/^(?:schritt\s*)?\d+\s*[.)\-:]\s+(.+)$/i);
if(sm||mode==='s'||(ing>0&&line.length>25)){d.mod.push({id:NS.uid(),t:'schritt',titel:'',text:(sm?sm[1]:line.replace(/^[-•*·–]\s*/,'')).trim()});continue}
if(!d.name&&!ing&&!cur){d.name=line.replace(/^#+\s*/,'');continue}
d.mod.push({id:NS.uid(),t:'notiz',titel:'',text:line})}
d.phasen=d.phasen.filter(p=>p.z.length);
return {d,warn,ing}}
function rzParse(){return NS.rzParse_L3.apply(this,arguments)}

/* Vorverarbeitung: Fließtext in Zeilen zerlegen (Trenner |, Phasen mitten im Satz, Zutaten per Komma, Schritte als Sätze) */
function rzPre(raw){let t=String(raw||'').replace(/\r/g,'').replace(/^Zutaten gesamt[^\n]*\n(?:[^\n]+\n)*\n?/im,'').replace(/^Phasen[ \t]*\n/im,'').replace(/[ \t]+/g,' ').replace(/\s*[|¦]\s*/g,'\n');
const AMT=/\d[\d.,]*\s*(?:g|kg|mg|ml|l|%)(?![a-zäöü])/i;
t=t.replace(/(phase\s*[a-d1-4]\s*:)([^\n]*?)(?=phase\s*[a-d1-4]\s*:|\n|$)/gi,(m,h,r)=>AMT.test(r)?'\n'+h+'\n'+r.trim()+'\n':'\n'+h+r+'\n');
const HD=/^(zutaten|inhaltsstoffe|zutatenliste|zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf)\s*:\s*(.+)$/i;
let mode='z';const out=[];
const qs=x=>!AMT.test(x.replace(/\d+\s*%/g,''))&&/\b(nach bedarf|nach wunsch|q\.?\s?s\.?|tropfenweise)\b/i.test(x)&&x.length<70?'0 g '+x:x;
const splitC=l=>{const parts=[];let dp=0,cur='';for(let i=0;i<l.length;i++){const ch=l[i];if(ch==='(')dp++;if(ch===')')dp=Math.max(0,dp-1);if((ch===','||ch===';')&&!dp&&!(ch===','&&/\d$/.test(cur)&&/\d/.test(l[i+1]||''))){parts.push(cur);cur=''}else cur+=ch}parts.push(cur);return parts};
for(let l of t.split('\n')){l=l.trim();if(!l)continue;let m;
if(m=l.match(/^rezeptur\s*:\s*(.+)$/i)||l.match(/^rezept\s*:\s*(.+)$/i)){let n=m[1].trim();const q=n.match(/^(.*?)\s*\((\d[\d.,]*\s*(?:g|kg|ml))\)\s*$/i);if(q){n=q[1].trim();out.push('Rezept: '+n);out.push('Ergibt: '+q[2]);}else out.push('Rezept: '+n);continue}
if(m=l.match(HD)){out.push(m[1]+':');l=m[2].trim();mode=/^zut|^inh/i.test(m[1])?'z':'s'}
else if(/^(zubereitung|anleitung|herstellung|vorgehen|vorgehensweise|arbeitsschritte|ablauf|so geht['’]?s)\s*:?$/i.test(l)){mode='s';out.push(l);continue}
else if(/^(zutaten|inhaltsstoffe|zutatenliste)\s*:?$/i.test(l)){mode='z';out.push(l);continue}
if(mode==='s'&&l.length>40){l.split(/(?<!\b\d\.)(?<=[.!?])\s+(?=[A-ZÄÖÜ0-9])/).forEach(x=>{if(x.trim())out.push(x.trim())});continue}
if(mode==='z'&&(l.match(new RegExp(AMT.source,'gi'))||[]).length>=2&&!/^(achtung|tipp|hinweis|haltbarkeit)/i.test(l)){splitC(l).forEach(x=>{x=x.trim().replace(/[.]+$/,'');if(x)out.push(qs(x))});continue}
if(mode==='z'&&qs(l)!==l){out.push(qs(l.replace(/[.]+$/,'')));continue}
out.push(mode==='z'?l.replace(/(\d)\.$/,'$1'):l)}
return out.join('\n')}
function rzParse_L2(raw){const r=rzParse_L1(rzPre(raw));r.d.phasen.forEach(p=>p.z.forEach(z=>{if(!z.g){r.warn.push(z.name+': keine feste Menge, bitte ergänzen')}}));return r}
NS.RZIM=null;
function sheetRzImport_L1(txt){const hasOcr=!!window.OCRCB;
NS.openSheet(`<h2>Rezept importieren</h2><div class="s" style="margin-bottom:6px">Hol ein Rezept aus deinen Notizen. Du siehst vorher eine Vorschau und kannst alles im Editor noch ändern. Es wird nichts gespeichert, bevor du es selbst speicherst.</div>
<div class="two" style="margin:8px 0"><button class="btn sec" data-click="rzOcr_cam">Kamera</button><button class="btn sec" data-click="rzOcr_gal">Galerie / Screenshots (bis 5)</button></div>
<label class="fld" style="margin-top:4px"><span>Oder Text einfügen</span><textarea id="rzit" style="min-height:170px" placeholder="Name des Rezepts&#10;Phase A: Wasserphase&#10;80 g Wasser&#10;Phase B: Ölphase&#10;Sheabutter 20 g&#10;1. Alles erwärmen …">${NS.esc(txt||'')}</textarea></label><div class="s" id="er" style="color:var(--err);margin-top:4px"></div>
<div class="cap" style="margin:12px 0 2px">So liest die App deine Notizen</div>
<div style="font-size:.88rem;line-height:1.5">Phasen: „Phase A“, „Wasserphase“, „Ölphase“ oder eine Zeile mit Doppelpunkt am Ende<br>Zutaten: „30 g Sheabutter“ oder „Sheabutter 30 g“ (g, kg, ml, %)<br>Schritte: nummerierte Zeilen oder alles nach „Zubereitung“<br>Hinweise: Zeilen mit „Achtung:“, „Tipp:“, „Haltbarkeit:“<br>Zutaten werden mit deinem Lager und dem Katalog abgeglichen.</div>
<div class="btns"><button class="btn" data-click="rzImportRun">Text auswerten</button><button class="btn sec" data-click="__rzif_click">Rezeptdatei (.json) öffnen</button></div>
<input type="file" id="rzif" accept=".json,application/json" style="display:none" data-change="rzImportFile">`)}
function sheetRzImport(){return NS.sheetRzImport_L5.apply(this,arguments)}
function rzOcr(m){NS.OCRCB=t=>{sheetRzImport(t);if(!t.trim()){const e=document.getElementById('er');if(e)e.textContent='Im Bild wurde kein Text erkannt. Versuche ein schärferes Bild oder einen Screenshot.'}else NS.toast('Text aus Bild gelesen. Bitte prüfen, dann auswerten.')};NS.ocrPick(m)}
function sheetProduct_L3(){NS.OCRCB=null;return NS.sheetProduct_L2.apply(this,arguments)}
function rzImportRun(){const t=NS.val('rzit');if(!t.trim()){NS.$('#er').textContent='Bitte zuerst Text einfügen oder ein Foto lesen lassen.';return}
const r=rzParse(t);if(!r.ing){NS.$('#er').textContent='Es wurden keine Zutaten mit Mengen erkannt. Eine Zutat pro Zeile, zum Beispiel „30 g Sheabutter“.';return}NS.RZIM=r;rzImportPrev(t)}
function rzImportPrev_L1(txt){const {d,warn}=NS.RZIM;const nz=d.phasen.reduce((a,p)=>a+p.z.length,0);const ns=d.mod.filter(m=>m.t==='schritt').length;
const tag=z=>z.item?'<span class="s"> · im Lager</span>':z.cid?'<span class="s"> · aus Katalog</span>':'<span class="s"> · freier Text</span>';
NS.openSheet(`<h2>Das habe ich erkannt</h2><div class="rz-t nm" style="font-size:1.2rem">${NS.esc(d.name||'(ohne Namen)')}</div><div class="s" style="margin-bottom:8px">${d.phasen.length} Phase${d.phasen.length===1?'':'n'} · ${nz} Zutat${nz===1?'':'en'} · ${ns} Schritt${ns===1?'':'e'}</div>
<div style="max-height:46vh;overflow:auto">${d.phasen.map(p=>`<div class="cap nm" style="margin:10px 0 2px;text-transform:none;letter-spacing:0;font-size:.9rem">${NS.esc(p.name)}</div>${p.z.map(z=>`<div class="rz-dl"><span class="nm">${NS.esc(z.name)}${tag(z)}</span><span>${z.g>0?NS.rzG(z.g)+' g':'<span class="amb">Menge fehlt</span>'}</span></div>`).join('')}`).join('')}</div>
${warn.length?`<div class="hint" style="margin-top:10px">Bitte prüfen: ${NS.esc(warn.slice(0,6).join('; '))}${warn.length>6?' …':''}</div>`:''}
<div class="btns"><button class="btn" data-click="rzImportOpen">Im Editor öffnen</button><button class="btn sec" data-click="sheetRzImport" data-click-a0="${JSON.stringify(txt||'').replace(/</g,'\\u003c').replace(/"/g,'&quot;')}">Zurück zum Text</button></div>`)}
function rzImportPrev(){return NS.rzImportPrev_L3.apply(this,arguments)}
function rzImportOpen_L1(){if(!NS.RZIM)return;const d=NS.RZIM.d;NS.RZIM=null;NS.RE={id:null,base:0,d:NS.rzPoolFix(d),dirty:true,photo:''};NS.closeSheet();if(NS.R.name==='reze')NS.R={name:'reze',id:null};else{NS.stack.push(NS.R);NS.R={name:'reze',id:null}}NS.draw();NS.toast('Rezept übernommen. Prüfe die Angaben und speichere es.')}
function rzImportOpen(){return NS.rzImportOpen_L5.apply(this,arguments)}
function rzImportFile(inp){const f=inp.files&&inp.files[0];if(!f)return;f.text().then(t=>{inp.value='';let j;try{j=JSON.parse(t)}catch(e){j=null}
if(!j||!(j.rez||j.items)){NS.$('#er').textContent='Diese Datei kann ich nicht lesen. Erwartet wird eine INCIheinz-Rezeptdatei (.json).';return}
if(!j.rez){NS.$('#er').textContent='Das ist eine Sicherung der ganzen App. Lade sie unter Mehr › Sicherung der ganzen App.';return}
NS.rzAll();NS.rzChgAll();let nr=0,nc=0;j.rez.forEach(r=>{if(!NS.S.rez.find(x=>x.id===r.id)){NS.S.rez.push(r);nr++}});(j.chg||[]).forEach(c=>{if(!NS.S.chg.find(x=>x.id===c.id)){NS.S.chg.push(c);nc++}});
if(!nr&&!nc){NS.$('#er').textContent='Alle Rezepte aus der Datei sind schon vorhanden.';return}NS.save();NS.closeSheet();NS.tab('rez');NS.toast(nr+' Rezept'+(nr===1?'':'e')+(nc?' und '+nc+' Charge'+(nc===1?'':'n'):'')+' übernommen')})}

/* ---------- Rezepte exportieren: Publikationen mit Auswahl, Format und Vorauswahl ---------- */
const RZPUB={
card:{ic:'tag',t:'Rezeptkarte',s:'Ein Rezept pro Seite, zum Drucken oder als PDF speichern',need:'Zutaten, Eckdaten, Ablauf und Hinweise, Foto',fm:[['pdf','PDF / Drucken','zum Ansehen, Drucken oder Senden']],opts:[['foto','Foto'],['eck','Eckdaten'],['ablauf','Ablauf und Hinweise'],['inci','INCI-Entwurf'],['sh','Hinweise zu Rohstoffen']]},
book:{ic:'book',t:'Rezeptbuch',s:'Mehrere Rezepte in einem Dokument, mit Titelseite und Inhaltsverzeichnis',need:'Zutaten, Eckdaten, Ablauf und Hinweise, Foto',fm:[['pdf','PDF / Drucken','zum Ansehen, Drucken oder Senden']],opts:[['foto','Foto'],['eck','Eckdaten'],['ablauf','Ablauf und Hinweise'],['inci','INCI-Entwurf'],['sh','Hinweise zu Rohstoffen']]},
chg:{ic:'list',t:'Chargenprotokoll',s:'Tabelle deiner Chargen mit Soll- und Ist-Mengen',need:'Chargen aus der Werkbank, Bewertung und Notizen',fm:[['xlsx','Excel (.xlsx)','öffnet sich überall korrekt'],['csv','CSV (.csv)','UTF-8 mit Semikolon, für Tabellen-Programme'],['pdf','PDF','zum Ansehen, Drucken oder Senden'],['txt','Text','kopieren oder teilen']],opts:[]},
txt:{ic:'export',t:'Rezepte als Text',s:'Gut lesbar, zum Kopieren oder Ablegen. Die App kann ihn über Import wieder einlesen',need:'Zutaten, Phasen, Ablauf und Hinweise, Eckdaten',fm:[['view','Anzeigen und kopieren','zum Einfügen in Messenger oder Notizen'],['file','Datei (.txt)','speichern oder teilen']],opts:[]},
json:{ic:'shield',t:'Rezeptdaten (.json)',s:'Ausgewählte Rezepte mit allen Versionen als Datei, zum Übertragen auf ein anderes Gerät. Die Sicherung der ganzen App liegt unter Einstellungen',need:'alles, was du im Rezeptbuch gepflegt hast',fm:[],opts:[['chg','Chargen'],['foto','Fotos']]}};
NS.RZPUB=RZPUB;
NS.RZX=null,NS.RZMODE='pub';
const RZPUBM={pub:{chg:{t:'Chargenprotokoll',s:'Deine Chargen mit Soll- und Ist-Mengen als Dokument zum Drucken',fm:['pdf']}},data:{chg:{t:'Chargentabelle',s:'Tabelle deiner Chargen mit Soll- und Ist-Mengen, als Excel, CSV oder Text',fm:['xlsx','csv','txt']}}};
NS.RZPUBM=RZPUBM;
function rzpOf(k){const p=RZPUB[k];const o=(RZPUBM[NS.RZMODE]||{})[k];if(!o)return p;return Object.assign({},p,{t:o.t,s:o.s,fm:p.fm.filter(f=>o.fm.includes(f[0]))})}
function sheetRzExport_L1(){NS.openSheet(`<h2>Exportieren &amp; Publizieren</h2><div class="s" style="margin-bottom:6px">Aus deinen Rezepten entstehen hier Dokumente zum Drucken, Weitergeben und Sichern. Jede Publikation nutzt die Module, die du im Rezept gepflegt hast. Je mehr du pflegst, desto vollständiger wird sie.</div>`+Object.keys(RZPUB).map(k=>{const p=RZPUB[k];return NS.rowH([p.ic,p.t,p.s+'<br>Nutzt: '+p.need,["sheetRzPub",k]])}).join('')+`<div class="hint" style="margin:10px 0 0">Die Gestaltung der Dokumente folgt in einem späteren Schritt. Eine Sicherung der ganzen App findest du unter Mehr › Sicherung der ganzen App.</div>`)}
function sheetRzExport(){return sheetRzExport_L2.apply(this,arguments)}
function rzPubDefaultIds(kind){const all=NS.rzAll();let l=all.filter(r=>!r.demo);if(!l.length)l=all.slice();if(kind==='chg')l=l.filter(r=>NS.rzChgAll().some(c=>c.rez===r.id));return new Set(l.map(r=>r.id))}
function sheetRzPub_L1(kind,keep){const p=rzpOf(kind);if(!NS.rzAll().length){NS.sheetMsg('Noch keine Rezepte','Lege zuerst ein Rezept an, dann kannst du es hier exportieren.');return}
if(!keep||!NS.RZX||NS.RZX.kind!==kind){const o={};p.opts.forEach(x=>o[x[0]]=1);NS.RZX={kind,ids:rzPubDefaultIds(kind),fmt:p.fm.length?p.fm[0][0]:'',o}}
const L=NS.rzAll().slice().sort((a,b)=>NS.FOLD(NS.rzCurV(a).d.name)<NS.FOLD(NS.rzCurV(b).d.name)?-1:1);
NS.openSheet(`<h2>${p.t}</h2><div class="s">${p.s}.</div><div class="cap" style="margin:12px 0 2px">Dafür nutzt die App</div><div class="s">${p.need}.</div>
<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span class="cap" style="margin:0">Welche Rezepte?</span><span><button class="lnk" style="margin-right:14px" data-click="rzxAll">Alle</button><button class="lnk" data-click="rzxAll_2">Keine</button></span></div>
<div style="max-height:30vh;overflow:auto;margin-top:4px">${L.map(r=>{const v=NS.rzCurV(r);const nc=NS.rzChgAll().filter(c=>c.rez===r.id).length;return `<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0;align-items:flex-start"><input type="checkbox" data-id="${r.id}" ${NS.RZX.ids.has(r.id)?'checked':''} data-change="rzxTog_checked" data-change-a0="${r.id}"> <span><span class="nm">${NS.esc(v.d.name)}</span>${r.demo?' <span class="s">Testrezept</span>':''}<br><span class="s">${kind==='chg'?(nc?nc+(nc===1?' Charge':' Chargen'):'keine Charge'):'Version '+v.n+(r.photo?' · Foto':'')}</span></span></label>`}).join('')}</div>
<div id="rzxc" class="s" style="margin-top:8px"></div>
${p.fm.length>1?`<div class="cap" style="margin:14px 0 2px">Format</div>`+p.fm.map(f=>`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="radio" name="rzxf" value="${f[0]}" ${NS.RZX.fmt===f[0]?'checked':''} data-change="RZX_fmt_value"> <span>${f[1]}<br><span class="s">${f[2]}</span></span></label>`).join(''):''}
${p.opts.length?`<div class="cap" style="margin:14px 0 6px">Das soll enthalten sein</div><div class="tb" style="gap:8px;flex-wrap:wrap">${p.opts.map(x=>`<button type="button" class="pill ${NS.RZX.o[x[0]]?'on':''}" style="width:auto;height:auto" data-click="RZX_o_RZX" data-click-a0="${x[0]}" data-click-a1="${x[0]}">${x[1]}</button>`).join('')}</div>`:''}
<div class="btns"><button class="btn" data-click="rzPubGo">Erstellen</button><button class="btn sec" data-click="sheetBack">Zurück</button></div>`);rzxCnt()}
function sheetRzPub(){return NS.sheetRzPub_L2.apply(this,arguments)}
function rzxTog(id,on){if(on)NS.RZX.ids.add(id);else NS.RZX.ids.delete(id);rzxCnt()}
function rzxAll(on){NS.RZX.ids=on?new Set(NS.rzAll().map(r=>r.id)):new Set();sheetRzPub(NS.RZX.kind,true)}
function rzxCnt(){const e=document.getElementById('rzxc');if(!e)return;const ids=[...NS.RZX.ids].map(NS.rzGet).filter(Boolean);const n=ids.length;let t=n+(n===1?' Rezept gewählt':' Rezepte gewählt');
if(NS.RZX.kind==='chg')t+=' · '+NS.rzChgAll().filter(c=>NS.RZX.ids.has(c.rez)).length+' Chargen';else if(['card','book','txt'].includes(NS.RZX.kind)&&n){const f=ids.filter(r=>r.photo).length,a=ids.filter(r=>NS.rzCurV(r).d.mod.length).length;t+=` · Foto bei ${f}, Ablauf bei ${a}`}
e.textContent=t}
function rzTextOf_L1(id,vn){const r=NS.rzGet(id);const v=NS.rzVer(r,vn||NS.rzCurV(r).n);const d=v.d;const sum=NS.rzSum(d);const L=[d.name,'Version '+v.n+' · '+NS.dde(v.date.slice(0,10))];
if(d.zweck)L.push('Einsatzzweck: '+d.zweck);if(d.ph)L.push('Ziel-pH: '+d.ph);if(d.ergibt)L.push('Ergibt: '+d.ergibt);if(d.zeit)L.push('Zeitaufwand: '+NS.rzZeit(d.zeit));if(d.grad)L.push('Schwierigkeit: '+d.grad);
const hl=NS.rzHeadList(d);if(hl.multi){L.push('','Zutaten gesamt');hl.rows.forEach(x=>L.push(NS.rzIv(x.g)+' g '+x.n));L.push('Summe: '+NS.rzIv(sum)+' g','','Phasen')}else L.push('','Zutaten');d.phasen.forEach(p=>{if(!p.z.length)return;if(p.typ||d.phasen.length>1)L.push('',p.name+':');p.z.forEach(z=>L.push(NS.rzIv(z.g)+' g '+NS.rzName(z)))});if(!hl.multi)L.push('Summe: '+NS.rzIv(sum)+' g');
const st=d.mod.filter(m=>m.t==='schritt');if(st.length){L.push('','Zubereitung');let n=0;d.mod.forEach(m=>{if(m.t==='schritt'){n++;L.push(n+'. '+[m.titel,m.text].filter(Boolean).join(': '))}})}
d.mod.filter(m=>m.t!=='schritt').forEach(m=>{const k={hinweis:m.titel||'Hinweis',halt:'Haltbarkeit',abfuell:'Abfüllung',notiz:m.titel||'Notiz'}[m.t];L.push('',k+': '+(m.text||''))});
const inci=NS.rzInci(d).text;if(inci)L.push('','INCI (Entwurf): '+inci);return L.join('\n')}
function rzTextOf(){return NS.rzTextOf_L3.apply(this,arguments)}
function rzPubGo_L1(){const p=RZPUB[NS.RZX.kind];const ids=[...NS.RZX.ids].filter(NS.rzGet);if(!ids.length){NS.toast('Bitte mindestens ein Rezept wählen');return}
const L=ids.map(NS.rzGet).sort((a,b)=>NS.FOLD(NS.rzCurV(a).d.name)<NS.FOLD(NS.rzCurV(b).d.name)?-1:1);const o=NS.RZX.o;
if(NS.RZX.kind==='card'||NS.RZX.kind==='book'){if(NS.RZX.kind==='card'&&NS.RZX.fmt==='txt'){NS.sheetText(L.map(r=>rzTextOf(r.id)).join('\n\n----------\n\n'));return}
let css='';const pages=L.map((r,n)=>{const x=NS.rzCardHtml(r.id,NS.rzCurV(r).n,o);css=x.css;return '<div style="'+(n<L.length-1?'page-break-after:always':'')+'">'+x.body+'</div>'}).join('');
let front='';if(NS.RZX.kind==='book'){front=`<div style="page-break-after:always;text-align:center;padding-top:70mm"><h1 style="font-size:34px">Mein Rezeptbuch</h1><div class="s">${L.length} Rezept${L.length===1?'':'e'} · ${NS.dde(NS.today())}</div></div><div style="page-break-after:always"><h2>Inhalt</h2>${L.map(r=>`<div style="padding:4px 0;border-bottom:1px solid #ddd">${NS.esc(NS.rzCurV(r).d.name)}</div>`).join('')}</div>`}
NS.closeSheet();NS.rzPrintDoc(css,NS.RZX.kind==='book'?'INCIheinz Rezeptbuch':NS.rzCurV(L[0]).d.name,front+pages);return}
if(NS.RZX.kind==='chg'){const cs=NS.rzChgAll().filter(c=>NS.RZX.ids.has(c.rez)).sort((a,b)=>a.date<b.date?-1:1);if(!cs.length){NS.toast('Für diese Auswahl gibt es noch keine Charge');return}
const head=['Datum','Rezept','Version','Gesamtmenge (g)','Zutat','Soll (g)','Ist (g)','Bewertung','Notiz'];const rows=[];
cs.forEach(c=>{const r=NS.rzGet(c.rez);const nm=r?NS.rzVer(r,c.ver).d.name:'Gelöschtes Rezept';c.lines.forEach((l,n)=>rows.push([NS.dde(c.date.slice(0,10)),nm,'v'+c.ver,c.total,l.n,Math.round(l.soll*100)/100,Math.round(l.ist*100)/100,n===0&&c.stars?'★'.repeat(c.stars):'',n===0?c.note||'':'']))});
const txt=cs.map(c=>{const r=NS.rzGet(c.rez);return (r?NS.rzVer(r,c.ver).d.name:'Gelöschtes Rezept')+' · '+NS.dde(c.date.slice(0,10))+' · v'+c.ver+' · '+NS.nf(c.total)+' g'+(c.stars?' · '+'★'.repeat(c.stars):'')+'\n'+c.lines.map(l=>'  '+NS.rzG(l.ist)+' g '+l.n+(Math.abs(l.ist-l.soll)>0.001?' (Soll '+NS.rzG(l.soll)+' g)':'')).join('\n')+(c.note?'\n  Notiz: '+c.note:'')}).join('\n\n');
NS.outFile('INCIheinz-Chargen-'+NS.today(),head,rows,NS.RZX.fmt,txt,'Chargen');return}
if(NS.RZX.kind==='txt'){const txt=L.map(r=>rzTextOf(r.id)).join('\n\n----------\n\n');if(NS.RZX.fmt==='file'){NS.dl22('INCIheinz-Rezepte-'+NS.today()+'.txt',new Blob(['﻿'+txt],{type:'text/plain;charset=utf-8'}));NS.closeSheet();NS.toast('Textdatei gespeichert')}else NS.sheetText(txt);return}
if(NS.RZX.kind==='json'){const rez=L.map(r=>{const c=NS.rzClone(r);if(!o.foto)delete c.photo;return c});const d={app:'INCIheinz-Rezepte',v:2,date:new Date().toISOString(),rez,chg:o.chg?NS.rzChgAll().filter(c=>NS.RZX.ids.has(c.rez)):[]};
NS.dl22('INCIheinz-Rezepte-'+NS.today()+'.json',new Blob([JSON.stringify(d)],{type:'application/json'}));NS.closeSheet();NS.toast('Rezeptdaten gespeichert')}}
function rzPubGo(){return NS.rzPubGo_L2.apply(this,arguments)}
/* rzPrintBook: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */


/* ---------- Mehr-Menüs v2: gleiche Gliederung in beiden Bereichen ---------- */
const mAppBlock2=()=>mcap('Für die ganze App')+mrows([['gear','Einstellungen',"sheetAppSet",'Sprache, Sicherung, Rückgängig, Anleitung, Info, Expertenmodus']]);
NS.mAppBlock2=mAppBlock2;
function sheetMehr_L4(){const rz=document.getElementById('app')&&document.getElementById('app').classList.contains('rez');
if(rz)NS.openSheet(mrows([['stat','Statistik',"rzStatSheet",'Rezepte, Chargen, häufige Zutaten']])+mcap('Drucken &amp; Gestalten')+mrows([['book','Rezepte &amp; Chargen',"sheetRzExport_pub",'Rezepte wählen, Vorlage wählen, drucken']])+mcap('Daten')+mrows([['import','Import',"sheetRzImport_2",'Rezepte aus Text, Foto oder Datei'],['export','Export',"sheetRzExport_data",'Listen: Rezepte als Text, Chargentabelle'],['export','Rezept teilen',"sheetRzShare_2",'Ein fertiges Rezept als schönes PDF verschicken']])+mcap('Voreinstellungen Rezeptbuch')+mrows([['gear','Module &amp; Ablauf',"sheetRzSet",'Bausteine und Standard-Ablauf']])+mAppBlock2());
else NS.openSheet(mrows([['stat','Statistik',"closeSheet_go_stat"]])+mcap('Drucken &amp; Gestalten')+mrows([['tag','Etiketten',"sheetLabels",'Rohstoffe wählen, Vorlage wählen, drucken']])+mcap('Daten')+mrows([['import','Import',"sheetImport",'Artikel und Preise aus Listen'],['export','Export',"sheetExpOpen",'Listen: Einkaufsliste, Bestandstabelle']])+mcap('Voreinstellungen Lager')+mrows([['gear','Lagerorte &amp; Lieferanten',"sheetLagerSet",'Orte für Gefäße, Versandkosten je Lieferant']])+mAppBlock2())}
function sheetRzExport_L2(mode){const pub=mode==='pub';NS.RZMODE=pub?'pub':'data';const keys=Object.keys(RZPUB).filter(k=>pub?(k==='card'||k==='book'||k==='chg'):(k==='txt'||k==='chg'||k==='json'));
NS.openSheet(`<h2>${pub?'Rezepte &amp; Chargen drucken':'Rezepte exportieren'}</h2><div class="s" style="margin-bottom:6px">${pub?'Du wählst ein Dokument, dann die Rezepte, dann geht es zum Drucken. Jedes Dokument nutzt die Module, die du im Rezept gepflegt hast. Je mehr du pflegst, desto vollständiger wird es.':'Listen und Dateien zum Auswerten oder Übertragen. Ein fertiges Rezept zum Zeigen oder Verschicken findest du unter „Rezept teilen“.'}</div>`+keys.map(k=>{const p=rzpOf(k);return NS.rowH([p.ic,p.t,p.s+'<br>Nutzt: '+p.need,["sheetRzPub",k]])}).join('')+(pub?`<div class="hint" style="margin:10px 0 0">Die Gestaltung der Dokumente folgt in einem späteren Schritt.</div>`:''))}
function rzStatData(){const all=NS.rzAll(),chg=NS.rzChgAll();const cnt={},zw={};let nv=0,mix=0;
all.forEach(r=>{nv+=r.vers.length;const v=NS.rzCurV(r);const sn=new Set();(v.d.phasen||[]).forEach(p=>p.z.forEach(z=>{const nm=(NS.S.items.find(i=>i.id===z.item)||{}).name||z.name;if(!nm||sn.has(nm))return;sn.add(nm);cnt[nm]=(cnt[nm]||0)+1}));const k=(v.d.zweck||'').trim()||'ohne Angabe';zw[k]=(zw[k]||0)+1;try{if(NS.rzStat(r).cls==='ok')mix++}catch(e){}});
const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]);const zwl=Object.entries(zw).sort((a,b)=>b[1]-a[1]);
const st=chg.filter(c=>c.stars>0);return {n:all.length,nv,mix,top,zw:zwl,nc:chg.length,avg:st.length?st.reduce((a,c)=>a+c.stars,0)/st.length:0,last:chg.slice().sort((a,b)=>a.date<b.date?1:-1)[0]}}
function rzStatSheet(){NS.closeSheet();NS.stack.push(NS.R);NS.R={name:'rzstat'};NS.draw()}
function rzStatPage(){const D=rzStatData();window.RSD=D;const W=(k,t,body,w2)=>`<div class="card wg${w2?' w2':''}" ${k?`data-click="rzStatDet" data-click-a0="${k}"`:''}><h3>${t}</h3>${body}</div>`;const none=t=>`<div class="s">${t}</div>`;
NS.$('#main').innerHTML=`<div style="font-size:1.2rem;font-weight:600;letter-spacing:-.02em">Statistik Rezeptbuch</div><div class="s" style="margin:6px 0 14px">Alles wird auf diesem Gerät berechnet. Tippe eine Kachel für Details.</div><div class="wgs">
${W('rez','Rezepte',D.n?`<div class="big">${D.n}</div><div class="s" style="margin-top:6px">${D.nv} Versionen insgesamt</div>`:none('Noch keine Rezepte'))}
${W('mix','Mischbar',D.n?`<div style="display:flex;align-items:center;gap:10px">${NS.ring(Math.round(D.mix/D.n*100),76)}<div class="s" style="font-size:.8rem">${D.mix} von ${D.n} mit deinem Lager</div></div>`:none('Noch keine Rezepte'))}
${W('chg','Chargen',D.nc?`<div class="big">${D.nc}</div><div class="s" style="margin-top:6px">${D.avg?'Ø '+D.avg.toFixed(1).replace('.',',')+' Sterne':'noch ohne Bewertung'}</div>`:none('Noch keine Charge gemischt'))}
${W('zw','Nach Einsatzzweck',D.zw.length?`<div style="display:flex;align-items:center;gap:10px">${NS.donut(D.zw.slice(0,7).map((k,n)=>({v:k[1],c:NS.PAL[n]})),76)}<div class="s" style="font-size:.8rem">${D.zw.length} Einsatzzwecke</div></div>`:none('Noch keine Rezepte'),0)}
${W('top','Häufigste Zutaten',D.top.length?NS.hbars(D.top.slice(0,4).map(x=>({l:x[0],v:x[1],t:x[1]+'×'}))):none('Noch keine Rezepte'),1)}
</div><div class="hint" style="margin-top:12px">Rezeptkategorien wie Shampoo, Creme oder Serum folgen. Bis dahin zählt der Einsatzzweck.</div>`}
function rzStatDet(k){const D=window.RSD||rzStatData();let h='';
if(k==='rez'||k==='mix'){h=`<h2>${k==='rez'?'Rezepte':'Mischbar'}</h2><div class="s">${k==='rez'?'Alle Rezepte im aktuellen Stand.':'Rezepte, für die dein Lager aktuell alles hat.'}</div>`+NS.rzAll().filter(r=>k==='rez'||(()=>{try{return NS.rzStat(r).cls==='ok'}catch(e){return false}})()).map(r=>`<div class="kv" style="cursor:pointer" data-click="closeSheet_rzOpen" data-click-a0="${r.id}"><span class="nm">${NS.esc(NS.rzCurV(r).d.name)}</span><span>v${NS.rzCurV(r).n}</span></div>`).join('')}
else if(k==='chg'){h=`<h2>Chargen</h2>`+(NS.rzChgAll().slice().sort((a,b)=>a.date<b.date?1:-1).slice(0,12).map(c=>{const r=NS.rzGet(c.rez);return `<div class="kv"><span class="nm">${NS.esc(r?NS.rzCurV(r).d.name:'?')}</span><span>${String(c.date).slice(0,10)}</span></div>`}).join('')||'<div class="s">Noch keine Charge.</div>')}
else if(k==='zw'){h=`<h2>Nach Einsatzzweck</h2><div class="s">Aus dem Feld „Einsatzzweck“ der Rezepte. Echte Kategorien folgen.</div>`+D.zw.map(x=>`<div class="kv"><span class="nm">${NS.esc(x[0])}</span><span>${x[1]}</span></div>`).join('')}
else{h=`<h2>Häufigste Zutaten</h2><div class="s">In wie vielen Rezepten ein Rohstoff vorkommt.</div>`+D.top.slice(0,20).map(x=>`<div class="kv"><span class="nm">${NS.esc(x[0])}</span><span>${x[1]}×</span></div>`).join('')}
NS.openSheet(h)}
function sheetAppSet_L2(){NS.SETCTX='app';NS.openSheet(`<h2>Einstellungen</h2><div class="s" style="margin-bottom:12px">Diese Einstellungen gelten für die ganze App, im Lager und im Rezeptbuch.</div>
${scap('Sprache')}<button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[NS.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button>
<div style="height:26px"></div>${scap('Sichern und zurücknehmen')}${NS.rowH(['shield','Sicherung der ganzen App','Backup speichern und laden',"sheetBackup"])}${NS.UNDO?NS.rowH(['refresh','Letzte Änderung rückgängig',NS.esc(NS.UNDO.label),"closeSheet_doUndo_2"]):NS.rowH(['refresh','Letzte Änderung rückgängig','Noch nichts zum Zurücknehmen','','var(--sub)'])}
<div style="height:26px"></div>${scap('Katalog')}${NS.rowH(['refresh','Katalog aktualisieren',(NS.S.catmeta&&NS.S.catmeta.version?'Katalog '+NS.esc(NS.S.catmeta.version):'Grundkatalog der App')+' · '+NS.CAT.length+' Einträge',"sheetCatUpd"])}<div style="height:26px"></div>${scap('Genauigkeit der Mengen')}${accHtml()}<div style="height:26px"></div>${scap('Hilfe')}${NS.rowH(['book','Anleitung','',"sheetHilfe"])}${NS.rowH(['info','Info','',"sheetInfo"])}
<div style="height:26px"></div>${scap('Expertenmodus')}<label class="chk" style="margin:0 0 4px"><input type="checkbox" ${NS.S.expert?'checked':''} data-change="S_expert_checked"> Expertenmodus (Entwickleroptionen)</label>${NS.S.expert?NS.expertCard()+scap('Testbetrieb')+NS.demoBlockHtml():'<div style="height:14px"></div>'}`)}
function sheetSettings_L5(){return NS.SETCTX==='lager'?sheetLagerSet():NS.SETCTX==='rez'?sheetRzSet():sheetAppSet()}

function sheetExport_L3(){NS.sheetExport_L2();const s=NS.shEl();if(s)s.innerHTML=s.innerHTML.replace('unter Mehr › Sicherung.','unter Mehr › Einstellungen › Sicherung der ganzen App.')}

/* ---------- Genauigkeit der Mengen (global, getrennt für Lager und Rezeptbuch) ---------- */
function lagerDec(){return NS.S.lagerDec==null?2:NS.S.lagerDec}
function fmt_L2(b,k){const d=lagerDec();if(d<2&&(+b||0)>=1){const m=Math.pow(10,d);b=Math.round(b*m)/m}return NS.fmt_L1(b,k)}
function accSet_L1(w,v){if(w==='l')NS.S.lagerDec=v;else NS.S.rezStep=v;NS.save();try{NS.draw()}catch(e){}sheetAppSet()}
function accSet(){return NS.accSet_L2.apply(this,arguments)}
function setLang_L2(l){NS.setLang_L1(l);sheetAppSet();try{NS.trWalk(NS.$("#app"))}catch(e){}}
function accHtml(){const st=NS.rzStep(),ld=lagerDec();
const pills=(arr,on,fn)=>`<div class="tb" style="gap:8px;flex-wrap:wrap">${arr.map(o=>`<button type="button" class="pill ${on(o[0])?'on':''}" style="width:auto;height:auto" ${NS.CA(fn(o[0]))}>${o[1]}</button>`).join('')}</div>`;
return `<div class="s" style="margin-bottom:6px">Getrennt einstellbar: im Lager reichen meist ganze Gramm oder Milliliter, im Rezeptbuch wiegst du genauer.</div>
<div class="cap" style="margin:8px 0 6px">Lager (Mengen anzeigen)</div>${pills([[0,'ganze g / ml'],[1,'0,1'],[2,'0,01']],v=>ld===v,v=>["accSet_l",v])}
<div class="cap" style="margin:14px 0 6px">Rezeptbuch (Rechner und Werkbank)</div>${pills([[0.01,'0,01 g'],[0.1,'0,1 g'],[0.5,'0,5 g'],[1,'1 g']],v=>Math.abs(st-v)<1e-9,v=>["accSet_r",v])}
<div class="s" style="margin-top:6px">Mit einer Küchenwaage wählst du 1 g oder 0,5 g, mit einer Feinwaage 0,01 g.</div>`}

/* ---------- Etiketten: mehrere Größen in einem Druck ---------- */
NS.LB.sizes={M:1};NS.LB.cnt={S:1,M:1,L:1};NS.LB.mix=true;
const LBSZ={S:'Klein 38×21',M:'Mittel 48×25',L:'Groß 63×38'};
NS.LBSZ=LBSZ;
const lbSel=()=>Object.keys(LBSZ).filter(k=>NS.LB.sizes[k]);
NS.lbSel=lbSel;
function lbSizeTog(k){if(NS.LB.sizes[k]){if(lbSel().length>1)delete NS.LB.sizes[k]}else NS.LB.sizes[k]=1;NS.lbRender()}
function lbCnt(k,d){NS.LB.cnt[k]=Math.max(1,Math.min(20,(NS.LB.cnt[k]||1)+d));NS.lbRender2();lbCntShow()}
function lbCntShow(){lbSel().forEach(k=>{const e=document.getElementById('lbc_'+k);if(e)e.textContent=NS.LB.cnt[k]})}
function sheetLabels_L2(){if(!NS.S.items.length){NS.sheetMsg('Keine Rohstoffe','Lege zuerst Rohstoffe an, dann kannst du Etiketten drucken.');return}
NS.openSheet(`<h2>Etiketten</h2><div class="cap" style="margin:6px 0">Größen</div><div class="s" style="margin-bottom:6px">Du kannst mehrere wählen, zum Beispiel klein für die Flasche und groß für den Karton.</div><div id="lbs"></div>
<div id="lbp" style="margin:12px 0 4px;overflow:hidden"></div>
<div class="cap" style="margin:12px 0 4px">Rohstoffe wählen</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px"><button class="pill" data-click="lbAll">Alle</button><button class="pill" data-click="lbAll_2">Keine</button><button class="pill" data-click="lbNew">Noch nicht gedruckt</button></div>
<div id="lbl" style="max-height:34vh;overflow-y:auto;border:1px solid var(--line);border-radius:12px;padding:4px 12px"></div>
<label class="chk"><input type="checkbox" ${NS.LB.mark?'checked':''} data-change="LB_mark_checked"> Danach als gedruckt markieren</label>
<label class="chk"><input type="checkbox" ${NS.LB.mix?'checked':''} data-change="LB_mix_checked"> Alle Größen platzsparend auf einem Bogen (zum Ausschneiden)</label>
<div class="btns"><button class="btn" id="lbgo" data-click="lbPrint">Drucken</button></div>
<div class="hint">Der Druckdialog deines Geräts öffnet sich. Wähle dort „Tatsächliche Größe“ bzw. 100 %, damit die Etiketten maßgetreu bleiben. Ohne Haken beginnt jede Größe auf einem neuen Bogen, damit du das passende Etikettenpapier einlegen kannst.</div>`);NS.lbRender()}
function lbRender_L2(){
NS.$('#lbs').innerHTML=`<div style="display:flex;gap:8px;flex-wrap:wrap">${Object.keys(LBSZ).map(k=>`<button class="pill" style="${NS.LB.sizes[k]?'background:var(--pri);color:#fff;border-color:var(--pri)':''}" aria-pressed="${!!NS.LB.sizes[k]}" data-click="lbSizeTog" data-click-a0="${k}">${NS.LB.sizes[k]?'✓ ':''}${LBSZ[k]} mm</button>`).join('')}</div>
${lbSel().length>1||NS.LB.cnt[lbSel()[0]]>1||1?lbSel().map(k=>`<div style="display:flex;align-items:center;gap:10px;margin-top:8px"><span style="flex:1;font-size:.9rem">${LBSZ[k]} mm · Stück je Rohstoff</span><button class="pill" style="width:40px;height:40px" data-click="lbCnt" data-click-a0="${k}" aria-label="weniger">−</button><b id="lbc_${k}" style="min-width:22px;text-align:center">${NS.LB.cnt[k]}</b><button class="pill" style="width:40px;height:40px" data-click="lbCnt_2" data-click-a0="${k}" aria-label="mehr">+</button></div>`).join(''):''}`;
const l=NS.S.items.slice().sort((a,b)=>a.name.localeCompare(b.name));
NS.$('#lbl').innerHTML=l.map(i=>`<label class="chk" style="margin:0;padding:8px 0;align-items:center"><input type="checkbox" ${NS.LB.sel[i.id]?'checked':''} data-change="LB_sel_checked" data-change-a0="${i.id}"> <span style="min-width:0;overflow-wrap:anywhere">${NS.esc(i.name)}${i.gedr?` <span class="s">· gedruckt ${NS.dde(i.gedr)}</span>`:''}</span></label>`).join('');NS.lbRender2()}
function lbRender2_L2(){const l=NS.S.items.filter(i=>NS.LB.sel[i.id]);const first=l[0]||NS.S.items[0];
NS.$('#lbp').innerHTML=first?`<div class="s" style="margin-bottom:4px">Vorschau</div>${lbSel().map(k=>`<div style="margin-bottom:8px"><div class="s" style="font-size:.78rem">${LBSZ[k]} mm</div>${NS.labelHtml(first,k)}</div>`).join('')}`:'';
const n=l.length*lbSel().reduce((a,k)=>a+(NS.LB.cnt[k]||1),0);NS.$('#lbgo').textContent=n?`${n} ${n===1?'Etikett':'Etiketten'} drucken`:'Drucken'}
function lbPrint_L2(){const l=NS.S.items.filter(i=>NS.LB.sel[i.id]);if(!l.length){NS.toast('Bitte Rohstoffe auswählen');return}
const ks=lbSel();let p=document.getElementById('prt');if(p)p.remove();p=document.createElement('div');p.id='prt';
if(NS.LB.mix&&ks.length>1){const o=['L','M','S'].filter(k=>NS.LB.sizes[k]);p.innerHTML=`<div class="lsheet">${o.map(k=>l.map(i=>Array(NS.LB.cnt[k]||1).fill(NS.labelHtml(i,k)).join('')).join('')).join('')}</div>`}else p.innerHTML=ks.map((k,n)=>`<div class="lsheet" style="${n<ks.length-1?'break-after:page;page-break-after:always':''}">${l.map(i=>Array(NS.LB.cnt[k]||1).fill(NS.labelHtml(i,k)).join('')).join('')}</div>`).join('');document.body.appendChild(p);
const done=()=>{window.removeEventListener('afterprint',done);const e=document.getElementById('prt');if(e)e.remove();if(NS.LB.mark){l.forEach(i=>i.gedr=NS.today());NS.save();if(document.getElementById('lbl'))NS.lbRender()}};
window.addEventListener('afterprint',done);setTimeout(()=>window.print(),80)}
Object.assign(NS.ACTIONS,{
  "draftRestore":function(event,a){draftRestore()},
  "draftDrop":function(event,a){draftDrop()},
  "rzPhotoGo_cam":function(event,a){rzPhotoGo('cam')},
  "rzPhotoGo_gal":function(event,a){rzPhotoGo('gal')},
  "pickLang":function(event,a){NS.pickLang()},
  "S_expert_checked":function(event,a){NS.S.expert=this.checked;NS.save();sheetAppSet()},
  "addOrt":function(event,a){NS.addOrt()},
  "LIEFCB_sheetLiefEdit":function(event,a){NS.LIEFCB=null;NS.sheetLiefEdit(null)},
  "delOrt":function(event,a){NS.delOrt(NS.V(a[0]))},
  "rzAblAdd":function(event,a){rzAblAdd()},
  "rzModTog_checked":function(event,a){rzModTog(a[0],this.checked)},
  "rzDrag_rz_aw":function(event,a){rzDrag(event,'.rz-aw',rzAblOrder)},
  "rzAblDel":function(event,a){rzAblDel(NS.V(a[0]))},
  "S_rzAbl_save":function(event,a){NS.S.rzAbl=null;NS.save();sheetRzSet()},
  "rzOcr_cam":function(event,a){rzOcr('cam')},
  "rzOcr_gal":function(event,a){rzOcr('gal')},
  "rzImportRun":function(event,a){rzImportRun()},
  "__rzif_click":function(event,a){NS.$('#rzif').click()},
  "rzImportFile":function(event,a){rzImportFile(this)},
  "rzImportOpen":function(event,a){rzImportOpen()},
  "sheetRzImport":function(event,a){sheetRzImport(NS.V(a[0]))},
  "rzxAll":function(event,a){rzxAll(1)},
  "rzxAll_2":function(event,a){rzxAll(0)},
  "rzPubGo":function(event,a){rzPubGo()},
  "sheetBack":function(event,a){NS.sheetBack()},
  "rzxTog_checked":function(event,a){rzxTog(a[0],this.checked)},
  "RZX_fmt_value":function(event,a){NS.RZX.fmt=this.value},
  "RZX_o_RZX":function(event,a){NS.RZX.o[a[0]]=NS.RZX.o[a[1]]?0:1;this.classList.toggle('on')},
  "rzStatDet":function(event,a){rzStatDet(a[0])},
  "closeSheet_rzOpen":function(event,a){NS.closeSheet();NS.rzOpen(a[0])},
  "lbAll":function(event,a){NS.lbAll(1)},
  "lbAll_2":function(event,a){NS.lbAll(0)},
  "lbNew":function(event,a){NS.lbNew()},
  "LB_mark_checked":function(event,a){NS.LB.mark=this.checked},
  "LB_mix_checked":function(event,a){NS.LB.mix=this.checked},
  "lbPrint":function(event,a){NS.lbPrint()},
  "lbSizeTog":function(event,a){lbSizeTog(a[0])},
  "lbCnt":function(event,a){lbCnt(a[0],-1)},
  "lbCnt_2":function(event,a){lbCnt(a[0],1)},
  "LB_sel_checked":function(event,a){NS.LB.sel[a[0]]=this.checked;NS.lbRender2()},
  "rzPhotoSheet_u_rzGet":function(event,a){rzPhotoSheet(u=>{NS.rzGet(a[0]).photo=u;NS.save();NS.draw();NS.toast('Foto gespeichert')})},
  "sheetAppSet":function(event,a){sheetAppSet()},
  "sheetRzImport_2":function(event,a){sheetRzImport()},
  "sheetRzExport":function(event,a){sheetRzExport()},
  "sheetRzSet":function(event,a){sheetRzSet()},
  "sheetExpOpen":function(event,a){sheetExpOpen()},
  "sheetLagerSet":function(event,a){sheetLagerSet()},
  "sheetRzPub":function(event,a){sheetRzPub(a[0])},
  "rzStatSheet":function(event,a){rzStatSheet()},
  "sheetRzExport_pub":function(event,a){sheetRzExport('pub')},
  "sheetRzExport_data":function(event,a){sheetRzExport('data')},
  "sheetRzShare_2":function(event,a){NS.sheetRzShare()},
  "accSet_l":function(event,a){accSet('l',NS.V(a[0]))},
  "accSet_r":function(event,a){accSet('r',NS.V(a[0]))}
});
