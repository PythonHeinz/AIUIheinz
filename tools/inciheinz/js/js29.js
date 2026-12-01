import {NS} from './ns.js';
NS.xIn=xIn;NS.xPage=xPage;NS.rzBau_L2=rzBau_L2;NS.rchOpen_L2=rchOpen_L2;NS.rchRes_L2=rchRes_L2;NS.wasOf=wasOf;NS.wasNum=wasNum;NS.xLines=xLines;NS.xOwn=xOwn;NS.artikel_L8=artikel_L8;NS.saveArt_L6=saveArt_L6;
/* ---------- Rechner: weitere Werkzeuge (Alkohol, Tropfen, Emulgator, Kalkulation, WAS, Spreitwert, HLB, Preisvergleich, Haltbarkeit) ---------- */
NS.RCHG[3]='Öle und Pflege';
const RCX={};
NS.RCX=RCX;
const xg=a=>NS.nf(Math.round(a*100)/100,2),xv=k=>NS.num(NS.RCH.v[k]);
NS.xg=xg;NS.xv=xv;
const xbox=(a,b,c)=>`<div class="rz-ban ok" style="margin-top:8px"><div class="s">${a}</div><b style="font-size:1.4rem">${b}</b>${c?`<div class="s">${c}</div>`:''}</div>`;
NS.xbox=xbox;
const xrow=(a,b)=>`<div class="kv"><span>${a}</span><span><b>${b}</b></span></div>`;
NS.xrow=xrow;
function xIn(k,v){NS.RCH.v[k]=v;NS.rchRes()}
const xF=(k,l,u,ph)=>`<label class="fld"><span>${l}</span><div class="inwu"><input inputmode="decimal" value="${NS.esc(NS.RCH.v[k]!=null?NS.RCH.v[k]:'')}" placeholder="${ph||''}" data-input="xIn_value" data-input-a0="${k}"><b>${u}</b></div></label>`;
NS.xF=xF;
function xPage(){const m=NS.$('#main'),t=NS.RCHT[NS.RCH.tool],X=RCX[NS.RCH.tool];m.innerHTML=`<button class="lnk" style="margin:-4px 0 6px;padding:6px 0" data-click="RCH_tool_rzBau">‹ Alle Rechner</button><div class="rz-t" style="font-size:1.25rem">${t.t}</div><div class="s" style="margin:4px 0 8px">${t.s}</div>${X.pre?X.pre():''}${(X.f||[]).map(a=>xF(a[0],a[1],a[2],a[3])).join('')}${X.hint?`<div class="hint">${X.hint}</div>`:''}<div id="rchres" style="margin-top:14px"></div>`;NS.rchRes();try{if(NS.LANG!=='de')NS.trWalk(m)}catch(x){}}
function rzBau_L2(){if(NS.RCH.tool&&RCX[NS.RCH.tool]){xPage();return}NS.rzBau_L1.apply(this,arguments)}
function rchOpen_L2(k){NS.rchOpen_L1.apply(this,arguments);if(RCX[k]&&RCX[k].def){NS.RCH.v=Object.assign({},RCX[k].def);if(RCX[k].init)RCX[k].init();NS.rzBau()}}
function rchRes_L2(){const e=document.getElementById('rchres');if(e&&RCX[NS.RCH.tool]){let h='';try{h=RCX[NS.RCH.tool].r()||''}catch(x){h=''}e.innerHTML=h;try{if(NS.LANG!=='de')NS.trWalk(e)}catch(x){}return}return NS.rchRes_L1.apply(this,arguments)}
const xdef=(k,o)=>{Object.assign(NS.RCHT[k],o,{plan:0});};
NS.xdef=xdef;

