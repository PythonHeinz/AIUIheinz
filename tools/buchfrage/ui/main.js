/* tools/buchfrage/ui/main.js – Seite Buchfrage (Auftrag docs/agent/AUFTRAG_Buchfrage.md, Schritt 1: Quelle und Weg A „Ganzes Buch“).
 * Nichts geht ohne „Online erlauben“ und ohne Tipp auf „Senden“ nach außen; vorher stehen Umfang und Kostenschätzung da. */
import { HeinzProviders as P, HeinzCaps } from '../../../lib/providers.js';
import { HeinzStore } from '../../../lib/store.js';
import { HeinzMarkdown } from '../../../lib/shared/markdown.js';
import { preisFuer, schaetzeLesen, kostenNachher, formatUsd } from '../../../lib/shared/kosten.js';
import * as DB from '../mod/db.js';
import { liesDatei, docheinzListe, docheinzBuch } from '../mod/quelle.js';
import { auswahl, buchText, nachrichten, zeichenDerNachrichten, zeichenVon, tokens, grenzen, passt, AUSGABE, ZEICHEN_JE_TOKEN, MAX_RUNDEN } from '../mod/rechnen.js';
import { pruefe } from '../mod/beleg.js';

const H = window.Heinz;
const D = {
    en: {
        sub: 'ask a book', hQuelle: '1 · Source', hModell: '2 · Model and cost', hFrage: '3 · Question and answer', buch: 'Book', waehlen: 'Choose a book …', gDoc: 'docHeinz library', gImp: 'Imported here',
        import: 'Import file', entfernen: 'Remove', ausschnitt: 'Send only a part', von: 'From section', bis: 'To section', anbieter: 'Provider', filter: 'Filter models', modell: 'Model', modellWahl: 'Choose a model …',
        zdr: 'Zero data retention (OpenRouter)', regler: 'Settings', temp: 'Temperature', maxTok: 'Max. answer tokens', jeToken: 'Characters per token', zeigen: 'What the AI gets to see', frage: 'Question', senden: 'Send', stopp: 'Stop', leeren: 'Clear conversation',
        lesen: 'Reading the book …', seite: 'Reading page {n} of {m} …', groesse: '{a} sections · {z} characters · about {t} tokens', ohneText: '{n} pages without text (scans) are missing.', teil: 'Sending sections {a} to {b}: {x} – {y}',
        online: '“Allow online” is off. Switch it on in the Heinz Dashboard, then come back.', key: 'No API key for this provider. Enter it in the Heinz Dashboard.', listeFehler: 'Model list not loaded: {e}',
        geht: 'Leaves the device: the whole text of “{titel}” ({z} characters, about {t} tokens), your question{v}. It goes out again with every question.', gehtTeil: 'Leaves the device: a part of “{titel}” ({z} characters, about {t} tokens), your question{v}. It goes out again with every question.', mitVerlauf: ' and {n} earlier questions with answers',
        kosten: 'Estimate: {k} per question (input, plus up to {a} answer tokens). Without cache discount.', zuGross: 'Too big for this model: about {t} tokens, limit {g}. Choose a model with a larger window or send only a part.', unbekannt: 'The provider names no context window for this model. It may refuse the book or cut it.',
        wartet: 'The model is reading …', belegt: 'Quotes found in the book', nichtBelegt: 'NOT PROVEN: no quote, or a quote is not in the book', nichtGefunden: 'The model found no answer in the book.', hinweisPruef: 'The app checks the wording only, not whether it supports the statement.',
        falsch: 'not in the book', teilweise: 'Sources found, but something quoted in the answer is not worded like that in the book', belege: 'Sources from the book ({n})', fremd: 'Quoted in the answer', danach: 'Cost: {k} · {i} tokens in, {o} out{c} · {m}', cache: ', {n} from cache', abbruch: 'Stopped.', fehler: 'Not answered: {e}', abgeschnitten: 'The answer was cut off by the length limit. Raise “Max. answer tokens”.',
        e_drm: 'This book is copy-protected (DRM) and cannot be read.', e_scanned: 'This PDF has no text, only images.', e_empty: 'No text found in this file.', e_unsupported: 'This file type is not supported.', e_gone: 'This book is no longer in the library.', e_andere: 'Could not read: {e}', entferntFrage: 'Tap again to remove', speicher: 'Not saved: {e}', alles: 'The whole book goes to the model.',
    },
    de: {
        sub: 'ein Buch befragen', hQuelle: '1 · Quelle', hModell: '2 · Modell und Kosten', hFrage: '3 · Frage und Antwort', buch: 'Buch', waehlen: 'Buch wählen …', gDoc: 'docHeinz-Bibliothek', gImp: 'Hier importiert',
        import: 'Datei importieren', entfernen: 'Entfernen', ausschnitt: 'Nur einen Teil senden', von: 'Von Abschnitt', bis: 'Bis Abschnitt', anbieter: 'Anbieter', filter: 'Modelle filtern', modell: 'Modell', modellWahl: 'Modell wählen …',
        zdr: 'Zero Data Retention (OpenRouter)', regler: 'Regler', temp: 'Temperatur', maxTok: 'Max. Antwort-Token', jeToken: 'Zeichen je Token', zeigen: 'Das bekommt die KI zu sehen', frage: 'Frage', senden: 'Senden', stopp: 'Stopp', leeren: 'Unterhaltung leeren',
        lesen: 'Lese das Buch …', seite: 'Lese Seite {n} von {m} …', groesse: '{a} Abschnitte · {z} Zeichen · rund {t} Token', ohneText: '{n} Seiten ohne Text (Scans) fehlen.', teil: 'Gesendet werden Abschnitt {a} bis {b}: {x} – {y}',
        online: '„Online erlauben“ ist aus. Schalte es im Heinz Dashboard ein und komm zurück.', key: 'Für diesen Anbieter fehlt der API-Schlüssel. Trage ihn im Heinz Dashboard ein.', listeFehler: 'Modellliste nicht geladen: {e}',
        geht: 'Verlässt das Gerät: der ganze Text von „{titel}“ ({z} Zeichen, rund {t} Token), deine Frage{v}. Er geht bei jeder Frage wieder mit.', gehtTeil: 'Verlässt das Gerät: ein Teil von „{titel}“ ({z} Zeichen, rund {t} Token), deine Frage{v}. Er geht bei jeder Frage wieder mit.', mitVerlauf: ' und {n} frühere Fragen mit Antworten',
        kosten: 'Schätzung: {k} je Frage (Eingabe und bis zu {a} Antwort-Token). Ohne Cache-Rabatt.', zuGross: 'Zu groß für dieses Modell: rund {t} Token, Grenze {g}. Wähle ein Modell mit größerem Fenster oder sende nur einen Teil.', unbekannt: 'Der Anbieter nennt für dieses Modell kein Kontextfenster. Er kann das Buch ablehnen oder kürzen.',
        wartet: 'Das Modell liest …', belegt: 'Zitate im Buch gefunden', nichtBelegt: 'NICHT BELEGT: kein Zitat, oder ein Zitat steht nicht im Buch', nichtGefunden: 'Das Modell hat im Buch keine Antwort gefunden.', hinweisPruef: 'Die App prüft nur den Wortlaut, nicht ob er die Aussage trägt.',
        falsch: 'steht nicht im Buch', teilweise: 'Belege gefunden, aber ein Zitat in der Antwort steht so nicht im Buch', belege: 'Belege aus dem Buch ({n})', fremd: 'In der Antwort zitiert', danach: 'Kosten: {k} · {i} Token rein, {o} raus{c} · {m}', cache: ', davon {n} aus dem Cache', abbruch: 'Gestoppt.', fehler: 'Nicht beantwortet: {e}', abgeschnitten: 'Die Antwort wurde an der Längengrenze abgeschnitten. Erhöhe „Max. Antwort-Token“.',
        e_drm: 'Dieses Buch ist kopiergeschützt (DRM) und kann nicht gelesen werden.', e_scanned: 'Dieses PDF hat keinen Text, nur Bilder.', e_empty: 'In der Datei steht kein Text.', e_unsupported: 'Dieser Dateityp wird nicht unterstützt.', e_gone: 'Dieses Buch ist nicht mehr in der Bibliothek.', e_andere: 'Nicht lesbar: {e}', entferntFrage: 'Zum Entfernen nochmal tippen', speicher: 'Nicht gespeichert: {e}', alles: 'Das ganze Buch geht an das Modell.',
    },
};
const t = (k, v) => H.t(D, k, v);
const $ = id => document.getElementById(id);
const el = (tag, props, ...kinder) => { const e = Object.assign(document.createElement(tag), props); e.append(...kinder); return e; };
const zahl = n => n.toLocaleString(H.lang === 'de' ? 'de-DE' : 'en-US');
const SET = 'heinz_buchfrage_einstellungen', GESPR = 'heinz_buchfrage_gespraeche', MAX_GESPEICHERT = 20, MAX_BUECHER = 10;

