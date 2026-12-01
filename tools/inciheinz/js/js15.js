import {NS} from './ns.js';
NS.undoWrap=undoWrap;NS.undoOffer=undoOffer;NS.hideUndo=hideUndo;NS.showUndo=showUndo;NS.doUndo=doUndo;NS.undoRow=undoRow;NS.dupOf=dupOf;NS.saveNeu_L3=saveNeu_L3;NS.prodApply_L3=prodApply_L3;NS.dayDiff=dayDiff;NS.backupNote=backupNote;NS.lager_L2=lager_L2;NS.sheetBackup_L2=sheetBackup_L2;NS.ampel=ampel;
/* ---------- Sicherheit in der Bedienung: Rückgängig, Doppelte, Datenstatus ---------- */
NS.UNDO=null;
function undoWrap(f,n,label){return function(){const a0=arguments[0];const it=typeof a0==='string'&&NS.getI?NS.getI(a0):null;const lb=it&&it.name?'„'+it.name+'“: '+label:label;const snap=JSON.stringify(NS.S);NS.TOASTED=0;const r=f.apply(this,arguments);const fin=()=>{const now=JSON.stringify(NS.S);if(now!==snap){undoOffer(lb,snap,now,NS.UNDO_BAR.has(n));if(!NS.UNDO_BAR.has(n)&&!NS.TOASTED)NS.toast('✓ '+lb)}};if(r&&typeof r.then==='function')r.then(fin);else fin();return r}}
function undoOffer(label,snap,now,bar){hideUndo();NS.UNDO={label,snap,post:NS.hsh(now)};if(bar)showUndo()}
function hideUndo(){const b=document.getElementById('undob');if(b)b.remove()}
function showUndo(){hideUndo();const d=document.createElement('div');d.id='undob';d.style.cssText='position:fixed;left:12px;right:12px;bottom:88px;z-index:130;background:#24332b;color:#fff;border-radius:12px;padding:8px 6px 8px 14px;display:flex;gap:6px;align-items:center;font-size:.88rem;box-shadow:0 6px 20px rgba(0,0,0,.25)';
d.innerHTML=`<span style="flex:1;overflow-wrap:anywhere">${NS.esc(NS.UNDO.label)}</span><button style="background:transparent;color:#bfe3cf;border:1px solid #5f7a6b;border-radius:10px;padding:7px 12px;font:inherit;font-weight:600">Rückgängig</button><button aria-label="Schließen" style="background:transparent;border:0;color:#fff;padding:6px 10px;font-size:1.1rem">✕</button>`;
const b=d.querySelectorAll('button');b[0].onclick=()=>{hideUndo();doUndo(true)};b[1].onclick=hideUndo;document.body.appendChild(d);clearTimeout(showUndo.t);showUndo.t=setTimeout(hideUndo,6000)}
function doUndo(ask){if(!NS.UNDO)return;if(ask&&NS.hsh(JSON.stringify(NS.S))!==NS.UNDO.post){NS.openSheet(`<h2>Rückgängig machen?</h2><div style="font-size:.92rem">Seit „${NS.esc(NS.UNDO.label)}“ wurde noch etwas geändert. Wenn du zurückgehst, gehen diese späteren Änderungen auch verloren.</div><div class="btns"><button class="btn" data-click="closeSheet_doUndo">Trotzdem zurückgehen</button><button class="btn sec" data-click="closeSheet">Abbrechen</button></div>`);return}
const u=NS.UNDO;NS.UNDO=null;hideUndo();NS.S=JSON.parse(u.snap);NS.save();NS.closeSheet();NS.stack=[];NS.draw();NS.toast(u.label+': rückgängig gemacht')}
function undoRow(){return NS.UNDO?`<div class="row" style="padding:0 2px" data-click="closeSheet_doUndo_2"><div style="width:32px;display:flex;justify-content:center">${NS.ic('refresh','var(--pri)')}</div><div class="t"><b>Letzte Änderung rückgängig</b><div class="s">${NS.esc(NS.UNDO.label)}</div></div>${NS.ic('chev','var(--sub)',18)}</div>`:''}
const saveArt_L2=undoWrap(NS.saveArt_L1,'saveArt','Rohstoff bearbeitet');
NS.saveArt_L2=saveArt_L2;
const used_L2=undoWrap(NS.used_L1,'used','Als aufgebraucht markiert');
NS.used_L2=used_L2;
const saveMenge_L2=undoWrap(NS.saveMenge_L1,'saveMenge','Menge geändert');
NS.saveMenge_L2=saveMenge_L2;
const saveVessel_L2=undoWrap(NS.saveVessel_L1,'saveVessel','Gefäß hinzugefügt');
NS.saveVessel_L2=saveVessel_L2;
const saveFill_L2=undoWrap(NS.saveFill_L1,'saveFill','Füllstand geändert');
NS.saveFill_L2=saveFill_L2;
const delVessel_L2=undoWrap(NS.delVessel_L1,'delVessel','Gefäß entfernt');
NS.delVessel_L2=delVessel_L2;
const saveBezug_L2=undoWrap(NS.saveBezug_L1,'saveBezug','Preis gespeichert');
NS.saveBezug_L2=saveBezug_L2;
const saveShop_L2=undoWrap(NS.saveShop_L1,'saveShop','Auf die Einkaufsliste gesetzt');
NS.saveShop_L2=saveShop_L2;
const doDel_L2=undoWrap(NS.doDel_L1,'doDel','Rohstoff gelöscht');
NS.doDel_L2=doDel_L2;
const delShop_L2=undoWrap(NS.delShop_L1,'delShop','Von der Einkaufsliste entfernt');
NS.delShop_L2=delShop_L2;
const doBought_L2=undoWrap(NS.doBought_L1,'doBought','Als bestellt markiert');
NS.doBought_L2=doBought_L2;
const impGo_L3=undoWrap(NS.impGo_L2,'impGo','Import übernommen');
NS.impGo_L3=impGo_L3;
const restoreAll_L2=undoWrap(NS.restoreAll_L1,'restoreAll','Sicherung eingelesen');
NS.restoreAll_L2=restoreAll_L2;
const restoreMerge_L2=undoWrap(NS.restoreMerge_L1,'restoreMerge','Sicherung ergänzt');
NS.restoreMerge_L2=restoreMerge_L2;
const prodApply_L2=undoWrap(NS.prodApply_L1,'prodApply','Produktdaten übernommen');
NS.prodApply_L2=prodApply_L2;
const delFoto_L2=undoWrap(NS.delFoto_L1,'delFoto','Foto entfernt');
NS.delFoto_L2=delFoto_L2;
const setFoto_L2=undoWrap(NS.setFoto_L1,'setFoto','Foto gespeichert');
NS.setFoto_L2=setFoto_L2;
const saveLief_L2=undoWrap(NS.saveLief_L1,'saveLief','Lieferant gespeichert');
NS.saveLief_L2=saveLief_L2;
const delLief_L2=undoWrap(NS.delLief_L1,'delLief','Lieferant entfernt');
NS.delLief_L2=delLief_L2;
const saveNeu_L2=undoWrap(NS.saveNeu_L1,'saveNeu','Rohstoff angelegt');
NS.saveNeu_L2=saveNeu_L2;

