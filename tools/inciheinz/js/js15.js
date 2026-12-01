/* ---------- Sicherheit in der Bedienung: Rückgängig, Doppelte, Datenstatus ---------- */
let UNDO=null;
function undoWrap(f,n,label){return function(){const a0=arguments[0];const it=typeof a0==='string'&&getI?getI(a0):null;const lb=it&&it.name?'„'+it.name+'“: '+label:label;const snap=JSON.stringify(S);TOASTED=0;const r=f.apply(this,arguments);const fin=()=>{const now=JSON.stringify(S);if(now!==snap){undoOffer(lb,snap,now,UNDO_BAR.has(n));if(!UNDO_BAR.has(n)&&!TOASTED)toast('✓ '+lb)}};if(r&&typeof r.then==='function')r.then(fin);else fin();return r}}
function undoOffer(label,snap,now,bar){hideUndo();UNDO={label,snap,post:hsh(now)};if(bar)showUndo()}
function hideUndo(){const b=document.getElementById('undob');if(b)b.remove()}
function showUndo(){hideUndo();const d=document.createElement('div');d.id='undob';d.style.cssText='position:fixed;left:12px;right:12px;bottom:88px;z-index:130;background:#24332b;color:#fff;border-radius:12px;padding:8px 6px 8px 14px;display:flex;gap:6px;align-items:center;font-size:.88rem;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML=`<span style="flex:1;overflow-wrap:anywhere">${esc(UNDO.label)}</span><button style="background:transparent;color:#bfe3cf;border:1px solid #5f7a6b;border-radius:10px;padding:7px 12px;font:inherit;font-weight:600">Rückgängig</button><button aria-label="Schließen" style="background:transparent;border:0;color:#fff;padding:6px 10px;font-size:1.1rem">✕</button>`;
const b=d.querySelectorAll('button');b[0].onclick=()=>{hideUndo();doUndo(true)};b[1].onclick=hideUndo;document.body.appendChild(d);clearTimeout(showUndo.t);showUndo.t=setTimeout(hideUndo,6000)}
function doUndo(ask){if(!UNDO)return;if(ask&&hsh(JSON.stringify(S))!==UNDO.post){openSheet(`<h2>Rückgängig machen?</h2><div style="font-size:.92rem">Seit „${esc(UNDO.label)}“ wurde noch etwas geändert. Wenn du zurückgehst, gehen diese späteren Änderungen auch verloren.</div><div class="btns"><button class="btn" onclick="closeSheet();doUndo(false)">Trotzdem zurückgehen</button><button class="btn sec" onclick="closeSheet()">Abbrechen</button></div>`);return}
const u=UNDO;UNDO=null;hideUndo();S=JSON.parse(u.snap);save();closeSheet();stack=[];draw();toast(u.label+': rückgängig gemacht')}
function undoRow(){return UNDO?`<div class="row" style="padding:0 2px" onclick="closeSheet();doUndo(true)"><div style="width:32px;display:flex;justify-content:center">${ic('refresh','var(--pri)')}</div><div class="t"><b>Letzte Änderung rückgängig</b><div class="s">${esc(UNDO.label)}</div></div>${ic('chev','var(--sub)',18)}</div>`:''}
const saveArt_L2=undoWrap(saveArt_L1,'saveArt','Rohstoff bearbeitet');
const used_L2=undoWrap(used_L1,'used','Als aufgebraucht markiert');
const saveMenge_L2=undoWrap(saveMenge_L1,'saveMenge','Menge geändert');
const saveVessel_L2=undoWrap(saveVessel_L1,'saveVessel','Gefäß hinzugefügt');
const saveFill_L2=undoWrap(saveFill_L1,'saveFill','Füllstand geändert');
const delVessel_L2=undoWrap(delVessel_L1,'delVessel','Gefäß entfernt');
const saveBezug_L2=undoWrap(saveBezug_L1,'saveBezug','Preis gespeichert');
const saveShop_L2=undoWrap(saveShop_L1,'saveShop','Auf die Einkaufsliste gesetzt');
const doDel_L2=undoWrap(doDel_L1,'doDel','Rohstoff gelöscht');
const delShop_L2=undoWrap(delShop_L1,'delShop','Von der Einkaufsliste entfernt');
const doBought_L2=undoWrap(doBought_L1,'doBought','Als bestellt markiert');
const impGo_L3=undoWrap(impGo_L2,'impGo','Import übernommen');
const restoreAll_L2=undoWrap(restoreAll_L1,'restoreAll','Sicherung eingelesen');
const restoreMerge_L2=undoWrap(restoreMerge_L1,'restoreMerge','Sicherung ergänzt');
const prodApply_L2=undoWrap(prodApply_L1,'prodApply','Produktdaten übernommen');
const delFoto_L2=undoWrap(delFoto_L1,'delFoto','Foto entfernt');
const setFoto_L2=undoWrap(setFoto_L1,'setFoto','Foto gespeichert');
const saveLief_L2=undoWrap(saveLief_L1,'saveLief','Lieferant gespeichert');
const delLief_L2=undoWrap(delLief_L1,'delLief','Lieferant entfernt');
const saveNeu_L2=undoWrap(saveNeu_L1,'saveNeu','Rohstoff angelegt');

