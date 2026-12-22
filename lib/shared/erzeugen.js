/* lib/shared/erzeugen.js – Bild erzeugen in der Unterhaltung (Auftrag Bild, Schritt 3; Konzept 20.7 Kennzeichnung, 20.2 Plätze grau mit Grund).
 * ES module (docs/MODULE.md): importiert nur Geschwister aus lib/shared/, liest keine Seitenglobale (Sprache und Preisdaten kommen als Parameter).
 *   baueErzeugen({ PV, sprache, daten, wo, onChange, aktuell, nurLesen })   `aktuell()` nennt die Engine der Seite: das Panel schlägt sie vor, wenn sie Bilder kann   Aufruf des Panels über Steuerung.umschalten() (Menüpunkt „Bild erzeugen“ am Anhang-Knopf) -> Steuerung
 *     Steuerung.an()                  ist der Bildmodus an? Sichtbar nur über Gestaltung, ohne Zusatztext: Funken-Knopf vor dem Sendeknopf (an = gefüllt), Eingabekapsel und Sendeknopf in der
 *                                     Bildfarbe, Platzhalter; nicht zutreffende Bedienelemente der Seite sind abgedunkelt (Klasse `gen-bild` an `wurzel`, CSS in core.css).
 *                                     Antippen schaltet um (Dashboard: schaltet ein und öffnet die Einstellungen; Chat: ist die Bild-Engine nicht verfügbar, öffnet das Overlay mit dem Grund, ohne
 *                                     den Modus einzuschalten). Langer Druck öffnet die Einstellungen (Engine, Modell, Preis, Format, Anzahl) als Overlay; das × schließt nur das Overlay.
 *     Optionen `eingabe`, `senden`, `wurzel`: Eingabefeld, Sendeknopf und Wurzelelement (body) der Seite.
 *     Steuerung.erzeugen(prompt)      -> Promise<{ ids, engine, model, usd|null, anzahl }>   ruft den Anbieter, legt die Bilder mit ki:true im Medienspeicher ab
 *     Steuerung.zeigeBilder(wurzel)   Bilder aus dem Medienspeicher in <img data-medium> einsetzen (wie lib/shared/bild.js)
 *   kiText(sprache), kiMarkdown(nachricht, sprache): Kennzeichnung „KI-erzeugt“ für Anzeige und Export
 * `nurLesen` (Chat): Engine und Modell stehen fest, sie werden im Dashboard zugeordnet (PV.zuordnung; `heinz_gen` ist nur die Testauswahl des Dashboards); der Chat ändert nur Seitenverhältnis
 * und Anzahl (eigener Schlüssel `heinz_gen_chat`). Ohne Zuordnung ist das Panel grau mit Grund.
 * Regeln: Die Modellliste zeigt NUR Modelle, die laut Anbieter Bilder ausgeben (PV.imageModels). Engines ohne Modellangaben (frei einstellbare
 * OpenAI-kompatible) zeigen alle Modelle mit dem Hinweis „nicht bestätigt“. Ohne „Online erlauben“ oder ohne Schlüssel: Panel grau mit Grund, kein Aufruf.
 * Kosten: Schätzung vor dem Aufruf, tatsächliche Kosten danach (OpenRouter `usage.cost`), Summe der Sitzung (gleicher Schlüssel wie der Bildanhang). Nur Anzeige, keine Sperre.
 * Wasserzeichen und Metadaten des Anbieters bleiben unberührt: die Bytes der Antwort werden unverändert gespeichert. */
import { HeinzMedien } from './medien.js';
import { baueRequestJson } from './requestjson.js';
import { formatUsd, preisFuer, schaetzeErzeugen } from './kosten.js';

