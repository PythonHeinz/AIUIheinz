import {NS} from './ns.js';
NS.CA=CA;NS.aFire=aFire;
/* Aktionen: Bedienelemente tragen data-click / data-input / data-change … = Schlüssel in ACTIONS (statt Inline-Handler).
   Argumente stehen in data-<ereignis>-a0, -a1 … (nur Text; V() liest Zahlen, true/false/null und JSON zurück).
   Ein Zuhörer je Ereignisart am document; die Funktion läuft mit this = Element und bekommt (event, a). Gibt sie false zurück, wird preventDefault gerufen (wie beim Inline-Handler).
   event.stopPropagation() in einer Aktion beendet das Aufsteigen zu weiteren data-<ereignis>-Elementen. */
const ACTIONS={};
NS.ACTIONS=ACTIONS;
const V=s=>{if(s==='undefined')return undefined;try{return JSON.parse(s)}catch(e){return s}};
NS.V=V;
const AEV_BUBBLE=['click','input','change','pointerdown','pointerup','pointermove','pointercancel','keydown'];
NS.AEV_BUBBLE=AEV_BUBBLE;
const AEV_DIRECT=['toggle','focus','load','error'];
NS.AEV_DIRECT=AEV_DIRECT;
const aEsc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
NS.aEsc=aEsc;
// Attributtext für eine Aktion: x = "schluessel" oder ["schluessel",arg0,arg1…]; leer/undefined = kein Handler
function CA(x,ev='click'){if(x==null||x==='')return '';const k=Array.isArray(x)?x[0]:x;const ar=Array.isArray(x)?x.slice(1):[];
  return 'data-'+ev+'="'+k+'"'+ar.map((v,i)=>' data-'+ev+'-a'+i+'="'+aEsc(v)+'"').join('')}
// Aktion über Schlüssel + Argumente aufrufen (a = [schluessel,arg0,…]); für Daten, die einen Handler enthalten
const ARUN=(a,ev)=>{const f=ACTIONS[a[0]];return f?f.call(null,ev,a.slice(1).map(String)):undefined};
NS.ARUN=ARUN;
function aFire(ev){const t=ev.type,at='data-'+t,direct=AEV_DIRECT.indexOf(t)>=0;let el=ev.target;if(el&&el.nodeType!==1)el=el.parentElement;
  for(;el;el=el.parentElement){
    if(el.hasAttribute(at)){const fn=ACTIONS[el.getAttribute(at)];
      if(!fn)throw new Error('Aktion fehlt: '+el.getAttribute(at));
      {const a=[];for(let i=0;el.hasAttribute(at+'-a'+i);i++)a.push(el.getAttribute(at+'-a'+i));
        if(fn.call(el,ev,a)===false)ev.preventDefault();if(ev.cancelBubble)break}}
    if(direct)break}}
AEV_BUBBLE.forEach(t=>document.addEventListener(t,aFire,false));
AEV_DIRECT.forEach(t=>document.addEventListener(t,aFire,true));
