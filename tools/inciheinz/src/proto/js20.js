import {NS} from './ns.js';
NS.demoCount=demoCount;NS.demoBlockHtml_L1=demoBlockHtml_L1;NS.demoBlockHtml=demoBlockHtml;NS.sheetSettings_L3=sheetSettings_L3;NS.demoAsk=demoAsk;NS.demoLoad=demoLoad;NS.demoRmAsk=demoRmAsk;NS.demoRm_L1=demoRm_L1;NS.demoRm=demoRm;NS.rzDens=rzDens;NS.rzDensSave=rzDensSave;
/* Testdaten: Rezepte + Lager laden/entfernen (nur Expertenmodus, nie automatisch) */
const DEMO_NOTE='Testdaten – Zusammensetzung nicht geprüft, nicht zum Nachmischen';
NS.DEMO_NOTE=DEMO_NOTE;
function demoCount(){return {r:(NS.S.rez||[]).filter(x=>x.demo).length,i:NS.S.items.filter(x=>x.demo).length}}
function demoBlockHtml_L1(){if(!NS.S.expert)return '';const c=demoCount();
return `<div style="height:22px"></div><div class="cap" style="font-size:1rem;font-weight:700;color:var(--pri);letter-spacing:0;text-transform:none;border-bottom:2px solid var(--muted);padding-bottom:6px;margin-bottom:8px">Testdaten</div><div class="s" style="margin-bottom:8px">${NS.DEMO.rez.length} Beispielrezepte mit passendem Lager zum Ausprobieren. Deine eigenen Daten bleiben unberührt.${c.r||c.i?` Geladen: ${c.r} Rezepte, ${c.i} Rohstoffe.`:''}</div><div class="btns"><button class="btn" data-click="demoAsk">Testdaten laden</button><button class="btn sec" data-click="freshAsk">Auslieferzustand herstellen</button>${c.r||c.i?'<button class="btn sec" data-click="demoRmAsk">Testdaten entfernen</button>':''}</div>`}
function demoBlockHtml(){return NS.demoBlockHtml_L3.apply(this,arguments)}
function sheetSettings_L3(){NS.sheetSettings_L2();const s=NS.shEl();if(!s||!NS.S.expert)return;s.insertAdjacentHTML('beforeend',demoBlockHtml())}
function demoAsk(){NS.openSheet(`<h2>Testdaten laden?</h2><div style="font-size:.92rem">Es werden ${NS.DEMO.rez.length} Beispielrezepte angelegt und die dafür nötigen Rohstoffe in üblichen Packungsgrößen als vorhanden eingetragen. Bei Rohstoffen, die du schon hast, wird höchstens eine fehlende Dichte ergänzt. Die Zusammensetzungen sind nicht geprüft und nicht zum Nachmischen gedacht. Du kannst alles wieder entfernen.</div><div class="btns"><button class="btn" data-click="demoLoad">Laden</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function demoLoad(){const snap=JSON.stringify(NS.S);if(!NS.S.rez)NS.S.rez=[];const ex=new Set(NS.S.rez.filter(r=>r.demo||r.bsp).map(r=>r.demo||r.bsp));
const today10=new Date().toISOString().slice(0,10);const mh=new Date();mh.setMonth(mh.getMonth()+20);const mhd=mh.toISOString().slice(0,10);
const idOf={};NS.DEMO.stock.forEach(s=>{const c=NS.CM[s.cid];if(!c)return;let it=NS.S.items.find(x=>x.cid===s.cid)||NS.S.items.find(x=>NS.FOLD(x.name)===NS.FOLD(c.n));
if(!it){it=NS.mk(c,{kind:s.kind,total:s.total,dens:s.dens||0,min:Math.round(s.total*0.2),mhd,demo:true,vessels:[{id:NS.uid(),typ:s.kind==='v'?'flasche':'dose',nr:1,cap:s.pack,amount:s.total,ort:'Regal'}],verw:'Testdaten'});NS.S.items.push(it)}
else if(it.kind==='v'&&!(it.dens>0)&&s.dens)it.dens=s.dens;
idOf[s.cid]=it.id});
NS.S.rez.filter(r=>r.bsp).forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>{if(!z.item&&z.cid&&idOf[z.cid])z.item=idOf[z.cid]}))));
let nr=0;NS.DEMO.rez.forEach(r=>{if(ex.has(r.key))return;const now=new Date().toISOString();
const d={name:r.name,zweck:r.zweck,ph:r.ph,ergibt:r.ergibt,zeit:r.zeit,grad:r.grad,phasen:r.phasen.map(p=>({id:NS.uid(),typ:p.typ,name:p.name,z:p.z.map(z=>({id:NS.uid(),item:z.cid?idOf[z.cid]||'':'',cid:z.cid||'',name:z.name||'',g:z.g}))})),mod:r.mod.map(m=>({id:NS.uid(),t:m.t,titel:m.titel,text:m.text}))};
NS.S.rez.push({id:NS.uid(),created:now,demo:r.key,vers:[{n:1,date:now,note:DEMO_NOTE,diff:[],from:0,st:'',d}]});nr++});
NS.save();NS.closeSheet();NS.undoOffer('Testdaten geladen',snap,JSON.stringify(NS.S),true);NS.tab('rez');NS.toast(nr+' Rezepte geladen')}
function demoRmAsk(){const c=demoCount();NS.openSheet(`<h2>Testdaten entfernen?</h2><div style="font-size:.92rem">Entfernt ${c.r} Testrezepte samt ihren Chargen und ${c.i} Testrohstoffe. Alles, was du selbst angelegt hast, bleibt.</div><div class="btns"><button class="btn danger" data-click="demoRm">Entfernen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function demoRm_L1(){const snap=JSON.stringify(NS.S);const ids=new Set(NS.S.rez.filter(r=>r.demo).map(r=>r.id));NS.S.rez=NS.S.rez.filter(r=>!r.demo);if(NS.S.chg)NS.S.chg=NS.S.chg.filter(c=>!ids.has(c.rez));
NS.S.rez.filter(r=>r.bsp).forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>{const it=z.item&&NS.getI(z.item);if(it&&it.demo)z.item=''}))));
const mine=new Set();NS.S.rez.forEach(r=>r.vers.forEach(v=>v.d.phasen.forEach(p=>p.z.forEach(z=>z.item&&mine.add(z.item)))));
NS.S.items=NS.S.items.filter(i=>!i.demo||mine.has(i.id));
NS.save();NS.closeSheet();NS.undoOffer('Testdaten entfernt',snap,JSON.stringify(NS.S),true);NS.tab('rez');NS.toast('Testdaten entfernt')}
function demoRm(){return NS.demoRm_L2.apply(this,arguments)}

