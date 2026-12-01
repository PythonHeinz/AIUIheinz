/* tools/models/modelle.js – Modellverzeichnis (Stufe 1): ein Blatt je Modell, nur Anzeige.
 * Daten: lib/capabilities.json (Fähigkeiten, Regler, Preise, Abkündigungen). Modellliste: HeinzProviders.models (lokale Engines
 * immer, Online-Engines nur mit „Online erlauben“ und Schlüssel). Für Google gibt es zusätzlich den Katalog aus den Daten (ohne Netz). */
import { HeinzProviders as PV } from '/lib/providers.js';
import { blatt, katalog, marken, preisText } from '/tools/models/blatt.js';

const D = {
    en: { sub: 'models', intro: 'One sheet per model: what it takes and gives, which settings work, price, and what is known about it. Everything is read from the app’s data; online lists only load with “Allow online” and a key.',
          off: 'The engine is not reachable.', none: 'No models found.', needKey: 'No key saved for this engine, or “Allow online” is off. Nothing was requested.',
          catalog: 'Catalog from the data (no network): models with a known price. With “Allow online” and a key the live list of the engine is shown instead.',
          loading: 'Loading …', fail: 'The list could not be read: {m}',
          sCap: 'Takes and gives', sSet: 'Settings', sThink: 'Thinking', sPrice: 'Price', sLife: 'Life cycle', sRule: 'Data source',
          in: 'in', out: 'out', call: 'call', unknown: 'not known', excluded: 'excluded from slots (shut down)',
          st_on: 'works', st_off: 'ignored', st_error: 'error', st_unknown: 'unchecked', st_fixed: 'fixed', st_config: 'server setting',
          imgOut: 'makes images', audioOut: 'speaks', videoOut: 'makes video', imgIn: 'reads images', audioIn: 'hears', think: 'thinks', reroute: 'rerouted', retire: 'retiring', excludedTag: 'shut down',
          noRule: 'No model-specific rule: the values of the engine apply.', noPrice: 'Price unknown (not in the data).',
          thinkDraft: 'Draft: not yet sent by the app.', thinkNone: 'No thinking rule known.',
          levels: 'levels', toggle: 'on/off', budget: 'token budget', canOff: 'can be switched off', cannotOff: 'cannot be switched off',
          promo: 'cheaper until {d}: {p}', after: 'Shown price is the one after the offer, so a cost estimate is never too low.', long: 'higher price for long prompts, see note',
          reroute_: 'From {d} requests go to {to} and are billed at its rates.', retire_: 'Shutdown {d}, replacement {to}.',
          src: 'source', bel: 'documented', dritt: 'third party', ver: 'assumed', unb: 'unknown', gem: 'measured', code: 'from code' },
    de: { sub: 'modelle', intro: 'Ein Blatt je Modell: was es aufnimmt und ausgibt, welche Regler wirken, Preis und alles, was bekannt ist. Alles stammt aus den Daten der App; Online-Listen laden nur mit „Online erlauben“ und Schlüssel.',
          off: 'Die Engine ist nicht erreichbar.', none: 'Keine Modelle gefunden.', needKey: 'Für diese Engine fehlt der Schlüssel, oder „Online erlauben“ ist aus. Es wurde nichts angefragt.',
          catalog: 'Katalog aus den Daten (ohne Netz): Modelle mit bekanntem Preis. Mit „Online erlauben“ und Schlüssel erscheint stattdessen die Live-Liste der Engine.',
          loading: 'Lade …', fail: 'Die Liste ließ sich nicht lesen: {m}',
          sCap: 'Nimmt und gibt', sSet: 'Regler', sThink: 'Denken', sPrice: 'Preis', sLife: 'Lebenslauf', sRule: 'Datenquelle',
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

let daten = null, aktiv = 'ollama', modelle = null, hinweis = '', katalogModus = false;

function medienText(m) {
    if (!m) return t('unknown');
    const f = (a) => (a && a.length ? a.join(', ') : '–');
    return t('in') + ': ' + f(m.in) + ' · ' + t('out') + ': ' + f(m.out) + (m.call ? ' · ' + t('call') + ': ' + m.call : '');
}
function denkenText(b) {
    const d = b.denken;
    if (!d) return t('thinkNone');
    const art = d.kind === 'level' ? t('levels') + ' ' + (d.levels || []).join('/') : d.kind === 'budget' ? t('budget') : t('toggle');
    return art + (d.canDisable === true ? ' · ' + t('canOff') : d.canDisable === false ? ' · ' + t('cannotOff') : '') + (b.denkenEntwurf ? ' · ' + t('thinkDraft') : '');
}
function preisHtml(b) {
    const p = b.preis;
    if (!p) return esc(t('noPrice'));
    const lang = Heinz.lang;
    let h = esc(preisText(p, lang) || t('noPrice'));
    if (p.promo) h += '<br>' + esc(t('promo', { d: p.promo.until, p: preisText({ kind: p.kind, usd: p.promo.usd }, lang) })) + '<br><span class="m-src">' + esc(t('after')) + '</span>';
    if (p.note) h += '<br><span class="m-src">' + esc(p.note) + '</span>';
    h += '<br><span class="m-src">' + esc(t('src')) + ': ' + esc(stat(p.status)) + '</span>';
    return h;
}
function lebenHtml(b) {
    const out = [];
    if (b.umleitung) out.push(esc(t('reroute_', { d: b.umleitung.from, to: b.umleitung.to })));
    if (b.abkuendigung) out.push(esc(t('retire_', { d: b.abkuendigung.shutdown, to: b.abkuendigung.replacement })) + ' <span class="m-src">' + esc(stat(b.abkuendigung.status)) + '</span>');
    return out.join('<br>');
}
function blattHtml(b) {
    let h = '<h4>' + esc(t('sCap')) + '</h4><div>' + esc(medienText(b.medien)) + (b.medien && b.medien.excluded ? '<br><span class="m-warn">' + esc(t('excluded')) + '</span>' : '') + '</div>';
    h += '<h4>' + esc(t('sSet')) + '</h4>' + b.params.map((p) => {
        const hint = p.hint ? Heinz.pick(p.hint) : '';
        return '<div class="m-par"><b>' + esc(Heinz.pick(p.label)) + '</b><span><span class="m-st ' + esc(p.state) + '">' + esc(t('st_' + p.state)) + '</span>'
            + (p.recommended !== undefined ? esc(String(p.recommended)) + ' ' : '') + '<span class="m-src">' + esc(stat(p.status)) + '</span>' + (hint ? '<br>' + esc(hint) : '') + '</span></div>';
    }).join('');
    h += '<h4>' + esc(t('sThink')) + '</h4><div>' + esc(denkenText(b)) + '</div>';
    h += '<h4>' + esc(t('sPrice')) + '</h4><div>' + preisHtml(b) + '</div>';
    const leben = lebenHtml(b);
    if (leben) h += '<h4>' + esc(t('sLife')) + '</h4><div>' + leben + '</div>';
    h += '<h4>' + esc(t('sRule')) + '</h4><div>' + esc(b.engineName) + (b.regel ? ' · ' + esc(b.regel.id) + ' · ' + esc(stat(b.regel.status)) : ' · ' + esc(t('noRule'))) + '</div>';
    return h;
}
function eintrag(p, id) {
    const o = { provider: p.id, baseUrl: p.baseUrl, format: p.format, model: id };
    const b = blatt(daten, o);
    const tags = marken(b).map((m) => '<span class="m-tag">' + esc(t(m === 'excluded' ? 'excludedTag' : m)) + '</span>').join('');
    const el = document.createElement('details');
    el.className = 'mrow';
    el.innerHTML = '<summary><span>' + esc(b.model) + '</span>' + tags + '</summary><div class="m-body"></div>';
    el.addEventListener('toggle', () => { const body = el.querySelector('.m-body'); if (el.open && !body.innerHTML) body.innerHTML = blattHtml(b); });
    return el;
}
function zeichne() {
    document.getElementById('intro').textContent = t('intro');
    const chips = document.getElementById('chips');
    chips.innerHTML = PV.list().map((p) => '<button type="button" class="pill' + (p.id === aktiv ? ' on' : '') + '" data-id="' + esc(p.id) + '">' + esc(p.name) + '</button>').join('');
    const note = document.getElementById('note'), list = document.getElementById('list');
    note.hidden = !hinweis; note.textContent = hinweis;
    list.innerHTML = '';
    if (!daten || modelle === null) { if (!hinweis) { note.hidden = false; note.textContent = t('loading'); } return; }
    const p = PV.get(aktiv);
    if (!modelle.length) { if (!hinweis) list.innerHTML = '<div class="panel">' + esc(t('none')) + '</div>'; return; }
    modelle.forEach((id) => list.appendChild(eintrag(p, id)));
}
async function lade() {
    const p = PV.get(aktiv); modelle = null; hinweis = ''; katalogModus = false; zeichne();
    if (!daten) return;
    const live = !p.needsKey || (PV.onlineAllowed() && PV.getKey(p.id));
    if (!live) {
        if (p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0) { katalogModus = true; hinweis = t('catalog'); modelle = katalog(daten).map((k) => k.id); }
        else { hinweis = t('needKey'); modelle = []; }
        zeichne(); return;
    }
    try { modelle = await PV.models(p.id); }
    catch (e) { modelle = []; hinweis = p.needsKey ? t('fail', { m: e && e.message ? e.message : String(e) }) : t('off'); }
    zeichne();
}
async function start() {
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.getElementById('chips').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; aktiv = b.getAttribute('data-id'); lade(); });
    Heinz.onLang(zeichne);
    try { const r = await fetch('/lib/capabilities.json'); daten = r.ok ? await r.json() : null; } catch (e) { daten = null; }
    lade();
}
start();