const SUMME_KEY = 'heinz_bild_summe', WAHL_KEY = 'heinz_gen', CHAT_KEY = 'heinz_gen_chat', PREIS_KEY = 'heinz_gen_preis';
const SEITEN = ['', '1:1', '3:4', '4:3', '9:16', '16:9'];
const GROESSEN = ['', '512', '1K', '2K', '4K'];   // Auflösung (Google imageSize); nicht jedes Modell hält sich daran, leer = Modellstandard (meist 1K)
const T = {
    en: {
        gen: 'Create image', close: 'Close', title: 'Image settings', tip: 'Create image', ph: 'Image …', engine: 'Engine', model: 'Model', aspect: 'Aspect ratio', size: 'Resolution', count: 'Number', auto: 'automatic',
        vorlYes: 'Template image: attach an image to the message (+ menu). The prompt then changes it or uses it as the base.', vorlUnknown: 'Template image: attach an image to the message. This model may not use it; try it.', vorlNo: 'This model or provider cannot use a template image. Pick another image model (an edit model) or another provider to use an attached image.', vorlN: '{n} image(s) attached as template.', vorlUp: 'The image is uploaded to WaveSpeed first.',
        loading: 'Loading image models …', none: 'No image model found for this engine.', ctxBadge: 'with conversation', ctxHead: 'Context from the conversation so far (use it only where the request refers to it):', ctxUser: 'User', ctxAi: 'Assistant', ctxReq: 'Request', backupL: 'Backup model (if the chosen one disappears)', backupNone: '– none –', replaced: 'Image model replaced: {a} by {b}.', unverified: 'Not confirmed that these models make images; the provider does not say. Pick one you know.',
        modelFree: 'Model name', off: 'Not available: "Allow online" is off.', noKey: 'Not available: API key missing.', enterKey: 'Tap to enter it.', noEngine: 'No engine for images set up (Google, OpenRouter or your own).', assign: 'No image model assigned yet. In the dashboard: Images, then Assignment.', fixed: 'Engine and model are assigned in the dashboard (Images).', shared: 'For trying out here. The Chat uses the assignment (Images page).', keyL: 'API key (stays in this browser)', keyGet: 'Get a key', resL: 'Resolution', loraFit: 'A LoRA only fits the base model it was trained with.',
        est: 'Estimate', estShort: 'estimated', priceL: 'Price per image (USD, optional)', priceOwn: 'entered by you', priceList: 'price list',  last: 'last', session: 'session', working: 'Creating image …', failed: 'No image: {m}', hint: 'The text goes to {e}; nothing else leaves the device.',
        ki: 'AI-generated', kiBy: 'AI-generated image ({m})',
        modelId: 'Or enter a model ID (owner/name)', listInfo: 'WaveSpeed list: {n} image models (of {t}).', listFail: 'Model list not loaded ({m}). The fixed list and your own entry still work.', listShape: 'List not readable (fields: {f}).',
        loraH: 'LoRA (WaveSpeed only)', loraPath: 'LoRA link', loraScale: 'Strength 0 to 4', loraNote: 'A LoRA only fits the base model it was trained with. Tokens in a link are removed when saving: use a link that works without one.',
        extraBad: 'The custom JSON is not valid. Fix or reset it (section Request JSON) before creating an image.',
    },
    de: {
        gen: 'Bild erzeugen', close: 'Schließen', title: 'Bildeinstellungen', tip: 'Bild erzeugen', ph: 'Bild …', engine: 'Engine', model: 'Modell', aspect: 'Seitenverhältnis', size: 'Auflösung', count: 'Anzahl', auto: 'automatisch',
        vorlYes: 'Vorlagenbild: Hänge ein Bild an die Nachricht (+ Menü). Der Prompt ändert es dann oder nimmt es als Grundlage.', vorlUnknown: 'Vorlagenbild: Hänge ein Bild an die Nachricht. Ob dieses Modell es nutzt, ist nicht bestätigt; probiere es aus.', vorlNo: 'Dieses Modell oder dieser Vermittler kann kein Vorlagenbild verwenden. Wähle ein anderes Bildmodell (Edit-Modell) oder einen anderen Vermittler, um ein angehängtes Bild zu nutzen.', vorlN: '{n} Bild(er) als Vorlage angehängt.', vorlUp: 'Das Bild wird zuerst zu WaveSpeed hochgeladen.',
        loading: 'Bildmodelle werden geladen …', none: 'Für diese Engine wurde kein Bildmodell gefunden.', ctxBadge: 'mit Verlauf', ctxHead: 'Kontext aus dem bisherigen Gespräch (nur verwenden, soweit sich der Auftrag darauf bezieht):', ctxUser: 'Nutzer', ctxAi: 'Assistent', ctxReq: 'Auftrag', backupL: 'Ersatzmodell (falls das gewählte wegfällt)', backupNone: '– keines –', replaced: 'Bildmodell ersetzt: {a} durch {b}.', unverified: 'Nicht bestätigt, dass diese Modelle Bilder erzeugen; der Anbieter sagt es nicht. Wähle eines, das du kennst.',
        modelFree: 'Modellname', off: 'Nicht verfügbar: „Online erlauben“ ist aus.', noKey: 'Nicht verfügbar: API-Schlüssel fehlt.', enterKey: 'Antippen zum Eintragen.', noEngine: 'Keine Engine für Bilder eingerichtet (Google, OpenRouter oder eigene).', assign: 'Noch kein Bildmodell zugeordnet. Im Dashboard: Bilder, dann Zuordnung.', fixed: 'Engine und Modell werden im Dashboard zugeordnet (Bilder).', shared: 'Zum Ausprobieren hier. Der Chat nutzt die Zuordnung (Seite Bilder).', keyL: 'API-Schlüssel (bleibt in diesem Browser)', keyGet: 'Schlüssel holen', resL: 'Auflösung', loraFit: 'Ein LoRA passt nur zum Basismodell, mit dem es trainiert wurde.',
        est: 'Schätzung', estShort: 'geschätzt', priceL: 'Preis je Bild (USD, optional)', priceOwn: 'von dir eingetragen', priceList: 'Preisliste',  last: 'zuletzt', session: 'Sitzung', working: 'Bild wird erzeugt …', failed: 'Kein Bild: {m}', hint: 'Der Text geht an {e}; sonst verlässt nichts das Gerät.',
        ki: 'KI-erzeugt', kiBy: 'KI-erzeugtes Bild ({m})',
        modelId: 'Oder eine Modell-ID eingeben (anbieter/name)', listInfo: 'WaveSpeed-Liste: {n} Bildmodelle (von {t}).', listFail: 'Modellliste nicht geladen ({m}). Die feste Liste und deine eigene Eingabe gehen weiter.', listShape: 'Liste nicht lesbar (Felder: {f}).',
        loraH: 'LoRA (nur WaveSpeed)', loraPath: 'LoRA-Link', loraScale: 'Stärke 0 bis 4', loraNote: 'Ein LoRA passt nur zum Basismodell, mit dem es trainiert wurde. Ein Token im Link wird beim Speichern entfernt: nimm einen Link, der ohne ihn geht.',
        extraBad: 'Das eigene JSON ist ungültig. Bitte beheben oder zurücksetzen (Sektion Request-JSON), bevor ein Bild erzeugt wird.',
    },
};
let sprachHaken = () => 'en';
const sprache = () => (sprachHaken() === 'de' ? 'de' : 'en');
const tx = (k, v) => { let s = (T[sprache()] || T.en)[k] || T.en[k] || k; Object.keys(v || {}).forEach((n) => { s = s.replace('{' + n + '}', v[n]); }); return s; };
const WS_GROESSEN = ['1K', '1.5K', '2K'];
const istNurBild = (p) => !!p && p.format === 'wavespeed';   // reiner Bildanbieter (PV.imageProviders): kein Chat, kein Eintrag auf der Engine-Seite
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const istGoogle = (p) => !!p && (p.format === 'gemini' || String(p.baseUrl || '').indexOf('generativelanguage.googleapis.com') >= 0);
const lesen = () => { try { return JSON.parse(localStorage.getItem(WAHL_KEY)) || {}; } catch (e) { return {}; } };
const schreiben = (w) => { try { localStorage.setItem(WAHL_KEY, JSON.stringify(w)); } catch (e) { /* nur Komfort */ } };
// Preis je Bild, vom Entwickler eingetragen (USD, je Engine und Modell): ersetzt die Schätzung, wenn der Anbieter keinen Preis nennt; der tatsächliche Betrag des Anbieters hat Vorrang
const preisLesen = (p, m) => { try { const v = (JSON.parse(localStorage.getItem(PREIS_KEY)) || {})[p + '|' + m]; return typeof v === 'number' && v >= 0 ? v : null; } catch (e) { return null; } };
const preisSchreiben = (p, m, v) => { try { const a = JSON.parse(localStorage.getItem(PREIS_KEY)) || {}; if (v === null) delete a[p + '|' + m]; else a[p + '|' + m] = v; localStorage.setItem(PREIS_KEY, JSON.stringify(a)); } catch (e) { /* nur Komfort */ } };
const summe = () => { try { return parseFloat(sessionStorage.getItem(SUMME_KEY)) || 0; } catch (e) { return 0; } };
const summeSetzen = (v) => { try { sessionStorage.setItem(SUMME_KEY, String(v)); } catch (e) { /* ohne Summe */ } };

