const {APP}=require('./app.js');
/* t143: Phase 3d – Katalog hat genau eine Quelle (src/katalog_master.json): der eingebettete Grundkatalog (js/katalog-daten.js) und die Update-Datei (katalog.json) sind inhaltsgleich zur Quelle;
   Service-Worker-Version gehört zum Build-Stempel; jede Datei der Dateiliste existiert; "Katalog aktualisieren" findet über HTTP die Datei und meldet "aktuell". */
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const o={};const rd=f=>fs.readFileSync(path.join(APP,f),'utf8');
const master=JSON.parse(fs.readFileSync(path.join(APP,'src','katalog_master.json'),'utf8'));
const root=JSON.parse(rd('katalog.json'));
const kd=rd('js/katalog-daten.js');const cat=JSON.parse(kd.match(/^import \{NS\} from '\.\/ns\.js';\nNS\.CAT=(\[.*\]);\s*$/s)[1]);
o.quelle=master.items.length;o.versionQuelle=master.version;
o.rootGleichQuelle=JSON.stringify(root)===JSON.stringify(master);
o.eingebettetGleichQuelle=JSON.stringify(cat)===JSON.stringify(master.items);
const sw=rd('sw.js');const liste=JSON.parse(sw.match(/const SHELL=(\[.*?\]);/)[1]);
o.dateienFehlen=liste.filter(f=>f!=='./'&&!fs.existsSync(path.join(APP,f)));
const stampSw=(sw.match(/const CACHE='inciheinz-v[\d.]+-([\d-]+)'/)||[])[1];const stampHtml=(rd('index.html').match(/name="inci-build" content="([^"]+)"/)||[])[1];
o.stempel=stampSw&&stampSw===stampHtml;o.katalogJsInListe=liste.includes('js/katalog-daten.js');o.katalogJsonNichtImCache=!liste.includes('katalog.json');
const MIME={'.html':'text/html','.json':'application/json','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];const f=path.join(APP,u==='/'?'/index.html':u);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
r.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(x=>srv.listen(8773,x));
const b=await chromium.launch();const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.goto('http://localhost:8773/index.html');await p.waitForTimeout(1500);
o.laufzeitCat=await p.evaluate(()=>CAT.length);
await p.evaluate(()=>sheetCatUpd());await p.waitForTimeout(1500);
o.updText=await p.evaluate(()=>(document.querySelector('#cu')||{innerText:''}).innerText.slice(0,60));
o.fehler=errs;await b.close();srv.close();
const ok=o.rootGleichQuelle&&o.eingebettetGleichQuelle&&!o.dateienFehlen.length&&o.stempel&&o.katalogJsInListe&&o.katalogJsonNichtImCache&&o.laufzeitCat===o.quelle&&/aktuell/.test(o.updText)&&!errs.length;
console.log(JSON.stringify(o));console.log(ok?'t143 OK':'t143 FEHLER');process.exit(ok?0:1)})();
