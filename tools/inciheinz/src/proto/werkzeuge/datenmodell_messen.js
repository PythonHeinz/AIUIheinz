/* Misst das tatsächliche Datenmodell aus einem geladenen Zustand: je Sammlung und je Feld Typ, Häufigkeit, Beispiel.
   Aufruf (aus dem Repo-Stamm, nach src/build.sh):  node src/proto/werkzeuge/datenmodell_messen.js [ausgabe.json]
   Lädt Testbestand Heinz (Rezepte, Chargen) und Testbestand Sonja, dann zählt es. Nur Lesen, die App-Dateien bleiben unverändert. */
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('file:///mnt/user-data/outputs/netlify/index.html');await p.waitForTimeout(1200);
const out=await p.evaluate(()=>{
  S.expert=true;try{demoLoad()}catch(e){}try{tbsLoad()}catch(e){}
  const typ=v=>v===null?'null':Array.isArray(v)?'array':typeof v;
  const kurz=v=>{if(typeof v==='string')return v.length>40?v.slice(0,37)+'…['+v.length+']':v;if(typeof v==='object'&&v)return Array.isArray(v)?'['+v.length+']':'{'+Object.keys(v).slice(0,4).join(',')+'}';return v};
  const census=(liste,name)=>{const m={};liste.forEach(o=>{if(!o||typeof o!=='object')return;Object.keys(o).forEach(k=>{const e=m[k]=m[k]||{n:0,typen:{},bsp:undefined,maxlen:0};e.n++;const t=typ(o[k]);e.typen[t]=(e.typen[t]||0)+1;if(e.bsp===undefined&&o[k]!==''&&o[k]!==null)e.bsp=kurz(o[k]);if(typeof o[k]==='string')e.maxlen=Math.max(e.maxlen,o[k].length)})});return {anzahl:liste.length,felder:m}};
  const r={};
  r.items=census(S.items,'items');
  r.vessels=census([].concat(...S.items.map(i=>i.vessels||[])),'vessels');
  r.bezug=census([].concat(...S.items.map(i=>i.bezug||[])),'bezug');
  r.rez=census(S.rez||[],'rez');
  r.rez_vers=census([].concat(...(S.rez||[]).map(x=>x.vers||[])),'vers');
  r.rez_d=census([].concat(...(S.rez||[]).map(x=>(x.vers||[]).map(v=>v.d))),'d');
  r.rez_phasen=census([].concat(...(S.rez||[]).map(x=>[].concat(...(x.vers||[]).map(v=>(v.d&&v.d.phasen)||[])))),'phasen');
  r.rez_zutaten=census([].concat(...(S.rez||[]).map(x=>[].concat(...(x.vers||[]).map(v=>[].concat(...(((v.d&&v.d.phasen)||[]).map(ph=>ph.z||[]))))))),'zutaten');
  r.rez_module=census([].concat(...(S.rez||[]).map(x=>[].concat(...(x.vers||[]).map(v=>(v.d&&v.d.mod)||[])))),'module');
  r.chg=census(S.chg||[],'chg');
  r.shop=census(S.shop||[],'shop');
  r.lief=census(Object.keys(S.lief||{}).map(k=>Object.assign({_name:k},S.lief[k])),'lief');
  r.alts=census(Object.keys(S.alts||{}).map(k=>Object.assign({_key:k},S.alts[k])),'alts');
  r.oberste_felder=Object.keys(S).sort().map(k=>({feld:k,typ:typ(S[k]),groesse:JSON.stringify(S[k]||null).length}));
  // Verweise (relational): Felder, die auf ids anderer Sammlungen zeigen
  const ids=new Set(S.items.map(i=>i.id));
  r.verweise={zutat_item_gueltig:0,zutat_item_leer:0,zutat_item_fehlt:0};
  (S.rez||[]).forEach(x=>(x.vers||[]).forEach(v=>((v.d&&v.d.phasen)||[]).forEach(ph=>(ph.z||[]).forEach(z=>{if(z.item){if(ids.has(z.item))r.verweise.zutat_item_gueltig++;else r.verweise.zutat_item_fehlt++}else r.verweise.zutat_item_leer++}))));
  r.kopien={rezept_zutat_name_kopie:0,item_cid_gesetzt:S.items.filter(i=>i.cid).length,items:S.items.length};
  (S.rez||[]).forEach(x=>(x.vers||[]).forEach(v=>((v.d&&v.d.phasen)||[]).forEach(ph=>(ph.z||[]).forEach(z=>{if(z.n||z.name)r.kopien.rezept_zutat_name_kopie++}))));
  // Fotos: Felder mit data:image
  const fotos={};const scan=(o,pfad)=>{if(typeof o==='string'){if(/^data:image\//.test(o)){fotos[pfad]=fotos[pfad]||{n:0,bytes:0};fotos[pfad].n++;fotos[pfad].bytes+=o.length}}else if(Array.isArray(o)){o.forEach(x=>scan(x,pfad+'[]'))}else if(o&&typeof o==='object'){Object.keys(o).forEach(k=>scan(o[k],pfad?pfad+'.'+k:k))}};
  scan(S,'S');r.fotos_im_zustand=fotos;
  r.gesamt_zeichen=JSON.stringify(S).length;
  return r});
console.log(JSON.stringify({seitenfehler:errs,items:out.items.anzahl,rez:out.rez.anzahl,chg:out.chg.anzahl,gesamt_zeichen:out.gesamt_zeichen,fotos:out.fotos_im_zustand,verweise:out.verweise}));
const ziel=process.argv[2];if(ziel)fs.writeFileSync(ziel,JSON.stringify(out,null,1));
await b.close()})();
