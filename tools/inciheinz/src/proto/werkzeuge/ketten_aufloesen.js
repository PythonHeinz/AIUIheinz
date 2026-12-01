/* Phase 3c-3: macht aus Umhüllungsketten  (function(){const o=N;N=function(){…o.apply(this,arguments)…}})();  explizite, einmal deklarierte Schichten.
   Je Name N: Grundfunktion -> N_L1, jede Umhüllung -> eigene Funktionsdeklaration N_L2, N_L3 …, die statt o/N0 die vorige Schicht aufruft,
   und genau EINE Deklaration  function N(){return N_Lk.apply(this,arguments)}  an der Stelle der Grundfunktion.
   Verhalten bleibt gleich (gleiche Reihenfolge, gleiche Rümpfe). Nicht erkannte Formen werden gemeldet und nicht angefasst.
   Aufruf (aus src/proto):  ACORN=<pfad>/acorn node werkzeuge/ketten_aufloesen.js [--schreiben]   (ohne --schreiben nur Bericht) */
const fs=require('fs');const acorn=require(process.env.ACORN||'acorn');
const SCHREIBEN=process.argv.includes('--schreiben');const NUR_DUP=process.argv.includes('--nur-duplikate');
const jsNamen=fs.readFileSync('js_reihenfolge.txt','utf8').split('\n').filter(Boolean);
/* Quellen in Ladereihenfolge: Vorlage-Teile (kern-a/b/c vor qr+js, kern-d danach) – die Vorlage wird als EIN Text geführt, die Offsets bleiben erhalten */
const tpl=fs.readFileSync('tpl7_quelle.html','utf8',);
const s0=tpl.indexOf('<script>')+8,s1=tpl.lastIndexOf('</script>');
let skript=tpl.slice(s0,s1);
const platz=[];skript=skript.replace(/\/\*@@INCLUDE_(\w+)@@\*\/|__CAT__/g,(m,a)=>{platz.push(m);return m==='__CAT__'?'[]'.padEnd(m.length):(a==='QR'||a==='JS'?' '.repeat(m.length):'0'.padEnd(m.length))});
const quellen=[];const iQ=skript.indexOf('/*@@TEIL qr@@*/'),iD=skript.indexOf('/*@@TEIL kern-d@@*/');
quellen.push({name:'tpl-vorn',text:skript.slice(0,iQ),tpl:true,off:0});
quellen.push({name:'tpl-mitte',text:skript.slice(iQ,iD),tpl:true,off:iQ});
jsNamen.forEach(f=>quellen.push({name:f,text:fs.readFileSync(f,'utf8'),tpl:false}));
quellen.push({name:'tpl-hinten',text:skript.slice(iD),tpl:true,off:iD});
const AST=quellen.map(q=>acorn.parse(q.text,{ecmaVersion:'latest',allowReturnOutsideFunction:true}));
const alleText=quellen.map(q=>q.text).join('\n');
const cnt=(w)=>(alleText.match(new RegExp('(?<![\\w$.])'+w.replace(/\$/g,'\\$')+'(?![\\w$])','g'))||[]).length;
const walk=(n,f,par)=>{if(!n||typeof n.type!=='string')return;f(n,par);for(const k in n){if(k==='type')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>walk(x,f,n));else if(v&&typeof v.type==='string')walk(v,f,n)}};
/* 1. Deklarationen */
const dekl={};quellen.forEach((q,qi)=>AST[qi].body.forEach(s=>{if(s.type==='FunctionDeclaration')(dekl[s.id.name]=dekl[s.id.name]||[]).push({qi,s})}));
/* 2. Zuweisungen (Umhüllungen) in Containern: oberste Ebene, { Block } oder (function(){ … })(); – ein Container darf mehrere Umhüllungen und weitere Anweisungen enthalten.
   Eine Umhüllung ist  N = function(){…}  oder  N = fabrik(alias, …)  (Fabrik gibt die umhüllende Funktion zurück) mit  const alias = N;  davor. */
