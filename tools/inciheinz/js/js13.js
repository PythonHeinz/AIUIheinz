import {NS} from './ns.js';
NS.ocrHave=ocrHave;NS.ocrFetchAll=ocrFetchAll;NS.ocrScript=ocrScript;NS.ocrPick=ocrPick;NS.ocrBar=ocrBar;NS.ocrSheet=ocrSheet;NS.ocrStart=ocrStart;NS.ocrInstall=ocrInstall;NS.ocrImg=ocrImg;NS.ocrRun=ocrRun;NS.sheetProduct_L2=sheetProduct_L2;NS.ocrTitle=ocrTitle;
/* ---------- Texterkennung aus Bildern (lokal, Tesseract) ---------- */
const OCRB=[['tesseract.min.js',0.05],['worker.min.js',0.11],['tesseract-core-simd-lstm.wasm.js',3.95]];
NS.OCRB=OCRB;const OCRL={deu:['deu.traineddata.gz',1.33],eng:['eng.traineddata.gz',2.95],spa:['spa.traineddata.gz',2.1]};
NS.OCRL=OCRL;
const ocrLangs=()=>({de:['deu','eng'],en:['eng','deu'],es:['spa','eng']})[NS.S.lang]||['deu','eng'];
NS.ocrLangs=ocrLangs;
const ocrList=()=>OCRB.concat(ocrLangs().map(l=>OCRL[l]));
NS.ocrList=ocrList;
const OCR={get files(){return ocrList().map(x=>x[0])},get est(){return ocrList().map(x=>x[1])},get size(){return Math.round(ocrList().reduce((a,x)=>a+x[1],0)*10)/10}};
NS.OCR=OCR;
const ocrUrl=f=>new URL('ocr/'+f,location.href).href;
NS.ocrUrl=ocrUrl;
async function ocrHave(){try{if(!window.caches)return false;const c=await caches.open('inciheinz-ocr');for(const f of OCR.files)if(!await c.match(ocrUrl(f)))return false;return true}catch(e){return false}}
async function ocrFetchAll(prog){let done=0;const tot=OCR.est.reduce((a,b)=>a+b,0);for(let k=0;k<OCR.files.length;k++){const r=await fetch(ocrUrl(OCR.files[k]),{cache:'no-cache'});if(!r.ok)throw new Error('http '+r.status);const rd=r.clone().body.getReader();let got=0;for(;;){const x=await rd.read();if(x.done)break;got+=x.value.length;prog((done+Math.min(got/1048576,OCR.est[k]))/tot)}done+=OCR.est[k];prog(done/tot)}}
function ocrScript(){return new Promise((ok,no)=>{if(window.Tesseract)return ok();const s=document.createElement('script');s.src=ocrUrl('tesseract.min.js');s.onload=ok;s.onerror=()=>no(new Error('script'));document.head.appendChild(s)})}
function ocrPick(m){if(!m){NS.PP=NS.PP||{id:null};NS.openSheet(`<h2>Bild lesen</h2><div class="s" style="margin:4px 0 10px">Woher kommt das Bild?</div><div class="btns col"><button class="btn" data-click="ocrPick_cam">Kamera</button><button class="btn sec" data-click="ocrPick_gal">Galerie oder Screenshot</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);return}
const i=document.createElement('input');i.type='file';i.accept='image/*';if(m==='cam')i.setAttribute('capture','environment');else if(window.OCRCB)i.multiple=true;i.style.display='none';i.onchange=()=>{ocrStart(i);setTimeout(()=>i.remove(),60000)};document.body.appendChild(i);i.click()}
function ocrBar(t,p){const e=document.getElementById('ocrt');if(!e)return;e.textContent=t;document.getElementById('ocrb').style.width=Math.round(p*100)+'%'}
function ocrSheet(h,t){NS.openSheet(`<h2>${h}</h2><div class="s" id="ocrt" style="margin:6px 0 10px">${t}</div><div style="height:8px;border-radius:4px;background:var(--line);overflow:hidden"><div id="ocrb" style="height:100%;width:0;background:var(--pri);transition:width .2s"></div></div><div class="btns"><button class="btn sec" data-click="OCRX_closeSheet">Abbrechen</button></div>`)}
NS.OCRX=0,NS.OCRF=null;
async function ocrStart(inp){const f=inp.files&&inp.files[0];if(!f)return;NS.OCRF=inp.multiple?[...inp.files].slice(0,5):f;NS.OCRX=0;if(await ocrHave())return ocrRun();
NS.openSheet(`<h2>Texterkennung einrichten</h2><div style="font-size:.92rem;margin-bottom:6px">Zum Lesen von Bildern lädt die App einmalig ein kleines Lesemodul (ca. ${String(OCR.size).replace('.',',')} MB) und speichert es auf dem Gerät. Danach funktioniert das Lesen auch ohne Internet. Dein Bild wird nur auf dem Gerät verarbeitet und nirgendwohin gesendet.</div><div class="btns"><button class="btn" data-click="ocrInstall">Laden und fortfahren</button><button class="btn sec" data-click="OCRF_closeSheet">Abbrechen</button></div>`)}
async function ocrInstall(){ocrSheet('Lesemodul wird geladen','0 %');try{await ocrFetchAll(p=>{if(!NS.OCRX)ocrBar(Math.round(p*100)+' %',p)});if(NS.OCRX)return;ocrRun()}catch(e){if(!NS.OCRX)NS.sheetMsg('Laden nicht möglich','Das Lesemodul konnte nicht geladen werden. Prüfe die Internetverbindung und versuche es noch einmal.')}}
async function ocrImg(f){const bm=await createImageBitmap(f);const m=Math.max(bm.width,bm.height);const k=m>2600?2600/m:(m<1400?Math.min(2,1400/m):1);const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(bl=>{bl.h=c.height;r(bl)},'image/png'))}
async function ocrRun(){const f=NS.OCRF;NS.OCRF=null;if(!f)return;ocrSheet('Text wird gelesen','Bild wird vorbereitet …');let w=null;
try{await ocrScript();const fl=Array.isArray(f)?f:[f];const img=await ocrImg(fl[0]);if(NS.OCRX)return;
w=await Tesseract.createWorker(ocrLangs(),1,{workerPath:ocrUrl('worker.min.js'),corePath:ocrUrl('tesseract-core-simd-lstm.wasm.js'),langPath:new URL('ocr',location.href).href,cacheMethod:'none',gzip:true,logger:m=>{if(NS.OCRX||!m)return;if(m.status==='recognizing text')ocrBar('Text wird gelesen … '+Math.round(m.progress*100)+' %',m.progress);else ocrBar('Lesemodul startet …',0.05)}});
const r=await w.recognize(img,{},{blocks:true});let more='';for(let q=1;q<fl.length;q++){if(NS.OCRX)break;ocrBar('Bild '+(q+1)+' von '+fl.length+' wird gelesen …',0.1);const im2=await ocrImg(fl[q]);const r2=await w.recognize(im2,{},{blocks:true});more+='\n\n'+(r2.data.text||'')}await w.terminate();w=null;if(NS.OCRX)return;r.data.text=(r.data.text||'')+more;
let t=(r.data.text||'').split('\n').filter(l=>/[A-Za-zÄÖÜäöüßÁÉÍÓÚáéíóúñ]{3}/.test(l)||!l.trim()).join('\n').replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
const ti=window.OCRCB?'':ocrTitle(r.data,img.h);if(ti&&!/^\s*Produktname\s*:/im.test(t))t='Produktname: '+ti+'\n'+t;
if(window.OCRCB){const cb=window.OCRCB;window.OCRCB=null;cb(t);return}NS.sheetProduct(NS.PP&&NS.PP.id);const ta=document.getElementById('pt');if(ta)ta.value=t;
const h=document.querySelector('#sheet .hint,.sheet .hint');
if(!t){NS.$('#er').textContent='Im Bild wurde kein Text erkannt. Versuche ein schärferes Bild oder einen Screenshot.'}else{NS.$('#er').textContent='';NS.toast('Text aus Bild gelesen. Bitte kurz prüfen.')}
}catch(e){try{if(w)await w.terminate()}catch(_){}if(!NS.OCRX)NS.sheetMsg('Lesen nicht möglich','Das Bild konnte nicht gelesen werden. Möglicherweise unterstützt dieses Gerät das Lesemodul nicht. Du kannst den Text stattdessen kopieren und einfügen.')}}
function sheetProduct_L2(id){NS.sheetProduct_L1(id);const ta=document.getElementById('pt');if(ta)ta.insertAdjacentHTML('beforebegin',`<div class="two" style="margin:0 0 8px"><button class="btn sec" data-click="ocrPick_cam">Kamera</button><button class="btn sec" data-click="ocrPick_gal">Galerie / Screenshot</button></div>`)}

function ocrTitle(d,H){const L=[];(d.blocks||[]).forEach(bl=>bl.paragraphs.forEach(pa=>pa.lines.forEach(l=>{const tx=l.text.trim();if(/[A-Za-zÄÖÜäöüß]{3}/.test(tx)&&l.bbox.y0<H*0.6)L.push({h:l.bbox.y1-l.bbox.y0,y0:l.bbox.y0,y1:l.bbox.y1,t:tx})})));if(!L.length)return '';L.sort((a,b)=>a.y0-b.y0);const mx=Math.max(...L.map(x=>x.h));if(mx<28)return '';let k=L.findIndex(x=>x.h>=mx*0.99);const g=[L[k]];for(let j=k+1;j<L.length;j++){const p=g[g.length-1];if(L[j].h>=mx*0.6&&L[j].y0-p.y1<mx*0.6)g.push(L[j]);else break}for(let j=k-1;j>=0;j--){const f=g[0];if(L[j].h>=mx*0.6&&f.y0-L[j].y1<mx*0.6)g.unshift(L[j]);else break}return g.map(x=>x.t).join(' ').replace(/\s+\d+(?:[.,]\d+)?\s?(?:kg|g|mg|ml|l)\s*$/i,'').replace(/\s+/g,' ').trim()}
Object.assign(NS.ACTIONS,{
  "ocrPick_cam":function(event,a){ocrPick('cam')},
  "ocrPick_gal":function(event,a){ocrPick('gal')},
  "OCRX_closeSheet":function(event,a){NS.OCRX=1;NS.closeSheet()},
  "ocrInstall":function(event,a){ocrInstall()},
  "OCRF_closeSheet":function(event,a){NS.OCRF=null;NS.closeSheet()}
});
