/* tools/models/modelle.js – Modellverzeichnis (Stufe 1): ein Blatt je Modell, nur Anzeige.
 * Daten: lib/capabilities.json (Fähigkeiten, Regler, Preise, Abkündigungen). Modellliste: HeinzProviders.models (lokale Engines
 * immer, Online-Engines nur mit „Online erlauben“ und Schlüssel). Für Google gibt es zusätzlich den Katalog aus den Daten (ohne Netz). */
import { HeinzProviders as PV } from '/lib/providers.js';
import { blatt, katalog, marken, preisText } from '/tools/models/blatt.js';

const D = {
    en: { sub: 'models', grpOff: 'Offline (on this device)', grpOn: 'Online', cmp: 'Compare X vs Y', pickModel: 'Choose a model', engine: 'Engine', model: 'Model', rIn: 'Takes', rOut: 'Gives', rCall: 'Call', rThink: 'Rule', rPrice: 'Price', rReroute: 'Reroute', rRetire: 'Retirement', rEngine: 'Engine', rRule: 'Rule', none_: '–', intro: 'One sheet per model: what it takes and gives, which settings work, price, and what is known about it. Everything is read from the app’s data; online lists only load with “Allow online” and a key.',
          off: 'The engine is not reachable.', none: 'No models found.', needKey: 'No key saved for this engine, or “Allow online” is off. Nothing was requested.',
          catalog: 'Catalog from the data (no network): models with a known price. With “Allow online” and a key the live list of the engine is shown instead.',
          loading: 'Loading …', fail: 'The list could not be read: {m}',
          sCap: 'Takes and gives', sSet: 'Settings', sThink: 'Thinking', sManage: 'Manage (Ollama)', pullPh: 'Model to load, e.g. qwen2.5:3b', pullGo: 'Load', pullWarn: 'Loading downloads the model from the internet (Ollama does it). Needs “Allow online”.', delGo: 'Delete {m}', delSure: 'Tap again to delete {m}', pulling: 'Loading {n}: {s}', pulled: '{n} loaded.', deleted: '{n} deleted.', mFail: 'Failed: {m}',  sMine: 'My notes', mNote: 'Note', mMeas: 'Measurements', mAdd: 'Add', mDel: 'Delete', mPh: 'e.g. 1.2 s on the phone', mNotePh: 'Own note about this model', mNone: 'none yet', mMeasured: 'measured by you', mStore: 'Stored on this device only.', rJson: 'JSON mode', jSchema: 'with schema', jObject: 'object only (schema in the prompt)', jNone: 'not available', jUnknown: 'not known', sPrice: 'Price', sLife: 'Life cycle', sRule: 'Data source',
          in: 'in', out: 'out', call: 'call', unknown: 'not known', excluded: 'excluded from slots (shut down)',
          st_on: 'works', st_off: 'ignored', st_error: 'error', st_unknown: 'unchecked', st_fixed: 'fixed', st_config: 'server setting',
          imgOut: 'makes images', audioOut: 'speaks', videoOut: 'makes video', imgIn: 'reads images', audioIn: 'hears', think: 'thinks', reroute: 'rerouted', retire: 'retiring', excludedTag: 'shut down',
          noRule: 'No model-specific rule: the values of the engine apply.', noPrice: 'Price unknown (not in the data).',
          thinkDraft: 'Draft: not yet sent by the app.', thinkNone: 'No thinking rule known.',
          levels: 'levels', toggle: 'on/off', budget: 'token budget', canOff: 'can be switched off', cannotOff: 'cannot be switched off',
          promo: 'cheaper until {d}: {p}', after: 'Shown price is the one after the offer, so a cost estimate is never too low.', long: 'higher price for long prompts, see note',
          reroute_: 'From {d} requests go to {to} and are billed at its rates.', retire_: 'Shutdown {d}, replacement {to}.',
          src: 'source', bel: 'documented', dritt: 'third party', ver: 'assumed', unb: 'unknown', gem: 'measured', code: 'from code' },
    de: { sub: 'modelle', grpOff: 'Offline (auf diesem Gerät)', grpOn: 'Online', cmp: 'Vergleich X gegen Y', pickModel: 'Modell wählen', engine: 'Engine', model: 'Modell', rIn: 'Nimmt', rOut: 'Gibt', rCall: 'Aufruf', rThink: 'Regel', rPrice: 'Preis', rReroute: 'Umleitung', rRetire: 'Abschaltung', rEngine: 'Engine', rRule: 'Regel', none_: '–', intro: 'Ein Blatt je Modell: was es aufnimmt und ausgibt, welche Regler wirken, Preis und alles, was bekannt ist. Alles stammt aus den Daten der App; Online-Listen laden nur mit „Online erlauben“ und Schlüssel.',
          off: 'Die Engine ist nicht erreichbar.', none: 'Keine Modelle gefunden.', needKey: 'Für diese Engine fehlt der Schlüssel, oder „Online erlauben“ ist aus. Es wurde nichts angefragt.',
          catalog: 'Katalog aus den Daten (ohne Netz): Modelle mit bekanntem Preis. Mit „Online erlauben“ und Schlüssel erscheint stattdessen die Live-Liste der Engine.',
          loading: 'Lade …', fail: 'Die Liste ließ sich nicht lesen: {m}',
          sCap: 'Nimmt und gibt', sSet: 'Regler', sThink: 'Denken', sManage: 'Verwalten (Ollama)', pullPh: 'Zu ladendes Modell, z. B. qwen2.5:3b', pullGo: 'Laden', pullWarn: 'Laden holt das Modell aus dem Internet (das macht Ollama). Braucht „Online erlauben“.', delGo: '{m} löschen', delSure: 'Nochmal tippen: {m} löschen', pulling: 'Lade {n}: {s}', pulled: '{n} geladen.', deleted: '{n} gelöscht.', mFail: 'Fehlgeschlagen: {m}',  sMine: 'Meine Notizen', mNote: 'Notiz', mMeas: 'Messwerte', mAdd: 'Hinzufügen', mDel: 'Löschen', mPh: 'z. B. 1,2 s auf dem Handy', mNotePh: 'Eigene Notiz zu diesem Modell', mNone: 'noch keine', mMeasured: 'von dir gemessen', mStore: 'Nur auf diesem Gerät gespeichert.', rJson: 'JSON-Modus', jSchema: 'mit Schema', jObject: 'nur Objekt (Schema im Prompt)', jNone: 'nicht verfügbar', jUnknown: 'nicht bekannt', sPrice: 'Preis', sLife: 'Lebenslauf', sRule: 'Datenquelle',
          in: 'ein', out: 'aus', call: 'Aufruf', unknown: 'nicht bekannt', excluded: 'aus den Plätzen genommen (abgeschaltet)',
          st_on: 'wirkt', st_off: 'ignoriert', st_error: 'Fehler', st_unknown: 'ungeprüft', st_fixed: 'fest', st_config: 'Servereinstellung',
          imgOut: 'erzeugt Bilder', audioOut: 'spricht', videoOut: 'erzeugt Video', imgIn: 'liest Bilder', audioIn: 'hört', think: 'denkt', reroute: 'umgeleitet', retire: 'läuft aus', excludedTag: 'abgeschaltet',
          noRule: 'Keine Regel für dieses Modell: es gelten die Werte der Engine.', noPrice: 'Preis unbekannt (nicht in den Daten).',
          thinkDraft: 'Entwurf: die App sendet es noch nicht.', thinkNone: 'Keine Denkregel bekannt.',
          levels: 'Stufen', toggle: 'an/aus', budget: 'Token-Budget', canOff: 'abschaltbar', cannotOff: 'nicht abschaltbar',
          promo: 'günstiger bis {d}: {p}', after: 'Gezeigt wird der Preis nach der Aktion, damit eine Kostenschätzung nie zu niedrig ist.', long: 'höherer Preis bei langen Prompts, siehe Hinweis',
          reroute_: 'Ab {d} gehen Anfragen an {to} und werden zu dessen Preisen abgerechnet.', retire_: 'Abschaltung {d}, Ersatz {to}.',
          src: 'Quelle', bel: 'belegt', dritt: 'Drittquelle', ver: 'vermutet', unb: 'unbekannt', gem: 'gemessen', code: 'aus dem Code' },
};
const t = (k, v) => Heinz.t(D, k, v);
const esc = (s) => Heinz.esc(s);
const STATUS = { belegt: 'bel', drittquelle: 'dritt', vermutet: 'ver', unbekannt: 'unb', gemessen: 'gem', code: 'code' };
const stat = (s) => (s && STATUS[String(s).split(' ')[0]]) ? t(STATUS[String(s).split(' ')[0]]) : (s || '');


