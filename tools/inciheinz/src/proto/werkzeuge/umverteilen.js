// Umverteilen (Entflechtung Stufe 2): macht aus den Modulen mit Namensraum NS neue Module mit echten Importen.
// Aufruf: NODE_PATH=<acorn,eslint-scope> node umverteilen.js --ein <js-Ordner mit NS> --aus <Zielordner> --konfig module.json [--bericht datei]
// Eingabe: die gebaute Zwischenstufe (main.js nennt die Reihenfolge). Ausgabe: Module je Gruppe, main.js, zustand.js (Z), haken.js (HK).
// Regeln: Zustand (mehrfach zugewiesene oder von Tests ueberschriebene Namen) lebt in Z, Haken (Zyklen) in HK, sonst echte Importe.
const fs=require('fs'),path=require('path'),acorn=require('acorn'),escope=require('eslint-scope');
const arg=k=>{const i=process.argv.indexOf(k);return i>0?process.argv[i+1]:null};
const IN=path.resolve(arg('--ein')),OUT=path.resolve(arg('--aus')),CFG=JSON.parse(fs.readFileSync(arg('--konfig'),'utf8'));
const order=[...fs.readFileSync(path.join(IN,'main.js'),'utf8').matchAll(/^import '\.\/([^']+\.js)';/gm)].map(m=>m[1]);
const gOf={};for(const g in CFG.gruppen)CFG.gruppen[g].forEach(f=>gOf[f]=g);
const ORDER=CFG.ordnung,rank=Object.fromEntries(ORDER.map((g,i)=>[g,i]));
const FORCE=new Set(CFG.zustand_zusatz||[]);
const CUT=new Map();(CFG.haken||[]).forEach(([a,b])=>{if(!CUT.has(a))CUT.set(a,new Set());CUT.get(a).add(b)});
const units=[];const byName=new Map();let gseq=0;
const files={};
// ---- Pass 1: Einheiten je oberste Anweisung
for(const f of order){
 const src=fs.readFileSync(path.join(IN,f),'utf8');const ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module',ranges:true});
 const sm=escope.analyze(ast,{ecmaVersion:2022,sourceType:'module'});files[f]={src,ast,sm};
 const modScope=sm.scopes.find(s=>s.type==='module');
 for(const st of ast.body){
  if(st.type==='ImportDeclaration')continue;
  const mk=(names,node,extra={})=>{const u=Object.assign({f,start:node.start,end:node.end,node,names,seq:gseq++,grp:gOf[f]||CFG.standard||'basis'},extra);units.push(u);names.forEach(n=>{if(!byName.has(n))byName.set(n,[]);byName.get(n).push(u)});return u};
  if(st.type==='FunctionDeclaration'||st.type==='ClassDeclaration'){mk([st.id.name],st,{kind:'decl'});continue}
  if(st.type==='VariableDeclaration'){
   for(const d of st.declarations){if(d.id.type!=='Identifier')throw new Error(f+': Destrukturierung oben');mk([d.id.name],d,{kind:'var',declKind:st.kind,decl:st,hasInit:!!d.init})}
   continue}
  if(st.type==='ExpressionStatement'){
   const list=st.expression.type==='SequenceExpression'?st.expression.expressions:[st.expression];let any=false;
   for(const e of list){
    if(e.type==='AssignmentExpression'&&e.operator==='='&&e.left.type==='MemberExpression'&&e.left.object.name==='NS'&&!e.left.computed){
     const nm=e.left.property.name;
     if(e.right.type==='Identifier'&&e.right.name===nm){continue} // Veroeffentlichung NS.f=f
     mk([nm],e,{kind:'nsassign',rhs:e.right});any=true;continue}
    mk(['@'+f+'#'+e.start],e,{kind:'effect'});any=true}
   continue}
  mk(['@'+f+'#'+st.start],st,{kind:'effect'});
 }
}
// ---- Zustand bestimmen: Namen, die mehr als einmal zugewiesen werden (auch in Funktionskoerpern) oder von Tests ueberschrieben werden
const assignCount=new Map();
function countAssign(f){
 const {ast}=files[f];
 (function w(n,top){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(x=>w(x,top));return}
  if(typeof n.type==='string'){
   const tgt=(t)=>{if(t&&t.type==='MemberExpression'&&t.object.type==='Identifier'&&t.object.name==='NS'&&!t.computed)assignCount.set(t.property.name,(assignCount.get(t.property.name)||0)+1)};
   if(n.type==='AssignmentExpression'){tgt(n.left)}
   if(n.type==='UpdateExpression'){tgt(n.argument);tgt(n.argument)}
   if(n.type==='ForInStatement'||n.type==='ForOfStatement'){tgt(n.left)}
  }
  for(const k in n){if(k==='type')continue;const v=n[k];if(v&&typeof v==='object')w(v)}})(ast);
}
for(const f of order)countAssign(f);
const state=new Set(FORCE);
for(const [n,c] of assignCount){if(c>1)state.add(n)}
for(const [n,us] of byName){if(n.startsWith('@'))continue;if(us.some(u=>u.kind==='var'&&u.declKind!=='const'))state.add(n);if(us.length>1&&us.every(u=>u.kind!=='decl'))state.add(n)}
for(const [n,us] of byName){if(n.startsWith('@'))continue; if(us.length>1&&!state.has(n))throw new Error('Mehrfach definiert: '+n+' in '+us.map(u=>u.f).join(','))}
// Mehrfach definierte Zustandsnamen: nur die letzte Einheit (Ladereihenfolge der Zwischenstufe) setzt den Wert, die frueheren bleiben ohne Zuweisung
const mehrfachZustand=[];
for(const [n,us] of byName){if(n.startsWith('@')||!state.has(n))continue;const defsU=us.filter(u=>u.kind==='decl'||u.kind==='nsassign'||u.kind==='var');if(defsU.length>1){mehrfachZustand.push(n+':'+defsU.map(u=>u.f).join('>'));defsU.slice(0,-1).forEach(u=>u.nichtLetzte=true)}}
// ---- Pass 2: Verweise je Einheit (NS.x oder oberste Namen der gleichen Datei)
const nsName=new Map();// Einheit -> Verweise
function refsOf(u){
 const {sm,ast}=files[u.f];const refs=new Set();const edits=[];
 const modScope=sm.scopes.find(s=>s.type==='module');
 const lo=u.node.start,hi=u.node.end;
 const inU=(p)=>p>=lo&&p<hi;
 // NS.x
 (function w(n){if(!n||typeof n!=='object')return;if(Array.isArray(n)){n.forEach(w);return}
  if(typeof n.type==='string'){if(n.end<lo||n.start>=hi)return;
   if(n.type==='MemberExpression'&&n.object.type==='Identifier'&&n.object.name==='NS'){
     if(n.computed)throw new Error(u.f+': NS[...] bei '+n.start);
     if(inU(n.start)&&inU(n.end-1))edits.push({start:n.start,end:n.end,name:n.property.name,kind:'ns',pos:n.start})}
  }
  for(const k in n){if(k==='type')continue;const v=n[k];if(v&&typeof v==='object')w(v)}})(u.node);
 // bare Verweise auf oberste Namen derselben Datei
 for(const v of modScope.variables){const un=byName.get(v.name);
   for(const r of v.references){const p=r.identifier.start;if(!inU(p))continue;if(r.init&&false)continue;
     if(u.kind==='decl'&&r.identifier===u.node.id)continue;
     edits.push({start:r.identifier.start,end:r.identifier.end,name:v.name,kind:'bare',pos:p,write:r.isWrite()});}}
 return edits;
}
const topNamesOfFile={};for(const f of order){const sm=files[f].sm;const ms=sm.scopes.find(s=>s.type==='module');topNamesOfFile[f]=new Set(ms.variables.map(v=>v.name))}
// NS.x-Verweise und bare Verweise ergeben Namen
const unitEdits=new Map();
for(const u of units){unitEdits.set(u,refsOf(u))}
// Namen, die ueberhaupt definiert sind
const defined=new Set([...byName.keys()].filter(n=>!n.startsWith('@')));
// "bare" Verweise auf Imports (NS selbst) und auf Namen ohne Einheit ignorieren
function resolvedName(e,u){return e.name}
const unknown=new Set();
for(const [u,es] of unitEdits){for(const e of es){if(e.kind==='ns'&&!defined.has(e.name)&&!state.has(e.name))unknown.add(e.name)}}
// ---- Einheit -> Datei-Gruppe; Abhaengigkeiten ohne Zustand und ohne Haken
function depsOf(u){const out=new Set();for(const e of unitEdits.get(u)){const n=e.name;if(n==='NS')continue;if(state.has(n))continue;if(!defined.has(n))continue;
   const cut=(CUT.get(u.names[0])||new Set()).has(n);if(cut)continue;out.add(n)}return out}
