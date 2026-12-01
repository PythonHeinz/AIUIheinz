/* Speicherschicht INCIheinz (Phase 3b-2a). ES-Modul, ohne Build. Noch nicht von der App benutzt.
   Entwurf: src/SPEICHERSCHICHT.md, Datenmodell: src/DATENMODELL.md.
   Alle Speicher haben den Schlüssel k und die Reihenfolge _pos. Rückwärts: exportAlt() baut das heutige S wieder auf. */
const STORES=['items','vessels','bezug','rezepte','versionen','zutaten','chargen','einkauf','lieferanten','orte','alts','tm','inv','einstellungen','medien','medien_daten','alt_sicherung'];
const IDX={vessels:['item_id'],bezug:['item_id'],versionen:['rezept_id'],zutaten:['version_id','item'],medien:[],items:[]};
const BEKANNT=['items','rez','shop','lief','orte','alts','tm','chg','inv'];
const reqP=r=>new Promise((ok,err)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>err(r.error)});
const txP=t=>new Promise((ok,err)=>{t.oncomplete=()=>ok();t.onerror=()=>err(t.error);t.onabort=()=>err(t.error||new Error('abgebrochen'))});
function hash(s){let a=5381,b=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=((a<<5)+a+c)|0;b=((b<<5)^b^c)|0}return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length.toString(36)}
const tief=o=>JSON.parse(JSON.stringify(o));
/* Strukturfelder (k, _pos, Verweise) stehen immer NACH den Nutzerdaten, damit ein eigenes Feld gleichen Namens sie nicht überschreibt
   (Fehler 01.12.2026: eigenes Feld k überschrieb den Schlüssel → "not a valid key"). Ein eigenes k wird als _k gerettet, exportAlt stellt es her. */
const mitK=(daten,fest)=>{const o={...daten,...fest};if(daten&&Object.prototype.hasOwnProperty.call(daten,'k'))o._k=daten.k;return o};
const istBild=s=>typeof s==='string'&&/^data:image\/[a-z+.-]+;base64,/i.test(s);
function dataUrlZuBlob(u){const m=/^data:([^;,]+);base64,(.*)$/s.exec(u);const bin=atob(m[2]);const a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:m[1]})}
function blobZuDataUrl(b){return new Promise((ok,err)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>err(r.error);r.readAsDataURL(b)})}

export async function oeffnen({name='inciheinz-v2',idb=globalThis.indexedDB}={}){
  const db=await new Promise((ok,err)=>{const r=idb.open(name,1);r.onupgradeneeded=()=>{const d=r.result;STORES.forEach(s=>{const st=d.createObjectStore(s,{keyPath:'k'});(IDX[s]||[]).forEach(i=>st.createIndex(i,i))})};r.onsuccess=()=>ok(r.result);r.onerror=()=>err(r.error)});
  const T=(s,m='readonly')=>db.transaction(s,m);
  const sp={db,name,arten:STORES.filter(s=>s!=='alt_sicherung'),
    async lesen(art,k){return reqP(T(art).objectStore(art).get(k))},
    async alle(art,filter){const l=await reqP(T(art).objectStore(art).getAll());const r=filter?l.filter(filter):l;return r.sort((a,b)=>(a._pos||0)-(b._pos||0))},
    async nach(art,index,wert){return reqP(T(art).objectStore(art).index(index).getAll(wert))},
    async schreiben(art,obj){const t=T(art,'readwrite');t.objectStore(art).put(obj);return txP(t)},
    async loeschen(art,k){const t=T(art,'readwrite');t.objectStore(art).delete(k);return txP(t)},
    async viele(ops){const arten=[...new Set(ops.map(o=>o.art))];if(!arten.length)return;const t=T(arten,'readwrite');let n=0,o=null;
      try{for(;n<ops.length;n++){o=ops[n];o.op==='del'?t.objectStore(o.art).delete(o.k):t.objectStore(o.art).put(o.obj)}}
      catch(e){try{t.abort()}catch(_){}const kk=o&&o.obj?o.obj.k:undefined,pos=o&&o.obj?o.obj._pos:undefined;
        throw new Error('Speicher "'+(o&&o.art)+'", Eintrag '+(n+1)+' von '+ops.length+(pos!==undefined?', Position '+pos:'')+', Schlüsselfeld k vom Typ '+(kk===null?'null':Array.isArray(kk)?'Liste':typeof kk)+': '+(e&&e.message||e))}
      return txP(t)},
    async leeren(arten=STORES){const t=T(arten,'readwrite');arten.forEach(a=>t.objectStore(a).clear());return txP(t)},
    async zaehlen(){const o={};for(const s of STORES)o[s]=await reqP(T(s).objectStore(s).count());return o},
    async einstellung(key,wert){if(wert===undefined){const r=await sp.lesen('einstellungen',key);return r?r.v:undefined}return sp.schreiben('einstellungen',{k:key,v:wert})},
    /* Medien: Größen liste (480) | detail (1600) | original. Fehlt eine Größe, kommt die nächstgrößere, sonst die nächstkleinere. */
    async medienSpeichern(blob,{art='foto',breite=0,hoehe=0,groesse='liste',id}={}){
      const k=id||('m_'+hash(String(blob.size)+blob.type+Math.random()+Date.now()));
      const alt=await sp.lesen('medien',k);const gr=new Set(alt?alt.groessen:[]);gr.add(groesse);
      const t=T(['medien','medien_daten'],'readwrite');
      t.objectStore('medien').put({k,art,mime:blob.type,breite:alt&&alt.breite||breite,hoehe:alt&&alt.hoehe||hoehe,groessen:[...gr]});
      t.objectStore('medien_daten').put({k:k+':'+groesse,blob,bytes:blob.size});
      await txP(t);return k},
    async medienLesen(id,groesse='liste'){const m=await sp.lesen('medien',id);if(!m)return null;
      const reihe=['liste','detail','original'];const ab=reihe.indexOf(groesse);
      const wahl=[...reihe.slice(ab),...reihe.slice(0,ab).reverse()].find(g=>m.groessen.includes(g));if(!wahl)return null;
      const d=await sp.lesen('medien_daten',id+':'+wahl);return d?{blob:d.blob,groesse:wahl,mime:m.mime}:null},
    async medienLoeschen(id){const m=await sp.lesen('medien',id);if(!m)return;const t=T(['medien','medien_daten'],'readwrite');m.groessen.forEach(g=>t.objectStore('medien_daten').delete(id+':'+g));t.objectStore('medien').delete(id);return txP(t)},
    async medienBytes(){const l=await reqP(T('medien_daten').objectStore('medien_daten').getAll());return l.reduce((a,d)=>a+(d.bytes||0),0)},
    close(){db.close()}
  };
  sp.importAlt=S=>importAlt(sp,S);sp.exportAlt=()=>exportAlt(sp);sp.migrieren=S=>migrieren(sp,S);sp.pruefen=S=>pruefen(sp,S);
  return sp}

