import {NS} from './ns.js';
NS.rzPhModText=rzPhModText;NS.rzPhMissing=rzPhMissing;NS.rzPhMods=rzPhMods;NS.rzPhModsDo=rzPhModsDo;NS.rzImportOpen_L5=rzImportOpen_L5;NS.rzEd_L4=rzEd_L4;
/* ---------- Phasen als Arbeitsschritte im Ablauf (Ansicht, Karte, Text-Export) ---------- */
function rzPhModText(p){return 'Zutaten: '+p.z.map(z=>(NS.rzName(z)||'Zutat')+(z.g>0?' '+NS.rzG(z.g)+' g':'')).join(', ')}
function rzPhMissing(d){return d.phasen.filter(p=>!p.pool&&p.z.length&&!(d.mod||[]).some(m=>m.ph===p.id))}
function rzPhMods(d){const miss=rzPhMissing(d);if(!miss.length)return 0;d.mod=d.mod||[];const add=miss.map(p=>({id:NS.uid(),t:'schritt',titel:p.name||'Phase',text:rzPhModText(p),ph:p.id}));d.mod=add.concat(d.mod);return add.length}
function rzPhModsDo(){const n=rzPhMods(NS.RE.d);NS.RE.dirty=true;NS.rzEd();NS.toast(n+(n===1?' Schritt':' Schritte')+' aus den Phasen angelegt. Ergänze, was du tust.')}
function rzImportOpen_L5(){if(NS.RZIM&&NS.RZIM.d)try{rzPhMods(NS.RZIM.d)}catch(e){}return NS.rzImportOpen_L4.apply(this,arguments)}
function rzEd_L4(){NS.rzEd_L3.apply(this,arguments);try{const n=rzPhMissing(NS.RE.d).length;const b=document.querySelector('#rz_mods ~ .tb');if(n&&b&&!document.getElementById('rzphm')){const x=document.createElement('button');x.id='rzphm';x.className='pill';x.style.cssText='width:auto;height:auto';x.textContent='Phasen in den Ablauf übernehmen';x.onclick=rzPhModsDo;b.appendChild(x);if(typeof NS.trWalk==='function'&&NS.LANG!=='de')NS.trWalk(b)}}catch(e){}}
