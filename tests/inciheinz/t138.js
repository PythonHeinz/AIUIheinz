const {APP,BASE}=require('./app.js');
/* t138: Medienverwaltung (src/lib/medien.js): Größen, Original optional, Aufräumen, Platz. */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const LIB=path.join(APP,'lib');
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=u.startsWith('/lib/')?path.join(LIB,u.slice(5)):path.join(APP,u==='/'?'/index.html':u);if(!fs.existsSync(f)){r.writeHead(404);r.end();return}
const e=path.extname(f);r.writeHead(200,{'content-type':e==='.html'?'text/html':'text/javascript'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8768,x));
const b=await chromium.launch();const ctx=await b.newContext({serviceWorkers:'block'});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8768/index.html');await p.waitForTimeout(1000);
const o=await p.evaluate(async()=>{
  const SP=await import('/lib/speicher.js'),M=await import('/lib/medien.js');const r={};
  const bild=(w,h)=>new Promise(ok=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');for(let i=0;i<40;i++){x.fillStyle=`hsl(${i*9},70%,50%)`;x.fillRect(i*w/40,0,w/40,h)}c.toBlob(ok,'image/jpeg',.95)});
  const dim=async blob=>{const i=await createImageBitmap(blob);return [i.width,i.height]};
  const sp=await SP.oeffnen({name:'t138'});await sp.leeren();
  const gross=await bild(3000,2000);
  const id=await M.speichern(sp,gross,{original:true});
  r.g=[(await dim((await sp.medienLesen(id,'liste')).blob)),(await dim((await sp.medienLesen(id,'detail')).blob)),(await dim((await sp.medienLesen(id,'original')).blob))];
  const klein=await bild(300,200);const id2=await M.speichern(sp,klein);
  r.k=[await dim((await sp.medienLesen(id2,'liste')).blob),(await sp.medienLesen(id2,'detail')).groesse,(await sp.lesen('medien',id2)).groessen.join()];
  const hoch=await bild(1000,2000);const id3=await M.speichern(sp,hoch);r.h=[await dim((await sp.medienLesen(id3,'liste')).blob),await dim((await sp.medienLesen(id3,'detail')).blob),(await sp.lesen('medien',id3)).groessen.join()];
  r.info=await M.info(sp);r.infoOk=r.info.anzahl===3&&r.info.original>0&&r.info.gesamt===r.info.liste+r.info.detail+r.info.original;
  r.url=(await M.url(sp,id)).startsWith('blob:');
  r.origEntf=await M.originalEntfernen(sp,id);r.nachEntf=(await sp.lesen('medien',id)).groessen.join()+'|'+(await sp.medienLesen(id,'original')).groesse;
  r.bereinigt=await M.bereinigen(sp,new Set([id]));r.rest=(await sp.alle('medien')).map(m=>m.k===id).join();
  await sp.leeren();return r});
console.log(JSON.stringify({o,seitenfehler:errs}));
const ok=JSON.stringify(o.g)==='[[480,320],[1600,1067],[3000,2000]]'&&JSON.stringify(o.k)==='[[300,200],"liste","liste"]'&&JSON.stringify(o.h)==='[[240,480],[800,1600],"liste,detail"]'.replace('[800,1600]','[800,1600]')&&o.infoOk&&o.url&&o.origEntf&&o.nachEntf==='liste,detail|detail'&&o.bereinigt===2&&o.rest==='true'&&!errs.length;
console.log(ok?'OK':'FEHLER');await b.close();srv.close()})();
