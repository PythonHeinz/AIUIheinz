/* tools/modellkompass/kompass.js – Modellkompass: Filterleiste, Liste je Vermittler, Empfehlung, „Werte erklärt“.
 * Daten: lib/capabilities.json (Fähigkeiten), tools/modellkompass/daten.json (Vermittler, geprüfte Liste, Erklärtexte).
 * Listen: lokale Engines immer; Online-Engines nur mit „Online erlauben“ und Schlüssel (Taste „Online-Listen laden“).
 * Die zuletzt geladenen Listen bleiben mit Datum auf dem Gerät (heinz_modellkompass_cache), auch offline sichtbar.
 * Diese Seite schaltet weder Schlüssel noch den Schalter für Online um und ändert kein Fundament. Logik: logik.js (rein). */
import { HeinzProviders as PV } from '/lib/providers.js';
import { katalog } from '/tools/models/blatt.js';
import { anreichern, filtern, empfehlung, parameterHilfe, fachBekannt, FILTER_LEER } from '/tools/modellkompass/logik.js';

const D = {
    en: { sub: 'model compass', tabK: 'Compass', refresh: 'Refresh lists', stZ: 'As of', errN: 'Errors: {n}', alle: 'All', filterBtn: 'Filters', tabW: 'Values explained', search: 'Search by name', more: 'More filters', less: 'Fewer filters', loadOn: 'Load online lists', loading: 'Loading …',
        fAnw: 'Purpose', fFach: 'Field of expertise', fachInfo: 'Shows only models from the checked field list (with source). General models may still be good in a field; the app has no data on that.', fachBekannt: 'Known field models not in your lists', fachNichts: 'None of your listed models is a known field model for this field.', warumFach: 'field model: {a} – {q} ({d})', fHer: 'Origin', lokal: 'Local', cloud: 'Cloud', eu: 'EU / Switzerland', zdr: 'No data retention', gratis: 'Free', denken: 'Thinks', bildEin: 'Reads images', ctx32: 'Context ≥ 32k', lora: 'LoRA', unbek: 'Show unknown',
        stufe: 'Privacy up to stage', filt: 'Content filter by provider', filtJa: 'filtered', filtNein: 'not filtered', meine: 'My list', vermittler: 'Provider',
        kein: 'No models match.', keinListe: 'No list loaded yet.', stand: 'Lists: local now; online from {d}', ohneKopie: 'No copy yet for online providers.', onlineAus: '“Allow online” is off: online lists are shown from the last copy only.', onlineNoKey: 'no key',
        empf: 'Recommendation', empfN: '{n} suggestions', empfNone: 'Suggestions by features', empfKeineAufgabe: 'Choose a purpose to get suggestions.', empfKeineDaten: 'No reliable ranking: there is no hand-checked entry for this purpose. These models fit your filters by their data; the order is only by price (at most 2 per provider), not by quality.',
        warumGeprueft: 'checked list: {a} – {q} ({d})', entwurf: 'draft, to be checked', warumLokal: 'runs on this device, no cost', warumPreis: 'price {i} / {o} USD per M tokens ({h})', warumNote: 'your note: {n} of 5', sortiert: 'fits your filters, by price only', mehrN: 'Show more ({n})', waehle: 'Choose a purpose above. The lists are closed; tap a provider to open it.',
        ja: 'yes', nein: 'no', unbekannt: 'unknown', ctx: 'Context', preis: 'Price', priv: 'Privacy', reg: 'Region', zdr_: 'No data retention', cf: 'Content filter', her: 'Origin', open: 'unknown for: {k}',
        merken: 'Remember', gemerkt: 'Remembered', note: 'My note', noteN: 'Rating (1–5)', ablauf: 'being retired', lokalTag: 'local', einst: 'What you can set', einstSub: 'Every value of the request for this model. State and origin come from the data of the app.', bildNote: 'Image models: set values on the dashboard page “Images”; the request JSON there shows everything that is sent.', keinModell: 'Open a model to see what you can set.',
        kann: 'you', app: 'app', wer: 'Who sets it', wirkung: 'Effect', range: 'Range', rjTitle: 'Request JSON of this engine', rjSub: 'The top-level keys of the request. “you” can be changed freely, “app” is built by the app, but can be overridden in the request JSON.',
        wTitle: 'Values explained', wIntro: 'What each value of the request means and how the app treats it. Open a model in the compass to see the state for exactly that model.', wLegend: 'States', wParams: 'Parameters', wRj: 'Request JSON (dashboard)', wFormats: 'Fields by interface', wCats: 'Privacy stages' },
    de: { sub: 'modellkompass', tabK: 'Kompass', refresh: 'Listen aktualisieren', stZ: 'Stand', errN: 'Fehler: {n}', alle: 'Alle', filterBtn: 'Filter', tabW: 'Werte erklärt', search: 'Nach Namen suchen', more: 'Mehr Filter', less: 'Weniger Filter', loadOn: 'Online-Listen laden', loading: 'Lade …',
        fAnw: 'Zweck', fFach: 'Fachgebiet', fachInfo: 'Zeigt nur Modelle aus der geprüften Fachliste (mit Quelle). Allgemeine Modelle können im Fachgebiet trotzdem gut sein; dazu hat die App keine Daten.', fachBekannt: 'Bekannte Fachmodelle, die in deinen Listen fehlen', fachNichts: 'Keines deiner gelisteten Modelle ist ein bekanntes Fachmodell für dieses Fachgebiet.', warumFach: 'Fachmodell: {a} – {q} ({d})', fHer: 'Herkunft', lokal: 'Lokal', cloud: 'Cloud', eu: 'EU / Schweiz', zdr: 'Keine Speicherung', gratis: 'Kostenlos', denken: 'Denkt', bildEin: 'Liest Bilder', ctx32: 'Kontext ≥ 32k', lora: 'LoRA', unbek: 'Unbekanntes zeigen',
        stufe: 'Datenschutz bis Stufe', filt: 'Inhaltsfilter laut Anbieter', filtJa: 'gefiltert', filtNein: 'nicht gefiltert', meine: 'Meine Liste', vermittler: 'Vermittler',
        kein: 'Kein Modell passt.', keinListe: 'Noch keine Liste geladen.', stand: 'Listen: lokal jetzt; online vom {d}', ohneKopie: 'Für Online-Anbieter gibt es noch keine Kopie.', onlineAus: '„Online erlauben“ ist aus: Online-Listen erscheinen nur aus der letzten Kopie.', onlineNoKey: 'kein Schlüssel',
        empf: 'Empfehlung', empfN: '{n} Vorschläge', empfNone: 'Vorschläge nach Merkmalen', empfKeineAufgabe: 'Wähle einen Zweck, dann gibt es Vorschläge.', empfKeineDaten: 'Keine belastbare Rangfolge: Für diesen Zweck gibt es keinen von Hand geprüften Eintrag. Diese Modelle passen laut Daten zu deinen Filtern; die Reihenfolge ist nur nach Preis (höchstens 2 je Vermittler), nicht nach Güte.',
        warumGeprueft: 'geprüfte Liste: {a} – {q} ({d})', entwurf: 'Entwurf, noch zu prüfen', warumLokal: 'läuft auf diesem Gerät, ohne Kosten', warumPreis: 'Preis {i} / {o} USD je Mio. Token ({h})', warumNote: 'deine Note: {n} von 5', sortiert: 'passt zu deinen Filtern, nur nach Preis', mehrN: 'Mehr anzeigen ({n})', waehle: 'Wähle oben einen Zweck. Die Listen sind zu; tippe einen Vermittler an, um ihn zu öffnen.',
        ja: 'ja', nein: 'nein', unbekannt: 'unbekannt', ctx: 'Kontext', preis: 'Preis', priv: 'Datenschutz', reg: 'Region', zdr_: 'Keine Speicherung', cf: 'Inhaltsfilter', her: 'Herkunft', open: 'unbekannt bei: {k}',
        merken: 'Merken', gemerkt: 'Gemerkt', note: 'Meine Notiz', noteN: 'Bewertung (1–5)', ablauf: 'läuft aus', lokalTag: 'lokal', einst: 'Was du einstellen kannst', einstSub: 'Jeder Wert der Anfrage für dieses Modell. Zustand und Herkunft stammen aus den Daten der App.', bildNote: 'Bildmodelle: Werte stellst du im Dashboard auf der Seite „Bilder“ ein; das Request-JSON dort zeigt alles, was gesendet wird.', keinModell: 'Öffne ein Modell, um zu sehen, was du einstellen kannst.',
        kann: 'du', app: 'App', wer: 'Wer setzt es', wirkung: 'Wirkung', range: 'Bereich', rjTitle: 'Request-JSON dieser Engine', rjSub: 'Die Schlüssel der obersten Ebene der Anfrage. „du“ kannst du frei ändern, „App“ baut die App, lässt sich aber im Request-JSON überschreiben.',
        wTitle: 'Werte erklärt', wIntro: 'Was jeder Wert der Anfrage bedeutet und wie die App damit umgeht. Öffne im Kompass ein Modell, um den Zustand genau für dieses Modell zu sehen.', wLegend: 'Zustände', wParams: 'Parameter', wRj: 'Request-JSON (Dashboard)', wFormats: 'Felder je Schnittstelle', wCats: 'Datenschutzstufen' },
};
const t = (k, v) => Heinz.t(D, k, v);
const esc = (s) => Heinz.esc(s);
const $ = (id) => document.getElementById(id);
const pick = (o) => (o ? (Heinz.lang === 'de' ? o.de : o.en) || o.en || '' : '');

