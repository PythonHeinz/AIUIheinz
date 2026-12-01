const {APP}=require('./app.js');
/* t144: Speicherschicht mit EIGENEM Feld k in den Daten (Fehler 01.12.2026, Schattenmodus in der installierten App: "…not a valid key").
   Eigene Felder k (Text, Zahl, null, Objekt, Liste, Wahrheitswert) dürfen den Schlüssel nie überschreiben, der Rückweg ist verlustfrei,
   und ein Fehler beim Schreiben nennt Speicherbereich und Position. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=path.join(APP,u==='/'?'/index.html':u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
const e=path.extname(f);r.writeHead(200,{'content-type':e==='.html'?'text/html':e==='.json'?'application/json':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8774,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8774/index.html');await p.waitForTimeout(1200);
const o=await p.evaluate(async()=>{
  const M=await import('/lib/speicher.js');const r={};
  const KS=['Butter & Wachs',42,null,{a:1},[1,2],true,''];
  const S={items:[],rez:[],shop:[],lief:{},orte:['Keller'],alts:{},tm:{},chg:[],inv:[]};
  KS.forEach((kv,n)=>{S.items.push({id:'i'+n,name:'Stoff '+n,total:10+n,k:kv,vessels:[{art:'Glas',cap:100,ort:'Keller',k:kv}],bezug:[{lief:'L1',preis:n,k:kv}]})});
  S.items.push({name:'ohne Id',k:{x:'y'},vessels:[],bezug:[]});
  S.rez.push({id:'r1',name:'Rezept',k:null,vers:[{n:1,k:{v:1},d:{titel:'T',phasen:[{name:'A',z:KS.map((kv,n)=>({item:'i'+n,g:n,k:kv}))}]}}]});
  S.shop.push({id:'s1',name:'x',k:[1],lief:'L1'},{name:'ohne',k:false});
  S.lief.L1={ver:3,k:{z:1}};S.alts.a1={von:'x',zu:['y'],k:7};S.tm.t1={de:'a',k:null};
  S.chg.push({id:'c1',k:{q:1},rez:'r1'},{k:null});S.inv.push({k:{w:1},n:2},{n:3});
  const sp=await M.oeffnen({name:'t144a'});await sp.leeren();
  r.mig=await sp.migrieren(S);r.ok=!!r.mig.ok;
  r.gleich=M.kanonisch(await sp.exportAlt())===M.kanonisch(S);
  const z=await sp.zaehlen();r.zahl={items:z.items,vessels:z.vessels,bezug:z.bezug,zutaten:z.zutaten,versionen:z.versionen,rezepte:z.rezepte,chargen:z.chargen,inv:z.inv,einkauf:z.einkauf};
  r.zahlSoll={items:8,vessels:7,bezug:7,zutaten:7,versionen:1,rezepte:1,chargen:2,inv:2,einkauf:2};
  const alle=await sp.alle('items');r.schluesselText=alle.every(x=>typeof x.k==='string');r.gerettet=alle.filter(x=>'_k' in x).length;
  /* Fehlertext: Speicherbereich und Position */
  let msg='';try{await sp.viele([{op:'put',art:'items',obj:{k:'ok1',_pos:0}},{op:'put',art:'rezepte',obj:{k:{bad:1},_pos:4}}])}catch(e){msg=String(e.message)}
  r.msg=msg;r.msgOk=/Speicher "rezepte"/.test(msg)&&/Eintrag 2 von 2/.test(msg)&&/Position 4/.test(msg)&&/Objekt|object/.test(msg);
  r.nichtGeschrieben=!(await sp.lesen('items','ok1'));
  return r});
o.fehler=errs;await b.close();srv.close();
const ok=o.ok&&o.gleich&&o.schluesselText&&o.gerettet>0&&JSON.stringify(o.zahl)===JSON.stringify(o.zahlSoll)&&o.msgOk&&o.nichtGeschrieben&&!errs.length;
console.log(JSON.stringify(o));console.log(ok?'t144 OK':'t144 FEHLER');process.exit(ok?0:1)})();
