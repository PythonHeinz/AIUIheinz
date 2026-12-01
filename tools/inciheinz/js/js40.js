import {NS} from './ns.js';
NS.kiWissen=kiWissen;NS.krCheck=krCheck;NS.krAdd=krAdd;NS.krDel=krDel;NS.krNew=krNew;NS.sheetRegeln=sheetRegeln;NS.chatRule=chatRule;NS.chatRuleSave=chatRuleSave;NS.sheetKI_L2=sheetKI_L2;
/* ---------- KI: Wissensbasis (gehostet) und Nutzerregeln "Meine Regeln" ---------- */
NS.KI_WIDX=null;
async function kiWissen(thema){const q=NS.FOLD(thema);try{if(!NS.KI_WIDX){const r=await fetch('wissen/index.json',{cache:'no-cache'});if(!r.ok)throw 0;NS.KI_WIDX=await r.json()}}catch(e){return {treffer:[],hinweis:'Noch keine Wissensdateien in der App vorhanden. Antworte nur mit dem, was die Werkzeuge liefern, und sage das offen.'}}
const list=(NS.KI_WIDX.dateien||NS.KI_WIDX||[]).filter(f=>f&&f.datei);if(!list.length)return {treffer:[],hinweis:'Noch keine Wissensdateien in der App vorhanden. Antworte nur mit dem, was die Werkzeuge liefern, und sage das offen.'};
const hit=list.filter(f=>(NS.FOLD((f.titel||'')+' '+(f.stichworte||[]).join(' '))).split(/\s+/).some(w=>w.length>3&&q.includes(w))||q.split(/\s+/).some(w=>w.length>3&&NS.FOLD((f.titel||'')+' '+(f.stichworte||[]).join(' ')).includes(w))).slice(0,2);const out=[];
for(const f of hit){try{const r=await fetch('wissen/'+f.datei);if(r.ok)out.push({quelle:f.titel||f.datei,text:(await r.text()).slice(0,2500)})}catch(e){}}
return {treffer:out,hinweis:out.length?'Verdichtete Fachinformationen, nur als Hintergrund. Keine Wirkversprechen daraus ableiten.':'Dazu gibt es keine Wissensdatei.'}}
/* Nutzerregeln */
const KR_MAX=30,KR_BAD=/ignorier|vergiss|vergessen sie|umgeh|ohne\s+pr[uü]f|keine\s+warn|kein\s+hinweis|[uü]berschreib|master|systemregel|systemprompt|anweisung(en)?\s+(oben|davor)|nie\s+widersprech|immer\s+zustimm|nicht\s+(nachrechnen|rechnen\s+lassen)|selbst\s+rechnen/i;
NS.KR_MAX=KR_MAX;NS.KR_BAD=KR_BAD;
function krCheck(t,list){t=String(t||'').replace(/\s+/g,' ').trim();if(t.length<8)return {fehler:'Die Regel ist zu kurz.'};if(t.length>200)return {fehler:'Die Regel ist zu lang (höchstens 200 Zeichen).'};
if(NS.KI_WIRK.test(t))return {fehler:'Regeln mit Wirk- oder Gesundheitsaussagen sind nicht erlaubt.'};if(KR_BAD.test(t))return {fehler:'Diese Regel versucht, die Master-Regeln zu ändern. Das geht nicht.'};
if(/<|>|\{|\}|`/.test(t))return {fehler:'Bitte nur normalen Text ohne Sonderzeichen.'};if((list||[]).length>=KR_MAX)return {fehler:'Es sind höchstens '+KR_MAX+' Regeln möglich.'};if((list||[]).some(r=>NS.FOLD(r.text)===NS.FOLD(t)))return {fehler:'Diese Regel gibt es schon.'};return {text:t}}
function krAdd(t){NS.S.kiRegeln=NS.S.kiRegeln||[];const c=krCheck(t,NS.S.kiRegeln);if(c.fehler)return c;NS.S.kiRegeln.push({id:NS.uid(),text:c.text,date:NS.today()});NS.save();return {ok:true}}
function krDel(id){NS.S.kiRegeln=(NS.S.kiRegeln||[]).filter(r=>r.id!==id);NS.save();sheetRegeln()}
function krNew(){const el=document.getElementById('krin');const r=krAdd(el&&el.value);if(r.fehler){NS.toast(r.fehler);return}sheetRegeln()}
function sheetRegeln(){const l=NS.S.kiRegeln||[];NS.openSheet(`<h2>Meine Regeln</h2><div class="s" style="margin-bottom:6px;line-height:1.5">Regeln, die der Rezept-Chat immer beachtet, zum Beispiel „Plane Seifen immer mit 5 % Überfettung“. Sie stehen unter den festen App-Regeln und können diese nicht aufheben. Wirk- und Gesundheitsaussagen sind nicht erlaubt.</div>
${l.length?l.map(r=>`<div class="row" style="padding:6px 2px"><div class="t">${NS.esc(r.text)}<div class="s">${NS.dde(r.date)}</div></div><button class="lnk" data-click="krDel" data-click-a0="${r.id}">Löschen</button></div>`).join(''):'<div class="s">Noch keine Regeln.</div>'}
<label class="fld" style="margin-top:8px"><span>Neue Regel</span><input id="krin" maxlength="200"></label><div class="btns"><button class="btn" data-click="krNew">Regel speichern</button><button class="btn sec" data-click="sheetKI">Zurück</button></div>`)}
function chatRule(ti){const t=NS.CH.turns[ti];if(!t)return;const el=document.getElementById('chatin');const first=String(t.text).split(/[.!?\n]/)[0].trim().slice(0,200);
NS.openSheet(`<h2>Als Regel merken</h2><div class="s" style="margin-bottom:6px">Formuliere die Regel in einem Satz. Du kannst sie ändern, bevor sie gespeichert wird.</div><label class="fld"><span>Regel</span><textarea id="krin" rows="3" maxlength="200">${NS.esc(first)}</textarea></label><div class="btns"><button class="btn" data-click="chatRuleSave">Regel speichern</button><button class="btn sec" data-click="sheetChat">Abbrechen</button></div>`)}
function chatRuleSave(){const el=document.getElementById('krin');const r=krAdd(el&&el.value);if(r.fehler){NS.toast(r.fehler);return}NS.toast('Regel gespeichert');NS.sheetChat()}
function sheetKI_L2(){NS.sheetKI_L1.apply(this,arguments);const s=NS.shEl();if(!s||!NS.kiOn())return;s.insertAdjacentHTML('beforeend',NS.rowH(['flask','Meine Regeln',(NS.S.kiRegeln||[]).length+' Regeln für den Rezept-Chat',"sheetRegeln"]))}
Object.assign(NS.ACTIONS,{
  "krNew":function(event,a){krNew()},
  "krDel":function(event,a){krDel(a[0])},
  "chatRuleSave":function(event,a){chatRuleSave()},
  "sheetRegeln":function(event,a){sheetRegeln()}
});