const S = { buch: null, docheinz: [], importiert: [], modelle: [], lauf: null, ladung: 0, liste: 0 };
let set = {};

/* ---- Meldung, Einstellungen, Gespräche ---- */
function meldung(text, art = '') { const m = $('msg'); m.className = 'notice' + (art ? ' ' + art : ''); m.textContent = text; m.hidden = !text; }
function merke() {
    set = { buch: S.buch ? S.buch.id : set.buch || '', anbieter: $('anbieter').value, modell: $('modell').value || set.modell || '', zdr: $('zdr').checked, temp: $('temp').value, maxtok: $('maxtok').value, zjt: $('jetoken').value };
    HeinzStore.set(SET, set);
}
const alleGespraeche = () => HeinzStore.get(GESPR, {}) || {};
const runden = () => (S.buch && alleGespraeche()[S.buch.id] || {}).runden || [];
async function speichere(buchId, titel, neu) {
    const g = alleGespraeche();
    if (neu === null) delete g[buchId];
    else g[buchId] = { titel, ts: Date.now(), runden: [...((g[buchId] || {}).runden || []), neu].slice(-MAX_GESPEICHERT) };
    for (const k of Object.keys(g).sort((a, b) => g[b].ts - g[a].ts).slice(MAX_BUECHER)) delete g[k];
    await HeinzStore.set(GESPR, g);
}