const sp = (x) => (x === 'de' ? 'de' : 'en');
// Verlauf für das Chatmodell: Der Auftrag bleibt (so weiß es, was verlangt war), das erzeugte Bild selbst nicht, an seine Stelle tritt eine Textnotiz.
// Bilder, die der Verlauf trägt, gehen nie als Bild an das Chatmodell (medien entfällt); ein fehlgeschlagener Auftrag ohne Bild entfällt ganz.
export function kontextMitBildNotiz(liste, spr) {
    const notiz = sp(spr) === 'de' ? '[Bild erzeugt und dem Benutzer angezeigt; du siehst es nicht.]' : '[Image generated and shown to the user; you cannot see it.]';
    const out = [];
    liste.forEach((m) => {
        if (m.ki) { if (m.medien && m.medien.length) out.push({ role: 'assistant', content: notiz }); return; }
        out.push(m.gen && m.medien ? Object.assign({}, m, { medien: undefined }) : m);   // angehängte Bilder eines Bildauftrags sieht das Chatmodell nie
    });
    return out;
}
export function kiText(spr) { return T[sp(spr)].ki; }
// Exportzeile für ein erzeugtes Bild (Markdown/Text): Bilddaten gehören nicht in den Text, die Kennzeichnung schon
const betrag = (m) => (m && m.usd > 0 ? m.usd : 0);
export function kiKosten(m, spr) {   // tatsächlicher Betrag unter dem Bild
    return betrag(m) ? formatUsd(betrag(m), sp(spr)) : '';
}
export function kiVerlauf(m, spr) { return m && m.verlauf > 0 ? T[sp(spr)].ctxBadge : ''; }   // Zusatz unter dem Bild: der Gesprächsverlauf ging als Kontext mit
export function kiMarkdown(m, spr) {
    const t = T[sp(spr)];
    return t.kiBy.replace('{m}', [m.engine, m.model].filter(Boolean).join(' / ') || '?');
}

// Bildauftrag mit Verlauf: „Ein Bild dieses Diagramms“ bezieht sich auf das, was im Gespräch davor stand, und das Bildmodell sieht nur den Auftrag.
// Deshalb geht der jüngste Text des Gesprächs (Nutzer und Assistent, ohne frühere Bildaufträge und Bilder) als Kontext mit; die Menge ist begrenzt (`grenze` Zeichen),
// die jüngste Nachricht hat Vorrang. Ohne passenden Verlauf bleibt der Auftrag, wie er ist. -> { prompt, n } (n = Zahl der mitgesendeten Nachrichten)
export function bildAuftrag(prompt, verlauf, spr, grenze) {
    const l = sp(spr), t = T[l], max = grenze || 3000, nimm = [];
    let rest = max;
    const texte = (verlauf || []).filter((m) => m && (m.role === 'user' || m.role === 'assistant') && !m.gen && !m.ki && typeof m.content === 'string' && m.content.trim());
    for (let i = texte.length - 1; i >= 0 && nimm.length < 4 && rest > 80; i--) {
        let c = texte[i].content.trim();
        if (c.length > rest) { if (nimm.length) break; c = c.slice(0, rest); }   // eine zu lange Nachricht nur, wenn es die jüngste ist (dann gekürzt)
        nimm.unshift((texte[i].role === 'user' ? t.ctxUser : t.ctxAi) + ':\n' + c); rest -= c.length;
    }
    if (!nimm.length) return { prompt: prompt, n: 0 };
    return { prompt: t.ctxHead + '\n\n' + nimm.join('\n\n') + '\n\n' + t.ctxReq + ': ' + prompt, n: nimm.length };
}

