/* lib/shared/bild.js – Bild anhängen und auswerten (Funktion `vision.read`, Auftrag Bild Schritt 2), gemeinsam für Dashboard und Chat.
 * ES module (docs/MODULE.md). Importiert `medien.js` und `kosten.js`; Anbieterschicht (`PV`) und Seitenzustand reicht die Seite herein.
 *   verkleinern(datei, { max, qualitaet })   -> Promise<{ blob, w, h }>   Neuzeichnen auf eine Leinwand (längste Seite höchstens `max`, Vorgabe 1280, JPEG 0,85):
 *                                              dabei fallen alle Metadaten weg (EXIF, Ortsdaten, Kamera); Drehung wird vorher angewendet
 *   baueAnhang(o)                            -> Steuerung; o = { PV, knopf, leiste, kosten, hinweis, wohin() -> { provider, model, zeichen }, onChange() }
 *       knopf   Büroklammer-Knopf (öffnet die Auswahl: Foto aufnehmen oder Datei, Android bietet beides an)
 *       leiste  Streifen mit Vorschaubildern und „entfernen“ (bleibt versteckt, solange nichts anhängt)
 *       kosten  Zeile unter der Eingabe: Schätzung vor dem Aufruf, Kosten danach, Summe der Sitzung (Beschluss Entwickler 30.11.2026: nur Anzeige, keine Obergrenze)
 *       hinweis Kasten (.notice) für „Das Bild verlässt das Gerät“, wird bei Bedarf gefüllt
 *       bildLesen  () -> { provider, model } | null: Bild-lesen-Platz der Konfiguration (nur Chat). Ein gesetzter Platz wird immer benutzt (außer er ist das Chatmodell selbst oder nicht benutzbar), dieses Modell liest das Bild:
 *                  pruefen() meldet dann `ersatz`, lesen(platz) holt die Beschreibung, die Nachricht trägt sie als `bildText` und das Chatmodell bekommt Text statt Bild.
 *   Steuerung: ids(), leeren(), pruefen() -> Promise<{ ok, grund, ersatz }>, fragen(ziel) -> Promise<boolean>, nimm() -> Promise<{ ids, images }>,
 *              bilderFuer(nachrichten) -> Promise<Nachrichten mit `images`>, danach(stats, nutzung), zeigeBilder(wurzel), schaetzung()
 * Regeln: Das Bild verlässt das Gerät nur mit „Online erlauben“ (Mauer in lib/providers.js); vor dem Senden an eine Engine außerhalb des Geräts kommt der Hinweis
 * mit „nicht mehr fragen“ je Engine (Schlüssel `heinz_bild_ok`). Lokale Engines fragen nicht. Personen auf Fotos: keine Erkennung, der Hinweis nennt sie nur. */
import { HeinzMedien } from './medien.js';
import { installiereVollbild } from './vollbild.js';
import { formatUsd, kostenNachher, preisFuer, schaetzeLesen } from './kosten.js';

