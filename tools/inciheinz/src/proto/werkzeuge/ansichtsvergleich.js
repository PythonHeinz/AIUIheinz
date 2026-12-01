/* Vergleicht das gerenderte HTML von 30 Ansichten (Lager, Artikel, Einstellungen, Export, Rezepte, EN/ES …) zweier Auslieferungen mit Demodaten.
   Zufällige Ids, QR-Pfade, Artikelcodes, Datum und Build-Kennung werden maskiert. Erwartet: 'abweichend 0'.
   Aufruf:  NODE_PATH=<playwright> node src/proto/werkzeuge/ansichtsvergleich.js file:///tmp/alt/index.html file://<Repo>/index.html
   (3c-3: alt = Einzeldatei-Stand vor dem Umbau der Umhüllungen)
   Umzug Schritt 1: mit OHNE_HANDLER=1 werden vor dem Vergleich die Handler-Attribute (onclick=… bzw. data-click=…, data-click-a0=…) beider Seiten entfernt; die Handler selbst belegen t145 und die Aktionstabelle. */
const {chromium}=require('playwright');
const steps=[
 ['lager','tab("lager")'],['einkauf','tab("einkauf")'],['check','go("check")'],
 ['artikel','go("artikel",S.items[0].id)'],['artikel-edit','go("artikel",S.items[0].id);R.edit=true;draw()'],
 ['artikel2','R.edit=false;go("artikel",S.items[5].id)'],['artikel3','go("artikel",S.items[9].id)'],
 ['mehr','sheetMehr()'],['settings','sheetSettings()'],['export','sheetExport()'],['backup','sheetBackup()'],['labels','sheetLabels()'],
 ['neu','sheetNeu()'],['product','sheetProduct()'],['import','sheetImport&&sheetImport()'],['appset','sheetAppSet&&sheetAppSet()'],['stat','sheetStat&&sheetStat()'],
 ['rzlist','go("rezepte")'],['rzview','rzOpen&&rzOpen(S.rez[0].id)'],['rzed','rzEdit&&rzEdit(S.rez[0].id)'],['rzimport','sheetRzImport&&sheetRzImport()'],['rzexport','sheetRzExport&&sheetRzExport("pdf")'],
 ['ki','sheetKI&&sheetKI()'],['aus','sheetAus&&sheetAus()'],['guide','sheetGuide&&sheetGuide()'],['lager-en','setLang("en");tab("lager")'],['mehr-en','sheetMehr()'],['art-en','go("artikel",S.items[0].id)'],['rzview-en','rzOpen&&rzOpen(S.rez[0].id)'],['lager-es','setLang("es");tab("lager")'],
];
(async()=>{const b=await chromium.launch();const res={};
for(const u of process.argv.slice(2)){const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const e=[];p.on('pageerror',x=>e.push(String(x).slice(0,150)));
 await p.goto(u);await p.waitForTimeout(1500);
 await p.evaluate(()=>{S.expert=true;demoLoad();try{tbsLoad()}catch(e){};try{demoKiLoad&&demoKiLoad()}catch(e){}});
 const out=[];for(const [n,c] of steps){let h;try{h=await p.evaluate(c=>{try{eval(c)}catch(e){return 'FEHLER '+e.message}return document.getElementById('app').innerHTML},c)}catch(x){h='X '+x.message}
  await p.waitForTimeout(120);h=await p.evaluate(()=>document.getElementById('app').innerHTML);out.push([n,(process.env.OHNE_HANDLER?String(h).replace(/ on(click|input|change|pointerdown|pointerup|pointermove|toggle|keydown|focus)="[^"]*"/g,'').replace(/ data-(click|input|change|pointerdown|pointerup|pointermove|toggle|keydown|focus)(-a\d+)?="[^"]*"/g,''):String(h)).replace(/\b[a-z0-9]{7}\b/g,'ID').replace(/\b[A-Z0-9]{7}\b/g,'CODE').replace(/inci-build[^>]*/g,'').replace(/<path d="M1,1h7v1[^"]*"/g,'QR').replace(/\d{1,2}\.\d{1,2}\.20\d\d( \d\d:\d\d)?/g,'D').replace(/Version (0\.3 \(Bedienkonzept\)|1\.0 \(Web-App\))/g,'V')])}
 res[u]={out,e};await p.close()}
const [a,c]=Object.values(res);let diff=0;a.out.forEach(([n,h],i)=>{if(h!==c.out[i][1]){diff++;let k=0;while(k<h.length&&h[k]===c.out[i][1][k])k++;console.log('ABWEICHUNG',n,h.length,c.out[i][1].length,'bei',k,'\n  A:',h.slice(Math.max(0,k-40),k+90).replace(/\n/g,' '),'\n  B:',c.out[i][1].slice(Math.max(0,k-40),k+90).replace(/\n/g,' '))}});
console.log('Ansichten',a.out.length,'abweichend',diff,'Fehler A/B',a.e.length,c.e.length,a.e.slice(0,2),c.e.slice(0,2));await b.close()})()
