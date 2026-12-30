/* tools/tonband/ui/main.js – Seite Tonband (Auftrag docs/agent/AUFTRAG_Tonband.md). Modellaufrufe nur über HeinzProviders.
 * Ins Postfach geht nichts von selbst, nur auf Tipp; Cloud-Engines nur mit „Online erlauben“ und Schlüssel. */
import { H, $, HeinzProviders as P, HeinzStore, HeinzPostfach, GRENZEN, entwurfLesen, entwurfWaechter } from './base.js';
import { t, D } from './i18n.js';
import { destilliere, bauePrompt, nutzlast, titelAus, ohneZeitmarken, ZIELE } from '../mod/destille.js';
import { kannAufnehmen, starte, audioLesen, audioSchreiben, audioLoeschen } from './aufnahme.js';

const STAND = 'heinz_tonband_stand';
const S = { anbieter: '', modell: '', ziel: 'wikiheinz', hand: false };
let lauf = null, rec = null, startet = false, audio = null, takt = 0, waechter = null, listeNr = 0;

const msg = (text, art) => { const m = $('msg'); m.hidden = !text; m.textContent = text || ''; m.className = 'notice' + (art ? ' ' + art : ''); };
const neu = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
const opt = (v, n) => { const o = neu('option', n); o.value = v; return o; };
const merke = () => HeinzStore.set(STAND, { anbieter: S.anbieter, modell: S.modell, ziel: S.ziel });
const konfig = () => (P.isConfigRef(S.anbieter) ? P.configRef(S.anbieter) : null);
const wahl = () => { const c = konfig(); return c ? { provider: c.provider, model: c.model } : { provider: S.anbieter, model: S.modell }; };
function speichern(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const tag = () => new Date().toISOString().slice(0, 10);

// ---------- Aufnahme ----------
function audioZeigen() {
    const p = $('player');
    if (p.src) URL.revokeObjectURL(p.src);
    if (audio) p.src = URL.createObjectURL(audio); else p.removeAttribute('src');
    $('audiobox').hidden = !audio;
}
function recKnoepfe() {
    const kann = kannAufnehmen();
    $('keinrec').hidden = kann;
    $('rec').hidden = !kann || !!rec; $('rec').disabled = startet;
    $('recstopp').hidden = $('recweg').hidden = $('dauer').hidden = !rec;
}
async function aufnehmen() {
    if (rec || startet || (audio && !confirm(t('audioNeuFrage')))) return;
    startet = true; recKnoepfe(); msg('');
    try {
        rec = await starte();
        const t0 = Date.now(), zeig = () => { const s = Math.floor((Date.now() - t0) / 1000); $('dauer').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
        zeig(); takt = setInterval(zeig, 500);
    } catch (e) { msg(t(e && /NotAllowed|NotFound|Security/.test(e.name) ? 'mikro' : 'recFehler'), 'err'); }
    startet = false; recKnoepfe();
}
async function beenden(behalten) {
    const r = rec;
    if (!r) return;
    rec = null; clearInterval(takt);
    if (!behalten) { r.verwerfen(); return recKnoepfe(); }
    const blob = await r.ende();
    recKnoepfe();
    if (!blob.size) return msg(t('recFehler'), 'err');
    audio = blob; audioZeigen();
    try { await audioSchreiben(blob); } catch (e) { msg(t('audioNurKurz'), 'warn'); }
}

// ---------- Modellwahl ----------
function hinweis() {
    const p = P.get(wahl().provider), cloud = !!p && !p.local;
    $('onlinezeile').hidden = !cloud; $('online').checked = P.onlineAllowed();
    const text = !cloud ? '' : !P.onlineAllowed() ? t('offline') : p.needsKey && !P.getKey(p.id) ? t('keinKey') : t('geht');
    $('hinweis').hidden = !text; $('hinweis').textContent = text;
}
function anbieterFuellen() {
    const sel = $('anbieter');
    sel.replaceChildren(...P.list().filter((p) => p.baseUrl).map((p) => opt(p.id, p.name)),
        ...P.configs().filter((c) => c.provider && c.model).map((c) => opt('config:' + c.id, t('konfig', { n: P.configLabel(c).name }))));
    if (![...sel.options].some((o) => o.value === S.anbieter)) {
        const a = P.activeModel();
        S.anbieter = a && P.get(a.provider) ? a.provider : 'ollama';
        S.modell = a ? a.model : '';
    }
    sel.value = S.anbieter;
}
async function modelleFuellen() {
    const nr = ++listeNr, c = konfig(), sel = $('modell');
    $('modellfeld').hidden = !!c;
    sel.replaceChildren(); hinweis();
    if (c) return;
    const p = P.get(S.anbieter);
    if (!p || (!p.local && (!P.onlineAllowed() || (p.needsKey && !P.getKey(p.id))))) return;   // ohne Erlaubnis keine Anfrage nach außen
    let namen = [];
    try { namen = await P.models(S.anbieter); } catch (e) { if (nr === listeNr) { $('hinweis').hidden = false; $('hinweis').textContent = t('liste', { e: e.message }); } return; }
    if (nr !== listeNr) return;
    sel.replaceChildren(...namen.map((n) => opt(n, n)));
    if (!namen.length) { $('hinweis').hidden = false; $('hinweis').textContent = t('keineModelle'); }
    if (!namen.includes(S.modell)) S.modell = namen[0] || '';
    sel.value = S.modell;
}

// ---------- Entwurf ----------
function stand() {
    const laeuft = !!lauf;
    $('los').hidden = laeuft; $('stopp').hidden = !laeuft;
    $('entwurf').readOnly = laeuft;
    ['destillieren', 'kopieren', 'export', 'postfach'].forEach((id) => { $(id).disabled = laeuft; });
}
function setzeEntwurf(text, hand) { $('entwurf').value = text; S.hand = hand; }
function destillieren() {
    if (!$('roh').value.trim()) return msg(t('leer'), 'warn');
    if (S.hand && $('entwurf').value.trim() && !confirm(t('ueberschreiben'))) return;
    setzeEntwurf(destilliere($('roh').value, { lang: H.lang }), false);
    msg(''); waechter.jetzt();
}
async function nacharbeiten() {
    if (lauf) return;
    const { provider, model } = wahl(), c = konfig(), text = $('roh').value.trim() || $('entwurf').value.trim();
    if (!text) return msg(t('leer'), 'warn');
    if (!provider || !model) return msg(t('waehlen'), 'warn');
    if ($('roh').value.trim() && S.hand && $('entwurf').value.trim() && !confirm(t('ueberschreiben'))) return;
    const ac = lauf = new AbortController(), vorher = { text: $('entwurf').value, hand: S.hand }, messages = bauePrompt({ text, lang: H.lang });
    let neuText = '';
    const onDelta = (d) => { neuText += d; $('entwurf').value = neuText; };
    stand(); msg(t('laeuft') + (text.length > 12000 ? ' ' + t('lang') : ''));
    try {
        await P.prepare(provider, model);
        if (ac.signal.aborted) throw new DOMException('aborted', 'AbortError');
        let r;
        if (c) r = await P.configChat(c, messages, { signal: ac.signal, onDelta });
        else {
            const rt = P.runtime(provider, model);
            r = await P.chat(provider, { model, messages, options: { ...rt.options }, keepAlive: rt.keepAlive, stream: true, signal: ac.signal, onDelta });
        }
        neuText = (r.text || neuText).trim();
        if (!neuText) { setzeEntwurf(vorher.text, vorher.hand); msg(t('nichts'), 'warn'); }
        else { setzeEntwurf(neuText, true); msg(text.length > 12000 ? t('lang') : '', 'warn'); }   // ein Modellergebnis wird nicht ungefragt überschrieben
    } catch (e) {
        setzeEntwurf(vorher.text, vorher.hand);
        msg(ac.signal.aborted ? t('abbruch') : t('fehler', { e: e.message }), ac.signal.aborted ? 'warn' : 'err');
    }
    lauf = null; stand(); waechter.jetzt();
}
async function dateiLaden() {
    const f = $('datei').files[0];
    $('datei').value = '';
    if (!f) return;
    let text = '';
    try { if (f.size <= 1024 * 1024) text = await f.text(); } catch (e) { text = ''; }
    if (!text.trim() || text.includes('\u0000')) return msg(t('dateiFehler'), 'err');
    const roh = $('roh');
    roh.value = (roh.value.trim() ? roh.value.trimEnd() + '\n\n' : '') + ohneZeitmarken(text).trim();   // anhängen, nie ersetzen
    msg(t('geladen'), 'ok'); waechter.jetzt();
}
async function insPostfach() {
    const e = $('entwurf'), entwurf = e.value;
    const n = nutzlast({ an: S.ziel, entwurf, auswahl: entwurf.slice(e.selectionStart, e.selectionEnd), titel: titelAus(entwurf) });
    if (!n) return msg(t('leer'), 'warn');
    let r;
    try { r = await HeinzPostfach.legen(n.an, n.art, n.daten, { von: 'tonband' }); } catch (err) { r = { zustand: 'ungueltig' }; }
    if (r.zustand === 'abgelegt') msg(t('gelegt', { z: t('z_' + n.an) }), 'ok');
    else if (r.zustand === 'zu-lang') msg(t('zulang') + ' (max. ' + GRENZEN.zeichen + ')', 'warn');
    else msg(t(r.zustand === 'voll' ? 'voll' : 'ungueltig'), r.zustand === 'voll' ? 'warn' : 'err');
}
const zielHinweis = () => { $('zielhinweis').hidden = S.ziel === 'wikiheinz'; };

function texte() {
    H.header({ sub: { en: D.en.sub, de: D.de.sub }, back: '/' });
    document.documentElement.lang = H.lang;
    document.querySelectorAll('[data-i]').forEach((e) => { e.textContent = t(e.dataset.i); });
    $('roh').placeholder = t('rohPh'); $('entwurf').placeholder = t('entwurfPh');
    $('ziel').replaceChildren(...ZIELE.map((z) => opt(z, t('z_' + z))));
    $('ziel').value = S.ziel; zielHinweis();
}

async function start() {
    await HeinzStore.open();
    const s = HeinzStore.get(STAND, null);
    if (s) { S.anbieter = String(s.anbieter || ''); S.modell = String(s.modell || ''); if (ZIELE.includes(s.ziel)) S.ziel = s.ziel; }
    const d = entwurfLesen('tonband');
    if (d) { $('roh').value = String(d.roh || ''); setzeEntwurf(String(d.entwurf || ''), !!d.hand); }
    texte(); anbieterFuellen(); recKnoepfe(); stand();
    try { audio = (await audioLesen()) || null; } catch (e) { audio = null; }
    audioZeigen();
    waechter = entwurfWaechter({ seite: 'tonband', sammle: () => {
        if (lauf) throw new Error('laeuft');   // ein halber Modelltext ersetzt den gesicherten Entwurf nicht
        const roh = $('roh').value, entwurf = $('entwurf').value;
        return roh || entwurf ? { roh, entwurf, hand: S.hand } : null;
    } });
    H.onLang(() => { texte(); anbieterFuellen(); hinweis(); msg(''); });
    $('rec').addEventListener('click', aufnehmen);
    $('recstopp').addEventListener('click', () => beenden(true));
    $('recweg').addEventListener('click', () => beenden(false));
    window.addEventListener('pagehide', () => beenden(true));
    $('audiospeichern').addEventListener('click', () => audio && speichern(audio, 'tonband-' + tag() + (audio.type.includes('mp4') ? '.m4a' : audio.type.includes('ogg') ? '.ogg' : '.webm')));
    $('audioweg').addEventListener('click', async () => {
        if (!audio || !confirm(t('audioWegFrage'))) return;
        audio = null; audioZeigen();
        try { await audioLoeschen(); } catch (e) { msg(t('recFehler'), 'err'); }
    });
    $('dateiknopf').addEventListener('click', () => $('datei').click());
    $('datei').addEventListener('change', dateiLaden);
    $('destillieren').addEventListener('click', destillieren);
    $('entwurf').addEventListener('input', () => { S.hand = true; });
    $('anbieter').addEventListener('change', () => { S.anbieter = $('anbieter').value; S.modell = ''; merke(); modelleFuellen(); });
    $('modell').addEventListener('change', () => { S.modell = $('modell').value; P.setActiveModel(S.anbieter, S.modell); merke(); });
    $('online').addEventListener('change', () => { P.setOnlineAllowed($('online').checked); modelleFuellen(); });
    $('los').addEventListener('click', nacharbeiten);
    $('stopp').addEventListener('click', () => lauf && lauf.abort());
    $('kopieren').addEventListener('click', () => H.copy($('entwurf').value).then(() => msg(t('kopiert'), 'ok'), () => msg(t('kopierFehler'), 'err')));
    $('export').addEventListener('click', () => {
        const text = $('entwurf').value.trim();
        if (!text) return msg(t('leer'), 'warn');
        speichern(new Blob(['# ' + titelAus(text) + '\n\n' + text + '\n'], { type: 'text/markdown' }), 'tonband-' + tag() + '.md');
    });
    $('ziel').addEventListener('change', () => { S.ziel = $('ziel').value; zielHinweis(); merke(); });
    $('postfach').addEventListener('click', insPostfach);
    document.documentElement.dataset.tb = 'bereit';
    modelleFuellen();
}
start();
