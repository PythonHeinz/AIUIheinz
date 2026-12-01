import {NS} from './ns.js';
NS.hubPfad=hubPfad;NS.hubRueckweg=hubRueckweg;
NS.idb=idb;NS.load_L1=load_L1;NS.load=load;NS.save_L1=save_L1;NS.save=save;NS.normI=normI;NS.fmt_L1=fmt_L1;NS.fmt=fmt;NS.allUnits=allUnits;NS.per=per;NS.mk_L1=mk_L1;NS.mk=mk;NS.seed_L1=seed_L1;NS.seed=seed;NS.go_L1=go_L1;NS.go=go;NS.tab_L1=tab_L1;NS.tab=tab;NS.back_L1=back_L1;NS.back=back;NS.toast=toast;NS.header_L1=header_L1;NS.header=header;NS.navb=navb;NS.draw_L1=draw_L1;NS.draw=draw;NS.openSheet_L1=openSheet_L1;NS.openSheet=openSheet;NS.closeSheet_L1=closeSheet_L1;NS.closeSheet=closeSheet;NS.closePick_L1=closePick_L1;NS.closePick=closePick;NS.pick_L1=pick_L1;NS.pick=pick;NS.doPick=doPick;NS.inits=inits;NS.score=score;NS.fields_L1=fields_L1;NS.fields=fields;NS.match=match;NS.lager_L1=lager_L1;NS.lager=lager;NS.viewCols=viewCols;NS.pickGap_L1=pickGap_L1;NS.pickGap=pickGap;NS.sheetCols_L1=sheetCols_L1;NS.sheetCols=sheetCols;NS.saveCols=saveCols;NS.sortList=sortList;NS.setSort=setSort;NS.pickCatFilter=pickCatFilter;NS.pickSort_L1=pickSort_L1;NS.pickSort=pickSort;NS.statusIcons=statusIcons;NS.syncQ=syncQ;NS.lbody_L1=lbody_L1;NS.lbody=lbody;NS.check_L1=check_L1;NS.check=check;NS.ckList_L1=ckList_L1;NS.ckList=ckList;NS.toggleCat_L1=toggleCat_L1;NS.toggleCat=toggleCat;NS.artikel_L1=artikel_L1;NS.artikel=artikel;NS.dirty_L1=dirty_L1;NS.dirty=dirty;NS.cancelEdit=cancelEdit;NS.pickKat=pickKat;NS.pickForm=pickForm;NS.saveArt_L1=saveArt_L1;NS.saveArt=saveArt;NS.used_L1=used_L1;NS.used=used;NS.parseInci=parseInci;NS.sheetPaste=sheetPaste;NS.sheetMenge=sheetMenge;NS.saveMenge_L1=saveMenge_L1;NS.saveMenge=saveMenge;NS.pickOrt=pickOrt;NS.sheetVessel=sheetVessel;NS.saveVessel_L1=saveVessel_L1;NS.saveVessel=saveVessel;NS.saveFill_L1=saveFill_L1;NS.saveFill=saveFill;NS.delVessel_L1=delVessel_L1;NS.delVessel=delVessel;NS.sheetBezug0=sheetBezug0;NS.saveBezug_L1=saveBezug_L1;NS.saveBezug=saveBezug;NS.sheetShop_L1=sheetShop_L1;NS.sheetShop=sheetShop;NS.saveShop_L1=saveShop_L1;NS.saveShop=saveShop;NS.sheetDel=sheetDel;NS.doDel_L1=doDel_L1;NS.doDel=doDel;NS.einkauf=einkauf;NS.sugAmount=sugAmount;NS.sheetSug=sheetSug;NS.addSelected=addSelected;NS.addSuggest=addSuggest;NS.setLief=setLief;NS.delShop_L1=delShop_L1;NS.delShop=delShop;NS.sheetLief=sheetLief;NS.sheetAddShop=sheetAddShop;NS.sheetBought=sheetBought;NS.doBought_L1=doBought_L1;NS.doBought=doBought;NS.exportText=exportText;NS.sheetExport_L1=sheetExport_L1;NS.sheetExport=sheetExport;NS.showExport=showExport;NS.cp=cp;NS.prep=prep;NS.trStr=trStr;NS.trWalk=trWalk;NS.trNode=trNode;NS.startI18n=startI18n;NS.setLang_L1=setLang_L1;NS.setLang=setLang;NS.pickLang=pickLang;NS.sheetNeu_L1=sheetNeu_L1;NS.sheetNeu=sheetNeu;NS.hits=hits;NS.pickHit=pickHit;NS.saveNeu_L1=saveNeu_L1;NS.saveNeu=saveNeu;NS.sheetMehr_L1=sheetMehr_L1;NS.sheetMehr=sheetMehr;NS.doExportOld=doExportOld;NS.doImportOld=doImportOld;NS.sheetSettings_L1=sheetSettings_L1;NS.sheetSettings=sheetSettings;NS.addOrt=addOrt;NS.delOrt=delOrt;NS.sheetClear=sheetClear;NS.sheetInfo=sheetInfo;NS.scan=scan;