const SLOTS = ['a', 'b'];
// own notes and measurements per model (page-own key, this device only)
const NK = 'heinz_model_notes';
const notizen = () => { try { return JSON.parse(localStorage.getItem(NK) || '{}') || {}; } catch (e) { return {}; } };
const speichere = (all) => { try { localStorage.setItem(NK, JSON.stringify(all)); } catch (e) { /* storage unavailable */ } };
const nkey = (eng, model) => eng + '|' + String(model || '').replace(/^models\//, '');
function meineHtml(b, eng) {
    const k = nkey(eng, b.model), n = notizen()[k] || { note: '', meas: [] };
    const ms = (n.meas || []).map((m, i) => '<div class="m-meas"><span>' + esc(m.text) + ' <span class="m-src">' + esc(m.date || '') + ' · ' + esc(t('mMeasured')) + '</span></span><button type="button" class="m-del" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="' + esc(t('mDel')) + '">×</button></div>').join('') || '<span class="m-src">' + esc(t('mNone')) + '</span>';
    return '<textarea class="m-note-in" data-k="' + esc(k) + '" rows="2" placeholder="' + esc(t('mNotePh')) + '">' + esc(n.note || '') + '</textarea>'
        + '<div class="m-lab">' + esc(t('mMeas')) + '</div>' + ms
        + '<div class="m-addrow"><input class="m-meas-in" data-k="' + esc(k) + '" type="text" placeholder="' + esc(t('mPh')) + '"><button type="button" class="m-add" data-k="' + esc(k) + '">' + esc(t('mAdd')) + '</button></div>'
        + '<div class="m-src">' + esc(t('mStore')) + '</div>';
}
const slot = { a: { eng: 'ollama', model: '', liste: null, hinweis: '' }, b: { eng: 'ollama', model: '', liste: null, hinweis: '' } };
let daten = null, vergleich = false;
const cache = {};
const $ = (id) => document.getElementById(id);

const istOnline = (p) => !!(p.needsKey || (p.custom && p.local === false));
function aufnahme(m) {
    const f = (a) => (a && a.length ? a.map((x) => '<span class="m-k">' + esc(x) + '</span>').join('') : '–');
    return m ? { in: f(m.in), out: f(m.out), call: m.call ? '<span class="m-k">' + esc(m.call) + '</span>' : '–' } : { in: esc(t('unknown')), out: esc(t('unknown')), call: '–' };
}
function denkenText(b) {
    const d = b.denken;
    if (!d) return esc(t('thinkNone'));
    const art = d.kind === 'level' ? t('levels') + ' ' + (d.levels || []).join('/') : d.kind === 'budget' ? t('budget') : t('toggle');
    return esc(art + (d.canDisable === true ? ' · ' + t('canOff') : d.canDisable === false ? ' · ' + t('cannotOff') : '')) + (b.denkenEntwurf ? '<br><span class="m-src">' + esc(t('thinkDraft')) + '</span>' : '');
}
function jsonText(b) {
    const j = b.json;
    if (!j) return esc(t('jUnknown'));
    const m = j.mode === 'schema' ? t('jSchema') : j.mode === 'object' ? t('jObject') : j.mode === 'none' ? t('jNone') : t('jUnknown');
    return '<b>' + esc(m) + '</b> <span class="m-src">' + esc(stat(j.status)) + '</span>';
}
function preisHtml(b) {
    const p = b.preis;
    if (!p) return esc(t('noPrice'));
    const lang = Heinz.lang;
    let h = '<b>' + esc(preisText(p, lang) || t('noPrice')) + '</b>';
    if (p.promo) h += '<br>' + esc(t('promo', { d: p.promo.until, p: preisText({ kind: p.kind, usd: p.promo.usd }, lang) })) + '<br><span class="m-src">' + esc(t('after')) + '</span>';
    if (p.note) h += '<br><span class="m-src">' + esc(p.note) + '</span>';
    return h + '<br><span class="m-src">' + esc(t('src')) + ': ' + esc(stat(p.status)) + '</span>';
}
// one model -> sections with rows {k (merge key), label, html}
function abschnitte(b, eng) {
    const m = aufnahme(b.medien);
    const cap = [{ k: 'in', label: t('rIn'), html: m.in }, { k: 'out', label: t('rOut'), html: m.out }, { k: 'call', label: t('rCall'), html: m.call }];
    if (b.medien && b.medien.excluded) cap.push({ k: 'ex', label: '', html: '<span class="m-warn">' + esc(t('excluded')) + '</span>' });
    const set = b.params.map((p) => {
        const hint = p.hint ? Heinz.pick(p.hint) : '';
        return { k: 'p:' + p.key, label: Heinz.pick(p.label), html: '<span class="m-st ' + esc(p.state) + '">' + esc(t('st_' + p.state)) + '</span>'
            + (p.recommended !== undefined ? '<b>' + esc(String(p.recommended)) + '</b> ' : '') + '<span class="m-src">' + esc(stat(p.status)) + '</span>' + (hint ? '<div class="m-hint">' + esc(hint) + '</div>' : '') };
    });
    const life = [];
    if (b.umleitung) life.push({ k: 'rr', label: t('rReroute'), html: esc(t('reroute_', { d: b.umleitung.from, to: b.umleitung.to })) });
    if (b.abkuendigung) life.push({ k: 'rt', label: t('rRetire'), html: esc(t('retire_', { d: b.abkuendigung.shutdown, to: b.abkuendigung.replacement })) + ' <span class="m-src">' + esc(stat(b.abkuendigung.status)) + '</span>' });
    const out = [
        { id: 'cap', title: t('sCap'), rows: cap },
        { id: 'set', title: t('sSet'), rows: set },
        { id: 'think', title: t('sThink'), rows: [{ k: 'th', label: t('rThink'), html: denkenText(b) }, { k: 'js', label: t('rJson'), html: jsonText(b) }] },
        { id: 'price', title: t('sPrice'), rows: [{ k: 'pr', label: t('rPrice'), html: preisHtml(b) }] },
    ];
    if (life.length) out.push({ id: 'life', title: t('sLife'), rows: life });
    out.push({ id: 'src', title: t('sRule'), rows: [
        { k: 'en', label: t('rEngine'), html: esc(b.engineName) },
        { k: 'ru', label: t('rRule'), html: b.regel ? esc(b.regel.id) + ' <span class="m-src">' + esc(stat(b.regel.status)) + '</span>' : esc(t('noRule')) },
    ] });
    out.push({ id: 'mine', title: t('sMine'), rows: [{ k: 'mine', label: '', html: meineHtml(b, eng) }] });
    return out;
}
function blattFuer(sl) {
    if (!sl.model || !daten) return null;
    const p = PV.get(sl.eng);
    return blatt(daten, { provider: p.id, baseUrl: p.baseUrl, format: p.format, model: sl.model });
}
function tabelle() {
    const aktiv = vergleich ? SLOTS : ['a'];
    const bl = aktiv.map((k) => blattFuer(slot[k]));
    const host = $('sheet');
    if (!bl[0] && !(vergleich && bl[1])) { host.innerHTML = '<div class="m-empty">' + esc(t('pickModel')) + '</div>'; return; }
    const secs = bl.map((b, i) => (b ? abschnitte(b, slot[aktiv[i]].eng) : []));
    const cols = aktiv.length;
    let h = '<div class="m-cols c' + cols + ' m-names">' + bl.map((b, i) => '<div class="m-name"><small>' + (cols > 1 ? (i ? 'Y' : 'X') + ' · ' : '') + esc(b ? b.engineName : '') + '</small><b>' + esc(b ? b.model : '–') + '</b>'
        + (b ? '<div>' + marken(b).map((m) => '<span class="m-tag">' + esc(t(m === 'excluded' ? 'excludedTag' : m)) + '</span>').join('') + '</div>' : '') + '</div>').join('') + '</div>';
    const ids = [];
    secs.forEach((ss) => ss.forEach((x) => { if (ids.indexOf(x.id) < 0) ids.push(x.id); }));
    ids.forEach((id) => {
        const per = secs.map((ss) => ss.find((x) => x.id === id));
        const keys = [], labels = {};
        per.forEach((x) => { if (x) x.rows.forEach((r) => { if (keys.indexOf(r.k) < 0) keys.push(r.k); if (r.label && !labels[r.k]) labels[r.k] = r.label; }); });
        h += '<section class="m-tile m-' + id + '"><h4>' + esc(per.find(Boolean).title) + '</h4>';
        keys.forEach((k) => {
            h += '<div class="m-row">' + (labels[k] ? '<div class="m-lab">' + esc(labels[k]) + '</div>' : '') + '<div class="m-cols c' + cols + '">'
                + per.map((x) => { const r = x && x.rows.find((q) => q.k === k); return '<div class="m-cell">' + (r ? r.html : '<span class="m-src">–</span>') + '</div>'; }).join('') + '</div></div>';
        });
        h += '</section>';
    });
    host.innerHTML = h;
}
function zeichneKopf() {
    const eng = PV.list();
    const opt = (list, sel) => list.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === sel ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('');
    SLOTS.forEach((k) => {
        const sl = slot[k];
        $('eng-' + k).innerHTML = '<optgroup label="' + esc(t('grpOff')) + '">' + opt(eng.filter((p) => !istOnline(p)), sl.eng) + '</optgroup><optgroup label="' + esc(t('grpOn')) + '">' + opt(eng.filter(istOnline), sl.eng) + '</optgroup>';
        const ms = sl.liste || [];
        $('mod-' + k).innerHTML = (ms.length ? '' : '<option value="">' + esc(sl.liste === null ? t('loading') : t('pickModel')) + '</option>')
            + ms.map((id) => '<option value="' + esc(id) + '"' + (id === sl.model ? ' selected' : '') + '>' + esc(id) + '</option>').join('');
    });
    $('row-b').hidden = !vergleich;
    $('cmp').checked = vergleich;
    $('cmp-l').textContent = t('cmp');
    const n = SLOTS.filter((k) => vergleich || k === 'a').map((k) => slot[k].hinweis).filter((x, i, a) => x && a.indexOf(x) === i);
    $('note').hidden = !n.length; $('note').textContent = n.join(' ');
}
let verwMsg = '', delArm = false, ladeLaeuft = false, delTimer = null;
function verwalten() {
    const host = $('manage'), a = slot.a;
    host.hidden = a.eng !== 'ollama';
    if (host.hidden) return;
    host.innerHTML = '<h4>' + esc(t('sManage')) + '</h4><div class="m-row"><div class="m-addrow"><input id="pull-name" class="m-meas-in" type="text" placeholder="' + esc(t('pullPh')) + '"><button type="button" id="pull-go" class="m-add"' + (ladeLaeuft ? ' disabled' : '') + '>' + esc(t('pullGo')) + '</button></div>'
        + '<div class="m-src">' + esc(t('pullWarn')) + '</div>'
        + (a.model ? '<button type="button" id="del-go" class="m-delbtn' + (delArm ? ' sure' : '') + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 10v6M14 10v6"/></svg><span>' + esc(t(delArm ? 'delSure' : 'delGo', { m: a.model })) + '</span></button>' : '')
        + '<div id="verw-msg" class="m-src">' + esc(verwMsg) + '</div></div>';
}
function zeichne() { document.documentElement.lang = Heinz.lang === 'de' ? 'de' : 'en'; zeichneKopf(); verwalten(); tabelle(); }
async function lade(k) {
    const sl = slot[k], p = PV.get(sl.eng);
    sl.liste = null; sl.hinweis = ''; sl.model = ''; zeichne();
    if (!daten) return;
    const live = !p.needsKey || (PV.onlineAllowed() && PV.getKey(p.id));
    if (!live) {
        if (p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0) { sl.hinweis = t('catalog'); sl.liste = katalog(daten).map((x) => x.id); }
        else { sl.hinweis = t('needKey'); sl.liste = []; }
    } else {
        try { sl.liste = await PV.models(p.id); }
        catch (e) { sl.liste = []; sl.hinweis = p.needsKey ? t('fail', { m: e && e.message ? e.message : String(e) }) : t('off'); }
    }
    sl.model = sl.liste.length ? sl.liste[0] : '';
    zeichne();
}
async function start() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    SLOTS.forEach((k) => {
        $('eng-' + k).addEventListener('change', (e) => { slot[k].eng = e.target.value; if (k === 'a') { delArm = false; verwMsg = ''; } lade(k); });
        $('mod-' + k).addEventListener('change', (e) => { slot[k].model = e.target.value; tabelle(); });
    });
    $('cmp').addEventListener('change', (e) => { vergleich = e.target.checked; if (vergleich && slot.b.liste === null) lade('b'); zeichne(); });
    $('manage').addEventListener('click', async (e) => {
        if (e.target.closest('#pull-go')) {
            const n = $('pull-name').value.trim(); if (!n || ladeLaeuft) return;
            ladeLaeuft = true; $('pull-go').disabled = true;
            try {
                await PV.pull('ollama', n, { onProgress: (p) => { const pc = p.total ? Math.round(100 * p.completed / p.total) + ' %' : p.status; verwMsg = t('pulling', { n, s: pc }); const m = $('verw-msg'); if (m) m.textContent = verwMsg; } });
                verwMsg = t('pulled', { n }); ladeLaeuft = false; slot.a.model = n; await lade('a'); if ((slot.a.liste || []).indexOf(n) >= 0) { slot.a.model = n; zeichne(); }
            } catch (err) { ladeLaeuft = false; verwMsg = t('mFail', { m: (err.kind ? err.kind + ': ' : '') + (err.message || err) }); verwalten(); }
        } else if (e.target.closest('#del-go')) {
            if (!delArm) { delArm = true; verwalten(); clearTimeout(delTimer); delTimer = setTimeout(() => { delArm = false; verwalten(); }, 4000); return; }
            const n = slot.a.model; delArm = false;
            try { await PV.remove('ollama', n); verwMsg = t('deleted', { n }); await lade('a'); }
            catch (err) { verwMsg = t('mFail', { m: (err.kind ? err.kind + ': ' : '') + (err.message || err) }); verwalten(); }
        }
    });
    $('mod-a').addEventListener('change', () => { delArm = false; verwalten(); });
    const sheet = $('sheet');
    sheet.addEventListener('change', (e) => {
        const ta = e.target.closest && e.target.closest('.m-note-in'); if (!ta) return;
        const all = notizen(), k = ta.getAttribute('data-k'); all[k] = all[k] || { note: '', meas: [] }; all[k].note = ta.value; speichere(all);
    });
    sheet.addEventListener('click', (e) => {
        const add = e.target.closest && e.target.closest('.m-add'), del = e.target.closest && e.target.closest('.m-del');
        if (!add && !del) return;
        const all = notizen(), k = (add || del).getAttribute('data-k'); all[k] = all[k] || { note: '', meas: [] };
        if (add) {
            const inp = add.parentNode.querySelector('.m-meas-in'), v = inp.value.trim(); if (!v) return;
            all[k].meas.push({ text: v, date: new Date().toISOString().slice(0, 10) });
        } else all[k].meas.splice(Number(del.getAttribute('data-i')), 1);
        speichere(all); tabelle();
    });
    Heinz.enhanceSelects();
    Heinz.onLang(zeichne);
    try { const r = await fetch('/lib/capabilities.json'); daten = r.ok ? await r.json() : null; } catch (e) { daten = null; }
    await lade('a');
    slot.b.eng = slot.a.eng; slot.b.liste = slot.a.liste; slot.b.model = (slot.a.liste || [])[1] || (slot.a.liste || [])[0] || ''; slot.b.hinweis = slot.a.hinweis;
    zeichne();
}
start();
