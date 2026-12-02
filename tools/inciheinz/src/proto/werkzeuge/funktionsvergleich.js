/* Vergleicht alle globalen Funktionen (Quelltext) der Einzeldatei-Variante mit der aufgeteilten App (Phase 3c-2b/3c-3).
   Hintergrund: Mit getrennten Skripten gilt das Hochziehen doppelter Deklarationen nicht mehr über Dateigrenzen; so ging unbemerkt die Rückgängig-Umhüllung einzelner Funktionen verloren.
   Aufruf nach src/build.sh (Pfad zu playwright über NODE_PATH):
     node src/proto/werkzeuge/funktionsvergleich.js file:///home/claude/work/proto/built.html file://<Repo>/index.html
   Erwartet: 'verschieden' enthält nur sheetInfo (Version im Build-Text). */
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const res=[];
for(const u of process.argv.slice(2)){const p=await b.newPage();await p.goto(u);await p.waitForTimeout(1500);
 res.push(await p.evaluate(()=>{const o={};for(const k of Object.getOwnPropertyNames(window)){try{const v=window[k];if(typeof v==='function'&&!/\[native code\]/.test(Function.prototype.toString.call(v)))o[k]=Function.prototype.toString.call(v)}catch(e){}}
  const g={};try{for(const k of ['S','R','LANG'])g[k]=typeof window[k]}catch(e){};return {fn:o}}));await p.close()}
const [a,c]=res;const ka=Object.keys(a.fn),kc=Object.keys(c.fn);
console.log('Funktionen',ka.length,kc.length);
console.log('nur einzeln:',ka.filter(k=>!(k in c.fn)).join(','));console.log('nur getrennt:',kc.filter(k=>!(k in a.fn)).join(','));
console.log('verschieden:',ka.filter(k=>k in c.fn&&a.fn[k]!==c.fn[k]).join(','));
/* Umzug Schritt 1: mit NORM=1 werden beide Seiten vergleichbar gemacht (Inline-Handler -> data-…, Namensraum NS., Kurzschreibweise {a:NS.a}) und nur noch echte Unterschiede gezeigt */
if(process.env.NORM){const nm=t=>t.replace(/\b(NS|Z|HK)\./g,'').replace(/\b(\w+):\1\b/g,'$1').replace(/\s+on(click|input|change|pointerdown|toggle|keydown|focus)=\\?["'][^"']*\\?["']/g,'').replace(/\s+data-(click|input|change|pointerdown|toggle|keydown|focus)(-a\d+)?=\\?["'][^"']*\\?["']/g,'').replace(/\s+/g,'');
  const v=ka.filter(k=>k in c.fn&&nm(a.fn[k])!==nm(c.fn[k]));console.log('verschieden nach Normalisierung:',v.length,v.join(','));const ohne=v.filter(k=>!/data-(click|input|change|pointerdown|toggle|keydown|focus)|CA\(|\["[A-Za-z_]+"/.test(c.fn[k])||/\bon(click|input|change)=/.test(a.fn[k])&&false);console.log('davon ohne Handler-Merkmal im neuen Text:',ohne.length,ohne.join(','))}
await b.close()})()
