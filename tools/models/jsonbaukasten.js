// Request-JSON-Baukasten (Seite „Modelle“): reine Logik ohne Oberfläche, ohne Netz, ohne Speicher.
// Objekte werden Schlüssel für Schlüssel zusammengeführt, Listen und einfache Werte ersetzen (wie im Dashboard).
const istObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const kopie = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

// Prüft einen Text: { leer } | { ok, wert } | { fehler, zeile, spalte }
export function pruefe(text) {
    const s = String(text === null || text === undefined ? '' : text);
    if (!s.trim()) return { leer: true };
    let w;
    try { w = JSON.parse(s); } catch (e) {
        const m = String(e && e.message || e);
        let pos = (m.match(/position (\d+)/) || [])[1];
        let zeile = null, spalte = null;
        const lc = m.match(/line (\d+) column (\d+)/);
        if (lc) { zeile = +lc[1]; spalte = +lc[2]; } else if (pos !== undefined) {
            const vor = s.slice(0, +pos).split('\n'); zeile = vor.length; spalte = vor[vor.length - 1].length + 1;
        }
        return { fehler: m.replace(/ in JSON at position \d+.*$/, '').replace(/ \(line \d+ column \d+\)/, ''), zeile, spalte };
    }
    if (!istObj(w)) return { fehler: 'object', art: 'kein-objekt' };
    return { ok: true, wert: w };
}

// Führt snip in basis zusammen; liefert { ergebnis, undo }. undo merkt je geänderter Stelle, ob der Schlüssel vorher da war und was er enthielt.
export function mische(basis, snip) {
    const erg = kopie(basis) || {}, undo = [];
    (function rein(ziel, quelle, pfad) {
        Object.keys(quelle).forEach((k) => {
            const p = pfad.concat([k]);
            if (istObj(quelle[k]) && istObj(ziel[k])) { rein(ziel[k], quelle[k], p); return; }
            if (istObj(quelle[k]) && !Object.prototype.hasOwnProperty.call(ziel, k) && Object.keys(quelle[k]).length) {   // neue Hülle: nur sie und ihre Blätter merken, damit später Ergänztes darin nicht verloren geht
                ziel[k] = {}; undo.push({ pfad: p, huelle: true }); rein(ziel[k], quelle[k], p); return;
            }
            undo.push({ pfad: p, war: Object.prototype.hasOwnProperty.call(ziel, k), alt: kopie(ziel[k]) });
            ziel[k] = kopie(quelle[k]);
        });
    })(erg, snip, []);
    return { ergebnis: erg, undo };
}

// Nimmt eine Mischung zurück: ursprüngliche Werte kommen wieder, neu angelegte Schlüssel verschwinden (ohne leere Hüllen); nur was der Baustein berührt hat.
export function entmische(objekt, undo) {
    const erg = kopie(objekt) || {};
    (undo || []).slice().reverse().forEach((u) => {
        if (u.huelle) return;
        let o = erg;
        for (let i = 0; i < u.pfad.length - 1; i++) { if (!istObj(o[u.pfad[i]])) return; o = o[u.pfad[i]]; }
        const k = u.pfad[u.pfad.length - 1];
        if (u.war) o[k] = kopie(u.alt); else delete o[k];
    });
    // Hüllen, die der Baustein angelegt hat und die jetzt leer sind, entfernen
    (undo || []).slice().reverse().forEach((u) => {
        if (!u.huelle) return;
        let o = erg;
        for (let i = 0; i < u.pfad.length - 1; i++) { if (!istObj(o[u.pfad[i]])) return; o = o[u.pfad[i]]; }
        const k = u.pfad[u.pfad.length - 1];
        if (istObj(o[k]) && !Object.keys(o[k]).length) delete o[k];
    });
    return erg;
}

// Platzhalter je Typ; Wahrheitswerte übernehmen den Standard des Schemas, sonst false
export function platzhalter(typ, std) {
    const t = String(typ || '').toLowerCase();
    if (t === 'object') return {};
    if (t === 'array') return [];
    if (t === 'integer' || t === 'number') return 0;
    if (t === 'boolean') return typeof std === 'boolean' ? std : false;
    if (t === 'string') return '';
    return '';
}

// Fügt ein Feld ein, ohne Vorhandenes anzutasten. Liefert { text } oder { fehler: 'ungueltig'|'vorhanden' }.
export function feldEinfuegen(text, schluessel, wert) {
    const r = pruefe(text);
    if (r.fehler) return { fehler: 'ungueltig' };
    const o = r.ok ? r.wert : {};
    if (Object.prototype.hasOwnProperty.call(o, schluessel)) return { fehler: 'vorhanden' };
    o[schluessel] = wert;
    return { text: JSON.stringify(o, null, 2) };
}

export function formatiere(text) { const r = pruefe(text); return r.ok ? JSON.stringify(r.wert, null, 2) : null; }

// Bausteine: [{ id, name, json (Text), eng ('' = alle) }]; prüft einen Entwurf
export function pruefeBaustein(b) {
    const name = String(b && b.name || '').trim();
    if (!name) return { fehler: 'name' };
    const r = pruefe(b && b.json);
    if (r.leer || r.fehler || !r.ok) return { fehler: 'json' };
    return { ok: { id: String(b.id || ''), name: name.slice(0, 40), json: JSON.stringify(r.wert), eng: String(b.eng || '') } };
}

// Typen bekannter Feldnamen der Formate, wo die Beschreibung keinen Typ nennt (nur für den Platzhalter; keine Inhalte)
const TYP_NAME = { options: 'object', generationConfig: 'object', stream_options: 'object', response_format: 'object', format: 'object', thinkingConfig: 'object', tools: 'array', stop: 'array', stopSequences: 'array', loras: 'array',
    stream: 'boolean', think: 'boolean', seed: 'integer', top_k: 'integer', topK: 'integer', max_tokens: 'integer', maxOutputTokens: 'integer', num_predict: 'integer', num_ctx: 'integer', n: 'integer',
    temperature: 'number', top_p: 'number', topP: 'number', presence_penalty: 'number', frequency_penalty: 'number', repeat_penalty: 'number', keep_alive: 'string', model: 'string' };
// Felder aus einer Liste des Schemas oder der Formatbeschreibung: Namen mit Typ und Standard ("a, b" wird getrennt)
export function felderAus(liste) {
    const aus = [], seen = {};
    (liste || []).forEach((x) => String(x.k || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((k) => {
        if (seen[k]) return; seen[k] = 1; aus.push({ k, type: x.type || TYP_NAME[k] || '', def: x.def });
    }));
    return aus;
}