const ketten={};const manuell=[];const edits=quellen.map(()=>[]);const container=[];const ladeDekl=[];   // ladeDekl: Deklarationen auf Ladeebene (zum Festhalten von Zwischenschichten)
function countIn(t,w){return (t.match(new RegExp('(?<![\\w$.])'+w.replace(/\$/g,'\\$')+'(?![\\w$])','g'))||[]).length}
const isAsg=e=>e&&e.type==='AssignmentExpression'&&e.operator==='='&&e.left.type==='Identifier'&&dekl[e.left.name]&&(/Function/.test(e.right.type)||(e.right.type==='CallExpression'&&e.right.callee.type==='Identifier'&&e.right.arguments.length>0&&e.right.arguments[0].type==='Identifier'));
const hatAsg=st=>{let h=false;walk(st,x=>{if(isAsg(x))h=true});return h};
quellen.forEach((q,qi)=>{
 const top=AST[qi].body;
 top.forEach((st,si)=>{
  let liste=null,art='einzeln';
  if(st.type==='BlockStatement'){liste=st.body;art='block'}
  else if(st.type==='ExpressionStatement'&&st.expression.type==='CallExpression'&&st.expression.callee.type==='FunctionExpression'&&!st.expression.arguments.length&&!st.expression.callee.params.length){liste=st.expression.callee.body.body;art='huelle'}
  else if(st.type==='ExpressionStatement'&&isAsg(st.expression))liste=[st];
  if(st.type==='VariableDeclaration')ladeDekl.push({qi,node:st});
  if(!liste){if(st.type!=='FunctionDeclaration'&&st.type!=='VariableDeclaration'&&hatAsg(st))manuell.push(q.name+': Zuweisung in unbekannter Form bei Zeichen '+st.start+' ('+st.type+')');return}
  const C={qi,st,art,liste,wraps:[]};
  if(art!=='einzeln')liste.forEach(x=>{if(x.type==='VariableDeclaration')ladeDekl.push({qi,node:x,inContainer:true})});
  const lokal=new Set();if(art!=='einzeln')liste.forEach(x=>{if(x.type==='VariableDeclaration')x.declarations.forEach(d=>{if(d.id.type==='Identifier')lokal.add(d.id.name)});if(x.type==='FunctionDeclaration')lokal.add(x.id.name)});
  liste.forEach((x,i)=>{
   if(!(x.type==='ExpressionStatement'&&isAsg(x.expression))){if(art!=='einzeln'&&x.type!=='VariableDeclaration'&&x.type!=='FunctionDeclaration'&&hatAsg(x))manuell.push(q.name+': verschachtelte Zuweisung bei Zeichen '+x.start);return}
   const asg=x.expression,N=asg.left.name,fn=asg.right;
   if((fn.type==='FunctionExpression'&&fn.id)||fn.type==='ArrowFunctionExpression'){manuell.push(q.name+': '+N+' – keine einfache Funktion');return}
   const vor=art==='einzeln'?top[si-1]:liste[i-1];let cap=null;
   if(vor&&vor.type==='VariableDeclaration'&&vor.declarations.length===1&&vor.declarations[0].init&&vor.declarations[0].init.type==='Identifier'&&vor.declarations[0].init.name===N&&vor.declarations[0].id.type==='Identifier')cap={alias:vor.declarations[0].id.name,node:vor};
   if(fn.type==='CallExpression'&&(!cap||fn.arguments[0].name!==cap.alias)){manuell.push(q.name+': '+N+' – Fabrikaufruf ohne passende Capture-Zeile');return}
   const body=q.text.slice(fn.type==='CallExpression'?fn.start:fn.body.start,fn.type==='CallExpression'?fn.end:fn.body.end);
   if(cap){const aussen=art==='einzeln'?cnt(cap.alias):countIn(q.text.slice(st.start,st.end),cap.alias);
     if(aussen!==1+countIn(body,cap.alias)){cap=null;   /* Alias wird auch anderswo gebraucht: Zeile bleibt, ihr Wert wird unten festgehalten */
       if(fn.type==='CallExpression'){manuell.push(q.name+': '+N+' – Alias wird auch außerhalb benutzt');return}}}
   if(art!=='einzeln'){const fremd=[...lokal].filter(n=>(!cap||n!==cap.alias)&&countIn(body,n)>0);if(fremd.length){manuell.push(q.name+': '+N+' – benutzt lokale Namen des Containers: '+fremd.join(','));return}}
   C.wraps.push({N,asg,fn,cap,x,vor:art==='einzeln'?top[si-1]:null});
  });
  if(C.wraps.length)container.push(C);
 })});
