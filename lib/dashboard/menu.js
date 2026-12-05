/* lib/dashboard/menu.js – Menü, Drawer und Sheets, Seitenwechsel im Menü, Sicherung (Export und Import), Theme.
 * ES module (docs/MODULE.md): imports what it uses, exports what other files use. */

import { $, Heinz, HeinzMedien, HeinzStore, PV, vibrationAn } from './base.js';
import { hooks } from './hooks.js';
import { t } from './i18n.js';
import { renderStoreStatus } from './persist.js';
import { selIds, settings, state } from './state.js';
import { setUpd } from './update.js';

// ===== Menue, Chatliste, Modellwahl, Vollbild-Editor =====
export const ICON = function (n, cls) { return '<svg class="i' + (cls === undefined ? ' sm' : (cls ? ' ' + cls : '')) + '"><use href="lib/icons.svg#i-' + n + '"/></svg>'; };
export function closeAll() { if (typeof state.selMode !== 'undefined' && state.selMode) { state.selMode = false; selIds.clear(); hooks.call('renderSavedList'); } ['menu-sheet', 'model-sheet', 'drawer'].forEach(function (id) { $(id).classList.remove('open'); }); $('scrim').classList.remove('open'); }
export function openLayer(id) { closeAll(); $(id).classList.add('open'); $('scrim').classList.add('open'); }
// Das Zahnrad oben öffnet die Seite „Modell & Person“ (Engine, Modell, Ton, Prompt, Laufzeit). Konfigurationen, Leistung, Verbindung und App liegen in der Seitenleiste (lib/dashboard/wissen.js) und öffnen dasselbe Blatt auf ihrer Seite.
export function openMenu(page) { showPage(page || 'person'); openLayer('menu-sheet'); }
export function openDrawer() { hooks.call('renderSavedList'); openLayer('drawer'); }
export function openModels() { $('model-search').value = ''; hooks.call('renderModelSheet'); openLayer('model-sheet'); }
const PAGE_TITLES = { main: 'menuTitle', person: 'mzPerson', cfgs: 'mzCfg', bild: 'mzBild', perf: 'gPerf', conn: 'mzConn', app: 'gApp', engine: 'rEngine', speed: 'rSpeed', series: 'rSeries', look: 'rLook', update: 'rInfo' };
const PARENT = { engine: 'conn', speed: 'perf', series: 'perf', look: 'app', update: 'app' };   // Zurück-Pfeil: eine Ebene hoch (Unterseiten der Hauptmenü-Zellen)
let curPage = 'person';
export function setSheetTitle() { $('sh-title').textContent = t(PAGE_TITLES[curPage]); }
// ---- Bilder (Medienspeicher, lib/shared/medien.js): Größe anzeigen, mit in die Sicherung nehmen, Unbenutztes aufräumen ----
const mb = function (bytes) { return (bytes / 1048576).toFixed(1); };
function mediaIds(v, set) {   // alle Medien-IDs, auf die Unterhaltungen verweisen (Feld `medien` an Nachrichten)
    if (Array.isArray(v)) v.forEach(function (x) { mediaIds(x, set); });
    else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { if (k === 'medien' && Array.isArray(v[k])) v[k].forEach(function (id) { set.add(id); }); else mediaIds(v[k], set); });
    return set;
}
export function refreshMediaInfo() {
    return HeinzMedien.groesse().then(function (g) {
        const el = $('bk-media-t'); if (el) el.textContent = t('mediaSize', { n: g.anzahl, mb: mb(g.bytes) });
    }, function () { const el = $('bk-media-t'); if (el) el.textContent = t('bkMedia'); });
}
export function cleanMedia() {
    const used = new Set();
    ['heinz_chats', 'heinz_slim_chats', 'heinz_current'].forEach(function (k) { mediaIds(HeinzStore.get(k, null), used); });
    mediaIds(state.chatHistory, used);
    if (state.anhang) state.anhang.ids().forEach(function (id) { used.add(id); });
    return HeinzMedien.aufraeumen(used).then(function (r) { $('bk-status').textContent = t('mediaCleaned', { n: r.entfernt, mb: mb(r.bytes) }); return refreshMediaInfo(); });
}
export function exportBackup() {
    const withMedia = $('bk-media') && $('bk-media').checked;
    Promise.all([HeinzStore.exportAll($('bk-keys').checked), withMedia ? HeinzMedien.exportieren() : Promise.resolve(null)]).then(function (res) {
        const data = res[0], medien = res[1];
        const file = { app: 'heinz-ui', version: 1, date: new Date().toISOString(), data: data }; if (medien && medien.length) file.medien = medien;
        const blob = new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
        a.download = 'heinz-ui-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        $('bk-status').textContent = t('bkDone', { n: Object.keys(data).length });
    });
}
export function importBackup(inp) {
    const f = inp.files && inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = function () {
        try {
            const j = JSON.parse(r.result);
            if (!j || j.app !== 'heinz-ui' || !j.data) throw new Error('format');
            if (!confirm(t('bkConfirm'))) { inp.value = ''; return; }
            HeinzStore.importAll(j.data).then(function () { return j.medien ? HeinzMedien.importieren(j.medien) : null; }).then(function () {
                $('bk-status').textContent = t('bkRestored');
                setTimeout(function () { location.reload(); }, 600);
            }, function () { $('bk-status').textContent = t('bkFail'); });
        } catch (e) { $('bk-status').textContent = t('bkBad'); }
        inp.value = '';
    };
    r.readAsText(f);
}
export function stGate() {
    const off = settings.provider !== 'ollama', pg = document.querySelector('.pg[data-pg="speed"]');
    if (!pg) return;
    pg.classList.toggle('off', off);
    pg.querySelectorAll('input, select, button').forEach(function (e) { if (e.id !== 'sh-back') e.disabled = off; });
}
export function menuBack() { if (PARENT[curPage]) showPage(PARENT[curPage]); else closeAll(); }
export function showPage(id) {
    stGate();
    curPage = id;
    if (id !== 'bild' && state.erzeugen) state.erzeugen.loesen();   // das Bildfenster geht zurück an den Funken-Knopf
    document.querySelectorAll('#menu-sheet .pg').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-pg') === id); });
    $('sh-back').hidden = id === 'person'; $('q-reload').hidden = id !== 'person'; 
    setSheetTitle();
    if (id === 'update') refreshMediaInfo();
    if (id === 'person') updateMenuInfo();
    if (id === 'bild') hooks.call('zeigeBildSeite');
    if (id === 'series') hooks.call('srPlan');
    if (id === 'update') setUpd('idle');   // Anzeige zeigt beim Öffnen immer den Stand (Version), nicht das alte Ergebnis
    if (id === 'update') renderStoreStatus();
    document.querySelector('#menu-sheet .sh-body').scrollTop = 0;
}
// Zustandszeilen der Seitenleisten-Punkte (Konfigurationen, Leistung, Verbindung, App)
export function menuInfo() {
    const p = PV.get(settings.provider) || PV.get('ollama'), onl = PV.onlineAllowed();
    return {
        cfgs: t('mzCfgN', { n: PV.configs().length }),
        bild: hooks.call('bildZeile') || '',
        perf: t('swFast') + ' ' + t(settings.fast ? 'wOn' : 'wOff') + ' · ' + t('swPre') + ' ' + t(settings.preload ? 'wOn' : 'wOff'),
        conn: p.name + ' · ' + t(onl ? 'mzOnlineOn' : 'mzOnlineOff'),
        app: t({ auto: 'thAuto', lt: 'thLt', dk: 'thDk' }[settings.theme || 'auto'])
    };
}
export function updateMenuInfo() {
    const p = PV.get(settings.provider) || PV.get('ollama');
    ['auto', 'lt', 'dk'].forEach(function (k) { $('th-' + k).classList.toggle('sel-on', (settings.theme || 'auto') === k); });
    $('menu-theme').textContent = t({ auto: 'thAuto', lt: 'thLt', dk: 'thDk' }[settings.theme || 'auto']);
    $('vib-on').checked = vibrationAn();
    setSheetTitle();
    const put = function (id, txt) { const e = $(id); if (e) e.textContent = txt; };
    const onl = PV.onlineAllowed();
    put('mz-person', (settings.model || '–') + ' · ' + t('mb_' + settings.mode));
    put('mz-cfgs', t('mzCfgN', { n: PV.configs().length }));
    put('mz-perf', t('swFast') + ' ' + t(settings.fast ? 'wOn' : 'wOff') + ' · ' + t('swPre') + ' ' + t(settings.preload ? 'wOn' : 'wOff'));
    put('mz-conn', p.name + ' · ' + t(onl ? 'mzOnlineOn' : 'mzOnlineOff'));
    put('mz-engine', p.name);
    put('mz-app', $('menu-theme').textContent);
}
export function setTheme(v) { Heinz.setTheme(v); settings.theme = Heinz.theme; updateMenuInfo(); }
