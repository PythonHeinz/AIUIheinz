/* Findet alle Umhüllungen (NAME=function… nach früherer Deklaration von NAME) mit echtem Parser (acorn) und ordnet sie nach Form ein.
   Aufruf (aus src/proto):  NODE_PATH=<ordner mit node_modules/acorn> node werkzeuge/umhuellungen.js [--liste] [--json datei]
   Einmalig:  mkdir /tmp/acorn && cd /tmp/acorn && npm i acorn   (nur Entwicklungswerkzeug, nicht Teil der App) */
const fs=require('fs');const acorn=require(process.env.ACORN||'acorn');
const names=fs.readFileSync('js_reihenfolge.txt','utf8').split('\n').filter(Boolean);
const deklariert=new Map();const ws=[];
function walk(n,f,par){if(!n||typeof n.type!=='string')return;f(n,par);for(const k in n){if(k==='type')continue;const v=n[k];if(Array.isArray(v))v.forEach(x=>walk(x,f,n));else if(v&&typeof v.type==='string')walk(v,f,n)}}
const alle=[];
for(const f of names){const src=fs.readFileSync(f,'utf8');let ast;try{ast=acorn.parse(src,{ecmaVersion:'latest',allowReturnOutsideFunction:true})}catch(e){console.error('Parser:',f,e.message);process.exit(2)}
 for(const st of ast.body){if(st.type==='FunctionDeclaration'){(deklariert.get(st.id.name)||deklariert.set(st.id.name,[]).get(st.id.name)).push(f)}}
 walk(ast,(n,par)=>{
  if(n.type==='AssignmentExpression'&&n.operator==='='&&n.left.type==='Identifier'&&/Function/.test(n.right.type)&&deklariert.has(n.left.name)){
   const name=n.left.name,fn=n.right;let alias=null;
   // Alias: nächstliegende Deklaration  const o=NAME  im selben Block davor
   const m=src.slice(Math.max(0,n.start-200),n.start).match(/(?:const|let|var)\s+(\w+)\s*=\s*(\w+)\s*;?\s*$/);if(m&&m[2]===name)alias=m[1];
   let refs=0,applyThis=0,sonst=0;
   if(alias)walk(fn.body,(x,p)=>{if(x.type==='Identifier'&&x.name===alias){refs++;if(p.type==='MemberExpression'&&p.property.name==='apply'&&p.object===x)applyThis++;else sonst++}});
   const body=fn.body.type==='BlockStatement'?fn.body.body:[];const first=body[0],last=body[body.length-1];
   const isApplyStmt=s=>s&&s.type==='ExpressionStatement'&&s.expression.type==='CallExpression'&&s.expression.callee.type==='MemberExpression'&&s.expression.callee.object.name===alias&&s.expression.callee.property.name==='apply';
   let form;
   if(!alias)form='ohne-alias';else if(refs===0)form='ersetzt';
   else if(refs===1&&isApplyStmt(first))form='danach';
   else if(refs===1&&last&&last.type==='ReturnStatement'&&last.argument&&last.argument.type==='CallExpression'&&last.argument.callee.object&&last.argument.callee.object.name===alias)form='davor';
   else if(refs===1&&last&&isApplyStmt(last))form='davor-ohne-return';
   else form='sonst';
   alle.push({datei:f,name,alias,asyn:!!fn.async,params:src.slice(fn.params.length?fn.params[0].start:fn.start,fn.params.length?fn.params[fn.params.length-1].end:fn.start),form,refs,start:n.start,ende:n.end,zeile:src.slice(0,n.start).split('\n').length,laenge:n.end-n.start});
  }});
}
const c={};alle.forEach(w=>c[w.form]=(c[w.form]||0)+1);
console.log(alle.length,'Umhüllungen',JSON.stringify(c),'bei',new Set(alle.map(w=>w.name)).size,'Namen');
if(process.argv.includes('--liste'))alle.forEach(w=>console.log(w.form.padEnd(16),(w.datei+':'+w.zeile).padEnd(12),w.name+'('+w.params+')',w.asyn?'async':'',w.laenge));
const j=process.argv.indexOf('--json');if(j>0)fs.writeFileSync(process.argv[j+1],JSON.stringify(alle,null,1));
