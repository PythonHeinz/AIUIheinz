import {NS} from './ns.js';
NS.rzNew=rzNew;NS.rzList_L2=rzList_L2;NS.sheetNeu_L3=sheetNeu_L3;NS.scan2_L2=scan2_L2;
/* KI-Einstiege dort, wo der Anwendungsfall passiert: Rezept erfassen, Artikel erfassen */
const rzRow=(ic0,t,sub,on)=>`<div class="row" ${NS.CA(on)}><div class="chip">${NS.ic(ic0,'var(--pri)',22)}</div><div class="t"><b>${t}</b><div class="s">${sub}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`;
NS.rzRow=rzRow;
function rzNew(){if(!NS.kiOn()){NS.rzEdit(null);return}
NS.openSheet(`<h2>Neues Rezept</h2><div class="s" style="margin-bottom:8px;line-height:1.5">Schreibe das Rezept selbst, lies ein bestehendes mit der KI ein oder entwickle es im Gespräch. Du prüfst alles, bevor es gespeichert wird.</div>
<div class="card" style="overflow:hidden">${rzRow('plus','Ohne KI schreiben','Leeres Rezept im Editor',"closeSheet_rzEdit")}${rzRow('import','Rezept mit KI einlesen','Aus Webseite, Text oder Foto',"closeSheet_sheetRzKi")}${rzRow('flask','Rezept im Chat entwickeln','Im Gespräch planen',"closeSheet_sheetChat")}</div>`)}
function rzList_L2(){NS.rzList_L1.apply(this,arguments);if(!NS.kiOn())return;const m=NS.$('#main');if(!m||m.querySelector('#rzkibn'))return;m.insertAdjacentHTML('afterbegin',`<div class="card" id="rzkibn" style="overflow:hidden;margin-bottom:10px">${rzRow('import','Rezept mit KI einlesen','Aus Webseite, Text oder Foto',"sheetRzKi")}${rzRow('flask','Rezept im Chat entwickeln','Im Gespräch planen',"sheetChat")}</div>`)}
function sheetNeu_L3(pre,ean,foto){NS.sheetNeu_L2.apply(this,arguments);if(!NS.kiOn()||pre||ean||foto)return;const s=NS.shEl();if(!s||s.querySelector('#artki'))return;const h=s.querySelector('h2');if(!h)return;h.insertAdjacentHTML('afterend',`<div class="card" id="artki" style="overflow:hidden;margin:6px 0 10px"><div class="row" data-click="closeSheet_sheetProduct"><div class="chip">${NS.ic('anleitung','var(--pri)',22)}</div><div class="t"><b>Artikel mit KI erfassen</b><div class="s">Aus Produktseite, Datenblatt, Screenshot oder Foto</div></div>${NS.ic('chev','var(--sub)',18)}</div></div>`)}
function scan2_L2(){NS.scan2_L1.apply(this,arguments);if(!NS.kiOn())return;const r=[...document.querySelectorAll('#main .row')].find(e=>/Produktseite lesen/.test(e.textContent));if(r){const b=r.querySelector('b');if(b)b.textContent='Artikel mit KI erfassen';r.parentNode.insertBefore(r,r.parentNode.firstChild)}}
Object.assign(NS.ACTIONS,{
  "closeSheet_sheetProduct":function(event,a){NS.closeSheet();NS.sheetProduct(null)},
  "closeSheet_rzEdit":function(event,a){NS.closeSheet();NS.rzEdit(null)},
  "closeSheet_sheetRzKi":function(event,a){NS.closeSheet();NS.sheetRzKi()},
  "closeSheet_sheetChat":function(event,a){NS.closeSheet();NS.sheetChat()}
});