/* ---- Quelle ---- */
async function ladeListen() {
    try { S.docheinz = await docheinzListe(); } catch { S.docheinz = []; }
    try { S.importiert = await DB.alle(); } catch (e) { S.importiert = []; meldung(t('speicher', { e: e.message }), 'err'); }
    zeichneBuecher();
}
function zeichneBuecher() {
    const s = $('buch'), opt = (v, n) => el('option', { value: v, textContent: n });
    const gruppe = (label, l) => (l.length ? [el('optgroup', { label }, ...l)] : []);
    s.replaceChildren(opt('', t('waehlen')),
        ...gruppe(t('gDoc'), S.docheinz.map(b => opt('dh:' + b.id, b.titel + (b.autor ? ' · ' + b.autor : '')))),
        ...gruppe(t('gImp'), S.importiert.map(b => opt(b.id, b.titel))));
    s.value = S.buch ? S.buch.id : '';
}
const lesefehler = e => meldung(D.en['e_' + e.code] ? t('e_' + e.code) : t('e_andere', { e: e.message }), 'err');
const fortschritt = ({ seite, seiten }) => meldung(t('seite', { n: seite, m: seiten }));

async function waehle(id) {
    const ladung = ++S.ladung;
    S.buch = null; zeichne();
    if (!id) { set.buch = ''; merke(); return; }
    meldung(t('lesen'));
    try {
        const b = id.startsWith('dh:') ? await docheinzBuch(id.slice(3), { onSeite: fortschritt }) : await DB.hole(id);
        if (ladung !== S.ladung) return;
        if (!b) throw Object.assign(new Error('gone'), { code: 'gone' });
        nimm({ ...b, id });
    } catch (e) { if (ladung === S.ladung) { lesefehler(e); zeichneBuecher(); } }
}
function nimm(b) {
    S.buch = b;
    $('von').value = 1; $('bis').value = b.abschnitte.length;
    meldung(b.ohneText ? t('ohneText', { n: b.ohneText }) : '', 'warn');
    zeichneBuecher(); zeichne(); merke();
}
async function importiere(file) {
    const ladung = ++S.ladung;
    meldung(t('lesen'));
    try {
        const b = await liesDatei(file, file.name, { onSeite: fortschritt });
        const buch = { ...b, id: 'b:' + Date.now().toString(36), hinzu: Date.now() };
        try { await DB.lege(buch); } catch (e) { throw new Error(t('speicher', { e: e.message })); }
        S.importiert = await DB.alle();
        if (ladung === S.ladung) nimm(buch);
    } catch (e) { if (ladung === S.ladung) lesefehler(e); }
}