const unitDeps=new Map(units.map(u=>[u,depsOf(u)]));
// Startgruppe je Name (niedrigste Gruppe der definierenden Einheiten)
const modOf={};
for(const [n,us] of byName){if(state.has(n)&&!n.startsWith('@'))continue;modOf[n]=us.map(u=>CFG.zuordnung&&CFG.zuordnung[n]?CFG.zuordnung[n]:u.grp).sort((a,b)=>rank[a]-rank[b])[0]}
for(const u of units){if(u.names[0].startsWith('@'))u.mod=u.grp}
const usersOf=new Map();
for(const u of units){for(const d of unitDeps.get(u)){if(!usersOf.has(d))usersOf.set(d,[]);usersOf.get(d).push(u)}}
const modOfUnit=u=>(u.names[0].startsWith('@')||state.has(u.names[0]))?u.grp:modOf[u.names[0]];
let changed=true,rounds=0;const moved=new Set();
while(changed){changed=false;rounds++;
 for(const n of Object.keys(modOf)){let r=rank[modOf[n]];for(const u of usersOf.get(n)||[]){if(u.names.includes(n))continue;r=Math.min(r,rank[modOfUnit(u)])}
  if(r<rank[modOf[n]]){modOf[n]=ORDER[r];moved.add(n);changed=true}}
 if(rounds>500)throw new Error('keine Konvergenz')}