/* Doppelte erkennen */
const NKd=s=>NS.FOLD(String(s||'')).replace(/[^a-z0-9]/g,'');
NS.NKd=NKd;
function dupOf(name,ean,cid){const a=NKd(name);return NS.S.items.find(i=>{if(cid&&i.cid===cid)return true;if(ean&&i.ean&&i.ean===ean)return true;const b=NKd(i.name);if(!a||!b)return false;if(a===b)return true;const mn=Math.min(a.length,b.length),mx=Math.max(a.length,b.length);return mn>=5&&mn/mx>=.6&&(a.includes(b)||b.includes(a))})||null}
function saveNeu_L3(own){const name=NS.val('n1').trim();if(name&&!NS.NEU.dupOk){const c=!own&&NS.NEU.c?NS.CM[NS.NEU.c]:(!own?NS.CAT.find(x=>NS.FOLD(x.n)===NS.FOLD(name)):null);const d=dupOf(name,'',c&&c.id);if(d){const cat=c&&d.cid===c.id;
const e=NS.$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${NS.esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">${cat?'Wenn du weitermachst, wird die Menge zum vorhandenen Rohstoff addiert.':'Möchtest du stattdessen diesen öffnen?'}</div><button class="pill" data-click="closeSheet_go_artikel" data-click-a0="${d.id}">Vorhandenen öffnen</button> <button class="pill" data-click="NEU_dupOk_saveNeu" data-click-a0="${own?1:0}">${cat?'Menge addieren':'Trotzdem neu anlegen'}</button></div>`;return}}}
return saveNeu_L2(own)}
const saveNeu_L4=undoWrap(saveNeu_L3,'saveNeu','Rohstoff angelegt');
NS.saveNeu_L4=saveNeu_L4;
function prodApply_L3(){if(!NS.PP.id&&!NS.PP.dupOk){const r=NS.PP.r||{};const d=dupOf(r.name,r.ean,null);if(d){const e=NS.$('#er');if(e){e.innerHTML=`<div style="color:var(--txt);background:var(--surf2,#f3f6f4);border-radius:10px;padding:10px 12px;margin-top:8px"><b>„${NS.esc(d.name)}“ ist schon in deinem Lager.</b><div class="s" style="margin:4px 0 8px">Du kannst die Angaben dort übernehmen. Du siehst vorher, was sich ändert.</div><button class="pill" data-click="PP_id_prodPrev" data-click-a0="${d.id}">In „${NS.esc(d.name).slice(0,28)}“ übernehmen</button> <button class="pill" data-click="PP_dupOk_prodApply">Trotzdem neu anlegen</button></div>`;return}}}
return prodApply_L2()}
const prodApply_L4=undoWrap(prodApply_L3,'prodApply','Produktdaten übernommen');
NS.prodApply_L4=prodApply_L4;

/* Datenstatus und Sicherungshinweis (nur Web-Version) */
function dayDiff(d){return Math.floor((new Date(NS.today()+'T12:00:00')-new Date(d+'T12:00:00'))/864e5)}
function backupNote(){if(NS.S.items.length<3)return '';const last=NS.S.lastBackup;const dd=last?dayDiff(last):999;if(dd<=30)return '';if(NS.S.backupNag&&dayDiff(NS.S.backupNag)<7)return '';
return `<div id="bknote" class="card" style="padding:12px 14px;margin:0 0 12px;border-color:var(--amb,#d9a441)"><div style="display:flex;gap:10px;align-items:flex-start"><div style="flex:1"><b style="font-size:.92rem">${last?'Letzte Sicherung vor '+dd+' Tagen':'Noch keine Sicherung erstellt'}</b><div class="s" style="margin-top:2px">Deine Daten liegen nur auf diesem Gerät. Sichere sie regelmäßig, damit nichts verloren geht.</div><div style="margin-top:8px"><button class="pill" data-click="sheetBackup">Jetzt sichern</button> <button class="pill" data-click="S_backupNag_today">Später</button></div></div></div></div>`}
function lager_L2(){NS.lager_L1();const m=NS.$('#main');if(m&&NS.R.name==='lager'){const h=backupNote();if(h)m.insertAdjacentHTML('afterbegin',h)}}
function sheetBackup_L2(){NS.sheetBackup_L1();const h=document.querySelector('#sheet h2,.sheet h2');if(h)h.insertAdjacentHTML('afterend',`<div class="hint" style="margin:0 0 10px">Wo liegen meine Daten? Nur auf diesem Gerät, in dieser App. Es gibt keinen Server und keine Cloud. Die Sicherung ist deine einzige Kopie, wenn das Gerät verloren geht.</div>`)}

/* Ampel-Zeile im Kopf der Artikelseite */
Object.assign(NS.P,{cal:'<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',inciok:'<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2.2 2.2L15 10"/>',stock:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',warn:'<path d="M12 3L2 20h20L12 3z"/><path d="M12 10v4M12 17.2v.1"/>'});
const AMP={g:['var(--pri)','#E3F0E8'],a:['var(--ambt)','#FBF1E0'],r:['var(--err)','#FDECEA'],n:['var(--sub)','#EEF1EF']};
NS.AMP=AMP;
function ampel(i){const dd=i.mhd?Math.floor((new Date(i.mhd+'T12:00:00')-new Date(NS.today()+'T12:00:00'))/864e5):null;
const L=[
i.ist==='geprüft'?['inciok','g','INCI geprüft']:!i.inci?['inciok','r','INCI fehlt']:['inciok','a','INCI nicht geprüft'],
i.unk?['pie','n','Menge unbekannt']:(i.min>0&&i.total<=i.min?['pie','r','Menge unter Mindestbestand']:['pie','g',i.min>0?'Menge über Mindestbestand':'Menge in Ordnung']),
i.unk?['stock','n','Menge unbekannt']:(i.total<=0?['stock','r','Nicht vorrätig']:['stock','g','Vorrätig']),
dd==null?['cal','n','Kein Haltbarkeitsdatum']:dd<0?['cal','r','Haltbarkeit abgelaufen ('+NS.dde(i.mhd)+')']:dd<=30?['cal','a','Läuft bald ab ('+NS.dde(i.mhd)+')']:['cal','g','Haltbar bis '+NS.dde(i.mhd)]];
return `<div style="display:flex;gap:10px;margin-top:10px">${L.map(x=>`<button type="button" class="ib" style="width:40px;height:40px;border-radius:50%;background:${AMP[x[1]][1]};display:flex;align-items:center;justify-content:center;margin:0" aria-label="${NS.esc(x[2])}" data-click="toast_getAttribute_aria">${NS.ic(x[0],AMP[x[1]][0],22)}</button>`).join('')}</div>`}
Object.assign(NS.ACTIONS,{
  "closeSheet_doUndo":function(event,a){NS.closeSheet();doUndo(false)},
  "closeSheet_doUndo_2":function(event,a){NS.closeSheet();doUndo(true)},
  "closeSheet_go_artikel":function(event,a){NS.closeSheet();NS.go('artikel',a[0])},
  "NEU_dupOk_saveNeu":function(event,a){NS.NEU.dupOk=1;NS.saveNeu(NS.V(a[0]))},
  "PP_id_prodPrev":function(event,a){NS.PP.id=a[0];NS.prodPrev()},
  "PP_dupOk_prodApply":function(event,a){NS.PP.dupOk=1;NS.prodApply()},
  "sheetBackup":function(event,a){NS.sheetBackup()},
  "S_backupNag_today":function(event,a){NS.S.backupNag=NS.today();NS.save();this.closest('#bknote').remove()},
  "toast_getAttribute_aria":function(event,a){NS.toast(this.getAttribute('aria-label'))}
});