const KS = { cache: 'heinz_modellkompass_cache', meine: 'heinz_modellkompass_meine', filter: 'heinz_modellkompass_filter' };
const lies = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* Speicher voll oder gesperrt: die Seite läuft ohne weiter */ } };

let caps = null, kd = null, daten = [], filter = FILTER_LEER(), meine = lies(KS.meine, {}), offen = {}, ansicht = 'k', mehr = false, empfOffen = null, hinweise = [];
const auf = {}, mehrG = {};   // Vermittlergruppen aufgeklappt (Standard: zu), Anzahl der gezeigten Zeilen je Gruppe
const GRENZE = 20;

// ---------- Listen ----------
function oFuer(p, id) { return { provider: p.id, baseUrl: p.baseUrl, format: p.format, model: id }; }
function orFelder(r, id) {
    const roh = {};
    if (!r) return roh;
    const pr = r.pricing || {}, num = (x) => (x === undefined || x === null || x === '' || Number(x) < 0 || isNaN(Number(x)) ? null : Number(x) * 1e6);
    const a = num(pr.prompt), b = num(pr.completion);
    if (a !== null && b !== null) roh.preis = { in: Math.round(a * 1e4) / 1e4, out: Math.round(b * 1e4) / 1e4 };
    if (r.context_length) roh.ctx = r.context_length;
    const ar = r.architecture || {};
    if (Array.isArray(ar.input_modalities)) roh.in = ar.input_modalities;
    if (Array.isArray(ar.output_modalities)) roh.out = ar.output_modalities;
    if (Array.isArray(r.supported_parameters)) roh.denken = r.supported_parameters.indexOf('reasoning') >= 0 || r.supported_parameters.indexOf('include_reasoning') >= 0;
    if (/:free$/.test(id)) roh.gratis = true;
    if (r.expiration_date) roh.ablauf = true;
    return roh;
}
// OpenRouter: Die Modellliste ist öffentlich (CORS-Probe am Handy 21.12.2026: HTTP 200 ohne Schlüssel). Ohne Schlüssel holt die Seite sie selbst, aber nur mit „Online erlauben“.
async function openrouterOhneSchluessel(p) {
    const r = await fetch(p.baseUrl + '/models');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const d = await r.json();
    return (d.data || []).filter((m) => m && m.id).map((m) => Object.assign({ v: p.id, id: m.id }, orFelder(m, m.id)));
}
function rohVon(p, id) {
    const roh = { v: p.id, id };
    if (p.id === 'openrouter') {
        Object.assign(roh, orFelder(PV.modelRecord(p.id, id), id));
    } else if (p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0) {
        const m = PV.modelMeta(id);
        if (m) { if (m.inputTokenLimit) roh.ctx = m.inputTokenLimit; if (m.thinking !== null && m.thinking !== undefined) roh.denken = m.thinking; }
    }
    return roh;
}
async function ladeEngine(p, onlineOk) {
    const spiegel = lies(KS.cache, {});
    const lokal = p.local || (!p.needsKey && !p.custom);
    const darf = lokal || (onlineOk && PV.getKey(p.id));
    if (!darf && onlineOk && p.id === 'openrouter') {
        try {
            const roh = await openrouterOhneSchluessel(p);
            const heute = new Date().toISOString().slice(0, 10);
            spiegel[p.id] = { datum: heute, roh }; schreib(KS.cache, spiegel);
            return { roh, datum: heute, quelle: 'live' };
        } catch (e) { /* fällt auf die Kopie zurück */ }
    }
    if (!darf) {
        const google = p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0;
        if (spiegel[p.id]) return { roh: spiegel[p.id].roh, datum: spiegel[p.id].datum, quelle: 'kopie' };
        if (google && caps) {
            const roh = katalog(caps).filter((x) => x.art === 'image_out' || x.art === 'text' || !x.art).map((x) => ({ v: p.id, id: x.id, art: x.art === 'image_out' ? 'bild' : 'text' }));
            return { roh, datum: null, quelle: 'katalog' };
        }
        return { roh: [], datum: null, quelle: p.needsKey && !PV.getKey(p.id) ? 'keinSchluessel' : 'aus' };
    }
    try {
        const ids = await PV.models(p.id);
        const roh = ids.map((id) => rohVon(p, id));
        if (!lokal) { spiegel[p.id] = { datum: new Date().toISOString().slice(0, 10), roh }; schreib(KS.cache, spiegel); }
        return { roh, datum: lokal ? null : new Date().toISOString().slice(0, 10), quelle: 'live' };
    } catch (e) {
        if (spiegel[p.id]) return { roh: spiegel[p.id].roh, datum: spiegel[p.id].datum, quelle: 'kopie' };
        return { roh: [], datum: null, quelle: 'fehler', fehler: e && e.message ? e.message : String(e) };
    }
}
async function ladeAlle(onlineOk) {
    hinweise = []; quelleV = {}; fehlerN = 0; standDatum = null; const neu = [];
    const engines = PV.list().filter((p) => !(p.custom && !p.baseUrl));
    for (const p of engines) {
        const r = await ladeEngine(p, onlineOk);
        if (r.datum && (!standDatum || r.datum < standDatum)) standDatum = r.datum;
        quelleV[p.id] = r.quelle;
        if (r.quelle === 'fehler') fehlerN++;
        if (r.quelle === 'keinSchluessel') hinweise.push(p.name + ': ' + t('onlineNoKey'));
        if (r.quelle === 'fehler') hinweise.push(p.name + ': ' + r.fehler);
        if (r.quelle === 'kopie' && r.datum) hinweise.push(p.name + ': ' + r.datum);
        for (const roh of r.roh) neu.push(anreichern(caps, kd, roh, oFuer(p, roh.id)));
    }
    for (const ip of PV.imageProviders()) for (const m of ip.models || []) neu.push(anreichern(caps, kd, { v: ip.id, id: m, art: 'bild', lora: !!ip.lora }, null));
    daten = neu;
}