/* Zerlegt das heutige S in die Speicher. Der Ziel-Speicher wird vorher geleert (ganz oder gar nicht über migrieren()). */
async function importAlt(sp,S0){
  const S=tief(S0);const ops=[];const put=(art,obj)=>ops.push({op:'put',art,obj});
  const orte=new Map(),liefs=new Map();let medienBytes=[];
  const orteId=(n,impl)=>{if(!orte.has(n)){let id='o_'+hash(n);orte.set(n,{k:id,name:n,_pos:orte.size,_impl:!!impl})}return orte.get(n).k};
  const liefId=(n,impl)=>{if(!liefs.has(n)){let id='l_'+hash(n);liefs.set(n,{k:id,name:n,_pos:liefs.size,_impl:!!impl,daten:null})}return liefs.get(n).k};
  (S.orte||[]).forEach(n=>typeof n==='string'&&orteId(n,false));
  Object.keys(S.lief||{}).forEach(n=>{liefId(n,false);liefs.get(n).daten=S.lief[n]});
  const bild=async(s,art)=>{const blob=dataUrlZuBlob(s);const id='m_'+hash(s);const m=await sp.lesen('medien',id);const gleich=ops.some(o=>o.art==='medien'&&o.obj.k===id);
    if(!gleich){put('medien',{k:id,art,mime:blob.type,breite:0,hoehe:0,groessen:['liste']});put('medien_daten',{k:id+':liste',blob,bytes:blob.size})}return id};
  for(const [pos,i] of (S.items||[]).entries()){
    const k=i.id||('p'+pos);const {vessels,bezug,foto,...rest}=i;const rec=mitK(rest,{k,_pos:pos});
    if(!i.id)rec._ohneId=true;
    if(istBild(foto))rec.foto_id=await bild(foto,'foto');else if('foto' in i)rec.foto_roh=foto;
    put('items',rec);
    (vessels||[]).forEach((v,vp)=>{const {ort,...vr}=v;const r=mitK(vr,{k:k+'#'+vp,_pos:vp,item_id:k});if(typeof ort==='string'&&ort!=='')r.ort_id=orteId(ort,!orte.has(ort)||orte.get(ort)._impl);else if('ort' in v)r.ort_roh=ort;put('vessels',r)});
    (bezug||[]).forEach((b,bp)=>{const {lief,...br}=b;const r=mitK(br,{k:k+'#'+bp,_pos:bp,item_id:k});if(typeof lief==='string'&&lief!=='')r.lief_id=liefId(lief,true);else if('lief' in b)r.lief_roh=lief;put('bezug',r)});
    if(!Array.isArray(vessels))put('einstellungen',{k:'_x_items_'+k+'_vessels',v:vessels});
  }
  for(const [pos,x] of (S.rez||[]).entries()){
    const rk=x.id||('p'+pos);const {vers,...rr}=x;put('rezepte',mitK(rr,{k:rk,_pos:pos,...(x.id?{}:{_ohneId:true})}));
    for(const [vp,v] of (vers||[]).entries()){
      const vk=rk+'#'+vp;const {d,...vr}=v;const rec=mitK(vr,{k:vk,_pos:vp,rezept_id:rk});
      if(d){const {phasen,photo,...dr}=d;rec.d=dr;
        if(istBild(photo))rec.photo_id=await bild(photo,'foto');else if('photo' in d)rec.photo_roh=photo;
        rec.phasen=(phasen||[]).map(ph=>{const {z,...pr}=ph;return pr});rec._hatPhasen=Array.isArray(phasen);
        (phasen||[]).forEach((ph,pp)=>(ph.z||[]).forEach((z,zp)=>put('zutaten',mitK(z,{k:vk+'#'+pp+'#'+zp,_pos:zp,version_id:vk,phase_pos:pp}))))}
      else rec._ohneD=true;
      put('versionen',rec)}
  }
  (S.shop||[]).forEach((s,pos)=>{const {lief,...r}=s;const o=mitK(r,{k:s.id||('p'+pos),_pos:pos,...(s.id?{}:{_ohneId:true})});if(typeof lief==='string'&&lief!=='')o.lief_id=liefId(lief,true);else if('lief' in s)o.lief_roh=lief;put('einkauf',o)});
  (S.chg||[]).forEach((c,pos)=>put('chargen',mitK(c,{k:c&&c.id||('p'+pos),_pos:pos})));
  (S.inv||[]).forEach((c,pos)=>put('inv',mitK(c,{k:'p'+pos,_pos:pos})));
  Object.keys(S.alts||{}).forEach((key,pos)=>put('alts',mitK(S.alts[key],{k:key,_pos:pos})));
  Object.keys(S.tm||{}).forEach((key,pos)=>put('tm',mitK(S.tm[key],{k:key,_pos:pos})));
  orte.forEach(o=>put('orte',o));
  liefs.forEach(l=>{const {daten,...r}=l;put('lieferanten',mitK(daten||{},r))});
  Object.keys(S).filter(k=>!BEKANNT.includes(k)).forEach(k=>put('einstellungen',{k,v:S[k]}));
  put('einstellungen',{k:'_vorhanden',v:BEKANNT.filter(k=>k in S)});
  await sp.viele(ops);
}

