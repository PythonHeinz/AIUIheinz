/* Medienverwaltung INCIheinz (Phase 3b-2b). ES-Modul, arbeitet mit speicher.js. Noch nicht von der App benutzt.
   Größen (Entscheidung 7): liste 480 px, detail 1600 px (längste Kante), Original optional pro Foto. Kein Hochskalieren. */
export const GROESSEN={liste:480,detail:1600};
const bmp=async blob=>{if(globalThis.createImageBitmap)return createImageBitmap(blob);const u=URL.createObjectURL(blob);try{return await new Promise((ok,err)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=err;i.src=u})}finally{URL.revokeObjectURL(u)}};
const maße=b=>({w:b.width||b.naturalWidth,h:b.height||b.naturalHeight});
async function zuJpeg(img,w,h,q){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(img,0,0,w,h);return new Promise(ok=>c.toBlob(ok,'image/jpeg',q))}
/* Skaliert auf längste Kante max (nie größer als das Bild). Liefert {blob,breite,hoehe}. */
export async function skalieren(blob,max,q=0.82){const img=await bmp(blob);const {w,h}=maße(img);const f=Math.min(1,max/Math.max(w,h));const W=Math.max(1,Math.round(w*f)),H=Math.max(1,Math.round(h*f));
  const out=await zuJpeg(img,W,H,q);if(img.close)img.close();return {blob:out,breite:W,hoehe:H,quelleBreite:w,quelleHoehe:h}}
/* Nimmt ein Foto (File/Blob) entgegen und legt liste, detail und optional original ab. Gibt die Medien-Id zurück. */
export async function speichern(sp,blob,{art='foto',original=false,id}={}){
  const l=await skalieren(blob,GROESSEN.liste);const d=await skalieren(blob,GROESSEN.detail,0.85);
  const k=await sp.medienSpeichern(l.blob,{art,breite:l.quelleBreite,hoehe:l.quelleHoehe,groesse:'liste',id});
  if(l.quelleBreite>GROESSEN.liste||l.quelleHoehe>GROESSEN.liste)await sp.medienSpeichern(d.blob,{art,groesse:'detail',id:k});
  if(original)await sp.medienSpeichern(blob,{art,groesse:'original',id:k});
  return k}
export async function url(sp,id,groesse='liste'){const m=await sp.medienLesen(id,groesse);return m?URL.createObjectURL(m.blob):null}
/* Entfernt Medien, auf die nichts mehr zeigt. benutzt = Menge der Ids aus items.foto_id / versionen.photo_id. */
export async function bereinigen(sp,benutzt){const alle=await sp.alle('medien');let n=0;for(const m of alle)if(!benutzt.has(m.k)){await sp.medienLoeschen(m.k);n++}return n}
export async function benutzteIds(sp){const s=new Set();(await sp.alle('items')).forEach(i=>i.foto_id&&s.add(i.foto_id));(await sp.alle('versionen')).forEach(v=>v.photo_id&&s.add(v.photo_id));return s}
/* Platzbedarf je Größe für die Anzeige in den Einstellungen. */
export async function info(sp){const l=await sp.alle('medien_daten');const o={anzahl:(await sp.alle('medien')).length,liste:0,detail:0,original:0,gesamt:0};l.forEach(d=>{const g=d.k.split(':').pop();o[g]=(o[g]||0)+d.bytes;o.gesamt+=d.bytes});return o}
/* Original einer vorhandenen Aufnahme entfernen (Platz sparen), liste/detail bleiben. */
export async function originalEntfernen(sp,id){const m=await sp.lesen('medien',id);if(!m||!m.groessen.includes('original'))return false;
  await sp.loeschen('medien_daten',id+':original');m.groessen=m.groessen.filter(g=>g!=='original');await sp.schreiben('medien',m);return true}
