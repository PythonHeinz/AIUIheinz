/* tools/avprompt/mod/bauen.js – baut aus Katalog, Profil und Auswahl den Prompt (reiner Code, kein DOM, kein Modell).
 * bauen(katalog, profil, zustand) -> { prompt, einstellungen: [{ id, wert }], hinweise: [{ id, vars }], teile: [{ gruppe, text }] }
 * zustand = { art: 'bild'|'video', sprache: 'en'|'de', auswahl: { '<gruppe>' | 'kamera.<untergruppe>': [Eintrags-IDs] },
 *             frei: { subjekt, handlung, ort, textimbild, beibehalten, ausschluss }, texte: { <Eintrags-ID>: Text }, eigene: [{ id, gruppe, untergruppe, text }] }
 * Hinweise sind Schlüssel für die Oberfläche (EN/DE dort); Parameter-Profile liefern Seitenverhältnis, Dauer, Ausschluss als `einstellungen`. */

const ENDE = '.!?:;';
const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const satz = (s) => { s = s.trim(); return !s ? '' : (ENDE.includes(s.slice(-1)) ? s : s + '.'); };
const woerter = (s) => (s.trim().match(/\S+/g) || []).length;

const ABSCHNITT = {
    en: { szene: 'Scene', ort: 'Scene', subjekt: 'Subject', details: 'Details', ausschluss: 'Constraints' },
    de: { szene: 'Szene', ort: 'Szene', subjekt: 'Motiv', details: 'Details', ausschluss: 'Einschränkungen' }
};

export function eintraegeFuer(katalog, art) {
    return katalog.eintraege.filter(e => e.gilt.includes(art));
}

function gruppenSchluessel(katalog) {
    // Reihenfolge der Auswahlschlüssel je Gruppe: Gruppe, bei Kamera die Untergruppen in ihrer Reihenfolge.
    const o = {};
    for (const g of katalog.gruppen) o[g.id] = g.untergruppen ? g.untergruppen.map(u => g.id + '.' + u.id) : [g.id];
    return o;
}

function ausgewaehlt(katalog, zustand, gruppe, schluessel, index) {
    const ids = (zustand.auswahl && zustand.auswahl[schluessel]) || [];
    const out = [];
    for (const id of ids) {
        const e = index.get(id);
        if (e && e.gruppe === gruppe && e.gilt.includes(zustand.art)) out.push(e);
    }
    for (const x of zustand.eigene || []) {
        const s = x.gruppe + (x.untergruppe ? '.' + x.untergruppe : '');
        if (s === schluessel && ids.includes(x.id) && x.text && x.text.trim()) {
            out.push({ id: x.id, gruppe: x.gruppe, eigen: true, fragment: { en: x.text.trim(), de: x.text.trim() }, name: { en: x.text, de: x.text } });
        }
    }
    return out;
}

function fragment(e, sprache, texte, hinweise) {
    let f = (e.fragment && (e.fragment[sprache] || e.fragment.en)) || '';
    if (e.platzhalter) {
        const t = ((texte && texte[e.id]) || '').trim();
        if (!t) { hinweise.push({ id: 'platzhalterLeer', vars: { name: e.name[sprache] || e.name.en } }); return ''; }
        f = f.replace('{text}', t);
    }
    return f.trim();
}

