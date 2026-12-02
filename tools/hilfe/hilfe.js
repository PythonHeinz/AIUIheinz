/* tools/hilfe/hilfe.js – „Frag Heinz“ (Phase 1): Suche im Handbuch ohne Modell. Quelle: docs/benutzer/ über lib/hilfe/ (HeinzHilfe).
 * Treffer sind Kapitelkarten mit Auszug, Stand und Pfad; Tippen öffnet das Kapitel im Handbuch (/tools/handbuch/index.html?k=<id>).
 * Steht nichts im Handbuch, sagt die Seite das. Optional (Schalter, Standard aus): Suche nach Bedeutung über lib/embed/ (lokaler Index, nur nach Bestätigung aufgebaut). Es geht nichts nach außen. ES module, keine Kreise. */
import { HeinzProviders as PV } from '/lib/providers.js';
import { beantworte } from '/lib/hilfe/antwort.js';
import { laden, sucheHybrid, setzeBedeutung, quelle, stand, vorschlaege, module } from '/lib/hilfe/index.js';

const Heinz = window.Heinz;
const D = {
    en: { sub: 'ask heinz', intro: 'Ask in your own words. The answer comes from the manual on this device, no model needed. The manual is written in German so far.', ph: 'e.g. How do I attach a photo?', go: 'Search',
        loading: 'Loading the manual …', fail: 'The manual could not be loaded ({m}).', none: 'Nothing about this in the manual. Try other words, or open the manual.', open: 'Open manual', hint: 'Try asking', folgt: 'The chapter for this is not written yet: {t}.', ch: 'Chapter', more: 'Possibly related', ctx: 'Asked from {t}', ctxOff: 'Search everything',
        sem: 'Search by meaning', semOff: 'off', semOn: 'on', semBuild: 'Index is built on this device', semNeed: 'Building the index needs an embedding model on this device (about 274 MB to 1.3 GB, depending on the model) and about {s} of storage. The manual has {n} passages; on the Pixel 9 Pro this took about 40 seconds. Nothing leaves the device.', semGo: 'Build index', semCancel: 'Cancel', semStop: 'Stop', semProg: 'Building … {a} of {b}', semDone: 'Index is ready.', semStopped: 'Stopped. The index is incomplete and not used yet; switching on again resumes.', semNoModel: 'No embedding model found. Load one in Ollama or LiteRT-LM first (see Setup). Meaning search stays off.', semErr: 'Meaning search failed ({m}). Word search keeps working.', semDel: 'Delete index', semStale: 'The manual has changed; the index must be rebuilt.', semNoLib: 'Meaning search is not available in this version.', miss: 'Not found?', missDone: 'Saved on this device. Thanks.', missCopy: 'Copy list ({n})', missCopied: 'List copied.', byMeaning: 'also by meaning',
        ai: 'Write an answer', aiBusy: 'Writing …', aiStop: 'Stop', aiWith: 'with {m}', aiNote: 'Written by a model from the passages above. It can be wrong; check the chapter.', aiNoModel: 'No model available. Start Ollama or LiteRT-LM, or switch on "Allow online".', aiErr: 'The model did not answer ({m}). The chapters above still apply.', aiStopped: 'Stopped.', aiNoAnswer: 'The passages above do not answer this. Try other words, or tap "Not found?" so the manual can be improved.', aiModel: 'Model for the answer', aiOnline: 'online', aiFound: 'Found: {a}', aiNone: 'not reachable', aiRefresh: 'Search again', aiLitertHint: 'LiteRT-LM not found. Start it in Termux: litert-lm serve --cors-origin http://localhost:3000', aiCloud: 'Your question and the passages go to {m}.', aiRead: 'Chapters used',
        semModel: 'Engine and model for the index', semNoList: 'No embedding model found on Ollama or LiteRT-LM.', semResume: 'Continue building', semPart: 'Index incomplete ({a} of {b}).', semStart: 'Starting … the engine loads the model first.', semSec: '{s} s running', semWith: 'with {m}' },
    de: { sub: 'frag heinz', intro: 'Frag in eigenen Worten. Die Antwort kommt aus dem Handbuch auf diesem Gerät, ein Modell ist nicht nötig. Das Handbuch liegt bisher nur auf Deutsch vor.', ph: 'z. B. Wie hänge ich ein Foto an?', go: 'Suchen',
        loading: 'Handbuch wird geladen …', fail: 'Das Handbuch konnte nicht geladen werden ({m}).', none: 'Dazu steht nichts im Handbuch. Versuche andere Wörter oder öffne das Handbuch.', open: 'Handbuch öffnen', hint: 'Zum Beispiel fragen', folgt: 'Das Kapitel dazu ist noch nicht geschrieben: {t}.', ch: 'Kapitel', more: 'Vielleicht verwandt', ctx: 'Gefragt aus {t}', ctxOff: 'Überall suchen',
        sem: 'Suche nach Bedeutung', semOff: 'aus', semOn: 'an', semBuild: 'Der Index wird auf diesem Gerät gebaut', semNeed: 'Zum Aufbau des Index braucht es ein Einbettungsmodell auf diesem Gerät (rund 274 MB bis 1,3 GB, je nach Modell) und etwa {s} Speicher. Das Handbuch hat {n} Abschnitte; auf dem Pixel 9 Pro dauerte das etwa 40 Sekunden. Es verlässt nichts das Gerät.', semGo: 'Index aufbauen', semCancel: 'Abbrechen', semStop: 'Stoppen', semProg: 'Aufbau … {a} von {b}', semDone: 'Der Index ist bereit.', semStopped: 'Gestoppt. Der Index ist unvollständig und wird noch nicht genutzt; beim erneuten Einschalten geht es weiter.', semNoModel: 'Kein Einbettungsmodell gefunden. Lade zuerst eins in Ollama oder LiteRT-LM (siehe Einrichtung). Die Suche nach Bedeutung bleibt aus.', semErr: 'Die Suche nach Bedeutung ist fehlgeschlagen ({m}). Die Wortsuche funktioniert weiter.', semDel: 'Index löschen', semStale: 'Das Handbuch hat sich geändert; der Index muss neu gebaut werden.', semNoLib: 'Die Suche nach Bedeutung gibt es in dieser Version nicht.', miss: 'Nicht gefunden?', missDone: 'Auf diesem Gerät gemerkt. Danke.', missCopy: 'Liste kopieren ({n})', missCopied: 'Liste kopiert.', byMeaning: 'auch nach Bedeutung',
        ai: 'Antwort formulieren', aiBusy: 'Schreibt …', aiStop: 'Stoppen', aiWith: 'mit {m}', aiNote: 'Von einem Modell aus den Abschnitten oben formuliert. Es kann sich irren; prüfe das Kapitel.', aiNoModel: 'Kein Modell erreichbar. Starte Ollama oder LiteRT-LM oder schalte „Online erlauben“ ein.', aiErr: 'Das Modell hat nicht geantwortet ({m}). Die Kapitel oben gelten weiter.', aiStopped: 'Gestoppt.', aiNoAnswer: 'Die Abschnitte oben beantworten das nicht. Versuche andere Wörter oder tippe auf „Nicht gefunden?“, damit das Handbuch besser wird.', aiModel: 'Modell für die Antwort', aiOnline: 'online', aiFound: 'Gefunden: {a}', aiNone: 'nicht erreichbar', aiRefresh: 'Neu suchen', aiLitertHint: 'LiteRT-LM nicht gefunden. In Termux starten: litert-lm serve --cors-origin http://localhost:3000', aiCloud: 'Deine Frage und die Abschnitte gehen an {m}.', aiRead: 'Verwendete Kapitel',
        semModel: 'Engine und Modell für den Index', semNoList: 'Weder Ollama noch LiteRT-LM meldet ein Einbettungsmodell.', semResume: 'Aufbau fortsetzen', semPart: 'Index unvollständig ({a} von {b}).', semStart: 'Startet … die Engine lädt zuerst das Modell.', semSec: '{s} s Laufzeit', semWith: 'mit {m}' }
};
const t = (k, v) => Heinz.t(D, k, v);
const $ = (id) => document.getElementById(id);
const esc = (s) => Heinz.esc(s);
const state = { frage: '', ergebnis: null, bereit: false, fehler: '', von: '', vonName: null, vonEntry: '', sem: { modelle: [], wahl: 0, wahlText: '', teil: null, t0: 0, gesamt: 0, lib: null, anbieter: null, zustand: 'aus', plan: null, bau: null, meldung: '', fort: null, token: 0 }, nr: 0, vermisst: false, kopiert: false,
    ai: { modelle: null, wahl: 0, ac: null, text: '', ergebnis: null, fehler: '', laeuft: false, nr: 0 } };
