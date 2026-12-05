/* tools/sicherung/sicherung.js – Seite „Sicherung“ (Hub › Einrichten): alles, was der Browser für die Werkzeuge hält, in eine Datei sichern und wieder einspielen.
 * Die Logik steht in lib/shared/sicherung.js (HeinzSicherung); diese Datei ist nur Oberfläche. ES module, keine Kreise.
 * Der Stand „letzte Sicherung“ liegt in HeinzStore (Schlüssel heinz_sicherung_stand), nicht in einer Sicherungsdatei erzwungen, nur Anzeige. */
import { HeinzSicherung as S } from '/lib/shared/sicherung.js';
import { HeinzStore } from '/lib/store.js';

const Heinz = window.Heinz;
const D = {
    en: { sub: 'backup', ttl: 'Backup',
        intro: 'Chrome deletes the data of every local page when you clear “Cookies and site data”. This page packs everything the tools keep in the browser (books, My Wiki, pads, images, settings, conversations) into one file and puts it back. Keep the file on the phone or move it to your computer. With a backup in hand you can clear Chrome whenever you like.',
        hSave: 'Back up', never: 'No backup made yet.', last: 'Last backup: {d}', keys: 'Settings, models, conversations and results', api: 'Include API keys (keep the file safe)', est: 'Browser storage in use: {mb} MB',
        save: 'Back up everything', empty: 'Nothing found to back up.', working: 'Backing up …', done: 'Saved {n} records ({mb} MB). The file is in your Downloads folder as {f}.', fail: 'The backup failed: {e}',
        hLoad: 'Restore', loadHelp: 'Pick a backup file. What is in it is added to what is here: entries with the same name are overwritten, nothing is deleted.', pick: 'Choose backup file',
        info: 'Backup of {d}', restore: 'Restore', sure: 'Really restore?', loading: 'Restoring …', restored: 'Restored {n} records{k}. Open the tools again to see them.', plusKeys: ' and {k} settings', bad: 'This file is not a backup of this app.', cut: 'This backup is incomplete (the file was cut off). Nothing was changed.',
        full: 'The browser storage is full. Free some space and try again.', skipped: 'Skipped: {l}',
        n_heinz: 'Images from Chat and Dashboard', n_docheinz: 'docHeinz: books, reading positions, notes', n_heinz_wikiheinz: 'WikiHeinz: My Wiki and imported manuals', n_heinz_heinzpad: 'heinzPAD: sounds and pad sets', n_heinz_studio: 'Studio: images and work states', n_heinz_filter: 'Filter: inputs and results',
        rec: '{n} records', help: 'Help' },
    de: { sub: 'sicherung', ttl: 'Sicherung',
        intro: 'Chrome löscht die Daten aller lokalen Seiten, wenn du „Cookies und Websitedaten“ leerst. Diese Seite packt alles, was die Werkzeuge im Browser halten (Bücher, Mein Wiki, Pads, Bilder, Einstellungen, Unterhaltungen), in eine Datei und spielt sie wieder ein. Lass die Datei auf dem Handy oder kopiere sie an den PC. Mit einer Sicherung kannst du Chrome jederzeit leeren.',
        hSave: 'Sichern', never: 'Noch keine Sicherung gemacht.', last: 'Letzte Sicherung: {d}', keys: 'Einstellungen, Modelle, Unterhaltungen und Ergebnisse', api: 'API-Schlüssel mitsichern (Datei gut aufbewahren)', est: 'Belegter Browserspeicher: {mb} MB',
        save: 'Alles sichern', empty: 'Es gibt nichts zu sichern.', working: 'Sichere …', done: '{n} Datensätze gesichert ({mb} MB). Die Datei liegt im Ordner Downloads als {f}.', fail: 'Die Sicherung ist fehlgeschlagen: {e}',
        hLoad: 'Einspielen', loadHelp: 'Wähle eine Sicherungsdatei. Der Inhalt kommt zu dem dazu, was hier schon liegt: Einträge mit gleichem Namen werden überschrieben, nichts wird gelöscht.', pick: 'Sicherungsdatei wählen',
        info: 'Sicherung vom {d}', restore: 'Einspielen', sure: 'Wirklich einspielen?', loading: 'Spiele ein …', restored: '{n} Datensätze eingespielt{k}. Öffne die Werkzeuge neu, dann sind sie da.', plusKeys: ' und {k} Einstellungen', bad: 'Diese Datei ist keine Sicherung dieser App.', cut: 'Diese Sicherung ist unvollständig (die Datei wurde abgeschnitten). Es wurde nichts verändert.',
        full: 'Der Browserspeicher ist voll. Schaffe Platz und versuche es erneut.', skipped: 'Übersprungen: {l}',
        n_heinz: 'Bilder aus Chat und Dashboard', n_docheinz: 'docHeinz: Bücher, Leseposition, Notizen', n_heinz_wikiheinz: 'WikiHeinz: Mein Wiki und importierte Handbücher', n_heinz_heinzpad: 'heinzPAD: Klänge und Pad-Sets', n_heinz_studio: 'Studio: Bilder und Arbeitsstände', n_heinz_filter: 'Filter: Eingaben und Ergebnisse',
        rec: '{n} Datensätze', help: 'Hilfe' }
};
const t = (k, v) => Heinz.t(D, k, v);
const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(String(s));
const STAND = 'heinz_sicherung_stand';
const state = { uebersicht: null, datei: null, kopf: null, armed: false, busy: false, msg: null };
const mb = (b) => (b / 1048576).toFixed(b < 10485760 ? 1 : 0);
const datum = (iso) => { try { return new Date(iso).toLocaleString(Heinz.lang === 'de' ? 'de-DE' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
const label = (name) => { const k = 'n_' + name; const s = t(k); return s && s !== k ? s : name; };

function meldung(art, text, fortschritt) {
    state.msg = text ? { art, text, fortschritt } : null;
    const el = $('msg');
    if (!state.msg) { el.hidden = true; el.textContent = ''; return; }
    el.className = 'notice' + (art ? ' ' + art : ''); el.hidden = false;
    el.innerHTML = '<div style="flex:1">' + esc(text) + (fortschritt === undefined ? '' : '<div class="sk-bar"><i style="width:' + Math.round(fortschritt * 100) + '%"></i></div>') + '</div>';
}
function zeile(id, name, text, count, an) {
    return '<label class="chkrow"><input type="checkbox" id="' + id + '" data-db="' + esc(name) + '"' + (an === false ? '' : ' checked') + '><span>' + esc(text) + '<small>' + esc(t('rec', { n: count })) + '</small></span></label>';
}
function render() {
    $('ttl').textContent = t('ttl'); $('intro').textContent = t('intro');
    $('help-btn').title = t('help'); $('help-btn').setAttribute('aria-label', t('help'));
    $('h-save').textContent = t('hSave'); $('t-keys').textContent = t('keys'); $('t-api').textContent = t('api'); $('b-save').textContent = t('save'); $('b-save').disabled = state.busy;
    $('h-load').textContent = t('hLoad'); $('load-help').textContent = t('loadHelp'); $('b-pick').textContent = t('pick'); $('b-pick').disabled = state.busy;
    const st = HeinzStore.get(STAND, null);
    $('last').textContent = st && st.date ? t('last', { d: datum(st.date) }) : t('never');
    const u = state.uebersicht;
    $('list').innerHTML = u ? u.dbs.map((d, i) => zeile('c-db' + i, d.name, label(d.name), d.total, d.total > 0)).join('') : '';
    $('est').textContent = u && u.schaetzung ? t('est', { mb: mb(u.schaetzung.usage) }) : '';
    const k = state.kopf, li = $('load-info');
    if (!k) { li.hidden = true; li.innerHTML = ''; } else {
        li.hidden = false;
        li.innerHTML = '<p class="help"><b>' + esc(t('info', { d: datum(k.date) })) + '</b></p>' +
            (k.keys ? '<label class="chkrow"><input type="checkbox" id="r-keys" checked><span>' + esc(t('keys')) + '</span></label>' : '') +
            k.dbs.map((d, i) => zeile('r-db' + i, d.name, label(d.name), d.stores.reduce((n, s) => n + s.count, 0))).join('') +
            '<button class="pill' + (state.armed ? ' danger' : ' acc') + '" type="button" id="b-restore"' + (state.busy ? ' disabled' : '') + '>' + esc(t(state.armed ? 'sure' : 'restore')) + '</button>';
    }
}
function knopf() {                                               // nur den Knopf aktualisieren: ein neues Zeichnen der Liste würde die Auswahl zurücksetzen
    const b = $('b-restore'); if (!b) return;
    b.className = 'pill' + (state.armed ? ' danger' : ' acc'); b.textContent = t(state.armed ? 'sure' : 'restore'); b.disabled = state.busy;
}
const gewaehlt = (prefix, root) => [...(root || document).querySelectorAll('input[data-db]')].filter((c) => c.id.startsWith(prefix) && c.checked).map((c) => c.getAttribute('data-db'));
const fehlerText = (e) => e && e.code === 'full' ? t('full') : e && e.code === 'format' ? t('bad') : e && e.code === 'unvollstaendig' ? t('cut') : t('fail', { e: (e && e.message) || e });

async function laden() {
    try { state.uebersicht = await S.uebersicht(); } catch (e) { state.uebersicht = { dbs: [], schaetzung: null }; }
    render();
}
async function sichern() {
    if (state.busy) return;
    const dbs = gewaehlt('c-db'), keys = $('c-keys').checked;
    if (!dbs.length && !keys) { meldung('warn', t('empty')); return; }
    state.busy = true; render(); meldung('', t('working'), 0);
    try {
        const r = await S.sichere({ dbs, keys, apiKeys: keys && $('c-api').checked }, (p) => { if (p.total) meldung('', t('working'), Math.min(1, p.done / p.total)); });
        const n = r.kopf.dbs.reduce((a, d) => a + d.stores.reduce((m, s) => m + s.count, 0), 0);
        const url = URL.createObjectURL(r.blob), a = document.createElement('a');
        a.href = url; a.download = r.dateiname; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 120000);
        await HeinzStore.set(STAND, { date: r.kopf.date, bytes: r.bytes });
        meldung('ok', t('done', { n, mb: mb(r.bytes), f: r.dateiname }));
    } catch (e) { meldung('err', fehlerText(e)); }
    state.busy = false; render();
}
async function waehlen(file) {
    state.datei = null; state.kopf = null; state.armed = false;
    if (file) {
        try { state.kopf = await S.pruefe(file); state.datei = file; meldung('', ''); } catch (e) { meldung('err', fehlerText(e)); }
    }
    render();
}
async function einspielen() {
    if (state.busy || !state.datei) return;
    if (!state.armed) { state.armed = true; knopf(); return; }
    const dbs = gewaehlt('r-db', $('load-info')), keys = !!($('r-keys') && $('r-keys').checked);
    state.armed = false; state.busy = true; render(); meldung('', t('loading'), 0);
    try {
        const r = await S.spiele(state.datei, { dbs, keys }, (p) => { if (p.total) meldung('', t('loading'), Math.min(1, p.done / p.total)); });
        const n = Object.values(r.dbs).reduce((a, b) => a + b, 0);
        const sk = r.uebersprungen.filter((x) => x.includes('/'));
        meldung('ok', t('restored', { n, k: r.keys ? t('plusKeys', { k: r.keys }) : '' }) + (sk.length ? ' ' + t('skipped', { l: sk.join(', ') }) : ''));
        state.datei = null; state.kopf = null; $('f-pick').value = '';
        await laden();
    } catch (e) { meldung('err', fehlerText(e)); }
    state.busy = false; render();
}

$('help-btn').addEventListener('click', function () { const h = $('intro'); h.hidden = !h.hidden; this.setAttribute('aria-expanded', h.hidden ? 'false' : 'true'); });
$('b-save').addEventListener('click', sichern);
$('b-pick').addEventListener('click', () => $('f-pick').click());
$('f-pick').addEventListener('change', (e) => waehlen(e.target.files[0]));
$('load-info').addEventListener('click', (e) => { if (e.target.closest('#b-restore')) einspielen(); else if (e.target.closest('input') && state.armed) { state.armed = false; knopf(); } });
Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
Heinz.onLang(() => { render(); if (state.msg) meldung(state.msg.art, state.msg.text, state.msg.fortschritt); });
HeinzStore.open().then(laden, laden).then(() => document.documentElement.setAttribute('data-heinz-sicherung', 'ready'));
