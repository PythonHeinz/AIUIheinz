/* tools/models/modelle.js – Modellverzeichnis (Stufe 1): ein Blatt je Modell, nur Anzeige.
 * Daten: lib/capabilities.json (Fähigkeiten, Regler, Preise, Abkündigungen). Modellliste: HeinzProviders.models (lokale Engines
 * immer, Online-Engines nur mit „Online erlauben“ und Schlüssel). Für Google gibt es zusätzlich den Katalog aus den Daten (ohne Netz). */
import { HeinzProviders as PV } from '/lib/providers.js';
import { blatt, katalog, marken, preisText } from '/tools/models/blatt.js';
import { orFelder, rohText, loraInfo, bildModelle } from '/lib/shared/modellquelle.js';
import { alleMeine, setzeMeine, modellKey } from '/lib/shared/modellnotizen.js';
import { pruefe, mische, entmische, platzhalter, feldEinfuegen, formatiere, pruefeBaustein, felderAus } from './jsonbaukasten.js';
import { ladeAnreicherung, finde, zensur as zensurVon, eignung as eignungVon } from '/lib/shared/anreicherung.js';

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
          merken: 'Remember', gemerkt: 'Remembered', noteN: 'Rating (1–5)',
          fPrice: 'Price & protection', fCheap: 'Cheap / free', fPriv: 'Privacy', fOpenF: 'Content filter: open', fCount: 'Show {n} models', fCount1: 'Show 1 model', fClose: 'Close',
          cfLab: 'Content filter', cfOffen: 'open', cfModerat: 'moderate', cfAnbieter: 'provider', cfStreng: 'strict', cfUnb: 'unknown', cfLokal: 'On the device there is no provider filter; the model can still refuse by itself.', cfNote: 'Per provider, as stated in the data of the Model Compass.',
          tPrice: 'Price', tPriv: 'Privacy & region', tCaps: 'Abilities & context', free: 'free', lokalTag: 'local', noStore: 'no storage', stufeUnb: 'level unknown', perImg: 'image', ctxK: 'Context {n}', tok: 'tokens',
          sApi: 'Settings & API details', infoI: 'Info', mineHead: 'My notes', regionUnb: 'region unknown',
          fBtn: 'Filter', fArt: 'Kind', fOrt: 'Where it runs', fKann: 'Can do', fAlle: 'All', fText: 'Text', fBild: 'Images', fOff: 'Offline', fOn: 'Online', fLora: 'LoRA', fThink: 'Thinks', fImgIn: 'Reads images', fReset: 'Reset filters',
          grpImg: 'Image providers', fNone: 'No model matches the filters.', fNoEng: 'No engine matches the filters.',
          sPriv: 'Provider and privacy', rStufe: 'Privacy stage', rRegion: 'Region', rZdr: 'No data retention', rFilt: 'Content filter', rHint: 'Note', rCtx: 'Context', ctxTok: '{n} tokens', ja: 'yes', nein: 'no',
          sImg: 'Image request', rLora: 'LoRA', loraJa: 'yes, you can add LoRA links in the dashboard', loraWahr: 'probably (name says LoRA); not confirmed by the app', loraUnb: 'unknown: the app has no schema of this model', loraNein: 'no: the app does not pass LoRA to this way',
          rFields: 'Fields', fWho_du: 'you', fWho_app: 'app', rImgPrice: 'Price per image (1k)', imgPriceUnk: 'unknown for this model', imgPath: 'Endpoint',
          listFest: 'Fixed list of the app. With a key and “Allow online” the provider list is added.', listLive: 'Provider list: {n} image models (of {m}).', listFail: 'Provider list failed: {m}', listUnl: 'Provider list could not be read (unknown format); fixed list shown.',
          lq_endpoint: 'source: LoRA endpoint in the app', lq_name: 'source: name only', lq_none: 'source: not connected in the app',
          loraNeinSchema: 'no: the schema of the provider names no LoRA field', lq_schema: 'source: schema in the provider list', lq_schemaNein: 'source: schema in the provider list',
          bkHead: 'Request JSON builder', bkNew: 'Block', bkEdit: 'Edit block', bkName: 'Name', bkAlle: 'All engines', bkNur: 'Only {e}', bkSave: 'Save', bkCancel: 'Cancel', bkDel: 'Delete', bkFeld: 'Field', bkLeer: 'Empty – no JSON yet', bkOk: 'Valid JSON', bkObj: 'Must be an object { … }', bkFehler: 'Syntax error: {m} (line {z}, column {s})', bkFmt: 'Format', bkClear: 'Clear', bkCopy: 'Copy', bkCopied: 'Copied', bkCopyFail: 'Copy failed', bkErstGueltig: 'Fix the JSON first, then switch blocks or add fields.', bkDa: '“{k}” is already in the JSON.', bkNeedName: 'Give the block a name.', bkNeedJson: 'The block needs valid JSON as an object { … }.', bkNote: 'Your own blocks stay on this device. Nothing is sent and nothing is written into a configuration: copy the result and paste it into the Request JSON.', probeHead: 'Quick test', probeDefault: 'Answer in one sentence: what is the capital of France?', probeGo: 'Test briefly', probeBusy: 'Testing …', probeTime: 'Answer time {s} s (incl. loading the model, if needed)', probeTok: '{n} tokens', probeKeep: 'Keep time as measurement', probeMeas: 'Quick test: {s} s', probeFail: 'Test failed: {m}', probeNote: 'Sends the prompt to the chosen engine. Cloud engines need “Allow online” and a key. Stored: only your prompt, on this device.', sSchema: 'Fields in the provider schema', sFields: 'Accepted schema fields', sReq: 'required', sDef: 'default', rBase: 'Base price (provider list)', listQuelle: 'provider list',
          orPublic: 'Public list of OpenRouter (no key needed to read it).',
          sParam: 'What you can set', pRange: 'Range', pWhere: 'Dashboard: Settings of the chosen engine; request name: {k}',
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
          merken: 'Merken', gemerkt: 'Gemerkt', noteN: 'Bewertung (1–5)',
          fPrice: 'Preis & Schutz', fCheap: 'Günstig / Kostenlos', fPriv: 'Datenschutz', fOpenF: 'Inhaltsfilter offen', fCount: '{n} Modelle zeigen', fCount1: '1 Modell zeigen', fClose: 'Schließen',
          cfLab: 'Inhaltsfilter', cfOffen: 'offen', cfModerat: 'moderat', cfAnbieter: 'Anbieter', cfStreng: 'streng', cfUnb: 'unbekannt', cfLokal: 'Auf dem Gerät gibt es keinen Anbieterfilter; das Modell kann trotzdem selbst ablehnen.', cfNote: 'Je Anbieter, laut Angabe in den Daten des Modellkompass.',
          tPrice: 'Preis', tPriv: 'Datenschutz & Region', tCaps: 'Fähigkeiten & Kontext', free: 'kostenlos', lokalTag: 'lokal', noStore: 'Keine Speicherung', stufeUnb: 'Stufe unbekannt', perImg: 'Bild', ctxK: 'Kontext {n}', tok: 'Token',
          sApi: 'Regler & API-Details', infoI: 'Info', mineHead: 'Meine Notizen', regionUnb: 'Region unbekannt',
          fBtn: 'Filter', fArt: 'Art', fOrt: 'Wo es läuft', fKann: 'Kann', fAlle: 'Alle', fText: 'Text', fBild: 'Bilder', fOff: 'Offline', fOn: 'Online', fLora: 'LoRA', fThink: 'Denkt', fImgIn: 'Liest Bilder', fReset: 'Filter zurücksetzen',
          grpImg: 'Bildanbieter', fNone: 'Kein Modell passt zu den Filtern.', fNoEng: 'Keine Engine passt zu den Filtern.',
          sPriv: 'Anbieter und Datenschutz', rStufe: 'Datenschutzstufe', rRegion: 'Region', rZdr: 'Keine Speicherung', rFilt: 'Inhaltsfilter', rHint: 'Hinweis', rCtx: 'Kontext', ctxTok: '{n} Token', ja: 'ja', nein: 'nein',
          sImg: 'Bild-Anfrage', rLora: 'LoRA', loraJa: 'ja, im Dashboard kannst du LoRA-Links angeben', loraWahr: 'wahrscheinlich (der Name sagt LoRA); von der App nicht bestätigt', loraUnb: 'unbekannt: die App kennt das Schema dieses Modells nicht', loraNein: 'nein: die App reicht auf diesem Weg kein LoRA durch',
          rFields: 'Felder', fWho_du: 'du', fWho_app: 'App', rImgPrice: 'Preis je Bild (1k)', imgPriceUnk: 'für dieses Modell unbekannt', imgPath: 'Endpunkt',
          listFest: 'Feste Liste der App. Mit Schlüssel und „Online erlauben“ kommt die Liste des Anbieters dazu.', listLive: 'Liste des Anbieters: {n} Bildmodelle (von {m}).', listFail: 'Liste des Anbieters fehlgeschlagen: {m}', listUnl: 'Liste des Anbieters nicht lesbar (unbekanntes Format); feste Liste gezeigt.',
          lq_endpoint: 'Beleg: LoRA-Endpunkt in der App', lq_name: 'Beleg: nur der Name', lq_none: 'Beleg: in der App nicht angebunden',
          loraNeinSchema: 'nein: das Schema des Anbieters nennt kein LoRA-Feld', lq_schema: 'Beleg: Schema in der Liste des Anbieters', lq_schemaNein: 'Beleg: Schema in der Liste des Anbieters',
          bkHead: 'Request-JSON-Baukasten', bkNew: 'Baustein', bkEdit: 'Baustein bearbeiten', bkName: 'Name', bkAlle: 'Alle Engines', bkNur: 'Nur {e}', bkSave: 'Speichern', bkCancel: 'Abbrechen', bkDel: 'Löschen', bkFeld: 'Feld', bkLeer: 'Leer – noch kein JSON', bkOk: 'Gültiges JSON', bkObj: 'Muss ein Objekt { … } sein', bkFehler: 'Syntaxfehler: {m} (Zeile {z}, Spalte {s})', bkFmt: 'Formatieren', bkClear: 'Leeren', bkCopy: 'Kopieren', bkCopied: 'Kopiert', bkCopyFail: 'Kopieren fehlgeschlagen', bkErstGueltig: 'Erst das JSON reparieren, dann Bausteine wechseln oder Felder ergänzen.', bkDa: '„{k}“ steht schon im JSON.', bkNeedName: 'Gib dem Baustein einen Namen.', bkNeedJson: 'Der Baustein braucht gültiges JSON als Objekt { … }.', bkNote: 'Deine Bausteine bleiben auf diesem Gerät. Nichts wird gesendet und nichts in eine Konfiguration geschrieben: Ergebnis kopieren und ins Request-JSON einfügen.', probeHead: 'Kurz testen', probeDefault: 'Antworte in einem Satz: Was ist die Hauptstadt von Frankreich?', probeGo: 'Kurz testen', probeBusy: 'Teste …', probeTime: 'Antwortzeit {s} s (bei Bedarf inkl. Laden des Modells)', probeTok: '{n} Token', probeKeep: 'Zeit als Messwert merken', probeMeas: 'Kurztest: {s} s', probeFail: 'Test fehlgeschlagen: {m}', probeNote: 'Schickt den Prompt an die gewählte Engine. Cloud-Engines brauchen „Online erlauben“ und einen Schlüssel. Gespeichert wird nur dein Prompt, auf diesem Gerät.', sSchema: 'Felder im Schema des Anbieters', sFields: 'Akzeptierte Schema-Felder', sReq: 'Pflicht', sDef: 'Standard', rBase: 'Grundpreis (Liste des Anbieters)', listQuelle: 'Liste des Anbieters',
          orPublic: 'Öffentliche Liste von OpenRouter (zum Lesen ist kein Schlüssel nötig).',
          sParam: 'Was du einstellen kannst', pRange: 'Bereich', pWhere: 'Dashboard: Regler der gewählten Engine; Name in der Anfrage: {k}',
          src: 'Quelle', bel: 'belegt', dritt: 'Drittquelle', ver: 'vermutet', unb: 'unbekannt', gem: 'gemessen', code: 'aus dem Code' },
};
const t = (k, v) => Heinz.t(D, k, v);
const esc = (s) => Heinz.esc(s);
const STATUS = { belegt: 'bel', drittquelle: 'dritt', vermutet: 'ver', unbekannt: 'unb', gemessen: 'gem', code: 'code' };
const stat = (s) => (s && STATUS[String(s).split(' ')[0]]) ? t(STATUS[String(s).split(' ')[0]]) : (s || '');


