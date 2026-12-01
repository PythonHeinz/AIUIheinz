/* tools/models/blatt.js – das Blatt eines Modells aus den Daten (lib/capabilities.json). Reine Funktionen, kein DOM, kein Netz.
 *
 *   blatt(daten, { provider, baseUrl, format, model })  ->  Blatt (siehe unten)
 *   katalog(daten)                                      ->  [{ id, art, ... }] alle Modelle mit Preis in den Daten (Google, auch ohne Schlüssel)
 *
 * Die Auflösung der Engine und der Modellregel ist dieselbe wie in HeinzCaps (lib/providers.js) und im Referenzlöser
 * tests/test_capabilities.py: Endpunktregel nach Adresse, sonst Engine mit der Anbieterkennung, sonst "openai"; die Zelle ist die
 * Zelle der Engine, überschrieben von der Zelle der Modellregel. Diese Seite ändert nichts daran, sie zeigt es nur an.
 */
const GOOGLE_HOST = 'generativelanguage.googleapis.com';

export function ohneModels(id) { return String(id || '').replace(/^models\//, ''); }

export function engineFuer(daten, provider, baseUrl) {
    const regeln = daten.endpointRules || [];
    for (const r of regeln) if (String(baseUrl || '').indexOf(r.hostContains) >= 0) return r.engine;
    return daten.engines && daten.engines[provider] ? provider : 'openai';
}

function passt(muster, id) { try { return new RegExp(muster, 'i').test(id); } catch (e) { return false; } }

export function modellRegel(daten, engine, id) {
    const mid = ohneModels(id), von = ((daten.engines || {})[engine] || {}).modelRulesFrom;
    for (const m of daten.models || []) {
        if (m.engine !== engine && m.engine !== von) continue;
        if (passt(m.match, mid)) return m;
    }
    return null;
}

export function istGoogle(o) { return o && (o.format === 'gemini' || String(o.baseUrl || '').indexOf(GOOGLE_HOST) >= 0); }

export function medienRegel(daten, o) {
    const mid = ohneModels(o.model), google = istGoogle(o), regeln = (daten.media && daten.media.rules) || [];
    for (const r of regeln) if (((r.engine === 'google' && google) || r.engine === o.provider) && passt(r.match, mid)) return r;
    return null;
}

// Preis nur für Google (Preisseite ai.google.dev); der längste passende Anfang der Modellkennung gewinnt.
export function preisEintrag(daten, o) {
    if (!istGoogle(o)) return null;
    const mid = ohneModels(o.model).toLowerCase();
    let best = null;
    for (const i of (daten.mediaPrices && daten.mediaPrices.items) || []) {
        if (i.engine === 'google' && mid.indexOf(i.id) === 0 && (!best || i.id.length > best.id.length)) best = i;
    }
    return best;
}

// Abkündigung aus der kleinen Startliste (lifecycle.google.seed), nur Hinweis, wird nie zum stillen Wechsel.
export function abkuendigung(daten, o) {
    if (!istGoogle(o)) return null;
    const mid = ohneModels(o.model).toLowerCase(), l = daten.lifecycle && daten.lifecycle.google && daten.lifecycle.google.seed;
    for (const e of (l && l.entries) || []) if (e.id === mid) return e;
    return null;
}

export function blatt(daten, o) {
    const engine = engineFuer(daten, o.provider, o.baseUrl), eng = (daten.engines || {})[engine] || null;
    const regel = modellRegel(daten, engine, o.model);
    const params = Object.keys(daten.parameters || {}).map((key) => {
        const basis = {};
        const q = eng && eng.params && eng.params[key];
        if (q) Object.assign(basis, q); else basis.state = 'unknown';
        if (regel && regel.params && regel.params[key]) Object.assign(basis, regel.params[key]);
        return Object.assign({ key, label: daten.parameters[key].label || { en: key, de: key } }, basis);
    });
    let denken = null, denkenEntwurf = false;
    if (regel && regel.thinking) denken = regel.thinking;
    else if (regel && regel.thinkingDraft) { denken = regel.thinkingDraft; denkenEntwurf = true; }
    const medien = medienRegel(daten, o);
    const preis = preisEintrag(daten, o);
    return {
        model: ohneModels(o.model), engine, engineName: eng && eng.label ? eng.label : engine,
        regel: regel ? { id: regel.id, status: regel.status || null } : null,
        medien: medien ? { in: medien.in || null, out: medien.out || null, call: medien.call || null, status: medien.status || null, excluded: !!medien.excluded, basis: medien.basis || null } : null,
        params, denken, denkenEntwurf, preis,
        json: eng && eng.json ? { mode: eng.json.mode || null, status: eng.json.status || null, note: eng.json.note || '' } : null,
        umleitung: (preis && preis.reroute) || null,
        abkuendigung: abkuendigung(daten, o),
    };
}

// Alle Modelle, die die Daten mit einem Preis kennen (Google): der Katalog, auch ohne Schlüssel und ohne Netz.
export function katalog(daten) {
    const liste = (daten.mediaPrices && daten.mediaPrices.items) || [];
    return liste.map((i) => ({ id: i.id, art: i.kind, preis: i, umleitung: i.reroute || null }));
}

// kurze Einzeiler für die Liste (Zeichenketten, die Seite übersetzt die Schlüssel)
export function marken(b) {
    const m = [];
    if (b.medien) {
        if (b.medien.excluded) m.push('excluded');
        if (b.medien.out && b.medien.out.indexOf('image') >= 0) m.push('imgOut');
        if (b.medien.out && b.medien.out.indexOf('audio') >= 0) m.push('audioOut');
        if (b.medien.out && b.medien.out.indexOf('video') >= 0) m.push('videoOut');
        if (b.medien.in && b.medien.in.indexOf('image') >= 0) m.push('imgIn');
        if (b.medien.in && b.medien.in.indexOf('audio') >= 0) m.push('audioIn');
    }
    if (b.denken) m.push('think');
    if (b.umleitung) m.push('reroute');
    if (b.abkuendigung) m.push('retire');
    return m;
}

// Preis als Text: „1,50 / 7,50 USD je Mio. Token“, Bild je Größe, Lied je Stück. Fehlt etwas: null (die Seite zeigt „Preis unbekannt“).
export function preisText(p, lang) {
    if (!p || !p.usd) return null;
    const u = p.usd, z = (x) => (lang === 'de' ? String(x).replace('.', ',') : String(x));
    if (p.kind === 'image_out') return Object.keys(u).map((k) => k + ' ' + z(u[k])).join(' · ') + ' USD / ' + (lang === 'de' ? 'Bild' : 'image');
    if (p.kind === 'music') return z(u.perSong) + ' USD / ' + (lang === 'de' ? 'Lied' : 'song');
    const ein = u.in !== undefined ? u.in : u.inAudio, aus = u.outVideo !== undefined ? u.outVideo : (u.outAudio !== undefined ? u.outAudio : u.out);
    if (ein === undefined && aus === undefined) return null;
    return (ein !== undefined ? z(ein) : '–') + ' / ' + (aus !== undefined ? z(aus) : '–') + ' USD ' + (lang === 'de' ? 'je Mio. Token' : 'per M tokens');
}
