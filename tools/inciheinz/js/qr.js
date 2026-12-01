/* Minimaler QR-Code-Generator (Byte-Modus, Fehlerkorrektur M, Versionen 1-10).
   Eigenentwicklung ohne Abhängigkeiten, damit die App offline und ohne Fremdcode läuft. */
(function (root) {
  'use strict';

  // Datenwörter und Blockaufbau für Fehlerkorrektur M, Version 1-10
  // [ecPerBlock, [[anzahlBlöcke, datenwörterProBlock], ...]]
  var BLOCKS = {
    1: [10, [[1, 16]]],
    2: [16, [[1, 28]]],
    3: [26, [[1, 44]]],
    4: [18, [[2, 32]]],
    5: [24, [[2, 43]]],
    6: [16, [[4, 27]]],
    7: [18, [[4, 31]]],
    8: [22, [[2, 38], [2, 39]]],
    9: [22, [[3, 36], [2, 37]]],
    10: [26, [[4, 43], [1, 44]]]
  };
  var ALIGN = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
    7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50]
  };
  var REMAINDER = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7, 7: 0, 8: 0, 9: 0, 10: 0 };

  // --- Galois-Feld GF(256) ---
  var EXP = new Array(512), LOG = new Array(256);
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) {
      EXP[i] = x; LOG[x] = i;
      x <<= 1; if (x & 0x100) x ^= 0x11d;
    }
    for (var j = 255; j < 512; j++) EXP[j] = EXP[j - 255];
  })();
  function gmul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function rsGenerator(deg) {
    var poly = [1];
    for (var i = 0; i < deg; i++) {
      var next = new Array(poly.length + 1).fill(0);
      for (var j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly; // höchstes Glied zuerst
  }
  function rsEncode(data, ecLen) {
    var gen = rsGenerator(ecLen);
    var res = data.slice().concat(new Array(ecLen).fill(0));
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (coef !== 0) {
        for (var j = 0; j < gen.length; j++) res[i + j] ^= gmul(gen[j], coef);
      }
    }
    return res.slice(data.length);
  }

  function utf8Bytes(str) {
    var out = [];
    var enc = unescape(encodeURIComponent(str));
    for (var i = 0; i < enc.length; i++) out.push(enc.charCodeAt(i));
    return out;
  }

  function dataCapacity(version) {
    var b = BLOCKS[version], n = 0;
    b[1].forEach(function (g) { n += g[0] * g[1]; });
    return n;
  }

  function buildCodewords(bytes, version) {
    var cap = dataCapacity(version);
    var bits = [];
    function put(val, len) { for (var i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); }
    put(4, 4);                              // Byte-Modus
    put(bytes.length, version >= 10 ? 16 : 8);
    bytes.forEach(function (b) { put(b, 8); });
    var capBits = cap * 8;
    for (var t = 0; t < 4 && bits.length < capBits; t++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var cw = [];
    for (var i = 0; i < bits.length; i += 8) {
      var v = 0; for (var k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
      cw.push(v);
    }
    var pad = [0xEC, 0x11], pi = 0;
    while (cw.length < cap) cw.push(pad[pi++ % 2]);

    // Blöcke bilden, Fehlerkorrektur berechnen, verschachteln
    var spec = BLOCKS[version], ecLen = spec[0], blocks = [], pos = 0;
    spec[1].forEach(function (g) {
      for (var n = 0; n < g[0]; n++) {
        var d = cw.slice(pos, pos + g[1]); pos += g[1];
        blocks.push({ data: d, ec: rsEncode(d, ecLen) });
      }
    });
    var out = [], maxData = 0;
    blocks.forEach(function (b) { if (b.data.length > maxData) maxData = b.data.length; });
    for (var i2 = 0; i2 < maxData; i2++) blocks.forEach(function (b) { if (i2 < b.data.length) out.push(b.data[i2]); });
    for (var j = 0; j < ecLen; j++) blocks.forEach(function (b) { out.push(b.ec[j]); });
    return out;
  }

  function bchDigit(x) { var d = 0; while (x !== 0) { d++; x >>>= 1; } return d; }
  function bchFormat(data) {
    var G = 0x537, d = data << 10;
    while (bchDigit(d) - bchDigit(G) >= 0) d ^= (G << (bchDigit(d) - bchDigit(G)));
    return ((data << 10) | d) ^ 0x5412;
  }
  function bchVersion(data) {
    var G = 0x1f25, d = data << 12;
    while (bchDigit(d) - bchDigit(G) >= 0) d ^= (G << (bchDigit(d) - bchDigit(G)));
    return (data << 12) | d;
  }

  var MASKS = [
    function (i, j) { return (i + j) % 2 === 0; },
    function (i, j) { return i % 2 === 0; },
    function (i, j) { return j % 3 === 0; },
    function (i, j) { return (i + j) % 3 === 0; },
    function (i, j) { return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0; },
    function (i, j) { return (i * j) % 2 + (i * j) % 3 === 0; },
    function (i, j) { return ((i * j) % 2 + (i * j) % 3) % 2 === 0; },
    function (i, j) { return ((i * j) % 3 + (i + j) % 2) % 2 === 0; }
  ];

  function makeMatrix(version, codewords, mask) {
    var size = version * 4 + 17, i, j;
    var m = [], fn = []; // fn: Funktionsmodul (nicht maskieren)
    for (i = 0; i < size; i++) { m.push(new Array(size).fill(false)); fn.push(new Array(size).fill(false)); }

    function setF(r, c, v) { if (r >= 0 && r < size && c >= 0 && c < size) { m[r][c] = v; fn[r][c] = true; } }

    function finder(r, c) {
      for (var y = -1; y <= 7; y++) for (var x = -1; x <= 7; x++) {
        var inside = (y >= 0 && y <= 6 && (x === 0 || x === 6)) ||
                     (x >= 0 && x <= 6 && (y === 0 || y === 6)) ||
                     (y >= 2 && y <= 4 && x >= 2 && x <= 4);
        setF(r + y, c + x, inside);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    // Timing
    for (i = 8; i < size - 8; i++) { setF(6, i, i % 2 === 0); setF(i, 6, i % 2 === 0); }

    // Ausrichtungsmuster
    var al = ALIGN[version];
    for (i = 0; i < al.length; i++) for (j = 0; j < al.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) continue;
      var cy = al[i], cx = al[j];
      for (var y = -2; y <= 2; y++) for (var x = -2; x <= 2; x++) {
        setF(cy + y, cx + x, Math.max(Math.abs(x), Math.abs(y)) !== 1);
      }
    }

    // Formatinformation (Fehlerkorrektur M = 00)
    var fbits = bchFormat((0 << 3) | mask);
    for (i = 0; i < 15; i++) {
      var bit = ((fbits >> i) & 1) === 1;
      if (i < 6) setF(i, 8, bit); else if (i < 8) setF(i + 1, 8, bit); else setF(size - 15 + i, 8, bit);
      if (i < 8) setF(8, size - i - 1, bit); else if (i < 9) setF(8, 15 - i, bit); else setF(8, 15 - i - 1, bit);
    }
    setF(size - 8, 8, true); // dunkles Modul

    // Versionsinformation
    if (version >= 7) {
      var vbits = bchVersion(version);
      for (i = 0; i < 18; i++) {
        var vb = ((vbits >> i) & 1) === 1;
        setF(Math.floor(i / 3), i % 3 + size - 11, vb);
        setF(i % 3 + size - 11, Math.floor(i / 3), vb);
      }
    }

    // Daten platzieren (Zickzack von rechts unten)
    var bitIdx = 0, total = codewords.length * 8 + REMAINDER[version];
    function dataBit() {
      if (bitIdx >= codewords.length * 8) { bitIdx++; return false; }
      var b = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1; bitIdx++; return b === 1;
    }
    var up = true;
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (var k = 0; k < size; k++) {
        var row = up ? size - 1 - k : k;
        for (var d = 0; d < 2; d++) {
          var cc = col - d;
          if (fn[row][cc]) continue;
          var v = dataBit();
          if (MASKS[mask](row, cc)) v = !v;
          m[row][cc] = v;
        }
      }
      up = !up;
    }
    return m;
  }

  function penalty(m) {
    var size = m.length, score = 0, i, j, run, cnt;
    // Regel 1: Reihen/Spalten gleicher Farbe
    for (var dir = 0; dir < 2; dir++) {
      for (i = 0; i < size; i++) {
        run = 1;
        for (j = 1; j < size; j++) {
          var a = dir ? m[j][i] : m[i][j], b = dir ? m[j - 1][i] : m[i][j - 1];
          if (a === b) { run++; } else { if (run >= 5) score += run - 2; run = 1; }
        }
        if (run >= 5) score += run - 2;
      }
    }
    // Regel 2: 2x2-Blöcke
    for (i = 0; i < size - 1; i++) for (j = 0; j < size - 1; j++) {
      var c = m[i][j];
      if (c === m[i][j + 1] && c === m[i + 1][j] && c === m[i + 1][j + 1]) score += 3;
    }
    // Regel 3: Finder-ähnliche Muster
    var pat1 = [true, false, true, true, true, false, true, false, false, false, false];
    var pat2 = [false, false, false, false, true, false, true, true, true, false, true];
    for (i = 0; i < size; i++) for (j = 0; j <= size - 11; j++) {
      var m1 = true, m2 = true, m3 = true, m4 = true;
      for (var k = 0; k < 11; k++) {
        if (m[i][j + k] !== pat1[k]) m1 = false;
        if (m[i][j + k] !== pat2[k]) m2 = false;
        if (m[j + k][i] !== pat1[k]) m3 = false;
        if (m[j + k][i] !== pat2[k]) m4 = false;
      }
      if (m1) score += 40; if (m2) score += 40; if (m3) score += 40; if (m4) score += 40;
    }
    // Regel 4: Anteil dunkler Module
    cnt = 0; for (i = 0; i < size; i++) for (j = 0; j < size; j++) if (m[i][j]) cnt++;
    var pct = cnt * 100 / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function make(text) {
    var bytes = utf8Bytes(text), version = 0;
    for (var v = 1; v <= 10; v++) {
      var need = 4 + (v >= 10 ? 16 : 8) + bytes.length * 8;
      if (need <= dataCapacity(v) * 8) { version = v; break; }
    }
    if (!version) throw new Error('Text zu lang für den QR-Code (max. ca. 210 Zeichen)');
    var cw = buildCodewords(bytes, version), best = null, bestScore = Infinity;
    for (var mask = 0; mask < 8; mask++) {
      var mm = makeMatrix(version, cw, mask), s = penalty(mm);
      if (s < bestScore) { bestScore = s; best = mm; }
    }
    return { version: version, size: best.length, modules: best };
  }

  // SVG mit einem einzigen Pfad; margin = Ruhezone in Modulen (Standard 4)
  function toSVG(text, opts) {
    opts = opts || {};
    var margin = opts.margin == null ? 4 : opts.margin;
    var q = make(text), n = q.size, d = '';
    for (var r = 0; r < n; r++) {
      var c = 0;
      while (c < n) {
        if (q.modules[r][c]) {
          var start = c; while (c < n && q.modules[r][c]) c++;
          d += 'M' + (start + margin) + ',' + (r + margin) + 'h' + (c - start) + 'v1h-' + (c - start) + 'z';
        } else c++;
      }
    }
    var dim = n + margin * 2;
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + dim + ' ' + dim + '" shape-rendering="crispEdges" role="img" aria-label="QR-Code">' +
      '<rect width="' + dim + '" height="' + dim + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
  }

  var api = { make: make, toSVG: toSVG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.QR = api;
})(typeof window !== 'undefined' ? window : globalThis);

const uid=()=>Math.random().toString(36).slice(2,9);
const today=()=>{const d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)};const pdt=d=>new Date(String(d).length===10?d+'T12:00:00':d);
const dde=d=>d?pdt(d).toLocaleDateString(LOC):'–';
/* ---------- Speicher ---------- */
let S={items:[],shop:[],lief:{},seeded:false};
function idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open('inciheinz-proto',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function load_L1(){try{const d=await idb();const v=await new Promise(r=>{const q=d.transaction('kv').objectStore('kv').get('state');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)});if(v)S=await sp56Pick(v)}catch(e){try{const v=JSON.parse(localStorage.getItem('inciheinz')||'null');if(v)S=v}catch(_){}}
if(S.ui){Q.sort=S.ui.sort||'name';Q.dir=S.ui.dir||1;if(COLS[Q.sort])Q.xcol=Q.sort}LANG=S.lang||'de';LOC=locOf(LANG);S.items=(S.items||[]).map(normI);S.shop=S.shop||[];S.lief=S.lief||{};adoptLief();loadCatX();if(!S.orte)S.orte=['Regal','Schrank','Schublade','Kühlschrank']}
function load(){return load_L3.apply(this,arguments)}
async function save_L1(){try{stampAll()}catch(_){}try{const d=await idb();{const tx=d.transaction('kv','readwrite');tx.objectStore('kv').put(S,'state');tx.onerror=tx.onabort=()=>toast('Speichern fehlgeschlagen. Bitte eine Sicherung erstellen.')}}catch(e){try{localStorage.setItem('inciheinz',JSON.stringify(S))}catch(_){toast('Speichern nicht möglich. Bitte eine Sicherung erstellen.')}}}
function save(){return save_L2.apply(this,arguments)}
function normI(i){const b={dens:0,neu:'',chg:'',h:'',ean:'',foto:'',gedr:'',unk:false,verw:'',beschr:'',notiz:'',quelle:'',form:'',ordered:'',min:0,mhd:'',vessels:[],bezug:[],total:0};for(const k in b)if(i[k]==null)i[k]=b[k];
i.vessels=i.vessels.map((v,n)=>v.typ?v:{id:v.id,typ:'glas',nr:n+1,cap:v.amount,amount:v.amount,ort:v.ort||''});return i}
/* ---------- Einheiten ---------- */
function fmt_L1(b,k){b=+b||0;if(S.expert&&S.imp){const r=fmtImp(b,k);if(r)return r}if(k==='w'){if(b>0&&b<1)return nf(b*1000)+' mg';return b>=1000?nf(b/1000)+' kg':nf(b)+' g'}
if(k==='v')return b>=1000?nf(b/1000)+' l':nf(b)+' ml';
if(k==='l')return b>=10?nf(b/10)+' cm':nf(b)+' mm';if(k==='d')return nf(b)+' Tropfen';return nf(b)+' Stück'}
function fmt(){return fmt_L2.apply(this,arguments)}
const unitsOf=k=>Object.keys(U).filter(u=>U[u].k===k&&(S.expert||!EXPU[u]));
const defUnit=k=>BASE[k];
const pickU=(b,k)=>S.expert&&S.imp&&IMPK[k]?impU(b,k):k==='w'&&b>=1000?'kg':k==='v'&&b>=1000?'l':BASE[k];
function allUnits(sel){return GROUPS.map(g=>`<optgroup label="${g[0]}">${g[1].filter(u=>S.expert||!EXPU[u]||u===sel).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('')}</optgroup>`).join('')}
const unitSel=(k,sel)=>unitsOf(k).map(u=>`<option value="${u}" ${u===sel?'selected':''}>${u}</option>`).join('');
function per(b){const ub=b.preis/b.menge,k=b.kind;if(k==='w'||k==='v')return {v:ub*100,t:eur(ub*100),u:'je 100 '+BASE[k]};if(k==='l')return {v:ub*1000,t:eur(ub*1000),u:'je m'};return {v:ub,t:eur(ub),u:'je '+BASE[k]}}
const priceTxt=b=>{const p=per(b);return {v:p.v,t:p.t+' / '+p.u.replace('je ','')}};
/* ---------- Seed ---------- */
function mk_L1(c,o){return normI(Object.assign({neu:today(),id:uid(),cid:c?c.id:null,name:c?c.n:'',inci:c?c.i:'',ist:c?c.s:'eigen',kat:c?c.k:'Eigene',hint:c?c.h:'',kind:c?(c.u==='ml'?'v':'w'):'w'},o))}
function mk(){return mk_L2.apply(this,arguments)}
const find=n=>CAT.find(c=>c.n===n);
function seed_L1(){const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};
const B=(l,nr,p,m,kind)=>({id:uid(),lief:l,nr,preis:p,menge:m,kind,datum:today()});
const V=(typ,nr,cap,amount,ort)=>({id:uid(),typ,nr,cap,amount,ort:ort||'Regal'});
const list=[];
list.push(mk(null,{name:'Sheabutter Bio',inci:'Butyrospermum Parkii Butter',ist:'geprüft',kat:'Butter & Wachs',form:'fest',total:773,min:200,mhd:d(300),ordered:d(-40),verw:'Körperbutter, Lippenpflege, Basis für Cremes',vessels:[V('dose',1,250,200)],bezug:[B('Dragon Spice','[Nr.]',9.9,500,'w'),B('Spinnrad','[Nr.]',11.5,500,'w')]}));
const add=(n,o)=>{const c=find(n);if(c)list.push(mk(c,o))};
add('Jojobaöl BIO kalt gepresst',{total:60,min:100,mhd:d(14),ordered:d(-10),verw:'Massageöl, Gesichtsöl, Haaröl',vessels:[V('flasche',1,100,60)],bezug:[B('Dragon Spice','[Nr.]',8.5,100,'v'),B('Spinnrad','[Nr.]',7.9,100,'v')]});
add('Lavendelöl bulgarisch BIO',{total:25,min:10,mhd:d(120),ordered:d(-90),verw:'Duftzusatz für Badesalz und Raumspray',vessels:[V('tropfer',1,10,10),V('tropfer',2,10,10)],bezug:[B('Dragon Spice','[Nr.]',6.4,10,'v')]});
add('Zitronensäure',{total:480,min:200,mhd:d(500),ordered:d(-200),verw:'pH-Regulierung',vessels:[V('beutel',1,500,480)],bezug:[B('Dragon Spice','[Nr.]',3.5,500,'w'),B('Spinnrad','[Nr.]',4.2,500,'w')]});
add('Kokosöl',{total:350,min:100,mhd:d(20),ordered:d(-25),verw:'Basis für Lippenpflege, Massageöl-Mischungen',vessels:[V('glas',1,500,350)],bezug:[B('Spinnrad','[Nr.]',5.9,250,'v')]});
add('Bienenwachs',{total:80,min:100,mhd:d(700),ordered:d(-120),verw:'Konsistenzgeber für Salben',bezug:[B('Dragon Spice','[Nr.]',4.9,100,'w')]});
add('Mandelöl',{total:500,min:100,mhd:d(200),ordered:d(-60),verw:'Massageöl-Basis',vessels:[V('flasche',1,500,500)],bezug:[B('Spinnrad','[Nr.]',6.5,250,'v')]});
add('Xanthan',{total:90,min:50,mhd:d(400),ordered:d(-15),bezug:[B('Dragon Spice','[Nr.]',3.2,100,'w')]});
S.items=list;S.lief={'Dragon Spice':{frei:50,versand:5.9},'Spinnrad':{frei:60,versand:4.9}};S.orte=['Regal','Schrank','Schublade','Kühlschrank'];
const jb=S.items.find(i=>i.name==='Jojobaöl BIO kalt gepresst');if(jb)S.shop.push({id:uid(),item:jb.id,menge:200,lief:'Spinnrad'});
const bw=S.items.find(i=>i.name==='Bienenwachs');if(bw)S.shop.push({id:uid(),item:bw.id,menge:200,lief:'Dragon Spice'});
S.seeded=true}
function seed(){return seed_L2.apply(this,arguments)}
/* ---------- Ableitungen ---------- */
const vsum=i=>i.vessels.reduce((a,v)=>a+v.amount,0);
const soon=i=>{if(!i.mhd)return false;return (new Date(i.mhd)-new Date())/864e5<=30};
const low=i=>i.unk?false:(i.total<=0||(i.min>0&&i.total<=i.min));
const getI=id=>S.items.find(i=>i.id===id);
const tiers=i=>{const m={};i.bezug.slice().sort((a,b)=>a.datum<b.datum?-1:a.datum>b.datum?1:0).forEach(x=>{m[x.lief+'|'+(x.nr||'')+'|'+Math.round(x.menge*1000)]=x});return Object.values(m)};
const cheapest=i=>{let b=null;tiers(i).filter(x=>x.kind===i.kind).forEach(x=>{const p=per(x).v;if(!b||p<b.p)b={p,x}});return b};
const vname=v=>VT[v.typ].n+' #'+v.nr;
/* ---------- Navigation ---------- */
let R={name:'lager',id:null},stack=[],Q={q:'',seg:0,cat:'',view:'uebersicht',sort:'name',dir:1,gap:''},E={mode:'liste'};
function go_L1(name,id){stack.push(R);R={name,id:id||null,edit:false};draw()}
function go(){return go_L2.apply(this,arguments)}
function tab_L1(name){stack=[];R={name,id:null};if(name==='lager'){Q.q='';Q.seg=0;Q.cat='';Q.view='uebersicht'}draw()}
function tab(){return tab_L3.apply(this,arguments)}
function back_L1(){R=stack.pop()||{name:'lager',id:null};draw()}
function back(){return back_L4.apply(this,arguments)}
function toast(t){TOASTED=1;const e=$('#toast');e.textContent=t;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',1800)}
function header_L1(sub,bk){return `<header>${bk?`<button class="ib" onclick="back()" aria-label="Zurück">${ic('back')}</button>`:'<div style="width:44px"></div>'}<div class="logo"><div class="ring">${ic('drop','var(--pri)',17)}</div><div><b>INCI<span>heinz</span></b><small>${sub}</small></div></div><div style="width:44px"></div></header>`}
function header(){return header_L2.apply(this,arguments)}
function navb(a){const it=(k,l,i)=>`<button class="${a===k?'on':''}" onclick="tab('${k}')">${ic(i)}<span>${l}</span></button>`;
return `<nav>${it('lager','Lager','list')}${it('scan','Eingabe','scan')}<div style="flex:1;display:flex;flex-direction:column;align-items:center"><button class="plus" onclick="sheetNeu()" aria-label="Neuer Rohstoff">${ic('plus','#fff',26)}</button><span style="font-size:.68rem;font-weight:500;color:var(--sub);margin-top:2px">Neu</span></div>${it('einkauf','Einkauf','cart')}<button onclick="sheetMehr()">${ic('more')}<span>Mehr</span></button></nav>`}
function draw_L1(){const v=$('#view');closeSheet();$('#app').classList.toggle('artpg',R.name==='artikel');
if(R.name==='lager')v.innerHTML=header('ROHSTOFFLAGER')+`<main id="main"></main>`+navb('lager'),lager();
else if(R.name==='artikel'){const i=getI(R.id);if(!i){tab('lager');return}v.innerHTML=header('ROHSTOFFLAGER',1)+`<main id="main"></main>`+navb('lager');artikel(i)}
else if(R.name==='einkauf')v.innerHTML=header('EINKAUF')+`<main id="main"></main>`+navb('einkauf'),einkauf();
else if(R.name==='check')v.innerHTML=header('REGAL-CHECK',1)+`<main id="main"></main>`+navb('lager'),check();
else if(R.name==='scan')v.innerHTML=header('EINGABE')+`<main id="main"></main>`+navb('scan'),scan2()
else if(R.name==='stat')v.innerHTML=header('STATISTIK',1)+`<main id="main"></main>`+navb('lager'),stat()}
function draw(){return draw_L6.apply(this,arguments)}
function openSheet_L1(html){closeSheet();$('#app').insertAdjacentHTML('beforeend',`<div class="dim" id="dim" onclick="closeSheet()"></div><div class="sheet" id="sheet"><button class="x" onclick="closeSheet()" aria-label="Schließen">${ic('x','currentColor',22)}</button><div class="grab"></div>${html}</div>`)}
function openSheet(){return openSheet_L4.apply(this,arguments)}
function closeSheet_L1(){closePick();['dim','sheet'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
function closeSheet(){return closeSheet_L3.apply(this,arguments)}
function closePick_L1(){['dim2','sheet2'].forEach(i=>{const e=document.getElementById(i);e&&e.remove()})}
function closePick(){return closePick_L2.apply(this,arguments)}
let PK=null;
function pick_L1(title,opts,cur,cb){closePick();PK={opts,cb};$('#app').insertAdjacentHTML('beforeend',`<div class="dim" id="dim2" onclick="closePick()"></div><div class="sheet" id="sheet2" style="max-height:80%"><button class="x" onclick="closePick()" aria-label="Schließen">${ic('x','currentColor',22)}</button><div class="grab"></div><h2>${esc(title)}</h2>${opts.map((o,n)=>`<div class="opt ${o[0]===cur?'on':''}" onclick="doPick(${n})">${o[2]||''}<span>${esc(o[1])}</span>${o[0]===cur?`<span class="ck">${ic('check','var(--pri)',18)}</span>`:''}</div>`).join('')}</div>`)}
function pick(){return pick_L2.apply(this,arguments)}
function doPick(n){const o=PK.opts[n],cb=PK.cb;closePick();cb(o[0])}
const val=id=>document.getElementById(id).value;
const num=s=>{const n=parseFloat(String(s).replace(',','.'));return isNaN(n)?null:n};
const toB=(n,u)=>n*U[u].f;
/* ---------- Suche ---------- */
const wds=s=>String(s||'').toLowerCase().split(/[^a-zäöüß0-9]+/).filter(Boolean);
const wst=(s,t)=>wds(s).some(w=>w.startsWith(t));
const ABBR={cab:'cocamidopropyl betaine',apg:'glucoside',smct:'methyl cocoyl taurate',scg:'cocoyl glutamate',sga:'sodium cocoyl glycinate',btms:'behentrimonium',cmc:'cellulose gum',pca:'pca'};
const initC={};function inits(f){const k=(f.i||'')+'|'+(f.n||'');if(initC[k])return initC[k];const ini=s=>String(s||'').split(/[\s\/\-]+/).filter(w=>/^[A-Za-z]/.test(w)).map(w=>w[0]).join('').toLowerCase();return initC[k]=String(f.i||'').split(',').map(ini).concat([ini(String(f.n||'').replace(/\(.*?\)/g,''))]).filter(Boolean)}
function score(f,terms){let tot=0;for(const t of terms){let b=0;const L=t.length;
const nm=String(f.n||'').toLowerCase();
if(nm.startsWith(t))b=100;else if(wst(f.n,t))b=80;else if(wst(f.a,t))b=60;
else if(L>=2&&L<=5&&inits(f).includes(t))b=55;else if(ABBR[t]&&String(f.i||'').toLowerCase().includes(ABBR[t]))b=55;else if(L>=3&&wst(f.i,t))b=50;else if(L>=3&&wst(f.k,t))b=20;
else if(L>=3&&(wst(f.v,t)||wst(f.b,t)||wst(f.z,t)))b=10;else if(L>=4&&((f.v||'')+(f.b||'')+(f.z||'')).toLowerCase().includes(t))b=6;
if(!b)return 0;tot+=b}return tot}
function fields_L1(i){const c=i.cid?CM[i.cid]:null;return {n:i.name,i:i.inci,k:i.kat,a:c?c.a:'',v:i.verw,b:i.beschr,z:i.notiz+' '+i.quelle}}
function fields(){return fields_L2.apply(this,arguments)}
function match(i,q){const terms=q.toLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)return {ok:true,s:0};const f=fields(i);const s=score(f,terms);if(!s)return {ok:false};
let hit='';const t=terms.find(t=>t.length>=3&&!wst(f.n,t)&&!wst(f.i,t)&&!wst(f.a,t));
if(t){for(const [lb,tx] of [['Verwendung',i.verw],['Beschreibung',i.beschr],['Notiz',i.notiz]]){const p=String(tx||'').toLowerCase().indexOf(t);if(p>=0){hit=lb+': …'+tx.slice(Math.max(0,p-14),p+30)+'…';break}}}
return {ok:true,s,hit}}
/* ---------- Lager ---------- */
const onList=i=>S.shop.some(s=>s.item===i.id);
const needs=i=>low(i)&&!onList(i);
function lager_L1(){const m=$('#main');const own=S.items;
const nK=own.filter(needs).length,nS=own.filter(soon).length;
const sb=(n,ico,cnt,lab)=>`<button class="${Q.seg===n?'on':''}" onclick="Q.seg=${n};lager()" aria-label="${lab}" title="${lab}">${ico}<i>${cnt}</i></button>`;
m.innerHTML=`<div class="search"><span class="ib" style="color:var(--sub);width:40px">${ic('search','var(--sub)',19)}</span><input id="q" placeholder="Rohstoff suchen …" value="${esc(Q.q)}" autocomplete="off"></div>
<div style="display:flex;gap:8px;margin-top:10px;align-items:stretch"><div class="seg" style="flex:1;margin:0"><button class="${Q.seg===0?'on':''}" onclick="Q.seg=0;lager()">Alle<i>${own.length}</i></button>${sb(1,ic('pie','currentColor',19),nK,'Knapp')}${sb(2,ic('alarm','currentColor',19),nS,'Läuft ab')}</div>
<div class="seg" style="margin:0;flex:none;width:96px"><button class="${Q.view==='uebersicht'?'on':''}" onclick="Q.view='uebersicht';lager()" aria-label="Übersicht">${ic('grid','currentColor',18)}</button><button class="${Q.view==='liste'?'on':''}" onclick="Q.view='liste';lager()" aria-label="Liste">${ic('list','currentColor',18)}</button></div></div><div id="lb"></div>`;
$('#q').oninput=e=>{Q.q=e.target.value;lbody()};lbody()}
function lager(){return lager_L4.apply(this,arguments)}
const SORTS={name:['Name',1],menge:['Menge',1],preis:['Preis je 100 g/ml',1],ordered:['Zuletzt bestellt',-1],neu:['Zuletzt aufgenommen',-1],chg:['Zuletzt geändert',-1],mhd:['Nächstes Ablaufdatum',1],kat:['Kategorie',1],inci:['INCI-Status (offene zuerst)',1],verw:['Wirkweise (leere zuerst)',1]};
const shortD=d=>d?pdt(d).toLocaleDateString(LOC,{day:'2-digit',month:'2-digit',year:'2-digit'}):'–';
const COLS={menge:['Menge',i=>i.unk?'?':fmt(i.total,i.kind)],mhd:['MHD',i=>shortD(i.mhd)],ordered:['Bestellt',i=>shortD(i.ordered)],neu:['Neu seit',i=>shortD(i.neu)],chg:['Geändert',i=>shortD(i.chg||i.neu)],preis:['€/100',i=>{const c=cheapest(i);return c?eur(per(c.x).v):'–'}],inci:['INCI',i=>i.ist==='geprüft'?ic('check','var(--pri)',16):i.inci?ic('info','var(--ambt)',16):'–'],verw:['Wirkweise',i=>i.verw?ic('check','var(--pri)',16):'–']};
const COLORDER=['menge','mhd','ordered','neu','chg','preis','verw'];
const GAPS={unk:['Ohne Menge',i=>i.unk],inciOpen:['INCI ungeprüft',i=>i.ist!=='geprüft'],inciNone:['Ohne INCI',i=>!i.inci],verw:['Ohne Wirkweise',i=>!i.verw],beschr:['Ohne Beschreibung',i=>!i.beschr],notiz:['Ohne Notiz',i=>!i.notiz],bezug:['Ohne Bezugsquelle',i=>!i.bezug.length],ort:['Ohne Lagerort',i=>!ortOf(i)],mhd:['Ohne MHD',i=>!i.mhd]};
const viewCols_L1=()=>{let ex=(S.cols||['menge']).slice();const xc=Q.xcol;if(xc&&COLS[xc]&&!ex.includes(xc)){if(ex.length>=(S.expert?8:3))ex=ex.slice(0,(S.expert?7:2));ex.push(xc)}return S.expert?ex.filter(k=>COLS[k]).slice(0,8):COLORDER.filter(k=>ex.includes(k)).slice(0,3)};
function viewCols(){return viewCols_L2.apply(this,arguments)}
const xcOf=k=>{if(COLS[k])Q.xcol=k};
function pickGap_L1(){pick('Lücken finden',[['','Kein Filter']].concat(Object.keys(GAPS).map(k=>[k,GAPS[k][0]+' ('+S.items.filter(GAPS[k][1]).length+')'])),Q.gap,v=>{Q.gap=v;Q.view='liste';lager()})}
function pickGap(){return pickGap_L2.apply(this,arguments)}
function sheetCols_L1(){const ex=S.cols||['menge'];openSheet(`<h2>Spalten anzeigen</h2><div class="s" style="margin-bottom:6px">Bis zu drei Spalten neben dem Namen. Die Spalte, nach der du sortierst, wird automatisch ergänzt.</div>${COLORDER.map(k=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="cc" value="${k}" ${ex.includes(k)?'checked':''}><span>${COLS[k][0]==='€/100'?'Preis je 100 g/ml':COLS[k][0]}</span></label>`).join('')}<div class="btns"><button class="btn" onclick="saveCols()">Fertig</button></div>`)}
function sheetCols(){return sheetCols_L3.apply(this,arguments)}
function saveCols(){const v=[...document.querySelectorAll('.cc:checked')].map(e=>e.value).slice(0,3);S.cols=v;save();closeSheet();lbody()}
function sortList(l,sc){if(sc&&Q.sort==='name'&&Q.dir===1)return l.slice().sort((a,b)=>(sc.get(b.id)-sc.get(a.id))||(a.name.length-b.name.length)||a.name.localeCompare(b.name,'de'));
const k=Q.sort,d=Q.dir;const key=i=>{if(k==='inci')return i.ist==='geprüft'?2:i.inci?1:0;if(k==='verw')return i.verw?1:0;if(k==='name')return i.name.toLowerCase();if(k==='menge')return i.total;if(k==='kat')return i.kat+i.name;if(k==='preis'){const c=cheapest(i);return c?c.p:null}if(k==='ordered')return i.ordered||null;if(k==='neu')return i.neu||null;if(k==='chg')return i.chg||i.neu||null;if(k==='mhd')return i.mhd||null;if(SKEY[k])return SKEY[k](i);return 0};
const KC=new Map(l.map(i=>[i.id,key(i)]));return l.slice().sort((a,b)=>{const x=KC.get(a.id),y=KC.get(b.id);if(x==null&&y==null)return 0;if(x==null)return 1;if(y==null)return -1;return (x<y?-1:x>y?1:0)*d||a.name.localeCompare(b.name,'de')})}
function setSort(k){if(Q.sort===k)Q.dir*=-1;else{Q.sort=k;Q.dir=SORTS[k][1];xcOf(k)}lbody()}
function pickCatFilter(){const own=S.items;const cats=[...new Set(own.map(i=>i.kat))].sort((a,b)=>a.localeCompare(b,'de'));pick('Kategorie',[['','Alle Kategorien',ic('list','var(--sub)',20)]].concat(cats.map(c=>[c,c+' ('+own.filter(i=>i.kat===c).length+')',cic(c,'var(--pri)',20)])),Q.cat,v=>{Q.cat=v;lbody()})}
function pickSort_L1(){pick('Sortieren nach',Object.keys(SORTS).filter(k=>S.expert||!SXP.includes(k)).map(k=>[k,SORTS[k][0]]),Q.sort,v=>{Q.sort=v;Q.dir=SORTS[v][1];xcOf(v);lbody()})}
function pickSort(){return pickSort_L2.apply(this,arguments)}
function statusIcons(i){let h='';if(i.total<=0&&!i.unk)h+=`<span title="leer">${ic('emptyc','var(--ambt)',15)}</span>`;else if(low(i)||i.unk&&onList(i))h+=onList(i)?`<span title="auf der Einkaufsliste">${ic('cart','var(--pri)',15)}</span>`:`<span title="knapp">${ic('pie','var(--ambt)',15)}</span>`;if(i.total<=0&&!i.unk&&onList(i))h+=`<span title="auf der Einkaufsliste">${ic('cart','var(--pri)',15)}</span>`;if(soon(i))h+=`<span title="läuft ab">${ic('alarm','var(--ambt)',15)}</span>`;return h}
function syncQ(){const u={sort:Q.sort,dir:Q.dir};if(JSON.stringify(u)!==JSON.stringify(S.ui||{})){S.ui=u;save()}}
function lbody_L1(){syncQ();const b=$('#lb');const own=S.items;const q=Q.q.trim();
const list=Q.view==='liste'||Q.seg!==0||q||Q.cat||Q.gap;
if(!list){const cats={};own.forEach(i=>{(cats[i.kat]=cats[i.kat]||[]).push(i)});const nK=own.filter(needs).length,nS=own.filter(soon).length;
b.innerHTML=`<div class="card" style="margin-top:14px"><div class="cap" style="padding:12px 16px 0">Handlungsbedarf</div><div style="display:flex"><div style="flex:1;padding:12px 16px 14px;cursor:pointer" onclick="${nK?'sheetSug()':'Q.seg=1;lager()'}"><div style="display:flex;align-items:center;gap:10px">${ic('pie','var(--ambt)',26)}<b style="font-size:1.4rem;font-weight:600">${nK}</b></div><div class="s" style="margin-top:6px">knapp, noch nicht bestellt</div></div><div style="width:1px;background:var(--line);margin:8px 0"></div><div style="flex:1;padding:12px 16px 14px;cursor:pointer" onclick="Q.seg=2;lager()"><div style="display:flex;align-items:center;gap:10px">${ic('alarm','var(--ambt)',26)}<b style="font-size:1.4rem;font-weight:600">${nS}</b></div><div class="s" style="margin-top:6px">läuft in 30 Tagen ab</div></div></div></div>
<div class="card" style="margin-top:12px"><div class="row" onclick="go('check','')"><div class="chip">${ic('checklist','var(--pri)',20)}</div><div class="t"><b>Regal-Check</b><div class="s">Katalog durchgehen und markieren, was du hast</div></div>${ic('chev','var(--sub)',16)}</div></div>
<div class="cap" style="margin:18px 0 8px">Kategorien</div>${own.length?`<div class="card">${Object.keys(cats).sort().map(k=>{const sums={};cats[k].forEach(i=>sums[i.kind]=(sums[i.kind]||0)+i.total);return `<div class="row" data-k="${esc(k)}" onclick="Q.cat=this.dataset.k;Q.view='liste';lager()"><div class="chip">${cic(k,'var(--pri)',20)}</div><div class="t"><b>${esc(k)}</b></div><div class="s">${cats[k].length}${Object.keys(sums).some(x=>sums[x]>0)?' · '+Object.keys(sums).filter(x=>sums[x]>0).map(x=>fmt(sums[x],x)).join(' + '):''}</div>${ic('chev','var(--sub)',16)}</div>`}).join('')}</div>`:`<div class="card" style="padding:20px;text-align:center;color:var(--sub)"><span>Noch nichts im Lager.</span><br><button class="btn" style="margin-top:12px" onclick="go('check','')">Regal-Check starten</button></div>`}
<div class="hint" style="margin-top:14px">Tipp: Oben rechts wechselst du auf die Listenansicht mit allen Rohstoffen als sortierbare Tabelle.</div>`;return}
let l=own.filter(i=>(Q.seg===0||(Q.seg===1&&needs(i))||(Q.seg===2&&soon(i)))&&(!Q.cat||i.kat===Q.cat)&&(!Q.gap||GAPS[Q.gap][1](i)));
const info=new Map(),sc=new Map();if(q)l=l.filter(i=>{const r=match(i,q);info.set(i.id,r);sc.set(i.id,r.s);return r.ok});
l=sortList(l,q?sc:null);
const cols=viewCols();
const arr=k=>Q.sort===k?(Q.dir>0?' ▲':' ▼'):'';
b.innerHTML=`<div class="tb"><button class="selbtn" onclick="pickCatFilter()">${Q.cat?cic(Q.cat,'var(--pri)',18):ic('list','var(--sub)',18)}<span style="flex:1">${Q.cat?esc(Q.cat):'Alle Kategorien'}</span></button><button class="selbtn" style="flex:0 0 42%" onclick="pickGap()">${ic('filter','var(--pri)',18)}<span style="flex:1">${Q.gap?esc(GAPS[Q.gap][0]):'Lücken finden'}</span></button></div>
<div class="tb"><button class="selbtn" onclick="pickSort()"><span style="flex:1">${SORTS[Q.sort][0]}</span></button><button onclick="Q.dir*=-1;lbody()" aria-label="Richtung">${Q.dir>0?'↑':'↓'}</button><button onclick="sheetCols()" aria-label="Spalten">${ic('cols','var(--pri)',18)}</button></div>
<div class="s" style="margin:10px 2px 6px">${l.length} / ${own.length}${lagerDirty(q)?` · <a href="#" class="lnk" onclick="lagerReset();return false">Zurücksetzen</a>`:''}</div>
${l.length?`<div class="card ${cols.length>3?'sc':''}" style="overflow:${cols.length>3?'auto':'hidden'};--w:${colW(cols)}px"><div class="th">${(window.AF=false,'')}<span class="lead"></span>${AF?'<span class="ph"></span>':''}<span class="c1 ${Q.sort==='name'?'on':''}" onclick="setSort('name')">Name${arr('name')}</span>${cols.map(k=>`<span class="c2 ${Q.sort===k?'on':''}" style="${cellSt(k)}" onclick="${SORTS[k]?`setSort('${k}')`:''}">${COLS[k][0]}${arr(k)}</span>`).join('')}</div>${l.map(i=>{const r=info.get(i.id)||{};
return `<div class="tr" onclick="go('artikel','${i.id}')"><div class="lead" title="${esc(i.kat)}">${cic(i.kat,'var(--sub)',20)}</div>${AF?`<div class="ph">${i.foto?`<img class="pic" src="${i.foto}" alt="">`:''}</div>`:''}<div class="c1"><div class="nm"><span class="t">${esc(i.name)}</span>${statusIcons(i)?`<span class="ri">${statusIcons(i)}</span>`:''}</div>${r.hit?`<div class="s" style="color:var(--pri);margin-top:3px;overflow-wrap:anywhere">${esc(r.hit)}</div>`:''}</div>${cols.map(k=>`<div class="c2" style="font-size:.82rem;${cellSt(k)}">${COLS[k][1](i)}</div>`).join('')}</div>`}).join('')}</div><div class="hint" style="margin-top:8px;text-align:center">Spaltenköpfe antippen zum Sortieren · die Suche findet auch deine eigenen Texte</div>`:`<div class="card" style="padding:20px;text-align:center;color:var(--sub)"><span>Nicht im Lager.</span>${q?lagerCatHits(q):''}${q?`<br><button class="btn" style="margin-top:12px" onclick="sheetNeu(Q.q)">„${esc(q)}“ neu anlegen</button>`:''}</div>`}`}
function lbody(){return lbody_L2.apply(this,arguments)}
/* ---------- Regal-Check ---------- */
let CK={q:''};
function check_L1(){const m=$('#main');const cat=R.id;
if(!cat){const cats={};CAT.forEach(c=>(cats[c.k]=cats[c.k]||[]).push(c));
m.innerHTML=`<div style="font-size:1.2rem;font-weight:600;letter-spacing:-.02em">Regal-Check</div><div class="s" style="margin:6px 0 14px">Wähle eine Kategorie, geh dein Regal durch und tippe auf alles, was du hast. Mengen und Details trägst du später nach.</div><div class="hint" style="margin:-6px 0 12px">Der Katalog ist nur eine Vorschlagsliste. Erst was du antippst, kommt in dein Lager.</div><div class="card">${Object.keys(cats).sort((a,b)=>a.localeCompare(b,'de')).map(k=>{const have=cats[k].filter(c=>S.items.some(i=>i.cid===c.id)).length;return `<div class="row" data-k="${esc(k)}" onclick="go('check',this.dataset.k)"><div class="chip">${cic(k,'var(--pri)',20)}</div><div class="t"><b>${esc(k)}</b></div><div class="s">${have} / ${cats[k].length}</div>${ic('chev','var(--sub)',16)}</div>`}).join('')}</div>`;return}
CK.q='';m.innerHTML=`<div style="display:flex;align-items:center;gap:8px"><span class="chip">${cic(cat,'var(--pri)',20)}</span><div style="font-size:1.1rem;font-weight:600;letter-spacing:-.02em">${esc(cat)}</div></div><div class="search" style="margin-top:12px"><span class="ib" style="color:var(--sub);width:40px">${ic('search','var(--sub)',19)}</span><input id="ck" placeholder="In dieser Kategorie suchen …" autocomplete="off"></div><div style="display:flex;justify-content:space-between;align-items:center;margin:10px 2px 6px"><span class="s" id="cc"></span><button class="lnk" onclick="ckAll()">Alle übernehmen</button></div><div class="card" id="cl" style="overflow:hidden"></div>`;
$('#ck').oninput=e=>{CK.q=e.target.value;ckList()};ckList()}
function check(){return check_L2.apply(this,arguments)}
function ckList_L1(){const cat=R.id;const terms=CK.q.trim().toLowerCase().split(/\s+/).filter(Boolean);let l=CAT.filter(c=>c.k===cat);const total=l.length;const have=l.filter(c=>S.items.some(i=>i.cid===c.id)).length;
if(terms.length)l=l.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).map(x=>x.c);else l.sort((a,b)=>a.n.localeCompare(b.n,'de'));
$('#cc').textContent=have+' / '+total+' im Lager';
$('#cl').innerHTML=l.map(c=>{const on=S.items.some(i=>i.cid===c.id);return `<div class="row ckrow ${on?'on':''}" onclick="toggleCat('${c.id}')"><div class="t"><b>${esc(c.n)}</b><div class="s" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.i||'')}</div></div><span class="tg ${on?'on':''}">${on?ic('check','#fff',28):''}</span></div>`}).join('')||'<div style="padding:20px;text-align:center;color:var(--sub)">Nichts gefunden.</div>'}
function ckList(){return ckList_L2.apply(this,arguments)}
function toggleCat_L1(id){const own=S.items.find(i=>i.cid===id);
if(own){const bare=own.unk&&!own.vessels.length&&!own.bezug.length&&!own.verw&&!own.beschr&&!own.notiz&&!own.quelle;if(!bare){toast('Hat schon Daten – bitte auf der Rohstoff-Seite entfernen');return}S.items=S.items.filter(i=>i!==own);S.shop=S.shop.filter(s=>s.item!==own.id)}
else{S.items.push(mk(CM[id],{unk:true}))}
save();ckList()}
function toggleCat(){return toggleCat_L2.apply(this,arguments)}
/* ---------- Rohstoff-Seite ---------- */
let ED={};
function artikel_L1(i){const m=$('#main');const edit=!!R.edit;ED={kat:i.kat,form:i.form,ort:i.ort||''};
const cs=i.vessels.reduce((a,v)=>a+v.cap,0),pct=cs?Math.min(100,i.total/cs*100):0;const ch=cheapest(i);
const bz={};tiers(i).sort((a,b)=>a.lief.localeCompare(b.lief)||a.menge-b.menge).forEach(x=>{const k=x.lief+'|'+(x.nr||'')+'|'+Math.round(x.menge*1000);bz[k]=[x]});
const rows=Object.keys(bz).map(l=>{const x=bz[l][0];const a=i.bezug.filter(y=>y.lief===x.lief&&(y.nr||'')===(x.nr||'')&&Math.round(y.menge*1000)===Math.round(x.menge*1000));const isb=ch&&ch.x===x;return `<div class="row" style="padding:8px 2px" onclick="sheetBezug('${i.id}','${x.id}')"><div class="t"><b>${esc(x.lief)} · ${fmt(x.menge,x.kind)}</b><div class="s">${esc(x.nr||'')}${x.nr?' · ':''}${a.length>1?a.length+' Preise, zuletzt ':''}${dde(x.datum)}</div></div><div style="font-size:.88rem;${isb?'color:var(--pri);font-weight:600':''}">${priceTxt(x).t}</div></div>`}).join('');
const ist=i.ist==='geprüft'?'<span class="badge">INCI geprüft</span>':!i.inci?'<span class="badge u">INCI fehlt</span>':'<span class="badge u">INCI ungeprüft</span>';
const vrow=i.vessels.map(v=>{return `<div class="row" style="padding:6px 2px" onclick="sheetVessel('${i.id}','${v.id}')"><div class="chip">${vic(v.typ,'var(--pri)',22)}</div><div class="t"><b>${vname(v)}</b><div class="s">${fmt(v.cap,i.kind)}${v.ort?' · '+esc(v.ort):''}</div></div></div>`}).join('');
const sel=(id,inner)=>`<button type="button" class="selbtn" id="${id}" onclick="${id==='pk_kat'?'pickKat()':'pickForm()'}">${inner}</button>`;
const katInner=`<span style="display:flex;align-items:center;gap:8px">${cic(ED.kat,'var(--pri)',18)}${esc(ED.kat)}</span><span style="color:var(--sub)">▾</span>`;
const formInner=`<span>${esc(ED.form||'–')}</span><span style="color:var(--sub)">▾</span>`;
const none='<span class="s">–</span>';
const stamm=edit?`<label class="fld"><span>Name des Rohstoffs (genauer Produktname)</span><input id="f_name" value="${esc(i.name)}"></label>
<label class="fld"><span>EAN / Barcode (optional)</span><input id="f_ean" inputmode="numeric" value="${esc(i.ean)}" placeholder="z. B. 4012345678901"></label>
<div class="two"><div class="fld"><span>Kategorie</span>${sel('pk_kat',katInner)}</div><div class="fld"><span>Form</span>${sel('pk_form',formInner)}</div></div><div class="fld"><span>Lagerort</span><button type="button" class="selbtn" id="pk_ort" onclick="pickArtOrt()"><span>${esc(ED.ort||'–')}</span><span style="color:var(--sub)">▾</span></button></div>`
:`<div class="kv"><span>Kategorie</span><span style="display:flex;gap:6px;align-items:center;justify-content:flex-end">${cic(i.kat,'var(--pri)',16)}${esc(i.kat)}</span></div><div class="kv"><span>Form</span><span>${esc(i.form||'–')}</span></div>${ortOf(i)?`<div class="kv"><span>Lagerort</span><span>${esc(ortOf(i))}</span></div>`:''}${i.ean?`<div class="kv"><span>EAN / Barcode</span><span style="overflow-wrap:anywhere">${esc(i.ean)}</span></div>`:''}<div class="kv"><span>Aufgenommen</span><span>${i.neu?dde(i.neu):'vor Version 1.0'}</span></div><div class="kv"><span>Zuletzt geändert</span><span>${(i.chg||i.neu)?dde(i.chg||i.neu):'–'}</span></div>`;
const inciBox=edit?`<label class="fld"><span>INCI-Bezeichnung</span><textarea id="f_inci" rows="2" placeholder="z. B. Simmondsia Chinensis Seed Oil">${esc(i.inci)}</textarea></label>
<div style="display:flex;gap:8px;margin-top:8px"><a class="pill" target="_blank" rel="noopener" href="#" onclick="this.href='https://www.google.com/search?q='+encodeURIComponent((val('f_name')||'')+' INCI')">${ic('web','currentColor',18)} Im Web suchen</a><button class="pill" type="button" onclick="sheetPaste()">Aus Text übernehmen</button></div>
<label class="chk"><input type="checkbox" id="f_ok" ${i.ist==='geprüft'?'checked':''}> INCI geprüft (z. B. mit Datenblatt oder Etikett)</label>
`:`<div style="overflow-wrap:anywhere;line-height:1.45">${i.inci?esc(i.inci):none}</div>${catSrc(i)}<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px">${ist}<button class="pill" type="button" onclick="sheetProduct('${i.id}')">Aus Produktseite übernehmen</button>${i.inci&&i.ist!=='geprüft'?`<button class="pill" type="button" onclick="inciConfirm('${i.id}')">Als geprüft bestätigen</button>`:''}</div>`;
const tx=(l,v)=>v?`<div class="txt"><div class="s">${l}</div>${esc(v)}</div>`:'';
const eigen=edit?`<label class="fld"><span>Beschreibung</span><textarea id="f_beschr" placeholder="Eigene Beschreibung …">${esc(i.beschr)}</textarea></label>
<label class="fld"><span>Verwendung / Wirkweise</span><textarea id="f_verw" placeholder="z. B. Einsatz 1–5 % in der Fettphase, Massageöl">${esc(i.verw)}</textarea></label>
${S.expert&&(i.kind==='w'||i.kind==='v')?`<label class="fld"><span>Dichte in g/ml (optional)</span><input id="f_dens" inputmode="decimal" value="${i.dens?nf(i.dens,3):''}"></label><div class="hint">Mit Dichte kannst du Menge und Preise in g oder ml eingeben, z. B. 0,92 für Öl.</div>`:''}<label class="fld"><span>Notiz</span><textarea id="f_notiz">${esc(i.notiz)}</textarea></label>
<div class="hint">Diese Texte schreibst du selbst. Sie bleiben auf deinem Gerät und werden bei der Suche gefunden.</div>`
:(tx('Beschreibung',i.beschr)+tx('Verwendung / Wirkweise',i.verw)+tx('Notiz',i.notiz)||`<div class="s">Noch nichts eingetragen. Mit ${ic('pencil','currentColor',13)} oben kannst du eigene Texte ergänzen.</div>`);
const mhdb=edit?`<div class="two"><label class="fld"><span>Mindesthaltbar bis</span><input id="f_mhd" type="date" value="${esc(i.mhd)}"></label><label class="fld"><span>Mindestmenge (${BASE[i.kind]})</span><input id="f_min" inputmode="decimal" value="${i.min?nf(i.min):''}"></label></div>
<label class="fld"><span>Quelle (Shop-Link oder Lieferant)</span><input id="f_quelle" value="${esc(i.quelle)}" placeholder="https://…"></label>`
:`<div class="kv"><span>Mindesthaltbar bis</span><span>${dde(i.mhd)}${soon(i)?' '+ic('alarm','var(--ambt)',15):''}</span></div><div class="kv"><span>Mindestmenge</span><span>${i.min?fmt(i.min,i.kind):'–'}</span></div><div class="kv"><span>Quelle</span><span>${i.quelle?(/^https?:/.test(i.quelle)?`<a class="lnk" target="_blank" rel="noopener" href="${esc(i.quelle)}">${ic('link','currentColor',16)} Link öffnen ›</a>`:esc(i.quelle)):'–'}</span></div>`;
m.innerHTML=(edit?`<div class="editbar"><button class="ib" onclick="cancelEdit()" aria-label="Abbrechen">${ic('x','var(--txt)',22)}</button><span id="et">Bearbeiten</span><button class="btn" id="esv" disabled onclick="saveArt('${i.id}')">Speichern</button></div>`:'')+
`<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px"><div style="min-width:0"><div class="cap">${esc(i.kat)}</div><div style="font-size:1.35rem;font-weight:600;letter-spacing:-.02em;margin-top:4px;overflow-wrap:anywhere">${esc(i.name)}</div></div>${edit?'':`<button class="ib" style="margin:-4px -8px 0 0" onclick="R.edit=true;draw()" aria-label="Bearbeiten">${ic('pencil','var(--pri)',22)}</button>`}</div>
<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px"><span class="s" style="overflow-wrap:anywhere">${esc(i.inci||'')}</span></div>${ampel(i)}
${i.hint?`<div class="s" style="color:var(--ambt);margin-top:6px">${esc(i.hint)}</div>`:''}
${heroHtml(i)}
<div class="card" style="margin-top:14px;padding:16px"><div class="s">Gesamtbestand</div><div style="font-size:1.9rem;font-weight:600;letter-spacing:-.02em;color:var(--pri)">${i.unk?'?':fmt(i.total,i.kind)}</div>${i.unk?'<div class="s">Menge unbekannt – trage sie mit „Bestand ändern“ nach.</div>':''}${i.vessels.length?`<div class="bar"><div style="width:${pct}%"></div></div>`:''}
${i.vessels.length?`<div class="s" style="margin-top:10px">${i.vessels.length} ${i.vessels.length>1?'Gefäße':'Gefäß'} · Nenninhalt ${fmt(cs,i.kind)}${i.total>0&&i.total<cs-1e-9?' · angebrochen':''}</div>`:''}
<div class="btns" style="margin-top:14px"><button class="btn sec" onclick="sheetMenge('${i.id}')">Bestand ändern</button><button class="btn" onclick="sheetShop('${i.id}')">Auf Einkaufsliste</button></div>
<div style="display:flex;justify-content:space-between;margin-top:6px"><button class="lnk" onclick="used('${i.id}')">Aufgebraucht</button><button class="lnk" onclick="labelFor('${i.id}')">Etikett</button></div></div>
<details class="acc" open><summary>Gefäße<small>${i.vessels.length?i.vessels.length:''}</small></summary><div class="in">${vrow||'<div class="s" style="margin-bottom:6px">Gefäße sind optional: Verpackung und Lagerort festhalten. Die Menge ändern sie nicht.</div>'}<button class="lnk" onclick="sheetVessel('${i.id}')">+ Gefäß hinzufügen</button></div></details>
<details class="acc" open><summary>INCI</summary><div class="in" id="af0">${inciBox}</div></details>
<details class="acc" open><summary>Stammdaten</summary><div class="in" id="af1">${stamm}</div></details>
<details class="acc" open><summary>Meine Angaben</summary><div class="in" id="af2">${eigen}</div></details>
<details class="acc"><summary>Haltbarkeit, Quelle &amp; Minimum</summary><div class="in" id="af3">${mhdb}</div></details>
<details class="acc"><summary>Bezugsquellen &amp; Preise<small>${i.bezug.length||''}</small></summary><div class="in">${rows||'<div class="s" style="margin-bottom:6px">Noch kein Bezug erfasst.</div>'}<button class="lnk" onclick="sheetBezug('${i.id}')">+ Bezug / neuer Preis</button>${i.ordered?`<div class="hint">Zuletzt bestellt: ${dde(i.ordered)}</div>`:''}</div></details>
${edit?'':`<div class="card" style="margin-top:14px;padding:14px;display:flex;gap:14px;align-items:center"><div style="width:88px;height:88px;flex:none;border:1px solid var(--line);border-radius:8px;overflow:hidden">${QR.toSVG('INCIHEINZ:'+i.id,{margin:1})}</div><div style="min-width:0"><div class="s">Artikelcode</div><div style="font:700 1.05rem ui-monospace,Menlo,Consolas,monospace;letter-spacing:.06em">${esc(i.id.toUpperCase())}</div><div class="s" style="margin-top:2px">Derselbe QR-Code steht auf dem Etikett.</div><button class="lnk" style="margin-top:4px" onclick="labelFor('${i.id}')">Etikett drucken</button></div></div>`}
${edit?'':`<div style="text-align:center;margin-top:18px"><button class="lnk" style="color:var(--err)" onclick="sheetDel('${i.id}')">Rohstoff entfernen</button></div>`}`;
if(edit)['af0','af1','af2','af3'].forEach(k=>{const e=$('#'+k);e.addEventListener('input',dirty);e.addEventListener('change',dirty)})}
function artikel(){return artikel_L13.apply(this,arguments)}
function dirty_L1(){const b=$('#esv');if(b){b.disabled=false;b.textContent='Speichern *'}const t=$('#et');if(t)t.textContent='Bearbeiten *'}
function dirty(){return dirty_L2.apply(this,arguments)}
function cancelEdit(){const b=$('#esv');if(b&&!b.disabled){openSheet(`<h2>Änderungen verwerfen?</h2><div style="font-size:.9rem">Deine Änderungen an diesem Rohstoff wurden noch nicht gespeichert.</div><div class="btns"><button class="btn danger" onclick="R.edit=false;draw()">Verwerfen</button><button class="btn" onclick="closeSheet()">Weiter bearbeiten</button></div>`)}else{R.edit=false;draw()}}
function pickKat(){pick('Kategorie',CATS.map(c=>[c,c,cic(c,'var(--pri)',20)]),ED.kat,v=>{ED.kat=v;$('#pk_kat').innerHTML=`<span style="display:flex;align-items:center;gap:8px">${cic(v,'var(--pri)',18)}${esc(v)}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
function pickForm(){pick('Form',FORMS.map(f=>[f,f||'–']),ED.form,v=>{ED.form=v;$('#pk_form').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`;dirty()})}
function saveArt_L1(id){const i=getI(id);const n=val('f_name').trim();if(!n){toast('Der Name darf nicht leer sein');return}
i.name=n;i.inci=val('f_inci').trim();i.ist=$('#f_ok').checked&&i.inci?'geprüft':i.inci?'ungeprüft':'eigen';i.kat=ED.kat;i.form=ED.form;i.beschr=val('f_beschr');i.verw=val('f_verw');i.notiz=val('f_notiz');i.mhd=val('f_mhd');i.quelle=val('f_quelle').trim();i.ean=val('f_ean').trim();i.min=num(val('f_min'))||0;i.ort=ED.ort||'';if(document.getElementById('f_dens'))i.dens=num(val('f_dens'))||0;R.edit=false;save();draw();toast('Gespeichert')}
function saveArt(){return saveArt_L7.apply(this,arguments)}
function used_L1(id){const i=getI(id);i.unk=false;i.total=0;i.vessels.forEach(v=>v.amount=0);save();draw();toast('Als aufgebraucht markiert')}
function used(){return used_L2.apply(this,arguments)}
function parseInci(text){const lines=String(text||'').split(/\r?\n/);
for(let n=0;n<lines.length;n++){const m=lines[n].match(/^\s*(?:INCI(?:[- ](?:Deklaration|Bezeichnung|Name|Liste))?|Inhaltsstoffe|Ingredients|Ingredientes|Composición|Zusammensetzung)\s*[:：]\s*(.*)$/i);if(!m)continue;
let acc=m[1].trim();for(let k=n+1;k<lines.length&&k<n+8;k++){const l=lines[k].trim();if(!l)break;if(LBLRE.test(l))break;if(acc&&/[.;]$/.test(acc)&&!/,$/.test(acc))break;acc+=(acc?' ':'')+l;const cut=acc.search(/[.;]\s+[A-ZÄÖÜ][a-zäöü]/);if(cut>0){acc=acc.slice(0,cut+1);break}if(acc.length>700)break}
acc=acc.replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim().replace(/[.;]+$/,'');if(acc)return acc}
return ''}
function sheetPaste(){
openSheet(`<h2>INCI aus Text übernehmen</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text der Produktseite oder nur die Zeile mit den Inhaltsstoffen und füge ihn hier ein. Gesucht wird nach „INCI:“, „Inhaltsstoffe:“ oder „Ingredients:“. Bitte das Ergebnis kurz prüfen.</div><textarea id="pt" rows="6" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit" placeholder="Text hier einfügen"></textarea><div class="err" id="er"></div><div class="btns"><button class="btn" id="pg">Übernehmen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`);
$('#pg').onclick=()=>{const r=parseInci(val('pt'));if(!r){$('#er').textContent='Keine INCI-Zeile gefunden. Bitte von Hand eintragen.';return}closeSheet();$('#f_inci').value=r;$('#f_ok').checked=false;dirty();toast('INCI übernommen – bitte prüfen')}}
function sheetMenge(id){const i=getI(id);const u=pickU(i.total,i.kind);openSheet(`<h2>Bestand ändern</h2>
<div class="two"><label class="fld"><span>Gesamtmenge</span><input id="f1" inputmode="decimal" value="${nf(i.total/U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="f2">${allUnits(u)}</select></label></div>
<div class="hint">Einheiten: Feststoff (mg, g, kg), Flüssigkeit (ml, l), Länge (mm, cm), Stück oder Tropfen.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveMenge('${id}')">Speichern</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function saveMenge_L1(id){const i=getI(id);let u=val('f2');let t=num(val('f1'));{const c=densC(i,t,u);if(c){t=c.n;u=c.u}}if(t==null||t<0){$('#er').textContent='Bitte eine Menge eingeben.';return}
const nk=U[u].k;if(nk!==i.kind&&i.vessels.length){$('#er').textContent='Die Einheitenart lässt sich nicht ändern, solange Gefäße angelegt sind. Bitte zuerst die Gefäße entfernen.';return}
const tb=toB(t,u);
const chg=nk!==i.kind;if(chg){i.kind=nk;i.min=0;i.bezug.forEach(b=>b.kind=nk)}i.total=tb;i.unk=false;save();draw();if(chg)toast('Preise bitte prüfen')}
function saveMenge(){return saveMenge_L2.apply(this,arguments)}
/* ---------- Gefäße ---------- */
let VS={typ:'dose',ort:''};
const ortBtn=()=>`<button type="button" class="selbtn" id="vo" onclick="pickOrt()"><span>${esc(VS.ort||'–')}</span><span style="color:var(--sub)">▾</span></button>`;
function pickOrt(){pick('Lagerort',[['','– kein Lagerort –']].concat(S.orte.map(o=>[o,o])),VS.ort,v=>{VS.ort=v;$('#vo').innerHTML=`<span>${esc(v||'–')}</span><span style="color:var(--sub)">▾</span>`})}
function sheetVessel(id,vid){const i=getI(id);const v=vid?i.vessels.find(x=>x.id===vid):null;
if(v){VS.ort=v.ort||'';const u=pickU(v.cap,i.kind);
openSheet(`<h2>${vname(v)}</h2><div class="two" style="align-items:end"><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" value="${nf(v.cap/U[u].f,3)}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveVessEdit('${id}','${vid}')">Speichern</button><button class="btn danger" onclick="delVessel('${id}','${vid}')">Gefäß entfernen</button></div>`);return}
const pre=!i.unk&&i.total>0&&!i.vessels.length;const u=pre?pickU(i.total,i.kind):defUnit(i.kind);VS.typ=i.kind==='p'?'stueck':i.kind==='v'?'flasche':'dose';VS.ort='';
openSheet(`<h2>Gefäß hinzufügen</h2><div class="vt" id="vt">${Object.keys(VT).map(k=>`<button type="button" data-t="${k}" class="${k===VS.typ?'on':''}">${vic(k,'currentColor',26)}${VT[k].n}</button>`).join('')}</div>
<div class="two" style="align-items:end"><label class="fld"><span>Anzahl</span><input id="vn" inputmode="numeric" value="1"></label><label class="fld"><span>Nenninhalt</span><input id="vc" inputmode="decimal" placeholder="200" value="${pre?nf(i.total/U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="vu">${unitSelD(i,u)}</select></label></div>
<div class="fld"><span>Lagerort</span>${ortBtn()}</div>
<div class="hint">Die Menge des Rohstoffs bleibt unverändert. Ist noch keine Menge eingetragen, setzt die App Anzahl × Nenninhalt.</div>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveVessel('${id}')">Speichern</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`);
document.querySelectorAll('#vt button').forEach(b=>b.onclick=()=>{VS.typ=b.dataset.t;document.querySelectorAll('#vt button').forEach(x=>x.classList.toggle('on',x===b))})}
function saveVessel_L1(id){const i=getI(id);const n=Math.max(1,Math.round(num(val('vn'))||1));const u=val('vu');const c=num(val('vc'));if(!(c>0)){$('#er').textContent='Bitte den Nenninhalt eingeben.';return}
const cap=toB(c,u);const setQ=i.unk||!(i.total>0);if(setQ){i.total=n*cap;i.unk=false}
let nr=Math.max(0,...i.vessels.filter(v=>v.typ===VS.typ).map(v=>v.nr));for(let k=0;k<n;k++)i.vessels.push({id:uid(),typ:VS.typ,nr:++nr,cap,ort:VS.ort});
save();draw();toast(n+(n>1?' Gefäße':' Gefäß')+' hinzugefügt')}
function saveVessel(){return saveVessel_L2.apply(this,arguments)}
function saveFill_L1(id,vid,u){const i=getI(id);const v=i.vessels.find(x=>x.id===vid);const n=num(val('fz'));if(n==null||n<0){$('#er').textContent='Bitte einen Füllstand eingeben.';return}const nb=toB(n,u);if(nb>v.cap+1e-9){$('#er').textContent='Der Füllstand ist größer als der Nenninhalt ('+fmt(v.cap,i.kind)+').';return}
i.total=Math.max(0,i.total+(nb-v.amount));v.amount=nb;v.ort=VS.ort;save();draw()}
function saveFill(){return saveFill_L2.apply(this,arguments)}
function delVessel_L1(id,vid){const i=getI(id);i.vessels=i.vessels.filter(x=>x.id!==vid);save();draw()}
function delVessel(){return delVessel_L2.apply(this,arguments)}
/* ---------- Bezug, Einkaufsliste ---------- */
function sheetBezug0(id,bid){const i=getI(id);const old=bid?i.bezug.find(x=>x.id===bid):null;const u=defUnit(i.kind);const ls=Object.keys(S.lief);
openSheet(`<h2>${old?'Neuer Preis / Bezug':'Bezugsquelle hinzufügen'}</h2>
<label class="fld"><span>Lieferant</span><select id="f1" onchange="if(this.value==='__n')newLiefFromBezug('${id}','${bid||''}')">${liefOpts(BZPRE||(old?old.lief:''))}</select></label>
<label class="fld"><span>Hersteller-/Artikelnummer (optional)</span><input id="f2" value="${esc(old?old.nr:'')}"></label>
<div class="two"><label class="fld"><span>Preis in €</span><input id="f3" inputmode="decimal"></label><label class="fld"><span>für Menge</span><input id="f4" inputmode="decimal" value="${old?nf(old.menge/U[u].f,3):''}"></label><label class="fld u" style="flex:0 0 28%"><span>Einheit</span><select id="f5">${allUnits(u)}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveBezug('${id}')">Speichern</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>
${old?tierHist(i,old):''}<div class="hint">Jeder Preis wird mit Datum gespeichert, so entsteht ein Preisverlauf. Die Einheit kann Gewicht, Volumen oder Stück sein. Der Preisvergleich berücksichtigt nur Angebote in der Einheitenart deines Bestands.</div>`)}
function saveBezug_L1(id){const i=getI(id);const l=val('f1').trim(),p=num(val('f3')),m=num(val('f4'));if(!l||l==='__n'){$('#er').textContent='Bitte einen Lieferanten angeben.';return}if(!(p>=0)||!(m>0)){$('#er').textContent='Bitte Preis und Menge angeben.';return}
i.bezug.push({id:uid(),lief:l,nr:val('f2').trim(),preis:p,menge:bzM(i,m,val('f5')),kind:bzK(i,val('f5')),datum:today()});if(!S.lief[l])S.lief[l]={frei:0,versand:0};save();draw()}
function saveBezug(){return saveBezug_L2.apply(this,arguments)}
function sheetShop_L1(id){const i=getI(id);const u=defUnit(i.kind);const ls=[...new Set(i.bezug.map(x=>x.lief))];const ch=cheapest(i);
openSheet(`<h2>Auf Einkaufsliste</h2><div style="font-size:.9rem;font-weight:500;margin-bottom:2px">${esc(i.name)}</div><div class="s">Aktuell im Lager: ${fmt(i.total,i.kind)}. Du kannst den Rohstoff auch setzen, wenn noch etwas da ist.</div>
<div class="two"><label class="fld"><span>Menge</span><input id="f1" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="f2">${unitSelD(i,u)}</select></label></div>
<label class="fld"><span>Lieferant</span><select id="f3"><option value="">– offen –</option>${ls.map(l=>`<option ${ch&&ch.x.lief===l?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveShop('${id}')">Hinzufügen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function sheetShop(){return sheetShop_L2.apply(this,arguments)}
function saveShop_L1(id){const a=num(val('f1'));if(!(a>0)){$('#er').textContent='Bitte eine Menge eingeben.';return}S.shop.push({id:uid(),item:id,menge:densB(getI(id),a,val('f2')),lief:val('f3')});save();closeSheet();toast('Zur Einkaufsliste hinzugefügt')}
function saveShop(){return saveShop_L2.apply(this,arguments)}
function sheetDel(id){const i=getI(id);openSheet(`<h2>Rohstoff entfernen?</h2><div style="font-size:.9rem">„${esc(i.name)}“ wird mit allen Gefäßen, Texten und Preisen aus deinem Lager gelöscht. Der Katalog bleibt unverändert.</div><div class="btns"><button class="btn danger" onclick="doDel('${id}')">Entfernen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function doDel_L1(id){S.items=S.items.filter(i=>i.id!==id);S.shop=S.shop.filter(s=>s.item!==id);save();tab('lager')}
function doDel(){return doDel_L2.apply(this,arguments)}
/* ---------- Einkauf ---------- */
const cost=(s,l)=>{const i=getI(s.item);const b=tiers(i).filter(x=>x.lief===l&&x.kind===i.kind).sort((a,b)=>per(a).v-per(b).v)[0];return b?s.menge*b.preis/b.menge:null};
function einkauf(){const m=$('#main');const rows=S.shop.filter(s=>getI(s.item));
const sug=S.items.filter(needs);
const sugc=sug.length?`<div class="card" style="padding:12px 14px;margin-top:12px;display:flex;align-items:center;gap:12px">${ic('pie','var(--ambt)',24)}<div style="flex:1;font-size:.85rem"><b style="font-weight:600">${sug.length}</b> unter Mindestbestand, noch nicht auf der Liste</div><button class="btn" style="height:38px;font-size:.82rem" onclick="sheetSug()">Anzeigen</button></div>`:'';
const head=`<div style="display:flex;justify-content:space-between;align-items:center"><span class="cap">${rows.length} Posten auf der Liste</span><span><button class="lnk" style="margin-right:16px" onclick="sheetExpShop()">Export</button><button class="lnk" onclick="sheetAddShop()">+ Rohstoff</button></span></div>
<div class="seg" style="margin-top:8px"><button class="${E.mode==='liste'?'on':''}" onclick="E.mode='liste';einkauf()">Alle Rohstoffe</button><button class="${E.mode==='lief'?'on':''}" onclick="E.mode='lief';einkauf()">Nach Lieferant</button></div>${sugc}`;
if(!rows.length){m.innerHTML=head+`<div class="card" style="padding:24px;text-align:center;color:var(--sub);margin-top:14px">Die Einkaufsliste ist leer.<br>Füge Rohstoffe über „+ Rohstoff“ oder auf der Rohstoff-Seite hinzu.</div>`;return}
let body='';
if(E.mode==='liste'){let est=0;
body=`<div class="card" style="margin-top:14px;overflow:hidden">${rows.map(s=>{const i=getI(s.item);const ls=[...new Set(i.bezug.map(x=>x.lief))];const c=s.lief?cost(s,s.lief):null;const pr=ls.map(x=>({x,c:cost(s,x)}));const valid=pr.filter(p=>p.c!=null).map(p=>p.c);const minc=valid.length?Math.min(...valid):Infinity;if(c!=null)est+=c;else if(isFinite(minc))est+=minc;
return `<div style="padding:12px 14px;border-bottom:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:8px"><div style="min-width:0;cursor:pointer" onclick="go('artikel','${i.id}')"><div style="font-weight:500;font-size:.92rem;overflow-wrap:anywhere">${esc(i.name)}</div><div class="s">${fmt(s.menge,i.kind)} · im Lager ${fmt(i.total,i.kind)}${c!=null?' · <b style="color:var(--txt);font-weight:600">'+eur(c)+'</b>':''}</div></div><div style="display:flex;flex:none"><button class="gk" onclick="sheetBought('${s.id}')">${ic('import','#fff',19)}Gekauft</button><button class="ib" style="width:34px;height:34px" onclick="delShop('${s.id}')" aria-label="Entfernen">${ic('trash','var(--sub)',22)}</button></div></div>
<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${pr.map(p=>`<button class="pill ${p.x===s.lief?'on':''}" data-l="${esc(p.x)}" onclick="setLief('${s.id}',this.dataset.l)">${esc(p.x)}${p.c!=null?' · '+eur(p.c):''}${ls.length>1&&p.c===minc?' ✓':''}</button>`).join('')||'<span class="s">Kein Bezug erfasst</span>'}</div></div>`}).join('')}</div>
<div style="display:flex;justify-content:space-between;margin:12px 4px 0"><span class="s">Geschätzte Summe (ohne Versand)</span><b style="font-weight:600">${eur(est)}</b></div>`}
else{const groups={};rows.forEach(s=>{(groups[s.lief||'']=groups[s.lief||'']||[]).push(s)});const order=Object.keys(groups).sort((a,b)=>(a===''?1:0)-(b===''?1:0));
body=order.map(l=>{const g=groups[l];const sum=g.reduce((a,s)=>a+(cost(s,l)||0),0);const cfg=S.lief[l]||{frei:0,versand:0};let prog='';
if(l){if(cfg.frei>0){const rest=cfg.frei-sum;prog=`<div class="bar"><div style="width:${Math.min(100,sum/cfg.frei*100)}%"></div></div><div class="s" style="margin-top:6px;color:${rest>0?'var(--ambt)':'var(--pri)'}">${rest>0?`Noch ${eur(rest)} bis versandkostenfrei`:'Versandkostenfrei erreicht'}</div>`}else prog=`<div class="s" style="margin-top:6px">Versandregeln nicht hinterlegt</div>`}
const total=sum+(l&&cfg.frei>0&&sum<cfg.frei?cfg.versand:0);
return `<div class="card" style="margin-top:14px;overflow:hidden"><div style="padding:12px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center"><b style="font-weight:600">${l?esc(l):'Lieferant offen'}</b>${l?`<button class="lnk" data-l="${esc(l)}" onclick="sheetLief(this.dataset.l)">Versand ›</button>`:''}</div>
${g.map(s=>{const i=getI(s.item);const c=l?cost(s,l):null;return `<div style="padding:10px 14px;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:8px"><div style="font-size:.9rem;font-weight:500;min-width:0;overflow-wrap:anywhere">${esc(i.name)}<div class="s" style="font-weight:400">${fmt(s.menge,i.kind)}</div></div><div style="font-size:.88rem">${c!=null?eur(c):''}</div></div>`}).join('')}
<div style="padding:12px 14px"><div style="display:flex;justify-content:space-between"><span class="s">Summe${l&&cfg.frei>0&&sum<cfg.frei?' inkl. '+eur(cfg.versand)+' Versand':''}</span><b style="font-weight:600">${l?eur(total):''}</b></div>${prog}</div></div>`}).join('')}
m.innerHTML=head+body}
function sugAmount(i){return i.min>0?Math.max(i.min*2-i.total,i.min):(i.kind==='w'||i.kind==='v'?100:1)}
function sheetSug(){const sug=S.items.filter(needs);if(!sug.length){closeSheet();return}openSheet(`<h2>Unter Mindestbestand</h2><div class="s" style="margin-bottom:6px">Wähle aus, was auf die Einkaufsliste soll.</div>${sug.map(i=>`<label class="chk" style="padding:8px 0;border-bottom:1px solid var(--line);margin:0"><input type="checkbox" class="sg" value="${i.id}" checked><div style="flex:1;min-width:0"><div style="font-weight:500;overflow-wrap:anywhere">${esc(i.name)}</div><div class="s">${fmt(i.total,i.kind)}${i.min?' · Min. '+fmt(i.min,i.kind):''} · Vorschlag ${fmt(sugAmount(i),i.kind)}</div></div></label>`).join('')}<div class="btns"><button class="btn" onclick="addSelected()">Auf die Liste setzen</button></div>`)}
function addSelected(){const ids=[...document.querySelectorAll('.sg:checked')].map(e=>e.value);ids.forEach(id=>{const i=getI(id);const c=cheapest(i);S.shop.push({id:uid(),item:id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();closeSheet();tab('einkauf');toast('Auf die Liste übernommen')}
function addSuggest(){S.items.filter(needs).forEach(i=>{const c=cheapest(i);S.shop.push({id:uid(),item:i.id,menge:sugAmount(i),lief:c?c.x.lief:''})});save();tab('einkauf');toast('Auf die Liste übernommen')}
function setLief(id,l){const s=S.shop.find(x=>x.id===id);s.lief=s.lief===l?'':l;save();einkauf()}
function delShop_L1(id){S.shop=S.shop.filter(x=>x.id!==id);save();einkauf()}
function delShop(){return delShop_L2.apply(this,arguments)}
function sheetLief(l){const c=S.lief[l]||{frei:0,versand:0};openSheet(`<h2>Versand: ${esc(l)}</h2><label class="fld"><span>Versandkostenfrei ab (€)</span><input id="f1" inputmode="decimal" value="${c.frei||''}"></label><label class="fld"><span>Versandkosten darunter (€)</span><input id="f2" inputmode="decimal" value="${c.versand||''}"></label><div class="btns"><button class="btn" id="sv">Speichern</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`);
$('#sv').onclick=()=>{S.lief[l]={frei:num(val('f1'))||0,versand:num(val('f2'))||0};save();closeSheet();einkauf()}}
function sheetAddShop(){openSheet(`<h2>Rohstoff zur Einkaufsliste</h2><input id="as" placeholder="Rohstoff im Lager suchen …" autocomplete="off" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit"><div id="ah"></div>`);
const f=()=>{const q=val('as').trim().toLowerCase();const l=S.items.filter(i=>!q||i.name.toLowerCase().includes(q)).slice(0,8);$('#ah').innerHTML=l.map(i=>`<div class="hit" onclick="sheetShop('${i.id}')"><b>${esc(i.name)}</b><div class="s">${fmt(i.total,i.kind)} im Lager</div></div>`).join('')||'<div class="hint">Nichts gefunden.</div>'};$('#as').oninput=f;f()}
function sheetBought(sid){const s=S.shop.find(x=>x.id===sid);const i=getI(s.item);const u=pickU(s.menge,i.kind);openSheet(`<h2>Gekauft</h2><div style="font-size:.9rem;font-weight:500">${esc(i.name)}</div>
<div class="two"><label class="fld"><span>Gelieferte Menge</span><input id="b1" inputmode="decimal" value="${nf(s.menge/U[u].f,3)}"></label><label class="fld u"><span>Einheit</span><select id="b2">${unitSelD(i,u)}</select></label></div>
<label class="chk"><input type="checkbox" id="b3" checked> Zum Lagerbestand addieren</label><div class="hint">Setzt außerdem „Zuletzt bestellt“ auf heute und nimmt den Rohstoff von der Liste.</div>
<div class="btns"><button class="btn" onclick="doBought('${sid}')">Eintragen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function doBought_L1(sid){const s=S.shop.find(x=>x.id===sid);const i=getI(s.item);const n=num(val('b1'));if(n>0&&$('#b3').checked){i.total+=densB(i,n,val('b2'));i.unk=false}i.ordered=today();S.shop=S.shop.filter(x=>x.id!==sid);save();closeSheet();einkauf();toast('Eingetragen')}
function doBought(){return doBought_L2.apply(this,arguments)}
function exportText(l){const rows=S.shop.filter(s=>getI(s.item)&&(l==='*'||s.lief===l));const g={};rows.forEach(s=>{(g[s.lief||'Lieferant offen']=g[s.lief||'Lieferant offen']||[]).push(s)});return Object.keys(g).map(k=>k+'\n'+g[k].map(s=>'- '+getI(s.item).name+': '+fmt(s.menge,getI(s.item).kind)).join('\n')).join('\n\n')}
function sheetExport_L1(){openSheet(`<h2>Export</h2>`+[['cart','Einkaufsliste','Nach Lieferant oder als ganze Liste','sheetExpShop()'],['export','Bestandstabelle','Mit Filter, als Excel, CSV oder Text','sheetExpStock()'],['shield','Sicherung der ganzen App','Zum Wiederherstellen, z. B. auf einem neuen Handy','sheetBackup()']].map(x=>`<div class="row" style="padding:0 2px" onclick="${x[3]}"><div style="width:32px;display:flex;justify-content:center">${ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b><div class="s">${x[2]}</div></div>${ic('chev','var(--sub)',18)}</div>`).join(''))}
function sheetExport(){return sheetExport_L3.apply(this,arguments)}
function showExport(l){const t=exportText(l);openSheet(`<h2>Einkaufsliste</h2><textarea id="bk" readonly style="width:100%;height:170px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.85rem">${esc(t)}</textarea><div class="btns"><button class="btn" onclick="cp()">${ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" onclick="closeSheet()">Schließen</button></div>`)}
function cp(){const e=$('#bk');e.select();try{navigator.clipboard.writeText(e.value).then(()=>toast('Kopiert'),()=>{document.execCommand('copy');toast('Kopiert')})}catch(x){try{document.execCommand('copy');toast('Kopiert')}catch(_){}}}

/* ---------- Sprache ---------- */
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function prep(d){if(d.fb)return;d.fb=Object.keys(d.dict).filter(k=>k.length>=5).sort((a,b)=>b.length-a.length).map(k=>[new RegExp('(?<![\\p{L}])'+reEsc(k)+'(?![\\p{L}])','gu'),d.dict[k]]);d.pr=d.pats.map(p=>[new RegExp(p[0]),p[1]])}
const tmGet=s=>{const k=s.trim();if(!k)return null;const a=S.tm&&S.tm[k],b=typeof RZIM!=='undefined'&&RZIM&&RZIM.tm&&RZIM.tm[k];const e=a||b;return e&&e[LANG]?e[LANG]:null};
const tmOn=()=>{if(typeof RZIM!=='undefined'&&RZIM&&RZIM.tm)return true;for(const k in (S.tm||{}))return true;return false};
function trStr(s){const tv=tmGet(s);if(tv!==null)return s.replace(s.trim(),()=>tv);if(LANG==='de')return s;const d=LANGS[LANG];if(!d)return s;prep(d);const k=s.trim();if(!k)return s;const r=d.dict[k];if(r!==undefined)return s.replace(k,()=>r);
for(const [re,rep] of d.pr)if(re.test(k))return s.replace(k,()=>k.replace(re,rep));
let out=k;for(const [re,rep] of d.fb)out=out.replace(re,()=>rep);return out===k?s:s.replace(k,()=>out)}
function trWalk(root){if((LANG==='de'&&!tmOn())||!root)return;if(root.nodeType===3){trNode(root);return}if(root.nodeType!==1)return;
const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;const l=[];while(n=w.nextNode())l.push(n);l.forEach(trNode);
const els=root.matches&&root.matches('[placeholder],[aria-label],[title],optgroup')?[root]:[];root.querySelectorAll('[placeholder],[aria-label],[title],optgroup').forEach(e=>els.push(e));
els.forEach(e=>['placeholder','aria-label','title','label'].forEach(a=>{if(e.hasAttribute(a)){const v=e.getAttribute(a),r=trStr(v);if(r!==v)e.setAttribute(a,r)}}))}
function trNode(n){const p=n.parentElement;if(!p||/^(TEXTAREA|SCRIPT|STYLE)$/.test(p.tagName))return;const v=n.nodeValue;if(!v.trim())return;const tv=tmGet(v);if(tv!==null){n.nodeValue=v.replace(v.trim(),()=>tv);return}if(p.classList.contains('nm')||LANG==='de')return;const r=trStr(v);if(r!==v)n.nodeValue=r}
let OBS=null;
function startI18n(){const app=$('#app');OBS=new MutationObserver(ms=>{if(LANG==='de'&&!tmOn())return;OBS.disconnect();ms.forEach(m=>{if(m.type==='characterData')trWalk(m.target);else m.addedNodes.forEach(trWalk)});OBS.observe(app,{childList:true,subtree:true,characterData:true})});OBS.observe(app,{childList:true,subtree:true,characterData:true})}
function setLang_L1(l){LANG=l;LOC=locOf(l);S.lang=l;document.documentElement.lang=l;save();closeSheet();draw();trWalk($('#app'))}
function setLang(){return setLang_L2.apply(this,arguments)}
function pickLang(){pick('Sprache',[['de','Deutsch'],['en','English'],['es','Español']],LANG,setLang)}
/* ---------- Neu ---------- */
let NEU={c:null};
function sheetNeu_L1(pre,ean,foto){NEU={c:null,ean:ean||'',foto:foto||''};openSheet(`<h2>Neuer Rohstoff</h2>
<input id="n1" autocomplete="off" placeholder="Name eingeben, z. B. Shea" value="${esc(pre||'')}" style="width:100%;height:46px;border:2px solid var(--pri);border-radius:12px;padding:0 14px;font:inherit;font-size:.95rem;background:var(--surf);color:var(--txt)">
<div class="cap" style="margin:14px 0 2px">Vorschläge aus dem Katalog</div><div id="hits"></div><button class="pill" style="margin-top:8px" onclick="sheetProduct(null)">Aus Produktseite übernehmen</button>
<div class="two"><label class="fld"><span>Menge (optional)</span><input id="n2" inputmode="decimal"></label><label class="fld u"><span>Einheit</span><select id="n3">${allUnits('g')}</select></label></div>
<div class="err" id="er"></div><div class="btns"><button class="btn" onclick="saveNeu(0)">Speichern</button><button class="btn sec" onclick="saveNeu(1)">Als eigenen Rohstoff anlegen</button></div>`);
$('#n1').oninput=()=>{NEU.c=null;hits()};hits();setTimeout(()=>$('#n1').focus(),50)}
function sheetNeu(){return sheetNeu_L3.apply(this,arguments)}
function hits(){const q=val('n1').trim().toLowerCase();const h=$('#hits');if(!q){h.innerHTML='<div class="hint" style="padding:8px 0">Tippe einen Namen – der Katalog enthält '+CAT.length+' Einträge.</div>';return}
const terms=q.split(/\s+/).filter(Boolean);const l=CAT.map(c=>({c,s:score({n:c.n,a:c.a,i:c.i,k:''},terms)})).filter(x=>x.s).sort((a,b)=>b.s-a.s||a.c.n.length-b.c.n.length).slice(0,10).map(x=>x.c);
h.innerHTML=l.length?l.map(c=>`<div class="hit ${NEU.c===c.id?'on':''}" onclick="pickHit('${c.id}')"><b>${esc(c.n)}</b><div class="s">Katalog · ${esc(c.k)}${S.items.some(i=>i.cid===c.id)?' · schon im Lager':''}</div></div>`).join(''):'<div class="hint" style="padding:8px 0">Kein Treffer – du kannst ihn als eigenen Rohstoff anlegen.</div>'}
function pickHit(id){NEU.c=id;const c=CM[id];$('#n1').value=c.n;$('#n3').value=c.u==='ml'?'ml':'g';hits()}
function saveNeu_L1(own){const name=val('n1').trim();if(!name){$('#er').textContent='Bitte mindestens einen Namen eingeben.';return}
const a=num(val('n2'));const u=val('n3');const kind=U[u].k;const ab=a>0?toB(a,u):0;
let c=!own&&NEU.c?CM[NEU.c]:null;if(!own&&!c)c=CAT.find(x=>x.n.toLowerCase()===name.toLowerCase())||null;
let it=c?S.items.find(i=>i.cid===c.id):null;
if(it){it.total+=ab}else{it=c?mk(c,{kind,total:ab}):mk(null,{name,kind,total:ab});S.items.push(it)}
if(NEU.ean&&!it.ean)it.ean=NEU.ean;if(NEU.foto)it.foto=NEU.foto;save();closeSheet();stack=[];R={name:'artikel',id:it.id,edit:!c&&!NEU.c};draw();toast(c?'Aus Katalog übernommen':'Eigener Rohstoff angelegt')}
function saveNeu(){return saveNeu_L4.apply(this,arguments)}
/* ---------- Mehr ---------- */
function sheetMehr_L1(){const g=(t,a)=>`<div class="cap" style="margin:12px 0 0">${t}</div>`+a.map(x=>`<div class="row" style="padding:0 2px" onclick="${x[2]}"><div style="width:32px;display:flex;justify-content:center">${ic(x[0],'var(--pri)')}</div><div class="t"><b>${x[1]}</b></div>${ic('chev','var(--sub)',18)}</div>`).join('');
const soonT="closeSheet();toast('Kommt in einer späteren Version')";
openSheet(g('Arbeiten',[['tag','Etiketten &amp; Druck',"sheetLabels()"],['cart','Einkaufsliste',"closeSheet();tab('einkauf')"],['stat','Statistik',"closeSheet();go('stat')"],['export','Export',"sheetExport()"]])+g('Daten',[['import','Import',"$('#imp').click()"],['shield','Sicherung',"sheetBackup()"],['refresh','Katalog aktualisieren',"sheetCatUpd()"],['trash','Alle Daten löschen',"sheetClear()"]])+g('App',[['gear','Einstellungen',"sheetSettings()"],['book','Anleitung',"sheetHilfe()"],['info','Info',"sheetInfo()"]])+'<input type="file" id="imp" accept=".json,.csv,.xlsx,.txt,.tsv,text/csv,application/json" style="display:none" onchange="doImport(this)">')}
function sheetMehr(){return sheetMehr_L10.apply(this,arguments)}
function doExportOld(){const j=JSON.stringify(S);openSheet(`<h2>Sicherung</h2><div class="hint" style="margin:0 0 8px">Kopiere den Text und speichere ihn in einer Datei (.json). Zum Wiederherstellen unter Mehr › Import wählen.</div><textarea id="bk" readonly style="width:100%;height:140px;border:1px solid var(--line);border-radius:12px;padding:10px;font:inherit;font-size:.72rem">${esc(j)}</textarea><div class="btns"><button class="btn" onclick="cp()">${ic('copy','currentColor',18)} Kopieren</button><button class="btn sec" onclick="closeSheet()">Schließen</button></div>`)}
function doImportOld(inp){const f=inp.files[0];if(!f)return;f.text().then(t=>{try{const d=JSON.parse(t);if(!d.items)throw 0;S=d;S.items=S.items.map(normI);save();tab('lager');toast('Sicherung eingelesen')}catch(e){toast('Datei nicht lesbar')}})}
function sheetSettings_L1(){openSheet(`<h2>Einstellungen</h2><div class="cap" style="margin:0 0 4px">Sprache</div><button class="selbtn" onclick="pickLang()"><span>${{de:'Deutsch',en:'English',es:'Español'}[LANG]||'Deutsch'}</span><span style="color:var(--sub)">▾</span></button><div style="height:18px"></div><div class="cap" style="margin:0 0 4px">Lagerorte</div><div class="s" style="margin-bottom:6px">Diese Orte kannst du bei Gefäßen auswählen.</div>${S.orte.map((o,n)=>`<div class="row" style="padding:0 2px;cursor:default"><div class="t"><b>${esc(o)}</b></div><button class="ib" style="color:var(--sub)" onclick="delOrt(${n})" aria-label="Entfernen">${ic('x','var(--sub)',20)}</button></div>`).join('')||'<div class="s">Noch keine Orte.</div>'}
<div style="display:flex;gap:8px;margin-top:12px"><input id="no" placeholder="Neuer Lagerort, z. B. Schuhkarton" style="flex:1;min-width:0;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 12px;font:inherit"><button class="btn" onclick="addOrt()">Hinzufügen</button></div><div style="height:22px"></div><div class="cap" style="margin:0 0 4px">Lieferanten</div><div class="s" style="margin-bottom:6px">Versandkosten und Webseite je Lieferant. Neue legst du auch direkt bei der Bezugsquelle an.</div>${liefsHtml()}<button class="pill" style="margin-top:10px" onclick="LIEFCB=null;sheetLiefEdit(null)">+ Lieferant hinzufügen</button><div style="height:22px"></div><label class="chk" style="margin:0 0 4px"><input type="checkbox" ${S.expert?'checked':''} onchange="S.expert=this.checked;save();sheetSettings()"> Expertenmodus (Entwickleroptionen)</label>${S.expert?expertCard():'<div style="height:14px"></div>'}`)}
function sheetSettings(){return sheetSettings_L5.apply(this,arguments)}
function addOrt(){const v=val('no').trim();if(!v)return;if(!S.orte.includes(v))S.orte.push(v);save();sheetSettings()}
function delOrt(n){S.orte.splice(n,1);save();sheetSettings()}
function sheetClear(){openSheet(`<h2>Alle Daten löschen?</h2><div style="font-size:.9rem">Entfernt die Beispielartikel und alles, was du angelegt hast. Der Katalog bleibt.</div><div class="btns"><button class="btn danger" onclick="S={items:[],shop:[],lief:{'Dragon Spice':{frei:0,versand:0},'Spinnrad':{frei:0,versand:0}},seeded:true};save();tab('lager')">Alles löschen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`)}
function sheetInfo(){openSheet(`<h2>INCIheinz – Prototyp</h2><div style="font-size:.88rem;line-height:1.5">Version 1.0 (Web-App)<br>Katalog 0.3 · ${CAT.length} Einträge<br><br>Alle Lagerdaten und eigenen Texte bleiben auf diesem Gerät im Browser. Preise und Artikelnummern der Beispieldaten sind Platzhalter. Der Katalog enthält nur Namen, INCI und Kategorien; unbestätigte INCI sind als „ungeprüft“ markiert.</div>`)}
function scan(){$('#main').innerHTML=`<div class="scan"><div class="vf"></div><div style="display:flex;gap:22px;justify-content:center;margin-bottom:14px;color:#fff">${ic('cam','#fff',40)}${ic('barcode','#fff',40)}${ic('photo','#fff',40)}</div><div style="font-size:.88rem">Kamera-Scan (Barcode, QR, Etikett) ist in diesem Prototyp noch nicht aktiv.</div><button class="btn" style="margin-top:18px;background:#7FC59B;color:#0F1A14" onclick="sheetNeu()">Stattdessen Rohstoff per Name anlegen</button></div>`}