const SLOTS = ['a', 'b'];
// own notes and measurements per model (page-own key, this device only)
// eigene Angaben: gemeinsamer Speicher mit dem Modellkompass (lib/shared/modellnotizen.js), je Engine und Modell
const nkey = (eng, model) => modellKey(eng, model);
function aktionenHtml(model, eng) {
    const k = nkey(eng, model), n = alleMeine()[k] || {};
    return '<div class="m-mrow"><button type="button" class="pill m-merk' + (n.gemerkt ? ' on' : '') + '" data-k="' + esc(k) + '" aria-pressed="' + (n.gemerkt ? 'true' : 'false') + '">' + (n.gemerkt ? '★ ' : '☆ ') + esc(t(n.gemerkt ? 'gemerkt' : 'merken')) + '</button>'
        + '<label class="m-rate' + (n.note ? ' on' : '') + '">' + esc(t('noteN')) + '<select class="sel m-note-sel" data-k="' + esc(k) + '"><option value="">–</option>' + [1, 2, 3, 4, 5].map((x) => '<option value="' + x + '"' + (n.note === x ? ' selected' : '') + '>' + x + '</option>').join('') + '</select></label></div>';
}
function meineHtml(b, eng) {
    const k = nkey(eng, b.model), n = alleMeine()[k] || {};
    const ms = (n.meas || []).map((m, i) => '<div class="m-meas"><span>' + esc(m.text) + ' <span class="m-src">' + esc(m.date || '') + ' · ' + esc(t('mMeasured')) + '</span></span><button type="button" class="m-del" data-k="' + esc(k) + '" data-i="' + i + '" aria-label="' + esc(t('mDel')) + '">×</button></div>').join('') || '<span class="m-src">' + esc(t('mNone')) + '</span>';
    return ''
        + '<textarea class="m-note-in" data-k="' + esc(k) + '" rows="2" placeholder="' + esc(t('mNotePh')) + '">' + esc(n.text || '') + '</textarea>'
        + '<div class="m-lab">' + esc(t('mMeas')) + '</div>' + ms
        + '<div class="m-addrow"><input class="m-meas-in" data-k="' + esc(k) + '" type="text" placeholder="' + esc(t('mPh')) + '"><button type="button" class="m-add" data-k="' + esc(k) + '">' + esc(t('mAdd')) + '</button></div>'
        + '<div class="m-src">' + esc(t('mStore')) + '</div>';
}
const slot = { a: { eng: 'ollama', model: '', liste: null, hinweis: '' }, b: { eng: 'ollama', model: '', liste: null, hinweis: '' } };
let daten = null, kd = null, enr = null, vergleich = false;
const cache = {};
// Filter (nur diese Seite, dieses Gerät): Art, Ort, Fähigkeiten
const FK = 'heinz_models_filter';
const FILTER0 = { art: 'alle', ort: 'alle', kann: [] };
let filt = (() => { try { const v = JSON.parse(localStorage.getItem(FK) || 'null'); return v && typeof v === 'object' ? Object.assign({}, FILTER0, v, { kann: Array.isArray(v.kann) ? v.kann : [] }) : Object.assign({}, FILTER0); } catch (e) { return Object.assign({}, FILTER0); } })();
const filtSpeichern = () => { try { localStorage.setItem(FK, JSON.stringify(filt)); } catch (e) { /* storage unavailable */ } };
let filtOffen = false;
const orRoh = {};   // OpenRouter ohne Schlüssel: Angaben aus der öffentlichen Liste, 'openrouter|id' -> Roh-Angaben
const bildDet = {};   // je Bildanbieter: Angaben aus dessen Liste (Schema, Grundpreis), id -> Detail
const bildAnbieter = () => PV.imageProviders();
const istBildAnbieter = (id) => bildAnbieter().some((x) => x.id === id);
const prov = (id) => bildAnbieter().find((x) => x.id === id) || PV.get(id);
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
function loraHtml(l) {
    const k = l.quelle === 'schemaNein' ? 'loraNeinSchema' : { ja: 'loraJa', wahrscheinlich: 'loraWahr', unbekannt: 'loraUnb', nein: 'loraNein' }[l.wert];
    return '<span class="m-st ' + (l.wert === 'ja' ? 'on' : l.wert === 'nein' ? 'off' : 'unknown') + '">' + esc(t(l.wert === 'ja' ? 'ja' : l.wert === 'nein' ? 'nein' : 'st_unknown')) + '</span>' + esc(t(k))
        + (l.quelle ? ' <span class="m-src">' + esc(t('lq_' + l.quelle)) + '</span>' : '');
}
// Erklärung und Bereich je Wert aus den Daten des Modellkompass (dort gepflegt, hier nur gelesen)
// Erklärtexte stehen hinter einem i (Tipp öffnet sie); der Bereich bleibt sichtbar
function iHint(txt) { return txt ? '<button type="button" class="m-ib" data-hint aria-label="' + esc(t('infoI')) + '">i</button><div class="m-hint" hidden>' + esc(txt) + '</div>' : ''; }
function paramHilfe(key, hint) {
    const x = kd && kd.parameter && kd.parameter[key];
    const txt = [hint, x ? Heinz.pick(x) : ''].filter(Boolean).join('\n\n'), r = x && x.bereich ? Heinz.pick(x.bereich) : '';
    return iHint(txt) + (r ? '<div class="m-src">' + esc(t('pRange')) + ': ' + esc(r) + '</div>' : '');
}
// Anbieter und Datenschutz (Tabelle „vermittler“ des Modellkompass; Hinweis und Quelle stehen dort)
function privHtml(eng) {
    const v = kd && kd.vermittler && kd.vermittler[eng];
    if (!v) return null;
    const stufe = kd.stufen && kd.stufen[String(v.stufe)] ? Heinz.pick(kd.stufen[String(v.stufe)]) : v.stufe === null || v.stufe === undefined ? t('unknown') : String(v.stufe);
    const ja = (x) => (x === 'ja' ? t('ja') : x === 'nein' ? t('nein') : t('unknown'));
    const rows = [
        { k: 'pv1', label: t('rStufe'), html: '<b>' + esc(stufe) + '</b>' },
        { k: 'pv2', label: t('rRegion'), html: esc(v.region || '–') },
        { k: 'pv3', label: t('rZdr'), html: esc(ja(v.zdr)) },
        { k: 'pv4', label: t('rFilt'), html: esc(v.inhaltsfilter === 'ja' ? t('ja') : v.inhaltsfilter === 'nein' ? t('nein') : t('unknown')) },
    ];
    if (v.hinweis) rows.push({ k: 'pv5', label: t('rHint'), html: esc(Heinz.pick(v.hinweis)) });
    if (v.quelle) rows.push({ k: 'pv6', label: t('src'), html: '<span class="m-src">' + esc(v.quelle + (v.stand ? ' (' + v.stand + ')' : '')) + '</span>' });
    return rows;
}
// eine Zeile des Anfrage-Schemas aus der Liste des Anbieters: Typ, Pflicht, Standard, Bereich, Auswahl, Beschreibung
function schemaZeile(x) {
    const teile = [x.type, x.required ? t('sReq') : '', x.def !== null && x.def !== undefined && typeof x.def !== 'object' ? t('sDef') + ' ' + x.def : '', x.min !== null || x.max !== null ? (x.min !== null ? x.min : '') + '…' + (x.max !== null ? x.max : '') : '', x.enum ? x.enum.join(' | ') : ''].filter(Boolean);
    return '<span class="m-src">' + esc(teile.join(' · ')) + '</span>' + iHint(x.desc);
}
// Blatt eines Bildmodells eines Bildanbieters (kein Chat-Blatt: andere Werte, eigene Anfrage)
function bildBlatt(eng, model) {
    const p = prov(eng), det = (bildDet[eng] || {})[model], l = loraInfo(p, model, det), felder = ((kd && kd.requestJson && kd.requestJson.formate && kd.requestJson.formate.bild) || {}).felder || [];
    const pfad = PV.wavespeedPath ? PV.wavespeedPath(model) : '';
    const preis = PV.imagePrice(eng, model, { resolution: '1k' });
    const out = [
        { id: 'cap', title: t('sCap'), rows: [
            { k: 'in', label: t('rIn'), html: '<span class="m-k">text</span>' }, { k: 'out', label: t('rOut'), html: '<span class="m-k">image</span>' },
            { k: 'call', label: t('rCall'), html: pfad ? '<span class="m-k">POST /' + esc(pfad) + '</span>' : '–' },
            { k: 'lora', label: t('rLora'), html: loraHtml(l) } ] },
        { id: 'price', title: t('sPrice'), rows: [{ k: 'pr', label: t('rImgPrice'), html: preis ? '<b>' + esc('$' + preis.usd.toFixed(3)) + '</b> <span class="m-src">' + esc(preis.stand) + '</span>' : esc(t('imgPriceUnk')) }] },
        { id: 'img', title: t('sImg'), rows: felder.map((f, i) => ({ k: 'f' + i, label: f.k, html: '<span class="m-st ' + (f.wer === 'du' ? 'on' : 'fixed') + '">' + esc(t('fWho_' + f.wer)) + '</span>' + esc(Heinz.pick(f)) })) },
    ];
    if (det && det.price !== null && det.price !== undefined) out[1].rows.push({ k: 'bp', label: t('rBase'), html: '<b>' + esc('$' + Number(det.price).toFixed(3)) + '</b> <span class="m-src">' + esc(t('listQuelle')) + '</span>' });
    if (det && det.params && det.params.length) {
        out.splice(3, 0, { id: 'schema', title: t('sSchema'), rows: [{ k: 'sfl', label: t('sFields'), html: det.params.map((x) => '<code class="m-fld">' + esc(x.k) + '</code>').join(' ') }].concat(det.params.map((x, i) => ({ k: 's' + i, label: x.k, html: schemaZeile(x) }))) });
    }
    const pv = privHtml(eng);
    if (pv) out.push({ id: 'priv', title: t('sPriv'), rows: pv });
    out.push({ id: 'mine', title: t('sMine'), rows: [{ k: 'mine', label: '', html: meineHtml({ model }, eng) }] });
    return { model, engineName: p.name, bild: true, marken: ['imgOut'].concat(l.wert === 'ja' || l.wert === 'wahrscheinlich' ? ['lora'] : []), secs: out };
}
// one model -> sections with rows {k (merge key), label, html}
function abschnitte(b, eng) {
    const m = aufnahme(b.medien);
    const cap = [{ k: 'in', label: t('rIn'), html: m.in }, { k: 'out', label: t('rOut'), html: m.out }, { k: 'call', label: t('rCall'), html: m.call }];
    if (b.medien && b.medien.excluded) cap.push({ k: 'ex', label: '', html: '<span class="m-warn">' + esc(t('excluded')) + '</span>' });
    const set = b.params.map((p) => {
        const hint = p.hint ? Heinz.pick(p.hint) : '';
        return { k: 'p:' + p.key, label: Heinz.pick(p.label), html: '<span class="m-st ' + esc(p.state) + '">' + esc(t('st_' + p.state)) + '</span>'
            + (p.recommended !== undefined ? '<b>' + esc(String(p.recommended)) + '</b> ' : '') + '<span class="m-src">' + esc(stat(p.status)) + '</span>' + paramHilfe(p.key, hint) };
    }).filter((r) => r.k !== 'p:thinking');   // Denken steht einmal, in der Zeile unten (nicht zusätzlich als Regler)
    const life = [];
    if (b.umleitung) life.push({ k: 'rr', label: t('rReroute'), html: esc(t('reroute_', { d: b.umleitung.from, to: b.umleitung.to })) });
    if (b.abkuendigung) life.push({ k: 'rt', label: t('rRetire'), html: esc(t('retire_', { d: b.abkuendigung.shutdown, to: b.abkuendigung.replacement })) + ' <span class="m-src">' + esc(stat(b.abkuendigung.status)) + '</span>' });
    const ctx = rohText(PV, prov(eng), b.model).ctx;
    if (ctx) cap.push({ k: 'ctx', label: t('rCtx'), html: esc(t('ctxTok', { n: Number(ctx).toLocaleString(Heinz.lang === 'de' ? 'de-DE' : 'en-US') })) });
    if (b.medien && b.medien.out && b.medien.out.indexOf('image') >= 0) cap.push({ k: 'lora', label: t('rLora'), html: loraHtml(loraInfo(prov(eng), b.model, (bildDet[eng] || {})[b.model])) });
    const out = [
        { id: 'cap', title: t('sCap'), rows: cap },
        { id: 'set', title: t('sSet'), rows: set.concat([{ k: 'th', label: t('sThink'), html: denkenText(b) }, { k: 'js', label: t('rJson'), html: jsonText(b) }]) },
        { id: 'price', title: t('sPrice'), rows: [{ k: 'pr', label: t('rPrice'), html: preisHtml(b) }] },
    ];
    if (life.length) out.push({ id: 'life', title: t('sLife'), rows: life });
    const pv = privHtml(eng);
    if (pv) out.push({ id: 'priv', title: t('sPriv'), rows: pv });
    out.push({ id: 'src', title: t('sRule'), rows: [
        { k: 'en', label: t('rEngine'), html: esc(b.engineName) },
        { k: 'ru', label: t('rRule'), html: b.regel ? esc(b.regel.id) + ' <span class="m-src">' + esc(stat(b.regel.status)) + '</span>' : esc(t('noRule')) },
    ] });
    out.push({ id: 'mine', title: t('sMine'), rows: [{ k: 'mine', label: '', html: meineHtml(b, eng) }] });
    return out;
}
// ---------- Steckbrief: Inhaltsfilter, Preis, Datenschutz, Fähigkeiten auf einen Blick ----------
const GUENSTIG_TEXT = { in: 0.3, out: 1.5 }, GUENSTIG_BILD = 0.03;   // Schwellen für „günstig“ (USD je Mio. Token bzw. je Bild)
function engInfo(eng) {
    const p = prov(eng), v = kd && kd.vermittler && kd.vermittler[eng], lokal = !!p && !istOnline(p);
    const stufe = v && typeof v.stufe === 'number' ? v.stufe : (lokal ? 0 : null);
    const filter = lokal ? 'offen' : v && v.inhaltsfilter === 'ja' ? 'streng' : v && v.inhaltsfilter === 'nein' ? 'offen' : 'unbekannt';
    return { lokal, stufe, filter, region: (v && v.region) || '', zdr: v ? v.zdr : (lokal ? 'ja' : 'unbekannt') };
}
// Inhaltsfilter eines Modells: Fremdquelle (UGI, in der Anreicherung) vor der Angabe des Anbieters
function zensurFuer(eng, id) {
    const z = zensurVon(finde(enr, id)), e = engInfo(eng);
    return z ? { wert: z.wert, quelle: z.quelle + (z.w10 !== null ? ' ' + z.w10 + '/10' : '') } : { wert: e.filter === 'offen' ? 'offen' : e.filter === 'streng' ? 'streng' : 'unbekannt', quelle: e.lokal ? '' : (e.filter === 'unbekannt' ? '' : t('cfAnbieter')) };
}
const ZT = { offen: 'cfOffen', moderat: 'cfModerat', streng: 'cfStreng', unbekannt: 'cfUnb' };
function eignungsTags(b) {
    const x = finde(enr, b.model), anw = (kd && kd.anwendungen) || [];
    return anw.map((a) => ({ a, e: eignungVon(x, a.id) })).filter((r) => r.e && r.e.score >= 70).sort((p, q) => q.e.score - p.e.score).slice(0, 3)
        .map((r) => '<span class="m-tag m-tag-g">' + esc(Heinz.pick(r.a.label) + ' · ' + r.e.quelle + ' ' + Math.round(r.e.score)) + '</span>').join('');
}
function preisInfo(b, eng, id) {
    const lokal = engInfo(eng).lokal;
    if (lokal) return { cls: 'ok', text: t('free') + ' · ' + t('lokalTag'), gunstig: true };
    if (/:free$/.test(id)) return { cls: 'ok', text: t('free'), gunstig: true };
    if (b && b.bild) { const pr = PV.imagePrice(eng, id, { resolution: '1k' }); if (pr) return { cls: pr.usd <= GUENSTIG_BILD ? 'ok' : '', text: '$' + pr.usd.toFixed(3) + ' / ' + t('perImg'), gunstig: pr.usd <= GUENSTIG_BILD }; }
    else if (b && b.preis) {
        const tx = preisText(b.preis, Heinz.lang), u = b.preis.usd || {};
        if (tx) { const g = u.in !== undefined && u.out !== undefined && u.in <= GUENSTIG_TEXT.in && u.out <= GUENSTIG_TEXT.out; return { cls: g ? 'ok' : '', text: tx, gunstig: g }; }
    }
    return { cls: 'unk', text: t('unknown'), gunstig: false };
}
function ctxKurz(n) { n = Number(n); if (!n) return ''; if (n >= 1e6) return (Math.round(n / 1e5) / 10).toString().replace(/\.0$/, '') + 'M'; return n >= 1000 ? Math.round(n / 1000) + 'k' : String(n); }
const MARKE_TXT = (m) => t(m === 'excluded' ? 'excludedTag' : m === 'lora' ? 'fLora' : m);
function steckbrief(b, eng) {
    const e = engInfo(eng), pi = preisInfo(b, eng, b.model);
    const zf = zensurFuer(eng, b.model), cfCls = { offen: 'ok', moderat: '', streng: 'bad', unbekannt: 'unk' }[zf.wert];
    const cf = '<span class="m-sb-v ' + cfCls + '">' + esc(t(ZT[zf.wert]) + (zf.quelle ? ' · ' + zf.quelle : '')) + '</span>' + (e.lokal && zf.wert === 'offen' ? '<span class="m-src">' + esc(t('cfLokal')) + '</span>' : '');
    const stufeTxt = e.stufe === null ? t('stufeUnb') : (kd && kd.stufen && kd.stufen[String(e.stufe)] ? Heinz.pick(kd.stufen[String(e.stufe)]) : String(e.stufe));
    const pcls = e.stufe === null ? 'unk' : e.stufe <= 1 ? 'ok' : e.stufe >= 3 ? 'bad' : '';
    const priv = '<span class="m-sb-v ' + pcls + '">' + esc(stufeTxt) + '</span><span class="m-src">' + esc(e.region || (e.lokal ? t('lokalTag') : t('regionUnb'))) + '</span>' + (e.zdr === 'ja' ? '<span class="m-tag m-tag-ok">' + esc(t('noStore')) + '</span>' : '');
    const ctx = b.bild ? '' : rohText(PV, prov(eng), b.model).ctx;
    const ms = (b.bild ? b.marken : marken(b)).slice(), bad = { excluded: 1, retire: 1 };
    if (!b.bild && b.denkenListe && ms.indexOf('think') < 0) ms.push('think');
    const tags = ms.map((m) => '<span class="m-tag ' + (bad[m] ? 'm-tag-w' : 'm-tag-g') + '">' + esc(MARKE_TXT(m)) + '</span>').join('')
        + eignungsTags(b) + (ctx ? '<span class="m-tag">' + esc(t('ctxK', { n: ctxKurz(ctx) + ' ' + t('tok') })) + '</span>' : '');
    const cell = (lab, body, a) => '<div class="m-sb-c m-a-' + a + '"><small>' + esc(t(lab)) + '</small>' + body + '</div>';
    return '<div class="m-sb">' + cell('cfLab', cf, 'cf') + cell('tPrice', '<span class="m-sb-v ' + pi.cls + '">' + esc(pi.text) + '</span>', 'pr') + cell('tPriv', priv, 'dp') + cell('tCaps', tags || '<span class="m-src">–</span>', 'ca') + '</div>';
}
function blattFuer(sl) {
    if (!sl.model || !daten) return null;
    if (istBildAnbieter(sl.eng)) return bildBlatt(sl.eng, sl.model);
    return blattMitListe(sl.eng, sl.model);
}
// Blatt aus den Regeln der App, ergänzt um das, was die Liste des Anbieters selbst sagt (OpenRouter: Ein-/Ausgabearten, Denken).
// Ohne das gäbe es bei OpenRouter keine Bildmodelle: capabilities.json kennt nur die Medien-Preisliste, nicht die ganze Liste.
function blattMitListe(eng, id) {
    const p = PV.get(eng), b = blatt(daten, { provider: p.id, baseUrl: p.baseUrl, format: p.format, model: id }), roh = orRoh[eng + '|' + id] || rohText(PV, p, id);
    if (roh.in || roh.out) {
        const m = b.medien || { in: null, out: null, call: null, status: null, excluded: false, basis: null }, un = (a, c) => (c ? (a || []).concat(c.filter((x) => (a || []).indexOf(x) < 0)) : a);
        b.medien = Object.assign({}, m, { in: un(m.in, roh.in), out: un(m.out, roh.out) });
    }
    b.denkenListe = roh.denken === true;
    return b;
}
// ---------- Kurz testen: ein kurzer Prompt an das gewählte Textmodell, Antwort und Zeit in der Karte ----------
const PK = 'heinz_models_probe';   // nur diese Seite: eigener Testprompt
const probePrompt = () => { try { const v = localStorage.getItem(PK); if (v) return v; } catch (e) { /* storage unavailable */ } return t('probeDefault'); };
let probe = null;   // { k, busy, text, ms, tokens, err }
function probeHtml(eng, model) {
    const k = nkey(eng, model), p = probe && probe.k === k ? probe : null;
    let o = '<section class="m-tile m-probe"><h4>' + esc(t('probeHead')) + '</h4><textarea id="m-probe-in" class="m-probe-ta" rows="2">' + esc(probePrompt()) + '</textarea>'
        + '<div class="m-addrow"><button type="button" class="m-pbtn" id="m-probe-go"' + (p && p.busy ? ' disabled' : '') + '>' + esc(p && p.busy ? t('probeBusy') : t('probeGo')) + '</button></div>';
    if (p && p.err) o += '<div class="m-src m-err">' + esc(p.err) + '</div>';
    if (p && !p.busy && !p.err && p.text !== undefined) {
        o += '<div class="m-answer">' + esc(p.text || '–') + '</div><div class="m-src">' + esc(t('probeTime', { s: (p.ms / 1000).toFixed(1) })) + (p.tokens ? ' · ' + esc(t('probeTok', { n: p.tokens })) : '') + '</div>'
            + '<div class="m-addrow"><button type="button" class="m-pbtn" id="m-probe-keep">' + esc(t('probeKeep')) + '</button></div>';
    }
    return o + '<div class="m-src">' + esc(t('probeNote')) + '</div></section>';
}
async function probeStart(eng, model) {
    const k = nkey(eng, model), inp = $('m-probe-in');
    const prompt = (inp && inp.value.trim()) || probePrompt();
    probe = { k, busy: true }; tabelle();
    const t0 = performance.now();
    try {
        const r = await PV.chat(eng, { model, messages: [{ role: 'user', content: prompt }], stream: false, options: {}, timeoutMs: 90000 });
        probe = { k, text: String((r && r.text) || '').trim().slice(0, 1200), ms: performance.now() - t0, tokens: r && r.stats && (r.stats.evalCount || r.stats.completionTokens || r.stats.tokens) || 0 };
    } catch (e) { probe = { k, err: t('probeFail', { m: e && e.message ? e.message : String(e) }) }; }
    tabelle();
}
// ---------- Request-JSON-Baukasten: Zusatz-JSON zusammenklicken, prüfen, formatieren, kopieren (lokal; schreibt nirgends in die Chat-Konfiguration) ----------
const BK = 'heinz_models_bausteine';   // nur diese Seite: eigene Bausteine [{ id, name, json, eng }]; die Liste startet leer
const bausteine = () => { try { const l = JSON.parse(localStorage.getItem(BK) || '[]'); return Array.isArray(l) ? l.filter((b) => b && b.id && b.name && b.json) : []; } catch (e) { return []; } };
const bausteineSpeichern = (l) => { try { localStorage.setItem(BK, JSON.stringify(l)); } catch (e) { /* storage unavailable */ } };
const bk = { text: {}, aktiv: {}, edit: null, hinweis: '' };   // Text und eingeschaltete Bausteine je Modell (nur im Speicher)
const bkKey = () => nkey(slot.a.eng, slot.a.model);
function bkFelder(eng, model) {
    const det = (bildDet[eng] || {})[model];
    if (istBildAnbieter(eng) && det && det.params && det.params.length) return felderAus(det.params);
    const fmt = istBildAnbieter(eng) ? 'bild' : (prov(eng) && prov(eng).format) || 'openai';
    const f = (kd && kd.requestJson && kd.requestJson.formate && kd.requestJson.formate[fmt]) || {};
    return felderAus((f.felder || []).map((x) => ({ k: x.k })));
}
function bkStatus(text) {
    const r = pruefe(text);
    if (r.leer) return { cls: 'unk', txt: t('bkLeer') };
    if (r.ok) return { cls: 'ok', txt: t('bkOk') };
    if (r.art === 'kein-objekt') return { cls: 'bad', txt: t('bkObj') };
    return { cls: 'bad', txt: t('bkFehler', { m: r.fehler, z: r.zeile || '?', s: r.spalte || '?' }) };
}
function bkHtml(eng, model) {
    const k = nkey(eng, model), text = bk.text[k] || '', aktiv = bk.aktiv[k] || {}, st = bkStatus(text);
    const chips = bausteine().filter((b) => !b.eng || b.eng === eng).map((b) => '<span class="m-bk-chip' + (aktiv[b.id] ? ' on' : '') + '"><button type="button" class="m-bk-tg" data-bk-tog="' + esc(b.id) + '" aria-pressed="' + (aktiv[b.id] ? 'true' : 'false') + '">' + esc(b.name) + '</button><button type="button" class="m-bk-ed" data-bk-edit="' + esc(b.id) + '" aria-label="' + esc(t('bkEdit')) + '">✎</button></span>').join('');
    let o = '<section class="m-tile m-bk" id="m-bk"><h4>' + esc(t('bkHead')) + '</h4><div class="m-bk-in"><div class="m-bk-chips">' + chips + '<button type="button" class="m-bk-new" id="bk-new">+ ' + esc(t('bkNew')) + '</button></div>';
    if (bk.edit) {
        const e = bk.edit;
        o += '<div class="m-bk-form"><input id="bk-name" class="m-bk-fi" placeholder="' + esc(t('bkName')) + '" value="' + esc(e.name) + '"><textarea id="bk-json" class="m-bk-ta" rows="4" spellcheck="false" placeholder="{ }">' + esc(e.json) + '</textarea>'
            + '<select id="bk-eng" class="m-bk-fi"><option value="">' + esc(t('bkAlle')) + '</option><option value="' + esc(eng) + '"' + (e.eng ? ' selected' : '') + '>' + esc(t('bkNur', { e: (prov(eng) && prov(eng).name) || eng })) + '</option></select>'
            + (e.err ? '<div class="m-bk-st bad">' + esc(e.err) + '</div>' : '')
            + '<div class="m-bk-act"><button type="button" class="m-pbtn" id="bk-save">' + esc(t('bkSave')) + '</button><button type="button" class="m-pbtn" id="bk-cancel">' + esc(t('bkCancel')) + '</button>' + (e.id ? '<button type="button" class="m-pbtn m-bk-del" id="bk-del">' + esc(t('bkDel')) + '</button>' : '') + '</div></div>';
    }
    const fe = bkFelder(eng, model);
    o += '<select id="bk-field" class="m-bk-fi"><option value="">+ ' + esc(t('bkFeld')) + '</option>' + fe.map((f) => '<option value="' + esc(f.k) + '">' + esc(f.k + (f.type ? ' · ' + f.type : '')) + '</option>').join('') + '</select>'
        + '<textarea id="bk-text" class="m-bk-ta" rows="8" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="{ }">' + esc(text) + '</textarea>'
        + '<div id="bk-status" class="m-bk-st ' + st.cls + '">' + esc(bk.hinweis || st.txt) + '</div>'
        + '<div class="m-bk-act"><button type="button" class="m-pbtn" id="bk-fmt">' + esc(t('bkFmt')) + '</button><button type="button" class="m-pbtn" id="bk-clear">' + esc(t('bkClear')) + '</button><button type="button" class="m-pbtn" id="bk-copy">' + esc(t('bkCopy')) + '</button></div>'
        + '<div class="m-src">' + esc(t('bkNote')) + '</div></div></section>';
    bk.hinweis = '';
    return o;
}
function bkAktion(e) {
    const el = (sel) => e.target.closest && e.target.closest(sel);
    const k = bkKey(), text = () => bk.text[k] || '';
    let x;
    if ((x = el('[data-bk-tog]'))) {
        const id = x.getAttribute('data-bk-tog'), b = bausteine().filter((y) => y.id === id)[0], r = pruefe(text()), akt = bk.aktiv[k] = bk.aktiv[k] || {};
        if (!b) return true;
        if (r.fehler) { bk.hinweis = t('bkErstGueltig'); tabelle(); return true; }
        const obj = r.ok ? r.wert : {};
        if (akt[id]) { const neu = entmische(obj, akt[id]); delete akt[id]; bk.text[k] = Object.keys(neu).length ? JSON.stringify(neu, null, 2) : ''; }
        else { const m = mische(obj, JSON.parse(b.json)); akt[id] = m.undo; bk.text[k] = JSON.stringify(m.ergebnis, null, 2); }
        tabelle(); return true;
    }
    if (el('#bk-new')) { bk.edit = { id: '', name: '', json: '', eng: '' }; tabelle(); return true; }
    if ((x = el('[data-bk-edit]'))) { const b = bausteine().filter((y) => y.id === x.getAttribute('data-bk-edit'))[0]; if (b) { bk.edit = { id: b.id, name: b.name, json: JSON.stringify(JSON.parse(b.json), null, 2), eng: b.eng }; tabelle(); } return true; }
    if (el('#bk-cancel')) { bk.edit = null; tabelle(); return true; }
    if (el('#bk-del')) {
        const id = bk.edit.id; bausteineSpeichern(bausteine().filter((y) => y.id !== id));
        Object.keys(bk.aktiv).forEach((m) => { const a = bk.aktiv[m]; if (a && a[id]) { const r = pruefe(bk.text[m]); if (r.ok) { const neu = entmische(r.wert, a[id]); bk.text[m] = Object.keys(neu).length ? JSON.stringify(neu, null, 2) : ''; } delete a[id]; } });
        bk.edit = null; tabelle(); return true;
    }
    if (el('#bk-save')) {
        const e = bk.edit; e.name = $('bk-name').value; e.json = $('bk-json').value; e.eng = $('bk-eng').value;
        const v = pruefeBaustein({ id: e.id || 'b' + Date.now().toString(36), name: e.name, json: e.json, eng: e.eng });
        if (!v.ok) { e.err = v.fehler === 'name' ? t('bkNeedName') : t('bkNeedJson'); tabelle(); return true; }
        const l = bausteine(), i = l.findIndex((y) => y.id === v.ok.id);
        if (i >= 0) l[i] = v.ok; else l.push(v.ok);
        bausteineSpeichern(l); if (i >= 0) Object.keys(bk.aktiv).forEach((m) => { delete (bk.aktiv[m] || {})[v.ok.id]; });   // geänderter Baustein: Zustand „an“ neu beginnen
        bk.edit = null; tabelle(); return true;
    }
    if (el('#bk-fmt')) { const f = formatiere(text()); if (f !== null) { bk.text[k] = f; tabelle(); } return true; }
    if (el('#bk-clear')) { bk.text[k] = ''; bk.aktiv[k] = {}; tabelle(); return true; }
    if (el('#bk-copy')) {
        const btn = $('bk-copy'), val = text(), fertig = () => { btn.textContent = t('bkCopied'); setTimeout(() => { btn.textContent = t('bkCopy'); }, 1500); };
        const alt = () => { const ta = $('bk-text'); ta.focus(); ta.select(); try { document.execCommand('copy'); fertig(); } catch (x2) { btn.textContent = t('bkCopyFail'); } };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(val).then(fertig, alt); else alt();
        return true;
    }
    return false;
}
function bkFeldWahl(sel) {
    const k = bkKey(), name = sel.value; sel.value = ''; if (!name) return;
    const f = bkFelder(slot.a.eng, slot.a.model).filter((y) => y.k === name)[0] || { k: name };
    const r = feldEinfuegen(bk.text[k] || '', name, platzhalter(f.type, f.def));
    if (r.fehler === 'ungueltig') bk.hinweis = t('bkErstGueltig'); else if (r.fehler === 'vorhanden') bk.hinweis = t('bkDa', { k: name }); else bk.text[k] = r.text;
    tabelle();
}
let detOffen = false;
function tabelle() {
    { const d = $('m-det'); if (d) detOffen = d.open; }   // aktuellen Zustand lesen, bevor neu gezeichnet wird (das toggle-Ereignis kommt asynchron)
    const aktiv = vergleich ? SLOTS : ['a'];
    const bl = aktiv.map((k) => blattFuer(slot[k]));
    const host = $('sheet');
    if (!bl[0] && !(vergleich && bl[1])) { host.innerHTML = '<div class="m-empty">' + esc(t('pickModel')) + '</div>'; return; }
    const secs = bl.map((b, i) => (b ? (b.bild ? b.secs : abschnitte(b, slot[aktiv[i]].eng)) : []));
    const cols = aktiv.length;
    let h = '<div class="m-cols c' + cols + ' m-names">' + bl.map((b, i) => '<div class="m-name"><small>' + (cols > 1 ? (i ? 'Y' : 'X') + ' · ' : '') + esc(b ? b.engineName : '') + '</small><b>' + esc(b ? b.model : '–') + '</b>'
        + (b ? aktionenHtml(b.model, slot[aktiv[i]].eng) : '') + '</div>').join('') + '</div>';
    h += '<div class="m-cols c' + cols + ' m-sbs">' + bl.map((b, i) => '<div>' + (b ? steckbrief(b, slot[aktiv[i]].eng) : '') + '</div>').join('') + '</div>';
    const ids = [];
    secs.forEach((ss) => ss.forEach((x) => { if (ids.indexOf(x.id) < 0) ids.push(x.id); }));
    const tile = (id) => {
        const per = secs.map((ss) => ss.find((x) => x.id === id));
        const keys = [], labels = {};
        per.forEach((x) => { if (x) x.rows.forEach((r) => { if (keys.indexOf(r.k) < 0) keys.push(r.k); if (r.label && !labels[r.k]) labels[r.k] = r.label; }); });
        let o = '<section class="m-tile m-' + id + '"><h4>' + esc(id === 'mine' ? t('mineHead') : per.find(Boolean).title) + '</h4>';
        keys.forEach((k) => {
            o += '<div class="m-row">' + (labels[k] ? '<div class="m-lab">' + esc(labels[k]) + '</div>' : '') + '<div class="m-cols c' + cols + '">'
                + per.map((x) => { const r = x && x.rows.find((q) => q.k === k); return '<div class="m-cell">' + (r ? r.html : '<span class="m-src">–</span>') + '</div>'; }).join('') + '</div></div>';
        });
        return o + '</section>';
    };
    if (!vergleich && bl[0] && !bl[0].bild && !istBildAnbieter(slot.a.eng) && slot.a.model) h += probeHtml(slot.a.eng, slot.a.model);
    if (ids.indexOf('mine') >= 0) h += tile('mine');
    if (ids.indexOf('life') >= 0) h += tile('life');
    const rest = ids.filter((x) => x !== 'mine' && x !== 'life');
    h += '<details class="m-det" id="m-det"' + (detOffen ? ' open' : '') + '><summary>' + esc(t('sApi')) + '</summary>' + rest.map(tile).join('') + '</details>';
    if (!vergleich && slot.a.model) h += bkHtml(slot.a.eng, slot.a.model);
    host.innerHTML = h;
}
// ---------- Filter: Engines und Modelle nach Art, Ort und Fähigkeit ----------
function engineListe() {
    const chat = PV.list().map((p) => ({ p, grp: istOnline(p) ? 'on' : 'off' }));
    const bild = bildAnbieter().map((p) => ({ p, grp: 'img' }));
    let l = filt.art === 'text' ? chat : filt.art === 'bild' ? chat.filter((x) => x.grp === 'on').concat(bild) : chat.concat(bild);
    if (filt.ort === 'offline') l = l.filter((x) => x.grp === 'off');
    if (filt.ort === 'online') l = l.filter((x) => x.grp !== 'off');
    if (filt.kann.indexOf('lora') >= 0) l = l.filter((x) => x.grp === 'img');
    if (filt.kann.indexOf('privat') >= 0) l = l.filter((x) => { const i = engInfo(x.p.id); return i.stufe !== null && i.stufe <= 2; });   // Stufe 0 bis 2: kein Training mit Eingaben
    if (filt.kann.indexOf('offen') >= 0) l = l.filter((x) => engInfo(x.p.id).filter !== 'streng');
    return l;
}
const markenCache = {};
function markenVon(eng, id) {
    const k = eng + '|' + id;
    if (!markenCache[k]) {
        const b = blattMitListe(eng, id), m = marken(b);
        if (b.denkenListe && m.indexOf('think') < 0) m.push('think');
        if (preisInfo(b, eng, id).gunstig) m.push('cheap');
        markenCache[k] = m;
    }
    return markenCache[k];
}
const KANN = ['lora', 'think', 'imgIn'];
function sichtbar(sl) {
    let ids = sl.liste || [];
    const k = filt.kann, caps = k.filter((x) => KANN.indexOf(x) >= 0), guenstig = k.indexOf('cheap') >= 0;
    const nurOffen = k.indexOf('offen') >= 0;
    if (istBildAnbieter(sl.eng)) {
        if (k.indexOf('think') >= 0 || k.indexOf('imgIn') >= 0) return [];
        let r = nurOffen ? ids.filter((id) => zensurFuer(sl.eng, id).wert === 'offen') : ids;
        if (k.indexOf('lora') >= 0) r = r.filter((id) => { const w = loraInfo(prov(sl.eng), id, (bildDet[sl.eng] || {})[id]).wert; return w === 'ja' || w === 'wahrscheinlich'; });
        if (guenstig) r = r.filter((id) => preisInfo({ bild: true }, sl.eng, id).gunstig);
        return r;
    }
    if (k.indexOf('lora') >= 0) return [];
    if (nurOffen) ids = ids.filter((id) => zensurFuer(sl.eng, id).wert === 'offen');
    if (nurOffen && !caps.length && !guenstig && filt.art === 'alle') return ids;
    if (filt.art === 'alle' && !caps.length && !guenstig) return ids;
    if (!daten) return ids;
    return ids.filter((id) => {
        const m = markenVon(sl.eng, id), bild = m.indexOf('imgOut') >= 0;
        if (filt.art === 'bild' && !bild) return false;
        if (filt.art === 'text' && bild) return false;
        if (guenstig && m.indexOf('cheap') < 0) return false;
        return caps.every((x) => m.indexOf(x === 'think' ? 'think' : 'imgIn') >= 0);
    });
}
const filtAnzahl = () => (filt.art !== 'alle' ? 1 : 0) + (filt.ort !== 'alle' ? 1 : 0) + filt.kann.length;
function zeichneFilter() {
    const n = filtAnzahl();
    $('fbtn').innerHTML = esc(t('fBtn')) + (n ? '<span class="cnt">' + n + '</span>' : '');
    $('fbtn').classList.toggle('acc', filtOffen || n > 0);
    $('fbtn').setAttribute('aria-expanded', filtOffen ? 'true' : 'false');
    zeichneFilterSheet();
}
// Filter als Bottom-Sheet: Gruppen im 2-Spalten-Raster, fester Fuß mit Live-Trefferzahl und Zurücksetzen
function zeichneFilterSheet() {
    const sh = $('m-fsheet'); if (!sh) return;
    const one = (key, opts) => '<div class="m-fgrid" data-f="' + key + '">' + opts.map((o) => '<button type="button" data-v="' + o[0] + '" class="m-chip' + (filt[key] === o[0] ? ' on' : '') + '">' + esc(t(o[1])) + '</button>').join('') + '</div>';
    const multi = (opts) => '<div class="m-fgrid">' + opts.map((c) => '<button type="button" data-kann="' + c[0] + '" class="m-chip' + (filt.kann.indexOf(c[0]) >= 0 ? ' on' : '') + '">' + esc(t(c[1])) + '</button>').join('') + '</div>';
    const grp = (label, body) => '<div class="m-fg"><div class="m-fl">' + esc(t(label)) + '</div>' + body + '</div>';
    const n = filtAnzahl(), treffer = sichtbar(slot.a).length;
    sh.innerHTML = '<div class="grab"></div><div class="bs-h"><h3>' + esc(t('fBtn')) + '</h3><button type="button" class="m-x" data-szu aria-label="' + esc(t('fClose')) + '">×</button></div><div class="bs-b">'
        + grp('fArt', one('art', [['alle', 'fAlle'], ['text', 'fText'], ['bild', 'fBild']]))
        + grp('fOrt', one('ort', [['alle', 'fAlle'], ['offline', 'fOff'], ['online', 'fOn']]))
        + grp('fKann', multi([['lora', 'fLora'], ['think', 'fThink'], ['imgIn', 'fImgIn']]))
        + grp('fPrice', multi([['cheap', 'fCheap'], ['privat', 'fPriv'], ['offen', 'fOpenF']]))
        + '<p class="m-src m-fnote">' + esc(t('cfNote')) + '</p></div>'
        + '<div class="bs-f"><button type="button" class="m-zeig" data-szu>' + esc(treffer === 1 ? t('fCount1') : t('fCount', { n: treffer })) + '</button>'
        + (n ? '<button type="button" class="m-resetb" data-reset="1">' + esc(t('fReset')) + '</button>' : '') + '</div>';
}
function filterAnwenden() {
    filtSpeichern();
    const el = engineListe();
    SLOTS.forEach((k) => {
        if (el.length && !el.some((x) => x.p.id === slot[k].eng)) { slot[k].eng = el[0].p.id; if (k === 'a') { delArm = false; verwMsg = ''; } if (k === 'a' || vergleich) lade(k); }
    });
    zeichne();
}
function zeichneKopf() {
    const el = engineListe();
    const opt = (list, sel) => list.map((x) => '<option value="' + esc(x.p.id) + '"' + (x.p.id === sel ? ' selected' : '') + '>' + esc(x.p.name) + '</option>').join('');
    const grpHtml = (g, label, sel) => { const l = el.filter((x) => x.grp === g); return l.length ? '<optgroup label="' + esc(t(label)) + '">' + opt(l, sel) + '</optgroup>' : ''; };
    SLOTS.forEach((k) => {
        const sl = slot[k], ms = sichtbar(sl);
        if (ms.length && ms.indexOf(sl.model) < 0) sl.model = ms[0];
        if (!ms.length && sl.liste && sl.liste.length) sl.model = '';
        $('eng-' + k).innerHTML = grpHtml('off', 'grpOff', sl.eng) + grpHtml('on', 'grpOn', sl.eng) + grpHtml('img', 'grpImg', sl.eng) + (el.length ? '' : '<option value="">' + esc(t('fNoEng')) + '</option>');
        $('mod-' + k).innerHTML = (ms.length ? '' : '<option value="">' + esc(sl.liste === null ? t('loading') : (sl.liste && sl.liste.length ? t('fNone') : t('pickModel'))) + '</option>')
            + ms.map((id) => '<option value="' + esc(id) + '"' + (id === sl.model ? ' selected' : '') + '>' + esc(id) + '</option>').join('');
    });
    zeichneFilter();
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
    const sl = slot[k], p = prov(sl.eng);
    sl.liste = null; sl.hinweis = ''; sl.model = ''; Object.keys(markenCache).forEach((x) => { if (x.indexOf(sl.eng + '|') === 0) delete markenCache[x]; }); zeichne();
    if (!daten) return;
    if (istBildAnbieter(sl.eng)) {
        const r = await bildModelle(PV, p, PV.onlineAllowed());
        bildDet[sl.eng] = r.details || {}; sl.liste = r.ids; sl.model = r.ids[0] || '';
        sl.hinweis = r.quelle === 'live' ? t('listLive', { n: r.anzahl, m: r.gesamt }) : r.quelle === 'fehler' ? t('listFail', { m: r.fehler }) : r.quelle === 'unlesbar' ? t('listUnl') : t('listFest');
        zeichne(); return;
    }
    const live = !p.needsKey || (PV.onlineAllowed() && PV.getKey(p.id));
    if (!live) {
        if (p.format === 'gemini' || String(p.baseUrl).indexOf('generativelanguage.googleapis.com') >= 0) { sl.hinweis = t('catalog'); sl.liste = katalog(daten).map((x) => x.id); }
        else if (p.id === 'openrouter' && PV.onlineAllowed()) {
            // Die Modellliste von OpenRouter ist öffentlich (kein Schlüssel nötig); nur mit „Online erlauben“, wie im Modellkompass
            try {
                const r = await fetch(p.baseUrl + '/models'); if (!r.ok) throw new Error('HTTP ' + r.status);
                const d = await r.json(), l = (d.data || []).filter((m) => m && m.id);
                l.forEach((m) => { orRoh['openrouter|' + m.id] = Object.assign({ v: 'openrouter', id: m.id }, orFelder(m, m.id)); });
                sl.liste = l.map((m) => m.id); sl.hinweis = t('orPublic');
            } catch (e) { sl.liste = []; sl.hinweis = t('fail', { m: e && e.message ? e.message : String(e) }); }
        } else { sl.hinweis = t('needKey'); sl.liste = []; }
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
    const teile = (k) => { const i = k.indexOf('|'); return [k.slice(0, i), k.slice(i + 1)]; };
    sheet.addEventListener('change', (e) => {
        const ta = e.target.closest && e.target.closest('.m-note-in'), sel = e.target.closest && e.target.closest('.m-note-sel');
        if (ta) { const [v, id] = teile(ta.getAttribute('data-k')); setzeMeine(v, id, { text: ta.value }); }
        else if (sel) { const [v, id] = teile(sel.getAttribute('data-k')); setzeMeine(v, id, { note: sel.value === '' ? 0 : Number(sel.value) }); }
    });
    sheet.addEventListener('input', (e) => {
        if (e.target && e.target.id === 'bk-text') { bk.text[bkKey()] = e.target.value; const st = bkStatus(e.target.value), el = $('bk-status'); if (el) { el.className = 'm-bk-st ' + st.cls; el.textContent = st.txt; } return; } if (e.target && e.target.id === 'm-probe-in') { try { localStorage.setItem(PK, e.target.value); } catch (x) { /* storage unavailable */ } } });
    sheet.addEventListener('change', (e) => { if (e.target && e.target.id === 'bk-field') bkFeldWahl(e.target); });
    sheet.addEventListener('toggle', (e) => { if (e.target && e.target.id === 'm-det') detOffen = e.target.open; }, true);
    sheet.addEventListener('click', (e) => {
        const ib = e.target.closest && e.target.closest('[data-hint]');
        if (ib) { const h = ib.parentNode.querySelector('.m-hint'); if (h) { h.hidden = !h.hidden; ib.classList.toggle('on', !h.hidden); } return; }
        if (bkAktion(e)) return;
        if (e.target.closest && e.target.closest('#m-probe-go')) { probeStart(slot.a.eng, slot.a.model); return; }
        if (e.target.closest && e.target.closest('#m-probe-keep') && probe && probe.k === nkey(slot.a.eng, slot.a.model)) {
            const k = probe.k, [v, id] = teile(k), meas = ((alleMeine()[k] || {}).meas || []).slice();
            meas.push({ text: t('probeMeas', { s: (probe.ms / 1000).toFixed(1) }), date: new Date().toISOString().slice(0, 10) }); setzeMeine(v, id, { meas }); tabelle(); return;
        }
        const add = e.target.closest && e.target.closest('.m-add'), del = e.target.closest && e.target.closest('.m-del'), mer = e.target.closest && e.target.closest('.m-merk');
        if (mer) { const [v, id] = teile(mer.getAttribute('data-k')); setzeMeine(v, id, { gemerkt: !(alleMeine()[mer.getAttribute('data-k')] || {}).gemerkt }); tabelle(); return; }
        if (!add && !del) return;
        const k = (add || del).getAttribute('data-k'), [v, id] = teile(k), meas = ((alleMeine()[k] || {}).meas || []).slice();
        if (add) {
            const inp = add.parentNode.querySelector('.m-meas-in'), x = inp.value.trim(); if (!x) return;
            meas.push({ text: x, date: new Date().toISOString().slice(0, 10) });
        } else meas.splice(Number(del.getAttribute('data-i')), 1);
        setzeMeine(v, id, { meas }); tabelle();
    });
    Heinz.enhanceSelects();
    Heinz.onLang(zeichne);
    // Bereichsfarben: die Personenfarben des Katalogs (lib/data/modes.json, Anzeige in tools/design); hier nur gelesen und als --p-<name> gesetzt
    try { const r = await fetch('/lib/data/modes.json'); const m = r.ok ? await r.json() : null; Object.keys((m && m.presets) || {}).forEach((n) => document.documentElement.style.setProperty('--p-' + n, m.presets[n].color)); } catch (e) { /* ohne Datei: Bereiche bleiben grau */ }
    try { const r = await fetch('/lib/capabilities.json'); daten = r.ok ? await r.json() : null; } catch (e) { daten = null; }
    try { enr = await ladeAnreicherung(); } catch (e) { enr = null; }   // Fremdquellen (UGI, EQ-Bench …); ohne Datei bleibt alles wie vorher
    try { const r = await fetch('/tools/modellkompass/daten.json'); kd = r.ok ? await r.json() : null; } catch (e) { kd = null; }   // nur lesen: Erklärtexte und Anbieterangaben pflegt der Modellkompass
    $('fbtn').addEventListener('click', () => { filtOffen = true; zeichneFilterSheet(); Heinz.sheetOpen('m-fsheet'); zeichneFilter(); });
    $('m-fsheet').addEventListener('click', (e) => {
        if (e.target.closest('[data-szu]')) { filtOffen = false; Heinz.sheetClose(); zeichneFilter(); return; }
        const sg = e.target.closest('[data-f] [data-v]'), ch = e.target.closest('[data-kann]'), rs = e.target.closest('[data-reset]');
        if (sg) filt[sg.parentNode.getAttribute('data-f')] = sg.getAttribute('data-v');
        else if (ch) { const v = ch.getAttribute('data-kann'), i = filt.kann.indexOf(v); if (i >= 0) filt.kann.splice(i, 1); else filt.kann.push(v); }
        else if (rs) filt = Object.assign({}, FILTER0, { kann: [] });
        else return;
        filterAnwenden();
    });
    $('bscrim').addEventListener('click', () => { filtOffen = false; zeichneFilter(); });
    { const el = engineListe(); if (el.length && !el.some((x) => x.p.id === slot.a.eng)) slot.a.eng = el[0].p.id; }
    const qs = new URLSearchParams(location.search), qe = qs.get('e'), qm = qs.get('m');
    if (qe && qm) filt = Object.assign({}, FILTER0, { kann: [] });
    const sprung = !!(qe && qm && engineListe().some((x) => x.p.id === qe));
    if (sprung) slot.a.eng = qe;   // Sprung aus dem Kompass: kein Filter darf das Modell verdecken (wird nicht gespeichert)
    await lade('a');
    if (sprung) { if (!(slot.a.liste || []).includes(qm)) slot.a.liste = (slot.a.liste || []).concat([qm]); slot.a.model = qm; }
    slot.b.eng = slot.a.eng; slot.b.liste = slot.a.liste; slot.b.model = (slot.a.liste || [])[1] || (slot.a.liste || [])[0] || ''; slot.b.hinweis = slot.a.hinweis;
    zeichne();
}
start();