export function bauen(katalog, profil, zustand) {
    const sprache = zustand.sprache === 'de' ? 'de' : 'en';
    const index = new Map(katalog.eintraege.map(e => [e.id, e]));
    const schl = gruppenSchluessel(katalog);
    const gruppen = new Map(katalog.gruppen.map(g => [g.id, g]));
    const hinweise = [];
    const einstellungen = [];
    const teile = [];
    const frei = zustand.frei || {};
    const kette = (profil.reihenfolge || []).filter(id => gruppen.has(id));

    for (const gid of kette) {
        const g = gruppen.get(gid);
        if (!g.gilt.includes(zustand.art)) continue;
        let texte = [];
        if (g.typ === 'freitext') {
            const t = (frei[gid] || '').trim();
            if (!t) continue;
            if (gid === 'ausschluss') continue; // eigener Weg unten
            texte = [gid === 'textimbild' ? (sprache === 'de' ? `Text im Bild: ${t}` : `Text in the image: ${t}`) : (gid === 'beibehalten' ? (sprache === 'de' ? `Unverändert lassen: ${t}` : `Keep unchanged: ${t}`) : t)];
        } else {
            for (const key of schl[gid]) {
                for (const e of ausgewaehlt(katalog, zustand, gid, key, index)) {
                    if (!e.nurparameter) {
                        const f = fragment(e, sprache, zustand.texte, hinweise);
                        if (f) texte.push(f);
                    }
                    if (e.hinweis) hinweise.push({ id: 'eintragHinweis', vars: { name: (e.name && (e.name[sprache] || e.name.en)) || '', text: e.hinweis[sprache] || e.hinweis.en } });
                }
            }
        }
        if (texte.length) teile.push({ gruppe: gid, texte });
    }

    // Format und Dauer: im Prompt, als Einstellung oder am Ende, je nach Profil
    let formatText = '';
    const f = ausgewaehlt(katalog, zustand, 'format', 'format', index)[0];
    if (f) {
        if (profil.formatort === 'prompt') { /* steht schon in der Gruppe format */ }
        else if (profil.formatort === 'ende') formatText = ' --ar ' + f.wert;
        else einstellungen.push({ id: 'format', wert: f.wert });
    }
    if (profil.formatort !== 'prompt') {
        const i = teile.findIndex(t => t.gruppe === 'format');
        if (i >= 0) teile.splice(i, 1);
    }
    const d = ausgewaehlt(katalog, zustand, 'dauer', 'dauer', index)[0];
    if (d) einstellungen.push({ id: 'dauer', wert: d.wert + ' s' });

    // Ausschluss je Profil
    const aus = (frei.ausschluss || '').trim();
    let ausText = '';
    if (aus) {
        switch (profil.ausschluss) {
            case 'keiner': hinweise.push({ id: 'ausschlussKeiner', vars: { text: aus } }); break;
            case 'positiv': hinweise.push({ id: 'ausschlussPositiv', vars: { text: aus } }); break;
            case 'liste': einstellungen.push({ id: 'ausschluss', wert: aus }); break;
            case 'parameter': ausText = ' --no ' + aus.replace(/\s*[,;]\s*/g, ','); break;
            case 'ende': ausText = aus; break;
            default: break;
        }
    }

    // Zusammenbau je Satzform
    let prompt = '';
    const flach = teile.map(t => t.texte.join(', '));
    switch (profil.satzform) {
        case 'saetze':
            prompt = teile.map(t => satz(gross(t.texte.join(', ')))).join(' ');
            break;
        case 'abschnitte': {
            const L = ABSCHNITT[sprache];
            const nachGruppe = (ids) => teile.filter(t => ids.includes(t.gruppe)).map(t => t.texte.join(', ')).filter(Boolean);
            const bloecke = [
                [L.szene, nachGruppe(['szene', 'ort', 'tageszeit', 'wetter', 'epoche', 'kamera'])],
                [L.subjekt, nachGruppe(['subjekt', 'mode', 'handlung'])],
                [L.details, nachGruppe(['licht', 'stimmung', 'farbwirkung', 'stil', 'kunst', 'textimbild', 'beibehalten', 'format', 'bewegung', 'tempo', 'schnitt', 'ton'])]
            ];
            const lines = bloecke.filter(b => b[1].length).map(b => `${b[0]}: ${satz(b[1].join(', '))}`);
            if (ausText) lines.push(`${L.ausschluss}: ${satz(ausText)}`);
            prompt = lines.join('\n');
            ausText = '';
            break;
        }
        case 'stichworte':
            prompt = flach.join(', ');
            break;
        default: // absatz
            prompt = satz(gross(flach.join(', ')));
    }
    prompt = (prompt + formatText + (profil.satzform === 'stichworte' && ausText ? ausText : '')).trim();

    // Hinweise zur Prüfung
    const wahl = (key) => ausgewaehlt(katalog, zustand, key.split('.')[0], key, index);
    for (const g of katalog.gruppen) {
        if (g.pflicht && g.gilt.includes(zustand.art) && !(frei[g.id] || '').trim()) hinweise.push({ id: 'pflichtLeer', vars: { name: g.name[sprache] } });
    }
    if (zustand.art === 'video' && wahl('bewegung').length && !wahl('tempo').length) hinweise.push({ id: 'tempoFehlt' });
    if (profil.id === 'omni' && !wahl('schnitt').length) hinweise.push({ id: 'omniSchnitt' });
    const n = woerter(prompt);
    if (n > 200) hinweise.push({ id: 'zuLang', vars: { n } });
    return { prompt, einstellungen, hinweise, teile, woerter: n };
}

export function profileFuer(profile, art) {
    return profile.profile.filter(p => p.art === art);
}

// Vorbelegung einer Szenenvorlage: gibt die Auswahl-Schlüssel mit je einer Eintrags-ID zurück (nur Gültiges für die Art).
export function vorbelegen(katalog, szeneId, art) {
    const e = katalog.eintraege.find(x => x.id === szeneId);
    const out = {};
    if (!e || !e.vorbelegung) return out;
    const index = new Map(katalog.eintraege.map(x => [x.id, x]));
    for (const [key, id] of Object.entries(e.vorbelegung)) {
        const z = index.get(id);
        if (z && z.gilt.includes(art)) out[key] = [id];
    }
    return out;
}
