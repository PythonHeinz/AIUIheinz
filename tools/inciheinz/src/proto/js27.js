import {NS} from './ns.js';
NS.rchOpen_L1=rchOpen_L1;NS.rchOpen=rchOpen;NS.rchForm=rchForm;NS.rchIn=rchIn;NS.rchRes_L1=rchRes_L1;NS.rchRes=rchRes;NS.rumD=rumD;NS.rumPage=rumPage;NS.rumList=rumList;NS.rumTarget=rumTarget;NS.rumRes=rumRes;NS.rumScaled=rumScaled;NS.rumTake=rumTake;NS.rumMix=rumMix;NS.anaKat=anaKat;NS.anaList=anaList;NS.anaBar=anaBar;NS.anaPage=anaPage;
/* ---------- Rezeptbuch Platz 2: Rechner ---------- */
NS.P.calc='<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>';
NS.RCH={tool:null,v:{},ord:[],u:'g'};
const RCHG=['Mengen und Einheiten','Für ein Rezept','Tenside und Seife','Später'];
NS.RCHG=RCHG;
const RCHT={proz:{g:0,ic:'pie',t:'Prozent und Gramm',s:'Gesamtmenge, Anteil und Menge: zwei Werte eingeben, der dritte rechnet sich'},
drei:{g:0,ic:'calc',t:'Dreisatz',s:'Wenn A zu B passt, wie viel passt dann zu C?'},
vd:{g:0,ic:'flask',t:'Verdünnen',s:'Aus einer starken Lösung eine schwächere ansetzen, zum Beispiel Milchsäure 80 % auf 10 %'},
unit:{g:0,ic:'cube',t:'Einheiten umrechnen',s:'g, kg, mg, oz, lb, ml, l und fl oz, mit Dichte auch zwischen Gewicht und Volumen'},
alk:{g:0,ic:'drop',t:'Alkohol verdünnen',s:'Vol.-%, zum Beispiel 96 % auf 70 %',plan:1,d:'Aus Weingeist oder Primasprit die gewünschte Vol.-%-Stärke ansetzen. Ausgabe: Menge Alkohol und Wasser in ml und g.',rez:0},
trp:{g:0,ic:'dropper',t:'Tropfen und Gramm',s:'Duftstoffe und Wirkstoffe zwischen Tropfen und Gramm umrechnen',plan:1,d:'Umrechnung zwischen Tropfen, ml und g, mit der Dichte des Rohstoffs und der Tropfengröße deiner Flasche. Dazu: Tropfen je 100 g Produkt für einen gewünschten Anteil.',rez:0},
rum:{g:1,ic:'mix',t:'Rezept umrechnen',s:'Auf Zielmenge oder auf Gefäße, mit Verlustzuschlag',d:'Rezept wählen, dann entweder Zielmenge eintragen oder Gefäße angeben, zum Beispiel 10 Dosen zu je 50 g plus Verlust. Alle Zutaten rechnen sich mit.',rez:1,uebern:'Als Entwurf in den Editor, als neues Rezept oder neue Version'},
ana:{g:1,ic:'stat',t:'Rezeptanalyse',s:'Anteile je Phase und Rohstoffart, Summe, Zutaten nach Anteil',d:'Zeigt für ein Rezept die Anteile der Phasen, die Summe und den Anteil von Emulgator und Konservierer. Nur Anzeige, ohne Bewertung.',rez:1},
dos:{g:1,ic:'checklist',t:'Dosierung prüfen',s:'Einsatz in % je Rohstoff gegen den Bereich, den du hinterlegst',d:'Für Konservierer, Gelbildner, Duftstoffe und Wirkstoffe: Anteil im Rezept gegen den Einsatzbereich aus dem Datenblatt. Die App enthält keine eigenen Grenzwerte, du trägst den Bereich beim Rohstoff ein.',rez:1},
emu:{g:1,ic:'bubbles',t:'Emulgatorrechner',s:'Fettphasenanteil und Emulgator-% ergeben die Mengen',plan:1,d:'Gewünschten Fettphasenanteil und den Einsatz des Emulgators (in % auf die Fettphase) eingeben. Ausgabe: Wasserphase, Fettphase und Emulgatormenge.',rez:1,uebern:'Mengen als Entwurf ins Rezept übernehmen'},
kal:{g:1,ic:'cart',t:'Kalkulation',s:'Kosten je Charge und je 100 g, mit Verpackung',plan:1,d:'Rohstoffkosten aus deinen Einkaufspreisen, dazu Gefäß, Etikett und Verpackung. Ausgabe: Kosten je Charge, je Gefäß und je 100 g.',rez:1},
was:{g:2,ic:'soap',t:'Tensidrechner (WAS)',s:'Ziel-WAS, Tenside aus deinem Lager, Mengen und Wasserphase',plan:1,d:'Ziel-WAS-Anteil und Tenside aus deinem Lager wählen. Ausgabe: Mengen der Tenside und der Wasserphase. Die waschaktive Substanz je Tensid trägst du beim Rohstoff ein.',rez:1,uebern:'Mengen als Entwurf in ein Rezept übernehmen'},
sei:{g:2,ic:'soap',t:'Kaltverseifung',s:'Öle, Laugenunterschuss, NaOH oder KOH und Flüssigkeit',d:'Öle und Fette wählen, Überfettung festlegen. Ausgabe: Menge NaOH oder KOH und Flüssigkeit, mit den Verseifungszahlen der Öle. Mit deutlichem Sicherheitshinweis zum Umgang mit Lauge.',rez:1,uebern:'Als Entwurf in ein neues Rezept übernehmen'},
spr:{g:3,ic:'waves',t:'Spreitwert-Check',s:'Verteilung von hoch-, mittel- und niedrigspreitenden Ölen',plan:1,d:'Braucht Spreitwerte je Öl. Wird erst geplant, wenn die Rohstoffdaten dafür vorliegen.',rez:1}};
NS.RCHT=RCHT;
/* rzBau: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function rchOpen_L1(k){NS.RCH={tool:k,v:{},ord:[],u:'g'};if(k==='ana')NS.RCH.ana={id:null,q:''};if(k==='dos')NS.RCH.dos={id:null,q:''};if(k==='sei')NS.RCH.sei={fats:[],base:'NaOH',unt:'8',fl:'33',pur:'100',duft:'3',amt:'',mode:'fett',zus:[],notes:'',q:''};if(k==='rum')NS.RCH.rum={id:null,mode:'ziel',unit:'g',ziel:'',n:'',fill:'',loss:'10',q:''};NS.rzBau()}
function rchOpen(){return NS.rchOpen_L2.apply(this,arguments)}
const rchF=(k,l,u,ph)=>`<label class="fld"><span>${l}</span><div class="inwu"><input inputmode="decimal" value="${NS.esc(NS.RCH.v[k]||'')}" placeholder="${ph||''}" data-input="rchIn_value" data-input-a0="${k}"><b>${u}</b></div></label>`;
NS.rchF=rchF;
const RCHU={mg:[0.001,'m'],g:[1,'m'],kg:[1000,'m'],oz:[28.349523,'m'],lb:[453.59237,'m'],ml:[1,'v'],l:[1000,'v'],'fl oz':[29.573530,'v']};
NS.RCHU=RCHU;
function rchForm(){const k=NS.RCH.tool;
if(k==='proz')return rchF('tot','Gesamtmenge','g')+rchF('pct','Anteil','%')+rchF('g','Menge','g')+'<div class="s">Gib zwei Werte ein, der dritte wird berechnet.</div>';
if(k==='drei')return rchF('a','Wenn diese Menge …','g')+rchF('b','… dazu passt …','g')+rchF('c','… was passt dann zu dieser Menge?','g');
if(k==='vd')return rchF('c1','Stärke der Ausgangslösung','%')+rchF('c2','Gewünschte Stärke','%')+rchF('m2','Gewünschte Gesamtmenge','g');
return rchF('v','Wert','')+`<div class="tb" style="gap:6px;flex-wrap:wrap;margin:6px 0 10px">${Object.keys(RCHU).map(u=>`<button type="button" class="pill ${NS.RCH.u===u?'on':''}" style="width:auto;height:auto" data-click="RCH_u_rzBau" data-click-a0="${u}">${u}</button>`).join('')}</div>`+rchF('d','Dichte (optional)','g/ml','z. B. 0,92')}
function rchIn(k,v){NS.RCH.v[k]=v;if(NS.RCH.tool==='proz'){NS.RCH.ord=NS.RCH.ord.filter(x=>x!==k);if(String(v).trim()!=='')NS.RCH.ord.push(k)}rchRes()}
const rn=x=>NS.nf(Math.round(x*1000)/1000,3);
NS.rn=rn;
function rchRes_L1(){const e=document.getElementById('rchres');if(!e)return;const V=k=>NS.num(NS.RCH.v[k]);const box=(a,b)=>`<div class="rz-ban ok"><div class="s">${a}</div><b style="font-size:1.4rem">${b}</b></div>`;let h='';const t=NS.RCH.tool;
if(t==='proz'){const ks=['tot','pct','g'];const set=NS.RCH.ord.slice(-2);if(set.length===2){const miss=ks.find(x=>!set.includes(x));const tot=V('tot'),pct=V('pct'),g=V('g');let r=null;
if(miss==='g'&&tot!=null&&pct!=null)r=tot*pct/100;if(miss==='pct'&&tot&&g!=null)r=g/tot*100;if(miss==='tot'&&pct&&g!=null)r=g/pct*100;
if(r!=null&&isFinite(r))h=box({tot:'Gesamtmenge',pct:'Anteil',g:'Menge'}[miss],rn(r)+(miss==='pct'?' %':' g'))}}
else if(t==='drei'){const a=V('a'),b=V('b'),c=V('c');if(a&&b!=null&&c!=null)h=box('Das ergibt',rn(b*c/a)+' g')}
else if(t==='vd'){const c1=V('c1'),c2=V('c2'),m2=V('m2');if(c1&&c2!=null&&m2!=null){if(!(c1>c2)||!(c2>0))h='<div class="s">Die Ausgangslösung muss stärker sein als die gewünschte Stärke.</div>';else{const m1=m2*c2/c1;h=box('Ausgangslösung',rn(m1)+' g')+`<div class="s" style="margin-top:8px">Dazu ${rn(m2-m1)} g Wasser, zusammen ${rn(m2)} g. Gerechnet nach Gewicht.</div>`}}}
else{const v=V('v'),d=V('d');if(v!=null){const f=RCHU[NS.RCH.u];const base=v*f[0];const rows=Object.keys(RCHU).filter(u=>RCHU[u][1]===f[1]&&u!==NS.RCH.u).map(u=>[u,base/RCHU[u][0]]);
if(d>0){const o=f[1]==='m'?'v':'m';Object.keys(RCHU).filter(u=>RCHU[u][1]===o).forEach(u=>rows.push([u,(f[1]==='m'?base/d:base*d)/RCHU[u][0]]))}
h=`<div class="card">${rows.map(r=>`<div class="row"><div class="t"><b>${rn(r[1])} ${r[0]}</b></div></div>`).join('')}</div>`+(d>0?'':'<div class="s" style="margin-top:8px">Mit Dichte rechnet die App auch zwischen Gewicht und Volumen.</div>')}}
e.innerHTML=h}
function rchRes(){return NS.rchRes_L2.apply(this,arguments)}

/* ---------- Rechner: Rezept umrechnen ---------- */
const rumBack=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" data-click="RCH_tool_rzBau">‹ Alle Rechner</button>`;
NS.rumBack=rumBack;
function rumD(){const r=NS.rzGet(NS.RCH.rum.id);return r?NS.rzCurV(r).d:null}
function rumPage(){const X=NS.RCH.rum,m=NS.$('#main');const all=NS.rzAll();let h=rumBack+`<div class="rz-t" style="font-size:1.25rem">Rezept umrechnen</div>`;
if(!all.length){m.innerHTML=h+`<div class="card rz-empty"><div class="s" style="font-size:.92rem">Lege zuerst ein Rezept an, dann kannst du es hier umrechnen.</div><div class="btns"><button class="btn" data-click="rzEdit">Rezept anlegen</button></div></div>`;return}
if(!X.id){h+=`<div class="s" style="margin:4px 0 8px">Welches Rezept willst du umrechnen?</div><div class="search"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input value="${NS.esc(X.q)}" placeholder="Rezept suchen" data-input="RCH_rum_q"></div><div id="rumlist" style="margin-top:12px"></div>`;m.innerHTML=h;rumList();return}
const d=rumD(),sum=NS.rzSum(d),vok=NS.rzVolOk(d);if(!d){X.id=null;rumPage();return}
h+=`<div class="card" style="margin-top:10px"><div class="row" data-click="RCH_rum_id"><div class="t"><b class="nm">${NS.esc(d.name)}</b><div class="s">Version ${NS.rzCurV(NS.rzGet(X.id)).n} · ${NS.nf(sum,2)} g</div></div><span class="lnk">Ändern</span></div></div>
<div class="cap" style="margin:18px 0 6px">Wie viel soll es werden?</div><div class="seg"><button class="${X.mode==='ziel'?'on':''}" data-click="RCH_rum_mode">Zielmenge</button><button class="${X.mode==='gef'?'on':''}" data-click="RCH_rum_mode_2">Gefäße</button></div>
${vok?`<div class="seg2" role="group" style="margin-top:10px"><button class="${X.unit==='g'?'on':''}" data-click="RCH_rum_unit">g</button><button class="${X.unit==='ml'?'on':''}" data-click="RCH_rum_unit_2">ml</button></div>`:''}
${X.mode==='ziel'?rumF('ziel','Zielmenge',X.unit):rumF('n','Anzahl Gefäße','')+rumF('fill','Füllmenge je Gefäß',X.unit)+rumF('loss','Verlustzuschlag','%')+'<div class="s">Ein Zuschlag deckt, was im Topf und am Rührer hängen bleibt.</div>'}
<div id="rumres" style="margin-top:16px"></div><div style="height:30px"></div>`;m.innerHTML=h;rumRes()}
const rumF=(k,l,u)=>`<label class="fld"><span>${l}</span><div class="inwu"><input inputmode="decimal" value="${NS.esc(NS.RCH.rum[k])}" data-input="RCH_rum_value" data-input-a0="${k}">${u?`<b>${u}</b>`:''}</div></label>`;
NS.rumF=rumF;
function rumList(){const X=NS.RCH.rum,q=NS.FOLD(X.q||'');const l=NS.rzAll().slice().sort((a,b)=>NS.FOLD(NS.rzCurV(a).d.name)<NS.FOLD(NS.rzCurV(b).d.name)?-1:1).filter(r=>!q||NS.FOLD(NS.rzCurV(r).d.name).includes(q));const e=document.getElementById('rumlist');if(!e)return;
e.innerHTML=l.length?`<div class="card">${l.map(r=>{const v=NS.rzCurV(r);return `<div class="row" data-click="RCH_rum_id_2" data-click-a0="${r.id}"><div class="t"><b class="nm">${NS.esc(v.d.name)}</b><div class="s">Version ${v.n} · ${NS.nf(NS.rzSum(v.d),2)} g${r.demo?' · Testrezept':''}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`}).join('')}</div>`:'<div class="s" style="padding:10px 4px">Nichts gefunden.</div>'}
function rumTarget(){const X=NS.RCH.rum,d=rumD();if(!d)return null;const sum=NS.rzSum(d);if(!(sum>0))return null;const conv=v=>X.unit==='ml'&&NS.rzVolOk(d)?v/NS.rzVolBase(d)*sum:v;
if(X.mode==='ziel'){const v=NS.num(X.ziel);return v>0?{t:conv(v),note:''}:null}
const n=NS.num(X.n),f=NS.num(X.fill),l=NS.num(X.loss)||0;if(!(n>0&&f>0))return null;const base=conv(n*f);return {t:base*(1+l/100),note:`${NS.nf(n,0)} × ${NS.nf(f,2)} ${X.unit} = ${NS.nf(n*f,2)} ${X.unit}`,loss:l?NS.nf(l,1)+' % Zuschlag':''}}
function rumRes(){const e=document.getElementById('rumres');if(!e)return;const d=rumD(),T=rumTarget();if(!T){e.innerHTML='';return}const sum=NS.rzSum(d),k=T.t/sum;const X=NS.RCH.rum;
const ml=X.unit==='ml'&&NS.rzVolOk(d);
let h=`<div class="rz-ban ok"><div class="s">Ansatz</div><b style="font-size:1.4rem">${NS.nf(Math.round(T.t*100)/100,2)} g</b>${ml?`<div class="s">${NS.nf(Math.round(T.t/sum*NS.rzVolBase(d)*10)/10,1)} ml</div>`:''}<div class="s">Faktor × ${NS.nf(Math.round(k*1000)/1000,3)}</div>${T.note?`<div class="s">${T.note}</div>`:''}${T.loss?`<div class="s">${T.loss}</div>`:''}</div>`;
h+=d.phasen.filter(p=>p.z.length).map(p=>`${(p.typ||d.phasen.length>1)?`<div class="cap" style="margin:16px 0 4px">${NS.esc(p.name)}</div>`:'<div style="height:12px"></div>'}<div class="card">${p.z.map(z=>`<div class="row"><div class="t"><b class="nm">${NS.esc(NS.rzName(z)||'Zutat')}</b><div class="s">vorher ${z.g>0?NS.rzG(z.g)+' g':'–'}</div></div><b>${z.g>0?NS.rzG(z.g*k)+' g':''}</b></div>`).join('')}</div>`).join('');
h+=`<div class="btns" style="flex-direction:column"><button class="btn" data-click="rumMix">Mit dieser Menge mischen</button><button class="btn sec" data-click="rumTake">Als neues Rezept übernehmen</button><button class="btn sec" data-click="rumTake_ver">Als neue Version übernehmen</button></div><div class="hint" style="margin-top:8px">Übernehmen öffnet einen Entwurf im Editor. Gespeichert wird erst mit „Speichern“. Beim neuen Rezept bleibt das Original unverändert.</div>`;e.innerHTML=h;try{if(NS.LANG!=='de')NS.trWalk(e)}catch(x){}}
function rumScaled(){const r=NS.rzGet(NS.RCH.rum.id),T=rumTarget();if(!r||!T)return null;const v=NS.rzCurV(r);const d=NS.rzClone(v.d);const k=T.t/NS.rzSum(v.d);d.phasen.forEach(p=>p.z.forEach(z=>{if(z.g>0)z.g=Math.round(z.g*k*1000)/1000}));return {r,v,d,T}}
function rumTake(mode){const s=rumScaled();if(!s)return;const {r,v,d,T}=s;NS.rzPoolFix(d);
if(mode==='new'){d.name=(d.name||'Rezept')+' ('+NS.nf(Math.round(T.t*10)/10,1)+' g)';NS.RE={id:null,base:0,d,dirty:true,photo:''};NS.stack.push(NS.R);NS.R={name:'reze',id:null};NS.draw();NS.toast('Als neues Rezept geöffnet. Prüfe die Mengen und speichere.')}
else{NS.RE={id:r.id,base:v.n,d,dirty:true,photo:r.photo||''};NS.stack.push(NS.R);NS.R={name:'reze',id:r.id};NS.draw();NS.toast('Als neue Version geöffnet. Prüfe die Mengen und speichere.')}}
function rumMix(){const r=NS.rzGet(NS.RCH.rum.id),T=rumTarget();if(!r||!T)return;const v=NS.rzCurV(r);NS.RC={id:r.id,ver:v.n,total:Math.round(T.t*100)/100,anchor:null,unit:'g'};NS.rzMischStart(r.id,v.n)}

