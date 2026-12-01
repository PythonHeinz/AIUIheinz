// Messhilfe (nur Prüfen): wird mit NODE_OPTIONS="--require <diese Datei>" vor die Tests gesetzt und schreibt jede Aktion (data-click="…", data-input, data-change …),
// die in einer Seite der Tests je im DOM erschien, nach $AKT_AUS (eine Zeile je Fund: Ereignis<TAB>Schlüssel<TAB>Schlüssel vorhanden?).
const fs=require('fs');const AUS=process.env.AKT_AUS||'/tmp/aktionen_gesehen.txt';
const INIT=`(()=>{const ev=['click','input','change','pointerdown','pointerup','pointermove','pointercancel','keydown','toggle','focus','load','error'];const seen=new Set();
const scan=n=>{if(!n||n.nodeType!==1)return;const els=[n,...n.querySelectorAll('*')];for(const e of els){for(const t of ev){const k=e.getAttribute&&e.getAttribute('data-'+t);if(k&&!seen.has(t+'\\t'+k)){seen.add(t+'\\t'+k);let ok='?';try{ok=(typeof ACTIONS!=='undefined'&&typeof ACTIONS[k]==='function')?'ja':'NEIN'}catch(x){}console.log('@@AKT@@'+t+'\\t'+k+'\\t'+ok)}}}};
const go=()=>{new MutationObserver(m=>m.forEach(r=>{r.addedNodes.forEach(scan);if(r.type==='attributes')scan(r.target)})).observe(document.documentElement,{childList:true,subtree:true,attributes:true});scan(document.documentElement)};
if(document.documentElement)go();else document.addEventListener('DOMContentLoaded',go)})()`;
const pw=require('playwright');const bt=pw.chromium;const orig=bt.launch.bind(bt);
const hook=(page)=>page.on('console',m=>{const t=m.text();if(t.startsWith('@@AKT@@'))fs.appendFileSync(AUS,t.slice(7)+'\n')});
bt.launch=async function(...a){const b=await orig(...a);
  const nc=b.newContext.bind(b);b.newContext=async(...x)=>{const c=await nc(...x);await c.addInitScript(INIT);c.on('page',hook);return c};
  const np=b.newPage.bind(b);b.newPage=async(...x)=>{const p=await np(...x);await p.context().addInitScript(INIT);hook(p);return p};
  return b};
