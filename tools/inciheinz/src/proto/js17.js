import {NS} from './ns.js';
NS.draw_L2=draw_L2;NS.lager_L3=lager_L3;NS.lagerDirty=lagerDirty;NS.lagerReset=lagerReset;
/* ---------- v1.2: Suchhinweis, Sprache fürs Trennen ---------- */
function draw_L2(){document.documentElement.lang=NS.LANG||'de';return NS.draw_L1.apply(this,arguments)}
function lager_L3(){NS.lager_L2.apply(this,arguments);const q=document.getElementById('q');if(!q)return;const bar=q.closest('.search');if(!bar)return;
const rm=()=>{const h=document.getElementById('qh');if(h)h.remove()};
q.addEventListener('focus',()=>{if(q.value||document.getElementById('qh'))return;bar.insertAdjacentHTML('afterend','<div id="qh" class="hint" style="margin:6px 4px 0">Suche nach Name, INCI, Kategorie, Verwendung, Beschreibung oder Notiz</div>')});
q.addEventListener('input',()=>{if(q.value)rm()});q.addEventListener('blur',()=>setTimeout(rm,150))}

/* Lücken ruhig darstellen: kein „–“ und kein „?“ in Listenzellen */
Object.keys(NS.COLS).forEach(k=>{const f=NS.COLS[k][1];NS.COLS[k][1]=i=>{const v=f(i);return (v==='–'||v==='?')?'':v}});
NS.COLS.inci[1]=i=>i.inci?NS.ic('check','var(--pri)',16):'';

function lagerDirty(q){return !!(NS.Q.cat||NS.Q.seg||q||NS.Q.gap||NS.Q.xcol||NS.Q.sort!=='name'||NS.Q.dir!==1||JSON.stringify(NS.S.cols||['menge'])!=='["menge"]')}
function lagerReset(){NS.Q.cat='';NS.Q.seg=0;NS.Q.q='';NS.Q.gap='';NS.Q.xcol='';NS.Q.sort='name';NS.Q.dir=1;NS.S.cols=['menge'];NS.save();NS.lager()}
/* Tastatur: Eingabefeld in Fenstern nach oben holen, damit Treffer sichtbar bleiben */
document.addEventListener('focusin',e=>{const t=e.target;if(t&&/^(INPUT|TEXTAREA)$/.test(t.tagName)&&t.closest&&t.closest('#sheet')){setTimeout(()=>{try{t.scrollIntoView({block:'start',behavior:'smooth'})}catch(_){}},350)}});