export function baueErzeugen(o) {
    const PV = o.PV;
    if (o.sprache) sprachHaken = o.sprache;
    let eingebettet = null, ersetzt = null, offen = false, einst = false, platz = null, modelle = [], verifiziert = true, laedt = false, letzte = null, letzteGeschaetzt = false, folge = 0, listeInfo = '';
    const wahl = lesen();
    if (o.nurLesen) { try { Object.assign(wahl, { aspect: '', n: 1, size: '' }, JSON.parse(localStorage.getItem(CHAT_KEY)) || {}); } catch (e) { /* Vorgaben */ } }
    const speichern = () => {
        if (!o.nurLesen) return schreiben(wahl);
        chatEigen = true;
        try { localStorage.setItem(CHAT_KEY, JSON.stringify({ aspect: wahl.aspect, n: wahl.n, size: wahl.size })); } catch (e) { /* nur Komfort */ }
    };
    // Chat: Engine und Modell kommen nur aus der Zuordnung (PV.zuordnung, Dashboard-Seite „Bilder“); die Testauswahl des Dashboards (heinz_gen) zählt hier nicht.
    // Seitenverhältnis und Anzahl der Zuordnung gelten, bis der Chat sie selbst ändert.
    let chatEigen = false;
    try { chatEigen = !!localStorage.getItem(CHAT_KEY); } catch (e) { /* ohne */ }
    const zuordnung = () => {
        const s = PV.zuordnung().chatBild, z = s || {};
        wahl.provider = z.provider; wahl.model = z.model; wahl.ersatz = z.ersatz || ''; wahl.loras = Array.isArray(z.loras) ? z.loras : []; wahl.extra = z.extra || '';
        if (o.nurLesen && ersetzt && ersetzt.von === wahl.provider + '|' + wahl.model) wahl.model = ersetzt.zu;   // der Ersatz gilt, solange das Modell des Platzes fehlt
        if (s && !chatEigen) { wahl.aspect = s.aspect || ''; wahl.n = s.n || 1; wahl.size = s.size || ''; }
    };
    const panel = document.createElement('div');
    panel.className = 'gen-panel'; panel.hidden = true; panel.setAttribute('data-gen-panel', '1');
    const knopf = document.createElement('button');   // Funken-Knopf: der einzige Schalter, ohne Text
    knopf.type = 'button'; knopf.className = 'round gen-knopf'; knopf.setAttribute('data-gen', 'toggle');
    knopf.innerHTML = '<svg class="i" aria-hidden="true"><use href="/lib/icons.svg#i-sparkle"/></svg>';
    const hinten = document.createElement('div');   // Abdunklung hinter dem Overlay
    hinten.className = 'gen-back'; hinten.hidden = true; hinten.setAttribute('data-gen', 'close');
    if (o.senden && o.senden.parentNode) o.senden.parentNode.insertBefore(knopf, o.senden);
    else document.body.appendChild(knopf);
    document.body.appendChild(hinten); document.body.appendChild(panel);
    const platzhalter = () => {   // Platzhalter, Sendesymbol und Rahmen zeigen den Bildmodus
        if (o.eingabe) {
            if (offen) { if (o.eingabe.getAttribute('placeholder') !== tx('ph')) { platz = o.eingabe.getAttribute('placeholder'); o.eingabe.setAttribute('placeholder', tx('ph')); } }
            else if (platz !== null) { if (platz === '') o.eingabe.removeAttribute('placeholder'); else o.eingabe.setAttribute('placeholder', platz); platz = null; }
            if (o.eingabe.parentNode) o.eingabe.parentNode.classList.toggle('gen-modus', offen);
        }
        if (o.wurzel) o.wurzel.classList.toggle('gen-bild', offen);
        if (o.senden) { o.senden.classList.toggle('gen-an', offen); }
    };
    if (o.eingabe && typeof MutationObserver === 'function') new MutationObserver(() => { if (offen && o.eingabe.getAttribute('placeholder') !== tx('ph')) platzhalter(); }).observe(o.eingabe, { attributes: true, attributeFilter: ['placeholder'] });

    const engines = () => PV.list().filter((p) => p.id === 'google' || p.id === 'openrouter' || p.custom).concat(PV.imageProviders ? PV.imageProviders() : []);
    const aktuell = () => { const l = engines(), f = l.filter((p) => p.id === wahl.provider)[0]; return f || (o.nurLesen ? null : l[0] || null); };
    const grund = (p) => {   // warum der Platz grau ist (leer = verfügbar)
        if (!p) return o.nurLesen ? tx('assign') : tx('noEngine');
        if (o.nurLesen && !wahl.model) return tx('assign');
        if (!p.local && !PV.onlineAllowed()) return tx('off');
        if (p.needsKey && !PV.getKey(p.id)) return tx('noKey');
        return '';
    };
    // Request-JSON / Custom Overrides (all image engines): preview of the whole request, own JSON merged last (PV.generate gets it as req.extra)
    const rj = baueRequestJson({ PV: PV, sprache: sprache, ohne: ['prompt', 'contents'],
        holen: () => wahl.extra || '', setzen: (t) => { wahl.extra = t; speichern(); },
        onChange: () => { if (o.onChange) o.onChange(); },
        vorschau: (t) => { const p = aktuell(); return p && wahl.model ? PV.previewGenerate(p.id, { model: wahl.model, prompt: '…', n: parseInt(wahl.n, 10) || 1, aspect: wahl.aspect || '', size: istGoogle(p) ? (wahl.size || '') : '', resolution: istNurBild(p) ? aufloesung() : undefined, loras: istNurBild(p) ? loraListe() : undefined, extra: t || undefined }) : null; } });
    const aufloesung = () => (WS_GROESSEN.indexOf(wahl.size) >= 0 ? wahl.size.toLowerCase() : '1k');
    const preis = (p) => preisFuer(o.daten ? o.daten() : null, p.id, wahl.model, PV.modelRecord ? PV.modelRecord(p.id, wahl.model) : null);
    const schaetzung = (p) => {
        if (p.local) return tx('est') + ': ' + (sprache() === 'de' ? 'auf dem Gerät, ohne Kosten' : 'on this device, no cost');
        const eigen = preisLesen(p.id, wahl.model), n = parseInt(wahl.n, 10) || 1;
        if (eigen !== null) return tx('est') + ': ' + formatUsd(eigen * n, sprache()) + ' (' + tx('priceOwn') + ')';
        if (istNurBild(p)) { const l = PV.imagePrice(p.id, wahl.model, { resolution: aufloesung(), n: n }); return tx('est') + ': ' + formatUsd(l ? l.usd : null, sprache()) + (l ? ' (' + tx('priceList') + ' ' + l.stand + ')' : ''); }
        const e = schaetzeErzeugen(preis(p), { anzahl: n, groesse: wahl.size || '1K' });
        return tx('est') + ': ' + formatUsd(e.usd, sprache()) + (e.usd !== null && preis(p) && preis(p).quelle === 'preisliste' ? ' (' + tx('priceList') + ')' : '');
    };
    const listenPreis = (p) => { if (istNurBild(p)) { const l = PV.imagePrice(p.id, wahl.model, { resolution: aufloesung() }); return l ? String(l.usd) : ''; } const e = schaetzeErzeugen(preis(p), { anzahl: 1, groesse: wahl.size || '1K' }); return e.usd === null ? '0.04' : String(e.usd); };   // Platzhalter: Listenpreis des gewählten Modells

    const kostenzeile = (p) => schaetzung(p) + (letzte !== null ? ' · ' + tx('last') + ': ' + formatUsd(letzte, sprache()) + (letzteGeschaetzt ? ' (' + tx('estShort') + ')' : '') : '') + (summe() > 0 ? ' · ' + tx('session') + ': ' + formatUsd(summe(), sprache()) : '');
    function knopfZeichnen() {
        const g = grund(aktuell());
        knopf.classList.toggle('on', offen); knopf.classList.toggle('gen-aus', !offen && !!g);
        knopf.setAttribute('aria-pressed', String(offen)); knopf.setAttribute('aria-label', tx('tip')); knopf.title = tx('tip');
    }
    // WaveSpeed only (not for chat models or other image engines): free model ID, up to 3 LoRAs (link + strength); own JSON parameters: section Request JSON (all engines)
    function wsFelder() {
        const ls = Array.isArray(wahl.loras) ? wahl.loras : [];
        let h = '<label>' + esc(tx('modelId')) + '<input data-gen="free" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="wavespeed-ai/…" value="' + esc(wahl.model || '') + '"></label>';
        if (listeInfo) h += '<p class="hint">' + esc(listeInfo) + '</p>';
        h += '<p class="hint"><b>' + esc(tx('loraH')) + '</b></p>';
        for (let i = 0; i < 3; i++) {
            const l = ls[i] || {};
            h += '<div class="gen-row"><label>' + esc(tx('loraPath')) + ' ' + (i + 1) + '<input data-gen="lora-path-' + i + '" type="text" inputmode="url" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="https://…" value="' + esc(l.path || '') + '"></label>' +
                '<label>' + esc(tx('loraScale')) + '<input data-gen="lora-scale-' + i + '" type="text" inputmode="decimal" placeholder="1" value="' + esc(l.scale === undefined || l.scale === null ? '' : String(l.scale)) + '"></label></div>';
        }
        h += '<p class="hint">' + esc(tx('loraNote')) + '</p>';
        return h;
    }
    const loraListe = () => (Array.isArray(wahl.loras) ? wahl.loras : []).filter((l) => l && l.path).map((l) => ({ path: l.path, scale: l.scale === null || l.scale === undefined ? 1 : l.scale }));   // empty strength = 1
    // Vorlagenbild (21.12.2026): the image attached to the message is the template; the line tells whether the chosen model can use it and how many are attached
    function vorlageHinweis(p) {
        const e = PV.editSupport(p.id, wahl.model), n = o.anhangAnzahl ? o.anhangAnzahl() : 0;
        let h = '<p class="hint gen-vorlage" data-gen="vorlage-' + e + '">' + esc(tx(e === 'yes' ? 'vorlYes' : e === 'no' ? 'vorlNo' : 'vorlUnknown'));
        if (n && e !== 'no') h += ' ' + esc(tx('vorlN', { n: n }));
        if (e !== 'no' && istNurBild(p)) h += ' ' + esc(tx('vorlUp'));
        return h + '</p>';
    }
    function zeichne() {
        if (o.nurLesen) zuordnung();   // Chat: die Zuordnung kann im Dashboard geändert worden sein
        knopfZeichnen(); platzhalter();
        panel.hidden = !einst; hinten.hidden = panel.hidden || !!eingebettet;
        if (panel.hidden) { if (o.onChange) o.onChange(); return; }
        const p = aktuell(), g = grund(p);
        panel.classList.toggle('gen-grau', !!g);   // Platz grau mit Grund (Konzept 20.2)
        const sel = (id, opts, cur) => '<select id="' + id + '" data-gen="' + id + '">' + opts.map((x) => '<option value="' + esc(x.v) + '"' + (String(x.v) === String(cur || '') ? ' selected' : '') + '>' + esc(x.t) + '</option>').join('') + '</select>';
        let modellFeld = '';
        if (laedt) modellFeld = '<p class="hint">' + esc(tx('loading')) + '</p>';
        else if (modelle.length) modellFeld = sel('gen-model', (istNurBild(p) && wahl.model && modelle.indexOf(wahl.model) < 0 ? [wahl.model] : []).concat(modelle).map((m) => ({ v: m, t: m })), wahl.model);
        else modellFeld = verifiziert ? '<p class="hint">' + esc(tx('none')) + '</p>' : '<input id="gen-model-free" data-gen="free" type="text" placeholder="' + esc(tx('modelFree')) + '" value="' + esc(wahl.model || '') + '">';
        panel.innerHTML =
            '<div class="gen-h"><b>' + esc(tx('title')) + '</b><button type="button" class="thumb-x gen-x" data-gen="close" aria-label="' + esc(tx('close')) + '">×</button></div>' +
            (g ? (g === tx('noKey') && o.zumSchluessel && p && !istNurBild(p) ? '<p class="hint gen-off gen-key" data-gen="key" role="button" tabindex="0">' + esc(g) + ' ' + esc(tx('enterKey')) + ' ›</p>' : '<p class="hint gen-off">' + esc(g) + '</p>') : '') +
            (o.nurLesen
                ? '<p class="gen-fix"><b>' + esc(p ? p.name : '–') + '</b> · ' + esc(wahl.model || '–') + '</p><p class="hint">' + esc(tx('fixed')) + '</p>'
                : '<label class="gen-eng">' + esc(tx('engine')) + sel('gen-engine', engines().map((e) => ({ v: e.id, t: e.name })), p && p.id) + '</label>' +
                  '<label>' + esc(tx('model')) + modellFeld + '</label>' +
                  (!o.nurLesen && modelle.length > 1 && !laedt ? '<label>' + esc(tx('backupL')) + sel('gen-backup', [{ v: '', t: tx('backupNone') }].concat(modelle.filter((m) => m !== wahl.model).map((m) => ({ v: m, t: m }))), wahl.ersatz) + '</label>' : '') +
                  (!verifiziert && !laedt && modelle.length ? '<p class="hint">' + esc(tx('unverified')) + '</p>' : '') +
                  '<p class="hint">' + esc(tx('shared')) + '</p>') +
            (istNurBild(p) && !o.nurLesen ? '<label class="gen-keyfeld">' + esc(tx('keyL')) + '<input data-gen="apikey" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" name="k-heinz-bild" data-lpignore="true" data-1p-ignore style="-webkit-text-security:disc;text-security:disc" value="' + esc(PV.getKey(p.id)) + '"></label><a class="hint" href="' + esc(p.keyUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(tx('keyGet')) + '</a>' : '') +
            (istNurBild(p) ? '<p class="hint gen-privat">' + esc(p.note[sprache()]) + '</p>' + (o.nurLesen ? '' : '<p class="hint">' + esc(tx('loraFit')) + '</p>') : '') +
            (istNurBild(p) && !o.nurLesen ? wsFelder() : '') +
            (o.nurLesen || p && p.local ? '' : '<label>' + esc(tx('priceL')) + '<input id="gen-preis" data-gen="preis" type="text" inputmode="decimal" placeholder="' + esc(listenPreis(p)) + '" value="' + esc(preisLesen(p ? p.id : '', wahl.model) === null ? '' : String(preisLesen(p ? p.id : '', wahl.model))) + '"></label>') +
            '<div class="gen-row"><label>' + esc(tx('aspect')) + sel('gen-aspect', SEITEN.map((s) => ({ v: s, t: s || tx('auto') })), wahl.aspect) + '</label>' +
            '<label>' + esc(tx('count')) + sel('gen-n', [1, 2, 3, 4].map((n) => ({ v: n, t: String(n) })), wahl.n || 1) + '</label>' +
            (istGoogle(p) || istNurBild(p) && (wahl.model || 'moss') === 'moss' ? '<label>' + esc(tx('resL')) + sel('gen-size', (istGoogle(p) ? GROESSEN : WS_GROESSEN).map((s) => ({ v: s, t: s || tx('auto') })), istGoogle(p) ? wahl.size : aufloesung().toUpperCase()) + '</label>' : '') + '</div>' +
            (p && !g && wahl.model && PV.editSupport ? vorlageHinweis(p) : '') +
            (o.nurLesen ? '' : '<div data-gen="rj-slot"></div>') +
            '<p class="costline gen-cost">' + esc(p ? kostenzeile(p) : '') + '</p>' +
            (p && !g ? '<p class="hint">' + esc(tx('hint', { e: p.name })) + '</p>' : '');
        const slot = panel.querySelector('[data-gen="rj-slot"]'); if (slot) { slot.appendChild(rj.el); rj.aktualisieren(); }
        if (o.onChange) o.onChange();
    }

    // Chat: fehlt das Modell des Platzes bei der Engine und der Platz nennt einen Ersatz, gilt der Ersatz (nichts wird gespeichert); die Glocke sagt es einmal
    async function chatErsatz() {
        const p = aktuell(); if (!p || !wahl.ersatz || !wahl.model || ersetzt || grund(p)) return;
        try {
            const r = await PV.imageModels(p.id);
            if (!r.verified || !r.models || !r.models.length || r.models.indexOf(wahl.model) >= 0 || r.models.indexOf(wahl.ersatz) < 0) return;
            ersetzt = { von: p.id + '|' + wahl.model, zu: wahl.ersatz };
            if (o.meldung) o.meldung(tx('replaced', { a: wahl.model, b: wahl.ersatz }));
            zuordnung(); zeichne();
        } catch (e) { /* ohne Liste bleibt der Platz, wie er ist */ }
    }
    async function ladeModelle() {
        if (o.nurLesen) { zuordnung(); zeichne(); chatErsatz(); return; }
        const p = aktuell(), mein = ++folge;
        if (istNurBild(p)) {   // feste Liste, auch ohne Schlüssel wählbar; nichts geht hinaus
            modelle = p.models.slice(); verifiziert = true; laedt = false; listeInfo = '';
            if (!wahl.model) wahl.model = modelle[0];   // an own model ID stays; only an empty choice takes the first
            speichern(); zeichne();
            if (!grund(p) && PV.wavespeedModelList) {
                try {
                    const r = await PV.wavespeedModelList();
                    if (mein !== folge) return;
                    if (r.models.length) { modelle = p.models.concat(r.models.filter((m) => p.models.indexOf(m) < 0)); listeInfo = tx('listInfo', { n: r.models.length, t: r.total }); }
                    else listeInfo = tx('listShape', { f: (r.sample || []).join(', ') || '–' });
                } catch (e) { if (mein !== folge) return; listeInfo = tx('listFail', { m: String(e && e.message || e).slice(0, 80) }); }
                zeichne();
            }
            return;
        }
        if (!p || grund(p)) { modelle = []; laedt = false; zeichne(); return; }
        laedt = true; zeichne();
        try {
            const r = await PV.imageModels(p.id);
            if (mein !== folge) return;
            modelle = r.models || []; verifiziert = r.verified;
        } catch (e) { if (mein !== folge) return; modelle = []; verifiziert = true; }
        laedt = false;
        if (modelle.length && modelle.indexOf(wahl.model) < 0) {
            const alt = wahl.model;   // Konzept 20.2: fehlt das gewählte Modell in der aktuellen Liste, tritt der Ersatz ein (sonst das erste), und die Oberfläche sagt es
            wahl.model = wahl.ersatz && modelle.indexOf(wahl.ersatz) >= 0 ? wahl.ersatz : modelle[0];
            if (wahl.ersatz === wahl.model) wahl.ersatz = '';
            if (alt && verifiziert && o.meldung) o.meldung(tx('replaced', { a: alt, b: wahl.model }));
        }
        speichern(); zeichne();
    }

    panel.addEventListener('change', (ev) => {
        const id = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-gen'); if (!id) return;
        const v = ev.target.value;
        if (id === 'apikey') { const p = aktuell(); if (p) { PV.setKey(p.id, v.trim()); ladeModelle(); } return; }
        if (id === 'gen-engine') { wahl.provider = v; wahl.model = ''; wahl.ersatz = ''; wahl.size = ''; speichern(); ladeModelle(); return; }
        if (id === 'gen-model' || id === 'free') { wahl.model = v.trim(); if (wahl.ersatz === wahl.model) wahl.ersatz = ''; }
        if (id === 'gen-backup') wahl.ersatz = v;
        const lm = /^lora-(path|scale)-([0-2])$/.exec(id);
        if (lm) {
            const i = parseInt(lm[2], 10), ls = Array.isArray(wahl.loras) ? wahl.loras.slice() : [];
            while (ls.length < 3) ls.push({ path: '', scale: null });
            const l = Object.assign({ path: '', scale: null }, ls[i]);
            if (lm[1] === 'path') l.path = PV.cleanLoraUrl ? PV.cleanLoraUrl(v) : v.trim();
            else { const z = parseFloat(String(v).replace(',', '.')); l.scale = String(v).trim() === '' || !isFinite(z) ? null : Math.max(0, Math.min(4, z)); }
            ls[i] = l; wahl.loras = ls.filter((x) => x.path || x.scale !== null);
            speichern(); zeichne(); return;
        }
        if (id === 'preis') { const z = parseFloat(String(v).replace(',', '.')); preisSchreiben(wahl.provider, wahl.model, isFinite(z) && z >= 0 && String(v).trim() !== '' ? z : null); zeichne(); return; }
        if (id === 'gen-aspect') wahl.aspect = v;
        if (id === 'gen-size') wahl.size = v;
        if (id === 'gen-n') wahl.n = parseInt(v, 10) || 1;
        speichern(); zeichne();
    });
    panel.addEventListener('click', (ev) => {   // „Schlüssel fehlt“ antippen: die Seite springt zur Engine-Seite, dort steht das Schlüsselfeld
        if (!(ev.target.closest && ev.target.closest('[data-gen=key]')) || !o.zumSchluessel) return;
        const p = aktuell(); if (!p) return;
        einst = false; zeichne(); o.zumSchluessel(p.id);
    });
    const zu = (ev) => { const b = ev.target.closest && ev.target.closest('[data-gen=close]'); if (b) { einst = false; zeichne(); } };   // schließt nur das Overlay, der Modus bleibt
    panel.addEventListener('click', zu); hinten.addEventListener('click', zu);
    let lang = false, zeit = 0;   // langer Druck (ab 500 ms) öffnet die Einstellungen
    knopf.addEventListener('pointerdown', () => { lang = false; clearTimeout(zeit); zeit = setTimeout(() => { lang = true; if (!offen) steuerung.umschalten(true); einst = true; zeichne(); }, 500); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => knopf.addEventListener(e, () => clearTimeout(zeit)));
    knopf.addEventListener('click', () => {
        if (lang) { lang = false; return; }
        if (o.nurLesen) zuordnung();
        if (offen) { steuerung.umschalten(false); return; }
        if (o.nurLesen && grund(aktuell())) { einst = true; zeichne(); return; }   // Chat: nicht verfügbar, das Overlay nennt den Grund
        steuerung.umschalten(true); einst = !o.nurLesen || !!grund(aktuell()); zeichne();   // Dashboard öffnet die Einstellungen, der Chat nicht
    });
    const steuerung = {
        an() { return offen; },
        umschalten(wert) {
            offen = typeof wert === 'boolean' ? wert : !offen;
            if (!offen && !eingebettet) einst = false;
            if (offen) {
                const seite = o.aktuell ? o.aktuell() : '';
                if (!engines().some((e) => e.id === wahl.provider) && seite && engines().some((e) => e.id === seite)) wahl.provider = seite;   // Vorschlag: die Engine der Seite, wenn noch nichts zugeordnet ist
                const p = aktuell(); if (p) wahl.provider = p.id;
                ladeModelle();
            } else zeichne();
        },
        einstellungen() { if (!offen) steuerung.umschalten(true); einst = true; zeichne(); },   // Plus-Menü „Bildeinstellungen“ (Chat): das Fenster öffnen, wie das lange Drücken es früher tat
        // Menüseite „Bilder“ (Dashboard): dieselben Felder wie im Fenster des Funken-Knopfs, fest eingebaut statt als Fenster; `loesen` gibt das Fenster zurück
        einbetten(el) { if (!el || eingebettet === el) return; eingebettet = el; el.appendChild(panel); panel.classList.add('gen-inline'); einst = true; ladeModelle(); },
        loesen() { if (!eingebettet) return; eingebettet = null; panel.classList.remove('gen-inline'); document.body.appendChild(panel); einst = false; zeichne(); },
        zeigeBilder(wurzel) {
            (wurzel || document).querySelectorAll('img[data-medium]').forEach((im) => {
                if (im.getAttribute('src')) return;
                HeinzMedien.url(im.getAttribute('data-medium')).then((u) => { if (u) im.src = u; });
            });
        },
        ziel() { if (o.nurLesen) zuordnung(); const p = aktuell(); return p && wahl.model ? { provider: p.id, model: wahl.model } : null; },
        grenze() { const p = aktuell(); return istNurBild(p) ? -1 : p && (istGoogle(p) || p.id === 'openrouter') ? 3000 : 800; },   // -1: ein reiner Bildanbieter bekommt nur den Auftrag, nie Verlauf   // andere Bild-Schnittstellen nehmen nur kurze Aufträge an
        async erzeugen(prompt, signal, eingaben) {   // eingaben: [{ mime, data }] angehängte Bilder zum Bearbeiten (nur Google)
            if (o.nurLesen) zuordnung();
            const p = aktuell(), g = grund(p);
            if (g) throw Object.assign(new Error(g), { code: 'GEN_UNAVAILABLE' });
            if (!wahl.model) throw Object.assign(new Error(tx('none')), { code: 'GEN_NO_MODEL' });
            const n = parseInt(wahl.n, 10) || 1;
            if (wahl.extra && wahl.extra.trim() && !PV.parseExtra(wahl.extra).ok) throw Object.assign(new Error(tx('extraBad')), { code: 'GEN_BAD_JSON' });   // invalid custom JSON is never sent half-way
            const r = await PV.generate(p.id, { model: wahl.model, prompt: prompt, n: n, aspect: wahl.aspect || '', size: istGoogle(p) ? (wahl.size || '') : '', resolution: istNurBild(p) ? aufloesung() : undefined, signal: signal, images: eingaben || [], loras: istNurBild(p) ? loraListe() : undefined, extra: wahl.extra && wahl.extra.trim() ? wahl.extra : undefined });
            const ids = [];
            for (const b of r.images) {
                let blob;
                if (b.data) { const res = await fetch('data:' + b.mime + ';base64,' + b.data); blob = await res.blob(); }
                else { const res = await fetch(b.url); if (!res.ok) throw new Error('HTTP ' + res.status); blob = await res.blob(); }
                ids.push(await HeinzMedien.legen(blob, { w: 0, h: 0, art: 'erzeugt', ki: true, herkunft: p.id + '/' + wahl.model }));
            }
            let usd = r.cost;   // tatsächliche Kosten nur, wenn der Anbieter sie nennt (OpenRouter usage.cost); sonst Preisliste mal Anzahl, als „geschätzt“ gekennzeichnet
            letzteGeschaetzt = usd === null || usd === undefined || !!r.costEstimated;
            if (usd === null || usd === undefined || preisLesen(p.id, wahl.model) !== null && r.costEstimated) { const eigen = preisLesen(p.id, wahl.model); const e = p.local ? { usd: 0 } : (eigen !== null ? { usd: eigen * ids.length } : schaetzeErzeugen(preis(p), { anzahl: ids.length, groesse: wahl.size || '1K' })); usd = e.usd; }
            letzte = usd; if (usd) summeSetzen(summe() + usd);
            zeichne();
            return { ids: ids, engine: p.id, model: wahl.model, usd: usd, anzahl: ids.length };
        },
        zeichne: zeichne,
        // Dashboard: der aktuelle Stand als Platz „Bild erzeugen“ der Konfiguration (null, solange kein Modell gewählt ist) und umgekehrt beim Laden einer Konfiguration
        stand() { return wahl.provider && wahl.model ? Object.assign({ provider: wahl.provider, model: wahl.model, aspect: wahl.aspect || '', n: parseInt(wahl.n, 10) || 1, size: wahl.size || '' }, wahl.ersatz ? { ersatz: wahl.ersatz } : {}, istNurBild(aktuell()) && loraListe().length ? { loras: loraListe() } : {}, wahl.extra && wahl.extra.trim() ? { extra: wahl.extra } : {}) : null; },
        setze(s) {
            if (!s || !s.provider || !s.model) return;
            wahl.provider = s.provider; wahl.model = s.model; wahl.aspect = s.aspect || ''; wahl.n = s.n || 1; wahl.size = s.size || ''; wahl.ersatz = s.ersatz || ''; wahl.loras = Array.isArray(s.loras) ? s.loras : []; wahl.extra = s.extra || '';
            speichern(); if (offen) ladeModelle(); else zeichne(); rj.aktualisieren();
        },
    };
    knopfZeichnen(); platzhalter();
    if (o.nurLesen) setTimeout(function () { zuordnung(); chatErsatz(); }, 0);   // Chat: der Ersatz wird gleich beim Start gegen die Modellliste geprüft
    return steuerung;
}