const OK_KEY = 'heinz_bild_ok', SUMME_KEY = 'heinz_bild_summe';
const T = {
    en: {
        attach: 'Attach image', camera: 'Take photo', gallery: 'Choose from gallery', gen: 'Create image', remove: 'Remove image', busy: 'Preparing image …', failed: 'The image could not be read.',
        noVision: 'This model cannot read images. Pick a model that can.', replaced: 'Image model replaced: {a} by {b}.', describe: 'Describe this image precisely and completely: objects, people only in general terms, any text in it (copy it exactly), numbers, layout. Add nothing that is not visible.', readBy: 'Image read by {m}.', readDevice: 'Read on this device (tap: read online with the chat model)', readCloud: 'Read online by the chat model (tap: read on this device)', readFail: 'The image could not be read by {m}: {e}', imgDesc: '[Image, read by {m}]', notSure: 'Not confirmed that this model reads images; trying anyway.',
        leave: 'The image leaves this device and goes to {e}. It is shrunk first and location data (EXIF) is removed. Photos of people or places leave the device too.',
        est: 'Estimate', last: 'last', session: 'session', send: 'Send', cancel: 'Cancel', again: "Don't ask again for this engine", free: 'on this device, no cost',
        upper: 'upper bound', unknown: 'price unknown',
    },
    de: {
        attach: 'Bild anhängen', camera: 'Foto aufnehmen', gallery: 'Aus Galerie wählen', gen: 'Bild erzeugen', remove: 'Bild entfernen', busy: 'Bild wird vorbereitet …', failed: 'Das Bild konnte nicht gelesen werden.',
        noVision: 'Dieses Modell kann keine Bilder lesen. Wähle ein Modell, das es kann.', replaced: 'Bildmodell ersetzt: {a} durch {b}.', describe: 'Beschreibe dieses Bild genau und vollständig: Gegenstände, Personen nur allgemein, jeder Text darin (wörtlich abschreiben), Zahlen, Aufbau. Füge nichts hinzu, was nicht zu sehen ist.', readBy: 'Bild gelesen von {m}.', readDevice: 'Auf dem Gerät lesen (Tippen: online vom Chatmodell lesen lassen)', readCloud: 'Online vom Chatmodell gelesen (Tippen: auf dem Gerät lesen)', readFail: 'Das Bild konnte von {m} nicht gelesen werden: {e}', imgDesc: '[Bild, gelesen von {m}]', notSure: 'Nicht bestätigt, dass dieses Modell Bilder liest; es wird trotzdem versucht.',
        leave: 'Das Bild verlässt das Gerät und geht an {e}. Es wird vorher verkleinert, Ortsdaten (EXIF) werden entfernt. Auch Fotos von Personen oder Orten verlassen das Gerät.',
        est: 'Schätzung', last: 'zuletzt', session: 'Sitzung', send: 'Senden', cancel: 'Abbrechen', again: 'Für diese Engine nicht mehr fragen', free: 'auf dem Gerät, ohne Kosten',
        upper: 'Obergrenze', unknown: 'Preis unbekannt',
    },
};
let sprachHaken = () => 'en';   // von baueAnhang gesetzt (Parameter o.sprache), die Datei liest keine Seitenglobale
const sprache = () => (sprachHaken() === 'de' ? 'de' : 'en');
const tx = (k, v) => { let s = (T[sprache()] || T.en)[k] || T.en[k] || k; Object.keys(v || {}).forEach((n) => { s = s.replace('{' + n + '}', v[n]); }); return s; };

// ---------- verkleinern, Metadaten entfernen ----------
function bildLaden(datei) {
    return new Promise((ok, nein) => {
        const u = URL.createObjectURL(datei), im = new Image();
        im.onload = () => { URL.revokeObjectURL(u); ok(im); };
        im.onerror = () => { URL.revokeObjectURL(u); nein(new Error('image not readable')); };
        im.src = u;
    });
}
export async function verkleinern(datei, o) {
    o = o || {};
    const max = o.max || 1280, q = o.qualitaet || 0.85;
    let quelle;
    try { quelle = await createImageBitmap(datei, { imageOrientation: 'from-image' }); } catch (e) { quelle = await bildLaden(datei); }
    const sw = quelle.width || quelle.naturalWidth, sh = quelle.height || quelle.naturalHeight;
    const f = Math.min(1, max / Math.max(sw, sh)), w = Math.max(1, Math.round(sw * f)), h = Math.max(1, Math.round(sh * f));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(quelle, 0, 0, w, h);   // JPEG kennt keine Transparenz: weißer Grund
    if (quelle.close) quelle.close();
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', q));
    if (!blob) throw new Error('image not readable');
    return { blob: blob, w: w, h: h };
}

const lsLesen = (k, v) => { try { const r = localStorage.getItem(k); return r === null ? v : JSON.parse(r); } catch (e) { return v; } };
const lsSchreiben = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* nur Komfort */ } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Platzhalter `<img data-medium="ID">` füllen (Nachrichten zeigen Bilder, die Unterhaltung hält nur die IDs)
// Marker „liest Bilder / nicht / unbekannt“ an Modellzeilen: nur Symbol (Bild), Farbe und Linie sagen den Stand, der Text steht im Tooltip.
const MARKE = { en: { yes: 'Reads images', no: 'Does not read images', unknown: 'Image reading not confirmed' }, de: { yes: 'Liest Bilder', no: 'Liest keine Bilder', unknown: 'Bilderlesen nicht bestätigt' } };
export function bildMarke(status, spr) {
    const st = status === 'yes' || status === 'no' ? status : 'unknown', txt = MARKE[spr === 'de' ? 'de' : 'en'][st];
    return '<span class="vis vis-' + st + '" role="img" title="' + txt + '" aria-label="' + txt + '"><svg class="ic" aria-hidden="true"><use href="lib/icons.svg#i-image"/></svg></span>';
}
// Ollama meldet das Bilderlesen nur je Modell (api/show): im Hintergrund nachholen, einmal je Modell und Sitzung; fertig() läuft, wenn etwas Neues bekannt wurde.
const sichtVersucht = {};
let sichtLauf = false;
export async function sichtVorladen(PV, provider, modelle, fertig) {
    const p = PV.get(provider); if (!p || p.format !== 'ollama' || sichtLauf) return;
    const offen = (modelle || []).filter((m) => !sichtVersucht[provider + '|' + m]).slice(0, 60); if (!offen.length) return;
    sichtLauf = true; let neu = false;
    try { for (const m of offen) { sichtVersucht[provider + '|' + m] = true; if (await PV.vision(provider, m) !== 'unknown') neu = true; } } catch (e) { /* ohne Marker */ } finally { sichtLauf = false; }
    if (neu && fertig) fertig();
}
export function zeigeBilder(wurzel) {
    (wurzel || document).querySelectorAll('img[data-medium]').forEach((im) => {
        if (im.getAttribute('src')) return;
        HeinzMedien.url(im.getAttribute('data-medium')).then((u) => { if (u) im.src = u; });
    });
}