container.forEach(C=>C.wraps.forEach(w=>{w.C=C;(ketten[w.N]=ketten[w.N]||[]).push(w)}));
const bericht0=[];
if(NUR_DUP){container.length=0;for(const k in ketten)delete ketten[k]}
/* 3a. Doppelte Deklarationen: im Einzelskript (wie früher) galt durch das Hochziehen von Anfang an die LETZTE Deklaration. Damit das auch mit getrennten Skripten so bleibt,
   steht der Text der letzten Deklaration an der Stelle der ersten; die übrigen entfallen. */
const dupName=Object.keys(dekl).filter(n=>dekl[n].length>1);
const verschoben={};   // Name -> {qi, s} der Deklaration, die die Grundfunktion stellt (erste Stelle, Text der letzten)
dupName.forEach(N=>{const ds=dekl[N];const erste=ds[0],letzte=ds[ds.length-1];
  const text=quellen[letzte.qi].text.slice(letzte.s.start,letzte.s.end);
  const rel=[letzte.s.id.start-letzte.s.start,letzte.s.id.end-letzte.s.start];
  verschoben[N]={qi:erste.qi,s:erste.s,text,rel};
  if(!ketten[N])edits[erste.qi].push({von:erste.s.start,bis:erste.s.end,neu:text});
  ds.slice(1).forEach(d=>edits[d.qi].push({von:d.s.start,bis:d.s.end,neu:'/* '+N+': Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */'}));
  bericht0.push('Doppelt: '+N+' ('+ds.map(d=>quellen[d.qi].name).join(', ')+')');
});
/* 3. Umbau */
let schichtenGesamt=0;const bericht=[];const schichtText=new Map();   // Container -> Liste Schichttexte
for(const N in ketten){
  const ds=dekl[N];const basis=ds[0];const L=i=>N+'_L'+i;let k=1;
  if(verschoben[N]){const v=verschoben[N];const t=v.text.slice(0,v.rel[0])+L(1)+v.text.slice(v.rel[1]);edits[v.qi].push({von:v.s.start,bis:v.s.end,neu:t})}
  else edits[basis.qi].push({von:basis.s.id.start,bis:basis.s.id.end,neu:L(1)});
  const reihe=ketten[N].slice().sort((a,b)=>a.C.qi-b.C.qi||a.x.start-b.x.start);
  for(const w of reihe){
    k++;const q=quellen[w.C.qi];const fn=w.fn;const call=fn.type==='CallExpression';
    let body=q.text.slice(call?fn.start:fn.body.start,call?fn.end:fn.body.end);const off=call?fn.start:fn.body.start;
    if(w.cap){const reps=[];walk(fn,(x,p)=>{if(x.type==='Identifier'&&x.name===w.cap.alias&&!(p.type==='MemberExpression'&&p.property===x&&!p.computed)&&!(p.type==='Property'&&p.key===x&&!p.computed&&!p.shorthand))reps.push([x.start-off,x.end-off])});
      reps.sort((a,b)=>b[0]-a[0]).forEach(([a,b])=>{body=body.slice(0,a)+L(k-1)+body.slice(b)})}
    let text;
    if(call)text='const '+L(k)+'='+body+';';
    else text=q.text.slice(fn.start,fn.body.start).replace(/^(async\s+)?function\s*/,(m,a)=>(a||'')+'function '+L(k))+body;
    (schichtText.get(w.C)||schichtText.set(w.C,[]).get(w.C)).push(text);
    w.entfernen=[w.cap?w.cap.node.start:w.x.start,w.x.end];w.k=k;schichtenGesamt++;
  }
  edits[basis.qi].push({von:basis.s.end,bis:basis.s.end,neu:'\nfunction '+N+'(){return '+L(k)+'.apply(this,arguments)}'});
  bericht.push(N.padEnd(18)+' Schichten '+k+' ('+reihe.map(w=>quellen[w.C.qi].name+(w.C.art==='einzeln'?'':'~')).join(' ')+')');
}
/* Festhalten: Ladeebene-Deklarationen  const x = N  (nicht die Capture-Zeilen der Umhüllungen) bekommen die Schicht, die zu diesem Zeitpunkt oben lag */
const capKnoten=new Set();for(const N in ketten)ketten[N].forEach(w=>{if(w.cap)capKnoten.add(w.cap.node)});
ladeDekl.forEach(({qi,node})=>{if(capKnoten.has(node))return;node.declarations.forEach(d=>{
  if(d.init&&d.init.type==='Identifier'&&ketten[d.init.name]){const N=d.init.name;
    const idx=1+ketten[N].filter(w=>w.C.qi<qi||(w.C.qi===qi&&w.x.start<d.start)).length;
    edits[qi].push({von:d.init.start,bis:d.init.end,neu:N+'_L'+idx});bericht.push('Festgehalten: '+quellen[qi].name+' '+d.id.name+' = '+N+'_L'+idx)}})});
