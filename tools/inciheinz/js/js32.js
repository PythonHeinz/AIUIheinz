import {NS} from './ns.js';
NS.rzChgs_L2=rzChgs_L2;NS.rzChg_L2=rzChg_L2;NS.bewK=bewK;NS.bewDel=bewDel;NS.bewSheet=bewSheet;NS.bewSheetDraw=bewSheetDraw;NS.bewNS=bewNS;NS.bewNK=bewNK;NS.bewSave=bewSave;
/* ---------- Bewertungsformular in der Charge: Kriterien und Nachbewertungen ----------
   Neue optionale Felder an der Charge: c.k={kons,duft,aus,haut} (1-5), c.bew=[{id,date,stars,k,note}].
   Die Erstbewertung (c.stars, c.note) bleibt unverändert. */
const BEWK=[['kons','Konsistenz'],['duft','Duft'],['aus','Aussehen'],['haut','Hautgefühl']];
NS.BEWK=BEWK;
NS.rzBewOpen=false,NS.rzBN=null;
const bewAll=c=>c.bew||(c.bew=[]);
NS.bewAll=bewAll;
const bewLatest=c=>{const a=(c.bew||[]).slice().sort((x,y)=>x.date<y.date?1:-1);return a[0]||null};
NS.bewLatest=bewLatest;
const bewDots=(n,fn,args)=>[1,2,3,4,5].map(k=>`<button ${NS.CA([fn,...args,k])} aria-label="${k} von 5" style="background:none;border:0;font-size:1.5rem;line-height:1;color:var(--pri);padding:2px 5px;cursor:pointer">${k<=(n||0)?'●':'○'}</button>`).join('');
NS.bewDots=bewDots;
const bewAvg=k=>{const v=BEWK.map(x=>(k||{})[x[0]]).filter(x=>x>0);return v.length?v.reduce((a,b)=>a+b,0)/v.length:0};
NS.bewAvg=bewAvg;
function rzChgs_L2(){NS.rzChgs_L1();const rows=document.querySelectorAll('#main .row[data-click="openChg"]');rows.forEach(r=>{const m=[0,r.getAttribute('data-click-a0')];if(!m)return;const c=NS.rzChgAll().find(x=>x.id===m[1]);const b=c&&bewLatest(c);const e=r.querySelector('.rz-st');if(b&&b.stars&&e)e.textContent=NS.rzStars(b.stars)})}
function rzChg_L2(){NS.rzChg_L1();const c=NS.rzChgAll().find(x=>x.id===NS.R.id);if(!c)return;const lab=document.querySelector('#main label.fld');if(!lab)return;
const k=c.k||{};const bl=(c.bew||[]).slice().sort((x,y)=>x.date<y.date?1:-1);
const body=`<div class="s" style="margin-bottom:6px">Wie war das Ergebnis im Einzelnen? Alle Angaben sind freiwillig.</div>`+BEWK.map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0"><span>${x[1]}</span><span id="bk-${x[0]}">${bewDots(k[x[0]],'bewK',[c.id,x[0]])}</span></div>`).join('')
+(bl.length?`<div class="cap" style="margin:14px 0 6px">Nachbewertungen</div>`+bl.map(b=>`<div class="rz-dl" style="padding:8px 0;align-items:flex-start"><span><b>${NS.dde(b.date)}</b> <span class="rz-st">${b.stars?NS.rzStars(b.stars):''}</span>${b.note?`<div class="s">${NS.esc(b.note)}</div>`:''}</span><button class="lnk" style="color:var(--err)" data-click="bewDel" data-click-a0="${c.id}" data-click-a1="${b.id}">Entfernen</button></div>`).join(''):'')
+`<div style="margin-top:12px"><button class="btn sec" data-click="bewSheet" data-click-a0="${c.id}">Nachbewertung hinzufügen</button></div>`;
const st=bewAvg(k);
lab.insertAdjacentHTML('afterend',`<details class="acc" id="bewacc"${NS.rzBewOpen?' open':''} data-toggle="rzBewOpen_open"><summary>Bewertung${bl.length||st?` <small>${bl.length?bl.length+' Nachbewertung'+(bl.length>1?'en':''):'Kriterien'}</small>`:''}</summary><div class="in">${body}</div></details>`)}
function bewK(id,key,n){const c=NS.rzChgAll().find(x=>x.id===id);if(!c)return;c.k=c.k||{};c.k[key]=c.k[key]===n?0:n;NS.save();NS.rzBewOpen=true;const e=document.getElementById('bk-'+key);if(e)e.innerHTML=bewDots(c.k[key],'bewK',[id,key])}
function bewDel(id,bid){const c=NS.rzChgAll().find(x=>x.id===id);if(!c)return;c.bew=bewAll(c).filter(b=>b.id!==bid);NS.save();NS.rzBewOpen=true;NS.draw()}
function bewSheet(id){NS.rzBN={id,date:NS.today(),stars:0,k:{},note:''};bewSheetDraw()}
function bewSheetDraw(){const b=NS.rzBN;NS.openSheet(`<h2>Nachbewertung</h2><div class="s" style="margin-bottom:8px">Wie wirkt das Ergebnis nach einiger Zeit?</div>
<label class="fld"><span>Datum</span><input type="date" value="${b.date}" data-change="rzBN_date_value"></label>
<div class="cap" style="margin:12px 0 4px">Gesamt</div><div class="rz-stars" id="bnst">${[1,2,3,4,5].map(n=>`<button data-click="bewNS" data-click-a0="${n}" aria-label="${n} Sterne">${n<=b.stars?'★':'☆'}</button>`).join('')}</div>
${BEWK.map(x=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0"><span>${x[1]}</span><span id="bn-${x[0]}">${bewDots(b.k[x[0]],'bewNK',[x[0]])}</span></div>`).join('')}
<label class="fld"><span>Notiz</span><textarea data-input="rzBN_note_value" placeholder="Was ist nach Wochen anders?">${NS.esc(b.note)}</textarea></label>
<div class="btns"><button class="btn" data-click="bewSave">Speichern</button></div>`)}
function bewNS(n){NS.rzBN.stars=NS.rzBN.stars===n?0:n;document.getElementById('bnst').innerHTML=[1,2,3,4,5].map(k=>`<button data-click="bewNS" data-click-a0="${k}" aria-label="${k} Sterne">${k<=NS.rzBN.stars?'★':'☆'}</button>`).join('')}
function bewNK(key,n){NS.rzBN.k[key]=NS.rzBN.k[key]===n?0:n;document.getElementById('bn-'+key).innerHTML=bewDots(NS.rzBN.k[key],'bewNK',[key])}
function bewSave(){const b=NS.rzBN,c=NS.rzChgAll().find(x=>x.id===b.id);if(!c)return;bewAll(c).push({id:NS.uid(),date:b.date,stars:b.stars,k:b.k,note:b.note});NS.save();NS.rzBewOpen=true;NS.closeSheet();NS.toast('Nachbewertung gespeichert');NS.draw()}
Object.assign(NS.ACTIONS,{bewK:function(event,a){bewK(a[0],a[1],NS.V(a[2]))},bewNK:function(event,a){bewNK(a[0],NS.V(a[1]))}});
Object.assign(NS.ACTIONS,{
  "bewDel":function(event,a){bewDel(a[0],a[1])},
  "bewSheet":function(event,a){bewSheet(a[0])},
  "rzBewOpen_open":function(event,a){NS.rzBewOpen=this.open},
  "rzBN_date_value":function(event,a){NS.rzBN.date=this.value||NS.today()},
  "rzBN_note_value":function(event,a){NS.rzBN.note=this.value},
  "bewSave":function(event,a){bewSave()},
  "bewNS":function(event,a){bewNS(NS.V(a[0]))}
});