const uid=()=>Math.random().toString(36).slice(2,9);
NS.uid=uid;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};
NS.today=today;const pdt=d=>new Date(String(d).length===10?d+'T12:00:00':d);
NS.pdt=pdt;
const dde=d=>d?pdt(d).toLocaleDateString(NS.LOC):'–';
NS.dde=dde;
/* ---------- Speicher ---------- */
NS.S={items:[],shop:[],lief:{},seeded:false};
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('inciheinz-proto',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function load_L1(){try{const d=await idb();const v=await new Promise(r=>{const q=d.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});if(v)NS.S=await NS.sp56Pick(v)}catch(e){try{const v=JSON.parse(localStorage.getItem('inciheinz')||'null');if(v)NS.S=v}catch(_){}}
if(NS.S.ui){NS.Q.sort=NS.S.ui.sort||'name';NS.Q.dir=NS.S.ui.dir||1;if(COLS[NS.Q.sort])NS.Q.xcol=NS.Q.sort}NS.LANG=NS.S.lang||'de';NS.LOC=NS.locOf(NS.LANG);NS.S.items=(NS.S.items||[]).map(normI);NS.S.shop=NS.S.shop||[];NS.S.lief=NS.S.lief||{};NS.adoptLief();NS.loadCatX();if(!NS.S.orte)NS.S.orte=['Regal','Schrank','Schublade','Kühlschrank']}
function load(){return NS.load_L3.apply(this,arguments)}
async function save_L1(){try{NS.stampAll()}catch(_){}try{const d=await idb();{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(NS.S,'state');tx.onerror=tx.onabort=()=>toast('Speichern fehlgeschlagen. Bitte eine Sicherung erstellen.')}}catch(e){try{localStorage.setItem('inciheinz',JSON.stringify(NS.S))}catch(_){toast('Speichern nicht möglich. Bitte eine Sicherung erstellen.')}}}
function save(){return NS.save_L2.apply(this,arguments)}
function normI(i){const b={dens:0,neu:'',chg:'',h:'',ean:'',foto:'',gedr:'',unk:false,verw:'',beschr:'',notiz:'',quelle:'',form:'',ordered:'',min:0,mhd:'',vessels:[],bezug:[],total:0};for(const k in b)if(i[k]==null)i[k]=b[k];
i.vessels=i.vessels.map((v,n)=>v.typ?v:{id:v.id,typ:'glas',nr:n+1,cap:v.amount,amount:v.amount,ort:v.ort||''});return i}
/* ---------- Einheiten ---------- */
function fmt_L1(b,k){b=+b||0;if(NS.S.expert&&NS.S.imp){const r=NS.fmtImp(b,k);if(r)return r}if(k==='w'){if(b>0&&b<1)return NS.nf(b*1000)+' mg';return b>=1000?NS.nf(b/1000)+' kg':NS.nf(b)+' g'}
if(k==='v')return b>=1000?NS.nf(b/1000)+' l':NS.nf(b)+' ml';
if(k==='l')return b>=10?NS.nf(b/10)+' cm':NS.nf(b)+' mm';if(k==='d')return NS.nf(b)+' Tropfen';return NS.nf(b)+' Stück'}
function fmt(){return NS.fmt_L2.apply(this,arguments)}
const unitsOf=k=>Object.keys(NS.U).filter(u=>NS.U[u].k===k&&(NS.S.expert||!NS.EXPU[u]));
NS.unitsOf=unitsOf;
const defUnit=k=>NS.BASE[k];
NS.defUnit=defUnit;
const pickU=(b,k)=>NS.S.expert&&NS.S.imp&&NS.IMPK[k]?NS.impU(b,k):k==='w'&&b>=1000?'kg':k==='v'&&b>=1000?'l':NS.BASE[k];
NS.pickU=pickU;
function allUnits(sel){return NS.GROUPS.map(g=>`<optgroup label="${g[0]}">${g[1].filter(u=>NS.S.expert||!NS.EXPU[u]||u===sel).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('')}</optgroup>`).join('')}
const unitSel=(k,sel)=>unitsOf(k).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('');
NS.unitSel=unitSel;
function per(b){const ub=b.preis/b.menge,k=b.kind;if(k==='w'||k==='v')return {v:ub*100,t:NS.eur(ub*100),u:'je 100 '+NS.BASE[k]};if(k==='l')return {v:ub*1000,t:NS.eur(ub*1000),u:'je m'};return {v:ub,t:NS.eur(ub),u:'je '+NS.BASE[k]}}
const priceTxt=b=>{const p=per(b);return {v:p.v,t:p.t+' / '+p.u.replace('je ','')}};
NS.priceTxt=priceTxt;
/* ---------- Seed ---------- */
function mk_L1(c,o){return normI(Object.assign({neu:today(),id:uid(),cid:c?c.id:null,name:c?c.n:'',inci:c?c.i:'',ist:c?c.s:'eigen',kat:c?c.k:'Eigene',hint:c?c.h:'',kind:c?(c.u==='ml'?'v':'w'):'w'},o))}
function mk(){return NS.mk_L2.apply(this,arguments)}
const find=n=>NS.CAT.find(c=>c.n===n);
NS.find=find;
function seed_L1(){const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const B=(l,nr,p,m,kind)=>({id:uid(),lief:l,nr,preis:p,menge:m,kind,datum:today()});
const V=(typ,nr,cap,amount,ort)=>({id:uid(),typ,nr,cap,amount,ort:ort||'Regal'});
const list=[];
list.push(NS.mk(null,{name:'Sheabutter Bio',inci:'Butyrospermum Parkii Butter',ist:'geprüft',kat:'Butter & Wachs',form:'fest',total:773,min:200,mhd:d(300),ordered:d(-40),verw:'Körperbutter, Lippenpflege, Basis für Cremes',vessels:[V('dose',1,250,200)],bezug:[B('Dragon Spice','[Nr.]',9.9,500,'w'),B('Spinnrad','[Nr.]',11.5,500,'w')]}));
const add=(n,o)=>{const c=find(n);if(c)list.push(NS.mk(c,o))};
add('Jojobaöl BIO kalt gepresst',{total:60,min:100,mhd:d(14),ordered:d(-10),verw:'Massageöl, Gesichtsöl, Haaröl',vessels:[V('flasche',1,100,60)],bezug:[B('Dragon Spice','[Nr.]',8.5,100,'v'),B('Spinnrad','[Nr.]',7.9,100,'v')]});
add('Lavendelöl bulgarisch BIO',{total:25,min:10,mhd:d(120),ordered:d(-90),verw:'Duftzusatz für Badesalz und Raumspray',vessels:[V('tropfer',1,10,10),V('tropfer',2,10,10)],bezug:[B('Dragon Spice','[Nr.]',6.4,10,'v')]});
add('Zitronensäure',{total:480,min:200,mhd:d(500),ordered:d(-200),verw:'pH-Regulierung',vessels:[V('beutel',1,500,480)],bezug:[B('Dragon Spice','[Nr.]',3.5,500,'w'),B('Spinnrad','[Nr.]',4.2,500,'w')]});
add('Kokosöl',{total:350,min:100,mhd:d(20),ordered:d(-25),verw:'Basis für Lippenpflege, Massageöl-Mischungen',vessels:[V('glas',1,500,350)],bezug:[B('Spinnrad','[Nr.]',5.9,250,'v')]});
add('Bienenwachs',{total:80,min:100,mhd:d(700),ordered:d(-120),verw:'Konsistenzgeber für Salben',bezug:[B('Dragon Spice','[Nr.]',4.9,100,'w')]});
add('Mandelöl',{total:500,min:100,mhd:d(200),ordered:d(-60),verw:'Massageöl-Basis',vessels:[V('flasche',1,500,500)],bezug:[B('Spinnrad','[Nr.]',6.5,250,'v')]});
add('Xanthan',{total:90,min:50,mhd:d(400),ordered:d(-15),bezug:[B('Dragon Spice','[Nr.]',3.2,100,'w')]});
NS.S.items=list;NS.S.lief={'Dragon Spice':{frei:50,versand:5.9},'Spinnrad':{frei:60,versand:4.9}};NS.S.orte=['Regal','Schrank','Schublade','Kühlschrank'];
const jb=NS.S.items.find(i=>i.name==='Jojobaöl BIO kalt gepresst');if(jb)NS.S.shop.push({id:uid(),item:jb.id,menge:200,lief:'Spinnrad'});
const bw=NS.S.items.find(i=>i.name==='Bienenwachs');if(bw)NS.S.shop.push({id:uid(),item:bw.id,menge:200,lief:'Dragon Spice'});
NS.S.seeded=true}
function seed(){return NS.seed_L2.apply(this,arguments)}
/* ---------- Ableitungen ---------- */
const vsum=i=>i.vessels.reduce((a,v)=>a+v.amount,0);
NS.vsum=vsum;
const soon=i=>{if(!i.mhd)return false;return (new Date(i.mhd)-new Date())/864e5<=30};
NS.soon=soon;
const low=i=>i.unk?false:(i.total<=0||(i.min>0&&i.total<=i.min));
NS.low=low;
const getI=id=>NS.S.items.find(i=>i.id===id);
NS.getI=getI;
const tiers=i=>{const m={};i.bezug.slice().sort((a,b)=>a.datum<b.datum?-1:a.datum>b.datum?1:0).forEach(x=>{m[x.lief+'|'+(x.nr||'')+'|'+Math.round(x.menge*1000)]=x});return Object.values(m)};
NS.tiers=tiers;
const cheapest=i=>{let b=null;tiers(i).filter(x=>x.kind===i.kind).forEach(x=>{const p=per(x).v;if(!b||p<b.p)b={p,x}});return b};
NS.cheapest=cheapest;
const vname=v=>NS.VT[v.typ].n+' #'+v.nr;
NS.vname=vname;
/* ---------- Navigation ---------- */
NS.R={name:'lager',id:null},NS.stack=[],NS.Q={q:'',seg:0,cat:'',view:'uebersicht',sort:'name',dir:1,gap:''},NS.E={mode:'liste'};
function go_L1(name,id){NS.stack.push(NS.R);NS.R={name,id:id||null,edit:false};draw()}
function go(){return NS.go_L2.apply(this,arguments)}
function tab_L1(name){NS.stack=[];NS.R={name,id:null};if(name==='lager'){NS.Q.q='';NS.Q.seg=0;NS.Q.cat='';NS.Q.view='uebersicht'}draw()}
function tab(){return NS.tab_L3.apply(this,arguments)}
function back_L1(){NS.R=NS.stack.pop()||{name:'lager',id:null};draw()}
function back(){return NS.back_L4.apply(this,arguments)}
function toast(t){NS.TOASTED=1;const e=NS.$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',1800)}
function header_L1(sub,bk){return `<header>${bk?`<button class="ib" data-click="back" aria-label="Zurück">${NS.ic('back')}</button>`:'<div style="width:44px"></div>'}<div class="logo"><div class="ring">${NS.ic('drop','var(--pri)',17)}</div><div><b>INCI<span>heinz</span></b><small>${sub}</small></div></div><div style="width:44px"></div></header>`}
function header(){return NS.header_L2.apply(this,arguments)}
function navb(a){const it=(k,l,i)=>`<button class="${a===k?'on':''}" data-click="tab" data-click-a0="${k}">${NS.ic(i)}<span>${l}</span></button>`;
return `<nav>${it('lager','Lager','list')}${it('scan','Eingabe','scan')}<div style="flex:1;display:flex;flex-direction:column;align-items:center"><button class="plus" data-click="sheetNeu_2" aria-label="Neuer Rohstoff">${NS.ic('plus','#fff',26)}</button><span style="font-size:.68rem;font-weight:500;color:var(--sub);margin-top:2px">Neu</span></div>${it('einkauf','Einkauf','cart')}<button data-click="sheetMehr">${NS.ic('more')}<span>Mehr</span></button></nav>`}
function draw_L1(){const v=NS.$('#view');NS.closeSheet();NS.$('#app').classList.toggle('artpg',NS.R.name==='artikel');
if(NS.R.name==='lager')v.innerHTML=header('ROHSTOFFLAGER')+`<main id="main"></main>`+navb('lager'),lager();
else if(NS.R.name==='artikel'){const i=getI(NS.R.id);if(!i){tab('lager');return}v.innerHTML=header('ROHSTOFFLAGER',1)+`<main id="main"></main>`+navb('lager');artikel(i)}
else if(NS.R.name==='einkauf')v.innerHTML=header('EINKAUF')+`<main id="main"></main>`+navb('einkauf'),einkauf();
else if(NS.R.name==='check')v.innerHTML=header('REGAL-CHECK',1)+`<main id="main"></main>`+navb('lager'),check();
else if(NS.R.name==='scan')v.innerHTML=header('EINGABE')+`<main id="main"></main>`+navb('scan'),NS.scan2()
else if(NS.R.name==='stat')v.innerHTML=header('STATISTIK',1)+`<main id="main"></main>`+navb('lager'),NS.stat()}
function draw(){return NS.draw_L6.apply(this,arguments)}
function openSheet_L1(html){NS.closeSheet();NS.$('#app').insertAdjacentHTML('beforeend',`<div class="dim" id="dim" data-click="closeSheet"></div><div class="sheet" id="sheet"><button class="x" data-click="closeSheet" aria-label="Schließen">${NS.ic('x','currentColor',22)}</button><div class="grab"></div>${html}</div>`)}
function openSheet(){return NS.openSheet_L4.apply(this,arguments)}
function closeSheet_L1(){closePick();['dim','sheet'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
function closeSheet(){return NS.closeSheet_L3.apply(this,arguments)}
function closePick_L1(){['dim2','sheet2'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
function closePick(){return NS.closePick_L2.apply(this,arguments)}
NS.PK=null;
function pick_L1(title,opts,cur,cb){closePick();NS.PK={opts,cb};NS.$('#app').insertAdjacentHTML('beforeend',`<div class="dim" id="dim2" data-click="closePick"></div><div class="sheet" id="sheet2" style="max-height:80%"><button class="x" data-click="closePick" aria-label="Schließen">${NS.ic('x','currentColor',22)}</button><div class="grab"></div><h2>${NS.esc(title)}</h2>${opts.map((o,n)=>`<div class="opt ${o[0]===cur?'on':''}" data-click="doPick" data-click-a0="${n}">${o[2]||''}<span>${NS.esc(o[1])}</span>${o[0]===cur?`<span class="ck">${NS.ic('check','var(--pri)',18)}</span>`:''}</div>`).join('')}</div>`)}
function pick(){return NS.pick_L2.apply(this,arguments)}
function doPick(n){const o=NS.PK.opts[n],cb=NS.PK.cb;closePick();cb(o[0])}
const val=id=>document.getElementById(id).value;
NS.val=val;
const num=s=>{const n=parseFloat(String(s).replace(',','.'));return isNaN(n)?null:n};
NS.num=num;
const toB=(n,u)=>n*NS.U[u].f;
NS.toB=toB;
/* ---------- Suche ---------- */
const wds=s=>String(s||'').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(Boolean);
NS.wds=wds;
const wst=(s,t)=>wds(s).some(w=>w.startsWith(t));
NS.wst=wst;
const ABBR={cab:'cocamidopropyl betaine',apg:'glucoside',smct:'methyl cocoyl taurate',scg:'cocoyl glutamate',sga:'sodium cocoyl glycinate',btms:'behentrimonium',cmc:'cellulose gum',pca:'pca'};
NS.ABBR=ABBR;
const initC={};
NS.initC=initC;function inits(f){const k=(f.i||'')+'|'+(f.n||'');if(initC[k])return initC[k];const ini=s=>String(s||'').split(/[\s\/\-]+/).filter(w=>/^[A-Za-z]/.test(w)).map(w=>w[0]).join('').toLowerCase();return initC[k]=String(f.i||'').split(',').map(ini).concat([ini(String(f.n||'').replace(/\(.*?\)/g,''))]).filter(Boolean)}
function score(f,terms){let tot=0;for(const t of terms){let b=0;const L=t.length;
const nm=String(f.n||'').toLowerCase();
if(nm.startsWith(t))b=100;else if(wst(f.n,t))b=80;else if(wst(f.a,t))b=60;
else if(L>=2&&L<=5&&inits(f).includes(t))b=55;else if(ABBR[t]&&String(f.i||'').toLowerCase().includes(ABBR[t]))b=55;else if(L>=3&&wst(f.i,t))b=50;else if(L>=3&&wst(f.k,t))b=20;
else if(L>=3&&(wst(f.v,t)||wst(f.b,t)||wst(f.z,t)))b=10;else if(L>=4&&((f.v||'')+(f.b||'')+(f.z||'')).toLowerCase().includes(t))b=6;
if(!b)return 0;tot+=b}return tot}
function fields_L1(i){const c=i.cid?NS.CM[i.cid]:null;return {n:i.name,i:i.inci,k:i.kat,a:c?c.a:'',v:i.verw,b:i.beschr,z:i.notiz+' '+i.quelle}}
function fields(){return NS.fields_L2.apply(this,arguments)}
function match(i,q){const terms=q.toLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)return {ok:true,s:0};const f=fields(i);const s=score(f,terms);if(!s)return {ok:false};
let hit='';const t=terms.find(t=>t.length>=3&&!wst(f.n,t)&&!wst(f.i,t)&&!wst(f.a,t));
if(t){for(const [lb,tx] of [['Verwendung',i.verw],['Beschreibung',i.beschr],['Notiz',i.notiz]]){const p=String(tx||'').toLowerCase().indexOf(t);if(p>=0){hit=lb+': …'+tx.slice(Math.max(0,p-14),p+30)+'…';break}}}
return {ok:true,s,hit}}
/* ---------- Lager ---------- */
const onList=i=>NS.S.shop.some(s=>s.item===i.id);
NS.onList=onList;
const needs=i=>low(i)&&!onList(i);
NS.needs=needs;
function lager_L1(){const m=NS.$('#main');const own=NS.S.items;
const nK=own.filter(needs).length,nS=own.filter(soon).length;
const sb=(n,ico,cnt,lab)=>`<button class="${NS.Q.seg===n?'on':''}" data-click="Q_seg_lager" data-click-a0="${n}" aria-label="${lab}" title="${lab}">${ico}<i>${cnt}</i></button>`;
m.innerHTML=`<div class="search"><span class="ib" style="color:var(--sub);width:40px">${NS.ic('search','var(--sub)',19)}</span><input id="q" placeholder="Rohstoff suchen …" value="${NS.esc(NS.Q.q)}" autocomplete="off"></div>
<div style="display:flex;gap:8px;margin-top:10px;align-items:stretch"><div class="seg" style="flex:1;margin:0"><button class="${NS.Q.seg===0?'on':''}" data-click="Q_seg_lager_2">Alle<i>${own.length}</i></button>${sb(1,NS.ic('pie','currentColor',19),nK,'Knapp')}${sb(2,NS.ic('alarm','currentColor',19),nS,'Läuft ab')}</div>
<div class="seg" style="margin:0;flex:none;width:96px"><button class="${NS.Q.view==='uebersicht'?'on':''}" data-click="Q_view_uebersicht" aria-label="Übersicht">${NS.ic('grid','currentColor',18)}</button><button class="${NS.Q.view==='liste'?'on':''}" data-click="Q_view_liste" aria-label="Liste">${NS.ic('list','currentColor',18)}</button></div></div><div id="lb"></div>`;
NS.$('#q').oninput=e=>{NS.Q.q=e.target.value;lbody()};lbody()}
function lager(){return NS.lager_L4.apply(this,arguments)}
const SORTS={name:['Name',1],menge:['Menge',1],preis:['Preis je 100 g/ml',1],ordered:['Zuletzt bestellt',-1],neu:['Zuletzt aufgenommen',-1],chg:['Zuletzt geändert',-1],mhd:['Nächstes Ablaufdatum',1],kat:['Kategorie',1],inci:['INCI-Status (offene zuerst)',1],verw:['Wirkweise (leere zuerst)',1]};
NS.SORTS=SORTS;
const shortD=d=>d?pdt(d).toLocaleDateString(NS.LOC,{day:'2-digit',month:'2-digit',year:'2-digit'}):'–';
NS.shortD=shortD;
const COLS={menge:['Menge',i=>i.unk?'?':fmt(i.total,i.kind)],mhd:['MHD',i=>shortD(i.mhd)],ordered:['Bestellt',i=>shortD(i.ordered)],neu:['Neu seit',i=>shortD(i.neu)],chg:['Geändert',i=>shortD(i.chg||i.neu)],preis:['€/100',i=>{const c=cheapest(i);return c?NS.eur(per(c.x).v):'–'}],inci:['INCI',i=>i.ist==='geprüft'?NS.ic('check','var(--pri)',16):i.inci?NS.ic('info','var(--ambt)',16):'–'],verw:['Wirkweise',i=>i.verw?NS.ic('check','var(--pri)',16):'–']};
NS.COLS=COLS;
const COLORDER=['menge','mhd','ordered','neu','chg','preis','verw'];
NS.COLORDER=COLORDER;
const GAPS={unk:['Ohne Menge',i=>i.unk],inciOpen:['INCI ungeprüft',i=>i.ist!=='geprüft'],inciNone:['Ohne INCI',i=>!i.inci],verw:['Ohne Wirkweise',i=>!i.verw],beschr:['Ohne Beschreibung',i=>!i.beschr],notiz:['Ohne Notiz',i=>!i.notiz],bezug:['Ohne Bezugsquelle',i=>!i.bezug.length],ort:['Ohne Lagerort',i=>!NS.ortOf(i)],mhd:['Ohne MHD',i=>!i.mhd]};
NS.GAPS=GAPS;
const viewCols_L1=()=>{let ex=(NS.S.cols||['menge']).slice();const xc=NS.Q.xcol;if(xc&&COLS[xc]&&!ex.includes(xc)){if(ex.length>=(NS.S.expert?8:3))ex=ex.slice(0,(NS.S.expert?7:2));ex.push(xc)}return NS.S.expert?ex.filter(k=>COLS[k]).slice(0,8):COLORDER.filter(k=>ex.includes(k)).slice(0,3)};
NS.viewCols_L1=viewCols_L1;
function viewCols(){return NS.viewCols_L2.apply(this,arguments)}
const xcOf=k=>{if(COLS[k])NS.Q.xcol=k};
NS.xcOf=xcOf;
function pickGap_L1(){pick('Lücken finden',[['','Kein Filter']].concat(Object.keys(GAPS).map(k=>[k,GAPS[k][0]+' ('+NS.S.items.filter(GAPS[k][1]).length+')'])),NS.Q.gap,v=>{NS.Q.gap=v;NS.Q.view='liste';lager()})}
function pickGap(){return NS.pickGap_L2.apply(this,arguments)}
function sheetCols_L1(){const ex=NS.S.cols||['menge'];openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:6px">Bis zu drei Spalten neben dem Namen. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>${COLORDER.map(k=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="cc" value="${k}" ${ex.includes(k)?'checked':''}><span>${COLS[k][0]==='€/100'?'Preis je 100 g/ml':COLS[k][0]}</span></label>`).join('')}<div class="btns"><button class="btn" data-click="saveCols">Fertig</button></div>`)}
function sheetCols(){return NS.sheetCols_L3.apply(this,arguments)}
function saveCols(){const v=[...document.querySelectorAll('.cc:checked')].map(e=>e.value).slice(0,3);NS.S.cols=v;save();NS.closeSheet();lbody()}
function sortList(l,sc){if(sc&&NS.Q.sort==='name'&&NS.Q.dir===1)return l.slice().sort((a,b)=>(sc.get(b.id)-sc.get(a.id))||(a.name.length-b.name.length)||a.name.localeCompare(b.name,'de'));
const k=NS.Q.sort,d=NS.Q.dir;const key=i=>{if(k==='inci')return i.ist==='geprüft'?2:i.inci?1:0;if(k==='verw')return i.verw?1:0;if(k==='name')return i.name.toLowerCase();if(k==='menge')return i.total;if(k==='kat')return i.kat+i.name;if(k==='preis'){const c=cheapest(i);return c?c.p:null}if(k==='ordered')return i.ordered||null;if(k==='neu')return i.neu||null;if(k==='chg')return i.chg||i.neu||null;if(k==='mhd')return i.mhd||null;if(NS.SKEY[k])return NS.SKEY[k](i);return 0};
const KC=new Map(l.map(i=>[i.id,key(i)]));return l.slice().sort((a,b)=>{const x=KC.get(a.id),y=KC.get(b.id);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return (x<y?-1:x>y?1:0)*d||a.name.localeCompare(b.name,'de')})}
function setSort(k){if(NS.Q.sort===k)NS.Q.dir*=-1;else{NS.Q.sort=k;NS.Q.dir=SORTS[k][1];xcOf(k)}lbody()}
function pickCatFilter(){const own=NS.S.items;const cats=[...new Set(own.map(i=>i.kat))].sort((a,b)=>a.localeCompare(b,'de'));pick('Kategorie',[['','Alle Kategorien',NS.ic('list','var(--sub)',20)]].concat(cats.map(c=>[c,c+' ('+own.filter(i=>i.kat===c).length+')',NS.cic(c,'var(--pri)',20)])),NS.Q.cat,v=>{NS.Q.cat=v;lbody()})}
function pickSort_L1(){pick('Sortieren nach',Object.keys(SORTS).filter(k=>NS.S.expert||!NS.SXP.includes(k)).map(k=>[k,SORTS[k][0]]),NS.Q.sort,v=>{NS.Q.sort=v;NS.Q.dir=SORTS[v][1];xcOf(v);lbody()})}
function pickSort(){return NS.pickSort_L2.apply(this,arguments)}
function statusIcons(i){let h='';if(i.total<=0&&!i.unk)h+=`<span title="leer">${NS.ic('emptyc','var(--ambt)',15)}</span>`;else if(low(i)||i.unk&&onList(i))h+=onList(i)?`<span title="auf der Einkaufsliste">${NS.ic('cart','var(--pri)',15)}</span>`:`<span title="knapp">${NS.ic('pie','var(--ambt)',15)}</span>`;if(i.total<=0&&!i.unk&&onList(i))h+=`<span title="auf der Einkaufsliste">${NS.ic('cart','var(--pri)',15)}</span>`;if(soon(i))h+=`<span title="läuft ab">${NS.ic('alarm','var(--ambt)',15)}</span>`;return h}
function syncQ(){const u={sort:NS.Q.sort,dir:NS.Q.dir};if(JSON.stringify(u)!==JSON.stringify(NS.S.ui||{})){NS.S.ui=u;save()}}
function lbody_L1(){syncQ();const b=NS.$('#lb');const own=NS.S.items;const q=NS.Q.q.trim();
const list=NS.Q.view==='liste'||NS.Q.seg!==0||q||NS.Q.cat||NS.Q.gap;
if(!list){const cats={};own.forEach(i=>{(cats[i.kat]=cats[i.kat]||[]).push(i)});const nK=own.filter(needs).length,nS=own.filter(soon).length;
b.innerHTML=`<div class="card" style="margin-top:14px"><div class="cap" style="padding:12px 16px 0">Handlungsbedarf</div><div style="display:flex"><div style="flex:1;padding:12px 16px 14px;cursor:pointer" ${NS.CA(nK?"sheetSug":"Q_seg_lager_4")}><div style="display:flex;align-items:center;gap:10px">${NS.ic('pie','var(--ambt)',26)}<b style="font-size:1.4rem;font-weight:600">${nK}</b></div><div class="s" style="margin-top:6px">knapp, noch nicht bestellt</div></div><div style="width:1px;background:var(--line);margin:8px 0"></div><div style="flex:1;padding:12px 16px 14px;cursor:pointer" data-click="Q_seg_lager_3"><div style="display:flex;align-items:center;gap:10px">${NS.ic('alarm','var(--ambt)',26)}<b style="font-size:1.4rem;font-weight:600">${nS}</b></div><div class="s" style="margin-top:6px">läuft in 30 Tagen ab</div></div></div></div>
<div class="card" style="margin-top:12px"><div class="row" data-click="go_check"><div class="chip">${NS.ic('checklist','var(--pri)',20)}</div><div class="t"><b>Regal-Check</b><div class="s">Katalog durchgehen und markieren, was du hast</div></div>${NS.ic('chev','var(--sub)',16)}</div></div>
<div class="cap" style="margin:18px 0 8px">Kategorien</div>${own.length?`<div class="card">${Object.keys(cats).sort().map(k=>{const sums={};cats[k].forEach(i=>sums[i.kind]=(sums[i.kind]||0)+i.total);return `<div class="row" data-k="${NS.esc(k)}" data-click="Q_cat_dataset"><div class="chip">${NS.cic(k,'var(--pri)',20)}</div><div class="t"><b>${NS.esc(k)}</b></div><div class="s">${cats[k].length}${Object.keys(sums).some(x=>sums[x]>0)?' · '+Object.keys(sums).filter(x=>sums[x]>0).map(x=>fmt(sums[x],x)).join(' + '):''}</div>${NS.ic('chev','var(--sub)',16)}</div>`}).join('')}</div>`:`<div class="card" style="padding:20px;text-align:center;color:var(--sub)"><span>Noch nichts im Lager.</span><br><button class="btn" style="margin-top:12px" data-click="go_check">Regal-Check starten</button></div>`}
<div class="hint" style="margin-top:14px">Tipp: Oben rechts wechselst du auf die Listenansicht mit allen Rohstoffen als sortierbare Tabelle.</div>`;return}
let l=own.filter(i=>(NS.Q.seg===0||(NS.Q.seg===1&&needs(i))||(NS.Q.seg===2&&soon(i)))&&(!NS.Q.cat||i.kat===NS.Q.cat)&&(!NS.Q.gap||GAPS[NS.Q.gap][1](i)));
const info=new Map(),sc=new Map();if(q)l=l.filter(i=>{const r=match(i,q);info.set(i.id,r);sc.set(i.id,r.s);return r.ok});
l=sortList(l,q?sc:null);
const cols=viewCols();
const arr=k=>NS.Q.sort===k?(NS.Q.dir>0?' ▲':' ▼'):'';
b.innerHTML=`<div class="tb"><button class="selbtn" data-click="pickCatFilter">${NS.Q.cat?NS.cic(NS.Q.cat,'var(--pri)',18):NS.ic('list','var(--sub)',18)}<span style="flex:1">${NS.Q.cat?NS.esc(NS.Q.cat):'Alle Kategorien'}</span></button><button class="selbtn" style="flex:0 0 42%" data-click="pickGap">${NS.ic('filter','var(--pri)',18)}<span style="flex:1">${NS.Q.gap?NS.esc(GAPS[NS.Q.gap][0]):'Lücken finden'}</span></button></div>
<div class="tb"><button class="selbtn" data-click="pickSort"><span style="flex:1">${SORTS[NS.Q.sort][0]}</span></button><button data-click="Q_dir_lbody" aria-label="Richtung">${NS.Q.dir>0?'↑':'↓'}</button><button data-click="sheetCols" aria-label="Spalten">${NS.ic('cols','var(--pri)',18)}</button></div>
<div class="s" style="margin:10px 2px 6px">${l.length} / ${own.length}${NS.lagerDirty(q)?` · <a href="#" class="lnk" data-click="lagerReset">Zurücksetzen</a>`:''}</div>
${l.length?`<div class="card ${cols.length>3?'sc':''}" style="overflow:${cols.length>3?'auto':'hidden'};--w:${NS.colW(cols)}px"><div class="th">${(window.AF=false,'')}<span class="lead"></span>${AF?'<span class="ph"></span>':''}<span class="c1 ${NS.Q.sort==='name'?'on':''}" data-click="setSort_name">Name${arr('name')}</span>${cols.map(k=>`<span class="c2 ${NS.Q.sort===k?'on':''}" style="${NS.cellSt(k)}" ${NS.CA(SORTS[k]?["setSort",k]:'')}>${COLS[k][0]}${arr(k)}</span>`).join('')}</div>${l.map(i=>{const r=info.get(i.id)||{};
return `<div class="tr" data-click="go_artikel" data-click-a0="${i.id}"><div class="lead" title="${NS.esc(i.kat)}">${NS.cic(i.kat,'var(--sub)',20)}</div>${AF?`<div class="ph">${i.foto?`<img class="pic" src="${i.foto}" alt="">`:''}</div>`:''}<div class="c1"><div class="nm"><span class="t">${NS.esc(i.name)}</span>${statusIcons(i)?`<span class="ri">${statusIcons(i)}</span>`:''}</div>${r.hit?`<div class="s" style="color:var(--pri);margin-top:3px;overflow-wrap:anywhere">${NS.esc(r.hit)}</div>`:''}</div>${cols.map(k=>`<div class="c2" style="font-size:.82rem;${NS.cellSt(k)}">${COLS[k][1](i)}</div>`).join('')}</div>`}).join('')}</div><div class="hint" style="margin-top:8px;text-align:center">Spaltenköpfe antippen zum Sortieren · die Suche findet auch deine eigenen Texte</div>`:`<div class="card" style="padding:20px;text-align:center;color:var(--sub)"><span>Nicht im Lager.</span>${q?NS.lagerCatHits(q):''}${q?`<br><button class="btn" style="margin-top:12px" data-click="sheetNeu_Q_q">„${NS.esc(q)}“ neu anlegen</button>`:''}</div>`}`}
function lbody(){return NS.lbody_L2.apply(this,arguments)}
/* ---------- Regal-Check ---------- */
NS.CK={q:''};
function check_L1(){const m=NS.$('#main');const cat=NS.R.id;
if(!cat){const cats={};NS.CAT.forEach(c=>(cats[c.k]=cats[c.k]||[]).push(c));
m.innerHTML=`<div style="font-size:1.2rem;font-weight:600;letter-spacing:-.02em">Regal-Check</div><div class="s" style="margin:6px 0 14px">Wähle eine Kategorie, geh dein Regal durch und tippe auf alles, was du hast. Mengen und Details trägst du später nach.</div><div class="hint" style="margin:-6px 0 12px">Der Katalog ist nur eine Vorschlagsliste. Erst was du antippst, kommt in dein Lager.</div><div class="card">${Object.keys(cats).sort((a,b)=>a.localeCompare(b,'de')).map(k=>{const have=cats[k].filter(c=>NS.S.items.some(i=>i.cid===c.id)).length;return `<div class="row" data-k="${NS.esc(k)}" data-click="go_check_dataset"><div class="chip">${NS.cic(k,'var(--pri)',20)}</div><div class="t"><b>${NS.esc(k)}</b></div><div class="s">${have} / ${cats[k].length}</div>${NS.ic('chev','var(--sub)',16)}</div>`}).join('')}</div>`;return}
NS.CK.q='';m.innerHTML=`<div style="display:flex;align-items:center;gap:8px"><span class="chip">${NS.cic(cat,'var(--pri)',20)}</span><div style="font-size:1.1rem;font-weight:600;letter-spacing:-.02em">${NS.esc(cat)}</div></div><div class="search" style="margin-top:12px"><span class="ib" style="color:var(--sub);width:40px">${NS.ic('search','var(--sub)',19)}</span><input id="ck" placeholder="In dieser Kategorie suchen …" autocomplete="off"></div><div style="display:flex;justify-content:space-between;align-items:center;margin:10px 2px 6px"><span class="s" id="cc"></span><button class="lnk" data-click="ckAll">Alle übernehmen</button></div><div class="card" id="cl" style="overflow:hidden"></div>`;
NS.$('#ck').oninput=e=>{NS.CK.q=e.target.value;ckList()};ckList()}
function check(){return NS.check_L2.apply(this,arguments)}
function ckList_L1(){const cat=NS.R.id;const terms=NS.CK.q.trim().toLowerCase().split(/\s+/).filter(Boolean);let l=NS.CAT.filter(c=>c.k===cat);const total=l.length;const have=l.filter(c=>NS.S.items.some(i=>i.cid===c.id)).length;
if(terms.length)l=l.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).map(x=>x.c);else l.sort((a,b)=>a.n.localeCompare(b.n,'de'));
NS.$('#cc').textContent=have+' / '+total+' im Lager';
NS.$('#cl').innerHTML=l.map(c=>{const on=NS.S.items.some(i=>i.cid===c.id);return `<div class="row ckrow ${on?'on':''}" data-click="toggleCat" data-click-a0="${c.id}"><div class="t"><b>${NS.esc(c.n)}</b><div class="s" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${NS.esc(c.i||'')}</div></div><span class="tg ${on?'on':''}">${on?NS.ic('check','#fff',28):''}</span></div>`}).join('')||'<div style="padding:20px;text-align:center;color:var(--sub)">Nichts gefunden.</div>'}
function ckList(){return NS.ckList_L2.apply(this,arguments)}
function toggleCat_L1(id){const own=NS.S.items.find(i=>i.cid===id);
if(own){const bare=own.unk&&!own.vessels.length&&!own.bezug.length&&!own.verw&&!own.beschr&&!own.notiz&&!own.quelle;if(!bare){toast('Hat schon Daten – bitte auf der Rohstoff-Seite entfernen');return}NS.S.items=NS.S.items.filter(i=>i!==own);NS.S.shop=NS.S.shop.filter(s=>s.item!==own.id)}
else{NS.S.items.push(NS.mk(NS.CM[id],{unk:true}))}
save();ckList()}
function toggleCat(){return NS.toggleCat_L2.apply(this,arguments)}
/* ---------- Rohstoff-Seite ---------- */
NS.ED={};
function artikel_L1(i){const m=NS.$('#main');const edit=!!NS.R.edit;NS.ED={kat:i.kat,form:i.form,ort:i.ort||''};
const cs=i.vessels.reduce((a,v)=>a+v.cap,0),pct=cs?Math.min(100,i.total/cs*100):0;const ch=cheapest(i);
const bz={};tiers(i).sort((a,b)=>a.lief.localeCompare(b.lief)||a.menge-b.menge).forEach(x=>{const k=x.lief+'|'+(x.nr||'')+'|'+Math.round(x.menge*1000);bz[k]=[x]});
const rows=Object.keys(bz).map(l=>{const x=bz[l][0];const a=i.bezug.filter(y=>y.lief===x.lief&&(y.nr||'')===(x.nr||'')&&Math.round(y.menge*1000)===Math.round(x.menge*1000));const isb=ch&&ch.x===x;return `<div class="row" style="padding:8px 2px" data-click="sheetBezug" data-click-a0="${i.id}" data-click-a1="${x.id}"><div class="t"><b>${NS.esc(x.lief)} · ${fmt(x.menge,x.kind)}</b><div class="s">${NS.esc(x.nr||'')}${x.nr?' · ':''}${a.length>1?a.length+' Preise, zuletzt ':''}${dde(x.datum)}</div></div><div style="font-size:.88rem;${isb?'color:var(--pri);font-weight:600':''}">${priceTxt(x).t}</div></div>`}).join('');
const ist=i.ist==='geprüft'?'<span class="badge">INCI geprüft</span>':!i.inci?'<span class="badge u">INCI fehlt</span>':'<span class="badge u">INCI ungeprüft</span>';
const vrow=i.vessels.map(v=>{return `<div class="row" style="padding:6px 2px" data-click="sheetVessel" data-click-a0="${i.id}" data-click-a1="${v.id}"><div class="chip">${NS.vic(v.typ,'var(--pri)',22)}</div><div class="t"><b>${vname(v)}</b><div class="s">${fmt(v.cap,i.kind)}${v.ort?' · '+NS.esc(v.ort):''}</div></div></div>`}).join('');
const sel=(id,inner)=>`<button type="button" class="selbtn" id="${id}" ${NS.CA(id==='pk_kat'?"pickKat":"pickForm")}>${inner}</button>`;
const katInner=`<span style="display:flex;align-items:center;gap:8px">${NS.cic(NS.ED.kat,'var(--pri)',18)}${NS.esc(NS.ED.kat)}</span><span style="color:var(--sub)">▾</span>`;
const formInner=`<span>${NS.esc(NS.ED.form||'–')}</span><span style="color:var(--sub)">▾</span>`;
const none='<span class="s">–</span>';
const stamm=edit?`<label class="fld"><span>Name des Rohstoffs (genauer Produktname)</span><input id="f_name" value="${NS.esc(i.name)}"></label>
<label class="fld"><span>EAN / Barcode (optional)</span><input id="f_ean" inputmode="numeric" value="${NS.esc(i.ean)}" placeholder="z. B. 4012345678901"></label>
<div class="two"><div class="fld"><span>Kategorie</span>${sel('pk_kat',katInner)}</div><div class="fld"><span>Form</span>${sel('pk_form',formInner)}</div></div><div class="fld"><span>Lagerort</span><button type="button" class="selbtn" id="pk_ort" data-click="pickArtOrt"><span>${NS.esc(NS.ED.ort||'–')}</span><span style="color:var(--sub)">▾</span></button></div>`
:`<div class="kv"><span>Kategorie</span><span style="display:flex;gap:6px;align-items:center;justify-content:flex-end">${NS.cic(i.kat,'var(--pri)',16)}${NS.esc(i.kat)}</span></div><div class="kv"><span>Form</span><span>${NS.esc(i.form||'–')}</span></div>${NS.ortOf(i)?`<div class="kv"><span>Lagerort</span><span>${NS.esc(NS.ortOf(i))}</span></div>`:''}${i.ean?`<div class="kv"><span>EAN / Barcode</span><span style="overflow-wrap:anywhere">${NS.esc(i.ean)}</span></div>`:''}<div class="kv"><span>Aufgenommen</span><span>${i.neu?dde(i.neu):'vor Version 1.0'}</span></div><div class="kv"><span>Zuletzt geändert</span><span>${(i.chg||i.neu)?dde(i.chg||i.neu):'–'}</span></div>`;
const inciBox=edit?`<label class="fld"><span>INCI-Bezeichnung</span><textarea id="f_inci" rows="2" placeholder="z. B. Simmondsia Chinensis Seed Oil">${NS.esc(i.inci)}</textarea></label>
<div style="display:flex;gap:8px;margin-top:8px"><a class="pill" target="_blank" rel="noopener" href="#" data-click="href_https_www">${NS.ic('web','currentColor',18)} Im Web suchen</a><button class="pill" type="button" data-click="sheetPaste">Aus Text übernehmen</button></div>
<label class="chk"><input type="checkbox" id="f_ok" ${i.ist==='geprüft'?'checked':''}> INCI geprüft (z. B. mit Datenblatt oder Etikett)</label>
`:`<div style="overflow-wrap:anywhere;line-height:1.45">${i.inci?NS.esc(i.inci):none}</div>${NS.catSrc(i)}<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">${ist}<button class="pill" type="button" data-click="sheetProduct_2" data-click-a0="${i.id}">Aus Produktseite übernehmen</button>${i.inci&&i.ist!=='geprüft'?`<button class="pill" type="button" data-click="inciConfirm" data-click-a0="${i.id}">Als geprüft bestätigen</button>`:''}</div>`;
const tx=(l,v)=>v?`<div class="txt"><div class="s">${l}</div>${NS.esc(v)}</div>`:'';
const eigen=edit?`<label class="fld"><span>Beschreibung</span><textarea id="f_beschr" placeholder="Eigene Beschreibung …">${NS.esc(i.beschr)}</textarea></label>
<label class="fld"><span>Verwendung / Wirkweise</span><textarea id="f_verw" placeholder="z. B. Einsatz 1–5 % in der Fettphase, Massageöl">${NS.esc(i.verw)}</textarea></label>
${NS.S.expert&&(i.kind==='w'||i.kind==='v')?`<label class="fld"><span>Dichte in g/ml (optional)</span><input id="f_dens" inputmode="decimal" value="${i.dens?NS.nf(i.dens,3):''}"></label><div class="hint">Mit Dichte kannst du Menge und Preise in g oder ml eingeben, z. B. 0,92 für Öl.</div>`:''}<label class="fld"><span>Notiz</span><textarea id="f_notiz">${NS.esc(i.notiz)}</textarea></label>
<div class="hint">Diese Texte schreibst du selbst. Sie bleiben auf deinem Gerät und werden bei der Suche gefunden.</div>`
:(tx('Beschreibung',i.beschr)+tx('Verwendung / Wirkweise',i.verw)+tx('Notiz',i.notiz)||`<div class="s">Noch nichts eingetragen. Mit ${NS.ic('pencil','currentColor',13)} oben kannst du eigene Texte ergänzen.</div>`);
const mhdb=edit?`<div class="two"><label class="fld"><span>Mindesthaltbar bis</span><input id="f_mhd" type="date" value="${NS.esc(i.mhd)}"></label><label class="fld"><span>Mindestmenge (${NS.BASE[i.kind]})</span><input id="f_min" inputmode="decimal" value="${i.min?NS.nf(i.min):''}"></label></div>
<label class="fld"><span>Quelle (Shop-Link oder Lieferant)</span><input id="f_quelle" value="${NS.esc(i.quelle)}" placeholder="https://…"></label>`
:`<div class="kv"><span>Mindesthaltbar bis</span><span>${dde(i.mhd)}${soon(i)?' '+NS.ic('alarm','var(--ambt)',15):''}</span></div><div class="kv"><span>Mindestmenge</span><span>${i.min?fmt(i.min,i.kind):'–'}</span></div><div class="kv"><span>Quelle</span><span>${i.quelle?(/^https?:/.test(i.quelle)?`<a class="lnk" target="_blank" rel="noopener" href="${NS.esc(i.quelle)}">${NS.ic('link','currentColor',16)} Link öffnen ›</a>`:NS.esc(i.quelle)):'–'}</span></div>`;
m.innerHTML=(edit?`<div class="editbar"><button class="ib" data-click="cancelEdit" aria-label="Abbrechen">${NS.ic('x','var(--txt)',22)}</button><span id="et">Bearbeiten</span><button class="btn" id="esv" disabled data-click="saveArt" data-click-a0="${i.id}">Speichern</button></div>`:'')+
`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><div style="min-width:0"><div class="cap">${NS.esc(i.kat)}</div><div style="font-size:1.35rem;font-weight:600;letter-spacing:-.02em;margin-top:4px;overflow-wrap:anywhere">${NS.esc(i.name)}</div></div>${edit?'':`<button class="ib" style="margin:-4px -8px 0 0" data-click="R_edit_draw" aria-label="Bearbeiten">${NS.ic('pencil','var(--pri)',22)}</button>`}</div>
<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px"><span class="s" style="overflow-wrap:anywhere">${NS.esc(i.inci||'')}</span></div>${NS.ampel(i)}
${i.hint?`<div class="s" style="color:var(--ambt);margin-top:6px">${NS.esc(i.hint)}</div>`:''}
${NS.heroHtml(i)}
<div class="card" style="margin-top:14px;padding:16px"><div class="s">Gesamtbestand</div><div style="font-size:1.9rem;font-weight:600;letter-spacing:-.02em;color:var(--pri)">${i.unk?'?':fmt(i.total,i.kind)}</div>${i.unk?'<div class="s">Menge unbekannt – trage sie mit „Bestand ändern“ nach.</div>':''}${i.vessels.length?`<div class="bar"><div style="width:${pct}%"></div></div>`:''}
${i.vessels.length?`<div class="s" style="margin-top:10px">${i.vessels.length} ${i.vessels.length>1?'Gefäße':'Gefäß'} · Nenninhalt ${fmt(cs,i.kind)}${i.total>0&&i.total<cs-1e-9?' · angebrochen':''}</div>`:''}
<div class="btns" style="margin-top:14px"><button class="btn sec" data-click="sheetMenge" data-click-a0="${i.id}">Bestand ändern</button><button class="btn" data-click="sheetShop" data-click-a0="${i.id}">Auf Einkaufsliste</button></div>
<div style="display:flex;justify-content:space-between;margin-top:6px"><button class="lnk" data-click="used" data-click-a0="${i.id}">Aufgebraucht</button><button class="lnk" data-click="labelFor" data-click-a0="${i.id}">Etikett</button></div></div>
<details class="acc" open><summary>Gefäße<small>${i.vessels.length?i.vessels.length:''}</small></summary><div class="in">${vrow||'<div class="s" style="margin-bottom:6px">Gefäße sind optional: Verpackung und Lagerort festhalten. Die Menge ändern sie nicht.</div>'}<button class="lnk" data-click="sheetVessel_2" data-click-a0="${i.id}">+ Gefäß hinzufügen</button></div></details>
<details class="acc" open><summary>INCI</summary><div class="in" id="af0">${inciBox}</div></details>
<details class="acc" open><summary>Stammdaten</summary><div class="in" id="af1">${stamm}</div></details>
<details class="acc" open><summary>Meine Angaben</summary><div class="in" id="af2">${eigen}</div></details>
<details class="acc"><summary>Haltbarkeit, Quelle &amp; Minimum</summary><div class="in" id="af3">${mhdb}</div></details>
<details class="acc"><summary>Bezugsquellen &amp; Preise<small>${i.bezug.length||''}</small></summary><div class="in">${rows||'<div class="s" style="margin-bottom:6px">Noch kein Bezug erfasst.</div>'}<button class="lnk" data-click="sheetBezug_2" data-click-a0="${i.id}">+ Bezug / neuer Preis</button>${i.ordered?`<div class="hint">Zuletzt bestellt: ${dde(i.ordered)}</div>`:''}</div></details>
${edit?'':`<div class="card" style="margin-top:14px;padding:14px;display:flex;gap:14px;align-items:center"><div style="width:88px;height:88px;flex:none;border:1px solid var(--line);border-radius:8px;overflow:hidden">${QR.toSVG('INCIHEINZ:'+i.id,{margin:1})}</div><div style="min-width:0"><div class="s">Artikelcode</div><div style="font:700 1.05rem ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em">${NS.esc(i.id.toUpperCase())}</div><div class="s" style="margin-top:2px">Derselbe QR-Code steht auf dem Etikett.</div><button class="lnk" style="margin-top:4px" data-click="labelFor" data-click-a0="${i.id}">Etikett drucken</button></div></div>`}
${edit?'':`<div style="text-align:center;margin-top:18px"><button class="lnk" style="color:var(--err)" data-click="sheetDel" data-click-a0="${i.id}">Rohstoff entfernen</button></div>`}`;
if(edit)['af0','af1','af2','af3'].forEach(k=>{const e=NS.$('#'+k);e.addEventListener('input',dirty);e.addEventListener('change',dirty)})}
function artikel(){return NS.artikel_L13.apply(this,arguments)}
function dirty_L1(){const b=NS.$('#esv');if(b){b.disabled=false;b.textContent='Speichern *'}const t=NS.$('#et');if(t)t.textContent='Bearbeiten *'}
function dirty(){return NS.dirty_L2.apply(this,arguments)}
function cancelEdit(){const b=NS.$('#esv');if(b&&!b.disabled){openSheet(`<h2>Änderungen verwerfen?</h2><div style="font-size:.9rem">Deine Änderungen an diesem Rohstoff wurden noch nicht gespeichert.</div><div class="btns"><button class="btn danger" data-click="R_edit_draw_2">Verwerfen</button><button class="btn" data-click="closeSheet">Weiter bearbeiten</button></div>`)}else{NS.R.edit=false;draw()}}
function pickKat(){pick('Kategorie',NS.CATS.map(c=>[c,c,NS.cic(c,'var(--pri)',20)]),NS.ED.kat,v=>{NS.ED.kat=v;NS.$('#pk_kat').innerHTML=`<span style="display:flex;align-items:center;gap:8px">${NS.cic(v,'var(--pri)',18)}${NS.esc(v)}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
function pickForm(){pick('Form',NS.FORMS.map(f=>[f,f||'–']),NS.ED.form,v=>{NS.ED.form=v;NS.$('#pk_form').innerHTML=`<span>${NS.esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
function saveArt_L1(id){const i=getI(id);const n=val('f_name').trim();if(!n){toast('Der Name darf nicht leer sein');return}
i.name=n;i.inci=val('f_inci').trim();i.ist=NS.$('#f_ok').checked&&i.inci?'geprüft':i.inci?'ungeprüft':'eigen';i.kat=NS.ED.kat;i.form=NS.ED.form;i.beschr=val('f_beschr');i.verw=val('f_verw');i.notiz=val('f_notiz');i.mhd=val('f_mhd');i.quelle=val('f_quelle').trim();i.ean=val('f_ean').trim();i.min=num(val('f_min'))||0;i.ort=NS.ED.ort||'';if(document.getElementById('f_dens'))i.dens=num(val('f_dens'))||0;NS.R.edit=false;save();draw();toast('Gespeichert')}
function saveArt(){return NS.saveArt_L7.apply(this,arguments)}
function used_L1(id){const i=getI(id);i.unk=false;i.total=0;i.vessels.forEach(v=>v.amount=0);save();draw();toast('Als aufgebraucht markiert')}
function used(){return NS.used_L2.apply(this,arguments)}
function parseInci(text){const lines=String(text||'').split(/\r?\n/);
for(let n=0;n<lines.length;n++){const m=lines[n].match(/^\s*(?:INCI(?:[- ](?:Deklaration|Bezeichnung|Name|Liste))?|Inhaltsstoffe|Ingredients|Ingredientes|Composición|Zusammensetzung)\s*[:：]\s*(.*)$/i);if(!m)continue;
let acc=m[1].trim();for(let k=n+1;k<lines.length&&k<n+8;k++){const l=lines[k].trim();if(!l)break;if(NS.LBLRE.test(l))break;if(acc&&/[.;]$/.test(acc)&&!/,$/.test(acc))break;acc+=(acc?' ':'')+l;const cut=acc.search(/[.;]\s+[A-ZÄÖÜ][a-zäöü]/);if(cut>0){acc=acc.slice(0,cut+1);break}if(acc.length>700)break}
acc=acc.replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim().replace(/[.;]+$/,'');if(acc)return acc}
return ''}
function sheetPaste(){
openSheet(`<h2>INCI aus Text übernehmen</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text der Produktseite oder nur die Zeile mit den Inhaltsstoffen und füge ihn hier ein. Gesucht wird nach „INCI:“, „Inhaltsstoffe:“ oder „Ingredients:“. Bitte das Ergebnis kurz prüfen.</div><textarea id="pt" rows="6" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit" placeholder="Text hier einfügen"></textarea><div class="err" id="er"></div><div class="btns"><button class="btn" id="pg">Übernehmen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
NS.$('#pg').onclick=()=>{const r=parseInci(val('pt'));if(!r){NS.$('#er').textContent='Keine INCI-Zeile gefunden. Bitte von Hand eintragen.';return}NS.closeSheet();NS.$('#f_inci').value=r;NS.$('#f_ok').checked=false;dirty();toast('INCI übernommen – bitte prüfen')}}
function sheetMenge(id){const i=getI(id);const u=pickU(i.total,i.kind);openSheet(`<h2>Bestand ändern</h2>
<div class="two"><label class="fld"><span>Gesamtmenge</span><input id="f1" inputmode="decimal" value="${NS.nf(i.total/NS.U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="f2">${allUnits(u)}</select></label></div>
<div class="hint">Einheiten: Feststoff (mg, g, kg), Flüssigkeit (ml, l), Länge (mm, cm), Stück oder Tropfen.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveMenge" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function saveMenge_L1(id){const i=getI(id);let u=val('f2');let t=num(val('f1'));{const c=NS.densC(i,t,u);if(c){t=c.n;u=c.u}}if(t==null||t<0){NS.$('#er').textContent='Bitte eine Menge eingeben.';return}
const nk=NS.U[u].k;if(nk!==i.kind&&i.vessels.length){NS.$('#er').textContent='Die Einheitenart lässt sich nicht ändern, solange Gefäße angelegt sind. Bitte zuerst die Gefäße entfernen.';return}
const tb=toB(t,u);
const chg=nk!==i.kind;if(chg){i.kind=nk;i.min=0;i.bezug.forEach(b=>b.kind=nk)}i.total=tb;i.unk=false;save();draw();if(chg)toast('Preise bitte prüfen')}
function saveMenge(){return NS.saveMenge_L2.apply(this,arguments)}
/* ---------- Gefäße ---------- */
NS.VS={typ:'dose',ort:''};
const ortBtn=()=>`<button type="button" class="selbtn" id="vo" data-click="pickOrt"><span>${NS.esc(NS.VS.ort||'–')}</span><span style="color:var(--sub)">▾</span></button>`;
NS.ortBtn=ortBtn;
function pickOrt(){pick('Lagerort',[['','– kein Lagerort –']].concat(NS.S.orte.map(o=>[o,o])),NS.VS.ort,v=>{NS.VS.ort=v;NS.$('#vo').innerHTML=`<span>${NS.esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`})}
function sheetVessel(id,vid){const i=getI(id);const v=vid?i.vessels.find(x=>x.id===vid):null;
if(v){NS.VS.ort=v.ort||'';const u=pickU(v.cap,i.kind);
openSheet(`<h2>${vname(v)}</h2><div class="two" style="align-items:end"><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" value="${NS.nf(v.cap/NS.U[u].f,3)}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${NS.unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveVessEdit" data-click-a0="${id}" data-click-a1="${vid}">Speichern</button><button class="btn danger" data-click="delVessel" data-click-a0="${id}" data-click-a1="${vid}">Gefäß entfernen</button></div>`);return}
const pre=!i.unk&&i.total>0&&!i.vessels.length;const u=pre?pickU(i.total,i.kind):defUnit(i.kind);NS.VS.typ=i.kind==='p'?'stueck':i.kind==='v'?'flasche':'dose';NS.VS.ort='';
openSheet(`<h2>Gefäß hinzufügen</h2><div class="vt" id="vt">${Object.keys(NS.VT).map(k=>`<button type="button" data-t="${k}" class="${k===NS.VS.typ?'on':''}">${NS.vic(k,'currentColor',26)}${NS.VT[k].n}</button>`).join('')}</div>
<div class="two" style="align-items:end"><label class="fld"><span>Anzahl</span><input id="vn" inputmode="numeric" value="1"></label><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" placeholder="200" value="${pre?NS.nf(i.total/NS.U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${NS.unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert. Ist noch keine Menge eingetragen, setzt die App Anzahl × Nenninhalt.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveVessel" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
document.querySelectorAll('#vt button').forEach(b=>b.onclick=()=>{NS.VS.typ=b.dataset.t;document.querySelectorAll('#vt button').forEach(x=>x.classList.toggle('on',x===b))})}
function saveVessel_L1(id){const i=getI(id);const n=Math.max(1,Math.round(num(val('vn'))||1));const u=val('vu');const c=num(val('vc'));if(!(c>0)){NS.$('#er').textContent='Bitte den Nenninhalt eingeben.';return}
const cap=toB(c,u);const setQ=i.unk||!(i.total>0);if(setQ){i.total=n*cap;i.unk=false}
let nr=Math.max(0,...i.vessels.filter(v=>v.typ===NS.VS.typ).map(v=>v.nr));for(let k=0;k<n;k++)i.vessels.push({id:uid(),typ:NS.VS.typ,nr:++nr,cap,ort:NS.VS.ort});
save();draw();toast(n+(n>1?' Gefäße':' Gefäß')+' hinzugefügt')}
function saveVessel(){return NS.saveVessel_L2.apply(this,arguments)}
function saveFill_L1(id,vid,u){const i=getI(id);const v=i.vessels.find(x=>x.id===vid);const n=num(val('fz'));if(n==null||n<0){NS.$('#er').textContent='Bitte einen Füllstand eingeben.';return}const nb=toB(n,u);if(nb>v.cap+1e-9){NS.$('#er').textContent='Der Füllstand ist größer als der Nenninhalt ('+fmt(v.cap,i.kind)+').';return}
i.total=Math.max(0,i.total+(nb-v.amount));v.amount=nb;v.ort=NS.VS.ort;save();draw()}
function saveFill(){return NS.saveFill_L2.apply(this,arguments)}
function delVessel_L1(id,vid){const i=getI(id);i.vessels=i.vessels.filter(x=>x.id!==vid);save();draw()}
function delVessel(){return NS.delVessel_L2.apply(this,arguments)}
/* ---------- Bezug, Einkaufsliste ---------- */
function sheetBezug0(id,bid){const i=getI(id);const old=bid?i.bezug.find(x=>x.id===bid):null;const u=defUnit(i.kind);const ls=Object.keys(NS.S.lief);
openSheet(`<h2>${old?'Neuer Preis / Bezug':'Bezugsquelle hinzufügen'}</h2>
<label class="fld"><span>Lieferant</span><select id="f1" data-change="value___n_newLiefFromBezug" data-change-a0="${id}" data-change-a1="${bid||''}">${NS.liefOpts(NS.BZPRE||(old?old.lief:''))}</select></label>
<label class="fld"><span>Hersteller-/Artikelnummer (optional)</span><input id="f2" value="${NS.esc(old?old.nr:'')}"></label>
<div class="two"><label class="fld"><span>Preis in €</span><input id="f3" inputmode="decimal"></label><label class="fld"><span>für Menge</span><input id="f4" inputmode="decimal" value="${old?NS.nf(old.menge/NS.U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="f5">${allUnits(u)}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveBezug" data-click-a0="${id}">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>
${old?NS.tierHist(i,old):''}<div class="hint">Jeder Preis wird mit Datum gespeichert, so entsteht ein Preisverlauf. Die Einheit kann Gewicht, Volumen oder Stück sein. Der Preisvergleich berücksichtigt nur Angebote in der Einheitenart deines Bestands.</div>`)}
function saveBezug_L1(id){const i=getI(id);const l=val('f1').trim(),p=num(val('f3')),m=num(val('f4'));if(!l||l==='__n'){NS.$('#er').textContent='Bitte einen Lieferanten angeben.';return}if(!(p>=0)||!(m>0)){NS.$('#er').textContent='Bitte Preis und Menge angeben.';return}
i.bezug.push({id:uid(),lief:l,nr:val('f2').trim(),preis:p,menge:NS.bzM(i,m,val('f5')),kind:NS.bzK(i,val('f5')),datum:today()});if(!NS.S.lief[l])NS.S.lief[l]={frei:0,versand:0};save();draw()}
function saveBezug(){return NS.saveBezug_L2.apply(this,arguments)}
function sheetShop_L1(id){const i=getI(id);const u=defUnit(i.kind);const ls=[...new Set(i.bezug.map(x=>x.lief))];const ch=cheapest(i);
openSheet(`<h2>Auf Einkaufsliste</h2><div style="font-size:.9rem;font-weight:500;margin-bottom:2px">${NS.esc(i.name)}</div><div class="s">Aktuell im Lager: ${fmt(i.total,i.kind)}. Du kannst den Rohstoff auch setzen, wenn noch etwas da ist.</div>
<div class="two"><label class="fld"><span>Menge</span><input id="f1" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="f2">${NS.unitSelD(i,u)}</select></label></div>
<label class="fld"><span>Lieferant</span><select id="f3"><option value="">– offen –</option>${ls.map(l=>`<option ${ch&&ch.x.lief===l?'selected':''}>${NS.esc(l)}</option>`).join('')}</select></label>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveShop" data-click-a0="${id}">Hinzufügen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function sheetShop(){return NS.sheetShop_L2.apply(this,arguments)}
function saveShop_L1(id){const a=num(val('f1'));if(!(a>0)){NS.$('#er').textContent='Bitte eine Menge eingeben.';return}NS.S.shop.push({id:uid(),item:id,menge:NS.densB(getI(id),a,val('f2')),lief:val('f3')});save();NS.closeSheet();toast('Zur Einkaufsliste hinzugefügt')}
function saveShop(){return NS.saveShop_L2.apply(this,arguments)}
function sheetDel(id){const i=getI(id);openSheet(`<h2>Rohstoff entfernen?</h2><div style="font-size:.9rem">„${NS.esc(i.name)}“ wird mit allen Gefäßen, Texten und Preisen aus deinem Lager gelöscht. Der Katalog bleibt unverändert.</div><div class="btns"><button class="btn danger" data-click="doDel" data-click-a0="${id}">Entfernen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function doDel_L1(id){NS.S.items=NS.S.items.filter(i=>i.id!==id);NS.S.shop=NS.S.shop.filter(s=>s.item!==id);save();tab('lager')}
function doDel(){return NS.doDel_L2.apply(this,arguments)}
/* ---------- Einkauf ---------- */
const cost=(s,l)=>{const i=getI(s.item);const b=tiers(i).filter(x=>x.lief===l&&x.kind===i.kind).sort((a,b)=>per(a).v-per(b).v)[0];return b?s.menge*b.preis/b.menge:null};
NS.cost=cost;
function einkauf(){const m=NS.$('#main');const rows=NS.S.shop.filter(s=>getI(s.item));
const sug=NS.S.items.filter(needs);
const sugc=sug.length?`<div class="card" style="padding:12px 14px;margin-top:12px;display:flex;align-items:center;gap:12px">${NS.ic('pie','var(--ambt)',24)}<div style="flex:1;font-size:.85rem"><b style="font-weight:600">${sug.length}</b> unter Mindestbestand, noch nicht auf der Liste</div><button class="btn" style="height:38px;font-size:.82rem" data-click="sheetSug">Anzeigen</button></div>`:'';
const head=`<div style="display:flex;justify-content:space-between;align-items:center"><span class="cap">${rows.length} Posten auf der Liste</span><span><button class="lnk" style="margin-right:16px" data-click="sheetExpShop">Export</button><button class="lnk" data-click="sheetAddShop">+ Rohstoff</button></span></div>
<div class="seg" style="margin-top:8px"><button class="${NS.E.mode==='liste'?'on':''}" data-click="E_mode_liste">Alle Rohstoffe</button><button class="${NS.E.mode==='lief'?'on':''}" data-click="E_mode_lief">Nach Lieferant</button></div>${sugc}`;
if(!rows.length){m.innerHTML=head+`<div class="card" style="padding:24px;text-align:center;color:var(--sub);margin-top:14px">Die Einkaufsliste ist leer.<br>Füge Rohstoffe über „+ Rohstoff“ oder auf der Rohstoff-Seite hinzu.</div>`;return}
let body='';
if(NS.E.mode==='liste'){let est=0;
body=`<div class="card" style="margin-top:14px;overflow:hidden">${rows.map(s=>{const i=getI(s.item);const ls=[...new Set(i.bezug.map(x=>x.lief))];const c=s.lief?cost(s,s.lief):null;const pr=ls.map(x=>({x,c:cost(s,x)}));const valid=pr.filter(p=>p.c!=null).map(p=>p.c);const minc=valid.length?Math.min(...valid):Infinity;if(c!=null)est+=c;else if(isFinite(minc))est+=minc;
return `<div style="padding:12px 14px;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:8px"><div style="min-width:0;cursor:pointer" data-click="go_artikel" data-click-a0="${i.id}"><div style="font-weight:500;font-size:.92rem;overflow-wrap:anywhere">${NS.esc(i.name)}</div><div class="s">${fmt(s.menge,i.kind)} · im Lager ${fmt(i.total,i.kind)}${c!=null?' · <b style="color:var(--txt);font-weight:600">'+NS.eur(c)+'</b>':''}</div></div><div style="display:flex;flex:none"><button class="gk" data-click="sheetBought" data-click-a0="${s.id}">${NS.ic('import','#fff',19)}Gekauft</button><button class="ib" style="width:34px;height:34px" data-click="delShop" data-click-a0="${s.id}" aria-label="Entfernen">${NS.ic('trash','var(--sub)',22)}</button></div></div>
<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${pr.map(p=>`<button class="pill ${p.x===s.lief?'on':''}" data-l="${NS.esc(p.x)}" data-click="setLief_dataset_l" data-click-a0="${s.id}">${NS.esc(p.x)}${p.c!=null?' · '+NS.eur(p.c):''}${ls.length>1&&p.c===minc?' ✓':''}</button>`).join('')||'<span class="s">Kein Bezug erfasst</span>'}</div></div>`}).join('')}</div>
<div style="display:flex;justify-content:space-between;margin:12px 4px 0"><span class="s">Geschätzte Summe (ohne Versand)</span><b style="font-weight:600">${NS.eur(est)}</b></div>`}
else{const groups={};rows.forEach(s=>{(groups[s.lief||'']=groups[s.lief||'']||[]).push(s)});const order=Object.keys(groups).sort((a,b)=>(a===''?1:0)-(b===''?1:0));
body=order.map(l=>{const g=groups[l];const sum=g.reduce((a,s)=>a+(cost(s,l)||0),0);const cfg=NS.S.lief[l]||{frei:0,versand:0};let prog='';
if(l){if(cfg.frei>0){const rest=cfg.frei-sum;prog=`<div class="bar"><div style="width:${Math.min(100,sum/cfg.frei*100)}%"></div></div><div class="s" style="margin-top:6px;color:${rest>0?'var(--ambt)':'var(--pri)'}">${rest>0?`Noch ${NS.eur(rest)} bis versandkostenfrei`:'Versandkostenfrei erreicht'}</div>`}else prog=`<div class="s" style="margin-top:6px">Versandregeln nicht hinterlegt</div>`}
const total=sum+(l&&cfg.frei>0&&sum<cfg.frei?cfg.versand:0);
return `<div class="card" style="margin-top:14px;overflow:hidden"><div style="padding:12px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center"><b style="font-weight:600">${l?NS.esc(l):'Lieferant offen'}</b>${l?`<button class="lnk" data-l="${NS.esc(l)}" data-click="sheetLief_dataset_l">Versand ›</button>`:''}</div>
${g.map(s=>{const i=getI(s.item);const c=l?cost(s,l):null;return `<div style="padding:10px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:8px"><div style="font-size:.9rem;font-weight:500;min-width:0;overflow-wrap:anywhere">${NS.esc(i.name)}<div class="s" style="font-weight:400">${fmt(s.menge,i.kind)}</div></div><div style="font-size:.88rem">${c!=null?NS.eur(c):''}</div></div>`}).join('')}
<div style="padding:12px 14px"><div style="display:flex;justify-content:space-between"><span class="s">Summe${l&&cfg.frei>0&&sum<cfg.frei?' inkl. '+NS.eur(cfg.versand)+' Versand':''}</span><b style="font-weight:600">${l?NS.eur(total):''}</b></div>${prog}</div></div>`}).join('')}
m.innerHTML=head+body}
function sugAmount(i){return i.min>0?Math.max(i.min*2-i.total,i.min):(i.kind==='w'||i.kind==='v'?100:1)}
function sheetSug(){const sug=NS.S.items.filter(needs);if(!sug.length){NS.closeSheet();return}openSheet(`<h2>Unter Mindestbestand</h2><div class="s" style="margin-bottom:6px">Wähle aus, was auf die Einkaufsliste soll.</div>${sug.map(i=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="sg" value="${i.id}" checked><div style="flex:1;min-width:0"><div style="font-weight:500;overflow-wrap:anywhere">${NS.esc(i.name)}</div><div class="s">${fmt(i.total,i.kind)}${i.min?' · Min. '+fmt(i.min,i.kind):''} · Vorschlag ${fmt(sugAmount(i),i.kind)}</div></div></label>`).join('')}<div class="btns"><button class="btn" data-click="addSelected">Auf die Liste setzen</button></div>`)}
function addSelected(){const ids=[...document.querySelectorAll('.sg:checked')].map(e=>e.value);ids.forEach(id=>{const i=getI(id);const c=cheapest(i);NS.S.shop.push({id:uid(),item:id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();NS.closeSheet();tab('einkauf');toast('Auf die Liste übernommen')}
function addSuggest(){NS.S.items.filter(needs).forEach(i=>{const c=cheapest(i);NS.S.shop.push({id:uid(),item:i.id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();tab('einkauf');toast('Auf die Liste übernommen')}
function setLief(id,l){const s=NS.S.shop.find(x=>x.id===id);s.lief=s.lief===l?'':l;save();einkauf()}
function delShop_L1(id){NS.S.shop=NS.S.shop.filter(x=>x.id!==id);save();einkauf()}
function delShop(){return NS.delShop_L2.apply(this,arguments)}
function sheetLief(l){const c=NS.S.lief[l]||{frei:0,versand:0};openSheet(`<h2>Versand: ${NS.esc(l)}</h2><label class="fld"><span>Versandkostenfrei ab (€)</span><input id="f1" inputmode="decimal" value="${c.frei||''}"></label><label class="fld"><span>Versandkosten darunter (€)</span><input id="f2" inputmode="decimal" value="${c.versand||''}"></label><div class="btns"><button class="btn" id="sv">Speichern</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);
NS.$('#sv').onclick=()=>{NS.S.lief[l]={frei:num(val('f1'))||0,versand:num(val('f2'))||0};save();NS.closeSheet();einkauf()}}
function sheetAddShop(){openSheet(`<h2>Rohstoff zur Einkaufsliste</h2><input id="as" placeholder="Rohstoff im Lager suchen …" autocomplete="off" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit"><div id="ah"></div>`);
const f=()=>{const q=val('as').trim().toLowerCase();const l=NS.S.items.filter(i=>!q||i.name.toLowerCase().includes(q)).slice(0,8);NS.$('#ah').innerHTML=l.map(i=>`<div class="hit" data-click="sheetShop" data-click-a0="${i.id}"><b>${NS.esc(i.name)}</b><div class="s">${fmt(i.total,i.kind)} im Lager</div></div>`).join('')||'<div class="hint">Nichts gefunden.</div>'};NS.$('#as').oninput=f;f()}
function sheetBought(sid){const s=NS.S.shop.find(x=>x.id===sid);const i=getI(s.item);const u=pickU(s.menge,i.kind);openSheet(`<h2>Gekauft</h2><div style="font-size:.9rem;font-weight:500">${NS.esc(i.name)}</div>
<div class="two"><label class="fld"><span>Gelieferte Menge</span><input id="b1" inputmode="decimal" value="${NS.nf(s.menge/NS.U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="b2">${NS.unitSelD(i,u)}</select></label></div>
<label class="chk"><input type="checkbox" id="b3" checked> Zum Lagerbestand addieren</label><div class="hint">Setzt außerdem „Zuletzt bestellt“ auf heute und nimmt den Rohstoff von der Liste.</div>
<div class="btns"><button class="btn" data-click="doBought" data-click-a0="${sid}">Eintragen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function doBought_L1(sid){const s=NS.S.shop.find(x=>x.id===sid);const i=getI(s.item);const n=num(val('b1'));if(n>0&&NS.$('#b3').checked){i.total+=NS.densB(i,n,val('b2'));i.unk=false}i.ordered=today();NS.S.shop=NS.S.shop.filter(x=>x.id!==sid);save();NS.closeSheet();einkauf();toast('Eingetragen')}
function doBought(){return NS.doBought_L2.apply(this,arguments)}
function exportText(l){const rows=NS.S.shop.filter(s=>getI(s.item)&&(l==='*'||s.lief===l));const g={};rows.forEach(s=>{(g[s.lief||'Lieferant offen']=g[s.lief||'Lieferant offen']||[]).push(s)});return Object.keys(g).map(k=>k+'\n'+g[k].map(s=>'- '+getI(s.item).name+': '+fmt(s.menge,getI(s.item).kind)).join('\n')).join('\n\n')}
function sheetExport_L1(){openSheet(`<h2>Export</h2>`+[['cart','Einkaufsliste','Nach Lieferant oder als ganze Liste',"sheetExpShop"],['export','Bestandstabelle','Mit Filter, als Excel, CSV oder Text',"sheetExpStock"],['shield','Sicherung der ganzen App','Zum Wiederherstellen, z. B. auf einem neuen Handy',"sheetBackup"]].map(x=>`<div class="row" style="padding:0 2px" ${NS.CA(x[3])}><div style="width:32px;display:flex;justify-content:center">${NS.ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b><div class="s">${x[2]}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`).join(''))}
function sheetExport(){return NS.sheetExport_L3.apply(this,arguments)}
function showExport(l){const t=exportText(l);openSheet(`<h2>Einkaufsliste</h2><textarea id="bk" readonly style="width:100%;height:170px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.85rem">${NS.esc(t)}</textarea><div class="btns"><button class="btn" data-click="cp">${NS.ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
function cp(){const e=NS.$('#bk');e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast('Kopiert'),()=>{document.execCommand('copy');toast('Kopiert')})}catch(x){try{document.execCommand('copy');toast('Kopiert')}catch(_){}}}

/* ---------- Sprache ---------- */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
NS.reEsc=reEsc;
function prep(d){if(d.fb)return;d.fb=Object.keys(d.dict).filter(k=>k.length>=5).sort((a,b)=>b.length-a.length).map(k=>[new RegExp('(?<![\\p{L}])'+reEsc(k)+'(?![\\p{L}])','gu'),d.dict[k]]);d.pr=d.pats.map(p=>[new RegExp(p[0]),p[1]])}
const tmGet=s=>{const k=s.trim();if(!k)return null;const a=NS.S.tm&&NS.S.tm[k],b=typeof NS.RZIM!=='undefined'&&NS.RZIM&&NS.RZIM.tm&&NS.RZIM.tm[k];const e=a||b;return e&&e[NS.LANG]?e[NS.LANG]:null};
NS.tmGet=tmGet;
const tmOn=()=>{if(typeof NS.RZIM!=='undefined'&&NS.RZIM&&NS.RZIM.tm)return true;for(const k in (NS.S.tm||{}))return true;return false};
NS.tmOn=tmOn;
function trStr(s){const tv=tmGet(s);if(tv!==null)return s.replace(s.trim(),()=>tv);if(NS.LANG==='de')return s;const d=NS.LANGS[NS.LANG];if(!d)return s;prep(d);const k=s.trim();if(!k)return s;const r=d.dict[k];if(r!==undefined)return s.replace(k,()=>r);
for(const [re,rep] of d.pr)if(re.test(k))return s.replace(k,()=>k.replace(re,rep));
let out=k;for(const [re,rep] of d.fb)out=out.replace(re,()=>rep);return out===k?s:s.replace(k,()=>out)}
function trWalk(root){if((NS.LANG==='de'&&!tmOn())||!root)return;if(root.nodeType===3){trNode(root);return}if(root.nodeType!==1)return;
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const l=[];while(n=w.nextNode())l.push(n);l.forEach(trNode);
const els=root.matches&&root.matches('[placeholder],[aria-label],[title],optgroup')?[root]:[];root.querySelectorAll('[placeholder],[aria-label],[title],optgroup').forEach(e=>els.push(e));
els.forEach(e=>['placeholder','aria-label','title','label'].forEach(a=>{if(e.hasAttribute(a)){const v=e.getAttribute(a),r=trStr(v);if(r!==v)e.setAttribute(a,r)}}))}
function trNode(n){const p=n.parentElement;if(!p||/^(TEXTAREA|SCRIPT|STYLE)$/.test(p.tagName))return;const v=n.nodeValue;if(!v.trim())return;const tv=tmGet(v);if(tv!==null){n.nodeValue=v.replace(v.trim(),()=>tv);return}if(p.classList.contains('nm')||NS.LANG==='de')return;const r=trStr(v);if(r!==v)n.nodeValue=r}
NS.OBS=null;
function startI18n(){const app=NS.$('#app');NS.OBS=new MutationObserver(ms=>{if(NS.LANG==='de'&&!tmOn())return;NS.OBS.disconnect();ms.forEach(m=>{if(m.type==='characterData')trWalk(m.target);else m.addedNodes.forEach(trWalk)});NS.OBS.observe(app,{childList:true,subtree:true,characterData:true})});NS.OBS.observe(app,{childList:true,subtree:true,characterData:true})}
function setLang_L1(l){NS.LANG=l;NS.LOC=NS.locOf(l);NS.S.lang=l;document.documentElement.lang=l;save();NS.closeSheet();draw();trWalk(NS.$('#app'))}
function setLang(){return NS.setLang_L2.apply(this,arguments)}
function pickLang(){pick('Sprache',[['de','Deutsch'],['en','English'],['es','Español']],NS.LANG,setLang)}
/* ---------- Neu ---------- */
NS.NEU={c:null};
function sheetNeu_L1(pre,ean,foto){NS.NEU={c:null,ean:ean||'',foto:foto||''};openSheet(`<h2>Neuer Rohstoff</h2>
<input id="n1" autocomplete="off" placeholder="Name eingeben, z. B. Shea" value="${NS.esc(pre||'')}" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit;font-size:.95rem;background:var(--surf);color:var(--txt)">
<div class="cap" style="margin:14px 0 2px">Vorschläge aus dem Katalog</div><div id="hits"></div><button class="pill" style="margin-top:8px" data-click="sheetProduct">Aus Produktseite übernehmen</button>
<div class="two"><label class="fld"><span>Menge (optional)</span><input id="n2" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="n3">${allUnits('g')}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="saveNeu">Speichern</button><button class="btn sec" data-click="saveNeu_2">Als eigenen Rohstoff anlegen</button></div>`);
NS.$('#n1').oninput=()=>{NS.NEU.c=null;hits()};hits();setTimeout(()=>NS.$('#n1').focus(),50)}
function sheetNeu(){return NS.sheetNeu_L3.apply(this,arguments)}
function hits(){const q=val('n1').trim().toLowerCase();const h=NS.$('#hits');if(!q){h.innerHTML='<div class="hint" style="padding:8px 0">Tippe einen Namen – der Katalog enthält '+NS.CAT.length+' Einträge.</div>';return}
const terms=q.split(/\s+/).filter(Boolean);const l=NS.CAT.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).slice(0,10).map(x=>x.c);
h.innerHTML=l.length?l.map(c=>`<div class="hit ${NS.NEU.c===c.id?'on':''}" data-click="pickHit" data-click-a0="${c.id}"><b>${NS.esc(c.n)}</b><div class="s">Katalog · ${NS.esc(c.k)}${NS.S.items.some(i=>i.cid===c.id)?' · schon im Lager':''}</div></div>`).join(''):'<div class="hint" style="padding:8px 0">Kein Treffer – du kannst ihn als eigenen Rohstoff anlegen.</div>'}
function pickHit(id){NS.NEU.c=id;const c=NS.CM[id];NS.$('#n1').value=c.n;NS.$('#n3').value=c.u==='ml'?'ml':'g';hits()}
function saveNeu_L1(own){const name=val('n1').trim();if(!name){NS.$('#er').textContent='Bitte mindestens einen Namen eingeben.';return}
const a=num(val('n2'));const u=val('n3');const kind=NS.U[u].k;const ab=a>0?toB(a,u):0;
let c=!own&&NS.NEU.c?NS.CM[NS.NEU.c]:null;if(!own&&!c)c=NS.CAT.find(x=>x.n.toLowerCase()===name.toLowerCase())||null;
let it=c?NS.S.items.find(i=>i.cid===c.id):null;
if(it){it.total+=ab}else{it=c?NS.mk(c,{kind,total:ab}):NS.mk(null,{name,kind,total:ab});NS.S.items.push(it)}
if(NS.NEU.ean&&!it.ean)it.ean=NS.NEU.ean;if(NS.NEU.foto)it.foto=NS.NEU.foto;save();NS.closeSheet();NS.stack=[];NS.R={name:'artikel',id:it.id,edit:!c&&!NS.NEU.c};draw();toast(c?'Aus Katalog übernommen':'Eigener Rohstoff angelegt')}
function saveNeu(){return NS.saveNeu_L4.apply(this,arguments)}
/* ---------- Mehr ---------- */
function sheetMehr_L1(){const g=(t,a)=>`<div class="cap" style="margin:12px 0 0">${t}</div>`+a.map(x=>`<div class="row" style="padding:0 2px" ${NS.CA(x[2])}><div style="width:32px;display:flex;justify-content:center">${NS.ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b></div>${NS.ic('chev','var(--sub)',18)}</div>`).join('');
const soonT="closeSheet_toast_Kommt";
openSheet(g('Arbeiten',[['tag','Etiketten &amp; Druck',"sheetLabels"],['cart','Einkaufsliste',"closeSheet_tab_einkauf"],['stat','Statistik',"closeSheet_go_stat"],['export','Export',"sheetExport"]])+g('Daten',[['import','Import',"__imp_click"],['shield','Sicherung',"sheetBackup"],['refresh','Katalog aktualisieren',"sheetCatUpd"],['trash','Alle Daten löschen',"sheetClear"]])+g('App',[['gear','Einstellungen',"sheetSettings"],['book','Anleitung',"sheetHilfe"],['info','Info',"sheetInfo"]])+'<input type="file" id="imp" accept=".json,.csv,.xlsx,.txt,.tsv,text/csv,application/json" style="display:none" data-change="doImport">')}
/* Rückweg zur Plattform: nur wenn die Seite unter /tools/inciheinz/ läuft (Hub von AIUIheinz), nicht als eigenständige App. Erster Eintrag unter Mehr. */
function hubPfad(){return /^\/tools\/inciheinz(\/|$)/.test(location.pathname)}
function hubRueckweg(){if(!hubPfad())return;const s=document.getElementById('sheet');if(!s||s.querySelector('[data-click="hubZurueck"]'))return;const g=s.querySelector('.grab');if(!g)return;
g.insertAdjacentHTML('afterend','<div class="row" style="padding:6px 2px" data-click="hubZurueck"><div style="width:32px;display:flex;justify-content:center">'+NS.ic('back','var(--pri)',22)+'</div><div class="t"><b>Heinz UI</b><div class="s">Zurück zur Startseite</div></div>'+NS.ic('chev','var(--sub)',18)+'</div>');
try{NS.trWalk(g.nextElementSibling)}catch(e){}}
function sheetMehr(){const r=NS.sheetMehr_L10.apply(this,arguments);hubRueckweg();return r}
Object.assign(NS.ACTIONS,{
  "hubZurueck":function(event,a){location.href='/'}
});
function doExportOld(){const j=JSON.stringify(NS.S);openSheet(`<h2>Sicherung</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text und speichere ihn in einer Datei (.json). Zum Wiederherstellen unter Mehr › Import wählen.</div><textarea id="bk" readonly style="width:100%;height:140px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.72rem">${NS.esc(j)}</textarea><div class="btns"><button class="btn" data-click="cp">${NS.ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" data-click="closeSheet">Schließen</button></div>`)}
function doImportOld(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!d.items)throw 0;NS.S=d;NS.S.items=NS.S.items.map(normI);save();tab('lager');toast('Sicherung eingelesen')}catch(e){toast('Datei nicht lesbar')}})}
function sheetSettings_L1(){openSheet(`<h2>Einstellungen</h2><div class="cap" style="margin:0 0 4px">Sprache</div><button class="selbtn" data-click="pickLang"><span>${{de:'Deutsch',en:'English',es:'Español'}[NS.LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button><div style="height:18px"></div><div class="cap" style="margin:0 0 4px">Lagerorte</div><div class="s" style="margin-bottom:6px">Diese Orte kannst du bei Gefäßen auswählen.</div>${NS.S.orte.map((o,n)=>`<div class="row" style="padding:0 2px;cursor:default"><div class="t"><b>${NS.esc(o)}</b></div><button class="ib" style="color:var(--sub)" data-click="delOrt" data-click-a0="${n}" aria-label="Entfernen">${NS.ic('x','var(--sub)',20)}</button></div>`).join('')||'<div class="s">Noch keine Orte.</div>'}
<div style="display:flex;gap:8px;margin-top:12px"><input id="no" placeholder="Neuer Lagerort, z. B. Schuhkarton" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" data-click="addOrt">Hinzufügen</button></div><div style="height:22px"></div><div class="cap" style="margin:0 0 4px">Lieferanten</div><div class="s" style="margin-bottom:6px">Versandkosten und Webseite je Lieferant. Neue legst du auch direkt bei der Bezugsquelle an.</div>${NS.liefsHtml()}<button class="pill" style="margin-top:10px" data-click="LIEFCB_sheetLiefEdit">+ Lieferant hinzufügen</button><div style="height:22px"></div><label class="chk" style="margin:0 0 4px"><input type="checkbox" ${NS.S.expert?'checked':''} data-change="S_expert_checked_3"> Expertenmodus (Entwickleroptionen)</label>${NS.S.expert?NS.expertCard():'<div style="height:14px"></div>'}`)}
function sheetSettings(){return NS.sheetSettings_L5.apply(this,arguments)}
function addOrt(){const v=val('no').trim();if(!v)return;if(!NS.S.orte.includes(v))NS.S.orte.push(v);save();sheetSettings()}
function delOrt(n){NS.S.orte.splice(n,1);save();sheetSettings()}
function sheetClear(){openSheet(`<h2>Alle Daten löschen?</h2><div style="font-size:.9rem">Entfernt die Beispielartikel und alles, was du angelegt hast. Der Katalog bleibt.</div><div class="btns"><button class="btn danger" data-click="S_items_shop">Alles löschen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function sheetInfo(){openSheet(`<h2>INCIheinz – Prototyp</h2><div style="font-size:.88rem;line-height:1.5">Version 1.0 (Web-App)<br>Katalog 0.3 · ${NS.CAT.length} Einträge<br><br>Alle Lagerdaten und eigenen Texte bleiben auf diesem Gerät im Browser. Preise und Artikelnummern der Beispieldaten sind Platzhalter. Der Katalog enthält nur Namen, INCI und Kategorien; unbestätigte INCI sind als „ungeprüft“ markiert.</div>`)}
function scan(){NS.$('#main').innerHTML=`<div class="scan"><div class="vf"></div><div style="display:flex;gap:22px;justify-content:center;margin-bottom:14px;color:#fff">${NS.ic('cam','#fff',40)}${NS.ic('barcode','#fff',40)}${NS.ic('photo','#fff',40)}</div><div style="font-size:.88rem">Kamera-Scan (Barcode, QR, Etikett) ist in diesem Prototyp noch nicht aktiv.</div><button class="btn" style="margin-top:18px;background:#7FC59B;color:#0F1A14" data-click="sheetNeu_2">Stattdessen Rohstoff per Name anlegen</button></div>`}
Object.assign(NS.ACTIONS,{
  "sheetNeu_2":function(event,a){sheetNeu()},
  "closePick":function(event,a){closePick()},
  "doPick":function(event,a){doPick(NS.V(a[0]))},
  "Q_seg_lager":function(event,a){NS.Q.seg=NS.V(a[0]);lager()},
  "Q_seg_lager_2":function(event,a){NS.Q.seg=0;lager()},
  "Q_view_uebersicht":function(event,a){NS.Q.view='uebersicht';lager()},
  "Q_view_liste":function(event,a){NS.Q.view='liste';lager()},
  "saveCols":function(event,a){saveCols()},
  "Q_seg_lager_3":function(event,a){NS.Q.seg=2;lager()},
  "go_check":function(event,a){go('check','')},
  "Q_cat_dataset":function(event,a){NS.Q.cat=this.dataset.k;NS.Q.view='liste';lager()},
  "pickCatFilter":function(event,a){pickCatFilter()},
  "pickGap":function(event,a){pickGap()},
  "pickSort":function(event,a){pickSort()},
  "Q_dir_lbody":function(event,a){NS.Q.dir*=-1;lbody()},
  "sheetCols":function(event,a){sheetCols()},
  "lagerReset":function(event,a){NS.lagerReset();return false},
  "setSort_name":function(event,a){setSort('name')},
  "sheetNeu_Q_q":function(event,a){sheetNeu(NS.Q.q)},
  "go_check_dataset":function(event,a){go('check',this.dataset.k)},
  "ckAll":function(event,a){NS.ckAll()},
  "toggleCat":function(event,a){toggleCat(a[0])},
  "sheetBezug":function(event,a){NS.sheetBezug(a[0],a[1])},
  "sheetVessel":function(event,a){sheetVessel(a[0],a[1])},
  "pickArtOrt":function(event,a){NS.pickArtOrt()},
  "href_https_www":function(event,a){this.href='https://www.google.com/search?q='+encodeURIComponent((val('f_name')||'')+' INCI')},
  "sheetPaste":function(event,a){sheetPaste()},
  "sheetProduct_2":function(event,a){NS.sheetProduct(a[0])},
  "inciConfirm":function(event,a){NS.inciConfirm(a[0])},
  "cancelEdit":function(event,a){cancelEdit()},
  "saveArt":function(event,a){saveArt(a[0])},
  "sheetMenge":function(event,a){sheetMenge(a[0])},
  "sheetShop":function(event,a){sheetShop(a[0])},
  "used":function(event,a){used(a[0])},
  "labelFor":function(event,a){NS.labelFor(a[0])},
  "sheetVessel_2":function(event,a){sheetVessel(a[0])},
  "sheetBezug_2":function(event,a){NS.sheetBezug(a[0])},
  "R_edit_draw":function(event,a){NS.R.edit=true;draw()},
  "sheetDel":function(event,a){sheetDel(a[0])},
  "R_edit_draw_2":function(event,a){NS.R.edit=false;draw()},
  "saveMenge":function(event,a){saveMenge(a[0])},
  "pickOrt":function(event,a){pickOrt()},
  "saveVessEdit":function(event,a){NS.saveVessEdit(a[0],a[1])},
  "delVessel":function(event,a){delVessel(a[0],a[1])},
  "saveVessel":function(event,a){saveVessel(a[0])},
  "value___n_newLiefFromBezug":function(event,a){if(this.value==='__n')NS.newLiefFromBezug(a[0],a[1])},
  "saveBezug":function(event,a){saveBezug(a[0])},
  "saveShop":function(event,a){saveShop(a[0])},
  "doDel":function(event,a){doDel(a[0])},
  "sheetSug":function(event,a){sheetSug()},
  "sheetAddShop":function(event,a){sheetAddShop()},
  "E_mode_liste":function(event,a){NS.E.mode='liste';einkauf()},
  "E_mode_lief":function(event,a){NS.E.mode='lief';einkauf()},
  "sheetBought":function(event,a){sheetBought(a[0])},
  "delShop":function(event,a){delShop(a[0])},
  "setLief_dataset_l":function(event,a){setLief(a[0],this.dataset.l)},
  "sheetLief_dataset_l":function(event,a){sheetLief(this.dataset.l)},
  "addSelected":function(event,a){addSelected()},
  "doBought":function(event,a){doBought(a[0])},
  "cp":function(event,a){cp()},
  "saveNeu":function(event,a){saveNeu(0)},
  "saveNeu_2":function(event,a){saveNeu(1)},
  "pickHit":function(event,a){pickHit(a[0])},
  "S_expert_checked_3":function(event,a){NS.S.expert=this.checked;save();sheetSettings()},
  "S_items_shop":function(event,a){NS.S={items:[],shop:[],lief:{'Dragon Spice':{frei:0,versand:0},'Spinnrad':{frei:0,versand:0}},seeded:true};save();tab('lager')},
  "Q_seg_lager_4":function(event,a){NS.Q.seg=1;lager()},
  "setSort":function(event,a){setSort(a[0])},
  "pickKat":function(event,a){pickKat()},
  "pickForm":function(event,a){pickForm()},
  "closeSheet_toast_Kommt":function(event,a){NS.closeSheet();toast('Kommt in einer späteren Version')}
});