/* Dichte nachtragen (aus Rezeptrechner, Werkbank, Abschluss) */
NS.RZDN=null;
function rzDens(id,after){const i=NS.getI(id);if(!i)return;NS.RZDN={id,after};
NS.openSheet(`<h2 class="nm">${NS.esc(i.name)}</h2><div style="font-size:.92rem;line-height:1.45">Mit der Dichte rechnet die App Gramm im Rezept in Milliliter im Lager um. Du findest sie auf dem Datenblatt, bei Ölen liegt sie meist bei 0,91 bis 0,93 g/ml.</div>
<label class="fld"><span>Dichte (g/ml)</span><input id="dn" inputmode="decimal" placeholder="z. B. 0,92" value="${i.dens>0?NS.nf(i.dens,3):''}"></label>
<div class="btns"><button class="btn" data-click="rzDensSave">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function rzDensSave(){const i=NS.getI(NS.RZDN.id);const n=NS.num(NS.val('dn'));if(!(n>0.3&&n<3)){NS.toast('Bitte eine Dichte zwischen 0,3 und 3 eintragen');return}
i.dens=n;i.chg=NS.today();NS.save();NS.closeSheet();const a=NS.RZDN.after;NS.RZDN=null;NS.toast('Dichte gespeichert');if(a)a()}
Object.assign(NS.ACTIONS,{
  "demoAsk":function(event,a){demoAsk()},
  "freshAsk":function(event,a){NS.freshAsk()},
  "demoRmAsk":function(event,a){demoRmAsk()},
  "demoLoad":function(event,a){demoLoad()},
  "demoRm":function(event,a){demoRm()},
  "rzDensSave":function(event,a){rzDensSave()}
});
