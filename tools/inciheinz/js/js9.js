import {NS} from './ns.js';
NS.parseProduct_L1=parseProduct_L1;NS.parseProduct=parseProduct;NS.sheetProduct_L1=sheetProduct_L1;NS.sheetProduct=sheetProduct;NS.prodRead_L1=prodRead_L1;NS.prodRead=prodRead;NS.prodPrev_L1=prodPrev_L1;NS.prodPrev=prodPrev;NS.prodNewLief=prodNewLief;NS.prodApply_L1=prodApply_L1;NS.prodApply=prodApply;
/* ================= v1.0: Produktseite einfügen ================= */
const LBLRE=/^\s*(Produktname|Name|Artikelnummer|Artikel-?Nr\.?|Herkunft|Erscheinungsbild|Funktion|Beschreibung|Anwendung|Hersteller|Verwendung|Lieferzeit|Inhalt|EAN|GTIN|Dosierung|Besonderheit|Eigenschaften|Aussehen|Geruch|Haltbarkeit|Lagerung|Ideal for|Country of origin|Origin|Storage|Nutritional declaration|Energy|Best before|Net weight|Allergens|Usage|Description|Ingredientes|Almacenamiento|Conservación|País de origen|Origen|Contenido|Modo de empleo|Uso)\b[^:\n]{0,20}[:：]/i;
NS.LBLRE=LBLRE;
/* parseInci: Deklaration steht jetzt weiter oben (3c-3), dort mit dem Text der letzten */
function parseProduct_L1(text){const t=String(text||'').replace(/ /g,' ');const r={name:'',inci:NS.parseInci(t),nr:'',form:'',ean:'',url:'',offers:[]};
let m=t.match(/Produktname\s*[:：]\s*(.+)/i);if(m)r.name=m[1].trim();
m=t.match(/Artikel(?:nummer|-?\s?Nr\.?)\s*[:：]\s*([^\s|]+)/i);if(m)r.nr=m[1].trim();
if(!r.name){const ls=t.split(/\r?\n/).map(x=>x.trim());const k=ls.findIndex(x=>/^Artikel(?:nummer|-?\s?Nr)/i.test(x));if(k>0){for(let j=k-1;j>=0;j--){if(ls[j]&&ls[j].length<80){r.name=ls[j];break}}}}
m=t.match(/(?:EAN|GTIN)\s*[:：]?\s*(\d{8,14})/i);if(m)r.ean=m[1];
m=t.match(/https?:\/\/[^\s)>"']+/);if(m)r.url=m[0];
m=t.match(/(?:Erscheinungsbild|Aussehen|Konsistenz)\s*[:：]\s*(.+)/i);const ap=m?m[1]:'';
if(ap){if(/pulver/i.test(ap))r.form='Pulver';else if(/granulat/i.test(ap))r.form='Granulat';else if(/wachs|pellet/i.test(ap))r.form='Wachs/Pellets';else if(/paste|gel|creme|pastös/i.test(ap))r.form='Paste/Gel';else if(/öl\b/i.test(ap))r.form='Öl';else if(/flüssig|viskos|klar/i.test(ap))r.form='flüssig';else if(/fest|butter/i.test(ap))r.form='fest'}
const re=/(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)(?![a-zäöüA-Z])\s*[|:\-–—]?\s*(\d+(?:[.,]\d+)?)\s*(?:€|EUR)/gi;const seen={};let x;
while((x=re.exec(t))){const mg=NS.pNum(x[1]),pr=NS.pNum(x[3]);const u=x[2].toLowerCase();if(!(mg>0)||pr==null||!NS.U[u])continue;const k=mg+u+pr;if(seen[k])continue;seen[k]=1;r.offers.push({m:mg,u,p:pr})}
if(!r.name){const ls=t.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);const f=ls.find(x=>x.length<110&&!/[:：]\s*$/.test(x)&&!/^(inci|artikel|auswahl|produkt|preis|angebot|grundpreis|inkl|zzgl|€)/i.test(x));if(f){const q=f.match(/^(.*?)[\s,–-]+(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)\s*$/i);if(q&&q[1].length>2){r.name=q[1].trim();r.fq={m:NS.pNum(q[2]),u:q[3].toLowerCase()}}else r.name=f}}
if(!r.offers.length){const q0=r.fq||(()=>{const f=t.split(/\r?\n/).map(x=>x.trim()).find(x=>x);const q=f&&f.match(/(\d+(?:[.,]\d+)?)\s?(kg|mg|ml|g|l)\s*$/i);return q?{m:NS.pNum(q[1]),u:q[2].toLowerCase()}:null})();
if(q0&&q0.m>0&&NS.U[q0.u]){const rx=/(?:€\s*(\d+(?:[.,]\d{1,2})?)|(\d+(?:[.,]\d{1,2})?)\s*(?:€|EUR))/g;let y,best=null;while((y=rx.exec(t))){const tail=t.slice(y.index+y[0].length,y.index+y[0].length+14);const head=t.slice(Math.max(0,y.index-14),y.index);if(/^\s*\/\s*\d/.test(tail)||/^\s*(?:EUR)?\s*\/\s*\d/.test(tail)||/grundpreis|uvp|statt/i.test(head))continue;const p=NS.pNum(y[1]||y[2]);if(p!=null&&p>0){best=p;break}}if(best!=null)r.offers.push({m:q0.m,u:q0.u,p:best})}}
return r}
function parseProduct(){return NS.parseProduct_L2.apply(this,arguments)}
NS.PP=null;
function sheetProduct_L1(id){NS.PP={id:id||null};NS.openSheet(`<h2>Aus Produktseite übernehmen</h2><div class="hint" style="margin:0 0 8px">Öffne die Produktseite deines Lieferanten, kopiere den Text (oder die wichtigen Teile) und füge ihn hier ein. Die App liest nur Fakten aus: Name, INCI, Artikelnummer, Form und Preise. Beschreibungstexte werden nicht übernommen. Du siehst vorher eine Vorschau.</div><textarea id="pt" rows="8" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;background:#fff" placeholder="Text hier einfügen"></textarea><div class="err" id="er"></div><div class="btns"><button class="btn" data-click="prodRead">Auslesen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function sheetProduct(){return NS.sheetProduct_L6.apply(this,arguments)}
function prodRead_L1(){const r=parseProduct(NS.val('pt'));if(!r.name&&!r.inci&&!r.offers.length&&!r.nr){NS.$('#er').textContent='Es wurden keine verwertbaren Angaben gefunden. Kopiere bitte etwas mehr Text der Seite, z. B. mit Produktname, INCI und Preisen.';return}NS.PP.r=r;prodPrev()}
function prodRead(){return NS.prodRead_L2.apply(this,arguments)}
function prodPrev_L1(){const r=NS.PP.r,i=NS.PP.id?NS.getI(NS.PP.id):null;
const ck=(k,l,v,old)=>v?`<label class="chk" style="align-items:flex-start;margin-top:10px"><input type="checkbox" id="pp_${k}" checked> <span><b style="font-weight:600">${l}</b><br><span style="overflow-wrap:anywhere">${NS.esc(v)}</span>${old&&old!==v?`<br><span class="s">bisher: ${NS.esc(old)}</span>`:''}</span></label>`:'';
const ls=Object.keys(NS.S.lief).sort((a,b)=>a.localeCompare(b));
NS.openSheet(`<h2>Das wurde gefunden</h2><div class="s">Abgewählte Angaben werden nicht übernommen.</div>
${ck('name','Name',r.name,i&&i.name)}${ck('inci','INCI',r.inci,i&&i.inci)}${ck('nr','Artikelnummer (beim Bezug)',r.nr)}${ck('form','Form',r.form,i&&i.form)}${ck('ean','EAN',r.ean,i&&i.ean)}${ck('url','Link (Quelle)',r.url,i&&i.quelle)}
${r.offers.length?`<div class="cap" style="margin:16px 0 0">Preise</div>${r.offers.map((o,n)=>`<label class="chk" style="margin-top:8px"><input type="checkbox" id="po_${n}" checked> ${NS.nf(o.m,3)} ${o.u} · ${NS.eur(o.p)}</label>`).join('')}<label class="fld"><span>Lieferant für diese Preise</span><select id="pp_l" data-change="value___n_prodNewLief">${NS.liefOpts(NS.BZPRE)}</select></label>`:''}
<div class="err" id="er"></div><div class="btns"><button class="btn" data-click="prodApply">${i?'Übernehmen':'Rohstoff anlegen'}</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`)}
function prodPrev(){return NS.prodPrev_L2.apply(this,arguments)}
function prodNewLief(){NS.LIEFCB=n=>{NS.BZPRE=n||'';prodPrev();NS.BZPRE=''};NS.sheetLiefEdit(null)}
function prodApply_L1(){const r=NS.PP.r;const on=k=>{const e=document.getElementById('pp_'+k);return e&&e.checked};
const offs=r.offers.filter((o,n)=>document.getElementById('po_'+n)&&document.getElementById('po_'+n).checked);const lief=offs.length?NS.val('pp_l'):'';
if(offs.length&&(!lief||lief==='__n')){NS.$('#er').textContent='Bitte einen Lieferanten für die Preise wählen oder die Preise abwählen.';return}
let it=NS.PP.id?NS.getI(NS.PP.id):null;
if(!it){const nm=on('name')&&r.name?r.name:(r.name||'Neuer Rohstoff');const c=NS.CAT.find(x=>NS.FOLD(x.n)===NS.FOLD(nm))||null;const kind=offs.length&&NS.U[offs[0].u].k==='v'?'v':'w';it=c?NS.mk(c,{kind}):NS.mk(null,{name:nm,kind});it.unk=true;NS.S.items.push(it)}
else if(on('name')&&r.name)it.name=r.name;
if(on('inci')&&r.inci){it.inci=r.inci;it.ist='ungeprüft'}
if(on('form')&&r.form)it.form=r.form;if(on('ean')&&r.ean)it.ean=r.ean;if(on('url')&&r.url)it.quelle=r.url;
offs.forEach(o=>it.bezug.push({id:NS.uid(),lief,nr:on('nr')?r.nr:'',preis:o.p,menge:NS.toB(o.m,o.u),kind:NS.U[o.u].k,datum:NS.today()}));
NS.adoptLief();NS.save();NS.closeSheet();NS.stack=[];NS.R={name:'artikel',id:it.id,edit:false};NS.draw();NS.toast(NS.PP.id?'Übernommen – bitte kurz prüfen':'Rohstoff angelegt – bitte kurz prüfen')}
function prodApply(){return NS.prodApply_L6.apply(this,arguments)}
Object.assign(NS.ACTIONS,{
  "prodRead":function(event,a){prodRead()},
  "prodApply":function(event,a){prodApply()},
  "value___n_prodNewLief":function(event,a){if(this.value==='__n')prodNewLief()}
});
