import {NS} from './ns.js';
NS.closeSheet_L3=closeSheet_L3;NS.openSheet_L3=openSheet_L3;NS.sheetBack=sheetBack;NS.draw_L6=draw_L6;NS.rzBau_L1=rzBau_L1;NS.rzBau=rzBau;
/* ---------- Einheitliche Rückwege in allen Fenstern: Pfeil oben links ---------- */
NS.SNAVPEND=null,NS.SNAV=[],NS.SNAVT='',NS.SNAVH='',NS.SNAVCLICK=false,NS.SNAVRAW=false;
{const st=document.createElement('style');st.textContent='.sheet .bk{position:absolute;left:8px;top:6px;width:44px;height:44px;background:none;border:0;color:var(--sub);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2}';document.head.appendChild(st)}
document.addEventListener('click',e=>{NS.SNAVCLICK=!!(e.target&&e.target.closest&&e.target.closest('#sheet'))},true);
const sheetTitleOf=h=>{const m=/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(h||'');return m?m[1].replace(/<[^>]*>/g,'').trim():''};
NS.sheetTitleOf=sheetTitleOf;
const closeSheetRaw=NS.closeSheet_L2,openSheetRaw=NS.openSheet_L2;
NS.closeSheetRaw=closeSheetRaw;NS.openSheetRaw=openSheetRaw;
function closeSheet_L3(){NS.SNAV=[];NS.SNAVT='';NS.SNAVH='';closeSheetRaw()}
function openSheet_L3(html){const cur=document.getElementById('sheet');const t=sheetTitleOf(html);let keep=NS.SNAV.slice();
if(!cur)keep=NS.SNAVPEND||[];else if(!NS.SNAVRAW&&NS.SNAVCLICK&&NS.SNAVH&&(!t||t!==NS.SNAVT)){const c=cur.cloneNode(true);c.querySelectorAll('.x,.grab,.bk').forEach(n=>n.remove());keep.push({h:c.innerHTML,t:NS.SNAVT})}
openSheetRaw(html);NS.SNAV=keep;NS.SNAVT=t;NS.SNAVH=html;
if(NS.SNAV.length){const s=document.getElementById('sheet');if(s)s.insertAdjacentHTML('afterbegin','<button class="bk" data-click="sheetBack" aria-label="Zurück">'+NS.ic('back','currentColor',22)+'</button>')}}
function sheetBack(){const s=NS.SNAV.pop();if(!s){NS.closeSheet();return}NS.SNAVRAW=true;const keep=NS.SNAV.slice();try{NS.openSheet(s.h)}finally{NS.SNAVRAW=false}NS.SNAV=keep;
const sh=document.getElementById('sheet');if(sh){const b=sh.querySelector('.bk');if(b&&!NS.SNAV.length)b.remove();else if(!b&&NS.SNAV.length)sh.insertAdjacentHTML('afterbegin','<button class="bk" data-click="sheetBack" aria-label="Zurück">'+NS.ic('back','currentColor',22)+'</button>')}
try{if(typeof NS.trWalk==='function'&&NS.LANG!=='de')NS.trWalk(sh)}catch(e){}}
function draw_L6(){const pend=NS.SNAV.slice();NS.draw_L5.apply(this,arguments);NS.SNAVPEND=pend;setTimeout(()=>{NS.SNAVPEND=null},0)}
/* ---------- Rezeptbuch: Platz 2 der Leiste ist vorerst eine Baustelle ---------- */
function rzBau_L1(){const m=NS.$('#main');if(!NS.RCH.tool){m.innerHTML=`<div class="rz-t" style="font-size:1.25rem">Rechner</div><div class="s" style="margin:4px 0 4px">Kleine Helfer fürs Mischen.</div>`+NS.RCHG.map((g,gi)=>`<div class="cap" style="margin:16px 0 6px">${g}</div><div class="card">${Object.keys(NS.RCHT).filter(k=>NS.RCHT[k].g===gi).map(k=>{const t=NS.RCHT[k];return NS.rowH([t.ic,t.t+(t.plan?' <span class="s" style="font-weight:400">· in Planung</span>':''),t.s,["rchOpen",k]])}).join('')}</div>`).join('');return}
if(NS.RCH.tool==='rum'){NS.rumPage();return}if(NS.RCH.tool==='ana'){NS.anaPage();return}if(NS.RCH.tool==='dos'){NS.dosPage();return}if(NS.RCH.tool==='sei'){NS.seiPage();return}const t=NS.RCHT[NS.RCH.tool];if(t.plan){m.innerHTML=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" data-click="RCH_tool_rzBau">‹ Alle Rechner</button><div class="rz-t" style="font-size:1.25rem">${t.t}</div><div class="rz-ban" style="margin-top:12px"><b>In Planung</b><div>Dieser Rechner ist noch nicht freigeschaltet. Wir legen seine Funktion gemeinsam fest.</div></div><div class="cap" style="margin:16px 0 4px">Das soll er können</div><div style="line-height:1.5">${t.d}</div><div class="cap" style="margin:16px 0 4px">Rezeptbezug</div><div style="line-height:1.5">${t.rez?'Ja, mit „Aus Rezept übernehmen“.'+(t.uebern?' Rückweg: '+t.uebern+'.':''):'Nein, der Rechner arbeitet unabhängig von Rezepten.'}</div>`;return}
m.innerHTML=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" data-click="RCH_tool_rzBau">‹ Alle Rechner</button><div class="rz-t" style="font-size:1.25rem">${t.t}</div><div class="s" style="margin:4px 0 8px">${t.s}</div>${NS.rchForm()}<div id="rchres" style="margin-top:14px"></div>`;NS.rchRes()}
function rzBau(){return NS.rzBau_L2.apply(this,arguments)}
Object.assign(NS.ACTIONS,{
  "RCH_tool_rzBau":function(event,a){NS.RCH.tool=null;rzBau()},
  "rchOpen":function(event,a){NS.rchOpen(a[0])}
});