/* ---------- Rezeptanalyse ---------- */
function anaKat(z){const i=NS.rzItem(z);let k=(i&&i.kat)||(z.cid&&NS.CM[z.cid]&&NS.CM[z.cid].k)||'';if(!k&&/^(wasser|aqua|dest|h2o|h₂o)/i.test(z.name||''))k='Hydrolat & Wasser';return k||'Ohne Zuordnung'}
function anaList(){const X=NS.RCH.ana,q=NS.FOLD(X.q||'');const l=NS.rzAll().slice().sort((a,b)=>NS.FOLD(NS.rzCurV(a).d.name)<NS.FOLD(NS.rzCurV(b).d.name)?-1:1).filter(r=>!q||NS.FOLD(NS.rzCurV(r).d.name).includes(q));const e=document.getElementById('analist');if(!e)return;
e.innerHTML=l.length?`<div class="card">${l.map(r=>{const v=NS.rzCurV(r);return `<div class="row" data-click="RCH_ana_id" data-click-a0="${r.id}"><div class="t"><b class="nm">${NS.esc(v.d.name)}</b><div class="s">Version ${v.n} · ${NS.nf(NS.rzSum(v.d),2)} g${r.demo?' · Testrezept':''}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`}).join('')}</div>`:'<div class="s" style="padding:10px 4px">Nichts gefunden.</div>'}
function anaBar(l,g,tot,sub){const p=tot>0?g/tot*100:0;return `<div class="row" style="display:block"><div style="display:flex;justify-content:space-between;gap:10px"><b class="nm">${NS.esc(l)}</b><b>${NS.nf(Math.round(p*10)/10,1)} %</b></div><div class="s">${sub?sub+' · ':''}${NS.nf(Math.round(g*100)/100,2)} g</div><div style="height:6px;border-radius:3px;background:var(--line,#0001);margin-top:5px"><div style="height:6px;border-radius:3px;background:var(--acc,#6b8f71);width:${Math.min(100,Math.max(p,p>0?1.5:0))}%"></div></div></div>`}
function anaPage(){const X=NS.RCH.ana,m=NS.$('#main');const all=NS.rzAll();let h=rumBack+`<div class="rz-t" style="font-size:1.25rem">Rezeptanalyse</div>`;
if(!all.length){m.innerHTML=h+`<div class="card rz-empty"><div class="s" style="font-size:.92rem">Lege zuerst ein Rezept an, dann kannst du es hier analysieren.</div><div class="btns"><button class="btn" data-click="rzEdit">Rezept anlegen</button></div></div>`;return}
const r=NS.rzGet(X.id);if(!r){X.id=null;h+=`<div class="s" style="margin:4px 0 8px">Welches Rezept willst du analysieren?</div><div class="search"><span style="padding:0 6px 0 12px;display:flex">${NS.ic('search','var(--sub)',18)}</span><input value="${NS.esc(X.q)}" placeholder="Rezept suchen" data-input="RCH_ana_q"></div><div id="analist" style="margin-top:12px"></div>`;m.innerHTML=h;anaList();try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}return}
const v=NS.rzCurV(r),d=v.d,sum=NS.rzSum(d);
h+=`<div class="card" style="margin-top:10px"><div class="row" data-click="RCH_ana_id_2"><div class="t"><b class="nm">${NS.esc(d.name)}</b><div class="s">Version ${v.n} · ${NS.nf(sum,2)} g</div></div><span class="lnk">Ändern</span></div></div>`;
if(!(sum>0)){m.innerHTML=h+'<div class="s" style="padding:12px 4px">Dieses Rezept hat noch keine Mengen.</div>';return}
const ph=d.phasen.map(p=>({n:p.name||'Phase',g:p.z.reduce((a,z)=>a+(z.g>0?z.g:0),0)})).filter(p=>p.g>0);
const ks={};const zs=[];d.phasen.forEach(p=>p.z.forEach(z=>{if(!(z.g>0))return;const k=anaKat(z);ks[k]=(ks[k]||0)+z.g;zs.push({n:NS.rzName(z)||'Zutat',g:z.g,k})}));
const kl=Object.keys(ks).sort((a,b)=>ks[b]-ks[a]);zs.sort((a,b)=>b.g-a.g);
const gs=a=>a.reduce((t,k)=>t+(ks[k]||0),0);
const tiles=[['Wasser und Hydrolate',['Hydrolat & Wasser']],['Öle, Butter, Wachs',['Pflanzenöl','Butter & Wachs','Ester & Emollient']],['Emulgator',['Emulgator']],['Konservierung',['Konservierung']]];
h+=`<div class="cap" style="margin:18px 0 6px">Auf einen Blick</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${tiles.map(t=>`<div class="card" style="padding:10px 12px"><div class="s">${t[0]}</div><b style="font-size:1.2rem">${NS.nf(Math.round(gs(t[1])/sum*1000)/10,1)} %</b></div>`).join('')}</div>`;
if(ph.length>1)h+=`<div class="cap" style="margin:18px 0 6px">Phasen</div><div class="card">${ph.map(p=>anaBar(p.n,p.g,sum)).join('')}</div>`;
h+=`<div class="cap" style="margin:18px 0 6px">Rohstoffarten</div><div class="card">${kl.map(k=>anaBar(k,ks[k],sum)).join('')}</div>`;
h+=`<div class="cap" style="margin:18px 0 6px">Zutaten nach Anteil</div><div class="card">${zs.map(z=>anaBar(z.n,z.g,sum,z.k)).join('')}</div><div class="hint" style="margin:10px 0 30px">Nur Anzeige, ohne Bewertung. Die Rohstoffarten stammen aus dem Katalog bzw. aus deinem Lager; Zutaten ohne Zuordnung stehen unter „Ohne Zuordnung“. Summe: ${NS.nf(Math.round(sum*100)/100,2)} g.</div>`;
m.innerHTML=h;try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}}
Object.assign(NS.ACTIONS,{
  "rchIn_value":function(event,a){rchIn(a[0],this.value)},
  "RCH_u_rzBau":function(event,a){NS.RCH.u=a[0];NS.rzBau()},
  "RCH_rum_q":function(event,a){NS.RCH.rum.q=this.value;rumList()},
  "RCH_rum_id":function(event,a){NS.RCH.rum.id=null;rumPage()},
  "RCH_rum_mode":function(event,a){NS.RCH.rum.mode='ziel';rumPage()},
  "RCH_rum_mode_2":function(event,a){NS.RCH.rum.mode='gef';rumPage()},
  "RCH_rum_unit":function(event,a){NS.RCH.rum.unit='g';rumPage()},
  "RCH_rum_unit_2":function(event,a){NS.RCH.rum.unit='ml';rumPage()},
  "RCH_rum_value":function(event,a){NS.RCH.rum[a[0]]=this.value;rumRes()},
  "RCH_rum_id_2":function(event,a){NS.RCH.rum.id=a[0];rumPage()},
  "rumMix":function(event,a){rumMix()},
  "rumTake":function(event,a){rumTake('new')},
  "rumTake_ver":function(event,a){rumTake('ver')},
  "RCH_ana_id":function(event,a){NS.RCH.ana.id=a[0];anaPage()},
  "RCH_ana_q":function(event,a){NS.RCH.ana.q=this.value;anaList()},
  "RCH_ana_id_2":function(event,a){NS.RCH.ana.id=null;anaPage()}
});
