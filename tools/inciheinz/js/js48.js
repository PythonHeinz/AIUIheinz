import {NS} from './ns.js';
NS.rzDelAsk=rzDelAsk;NS.rzDelDo=rzDelDo;NS.rzView_L4=rzView_L4;NS.kiLinks=kiLinks;NS.kiPathGo=kiPathGo;
/* js48: Rezept löschen, App-Guide-Pfade als Knöpfe */
/* ---------- Rezept löschen (Rezeptansicht, ganz unten) ---------- */
function rzDelAsk(id){const r=NS.rzGet(id);if(!r)return;
NS.rzAsk('Rezept löschen?',`<b class="nm">${NS.esc(NS.rzCurV(r).d.name||'')}</b><br>Das Rezept wird mit allen Versionen entfernt. Chargen bleiben im Chargenbuch. Du kannst es danach rückgängig machen.`,'Löschen',()=>rzDelDo(id))}
function rzDelDo(id){const snap=JSON.stringify(NS.S);NS.S.rez=(NS.S.rez||[]).filter(r=>r.id!==id);NS.save();const now=JSON.stringify(NS.S);NS.stack=[{name:'rez',id:null}];NS.R={name:'rez',id:null};NS.RC={id:null,ver:0,total:0,anchor:null};NS.draw();NS.undoOffer('Rezept gelöscht',snap,now,true)}
function rzView_L4(){NS.rzView_L3.apply(this,arguments);const r=NS.rzGet(NS.R.id);if(!r)return;const m=NS.$('#main');if(!m)return;
m.insertAdjacentHTML('beforeend',`<div style="text-align:center;margin:22px 0 10px"><button class="lnk" style="color:var(--err)" data-click="rzDelAsk" data-click-a0="${r.id}">Rezept löschen</button></div>`)}

/* ---------- App-Guide: Menüpfade antippbar ---------- */
function kiLinks(h){return String(h).replace(/<b>([^<]*›[^<]*)<\/b>/g,(m,p)=>`<button type="button" class="lnk kipath" style="font-weight:700;text-align:left;display:inline" data-p="${p}" data-click="kiPathGo_dataset_p">${p}</button>`)}
async function kiPathGo(path){const seg=String(path).split('›').map(x=>x.trim()).filter(Boolean);if(!seg.length)return;NS.closeSheet();
const W=()=>new Promise(x=>setTimeout(x,420));await W();
for(let i=0;i<seg.length;i++){const f=NS.FOLD(seg[i]);const root=(i>0&&NS.shEl())||document;
const c=[...root.querySelectorAll('button,.row,.hit,[data-click]')].filter(e=>e.offsetParent!==null&&!e.classList.contains('kipath')).map(e=>({e,t:NS.FOLD((e.innerText||'').split('\n')[0])})).filter(x=>x.t===f||x.t.startsWith(f)).sort((a,b)=>a.t.length-b.t.length);
if(!c.length){NS.toast('Diesen Weg finde ich hier nicht. Bitte von Hand öffnen.');return}
c[0].e.click();await W()}}
Object.assign(NS.ACTIONS,{
  "rzDelAsk":function(event,a){rzDelAsk(a[0])},
  "kiPathGo_dataset_p":function(event,a){kiPathGo(this.dataset.p)}
});