export function baueAnhang(o) {
    const PV = o.PV;
    if (o.sprache) sprachHaken = o.sprache;
    installiereVollbild(o.sprache);   // Tipp auf ein Bild in einer Nachricht: Vollbild mit Speichern und Teilen
    let eintraege = [];   // { id, w, h, url }
    let letzte = null;
    const eingabe = document.createElement('input');
    eingabe.type = 'file'; eingabe.accept = 'image/*'; eingabe.hidden = true; eingabe.setAttribute('data-bild-input', '1');
    document.body.appendChild(eingabe);
    // Kamera: eigenes Feld mit capture (die Android-Fotoauswahl bietet sonst keine Kamera an)
    const kamera = document.createElement('input');
    kamera.type = 'file'; kamera.accept = 'image/*'; kamera.setAttribute('capture', 'environment'); kamera.hidden = true; kamera.setAttribute('data-bild-kamera', '1');
    document.body.appendChild(kamera);
    const sym = (id) => '<svg class="ic" aria-hidden="true"><use href="lib/icons.svg#' + id + '"/></svg>';
    let menue = null;
    const menueZu = () => { if (menue) { menue.remove(); menue = null; } };
    function menueAuf() {
        if (menue) { menueZu(); return; }
        pruefeErsatz();
        const r = o.knopf.getBoundingClientRect();
        menue = document.createElement('div'); menue.className = 'attach-menu'; menue.setAttribute('role', 'menu');
        const zus = o.zusatz ? o.zusatz() : [];   // Zusatzeinträge der Seite (Dashboard: Bild erzeugen, Bildeinstellungen); ohne Angabe bleibt das Menü bei Kamera und Galerie
        menue.innerHTML = '<button type="button" role="menuitem" data-bild-wahl="kamera">' + sym('i-camera') + esc(tx('camera')) + '</button><button type="button" role="menuitem" data-bild-wahl="galerie">' + sym('i-image') + esc(tx('gallery')) + '</button>'
            + zus.map((z, i) => '<button type="button" role="menuitem" data-bild-extra="' + i + '">' + sym(z.symbol) + esc(z.text) + '</button>').join('');
        menue.style.bottom = Math.max(8, innerHeight - r.top + 8) + 'px'; menue.style.visibility = 'hidden';
        menue.addEventListener('click', (ev) => { const x = ev.target.closest('[data-bild-extra]'); if (x) { const z = zus[+x.getAttribute('data-bild-extra')]; menueZu(); if (z) z.tun(); return; } const b = ev.target.closest('[data-bild-wahl]'); if (!b) return; const w = b.getAttribute('data-bild-wahl'); menueZu(); (w === 'kamera' ? kamera : eingabe).click(); });
        document.body.appendChild(menue);
        // linksbündig zum Knopf, aber nie über den Bildschirmrand hinaus
        menue.style.left = Math.max(8, Math.min(r.left, innerWidth - menue.offsetWidth - 8)) + 'px'; menue.style.visibility = '';
    }
    document.addEventListener('click', (ev) => { if (menue && !menue.contains(ev.target) && !(o.knopf && o.knopf.contains(ev.target))) menueZu(); });
    if (o.knopf) { o.knopf.setAttribute('aria-label', tx('attach')); o.knopf.title = tx('attach'); o.knopf.addEventListener('click', menueAuf); }

    const preis = () => {
        const w = o.wohin(), d = o.daten ? o.daten() : null;
        return preisFuer(d, w.provider, w.model, PV.modelRecord ? PV.modelRecord(w.provider, w.model) : null);
    };
    const lokal = () => { const p = PV.get(o.wohin().provider); return !!(p && p.local); };
    const summe = () => lsLesenSession();
    function lsLesenSession() { try { return parseFloat(sessionStorage.getItem(SUMME_KEY)) || 0; } catch (e) { return 0; } }
    function summeSetzen(v) { try { sessionStorage.setItem(SUMME_KEY, String(v)); } catch (e) { /* ohne Summe */ } }

    // Versuch (Wunsch 30.11.2026, kann wieder entfallen): Ist ein lokaler Bild-lesen-Platz gesetzt und läuft der Chat online, schaltet ein Symbol an der Vorschau je Anhang
    // zwischen „Gerät“ (der Platz liest, Standard) und „Wolke“ (das Chatmodell liest online, wenn das Ergebnis nicht reicht).
    let lesenWolke = false;
    // Ersatzmodell (Konzept 20.2): fehlt das Modell des Platzes bei der Engine und der Platz nennt einen Ersatz, liest der Ersatz; nichts wird gespeichert, die Glocke sagt es einmal
    let ersetzt = null;
    const slot = () => { const s = o.bildLesen ? o.bildLesen() : null; return s && ersetzt && ersetzt.von === s.provider + '|' + s.model ? Object.assign({}, s, { model: ersetzt.zu }) : s; };
    async function pruefeErsatz() {
        const s = o.bildLesen ? o.bildLesen() : null, p = s && s.ersatz ? PV.get(s.provider) : null;
        if (!p || ersetzt || (!p.local && !(PV.onlineAllowed() && (!p.needsKey || PV.getKey(p.id))))) return;
        try {
            const namen = await PV.models(p.id);
            if (!namen || !namen.length || namen.indexOf(s.model) >= 0 || namen.indexOf(s.ersatz) < 0) return;
            ersetzt = { von: s.provider + '|' + s.model, zu: s.ersatz };
            if (o.meldung) o.meldung(tx('replaced', { a: s.model, b: s.ersatz }));
        } catch (e) { /* ohne Liste bleibt der Platz, wie er ist */ }
    }
    setTimeout(pruefeErsatz, 0);
    const platz = () => { const s = slot(), w = o.wohin(); return s && !(s.provider === w.provider && s.model === w.model) ? s : null; };
    const wahlZeigen = () => { const s = platz(), sp = s && PV.get(s.provider), cp = PV.get(o.wohin().provider); return !!(s && sp && sp.local && cp && !cp.local); };
    const platzAktiv = () => { const s = platz(); return !!(s && !lesenWolke && PV.get(s.provider) && PV.get(s.provider).local); };   // liest lokal: keine Cloud-Kosten
    function zeichneLeiste() {
        if (!o.leiste) return;
        o.leiste.hidden = !eintraege.length;
        if (!eintraege.length) lesenWolke = false;   // ohne Anhang beginnt der nächste wieder auf „Gerät“
        const wo = eintraege.length && wahlZeigen() ? '<button type="button" class="thumb-wo' + (lesenWolke ? ' wolke' : '') + '" data-wo aria-pressed="' + lesenWolke + '" aria-label="' + esc(tx(lesenWolke ? 'readCloud' : 'readDevice')) + '" title="' + esc(tx(lesenWolke ? 'readCloud' : 'readDevice')) + '">' + sym(lesenWolke ? 'i-cloud' : 'i-cpu') + '</button>' : '';
        o.leiste.innerHTML = wo + eintraege.map((e) => '<span class="thumb"><img alt="" src="' + esc(e.url || '') + '"><button type="button" class="thumb-x" data-weg="' + esc(e.id) + '" aria-label="' + esc(tx('remove')) + '">×</button></span>').join('');
    }
    function zeichneKosten() {
        if (!o.kosten) return;
        const teile = [], s = summe();
        if (eintraege.length) {
            if (lokal() || platzAktiv()) teile.push(tx('est') + ': ' + tx('free'));
            else { const e = schaetzeLesen(preis(), { bilder: eintraege, zeichen: o.wohin().zeichen || 0 }); teile.push(tx('est') + ' (' + tx('upper') + '): ' + formatUsd(e.usd, sprache())); }
        }
        if (letzte) teile.push(tx('last') + ': ' + (letzte.usd === null ? (lokal() ? '–' : tx('unknown')) : formatUsd(letzte.usd, sprache())));
        if (s > 0) teile.push(tx('session') + ': ' + formatUsd(s, sprache()));
        o.kosten.hidden = !teile.length;
        o.kosten.textContent = teile.join(' · ');
    }
    function aktualisiere() { zeichneLeiste(); zeichneKosten(); if (o.onChange) o.onChange(); }

    [eingabe, kamera].forEach((feld) => feld.addEventListener('change', async () => {
        const datei = feld.files && feld.files[0]; feld.value = '';
        if (!datei) return;
        if (o.kosten) { o.kosten.hidden = false; o.kosten.textContent = tx('busy'); }
        try {
            const v = await verkleinern(datei);
            const id = await HeinzMedien.legen(v.blob, { w: v.w, h: v.h, art: 'foto' });
            eintraege.push({ id: id, w: v.w, h: v.h, url: await HeinzMedien.url(id) });
            aktualisiere();
        } catch (e) { if (o.kosten) o.kosten.textContent = tx('failed'); }
    }));
    if (o.leiste) o.leiste.addEventListener('click', (ev) => {
        if (ev.target.closest && ev.target.closest('[data-wo]')) { lesenWolke = !lesenWolke; aktualisiere(); return; }
        const b = ev.target.closest && ev.target.closest('[data-weg]'); if (!b) return;
        const id = b.getAttribute('data-weg'); eintraege = eintraege.filter((e) => e.id !== id);
        HeinzMedien.loeschen(id); aktualisiere();
    });

    const steuerung = {
        ids() { return eintraege.map((e) => e.id); },
        leeren() { eintraege = []; lesenWolke = false; aktualisiere(); },
        async setze(ids) {   // nach einem Fehler: die Bilder der gescheiterten Nachricht wieder anhängen
            eintraege = [];
            for (const id of ids || []) { const r = await HeinzMedien.holen(id); if (r) eintraege.push({ id: id, w: r.w, h: r.h, url: await HeinzMedien.url(id) }); }
            aktualisiere();
        },   // die Medien selbst bleiben (die Unterhaltung verweist darauf)
        schaetzung() { return eintraege.length && !lokal() && !platzAktiv() ? schaetzeLesen(preis(), { bilder: eintraege, zeichen: o.wohin().zeichen || 0 }) : null; },
        async pruefen() {
            if (!eintraege.length) return { ok: true };
            const w = o.wohin();
            // Ein gesetzter Bild-lesen-Platz wird immer benutzt (offline zuerst: das Foto bleibt auf dem Gerät, auch mit Cloud-Chat). Ausnahmen: der Platz ist das Chatmodell selbst
            // oder nicht benutzbar (Engine außerhalb des Geräts ohne „Online erlauben“ oder ohne Schlüssel, Modell liest keine Bilder).
            const s = lesenWolke ? null : slot(), sp = s ? PV.get(s.provider) : null;   // „Wolke“ gewählt: der Platz entfällt für dieses Bild
            const gleich = s && s.provider === w.provider && s.model === w.model;
            if (s && sp && !gleich && (sp.local || (PV.onlineAllowed() && (!sp.needsKey || PV.getKey(sp.id))))) {
                const sv = await PV.vision(s.provider, s.model);
                if (sv !== 'no') return { ok: true, ersatz: s, hinweis: sv === 'unknown' ? tx('notSure') : undefined };
            }
            const v = await PV.vision(w.provider, w.model);
            if (v === 'yes') return { ok: true };
            if (v === 'no') return { ok: false, grund: tx('noVision') };
            return { ok: true, hinweis: tx('notSure') };
        },
        // Vor dem Senden an eine Engine außerhalb des Geräts: Hinweis (Konzept 20.7), außer die Engine ist auf „nicht mehr fragen“ gestellt
        fragen(ziel) {   // ziel: { provider, model } des Bild-lesen-Platzes; ohne Angabe die Engine der Seite
            const w = Object.assign({}, o.wohin(), ziel || {}), p = PV.get(w.provider) || (PV.imageProviders ? PV.imageProviders().filter((x) => x.id === w.provider)[0] : null);   // reine Bildanbieter (WaveSpeed) kennt PV.get nicht
            if (!eintraege.length || !p || p.local || (lsLesen(OK_KEY, {})[w.provider] === true) || !o.hinweis) return Promise.resolve(true);
            return new Promise((ok) => {
                const pr = ziel ? preisFuer(o.daten ? o.daten() : null, w.provider, w.model, PV.modelRecord ? PV.modelRecord(w.provider, w.model) : null) : preis();
                const e = schaetzeLesen(pr, { bilder: eintraege, zeichen: w.zeichen || 0 }), h = o.hinweis;
                h.hidden = false;
                h.innerHTML = '<span>' + esc(tx('leave', { e: p.name || p.id })) + ' ' + esc(tx('est') + ': ' + formatUsd(e.usd, sprache())) + '</span>'
                    + '<label style="display:block;margin-top:8px"><input type="checkbox" data-bild-nie> ' + esc(tx('again')) + '</label>'
                    + '<div class="q-btns" style="gap:8px;margin-top:8px"><button class="pill" type="button" data-bild-ja>' + esc(tx('send')) + '</button><button class="pill" type="button" data-bild-nein>' + esc(tx('cancel')) + '</button></div>';
                const zu = (antwort) => {
                    if (antwort && h.querySelector('[data-bild-nie]').checked) { const m = lsLesen(OK_KEY, {}); m[w.provider] = true; lsSchreiben(OK_KEY, m); }
                    h.hidden = true; h.innerHTML = ''; ok(antwort);
                };
                h.querySelector('[data-bild-ja]').addEventListener('click', () => zu(true));
                h.querySelector('[data-bild-nein]').addEventListener('click', () => zu(false));
            });
        },
        // Bild-lesen-Platz: das Modell des Platzes beschreibt die angehängten Bilder, das Chatmodell antwortet mit dieser Beschreibung (Text, nie das Bild)
        async lesen(slot, ids) {
            const images = [];
            for (const id of ids || steuerung.ids()) { const b = await HeinzMedien.base64(id); if (b) images.push(b); }
            const r = await PV.chat(slot.provider, { model: slot.model, messages: [{ role: 'user', content: tx('describe'), images: images }], stream: false, options: {} });
            const text = String((r && r.text) || '').trim();
            if (!text) throw new Error('empty');
            return text;
        },
        hinweisGelesen(slot) { return tx('readBy', { m: slot.model }); },
        fehlerGelesen(slot, e) { return tx('readFail', { m: slot.model, e: (e && e.message) || '' }); },
        async nimm() {
            const ids = steuerung.ids(), images = [];
            for (const id of ids) { const b = await HeinzMedien.base64(id); if (b) images.push(b); }
            return { ids: ids, images: images };
        },
        // Verlauf für die Engine: Nachrichten mit `medien` bekommen ihre Bilder aus dem Medienspeicher
        async bilderFuer(nachrichten) {
            const aus = [];
            for (const m of nachrichten) {
                const c = { role: m.role, content: m.content };
                if (m.role === 'user' && m.bildText) c.content = m.content + '\n\n' + tx('imgDesc', { m: m.bildVon || '' }) + '\n' + m.bildText;   // gelesen vom Bild-lesen-Platz: der Text ersetzt das Bild
                else if (m.role === 'user' && m.medien && m.medien.length) {
                    const imgs = [];
                    for (const id of m.medien) { const b = await HeinzMedien.base64(id); if (b) imgs.push(b); }
                    if (imgs.length) c.images = imgs;
                }
                aus.push(c);
            }
            return aus;
        },
        danach(stats, nutzung) {
            const n = kostenNachher(preis(), stats, nutzung);
            letzte = { usd: n.usd, quelle: n.quelle };
            if (n.usd !== null && !lokal()) summeSetzen(summe() + n.usd);
            zeichneKosten();
            return letzte;
        },
        zeigeBilder: zeigeBilder,
        // Nachrichten für die Engine (schon gebaut, mit Systemnachricht vorn): Bilder der Verlaufseinträge mit `medien` anhängen; Eintrag i des Verlaufs ist Nachricht offset + i
        async bilderAnhaengen(msgs, verlauf) {
            const offset = msgs.length - verlauf.length;
            for (let i = 0; i < verlauf.length; i++) {
                const ids = verlauf[i].medien;
                if (verlauf[i].role !== 'user' || !ids || !ids.length || !msgs[offset + i]) continue;
                if (verlauf[i].bildText) { msgs[offset + i].content = msgs[offset + i].content + '\n\n' + tx('imgDesc', { m: verlauf[i].bildVon || '' }) + '\n' + verlauf[i].bildText; continue; }
                const imgs = [];
                for (const id of ids) { const b = await HeinzMedien.base64(id); if (b) imgs.push(b); }
                if (imgs.length) msgs[offset + i].images = imgs;
            }
            return msgs;
        },
        aktualisiere: aktualisiere,
    };
    return steuerung;
}

export { HeinzMedien };

