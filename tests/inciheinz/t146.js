// t146 (Umzug Schritt 1): Rückweg zum Hub. Läuft die Seite unter /tools/inciheinz/, steht unter Mehr ganz oben „Heinz UI – Zurück zur Startseite“ (EN: Back to the start page) und führt nach „/“.
// Als eigenständige App (Wurzel-Adresse) fehlt der Eintrag. Der Test baut dafür unter einem Wegwerf-Ordner tools/inciheinz -> App und liefert ihn über einen eigenen Server aus.
const fs=require('fs'),os=require('os'),path=require('path'),{spawn}=require('child_process');const {APP}=require('./app.js');const {chromium}=require('playwright');
(async()=>{const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hub-'));fs.mkdirSync(path.join(tmp,'tools'));fs.symlinkSync(APP,path.join(tmp,'tools','inciheinz'));
fs.writeFileSync(path.join(tmp,'index.html'),'<!doctype html><title>Startseite</title><h1 id="start">Startseite</h1>');
const PORT=8803;const srv=spawn('python3',['-m','http.server',String(PORT),'--bind','127.0.0.1','-d',tmp],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
const b=await chromium.launch();const o={};const errs=[];
const hole=async(url,lang)=>{const p=await (await b.newContext({viewport:{width:412,height:900},serviceWorkers:'block'})).newPage();p.on('pageerror',e=>errs.push(String(e)));
  await p.goto(url);await p.waitForTimeout(1500);
  const r=await p.evaluate(async(lang)=>{if(lang)setLang(lang);tab('lager');sheetMehr();await new Promise(x=>setTimeout(x,300));sheetMehr();await new Promise(x=>setTimeout(x,300));const s=document.getElementById('sheet');
    const z=s.querySelectorAll('[data-click="hubZurueck"]');const e=z[0];return {anzahl:z.length,text:e?e.innerText.replace(/\s+/g,' ').trim():null,erster:e?e===[...s.querySelectorAll('.row')][0]:null}},lang);
  return {p,r}};
let x=await hole(`http://127.0.0.1:${PORT}/tools/inciheinz/index.html`);o.hub_de=x.r;
await x.p.evaluate(()=>{[...document.querySelectorAll('[data-click="hubZurueck"]')][0].click()});await x.p.waitForTimeout(800);o.nachKlick=await x.p.evaluate(()=>location.pathname+(document.getElementById('start')?' Startseite':' ?'));
x=await hole(`http://127.0.0.1:${PORT}/tools/inciheinz/index.html`,'en');o.hub_en=x.r;
x=await hole(`http://127.0.0.1:${PORT}/tools/inciheinz/index.html`,'es');o.hub_es=x.r;
x=await hole(`http://127.0.0.1:${PORT}/tools/inciheinz/`);o.hub_ordner=x.r.anzahl;
// eigenständig: App in der Wurzel eines zweiten Ordners
const tmp2=fs.mkdtempSync(path.join(os.tmpdir(),'solo-'));for(const f of fs.readdirSync(APP)){if(['js','css','lib','index.html','manifest.webmanifest','katalog.json','icon-192.png','icon-512.png'].includes(f))fs.symlinkSync(path.join(APP,f),path.join(tmp2,f))}
const srv2=spawn('python3',['-m','http.server','8804','--bind','127.0.0.1','-d',tmp2],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1500));
x=await hole('http://127.0.0.1:8804/index.html');o.solo=x.r;
o.seitenfehler=errs;console.log(JSON.stringify(o,null,1));await b.close();srv.kill();srv2.kill()})();
