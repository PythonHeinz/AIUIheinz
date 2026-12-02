// Namensgraph der Zwischenstufe (Entflechtung Schritt 1). Liest src/proto/*.js, aendert nichts.
// Aufruf: NODE_PATH=<ordner mit acorn> node namensgraph.js [--json datei]
// Knoten = Name der obersten Ebene (Funktion, Wert, Zustand), Kante = der Rumpf verwendet den Namen (NS.x oder gleiche Datei).
const fs=require('fs'),path=require('path'),acorn=require('acorn');
const B=path.resolve(__dirname,'..');
const order=fs.readFileSync(path.join(B,'js_reihenfolge.txt'),'utf8').split('\n').filter(Boolean);
const files=['kern-a.js','aktionen.js','kern-b.js','kern-c.js','kern-q.js','qr.js',...order,'kern-d.js'].filter(f=>fs.existsSync(path.join(B,f)));
const defs=new Map(); // name -> {files:Set, refs:Set, size}
const perFile={};
function addDef(n,f,refs,size){if(!defs.has(n))defs.set(n,{files:new Set(),refs:new Set(),size:0,kinds:new Set()});const d=defs.get(n);d.files.add(f);refs.forEach(r=>d.refs.add(r));d.size+=size}
function walk(node,cb){if(!node||typeof node!=='object')return;if(Array.isArray(node)){node.forEach(n=>walk(n,cb));return}if(typeof node.type==='string')cb(node);for(const k in node){if(k==='type'||k==='start'||k==='end')continue;const v=node[k];if(v&&typeof v==='object')walk(v,cb)}}
for(const f of files){
 const src=fs.readFileSync(path.join(B,f),'utf8');let ast;
 try{ast=acorn.parse(src,{ecmaVersion:'latest',sourceType:'module'})}catch(e){console.error('Parse',f,e.message);continue}
 const local=new Set();
 for(const s of ast.body){
  if(s.type==='FunctionDeclaration')local.add(s.id.name);
  else if(s.type==='VariableDeclaration')s.declarations.forEach(d=>d.id.type==='Identifier'&&local.add(d.id.name));
  else if(s.type==='ClassDeclaration')local.add(s.id.name);
 }
 perFile[f]={local:local.size};
 const refsOf=(node)=>{const r=new Set();walk(node,n=>{
   if(n.type==='MemberExpression'&&n.object.type==='Identifier'&&n.object.name==='NS'&&!n.computed&&n.property.type==='Identifier')r.add(n.property.name);
   else if(n.type==='Identifier'&&local.has(n.name))r.add(n.name);});return r};
 for(const s of ast.body){
  const size=s.end-s.start;
  if(s.type==='ImportDeclaration')continue;
  let names=[];
  if(s.type==='FunctionDeclaration')names=[s.id.name];
  else if(s.type==='ClassDeclaration')names=[s.id.name];
  else if(s.type==='VariableDeclaration')names=s.declarations.filter(d=>d.id.type==='Identifier').map(d=>d.id.name);
  else if(s.type==='ExpressionStatement'){
    // NS.a=..., NS.b=...  (auch Sequenzen)
    const ex=s.expression;const list=ex.type==='SequenceExpression'?ex.expressions:[ex];
    for(const e of list)if(e.type==='AssignmentExpression'&&e.left.type==='MemberExpression'&&e.left.object.name==='NS'&&!e.left.computed&&e.left.property.name){
      const nm=e.left.property.name;
      // Veroeffentlichung "NS.f=f" ist keine eigene Definition
      if(e.right.type==='Identifier'&&e.right.name===nm&&local.has(nm))continue;
      addDef(nm,f,refsOf(e.right),e.end-e.start);}
    if(!names.length){ // anderer Ausdruck (Aufruf, Object.assign(ACTIONS,...)): Aktionen/Anmeldungen
      const r=refsOf(s);addDef('@'+f+'#'+s.start,f,r,size);}
    continue;}
  else {addDef('@'+f+'#'+s.start,f,refsOf(s),size);continue}
  const r=refsOf(s);names.forEach(n=>addDef(n,f,r,size));
 }
}
const names=[...defs.keys()];
const real=names.filter(n=>!n.startsWith('@'));
// Namen ohne Rumpf (Veroeffentlichung) werden ueber local-Namen aufgeloest: Kante nur auf bekannte Namen
const adj=new Map();for(const n of names){adj.set(n,[...defs.get(n).refs].filter(r=>defs.has(r)&&r!==n))}
// Tarjan (iterativ)
let idx=0;const I=new Map(),L=new Map(),on=new Set(),st=[],sccs=[];
for(const v0 of names){if(I.has(v0))continue;const stack=[[v0,0]];I.set(v0,idx);L.set(v0,idx);idx++;st.push(v0);on.add(v0);
 while(stack.length){const fr=stack[stack.length-1];const v=fr[0];const a=adj.get(v);
  if(fr[1]<a.length){const w=a[fr[1]++];if(!I.has(w)){I.set(w,idx);L.set(w,idx);idx++;st.push(w);on.add(w);stack.push([w,0])}else if(on.has(w))L.set(v,Math.min(L.get(v),I.get(w)))}
  else{if(L.get(v)===I.get(v)){const g=[];let w;do{w=st.pop();on.delete(w);g.push(w)}while(w!==v);sccs.push(g)}stack.pop();if(stack.length){const p=stack[stack.length-1][0];L.set(p,Math.min(L.get(p),L.get(v)))}}}}
sccs.sort((a,b)=>b.length-a.length);
const big=sccs.filter(g=>g.length>1);
const fileOf=n=>[...defs.get(n).files];
const res={dateien:files.length,namen:real.length,anmeldungen:names.length-real.length,kanten:[...adj.values()].reduce((s,a)=>s+a.length,0),
 gruppen_ueber_1:big.map(g=>g.length),groesste_gruppe_dateien:big.length?[...new Set(big[0].flatMap(fileOf))].length:0,
 namen_in_gruppen:big.reduce((s,g)=>s+g.length,0),namen_ohne_zyklus:names.length-big.reduce((s,g)=>s+g.length,0)};
// Blaetter und Schichten (Tiefe in der Verdichtung)
const comp=new Map();sccs.forEach((g,i)=>g.forEach(n=>comp.set(n,i)));
const cadj=sccs.map(()=>new Set());for(const n of names)for(const w of adj.get(n))if(comp.get(n)!==comp.get(w))cadj[comp.get(n)].add(comp.get(w));
const depth=new Array(sccs.length).fill(-1);const dp=i=>{if(depth[i]>=0)return depth[i];let m=0;for(const j of cadj[i])m=Math.max(m,dp(j)+1);return depth[i]=m};
sccs.forEach((_,i)=>dp(i));
res.max_tiefe=Math.max(...depth);
if(process.argv.includes('--json')){const out={res,gruppen:big.map(g=>({n:g.length,dateien:[...new Set(g.flatMap(fileOf))].sort(),namen:g.slice(0,400)})),
  tiefe:Object.fromEntries(real.map(n=>[n,depth[comp.get(n)]])),dateien:Object.fromEntries(real.map(n=>[n,[...defs.get(n).files]])),adj:Object.fromEntries(real.map(n=>[n,adj.get(n)]))};
  fs.writeFileSync(process.argv[process.argv.indexOf('--json')+1],JSON.stringify(out))}
console.log(JSON.stringify(res));
