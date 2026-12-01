const {APP,BASE}=require('./app.js');
/* t137: Speicherschicht (src/lib/speicher.js): Zerlegen/Zusammensetzen, Migration, Abbruch, Medien. Lokaler http-Server (ES-Modul). */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const LIB=path.join(APP,'lib');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=u.startsWith('/lib/')?path.join(LIB,u.slice(5)):path.join(APP,u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
const e=path.extname(f);r.writeHead(200,{'content-type':e==='.html'?'text/html':e==='.json'?'application/json':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8767,x));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'});
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8767/index.html');await p.waitForTimeout(1200);
const o=await p.evaluate(async()=>{
  S.expert=true;demoLoad();tbsLoad();
  const M=await import('/lib/speicher.js');const r={};
  const alt=JSON.parse(JSON.stringify(S));
  let n=0;const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
  /* 1) Rundlauf ohne Fotos */
  const sp=await M.oeffnen({name:'t137a'});await sp.leeren();
  r.mig=await sp.migrieren(alt);r.zahl=await sp.zaehlen();
  r.gleich=M.kanonisch(await sp.exportAlt())===M.kanonisch(alt);
  r.sicherung=!!(await sp.lesen('alt_sicherung','S'));
  /* 2) Ids für Orte/Lieferanten, Umbenennen wirkt überall */
  const l=await sp.alle('lieferanten');const bz=(await sp.alle('bezug')).filter(x=>x.lief_id);
  r.liefIds=l.map(x=>x.k).every(k=>/^l_/.test(k));r.bezugMitId=bz.length;
  if(l[0]){l[0].name='UMBENANNT';await sp.schreiben('lieferanten',l[0])}
  const E=await sp.exportAlt();r.umbenannt=!!E.lief['UMBENANNT'];r.orteIds=(await sp.alle('orte')).every(o=>/^o_/.test(o.k));
  /* 3) Idempotent: erneut migrieren */
  r.mig2=(await sp.migrieren(alt)).ok;r.gleich2=M.kanonisch(await sp.exportAlt())===M.kanonisch(alt);
  /* 4) Mit Fotos (50 Rohstoffe + 1 Rezept) */
  const mitF=JSON.parse(JSON.stringify(alt));mitF.items.slice(0,50).forEach((i,x)=>i.foto=PNG.replace('AAAADUlE','AAAADUl'+String.fromCharCode(65+x%20)));
  mitF.rez[0].vers[0].d.photo=PNG;
  const sp2=await M.oeffnen({name:'t137b'});await sp2.leeren();
  r.migF=await sp2.migrieren(mitF);r.fotosKennzahl=M.kennzahlen(mitF).fotos;r.medien=(await sp2.zaehlen()).medien;
  r.gleichF=M.kanonisch(await sp2.exportAlt())===M.kanonisch(mitF);
  /* 5) Abbruch: kaputtes S -> ok false, Speicher leer, Sicherung bleibt */
  const kaputt=JSON.parse(JSON.stringify(alt));kaputt.items.push(null);
  const sp3=await M.oeffnen({name:'t137c'});await sp3.leeren();
  const mk=await sp3.migrieren(kaputt);r.abbruch={ok:mk.ok,grund:!!mk.grund};const z=await sp3.zaehlen();r.abbruchLeer=z.items===0&&z.zutaten===0;r.abbruchSicherung=z.alt_sicherung===1;
  /* 6) Medien-Rückfall */
  const blob=new Blob(['abc'],{type:'image/jpeg'});const id=await sp3.medienSpeichern(blob,{groesse:'detail'});
  r.rueckfall=(await sp3.medienLesen(id,'liste')).groesse+'|'+(await sp3.medienLesen(id,'original')).groesse;
  await sp3.medienSpeichern(new Blob(['x'],{type:'image/jpeg'}),{id,groesse:'liste'});r.liste=(await sp3.medienLesen(id,'liste')).groesse;
  await sp3.medienLoeschen(id);r.geloescht=(await sp3.medienLesen(id))===null;
  /* 7) einzelne Operationen */
  await sp3.schreiben('orte',{k:'o_x',name:'X',_pos:0});r.einz=(await sp3.lesen('orte','o_x')).name;await sp3.loeschen('orte','o_x');r.weg=(await sp3.lesen('orte','o_x'))===undefined;
  return r});
console.log(JSON.stringify({o,seitenfehler:errs}));
const ok=o.mig.ok&&o.gleich&&o.sicherung&&o.liefIds&&o.umbenannt&&o.orteIds&&o.mig2&&o.gleich2&&o.migF.ok&&o.gleichF&&o.medien===20&&!o.abbruch.ok&&o.abbruch.grund&&o.abbruchLeer&&o.abbruchSicherung&&o.rueckfall==='detail|detail'&&o.liste==='liste'&&o.geloescht&&o.einz==='X'&&o.weg&&!errs.length;
console.log(ok?'OK':'FEHLER');await b.close();srv.close()})();