const VERMISST = 'heinz_hilfe_vermisst';
const vermisstListe = () => { const l = Heinz.lsGet(VERMISST, []); return Array.isArray(l) ? l : []; };
const VON_OK = /^[a-z0-9_-]{1,40}$/;   // werkzeug id from ?von=, never put into HTML unchecked
async function ladeVon() {
    const v = (new URLSearchParams(location.search).get('von') || '').toLowerCase(); if (!VON_OK.test(v)) return;
    state.von = v; state.vonName = { en: v, de: v };
    try { const r = await fetch('/api/tools'), l = await r.json(), tool = (l.tools || l).find(x => x.id === v); if (tool) { state.vonName = tool.name || state.vonName; state.vonEntry = tool.entry ? '/' + String(tool.entry).replace(/^\//, '') : ''; } } catch (e) { /* the id alone is enough */ }
}
const geprueft = () => { try { const m = Heinz.store('handbuch').get('marks', {}); return Object.keys(m).filter(k => m[k] && m[k].ok); } catch (e) { return []; } };

function render() {
    $('intro').textContent = t('intro'); $('q').placeholder = t('ph'); $('go').textContent = t('go');
    $('ctx').innerHTML = state.von ? '<span>' + esc(t('ctx', { t: Heinz.pick(state.vonName) || state.von })) + '</span> <button type="button" class="pill" id="ctx-off">' + esc(t('ctxOff')) + '</button>' : '';
    $('msg').textContent = state.fehler ? t('fail', { m: state.fehler }) : state.bereit ? '' : t('loading');
    const vs = state.bereit && !state.ergebnis ? vorschlaege({ max: 6 }) : [];
    $('vorschlaege').innerHTML = vs.length ? '<div class="caps" style="width:100%">' + esc(t('hint')) + '</div>' + vs.map(v => '<button type="button" class="pill" data-q="' + esc(v.frage) + '">' + esc(v.frage) + '</button>').join('') : '';
    const r = state.ergebnis; let h = '';
    if (r) {
        if (r.zustand === 'folgt') h += '<div class="hl-n">' + esc(t('folgt', { t: r.folgt.map(x => x.id + ' ' + x.titel).join(', ') })) + '</div>';
        else if (r.zustand === 'leer') h += '<div class="hl-n">' + esc(t('none')) + '</div>';
        r.treffer.forEach(function (k, i) {
            h += '<button type="button" class="hl-k' + (i === 0 ? ' top' : '') + '" data-id="' + esc(k.id) + '"><div class="hl-kt"><span class="hl-id">' + esc(k.id) + '</span><span class="hl-t">' + esc(k.titel) + '</span></div>' +
                (k.pfad && k.pfad !== 'außerhalb der App' ? '<div class="hl-pfad">' + esc(k.pfad) + '</div>' : '') + '<p class="hl-a">' + esc(k.auszug) + '</p>' + (k.hinweis ? '<p class="hl-h">' + esc(k.hinweis) + '</p>' : '') + '</button>';
        });
        if (r.zustand === 'ok' && r.folgt.length) h += '<div class="hl-n">' + esc(t('folgt', { t: r.folgt.map(x => x.id + ' ' + x.titel).join(', ') })) + '</div>';
    }
    $('treffer').innerHTML = h;
    renderSem(); renderVermisst(); renderAi();
}

const fmtMB = (b) => b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB';
function renderSem() {
    const m = state.sem, an = !!(m.lib && m.lib.an()), z = m.zustand;
    let h = '<div class="hl-sw"><span class="hl-swt"><b>' + esc(t('sem')) + '</b><small>' + esc(!m.lib ? t('semNoLib') : an ? (z === 'bereit' ? t('semOn') : z === 'aufbau' || z === 'kein-index' || z === 'veraltet' || z === 'unbekannt' ? t('semBuild') : t('semOn')) : t('semOff')) + '</small></span>' +
        '<label class="sw"><input type="checkbox" id="sem-sw"' + (an ? ' checked' : '') + (m.lib ? '' : ' disabled') + '><i></i></label></div>';
    if (m.bau) {
        const f = m.fort || { fertig: 0, gesamt: m.gesamt || 0 }, sek = Math.round((Date.now() - m.t0) / 1000);
        h += '<div class="hl-n" id="sem-prog">' + esc(t('semProg', { a: f.fertig, b: f.gesamt })) + '<progress class="hl-bar" max="' + (f.gesamt || 1) + '" value="' + f.fertig + '"></progress>' +
            '<small>' + esc((f.fertig ? '' : t('semStart') + ' ') + t('semSec', { s: sek }) + (m.wahlText ? ' · ' + t('semWith', { m: m.wahlText }) : '')) + '</small> <button type="button" class="pill" id="sem-stop">' + esc(t('semStop')) + '</button></div>';
    } else if (m.plan) {
        h += '<div class="hl-n" id="sem-plan">' + esc(t('semNeed', { s: fmtMB(m.plan.bytes), n: m.plan.stuecke })) +
            (m.modelle.length ? '<label class="hl-sel">' + esc(t('semModel')) + '<select id="sem-model">' + m.modelle.map((x, i) => '<option value="' + i + '"' + (i === m.wahl ? ' selected' : '') + '>' + esc(x.engine + ' · ' + x.model) + '</option>').join('') + '</select></label>' : '<p>' + esc(t('semNoList')) + '</p>') +
            '<div class="hl-btns"><button type="button" class="pill acc" id="sem-go"' + (m.modelle.length ? '' : ' disabled') + '>' + esc(t(m.teil ? 'semResume' : 'semGo')) + '</button> <button type="button" class="pill" id="sem-cancel">' + esc(t('semCancel')) + '</button></div></div>';
    } else if (an && (z === 'aufbau' || z === 'kein-index' || z === 'veraltet')) {
        h += '<div class="hl-n" id="sem-todo">' + (m.teil ? esc(t('semPart', { a: m.teil.fertig, b: m.teil.gesamt })) + ' ' : '') + '<div class="hl-btns"><button type="button" class="pill acc" id="sem-resume">' + esc(t(m.teil ? 'semResume' : 'semGo')) + '</button></div></div>';
    }
    if (m.meldung) h += '<div class="hl-n" id="sem-msg">' + esc(m.meldung) + '</div>';
    if (m.lib && !m.bau && !m.plan && (z === 'bereit' || z === 'veraltet' || z === 'aufbau')) h += '<div class="hl-btns"><button type="button" class="pill" id="sem-del">' + esc(t('semDel')) + '</button></div>';
    $('sem').innerHTML = h;
}
function renderAi() {
    const a = state.ai, r = state.ergebnis, ok = r && r.treffer && r.treffer.length;
    if (!ok) { $('antwort').innerHTML = ''; return; }
    if (!a.modelle && !a.laedt) { a.laedt = true; aiModelle().then(() => { a.laedt = false; renderAi(); }); }
    const w = a.modelle && a.modelle[a.wahl], wt = w ? w.provider + ' · ' + w.model : '';
    let h = '';
    if (a.laeuft) h += '<div class="hl-ai"><p class="hl-at">' + esc(a.text || t('aiBusy')) + '</p><div class="hl-btns"><button type="button" class="pill" id="ai-stop">' + esc(t('aiStop')) + '</button><small>' + esc(t('aiWith', { m: wt })) + '</small></div></div>';
    else if (a.ergebnis && a.ergebnis.keineAntwort) h += '<div class="hl-n">' + esc(t('aiNoAnswer') + ' ' + t('aiWith', { m: a.ergebnis.mit || wt })) + '</div>';
    else if (a.ergebnis && a.ergebnis.zustand === 'ok') h += '<div class="hl-ai"><p class="hl-at">' + esc(a.ergebnis.text) + '</p><div class="hl-btns">' + a.ergebnis.verweise.map(id => '<button type="button" class="pill" data-id="' + esc(id) + '">' + esc(id) + '</button>').join('') + '</div><small>' + esc(t('aiNote') + ' ' + t('aiWith', { m: a.ergebnis.mit || wt })) + '</small></div>';
    else if (a.fehler) h += '<div class="hl-n">' + esc(a.fehler) + '</div>';
    if (!a.laeuft) h += '<div class="hl-btns"><button type="button" class="pill acc" id="ai-go"' + (a.modelle && !a.modelle.length ? ' disabled' : '') + '>' + esc(t('ai')) + '</button>' +
        (a.modelle && a.modelle.length ? '<label class="hl-sel">' + esc(t('aiModel')) + '<select id="ai-model">' + a.modelle.map((x, i) => '<option value="' + i + '"' + (i === a.wahl ? ' selected' : '') + '>' + esc(x.provider + ' · ' + x.model + (x.online ? ' · ' + t('aiOnline') : '')) + '</option>').join('') + '</select></label>' : '') + (a.stat ? '<small>' + esc(t('aiFound', { a: a.stat.filter(x => x.ok || x.local).map(x => x.id + (x.ok ? ' (' + x.n + ')' : ' ' + t('aiNone'))).join(', ') })) + '</small>' + (a.stat.some(x => x.id === 'litert' && !x.ok) ? '<small>' + esc(t('aiLitertHint')) + '</small>' : '') + '<button type="button" class="pill" id="ai-refresh">' + esc(t('aiRefresh')) + '</button>' : '') + (w && w.online ? '<small>' + esc(t('aiCloud', { m: w.provider })) + '</small>' : '') + '</div>';
    $('antwort').innerHTML = h;
}
async function aiModelle(neu) {
    const a = state.ai; if (a.modelle && !neu) return;
    const liste = [], stat = [];
    for (const p of PV.list()) {
        if (!(p.local || PV.onlineAllowed())) continue;
        try {
            const ms = await Promise.race([PV.models(p.id), new Promise((_, no) => setTimeout(() => no(new Error('zeit')), 2500))]);
            const namen = (ms || []).map(m => typeof m === 'string' ? m : (m.id || m.name || '')).filter(n => n && !/embed/i.test(n));
            namen.forEach(n => liste.push({ online: !p.local, provider: p.id, model: n })); stat.push({ id: p.id, n: namen.length, ok: true, local: !!p.local });
        } catch (e) { stat.push({ id: p.id, n: 0, ok: false, local: !!p.local }); /* Engine nicht erreichbar */ }
    }
    const vorher = a.modelle && a.modelle[a.wahl]; a.modelle = liste; a.stat = stat;
    const gem = vorher || Heinz.lsGet('heinz_hilfe_modell', null) || PV.activeModel();
    const i = gem ? a.modelle.findIndex(x => x.provider === gem.provider && x.model === gem.model) : -1;
    a.wahl = i >= 0 ? i : 0;
}
async function aiStart() {
    const a = state.ai, r = state.ergebnis; if (a.laeuft || !r) return;
    await aiModelle();
    const sel = document.getElementById('ai-model'); if (sel && a.modelle[+sel.value]) a.wahl = +sel.value;   // what the person sees is what runs
    const w = a.modelle[a.wahl]; if (!w) { a.fehler = t('aiNoModel'); renderAi(); return; }
    Heinz.lsSet('heinz_hilfe_modell', w); a.ac = new AbortController(); a.laeuft = true; a.text = ''; a.ergebnis = null; a.fehler = ''; const nr = ++a.nr; renderAi();
    const rt = PV.runtime(w.provider, w.model);
    const ergebnis = await beantworte(state.frage, r.treffer, module(), { sprache: Heinz.lang === 'de' ? 'de' : 'en', signal: a.ac.signal, onDelta: (d, all) => { if (nr === a.nr) { a.text = all; renderAi(); } },
        chat: async (req) => { await PV.prepare(w.provider, w.model); return PV.chat(w.provider, Object.assign({ model: w.model, options: rt.options, keepAlive: rt.keepAlive }, req, { options: rt.options })); } });
    if (nr !== a.nr) return;
    a.laeuft = false; a.ac = null;
    if (ergebnis.zustand === 'ok') a.ergebnis = Object.assign(ergebnis, { mit: w.provider + ' · ' + w.model }); else if (ergebnis.zustand === 'abgebrochen') a.fehler = t('aiStopped'); else a.fehler = t('aiErr', { m: ergebnis.fehler ? ergebnis.fehler.kind + (ergebnis.fehler.message ? ': ' + ergebnis.fehler.message : '') : '' });
    renderAi();
}
function renderVermisst() {
    const n = vermisstListe().length;
    $('vermisst').innerHTML = state.frage && state.bereit ? '<div class="hl-btns">' + (state.vermisst ? '<span class="help">' + esc(t('missDone')) + '</span>' : '<button type="button" class="pill" id="miss">' + esc(t('miss')) + '</button>') +
        (n ? ' <button type="button" class="pill" id="miss-copy">' + esc(state.kopiert ? t('missCopied') : t('missCopy', { n: n })) + '</button>' : '') + '</div>' : '';
}
function merkeVermisst() {
    const l = vermisstListe(), f = state.frage; if (f && !l.some(x => x.frage === f)) l.push({ frage: f, erwartet: [] });
    Heinz.lsSet(VERMISST, l.slice(-200)); state.vermisst = true; renderVermisst();
}
async function kopiereVermisst() {
    const text = JSON.stringify(vermisstListe(), null, 2);
    try { await navigator.clipboard.writeText(text); } catch (e) { const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e2) { /* nothing */ } ta.remove(); }
    state.kopiert = true; renderVermisst(); setTimeout(function () { state.kopiert = false; renderVermisst(); }, 2500);
}

// ---- Suche nach Bedeutung (Schalter, Standard aus) ----
async function semInit() {
    const m = state.sem;
    try { const mod = await import('/lib/embed/index.js'); m.lib = mod.HeinzEmbed; } catch (e) { m.lib = null; renderSem(); return; }
    m.anbieter = m.lib.fuerQuelle('handbuch', { stand: stand() });
    if (m.lib.an()) { setzeBedeutung(m.anbieter); try { m.zustand = await m.anbieter.pruefe(); } catch (e) { m.zustand = 'fehler'; } if (m.zustand === 'veraltet') m.meldung = t('semStale'); try { const st = await m.anbieter.status(); m.teil = m.zustand === 'aufbau' ? { fertig: st.fertig, gesamt: st.gesamt } : null; } catch (e) { m.teil = null; } }
    renderSem();
}
async function semModelle() {
    const m = state.sem, liste = [];
    for (const id of ['litert', 'ollama']) { try { (await PV.embedModels(id)).forEach(n => liste.push({ engine: id, model: n })); } catch (e) { /* Engine nicht erreichbar */ } }
    liste.sort((a, b) => (/embedding-?gemma-?(2|v2)/i.test(b.model) ? 1 : 0) - (/embedding-?gemma-?(2|v2)/i.test(a.model) ? 1 : 0));
    const w = PV.embedModel(); let i = liste.findIndex(x => x.engine === w.provider && x.model === w.model);
    m.modelle = liste; m.wahl = i >= 0 ? i : 0;
}
async function semPlan() {
    const m = state.sem; m.meldung = ''; m.plan = null;
    try { const q = quelle(), p = await m.lib.plane(q); await semModelle(); m.plan = { stuecke: p.stuecke, bytes: p.bytes }; } catch (e) { m.meldung = t('semErr', { m: String(e && e.message || e) }); semAus(true); }
    renderSem();
}
async function semAn() {
    const m = state.sem; if (!m.lib) return;
    m.lib.setzeAn(true); setzeBedeutung(m.anbieter); m.meldung = ''; m.plan = null;
    try { m.zustand = await m.anbieter.pruefe(); } catch (e) { m.zustand = 'fehler'; }
    if (m.zustand === 'bereit') { renderSem(); return; }
    if (m.zustand === 'veraltet') m.meldung = t('semStale');
    try { const st = await m.anbieter.status(); m.teil = m.zustand === 'aufbau' ? { fertig: st.fertig, gesamt: st.gesamt } : null; } catch (e) { m.teil = null; }
    await semPlan();
}
function semAus(meldungBehalten) {
    const m = state.sem; if (m.lib) m.lib.setzeAn(false); setzeBedeutung(null); m.zustand = 'aus'; m.plan = null; if (m.bau) m.bau.abort(); if (!meldungBehalten) m.meldung = '';
}
async function semBaue() {
    const m = state.sem; if (!m.lib || m.bau) return;
    const x = m.modelle[m.wahl]; if (x) PV.setEmbedModel(x.engine, x.model); m.wahlText = x ? x.engine + ' · ' + x.model : '';
    m.bau = new AbortController(); m.t0 = Date.now(); m.gesamt = m.plan ? m.plan.stuecke : 0; m.fort = { fertig: 0, gesamt: m.gesamt }; m.plan = null; m.meldung = ''; renderSem();
    const tick = setInterval(renderSem, 1000);
    try {
        const r = await m.lib.baue(quelle(), { stapel: 4, abbruch: m.bau.signal, onFortschritt: function (f) { m.fort = f; if (!m.bau.signal.aborted) renderSem(); } });
        m.bau = null; m.zustand = await m.anbieter.pruefe();
        if (r.zustand === 'bereit' && m.zustand === 'bereit') m.meldung = t('semDone');
        else if (r.zustand === 'abgebrochen') m.meldung = t('semStopped');
        else m.meldung = t('semErr', { m: m.zustand });
    } catch (e) {
        m.bau = null; const txt = String(e && e.message || e);
        if (/modell|model/i.test(txt) || m.zustand === 'kein-modell') { m.meldung = t('semNoModel'); semAus(true); } else m.meldung = t('semErr', { m: txt });
    }
    clearInterval(tick); m.fort = null; m.teil = null; try { const st = await m.anbieter.status(); if (m.zustand === 'aufbau') m.teil = { fertig: st.fertig, gesamt: st.gesamt }; } catch (e) { /* ignore */ }
    renderSem(); if (state.frage) frage(state.frage);
}
async function semLoesche() { const m = state.sem; if (!m.lib) return; try { await m.lib.verwirf('handbuch'); } catch (e) { /* ignore */ } semAus(false); renderSem(); if (state.frage) frage(state.frage); }

async function frage(text) {
    state.frage = String(text || '').trim(); $('q').value = state.frage; state.vermisst = false;
    if (state.ai.ac) state.ai.ac.abort(); Object.assign(state.ai, { laeuft: false, text: '', ergebnis: null, fehler: '' }); state.ai.nr++;
    const nr = ++state.nr;
    const o = { max: 4, sprache: Heinz.lang === 'de' ? 'de' : 'en', geprueft: geprueft(), bevorzuge: state.von ? ['werkzeug:' + state.von] : [] };
    let erg = null; if (state.frage) { try { erg = await sucheHybrid(state.frage, o); } catch (e) { erg = null; } }
    if (nr !== state.nr) return;   // eine neuere Frage ist schon unterwegs
    state.ergebnis = erg;
    if (erg && state.sem.lib && state.sem.lib.an()) { try { state.sem.zustand = state.sem.anbieter.zustand(); } catch (e) { /* ignore */ } }
    render();
    const u = new URL(location.href); if (state.frage) u.searchParams.set('q', state.frage); else u.searchParams.delete('q'); history.replaceState(history.state, '', u);
}

async function main() {
    await ladeVon();
    Heinz.header({ sub: { en: D.en.sub, de: D.de.sub }, back: state.vonEntry || '/' });
    render();
    $('ctx').addEventListener('click', function (e) { if (e.target.closest('#ctx-off')) { state.von = ''; const u = new URL(location.href); u.searchParams.delete('von'); history.replaceState(history.state, '', u); if (state.frage) frage(state.frage); else render(); } });
    $('form').addEventListener('submit', function (e) { e.preventDefault(); frage($('q').value); });
    $('vorschlaege').addEventListener('click', function (e) { const b = e.target.closest('[data-q]'); if (b) frage(b.getAttribute('data-q')); });
    $('treffer').addEventListener('click', function (e) { const b = e.target.closest('[data-id]'); if (b) location.href = '/tools/handbuch/index.html?k=' + encodeURIComponent(b.getAttribute('data-id')); });
    $('sem').addEventListener('change', function (e) { if (e.target.id !== 'sem-sw') return; if (e.target.checked) semAn(); else { semAus(false); renderSem(); if (state.frage) frage(state.frage); } });
    $('sem').addEventListener('click', function (e) { const id = (e.target.closest('button') || {}).id; if (id === 'sem-go') semBaue(); else if (id === 'sem-cancel') { const m = state.sem; m.plan = null; semAus(false); renderSem(); } else if (id === 'sem-stop') { if (state.sem.bau) state.sem.bau.abort(); } else if (id === 'sem-del') semLoesche(); else if (id === 'sem-resume') semPlan(); });
    $('sem').addEventListener('input', function (e) { if (e.target.id === 'sem-model') state.sem.wahl = +e.target.value; });
    $('antwort').addEventListener('click', function (e) { const b = e.target.closest('button'); if (!b) return; if (b.id === 'ai-go') aiStart(); else if (b.id === 'ai-refresh') { aiModelle(true).then(renderAi); } else if (b.id === 'ai-stop') { if (state.ai.ac) state.ai.ac.abort(); } else if (b.getAttribute('data-id')) location.href = '/tools/handbuch/index.html?k=' + encodeURIComponent(b.getAttribute('data-id')); });
    $('antwort').addEventListener('input', function (e) { if (e.target.id === 'ai-model') { state.ai.wahl = +e.target.value; renderAi(); } });
    $('vermisst').addEventListener('click', function (e) { const id = (e.target.closest('button') || {}).id; if (id === 'miss') merkeVermisst(); else if (id === 'miss-copy') kopiereVermisst(); });
    Heinz.onLang(function () { if (state.frage) frage(state.frage); else render(); });
    const r = await laden(); state.bereit = r.zustand === 'bereit'; state.fehler = r.fehler || '';
    await semInit();
    const q = new URLSearchParams(location.search).get('q'); if (q) await frage(q); else render();
    document.documentElement.setAttribute('data-hilfe', state.bereit ? 'ready' : 'error');
}
main();