// Einheiten ohne Besitzer-Name (Effekte) bleiben in ihrer Gruppe
for(const u of units)u.mod=modOfUnit(u);
// ---- Haken: Registrierung HK.b=b in der Gruppe von b
const hookNames=new Set();for(const [a,bs] of CUT)for(const b of bs)hookNames.add(b);
// ---- Ausgabe
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
const exportsOf={};ORDER.forEach(g=>exportsOf[g]=new Set());
for(const [n,m] of Object.entries(modOf))exportsOf[m].add(n);
const modUnits={};ORDER.forEach(g=>modUnits[g]=[]);for(const u of units)modUnits[u.mod].push(u);
const report={mehrfachZustand,module:{},verschoben:moved.size,zustand:[...state].sort(),unbekannt:[...unknown].sort(),haken:[...hookNames]};
function aliasFor(m,n){return n}
for(const g of ORDER){
 const us=modUnits[g].sort((a,b)=>a.seq-b.seq);
 // lokale Namen des Moduls (nicht-oberste Deklarationen) fuer Kollisionspruefung
 const innerDecl=new Set();const importNeeded=new Map();const needZ=new Set(),needHK=new Set();
 const pieces=[];
 for(const u of us){
  const {src,sm}=files[u.f];const es=unitEdits.get(u).filter(e=>e.name!=='NS').sort((a,b)=>a.start-b.start);
  // Unterdruecke bare Verweise, die die Einheit selbst deklarieren
  let text='';let pos=u.start;
  const emit=(from,to)=>{text+=src.slice(pos,from)};
  const nodeStart=u.start,nodeEnd=u.end;
  let out='';let cur=nodeStart;
  const myNames=new Set(u.names);
  for(const e of es){
    if(e.start<cur)continue;
    // bare Verweise auf oberste Namen der gleichen Datei, die keine definierten Namen sind (z.B. Import NS) -> ignorieren
    if(e.kind==='bare'&&!(defined.has(e.name)||state.has(e.name)))continue;
    if(e.kind==='bare'&&e.name==='NS')continue;
    const n=e.name;
    let rep=null;
    if(state.has(n)){rep='Z.'+n;needZ.add(n)}
    else if(CUT.has(u.names[0])&&CUT.get(u.names[0]).has(n)){rep='HK.'+n;needHK.add(n)}
    else{rep=n;const m=modOf[n];if(m===undefined){throw new Error('Name ohne Modul: '+n+' in '+u.f)}if(m!==g){if(!importNeeded.has(m))importNeeded.set(m,new Set());importNeeded.get(m).add(n)}}
    if(e.kind==='bare'&&state.has(n))throw new Error('bare Zustand '+n+' in '+u.f);
    if(e.kind==='bare'&&rep===n)continue; // gleicher Name, Import (oben vermerkt) regelt es
    out+=src.slice(cur,e.start)+rep;cur=e.end;
  }
  out+=src.slice(cur,nodeEnd);
  // Einheiten umformen
  if(u.kind==='decl'){out=state.has(u.names[0])?(u.nichtLetzte?out:out+'\nZ.'+u.names[0]+'='+u.names[0]+';'):'export '+out}
  else if(u.kind==='var'){ // 'const a=..' (ohne Semikolon)
    if(state.has(u.names[0])&&u.nichtLetzte){out='/* '+u.names[0]+' wird spaeter neu gesetzt */'}
    else if(state.has(u.names[0])){out='Z.'+u.names[0]+(u.hasInit?out.slice(out.indexOf('=')):'=undefined');out+=';';needZ.add(u.names[0])}
    else out='export '+u.declKind+' '+out+';'}
  else if(u.kind==='nsassign'){const n=u.names[0];const rhsTxt=out.slice(out.indexOf('=')+1);
    if(state.has(n)){out=u.nichtLetzte?'/* '+n+' wird spaeter neu gesetzt */':'Z.'+n+'='+rhsTxt+';';needZ.add(n)}else out='export const '+n+'='+rhsTxt+';'}
  else out=out+';';
  pieces.push(out);
 }
 // Haken-Registrierungen
 for(const n of hookNames){if(modOf[n]===g)pieces.push('HK.'+n+'='+n+';')}
 for(const n of hookNames)if(modOf[n]===g)needHK.add(n);
 const imps=[];
 if(needZ.size||needHK.size){const bits=[];if(needZ.size)bits.push('Z');if(needHK.size)bits.push('HK');}
 if(g!=='basis'||true){}
 const baseImps=[];
 const needsZ=pieces.some(p=>/\bZ\./.test(p)),needsHK=pieces.some(p=>/\bHK\./.test(p));
 if(needsZ)baseImps.push(`import {Z} from './zustand.js';`);
 if(needsHK)baseImps.push(`import {HK} from './haken.js';`);
 for(const [m,ns] of [...importNeeded].sort((a,b)=>rank[a[0]]-rank[b[0]]))imps.push(`import {${[...ns].sort().join(', ')}} from './${m}.js';`);
 const header=`/* ${g}: erzeugt von werkzeuge/umverteilen.js aus den Quelldateien ${[...new Set(us.map(u=>u.f))].length} Dateien */\n`;
 fs.writeFileSync(path.join(OUT,g+'.js'),header+[...baseImps,...imps].join('\n')+'\n'+pieces.join('\n')+'\n');
 report.module[g]={einheiten:us.length,namen:exportsOf[g].size,importe:[...importNeeded.keys()],bytes:pieces.join('\n').length};
}
fs.writeFileSync(path.join(OUT,'zustand.js'),'/* Gemeinsamer Zustand (frueher NS): Namen, die an mehreren Stellen gesetzt oder von Tests ersetzt werden. */\nexport const Z={};\n');
fs.writeFileSync(path.join(OUT,'haken.js'),'/* Haken gegen Zyklen: das untere Modul ruft HK.<name>, das obere meldet sich an (HK.<name>=<name>). */\nexport const HK={};\n');
// main.js
const names=Object.keys(modOf);
let main='/* Einstieg der App: laedt alle Module in Schichtenreihenfolge (unten zuerst). */\nimport {Z} from \'./zustand.js\';\n';
ORDER.forEach(g=>{main+=`import * as m_${g} from './${g}.js';\n`});
main+=`\n/* Zugriff fuer Tests und Konsole: jeder Name ist auch als window.<Name> les- und (fuer Zustand) schreibbar */
const NSX={${ORDER.map(g=>'...m_'+g).join(',')}};
for(const k of Object.keys(NSX)){try{Object.defineProperty(window,k,{get:()=>NSX[k],set:()=>{},configurable:true})}catch(e){}}
for(const k of ${JSON.stringify([...state].sort())}){try{Object.defineProperty(window,k,{get:()=>Z[k],set:v=>{Z[k]=v},configurable:true})}catch(e){}}
/* Service Worker */
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){window.addEventListener('load',()=>{try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}})}
`;
fs.writeFileSync(path.join(OUT,'main.js'),main);
if(arg('--bericht'))fs.writeFileSync(arg('--bericht'),JSON.stringify(report,null,1));
console.log(JSON.stringify({module:report.module,verschoben:report.verschoben,zustand:state.size,unbekannt:report.unbekannt}));