/* Container: Wraps entfernen, Schichten davor einfügen; ist danach nichts mehr drin, entfällt der Container */
container.forEach(C=>{
  const rest=C.liste.filter(x=>!C.wraps.some(w=>w.entfernen&&(x===w.x||(w.cap&&x===w.cap.node))));
  const text=(schichtText.get(C)||[]).join('\n');
  if(C.art==='einzeln'){const w=C.wraps[0];edits[C.qi].push({von:w.cap?w.cap.node.start:C.st.start,bis:C.st.end,neu:text})}
  else if(!rest.length)edits[C.qi].push({von:C.st.start,bis:C.st.end,neu:text});
  else{edits[C.qi].push({von:C.st.start,bis:C.st.start,neu:text+'\n'});C.wraps.forEach(w=>{if(w.entfernen)edits[C.qi].push({von:w.entfernen[0],bis:w.entfernen[1],neu:''})})}
});
console.log(Object.keys(ketten).length,'Namen,',schichtenGesamt,'Umhüllungen umzuformen; manuell:',manuell.length);
manuell.forEach(m=>console.log('  MANUELL',m));
if(process.argv.includes('--bericht')){bericht0.forEach(b=>console.log(' ',b))};if(process.argv.includes('--bericht'))bericht.forEach(b=>console.log(' ',b));
if(SCHREIBEN&&!manuell.length){
  quellen.forEach((q,qi)=>{if(!edits[qi].length)return;let t=q.text;edits[qi].sort((a,b)=>b.von-a.von||b.bis-a.bis).forEach(e=>{t=t.slice(0,e.von)+e.neu+t.slice(e.bis)});q.neu=t});
  quellen.filter(q=>!q.tpl&&q.neu).forEach(q=>fs.writeFileSync(q.name,q.neu));
  /* Vorlage: Offsets der Teile stimmen mit dem Original überein (Platzhalter wurden gleich lang ersetzt) */
  let t=tpl;const te=[];quellen.forEach((q,qi)=>{if(q.tpl)edits[qi].forEach(e=>te.push({von:s0+q.off+e.von,bis:s0+q.off+e.bis,neu:e.neu}))});
  te.sort((a,b)=>b.von-a.von||b.bis-a.bis).forEach(e=>{t=t.slice(0,e.von)+e.neu+t.slice(e.bis)});
  if(te.length)fs.writeFileSync('tpl7_quelle.html',t);
  console.log('geschrieben');
}