async function exportAlt(sp){
  const S={};const vorh=(await sp.einstellung('_vorhanden'))||[];
  const ort=new Map((await sp.alle('orte')).map(o=>[o.k,o.name])),lf=new Map((await sp.alle('lieferanten')).map(l=>[l.k,l]));
  const med=async id=>{const m=await sp.medienLesen(id,'liste');return blobZuDataUrl(m.blob)};
  const vess=await sp.alle('vessels'),bez=await sp.alle('bezug');
  const vBy={},bBy={};vess.forEach(v=>(vBy[v.item_id]=vBy[v.item_id]||[]).push(v));bez.forEach(b=>(bBy[b.item_id]=bBy[b.item_id]||[]).push(b));
  const sauber=(r,weg)=>{const o={};for(const k in r)if(!weg.includes(k)&&k!=='_k')o[k]=r[k];if(Object.prototype.hasOwnProperty.call(r,'_k'))o.k=r._k;return o};
  if(vorh.includes('items')){S.items=[];for(const r of await sp.alle('items')){
    const i=sauber(r,['k','_pos','_ohneId','foto_id','foto_roh']);if(!r._ohneId)i.id=r.k;
    if(r.foto_id)i.foto=await med(r.foto_id);else if('foto_roh' in r)i.foto=r.foto_roh;
    i.vessels=(vBy[r.k]||[]).map(v=>{const o=sauber(v,['k','_pos','item_id','ort_id','ort_roh']);if(v.ort_id)o.ort=ort.get(v.ort_id);else if('ort_roh' in v)o.ort=v.ort_roh;return o});
    i.bezug=(bBy[r.k]||[]).map(b=>{const o=sauber(b,['k','_pos','item_id','lief_id','lief_roh']);if(b.lief_id)o.lief=lf.get(b.lief_id).name;else if('lief_roh' in b)o.lief=b.lief_roh;return o});
    S.items.push(i)}}
  if(vorh.includes('rez')){S.rez=[];const zut=await sp.alle('zutaten'),zBy={};zut.forEach(z=>(zBy[z.version_id]=zBy[z.version_id]||[]).push(z));
    const ver=await sp.alle('versionen'),vrBy={};ver.forEach(v=>(vrBy[v.rezept_id]=vrBy[v.rezept_id]||[]).push(v));
    for(const r of await sp.alle('rezepte')){const x=sauber(r,['k','_pos','_ohneId']);if(!r._ohneId)x.id=r.k;
      x.vers=[];for(const v of (vrBy[r.k]||[])){const o=sauber(v,['k','_pos','rezept_id','d','phasen','_hatPhasen','_ohneD','photo_id','photo_roh']);
        if(!v._ohneD){const d={...v.d};if(v.photo_id)d.photo=await med(v.photo_id);else if('photo_roh' in v)d.photo=v.photo_roh;
          if(v._hatPhasen){d.phasen=v.phasen.map((ph,pp)=>({...ph,z:(zBy[v.k]||[]).filter(z=>z.phase_pos===pp).map(z=>sauber(z,['k','_pos','version_id','phase_pos']))}))}
          o.d=d}
        x.vers.push(o)}
      S.rez.push(x)}}
  if(vorh.includes('shop'))S.shop=(await sp.alle('einkauf')).map(s=>{const o=sauber(s,['k','_pos','_ohneId','lief_id','lief_roh']);if(!s._ohneId)o.id=s.k;if(s.lief_id)o.lief=lf.get(s.lief_id).name;else if('lief_roh' in s)o.lief=s.lief_roh;return o});
  if(vorh.includes('chg'))S.chg=(await sp.alle('chargen')).map(c=>sauber(c,['k','_pos']));
  if(vorh.includes('inv'))S.inv=(await sp.alle('inv')).map(c=>sauber(c,['k','_pos']));
  if(vorh.includes('alts')){S.alts={};(await sp.alle('alts')).forEach(a=>S.alts[a.k]=sauber(a,['k','_pos']))}
  if(vorh.includes('tm')){S.tm={};(await sp.alle('tm')).forEach(a=>S.tm[a.k]=sauber(a,['k','_pos']))}
  if(vorh.includes('orte'))S.orte=(await sp.alle('orte')).filter(o=>!o._impl).map(o=>o.name);
  if(vorh.includes('lief')){S.lief={};(await sp.alle('lieferanten')).filter(l=>!l._impl).forEach(l=>S.lief[l.name]=sauber(l,['k','_pos','name','_impl']))}
  for(const e of await sp.alle('einstellungen')){if(e.k.startsWith('_'))continue;S[e.k]=e.v}
  return S}

