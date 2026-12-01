/* ---------- Einheitliche Rückwege in allen Fenstern: Pfeil oben links ---------- */
let SNAVPEND=null,SNAV=[],SNAVT='',SNAVH='',SNAVCLICK=false,SNAVRAW=false;
{const st=document.createElement('style');st.textContent='.sheet .bk{position:absolute;left:8px;top:6px;width:44px;height:44px;background:none;border:0;color:var(--sub);display:flex;align-items:center;justify-content:center;cursor:pointer;z-index:2}';document.head.appendChild(st)}
document.addEventListener('click',e=>{SNAVCLICK=!!(e.target&&e.target.closest&&e.target.closest('#sheet'))},true);
const sheetTitleOf=h=>{const m=/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(h||'');return m?m[1].replace(/<[^>]*>/g,'').trim():''};
const closeSheetRaw=closeSheet_L2,openSheetRaw=openSheet_L2;
function closeSheet_L3(){SNAV=[];SNAVT='';SNAVH='';closeSheetRaw()}
function openSheet_L3(html){const cur=document.getElementById('sheet');const t=sheetTitleOf(html);let keep=SNAV.slice();
if(!cur)keep=SNAVPEND||[];else if(!SNAVRAW&&SNAVCLICK&&SNAVH&&(!t||t!==SNAVT)){const c=cur.cloneNode(true);c.querySelectorAll('.x,.grab,.bk').forEach(n=>n.remove());keep.push({h:c.innerHTML,t:SNAVT})}
openSheetRaw(html);SNAV=keep;SNAVT=t;SNAVH=html;
if(SNAV.length){const s=document.getElementById('sheet');if(s)s.insertAdjacentHTML('afterbegin','<button class="bk" onclick="sheetBack()" aria-label="Zurück">'+ic('back','currentColor',22)+'</button>')}}
function sheetBack(){const s=SNAV.pop();if(!s){closeSheet();return}SNAVRAW=true;const keep=SNAV.slice();try{openSheet(s.h)}finally{SNAVRAW=false}SNAV=keep;
const sh=document.getElementById('sheet');if(sh){const b=sh.querySelector('.bk');if(b&&!SNAV.length)b.remove();else if(!b&&SNAV.length)sh.insertAdjacentHTML('afterbegin','<button class="bk" onclick="sheetBack()" aria-label="Zurück">'+ic('back','currentColor',22)+'</button>')}
try{if(typeof trWalk==='function'&&LANG!=='de')trWalk(sh)}catch(e){}}
function draw_L6(){const pend=SNAV.slice();draw_L5.apply(this,arguments);SNAVPEND=pend;setTimeout(()=>{SNAVPEND=null},0)}
/* ---------- Rezeptbuch: Platz 2 der Leiste ist vorerst eine Baustelle ---------- */
function rzBau_L1(){const m=$('#main');if(!RCH.tool){m.innerHTML=`<div class="rz-t" style="font-size:1.25rem">Rechner</div><div class="s" style="margin:4px 0 4px">Kleine Helfer fürs Mischen.</div>`+RCHG.map((g,gi)=>`<div class="cap" style="margin:16px 0 6px">${g}</div><div class="card">${Object.keys(RCHT).filter(k=>RCHT[k].g===gi).map(k=>{const t=RCHT[k];return rowH([t.ic,t.t+(t.plan?' <span class="s" style="font-weight:400">· in Planung</span>':''),t.s,`rchOpen('${k}')`])}).join('')}</div>`).join('');return}
if(RCH.tool==='rum'){rumPage();return}if(RCH.tool==='ana'){anaPage();return}if(RCH.tool==='dos'){dosPage();return}if(RCH.tool==='sei'){seiPage();return}const t=RCHT[RCH.tool];if(t.plan){m.innerHTML=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" onclick="RCH.tool=null;rzBau()">‹ Alle Rechner</button><div class="rz-t" style="font-size:1.25rem">${t.t}</div><div class="rz-ban" style="margin-top:12px"><b>In Planung</b><div>Dieser Rechner ist noch nicht freigeschaltet. Wir legen seine Funktion gemeinsam fest.</div></div><div class="cap" style="margin:16px 0 4px">Das soll er können</div><div style="line-height:1.5">${t.d}</div><div class="cap" style="margin:16px 0 4px">Rezeptbezug</div><div style="line-height:1.5">${t.rez?'Ja, mit „Aus Rezept übernehmen“.'+(t.uebern?' Rückweg: '+t.uebern+'.':''):'Nein, der Rechner arbeitet unabhängig von Rezepten.'}</div>`;return}
m.innerHTML=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" onclick="RCH.tool=null;rzBau()">‹ Alle Rechner</button><div class="rz-t" style="font-size:1.25rem">${t.t}</div><div class="s" style="margin:4px 0 8px">${t.s}</div>${rchForm()}<div id="rchres" style="margin-top:14px"></div>`;rchRes()}
function rzBau(){return rzBau_L2.apply(this,arguments)}