/* ---- Modell ---- */
const cloud = () => P.list().filter(p => !p.local && p.baseUrl);
function zeichneAnbieter() {
    $('anbieter').replaceChildren(...cloud().map(p => el('option', { value: p.id, textContent: p.name })));
    $('anbieter').value = cloud().some(p => p.id === set.anbieter) ? set.anbieter : 'openrouter';
}
async function ladeModelle() {
    const id = $('anbieter').value, p = P.get(id), nr = ++S.liste;
    S.modelle = []; let fehler = '';
    zeichneModelle();
    if (p && P.onlineAllowed() && (!p.needsKey || P.getKey(id))) {
        try { const l = await P.models(id); if (nr !== S.liste) return; S.modelle = l; }
        catch (e) { if (nr !== S.liste) return; fehler = t('listeFehler', { e: e.message }); }
    }
    S.listeFehler = fehler;
    zeichneModelle(); zeichne();
}
function grenzenVon(modell) { const id = $('anbieter').value; return grenzen(P.modelRecord(id, modell), P.modelMeta(modell)); }
const kurzZahl = n => (n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'k');
function zeichneModelle() {
    const s = $('modell'), f = $('filter').value.trim().toLowerCase(), wahl = s.value || set.modell || '';
    const liste = S.modelle.filter(m => m.toLowerCase().includes(f) || m === wahl).sort((a, b) => a.localeCompare(b));
    s.replaceChildren(el('option', { value: '', textContent: t('modellWahl') }), ...liste.map(m => {
        const g = grenzenVon(m), k = g.eingabe || g.kontext;
        return el('option', { value: m, textContent: m.replace(/^models\//, '') + (k ? ' · ' + kurzZahl(k) : '') });
    }));
    s.value = liste.includes(wahl) ? wahl : '';
}

/* ---- Rechnen und Anzeigen ---- */
const teile = () => (S.buch ? auswahl(S.buch.abschnitte, +$('von').value, +$('bis').value).filter(a => a.text) : []);
const jeToken = () => +$('jetoken').value || ZEICHEN_JE_TOKEN;
const maxTok = () => Math.max(200, +$('maxtok').value || AUSGABE);
const preis = (anbieter, modell) => preisFuer(HeinzCaps.data && HeinzCaps.data(), anbieter, modell, P.modelRecord(anbieter, modell));

function stand() {
    const anbieter = $('anbieter').value, modell = $('modell').value, p = P.get(anbieter), tl = teile();
    const m = S.buch ? nachrichten(S.buch.titel, tl, runden(), $('frage').value.trim(), H.lang) : [];
    const tokensIn = tokens(zeichenDerNachrichten(m), jeToken());
    const g = modell ? passt(grenzenVon(modell), tokensIn, maxTok()) : { status: '', grenze: null };
    const bereit = !P.onlineAllowed() ? 'online' : p && p.needsKey && !P.getKey(anbieter) ? 'key' : '';
    return { anbieter, modell, tl, m, tokensIn, g, bereit };
}
function zeichne() {
    const b = S.buch;
    $('weg').hidden = !b || b.id.startsWith('dh:');
    $('ausschnitt').hidden = !b;
    $('zeigen').hidden = !b;
    $('zdrzeile').hidden = $('anbieter').value !== 'openrouter';
    const s = stand(), ganz = b && s.tl.length === b.abschnitte.filter(a => a.text).length;
    const z = zeichenVon(s.tl), buchTok = tokens(z, jeToken());
    $('groesse').textContent = b ? t('groesse', { a: zahl(b.abschnitte.length), z: zahl(zeichenVon(b.abschnitte)), t: zahl(tokens(zeichenVon(b.abschnitte), jeToken())) }) : '';
    $('vonbis').textContent = b && s.tl.length ? t('teil', { a: s.tl[0].nr, b: s.tl[s.tl.length - 1].nr, x: s.tl[0].titel, y: s.tl[s.tl.length - 1].titel }) : '';
    const h = s.bereit ? t(s.bereit) : S.listeFehler ? S.listeFehler : s.g.status === 'zuGross' ? t('zuGross', { t: zahl(s.tokensIn), g: zahl(s.g.grenze) }) : s.g.status === 'unbekannt' ? t('unbekannt') : '';
    $('hinweis').textContent = h; $('hinweis').hidden = !h;
    let kosten = '', usd = null;
    if (b) {
        const n = Math.min(runden().length, MAX_RUNDEN);
        kosten = t(ganz ? 'geht' : 'gehtTeil', { titel: b.titel, z: zahl(z), t: zahl(buchTok), v: n ? t('mitVerlauf', { n }) : '' });
        if (s.modell) {
            usd = schaetzeLesen(preis(s.anbieter, s.modell), { zeichen: s.tokensIn * 3, ausgabeToken: maxTok() }).usd;   // kosten.js rechnet mit 3 Zeichen je Token
            kosten += '\n' + t('kosten', { k: formatUsd(usd, H.lang), a: zahl(maxTok()) });
        }
    }
    $('kosten').textContent = kosten;
    $('sendtext').textContent = t('senden') + (usd !== null ? ' (≈ ' + formatUsd(usd, H.lang) + ')' : '');
    $('senden').disabled = !!S.lauf || !b || !s.tl.length || !s.modell || !!s.bereit || s.g.status === 'zuGross' || !$('frage').value.trim();
    $('stopp').hidden = !S.lauf;
    zeichneVerlauf();
}

/** Antwort als Markdown (HeinzMarkdown maskiert HTML); [S12] wird zum antippbaren Verweis auf den Abschnitt. */
function antwort(text) {
    const box = el('div', { className: 'bf-a', innerHTML: HeinzMarkdown.parse(text) });
    const w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), knoten = [];
    while (w.nextNode()) if (/\[S\d+\]/.test(w.currentNode.data)) knoten.push(w.currentNode);
    for (const k of knoten) {
        k.replaceWith(...k.data.split(/\[S(\d+)\]/).map((x, i) => {
            if (!(i % 2)) return x;
            const ref = el('button', { type: 'button', className: 'bf-ref', textContent: x });
            ref.onclick = () => zeigeStelle({ nr: Number(x), zitat: '' });
            return ref;
        }));
    }
    return box;
}
function karte(b) {
    const k = el('button', { type: 'button', className: 'bf-beleg' + (b.ok ? '' : ' falsch') },
        el('span', { className: 'bf-wo', textContent: b.ok ? b.titel : t('falsch') }), el('span', { textContent: '„' + b.zitat + '“' }));
    if (b.ok) k.onclick = () => zeigeStelle(b);
    return k;
}
function zeichneVerlauf() {
    const l = runden();
    $('leeren').hidden = !l.length || !!S.lauf;
    const offen = new Set([...$('verlauf').querySelectorAll('details[open]')].map(d => d.dataset.n));
    $('verlauf').replaceChildren(...l.map((r, n) => {
        const box = el('div', { className: 'bf-runde' }, el('div', { className: 'bf-q', textContent: r.frage }));
        if (r.status !== 'nichtGefunden') box.append(antwort(r.text));
        box.append(el('div', { className: 'notice ' + (r.status === 'belegt' ? 'ok' : 'warn'), textContent: t(r.status) }));
        for (const b of r.belege.filter(b => !b.ok)) box.append(karte(b));
        for (const f of r.fremd) box.append(el('div', { className: 'bf-beleg falsch' }, el('span', { className: 'bf-wo', textContent: t('fremd') }), el('span', { textContent: '„' + f + '“' })));
        const gut = r.belege.filter(b => b.ok);
        if (gut.length) {
            const d = el('details', { open: offen.has(String(n)) }, el('summary', { textContent: t('belege', { n: gut.length }) }), el('div', { className: 'help', textContent: t('hinweisPruef') }), ...gut.map(karte));
            d.dataset.n = n;
            box.append(d);
        }
        if (r.abgeschnitten) box.append(el('div', { className: 'help', textContent: t('abgeschnitten') }));
        box.append(el('div', { className: 'help', textContent: t('danach', { k: formatUsd(r.usd, H.lang), i: zahl(r.tokensIn), o: zahl(r.tokensOut), c: r.cache ? t('cache', { n: zahl(r.cache) }) : '', m: r.modell }) }));
        return box;
    }));
}

/* ---- Blatt: Stelle und gesendeter Text ---- */
function blatt(titel, inhalt) { $('blatt-titel').textContent = titel; $('blatt-text').replaceChildren(...inhalt); H.sheetOpen('blatt'); }
function zeigeStelle(beleg) {
    const a = S.buch && S.buch.abschnitte[beleg.nr - 1];
    if (!a) return;
    // Zitat im Originaltext suchen (Leerraum und Groß/Klein frei); klappt das nicht, steht die Stelle ohne Markierung da.
    const muster = beleg.zitat.trim().split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
    const m = muster ? new RegExp(muster, 'i').exec(a.text) : null;
    const mark = m ? el('mark', { textContent: m[0] }) : null;
    blatt(a.titel, m ? [a.text.slice(0, m.index), mark, a.text.slice(m.index + m[0].length)] : [a.text]);
    if (mark) requestAnimationFrame(() => mark.scrollIntoView({ block: 'center' }));
}

/* ---- Senden ---- */
async function senden() {
    const s = stand(), frage = $('frage').value.trim(), buch = S.buch;
    if (S.lauf || !buch || !frage || !s.modell || s.bereit || s.g.status === 'zuGross') return;
    merke();
    const ac = S.lauf = new AbortController();
    $('status').textContent = t('wartet'); zeichne();
    try {
        const res = await P.chat(s.anbieter, {
            model: s.modell, messages: s.m, stream: true, signal: ac.signal,
            options: { temperature: $('temp').value === '' ? 0.2 : +$('temp').value, num_predict: maxTok() },
            extra: s.anbieter === 'openrouter' && $('zdr').checked ? { provider: { zdr: true } } : undefined,
        });
        if (!res.text) throw new Error('empty');
        const u = (P.lastExchange && P.lastExchange.usage) || {}, st = res.stats || {};
        const nach = kostenNachher(preis(s.anbieter, s.modell), st, u);
        const p = pruefe(res.text, s.tl, [buch.titel]);
        await speichere(buch.id, buch.titel, {
            frage, antwort: res.text, status: p.status, text: p.text, belege: p.belege, fremd: p.fremd, usd: nach.usd,
            tokensIn: st.promptTokens || 0, tokensOut: st.outputTokens || 0, cache: (u.prompt_tokens_details && u.prompt_tokens_details.cached_tokens) || u.cachedContentTokenCount || 0,
            modell: s.modell.replace(/^models\//, ''), abgeschnitten: st.finishReason === 'length' || st.finishReason === 'MAX_TOKENS',
        });
        $('frage').value = ''; $('status').textContent = '';
    } catch (e) {
        $('status').textContent = e.name === 'AbortError' ? t('abbruch') : t('fehler', { e: e.message });
    } finally { S.lauf = null; zeichne(); }
}

/* ---- Start ---- */
function sprache() {
    for (const e of document.querySelectorAll('[data-i]')) e.textContent = t(e.dataset.i);
    zeichneBuecher(); zeichneModelle(); zeichne();
}
async function start() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    await HeinzStore.open();
    set = HeinzStore.get(SET, {}) || {};
    try { await HeinzCaps.load(); } catch { /* ohne Daten: Preis unbekannt */ }
    $('zdr').checked = set.zdr !== false;
    $('temp').value = set.temp !== undefined && set.temp !== '' ? set.temp : 0.2;
    $('maxtok').value = set.maxtok || AUSGABE;
    $('jetoken').value = set.zjt || ZEICHEN_JE_TOKEN;
    zeichneAnbieter();
    sprache();
    H.onLang(sprache);
    H.enhanceSelects();

    $('buch').onchange = () => waehle($('buch').value);
    $('datei').onchange = () => { const f = $('datei').files[0]; $('datei').value = ''; if (f) importiere(f); };
    let sicher = 0;
    $('weg').onclick = async () => {
        if (Date.now() - sicher > 4000) { sicher = Date.now(); meldung(t('entferntFrage'), 'warn'); return; }
        const id = S.buch.id;
        await DB.loesche(id); await speichere(id, '', null);
        S.buch = null; set.buch = ''; merke(); S.importiert = await DB.alle(); meldung(''); zeichneBuecher(); zeichne();
    };
    $('anbieter').onchange = () => { set.modell = ''; $('modell').value = ''; $('filter').value = ''; ladeModelle().then(merke); };
    $('filter').oninput = () => { zeichneModelle(); zeichne(); };
    $('modell').onchange = () => { set.modell = $('modell').value; merke(); zeichne(); };
    for (const id of ['von', 'bis', 'frage']) $(id).oninput = zeichne;
    for (const id of ['zdr', 'temp', 'maxtok', 'jetoken']) $(id).onchange = () => { merke(); zeichne(); };
    $('zeigen').onclick = () => blatt(t('zeigen'), [buchText(teile())]);
    $('blatt-zu').onclick = H.sheetClose;
    $('senden').onclick = senden;
    $('stopp').onclick = () => S.lauf && S.lauf.abort();
    $('leeren').onclick = async () => { await speichere(S.buch.id, '', null); zeichne(); };
    window.addEventListener('pageshow', e => { if (e.persisted) { ladeListen(); ladeModelle(); } });

    await ladeListen();
    document.documentElement.dataset.buchfrage = 'ready';
    ladeModelle();
    if (set.buch) waehle(set.buch);
}
start();