/* Kennzahlen zum Vergleich vor/nach der Umstellung: Anzahlen, Summe total, gültige Zutaten-Verweise. */
export function kennzahlen(S){const ids=new Set((S.items||[]).map(i=>i.id));let z=0,zg=0,fotos=0;
  (S.rez||[]).forEach(r=>(r.vers||[]).forEach(v=>((v.d&&v.d.phasen)||[]).forEach(p=>(p.z||[]).forEach(x=>{z++;if(x.item&&ids.has(x.item))zg++}))));
  (S.items||[]).forEach(i=>{if(istBild(i.foto))fotos++});
  return {items:(S.items||[]).length,rez:(S.rez||[]).length,zutaten:z,zutatenGueltig:zg,total:(S.items||[]).reduce((a,i)=>a+(+i.total||0),0),fotos,orte:(S.orte||[]).length,lief:Object.keys(S.lief||{}).length}}
export function fingerabdruck(S){return hash(kanonisch(S))}
export function kanonisch(o){return JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v)}

async function pruefen(sp,S){const E=await exportAlt(sp);const a=kennzahlen(S),b=kennzahlen(E);
  const ok=kanonisch(a)===kanonisch(b)&&kanonisch(S)===kanonisch(E);return {ok,vorher:a,nachher:b}}

/* Migration: altes S sichern (unverändert), zerlegen, prüfen. Bei Abweichung zurückrollen; die App arbeitet dann mit dem alten S weiter. */
async function migrieren(sp,S){
  await sp.schreiben('alt_sicherung',{k:'S',gesichert:new Date().toISOString(),json:JSON.stringify(S)});
  const arten=STORES.filter(s=>s!=='alt_sicherung');
  try{await sp.leeren(arten);await sp.importAlt(S);const p=await sp.pruefen(S);if(!p.ok){await sp.leeren(arten);return {ok:false,grund:'Prüfung weicht ab',...p}}return {ok:true,...p}}
  catch(e){try{await sp.leeren(arten)}catch(_){}return {ok:false,grund:String(e&&e.message||e)}}}