// ---------- Anzeige ----------
const tri = (x) => '<span class="k-t ' + esc(x) + '">' + esc(t(x)) + '</span>';
const nameVon = (id) => { const p = PV.get(id); return p ? p.name : (id === 'wavespeed' ? 'WaveSpeed (Bild)' : id); };
function chip(on, attr, text) { return '<button type="button" class="pill' + (on ? ' acc' : '') + '" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(text) + '</button>'; }
let quelleV = {}, drawer = '', stZeigen = false, standDatum = null, fehlerN = 0;
const fmtDatum = (d) => new Date(d + 'T00:00:00').toLocaleDateString(Heinz.lang === 'de' ? 'de-DE' : 'en-US', { day: 'numeric', month: 'numeric' });
function aktiveFilterN() {
    const f = filter, d = FILTER_LEER();
    return ['fach', 'herkunft', 'region', 'zdr', 'gratis', 'denken', 'bildEin', 'ctxMin', 'lora', 'nurMeine', 'stufeMax', 'inhaltsfilter'].filter((k) => f[k] !== d[k]).length + f.vermittler.length + (f.unbekanntZeigen !== d.unbekanntZeigen ? 1 : 0);
}
function filterHtml() {
    const f = filter, n = aktiveFilterN(), az = f.anwendungen.length;
    const zl = az ? kd.anwendungen.filter((a) => f.anwendungen.indexOf(a.id) >= 0).map((a) => pick(a.label)).join(', ') : t('alle');
    let h = '<div class="k-suche"><input type="text" id="k-such" class="k-in" placeholder="' + esc(t('search')) + '" value="' + esc(f.suche) + '" aria-label="' + esc(t('search')) + '"></div>';
    h += '<div class="k-leiste"><button type="button" class="k-dr' + (az ? ' an' : '') + '" id="k-dr-zweck" data-dr="zweck" aria-expanded="' + (drawer === 'zweck') + '"><span>' + esc(t('fAnw')) + ': <b>' + esc(zl) + '</b></span><i class="k-chev"></i></button>'
        + '<button type="button" class="k-dr' + (n ? ' an' : '') + '" id="k-dr-filter" data-dr="filter" aria-expanded="' + (drawer === 'filter') + '"><span>' + esc(t('filterBtn')) + '</span>' + (n ? '<em class="k-badge">' + n + '</em>' : '') + '<i class="k-chev"></i></button></div>';
    if (drawer === 'zweck') h += '<div class="k-drawer"><div class="k-grid">' + kd.anwendungen.map((a) => chip(f.anwendungen.indexOf(a.id) >= 0, 'data-anw="' + a.id + '"', pick(a.label))).join('') + '</div></div>';
    if (drawer === 'filter') {
        h += '<div class="k-drawer">';
        h += '<div class="k-lab">' + esc(t('fFach')) + '</div><div class="k-chips">' + kd.fachgebiete.map((g) => chip(f.fach === g.id, 'data-fach="' + g.id + '"', pick(g.label))).join('') + '</div>';
        h += '<div class="k-lab">' + esc(t('fHer')) + '</div><div class="k-chips">'
            + chip(f.herkunft === 'lokal', 'data-her="lokal"', t('lokal')) + chip(f.herkunft === 'cloud', 'data-her="cloud"', t('cloud')) + chip(f.region === 'eu', 'data-reg="eu"', t('eu')) + chip(f.zdr, 'data-bool="zdr"', t('zdr'))
            + chip(f.gratis, 'data-bool="gratis"', t('gratis')) + chip(f.denken, 'data-bool="denken"', t('denken')) + chip(f.bildEin, 'data-bool="bildEin"', t('bildEin')) + chip(f.ctxMin === 32000, 'data-ctx="32000"', t('ctx32')) + chip(f.lora, 'data-bool="lora"', t('lora')) + chip(f.nurMeine, 'data-bool="nurMeine"', t('meine')) + '</div>';
        h += '<div class="k-row"><label for="k-stufe">' + esc(t('stufe')) + '</label><select class="sel" id="k-stufe"><option value="">–</option>' + [0, 1, 2, 3, 4].map((s) => '<option value="' + s + '"' + (f.stufeMax === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></div>';
        h += '<div class="k-row"><label for="k-filt">' + esc(t('filt')) + '</label><select class="sel" id="k-filt"><option value="">–</option><option value="ja"' + (f.inhaltsfilter === 'ja' ? ' selected' : '') + '>' + esc(t('filtJa')) + '</option><option value="nein"' + (f.inhaltsfilter === 'nein' ? ' selected' : '') + '>' + esc(t('filtNein')) + '</option></select></div>';
        const vs = Array.from(new Set(PV.list().filter((p) => !(p.custom && !p.baseUrl)).map((p) => p.id).concat(daten.map((e) => e.v))));   // alle Vermittler, auch ohne geladene Liste
        h += '<div class="k-lab">' + esc(t('vermittler')) + '</div><div class="k-chips">' + vs.map((v) => chip(f.vermittler.indexOf(v) >= 0, 'data-vm="' + esc(v) + '"', nameVon(v))).join('') + '</div>';
        h += '<label class="k-sw"><span>' + esc(t('unbek')) + '</span><span class="sw"><input type="checkbox" id="k-unbek"' + (f.unbekanntZeigen ? ' checked' : '') + '><i></i></span></label>';
        h += '</div>';
    }
    return h;
}
function eckdaten(e) {
    const z = [];
    z.push([t('her'), e.lokal ? t('lokalTag') : nameVon(e.v)]);
    if (e.ctx) z.push([t('ctx'), e.ctx.toLocaleString(Heinz.lang === 'de' ? 'de-DE' : 'en-US'), e.herkunft.ctx]);
    z.push([t('preis'), e.lokal ? '0' : e.preis ? e.preis.in + ' / ' + e.preis.out + ' USD/M' : t('unbekannt'), e.herkunft.preis]);
    z.push([t('priv'), e.stufe === null ? t('unbekannt') : pick(kd.stufen[String(e.stufe)]), e.vermittlerHerkunft]);
    z.push([t('reg'), e.region || t('unbekannt'), e.vermittlerHerkunft]);
    z.push([t('zdr_'), t(e.zdr), e.vermittlerHerkunft]);
    z.push([t('cf'), t(e.inhaltsfilter), e.vermittlerHerkunft]);
    return '<div class="k-eck">' + z.map((r) => '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b>' + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</div>').join('') + '</div>'
        + (e.vermittlerHinweis ? '<p class="k-hint">' + esc(pick(e.vermittlerHinweis)) + '</p>' : '');
}
function einstellHtml(e) {
    if (e.art === 'bild' || e.art === 'embed') return '<p class="k-hint">' + esc(t('bildNote')) + '</p>';
    const p = PV.get(e.v);
    if (!p) return '';
    const h = parameterHilfe(caps, kd, oFuer(p, e.id));
    const zst = (s) => pick(kd.zustaende[s] || kd.zustaende.unknown);
    let o = '<h5>' + esc(t('einst')) + ' <small>' + esc(h.engineName) + '</small></h5><p class="k-hint">' + esc(t('einstSub')) + '</p>';
    o += h.zeilen.map((z) => '<div class="k-par"><div class="k-pk"><b>' + esc(pick(z.label)) + '</b><span class="k-st ' + esc(z.state) + '">' + esc(zst(z.state)) + '</span></div>'
        + '<div class="k-pw">' + esc(pick(z.text)) + (z.text && z.text.bereich ? ' <small>' + esc(t('range')) + ': ' + esc(pick(z.text.bereich)) + '</small>' : '') + '</div>'
        + (z.via ? '<small class="k-via">→ ' + esc(z.via) + (z.empfohlen !== undefined ? ' · ' + esc(String(z.empfohlen)) : '') + (z.status ? ' · ' + esc(z.status) : '') + '</small>' : (z.status ? '<small class="k-via">' + esc(z.status) + '</small>' : ''))
        + (z.hint ? '<small class="k-via">' + esc(pick(z.hint)) + '</small>' : '') + '</div>').join('');
    o += '<small class="k-via">' + esc(pick(kd.parameterHerkunft)) + '</small>';
    if (h.request) o += rjHtml(h.request, true);
    return o;
}
function rjHtml(req, kurz) {
    return '<h5>' + esc(kurz ? t('rjTitle') : req.label) + (kurz ? ' <small>' + esc(req.label) + '</small>' : '') + '</h5>' + (kurz ? '<p class="k-hint">' + esc(t('rjSub')) + '</p>' : '')
        + req.felder.map((f) => '<div class="k-par"><div class="k-pk"><code>' + esc(f.k) + '</code><span class="k-st ' + (f.wer === 'du' ? 'on' : 'fixed') + '">' + esc(f.wer === 'du' ? t('kann') : t('app')) + '</span></div><div class="k-pw">' + esc(pick(f)) + '</div></div>').join('');
}
function zeileHtml(tr) {
    const e = tr.e, k = e.v + '|' + e.id, m = meine[k] || {}, isOpen = !!offen[k];
    let h = '<div class="k-item' + (isOpen ? ' open' : '') + '"><button type="button" class="k-head" data-k="' + esc(k) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '"><span class="k-name">' + esc(e.id.replace(/^models\//, '')) + '</span>'
        + '<span class="k-tags">' + (m.gemerkt ? '<i class="k-tag">★</i>' : '') + (e.lokal ? '<i class="k-tag">' + esc(t('lokalTag')) + '</i>' : '') + (e.gratis === 'ja' && !e.lokal ? '<i class="k-tag">' + esc(t('gratis')) + '</i>' : '')
        + (e.kann.bild_ein === 'ja' ? '<i class="k-tag cap">' + esc(t('bildEin')) + '</i>' : '') + (e.denken === 'ja' ? '<i class="k-tag cap">' + esc(t('denken')) + '</i>' : '') + (e.ablaeuft ? '<i class="k-tag warn">' + esc(t('ablauf')) + '</i>' : '') + '</span></button>';
    if (tr.offen.length) h += '<small class="k-offen">' + esc(t('open', { k: tr.offen.map((x) => x.split(':').pop()).filter((x, i, a) => a.indexOf(x) === i).join(', ') })) + '</small>';
    if (isOpen) {
        h += '<div class="k-body">' + eckdaten(e);
        h += '<div class="k-mine"><button type="button" class="pill' + (m.gemerkt ? ' acc' : '') + '" data-merk="' + esc(k) + '">' + esc(t(m.gemerkt ? 'gemerkt' : 'merken')) + '</button>'
            + '<label>' + esc(t('noteN')) + '<select class="sel" data-note="' + esc(k) + '"><option value="">–</option>' + [1, 2, 3, 4, 5].map((n) => '<option value="' + n + '"' + (m.note === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></label>'
            + '<textarea class="k-in" data-text="' + esc(k) + '" rows="2" placeholder="' + esc(t('note')) + '">' + esc(m.text || '') + '</textarea></div>';
        h += einstellHtml(e) + '</div>';
    }
    return h + '</div>';
}
function listeHtml(treffer) {
    if (!daten.length) return '<div class="k-empty">' + esc(t('keinListe')) + '</div>';
    if (!treffer.length) return '<div class="k-empty">' + esc(t('kein')) + '</div>';
    const grp = {}, suche = !!filter.suche;
    treffer.forEach((x) => { (grp[x.e.v] = grp[x.e.v] || []).push(x); });
    return Object.keys(grp).map((v) => {
        const offenG = suche || !!auf[v], n = mehrG[v] || GRENZE, ls = grp[v];
        return '<section class="k-grp"><button type="button" class="k-gh' + (quelleV[v] === 'kopie' ? ' kopie' : '') + '" data-grp="' + esc(v) + '" aria-expanded="' + (offenG ? 'true' : 'false') + '"><b>' + esc(nameVon(v)) + '</b><span>' + ls.length + '</span></button>'
            + (offenG ? ls.slice(0, n).map(zeileHtml).join('') + (ls.length > n ? '<button type="button" class="pill k-mehr" data-mehr="' + esc(v) + '">' + esc(t('mehrN', { n: ls.length - n })) + '</button>' : '') : '') + '</section>';
    }).join('');
}
function warumText(w) {
    if (w.k === 'geprueft') return t('warumGeprueft', { a: w.art, q: w.quelle, d: w.stand }) + (w.entwurf ? ' · ' + t('entwurf') : '');
    if (w.k === 'fach') return t('warumFach', { a: pick(w.eintrag.art), q: w.eintrag.quelle, d: w.eintrag.stand }) + (w.eintrag.entwurf ? ' · ' + t('entwurf') : '');
    if (w.k === 'lokal') return t('warumLokal');
    if (w.k === 'preis') return t('warumPreis', { i: w.preis.in, o: w.preis.out, h: w.herkunft || '' });
    if (w.k === 'note') return t('warumNote', { n: w.note });
    return t('sortiert');
}
function empfHtml(r) {
    const kopf = r.fach ? (r.items.length ? t('empfN', { n: r.items.length }) : t('fFach')) : (r.belastbar ? t('empfN', { n: r.items.length }) : t('empfNone'));
    const zeigen = empfOffen !== null ? empfOffen : (filter.anwendungen.length > 0 || !!filter.fach);
    let h = '<button type="button" class="k-eh" id="k-eh" aria-expanded="' + (zeigen ? 'true' : 'false') + '"><b>' + esc(t('empf')) + '</b><span>' + esc(kopf) + '</span></button>';
    if (!zeigen) return h;
    if (filter.fach) {
        const g = kd.fachgebiete.find((x) => x.id === filter.fach);
        h += '<p class="k-hint"><b>' + esc(pick(g.label)) + ':</b> ' + esc(pick(g.hinweis)) + ' <small>' + esc(g.quelle) + ', ' + esc(g.stand) + '</small></p><p class="k-hint">' + esc(t('fachInfo')) + '</p>';
        if (!r.items.length) h += '<p class="k-hint">' + esc(t('fachNichts')) + '</p>';
        else h += '<ol class="k-top">' + r.items.map((i) => '<li><b>' + esc(i.e.id.replace(/^models\//, '')) + '</b> <small>' + esc(nameVon(i.e.v)) + '</small><br>' + i.warum.map((w) => '<small>' + esc(warumText(w)) + '</small>').join('<br>') + '</li>').join('') + '</ol>';
        const bek = fachBekannt(kd, filter.fach, daten);
        if (bek.length) h += '<h5>' + esc(t('fachBekannt')) + '</h5><ul class="k-top">' + bek.map((b) => '<li><b>' + esc(b.name) + '</b><br><small>' + esc(pick(b.art)) + '</small><br><small>' + esc(pick(b.bezug)) + '</small><br><small>' + esc(b.quelle) + ', ' + esc(b.stand) + (b.entwurf ? ' · ' + esc(t('entwurf')) : '') + '</small></li>').join('') + '</ul>';
        return h;
    }
    if (!r.belastbar) h += '<p class="k-hint">' + esc(t(r.grund === 'keineAufgabe' ? 'empfKeineAufgabe' : 'empfKeineDaten')) + '</p>';
    if (!r.items.length || (!r.belastbar && r.grund === 'keineAufgabe')) return h;
    h += '<ol class="k-top">' + r.items.map((i) => '<li><b>' + esc(i.e.id.replace(/^models\//, '')) + '</b> <small>' + esc(nameVon(i.e.v)) + '</small><br>' + i.warum.map((w) => '<small>' + esc(warumText(w)) + '</small>').join('<br>') + '</li>').join('') + '</ol>';
    return h;
}
function wertHtml() {
    let h = '<h3>' + esc(t('wTitle')) + '</h3><p class="k-hint">' + esc(t('wIntro')) + '</p><h5>' + esc(t('wLegend')) + '</h5>';
    h += Object.keys(kd.zustaende).map((s) => '<div class="k-par"><div class="k-pk"><span class="k-st ' + esc(s) + '">' + esc(s) + '</span></div><div class="k-pw">' + esc(pick(kd.zustaende[s])) + '</div></div>').join('');
    const extra = Object.keys(kd.parameter).filter((k) => !caps.parameters[k]);
    const zeileP = (key, label) => { const p = kd.parameter[key]; return '<div class="k-par"><div class="k-pk"><b>' + esc(label) + '</b><code>' + esc(key) + '</code></div><div class="k-pw">' + esc(pick(p)) + (p && p.bereich ? ' <small>' + esc(t('range')) + ': ' + esc(pick(p.bereich)) + '</small>' : '')
        + (p && p.werte ? '<ul class="k-ul">' + p.werte.map((w) => '<li><code>' + esc(w.k) + '</code> ' + esc(pick(w)) + '</li>').join('') + '</ul>' : '') + '</div></div>'; };
    h += '<h5>' + esc(t('wParams')) + '</h5>' + Object.keys(caps.parameters).map((key) => zeileP(key, pick(caps.parameters[key].label))).join('') + extra.map((key) => zeileP(key, pick(kd.parameter[key].label))).join('');
    h += '<small class="k-via">' + esc(pick(kd.parameterHerkunft)) + '</small>';
    h += '<h5>' + esc(t('wRj')) + '</h5><ul class="k-ul">' + kd.requestJson.regeln[Heinz.lang === 'de' ? 'de' : 'en'].map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul><small class="k-via">' + esc(kd.requestJson.quelle) + '</small>';
    h += '<h5>' + esc(t('wFormats')) + '</h5>' + Object.keys(kd.requestJson.formate).map((f) => rjHtml(kd.requestJson.formate[f], false)).join('');
    h += '<h5>' + esc(t('wCats')) + '</h5>' + Object.keys(kd.stufen).map((s) => '<div class="k-par"><div class="k-pw">' + esc(pick(kd.stufen[s])) + '</div></div>').join('');
    return h;
}
function zeichne() {
    document.documentElement.lang = Heinz.lang === 'de' ? 'de' : 'en';
    $('k-tabs').innerHTML = '<button type="button" data-ans="k" class="' + (ansicht === 'k' ? 'on' : '') + '">' + esc(t('tabK')) + '</button><button type="button" data-ans="w" class="' + (ansicht === 'w' ? 'on' : '') + '">' + esc(t('tabW')) + '</button>';
    document.querySelector('main').setAttribute('data-sicht', ansicht);
    $('k-kompass').hidden = ansicht !== 'k'; $('k-werte').hidden = ansicht !== 'w';
    if (ansicht === 'w') { $('k-werte').innerHTML = wertHtml(); return; }
    const aktiv = document.activeElement && document.activeElement.id;
    $('k-filter').innerHTML = filterHtml();
    const r = filtern(daten, filter, kd, meine), emp = empfehlung(r.treffer, filter, meine, kd);
    const online = PV.onlineAllowed();
    const ind = t('stZ') + ': ' + (standDatum ? fmtDatum(standDatum) : '–') + (fehlerN ? ' · ' + t('errN', { n: fehlerN }) : '');
    $('k-status').innerHTML = '<div class="k-stz"><button type="button" class="k-ref" id="k-laden"' + (online ? '' : ' disabled') + '>↻ ' + esc(t('refresh')) + '</button>'
        + '<button type="button" class="k-stb' + (fehlerN ? ' warn' : '') + '" id="k-stb" aria-expanded="' + (stZeigen && hinweise.length > 0) + '"' + (hinweise.length ? '' : ' disabled') + '><span>' + esc(ind) + '</span>' + (hinweise.length ? '<i class="k-chev"></i>' : '') + '</button></div>'
        + (online ? '' : '<p class="k-hint k-aus">' + esc(t('onlineAus')) + '</p>')
        + (stZeigen && hinweise.length ? '<ul class="k-stdet">' + hinweise.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '');
    $('k-liste').innerHTML = listeHtml(r.treffer);
    $('k-empf').innerHTML = empfHtml(emp);
    if (aktiv === 'k-such') { const i = $('k-such'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }
}
function sichereMeine() { schreib(KS.meine, meine); }
function setzeFilter() { zeichne(); }

async function start() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    try { const r = await fetch('/lib/capabilities.json'); caps = r.ok ? await r.json() : null; } catch (e) { caps = null; }
    try { const r = await fetch('/tools/modellkompass/daten.json'); kd = r.ok ? await r.json() : null; } catch (e) { kd = null; }
    if (!caps || !kd) { $('k-liste').innerHTML = '<div class="k-empty">–</div>'; return; }
    const main = document.querySelector('main');
    main.addEventListener('click', async (ev) => {
        const q = (s) => ev.target.closest && ev.target.closest(s);
        let el;
        if ((el = q('[data-ans]'))) { ansicht = el.getAttribute('data-ans'); zeichne(); return; }
        if ((el = q('[data-anw]'))) { const a = el.getAttribute('data-anw'), i = filter.anwendungen.indexOf(a); if (i >= 0) filter.anwendungen.splice(i, 1); else filter.anwendungen.push(a); setzeFilter(); return; }
        if ((el = q('[data-fach]'))) { const v = el.getAttribute('data-fach'); filter.fach = filter.fach === v ? '' : v; setzeFilter(); return; }
        if ((el = q('[data-her]'))) { const v = el.getAttribute('data-her'); filter.herkunft = filter.herkunft === v ? '' : v; setzeFilter(); return; }
        if ((el = q('[data-reg]'))) { filter.region = filter.region === 'eu' ? '' : 'eu'; setzeFilter(); return; }
        if ((el = q('[data-bool]'))) { const k = el.getAttribute('data-bool'); filter[k] = !filter[k]; setzeFilter(); return; }
        if ((el = q('[data-ctx]'))) { const v = Number(el.getAttribute('data-ctx')); filter.ctxMin = filter.ctxMin === v ? null : v; setzeFilter(); return; }
        if ((el = q('[data-vm]'))) { const v = el.getAttribute('data-vm'), i = filter.vermittler.indexOf(v); if (i >= 0) filter.vermittler.splice(i, 1); else filter.vermittler.push(v); setzeFilter(); return; }
        if ((el = q('[data-dr]'))) { const v = el.getAttribute('data-dr'); drawer = drawer === v ? '' : v; zeichne(); return; }
        if (q('#k-stb')) { stZeigen = !stZeigen; zeichne(); return; }
        if (q('#k-eh')) { empfOffen = !(empfOffen !== null ? empfOffen : (filter.anwendungen.length > 0 || !!filter.fach)); zeichne(); return; }
        if ((el = q('[data-grp]'))) { const g = el.getAttribute('data-grp'); auf[g] = !auf[g]; zeichne(); return; }
        if ((el = q('[data-mehr]'))) { const g = el.getAttribute('data-mehr'); mehrG[g] = (mehrG[g] || GRENZE) + GRENZE; zeichne(); return; }
        if ((el = q('.k-head'))) { const k = el.getAttribute('data-k'); offen[k] = !offen[k]; zeichne(); return; }
        if ((el = q('[data-merk]'))) { const k = el.getAttribute('data-merk'); meine[k] = Object.assign({}, meine[k], { gemerkt: !(meine[k] && meine[k].gemerkt) }); sichereMeine(); zeichne(); return; }
        if (q('#k-laden')) { $('k-laden').disabled = true; $('k-laden').textContent = t('loading'); await ladeAlle(PV.onlineAllowed()); zeichne(); }
    });
    main.addEventListener('input', (ev) => { if (ev.target.id === 'k-such') { filter.suche = ev.target.value; zeichne(); } });
    main.addEventListener('change', (ev) => {
        const el = ev.target;
        if (el.id === 'k-stufe') { filter.stufeMax = el.value === '' ? null : Number(el.value); setzeFilter(); }
        else if (el.id === 'k-filt') { filter.inhaltsfilter = el.value; setzeFilter(); }
        else if (el.id === 'k-unbek') { filter.unbekanntZeigen = el.checked; setzeFilter(); }
        else if (el.getAttribute && el.getAttribute('data-note')) { const k = el.getAttribute('data-note'); meine[k] = Object.assign({}, meine[k], { note: el.value === '' ? 0 : Number(el.value) }); sichereMeine(); zeichne(); }
        else if (el.getAttribute && el.getAttribute('data-text')) { const k = el.getAttribute('data-text'); meine[k] = Object.assign({}, meine[k], { text: el.value }); sichereMeine(); }
    });
    Heinz.enhanceSelects();
    Heinz.onLang(zeichne);
    await ladeAlle(false);
    zeichne();
}
start();