/* Alkohol verdünnen */
RCX.alk={def:{c1:'96',c2:'70',m:'100'},f:[['c1','Stärke des Alkohols','Vol.-%'],['c2','Gewünschte Stärke','Vol.-%'],['m','Gewünschte Gesamtmenge','ml']],hint:'Gerechnet nach Volumen mit Ethanol (Dichte 0,789 g/ml). Beim Mischen schrumpft das Volumen etwas.',
r(){const c1=xv('c1'),c2=xv('c2'),m=xv('m');if(!(c1>0&&c2>0&&m>0))return'';if(!(c1>c2))return'<div class="s">Der Alkohol muss stärker sein als die gewünschte Stärke.</div>';const a=m*c2/c1,w=m-a;return xbox('Alkohol',xg(a)+' ml',xg(a*0.789)+' g')+`<div class="card" style="margin-top:8px">${xrow('Wasser, auf die Gesamtmenge auffüllen','ca. '+xg(w)+' ml')}${xrow('Gesamtmenge',xg(m)+' ml')}</div><div class="s" style="margin-top:8px">Erst den Alkohol abmessen, dann mit Wasser bis zur Gesamtmenge auffüllen.</div>`}};
xdef('alk',{s:'Vol.-%, zum Beispiel 96 % auf 70 %'});
/* Tropfen und Gramm */
RCX.trp={def:{tg:'0.05',d:'0.9'},f:[['n','Tropfen','Stück'],['tg','Größe eines Tropfens','ml'],['d','Dichte des Rohstoffs','g/ml'],['tot','Produktmenge','g'],['pct','Gewünschter Anteil','%']],hint:'Die Tropfengröße hängt von der Flasche ab. Wiege zum Beispiel 20 Tropfen und teile durch 20. Gib nur an, was du wissen willst.',
r(){const n=xv('n'),tg=xv('tg'),d=xv('d'),tot=xv('tot'),pct=xv('pct');if(!(tg>0&&d>0))return'';const gd=tg*d;let h='';if(n>0){const g=n*gd;h+=xbox(NS.nf(n,0)+' Tropfen',xg(g)+' g',xg(n*tg)+' ml');if(tot>0)h+=`<div class="card" style="margin-top:8px">${xrow('Anteil im Produkt',xg(g/tot*100)+' %')}</div>`}if(tot>0&&pct>0){const dr=tot*pct/100/gd;h+=xbox('Für '+xg(pct)+' % in '+xg(tot)+' g',NS.nf(Math.round(dr*10)/10,1)+' Tropfen',xg(tot*pct/100)+' g')}return h}};
xdef('trp',{s:'Duftstoffe und Wirkstoffe zwischen Tropfen und Gramm umrechnen'});
/* Emulgatorrechner */
RCX.emu={def:{tot:'100',fp:'25',ep:'20'},f:[['tot','Gesamtmenge','g'],['fp','Fettphase mit Emulgator','%'],['ep','Emulgator, bezogen auf die Fettphase','%']],hint:'Der Einsatzbereich steht im Datenblatt deines Emulgators. Der Rechner prüft ihn nicht.',
r(){const tot=xv('tot'),fp=xv('fp'),ep=xv('ep');if(!(tot>0&&fp>0&&fp<100&&ep>=0&&ep<=100))return'';const fat=tot*fp/100,em=fat*ep/100;return xbox('Wasserphase',xg(tot-fat)+' g')+`<div class="card" style="margin-top:8px">${xrow('Fettphase gesamt',xg(fat)+' g')}${xrow('davon Emulgator',xg(em)+' g')}${xrow('davon Öle, Fette, Wachse',xg(fat-em)+' g')}${xrow('Emulgator an der Gesamtmenge',xg(em/tot*100)+' %')}</div>`}};
xdef('emu',{s:'Fettphasenanteil und Emulgator-% ergeben die Mengen'});
/* HLB-Mischung */
RCX.hlb={def:{},f:[['h1','HLB des ersten Emulgators','HLB'],['h2','HLB des zweiten Emulgators','HLB'],['ht','Ziel-HLB','HLB'],['m','Menge Emulgator gesamt','g']],hint:'Die beiden Emulgatoren werden so gemischt, dass die Mischung den Ziel-HLB erreicht. Den benötigten HLB der Fettphase liefert dein Datenblatt oder deine Quelle.',
r(){const a=xv('h1'),b=xv('h2'),t=xv('ht'),m=xv('m');if(a==null||b==null||t==null)return'';if(a===b)return'<div class="s">Die beiden HLB-Werte müssen verschieden sein.</div>';const x=(t-b)/(a-b);if(x<0||x>1)return'<div class="s">Der Ziel-HLB liegt außerhalb der beiden HLB-Werte. Mit diesen zwei Emulgatoren ist er nicht erreichbar.</div>';let h=xbox('Anteil des ersten Emulgators',xg(x*100)+' %','zweiter Emulgator '+xg((1-x)*100)+' %');if(m>0)h+=`<div class="card" style="margin-top:8px">${xrow('Erster Emulgator',xg(m*x)+' g')}${xrow('Zweiter Emulgator',xg(m*(1-x))+' g')}</div>`;return h}};
NS.RCHT.hlb={g:1,ic:'flask',t:'HLB-Mischung',s:'Zwei Emulgatoren mischen, bis der Ziel-HLB erreicht ist',d:'',rez:0};
/* Preisvergleich */
RCX.prv={def:{},f:[['pa','Angebot A: Preis','€'],['ma','Angebot A: Menge','g'],['pb','Angebot B: Preis','€'],['mb','Angebot B: Menge','g']],hint:'Gerechnet in Gramm. Für Milliliter kannst du die Dichte vorher mit dem Einheitenrechner umrechnen.',
r(){const a=xv('pa')/xv('ma'),b=xv('pb')/xv('mb');const ok=x=>isFinite(x)&&x>0;let h='';if(ok(a))h+=`<div class="card" style="margin-top:8px">${xrow('Angebot A je 100 g',xg(a*100)+' €')}${xrow('Angebot A je kg',xg(a*1000)+' €')}</div>`;if(ok(b))h+=`<div class="card" style="margin-top:8px">${xrow('Angebot B je 100 g',xg(b*100)+' €')}${xrow('Angebot B je kg',xg(b*1000)+' €')}</div>`;if(ok(a)&&ok(b)){const d=Math.abs(a-b)/Math.max(a,b)*100;h+=a===b?'<div class="s" style="margin-top:8px">Beide kosten gleich viel.</div>':xbox(a<b?'Angebot A ist günstiger':'Angebot B ist günstiger','um '+xg(d)+' %')}return h}};
NS.RCHT.prv={g:0,ic:'calc',t:'Preisvergleich',s:'Zwei Angebote auf Preis je 100 g und je kg bringen'};
/* Haltbarkeit */
RCX.mhd={def:{mo:'6'},pre(){return `<label class="fld"><span>Hergestellt am</span><input type="date" value="${NS.esc(NS.RCH.v.dt||'')}" data-input="xIn_dt_value"></label>`},f:[['mo','Haltbar für','Monate']],hint:'Die Monate legst du selbst fest, zum Beispiel nach Konservierung und Verpackung. Der Rechner gibt keine Zusicherung.',
r(){const dt=NS.RCH.v.dt,mo=xv('mo');if(!dt||!(mo>=0))return'';const p=dt.split('-').map(Number);if(p.length<3||!p[0])return'';const d=new Date(p[0],p[1]-1+Math.floor(mo),1);d.setDate(Math.min(p[2],new Date(d.getFullYear(),d.getMonth()+1,0).getDate()));const rest=mo-Math.floor(mo);if(rest>0)d.setDate(d.getDate()+Math.round(rest*30.4));const f=x=>String(x).padStart(2,'0');return xbox('Mindestens haltbar bis',f(d.getDate())+'.'+f(d.getMonth()+1)+'.'+d.getFullYear())}};
NS.RCHT.mhd={g:1,ic:'checklist',t:'Haltbarkeit berechnen',s:'Aus Herstelldatum und Monaten das Datum für das Etikett'};
/* Kalkulation */
RCX.kal={def:{n:'',pk:'',et:'',mk:''},pre(){const l=NS.rzAll();return `<label class="fld"><span>Rezept</span><select data-change="RCH_v_rid"><option value="">Rezept wählen</option>${l.map(r=>`<option value="${r.id}"${NS.RCH.v.rid===r.id?' selected':''}>${NS.esc(NS.rzCurV(r).d.name||'Rezept')}</option>`).join('')}</select></label>`},
f:[['tot','Chargenmenge','g','wie im Rezept'],['n','Anzahl Gefäße','Stück'],['pk','Gefäß, Preis je Stück','€'],['et','Etikett und Verpackung, je Stück','€'],['mk','Aufschlag auf die Kosten','%']],hint:'Die Rohstoffkosten kommen aus deinen günstigsten Einkaufspreisen. Zutaten ohne Preis oder ohne Dichte werden nicht eingerechnet.',
r(){const r=NS.rzGet(NS.RCH.v.rid);if(!r)return'<div class="s">Wähle ein Rezept.</div>';const d=NS.rzCurV(r).d,sum=NS.rzSum(d),tot=xv('tot')>0?xv('tot'):sum;if(!(tot>0))return'<div class="s">Das Rezept hat noch keine Mengen.</div>';const c=NS.rzCheck(d,tot),co=NS.rzCost(c.rows),n=xv('n')||0,pk=(xv('pk')||0)+(xv('et')||0),pack=n*pk,all=co.c+pack,mk=xv('mk')||0;
let h=xbox('Kosten je Charge',NS.eur(all),'Rohstoffe '+NS.eur(co.c)+(pack?' · Verpackung '+NS.eur(pack):''))+`<div class="card" style="margin-top:8px">${xrow('Kosten je 100 g',NS.eur(all/tot*100))}${n>0?xrow('Kosten je Gefäß',NS.eur(all/n)):''}${mk>0?xrow('Preis mit Aufschlag, je 100 g',NS.eur(all*(1+mk/100)/tot*100)):''}${mk>0&&n>0?xrow('Preis mit Aufschlag, je Gefäß',NS.eur(all*(1+mk/100)/n)):''}</div>`;if(co.n)h+=`<div class="s" style="margin-top:8px">${co.n} Zutat${co.n>1?'en':''} ohne Preis nicht eingerechnet.</div>`;return h}};
xdef('kal',{s:'Kosten je Charge und je 100 g, mit Verpackung'});
/* WAS-Gehalt: eigener Wert am Artikel (i.was) vor Katalogwert (was); mehrere Lieferformen im Katalogtext zählen nicht als Zahl */
function wasOf(i){const c=(i&&i.cid&&NS.CM[i.cid])||{};const own=i&&i.was!=null&&String(i.was).trim()!==''?String(i.was).trim():'';const cv=c.was?String(c.was):'';return {v:own||cv,src:own?'own':cv?'cat':'',cat:cv,multi:!own&&/Pulver|Lösung|bzw\.|\//.test(cv)}}
function wasNum(i){const w=wasOf(i);if(w.multi||w.v==='')return 0;return NS.fettNum(String(w.v).replace(/%/g,''))}
/* Tensidrechner (WAS) und Spreitwert: Zeilen aus dem Lager mit eigenem Wert am Artikel */
function xLines(key,field,cats,unit,lbl){const PH=i=>field==='was'?(wasOf(i).cat||unit):unit;const L=NS.RCH[key]=NS.RCH[key]||[];const opts=NS.S.items.filter(i=>cats.includes(i.kat)&&!L.some(z=>z.id===i.id)).sort((a,b)=>a.name.localeCompare(b.name,'de'));
return `<div class="cap" style="margin:12px 0 4px">${lbl}</div>`+L.map((z,n)=>{const i=NS.getI(z.id);if(!i)return'';return `<div class="row" style="padding:6px 2px;cursor:default;align-items:center"><div class="t"><b>${NS.esc(i.name)}</b></div><input style="width:64px;text-align:right" inputmode="decimal" aria-label="${unit}" value="${NS.esc(i[field]!=null?String(i[field]):'')}" placeholder="${NS.esc(PH(i))}" data-input="xOwn_value" data-input-a0="${i.id}" data-input-a1="${field}"><span class="s" style="margin:0 4px 0 2px">${unit}</span><input style="width:56px;text-align:right" inputmode="decimal" aria-label="Anteil" value="${NS.esc(z.p||'')}" placeholder="%" data-input="RCH_p_value" data-input-a0="${key}" data-input-a1="${n}"><span class="s" style="margin:0 6px 0 2px">%</span><button class="ib" data-click="RCH_splice_rzBau" data-click-a0="${key}" data-click-a1="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`}).join('')+`<select data-change="value_RCH_push" data-change-a0="${key}" style="margin:8px 0;width:100%"><option value="">+ Aus dem Lager hinzufügen</option>${opts.map(i=>`<option value="${i.id}">${NS.esc(i.name)}</option>`).join('')}</select>`}
function xOwn(id,f,v){const i=NS.getI(id);if(!i)return;const n=NS.num(v);i[f]=String(v).trim()===''?'':(f==='was'?String(v).trim():n);try{NS.save()}catch(x){}NS.rchRes()}
RCX.was={def:{tot:'100',t:'12'},f:[['tot','Gesamtmenge','g'],['t','Ziel-WAS im Produkt','%']],pre:()=>'',init(){NS.RCH.was=NS.RCH.was||[]},
hint:'WAS ist die waschaktive Substanz. Den WAS-Gehalt jedes Tensids bringt der Katalog mit, wenn er bekannt ist (grau in der Zeile). Du kannst ihn in der Zeile mit deinem Datenblattwert überschreiben. Er wird am Artikel gespeichert. Der Anteil ist der Anteil des Tensids an der gesamten WAS.',
r(){const L=NS.RCH.was||[],tot=xv('tot'),t=xv('t');const rows=L.map(z=>({i:NS.getI(z.id),p:NS.num(z.p)||0})).filter(o=>o.i);const sp=rows.reduce((a,o)=>a+o.p,0);if(!(tot>0&&t>0)||!rows.length)return'<div class="s">Wähle Tenside, trage WAS-Gehalt und Anteil ein.</div>';const was=tot*t/100;let sum=0,miss=[];const lines=rows.map(o=>{const w=wasNum(o.i);if(!(w>0)){miss.push(o.i.name);return''}const g=was*(sp?o.p/sp:1/rows.length)/(w/100);sum+=g;return xrow(NS.esc(o.i.name),xg(g)+' g')}).join('');
return (miss.length?`<div class="s">Für ${NS.esc(miss.join(', '))} fehlt der WAS-Gehalt oder er gilt für mehrere Lieferformen. Trage den Wert deiner Ware in der Zeile ein.</div>`:'')+`<div class="card" style="margin-top:8px">${lines}</div>`+(sum>tot?`<div class="s" style="margin-top:8px">Die Tenside wiegen zusammen mehr als die Gesamtmenge. Senke das Ziel-WAS oder wähle konzentriertere Tenside.</div>`:xbox('Wasserphase und Rest',xg(tot-sum)+' g','Tenside zusammen '+xg(sum)+' g'))+(sp&&Math.abs(sp-100)>0.05?'<div class="s" style="margin-top:8px">Die Anteile ergeben '+xg(sp)+' %, die App rechnet auf 100 % um.</div>':'')}};
{const p0=RCX.was.pre;RCX.was.pre=()=>xLines('was','was',['Tensid'],'% WAS','Tenside')}
xdef('was',{s:'Ziel-WAS, Tenside aus deinem Lager, Mengen und Wasserphase'});
RCX.spr={def:{lo:'500',hi:'1000'},init(){NS.RCH.spr=NS.RCH.spr||[]},pre:()=>xLines('spr','spr',['Pflanzenöl','Butter & Wachs','Ester & Emollient'],'mm²','Öle und Ester'),f:[['lo','Grenze niedrig/mittel','mm²'],['hi','Grenze mittel/hoch','mm²']],
hint:'Den Spreitwert jedes Öls trägst du selbst ein (Angabe in mm² nach 10 Minuten aus deiner Quelle). Er wird am Artikel gespeichert. Die Grenzen unterscheiden sich je Quelle, darum kannst du sie ändern.',
r(){const L=NS.RCH.spr||[],lo=xv('lo'),hi=xv('hi');const rows=L.map(z=>({i:NS.getI(z.id),p:NS.num(z.p)||0})).filter(o=>o.i&&NS.num(o.i.spr)>0&&o.p>0);if(!rows.length)return'<div class="s">Wähle Öle und trage Spreitwert und Anteil ein.</div>';const sp=rows.reduce((a,o)=>a+o.p,0);const cl={n:0,m:0,h:0};let w=0;rows.forEach(o=>{const v=NS.num(o.i.spr),q=o.p/sp;w+=q*v;(v<lo?cl.n+=q:v<=hi?cl.m+=q:cl.h+=q)});
const bar=(l,x)=>xrow(l,xg(x*100)+' %');return xbox('Mittlerer Spreitwert',xg(w)+' mm²')+`<div class="card" style="margin-top:8px">${bar('Niedrigspreitend',cl.n)}${bar('Mittelspreitend',cl.m)}${bar('Hochspreitend',cl.h)}</div>`+(rows.length<L.length?'<div class="s" style="margin-top:8px">Öle ohne Spreitwert oder ohne Anteil sind nicht eingerechnet.</div>':'')}};
xdef('spr',{s:'Verteilung von hoch-, mittel- und niedrigspreitenden Ölen'});
Object.assign(NS.RCHT.spr,{g:3});

/* Artikelseite: Tensidwerte (WAS, Tensidklasse) als einklappbares Menü am Seitenende */
function artikel_L8(i){NS.artikel_L7.apply(this,arguments);const m=document.getElementById('main');if(!m||!i)return;const c=(i.cid&&NS.CM[i.cid])||{},w=wasOf(i),tk=i.tkl!=null&&String(i.tkl).trim()!==''?String(i.tkl).trim():(c.tensidklasse||'');
if(!(i.kat==='Tensid'||w.v||tk))return;const ed=!!NS.R.edit,tag=w.src==='own'?' <span class="s">· eigener Wert</span>':'';
const body=ed?`<label class="fld"><span>WAS-Gehalt (%)</span><input id="f_was" value="${NS.esc(i.was!=null?String(i.was):'')}" placeholder="${NS.esc(w.cat||'z. B. 30')}"></label><label class="fld"><span>Tensidklasse</span><input id="f_tkl" value="${NS.esc(i.tkl||'')}" placeholder="${NS.esc(c.tensidklasse||'z. B. anionisch')}"></label><div class="hint">WAS ist die waschaktive Substanz. Leer lassen heißt: Richtwert aus dem Katalog. Der Tensidrechner nutzt den WAS-Gehalt.</div>`
:(w.v||tk?`${w.v?`<div class="kv"><span>WAS-Gehalt</span><span>${NS.esc(/%/.test(String(w.v))?String(w.v):String(w.v)+' %')}${tag}</span></div>`:''}${tk?`<div class="kv"><span>Tensidklasse</span><span>${NS.esc(tk)}</span></div>`:''}${w.multi?'<div class="s">Der Katalog nennt mehrere Lieferformen. Trage beim Bearbeiten den Wert deiner Ware ein.</div>':w.src==='cat'?'<div class="s">Richtwerte aus dem Katalog, ungeprüft</div>':''}`:'<div class="s">Noch keine Werte. Du kannst sie beim Bearbeiten eintragen.</div>');
const ds=[...m.querySelectorAll(':scope > details.acc')];const last=ds[ds.length-1];if(last)last.insertAdjacentHTML('afterend',`<details class="acc"><summary>Tensidwerte <small>WAS, Klasse</small></summary><div class="in">${body}</div></details>`)}
function saveArt_L6(id){const i=NS.getI(id);if(i&&document.getElementById('f_name')&&NS.val('f_name').trim()){const a=document.getElementById('f_was'),b=document.getElementById('f_tkl');if(a)i.was=a.value.trim();if(b)i.tkl=b.value.trim()}return NS.saveArt_L5.apply(this,arguments)}
Object.assign(NS.ACTIONS,{
  "xIn_value":function(event,a){xIn(a[0],this.value)},
  "xIn_dt_value":function(event,a){xIn('dt',this.value)},
  "RCH_v_rid":function(event,a){NS.RCH.v.rid=this.value;NS.RCH.v.tot='';NS.rzBau()},
  "xOwn_value":function(event,a){xOwn(a[0],a[1],this.value)},
  "RCH_p_value":function(event,a){NS.RCH[a[0]][NS.V(a[1])].p=this.value;NS.rchRes()},
  "RCH_splice_rzBau":function(event,a){NS.RCH[a[0]].splice(NS.V(a[1]),1);NS.rzBau()},
  "value_RCH_push":function(event,a){if(this.value){NS.RCH[a[0]].push({id:this.value,p:''});NS.rzBau()}}
});
