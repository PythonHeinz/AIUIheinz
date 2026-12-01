/* Vergleicht in denselben 30 Ansichten wie ansichtsvergleich.js die Handler: alt = Inline-Handler (onclick="…") im Stand vor Umzug Schritt 1,
   neu = data-click="Schlüssel" + data-click-aN und die Funktion in ACTIONS. Die neue Seite wird für den Vergleich in Quelltext zurückgerechnet
   (a[N] / V(a[N]) durch den Wert ersetzt, Leerraum, Anführungszeichen und den Namensraum NS. normalisiert).
   Aufruf: NODE_PATH=<playwright> node src/proto/werkzeuge/handlervergleich.js http://…/alt/index.html http://…/neu/index.html  (Erwartet: 'abweichend 0') */
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const txt=fs.readFileSync(path.join(__dirname,'ansichtsvergleich.js'),'utf8');const steps=eval(txt.match(/const steps=(\[[\s\S]*?\n\]);/)[1]);
const norm=s=>String(s).replace(/NS\./g,'').replace(/\s+/g,'').replace(/"/g,"'").replace(/;$/,'').replace(/'\+'/g,'').replace(/'[a-z0-9]{7}'/g,"'ID'").replace(/'[A-Z0-9]{7}'/g,"'CODE'");
(async()=>{const b=await chromium.launch();const res=[];
for(const u of process.argv.slice(2)){const p=await (await b.newContext({viewport:{width:412,height:900}})).newPage();const e=[];p.on('pageerror',x=>e.push(String(x).slice(0,150)));
 await p.goto(u);await p.waitForTimeout(1500);
 await p.evaluate(()=>{S.expert=true;demoLoad();try{tbsLoad()}catch(e){};try{demoKiLoad&&demoKiLoad()}catch(e){}});
 const out=[];for(const [n,c] of steps){try{await p.evaluate(c=>{try{eval(c)}catch(e){}},c)}catch(x){}await p.waitForTimeout(120);
  const l=await p.evaluate(()=>{const EV=['click','input','change','pointerdown','pointerup','pointermove','toggle','keydown','focus'];const r=[];
   for(const el of document.querySelectorAll('#app *')){for(const ev of EV){
     if(el.hasAttribute('on'+ev))r.push([ev,el.getAttribute('on'+ev)]);
     else if(el.hasAttribute('data-'+ev)){const k=el.getAttribute('data-'+ev);const a=[];for(let i=0;el.hasAttribute('data-'+ev+'-a'+i);i++)a.push(el.getAttribute('data-'+ev+'-a'+i));
       const f=ACTIONS[k];let src=f?f.toString():'FEHLT';src=src.slice(src.indexOf('{')+1,src.lastIndexOf('}'));
       src=src.replace(/V\(a\[(\d+)\]\)/g,(m,i)=>a[i]).replace(/a\[(\d+)\]/g,(m,i)=>"'"+a[i]+"'");r.push([ev,src])}}}return r});
  out.push([n,l.map(([ev,c])=>ev+':'+norm(c))])}
 res.push({out,e});await p.close()}
const [A,B]=res;let diff=0,total=0;A.out.forEach(([n,la],i)=>{const lb=B.out[i][1];total+=la.length;
 if(la.length!==lb.length){diff++;console.log('ANZAHL',n,la.length,lb.length);return}
 la.forEach((x,k)=>{if(x!==lb[k]){diff++;if(diff<25)console.log('ABWEICHUNG',n,'\n  A:',x.slice(0,200),'\n  B:',lb[k].slice(0,200))}})});
console.log('Ansichten',A.out.length,'Handler',total,'abweichend',diff,'Fehler A/B',A.e.length,B.e.length);await b.close()})()