/* Doppelte erkennen */
const NKd=s=>FOLD(String(s||'')).replace(/[^a-z0-9]/g,'');
function dupOf(name,ean,cid){const a=NKd(name);return S.items.find(i=>{if(cid&&i.cid===cid)return true;if(ean&&i.ean&&i.ean===ean)return true;const b=NKd(i.name);if(!a||!b)return false;if(a===b)return true;const mn=Math.min(a.length,b.length),mx=Math.max(a.length,b.length);return mn>=5&&mn/mx>=.6&&(a.includes(b)||b.includes(a))})||null}
function saveNeu_L3(own){const name=val('n1').trim();if(name&&!NEU.dupOk){const c=!own&&NEU.c?CM[NEU.c]:(!own?CAT.find(x=>FOLD(x.n)===FOLD(name)):null);const d=dupOf(name,'',c&&c.id);if(d){const cat=c&&d.cid===c.id;
const e=$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">${cat?'Wenn du weitermachst, wird die Menge zum vorhandenen Rohstoff addiert.':'Möchtest du stattdessen diesen öffnen?'}</div><button class="pill" onclick="closeSheet();go('artikel','${d.id}')">Vorhandenen öffnen</button> <button class="pill" onclick="NEU.dupOk=1;saveNeu(${own?1:0})">${cat?'Menge addieren':'Trotzdem neu anlegen'}</button></div>`;return}}}
return saveNeu_L2(own)}
const saveNeu_L4=undoWrap(saveNeu_L3,'saveNeu','Rohstoff angelegt');
function prodApply_L3(){if(!PP.id&&!PP.dupOk){const r=PP.r||{};const d=dupOf(r.name,r.ean,null);if(d){const e=$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">Du kannst die Angaben dort übernehmen. Du siehst vorher, was sich ändert.</div><button class="pill" onclick="PP.id='${d.id}';prodPrev()">In „${esc(d.name).slice(0,28)}“ übernehmen</button> <button class="pill" onclick="PP.dupOk=1;prodApply()">Trotzdem neu anlegen</button></div>`;return}}}
return prodApply_L2()}
const prodApply_L4=undoWrap(prodApply_L3,'prodApply','Produktdaten übernommen');

/* Datenstatus und Sicherungshinweis (nur Web-Version) */
function dayDiff(d){return Math.floor((new Date(today()+'T12:00:00')-new Date(d+'T12:00:00'))/864e5)}
function backupNote(){if(S.items.length<3)return '';const last=S.lastBackup;const dd=last?dayDiff(last):999;if(dd<=30)return '';if(S.backupNag&&dayDiff(S.backupNag)<7)return '';
return `<div id="bknote" class="card" style="padding:12px 14px;margin:0 0 12px;border-color:var(--amb,#d9a441)"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><b style="font-size:.92rem">${last?'Letzte Sicherung vor '+dd+' Tagen':'Noch keine Sicherung erstellt'}</b><div class="s" style="margin-top:2px">Deine Daten liegen nur auf diesem Gerät. Sichere sie regelmäßig, damit nichts verloren geht.</div><div style="margin-top:8px"><button class="pill" onclick="sheetBackup()">Jetzt sichern</button> <button class="pill" onclick="S.backupNag=today();save();this.closest('#bknote').remove()">Später</button></div></div></div></div>`}
function lager_L2(){lager_L1();const m=$('#main');if(m&&R.name==='lager'){const h=backupNote();if(h)m.insertAdjacentHTML('afterbegin',h)}}
function sheetBackup_L2(){sheetBackup_L1();const h=document.querySelector('#sheet h2,.sheet h2');if(h)h.insertAdjacentHTML('afterend',`<div class="hint" style="margin:0 0 10px">Wo liegen meine Daten? Nur auf diesem Gerät, in dieser App. Es gibt keinen Server und keine Cloud. Die Sicherung ist deine einzige Kopie, wenn das Gerät verloren geht.</div>`)}

/* Ampel-Zeile im Kopf der Artikelseite */
Object.assign(P,{cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',inciok:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15 10"/>',stock:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',warn:'<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4M12 17.2v.1"/>'});
const AMP={g:['var(--pri)','#E3F0E8'],a:['var(--ambt)','#FBF1E0'],r:['var(--err)','#FDECEA'],n:['var(--sub)','#EEF1EF']};
function ampel(i){const dd=i.mhd?Math.floor((new Date(i.mhd+'T12:00:00')-new Date(today()+'T12:00:00'))/864e5):null;
const L=[
i.ist==='geprüft'?['inciok','g','INCI geprüft']:!i.inci?['inciok','r','INCI fehlt']:['inciok','a','INCI nicht geprüft'],
i.unk?['pie','n','Menge unbekannt']:(i.min>0&&i.total<=i.min?['pie','r','Menge unter Mindestbestand']:['pie','g',i.min>0?'Menge über Mindestbestand':'Menge in Ordnung']),
i.unk?['stock','n','Menge unbekannt']:(i.total<=0?['stock','r','Nicht vorrätig']:['stock','g','Vorrätig']),
dd==null?['cal','n','Kein Haltbarkeitsdatum']:dd<0?['cal','r','Haltbarkeit abgelaufen ('+dde(i.mhd)+')']:dd<=30?['cal','a','Läuft bald ab ('+dde(i.mhd)+')']:['cal','g','Haltbar bis '+dde(i.mhd)]];
return `<div style="display:flex;gap:10px;margin-top:10px">${L.map(x=>`<button type="button" class="ib" style="width:40px;height:40px;border-radius:50%;background:${AMP[x[1]][1]};display:flex;align-items:center;justify-content:center;margin:0" aria-label="${esc(x[2])}" onclick="toast(this.getAttribute('aria-label'))">${ic(x[0],AMP[x[1]][0],22)}</button>`).join('')}</div>`}

