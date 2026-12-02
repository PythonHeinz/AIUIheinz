/* lib/embed/kern.js – Einbettungssuche: Index bauen, Zustand, Suche (Strang Embedding). Reiner Code ohne window; Modell und Ablage werden eingesteckt (Tests, Handy-Messskript).
 *   const E = neuerEmbed({ anbieter, speicher, an = () => true, stapel = 16 })
 *   anbieter: { modell() -> Name (wirft e.kind 'modell', wenn keins da ist), embed(texte, { dimensions }) -> { vectors }, freigeben?() }
 *   E.plane(quelle, { form, dim })                     -> { stuecke, zeichen, bytes, offen }   Schätzung vor dem Aufbau (Größe; Dauer misst der erste Stapel)
 *   E.baue(quelle, { form = 'f32', dim = 0, stapel, onFortschritt({ fertig, gesamt, sekunden }), abbruch (AbortSignal) })
 *        -> { zustand: 'bereit' | 'abgebrochen', gesamt, neu, sekunden }   Wiederaufnahme: Vektoren mit gleichem Hash bleiben; Modell-, Schema-, Form- oder Dimensionswechsel baut neu.
 *   E.suche(qid, frage, { max = 5, stand? }) -> { zustand, treffer: [{ id, abschnitt, ref, refBis, punkte }], fehler? }
 *        zustand: 'bereit' | 'aufbau' (Index unvollständig) | 'kein-index' | 'kein-modell' | 'veraltet' (Modell oder Stand der Quelle anders) | 'aus' | 'fehler'. Wirft nie; ohne Treffer läuft die Wortsuche weiter.
 *   E.status(qid) -> { zustand, fertig, gesamt, bytes, modell, dim, form, stand }       E.verwirf(qid)
 *   E.fuerQuelle(qid, { stand }) -> { zustand() (zuletzt bekannt, synchron), pruefe() (aktualisiert), status(), suche(frage, { max }) }   Anbieter für HeinzHilfe.setzeBedeutung (Strang KIHilfe).
 * quelle: { id, stand?, einheiten: [{ gruppe, abschnitt, text, ref? }], teilen?: { max, min } }. Punkte sind Kosinus (0 bis 1), nicht mit Wortpunkten vergleichbar: gemischt wird nach Rang. */
import { teile } from './teilen.js';
import { kuerze, packe, bytesJe, Matrix } from './vektor.js';
import { schemaFuer } from './schema.js';

export function neuerEmbed({ anbieter, speicher, an = () => true, stapel: STAPEL = 16 }) {
    const zuletzt = new Map(), matrizen = new Map();
    const setze = (q, z) => { zuletzt.set(q, z); return z; };
    const fehlerInfo = (e) => ({ kind: (e && e.kind) || '', message: String(e && e.message || e) });

    async function plane(quelle, { form = 'f32', dim = 768 } = {}) {
        const stuecke = teile(quelle.einheiten, quelle.teilen);
        const meta = await speicher.meta(quelle.id), vorh = meta ? await speicher.vektoren(quelle.id) : new Map();
        const eindeutig = new Set(stuecke.map(s => s.hash)), offen = [...eindeutig].filter(h => !vorh.has(h)).length;
        return { stuecke: stuecke.length, zeichen: stuecke.reduce((a, s) => a + s.text.length, 0), bytes: eindeutig.size * dim * bytesJe(form), offen };
    }

    async function baue(quelle, { form = 'f32', dim = 0, stapel = STAPEL, onFortschritt, abbruch } = {}) {
        const t0 = Date.now(), qid = quelle.id;
        const stuecke = teile(quelle.einheiten, quelle.teilen);
        const modell = await anbieter.modell(), schema = schemaFuer(modell);
        let meta = await speicher.meta(qid);
        const gleich = meta && meta.modell === modell && meta.schema === schema.id && meta.form === form && (meta.dimWunsch || 0) === (dim || 0);
        if (!gleich) { await speicher.loesche(qid); meta = null; }
        matrizen.delete(qid);
        const vorhanden = gleich ? await speicher.vektoren(qid) : new Map();
        const beschr = stuecke.map(s => ({ h: s.hash, id: s.id, abschnitt: s.abschnitt, ref: s.ref, refBis: s.refBis }));
        const neuMeta = { quelle: qid, modell, schema: schema.id, form, dimWunsch: dim || 0, dim: meta ? meta.dim : 0, stand: quelle.stand || '', zustand: 'teilweise', stuecke: beschr, anzahl: beschr.length, zeit: Date.now() };
        await speicher.setzeMeta(qid, neuMeta);
        setze(qid, 'aufbau');
        const gesehen = new Set(), offen = [];
        for (const s of stuecke) if (!vorhanden.has(s.hash) && !gesehen.has(s.hash)) { gesehen.add(s.hash); offen.push(s); }
        let fertig = 0;
        try {
            for (let i = 0; i < offen.length; i += stapel) {
                if (abbruch && abbruch.aborted) return { zustand: 'abgebrochen', gesamt: offen.length, neu: fertig, sekunden: (Date.now() - t0) / 1000 };
                const teil = offen.slice(i, i + stapel);
                const r = await anbieter.embed(teil.map(s => schema.dok(s.text, s.abschnitt)), { dimensions: dim || undefined });
                if (!r || !r.vectors || r.vectors.length !== teil.length) throw Object.assign(new Error('Anzahl der Vektoren passt nicht'), { kind: 'format' });
                const liste = teil.map((s, k) => { const v = kuerze(r.vectors[k], dim); neuMeta.dim = v.length; return { hash: s.hash, vek: packe(v, form) }; });
                await speicher.schreibe(qid, liste);
                fertig += teil.length;
                if (onFortschritt) onFortschritt({ fertig, gesamt: offen.length, sekunden: (Date.now() - t0) / 1000 });
            }
            const behalten = new Set(stuecke.map(s => s.hash)), weg = [...vorhanden.keys()].filter(h => !behalten.has(h));
            if (weg.length) await speicher.loescheVektoren(qid, weg);
            neuMeta.zustand = 'bereit'; neuMeta.zeit = Date.now();
            await speicher.setzeMeta(qid, neuMeta);
            setze(qid, 'bereit');
        } catch (e) { setze(qid, 'fehler'); throw e; }
        finally { if (anbieter.freigeben) { try { await anbieter.freigeben(); } catch (e2) { /* Speicher freigeben ist nur ein Gefallen */ } } }
        return { zustand: 'bereit', gesamt: offen.length, neu: fertig, sekunden: (Date.now() - t0) / 1000 };
    }

    async function lade(qid, meta) {
        const key = qid + '|' + meta.zeit;
        const m = matrizen.get(qid); if (m && m.key === key) return m;
        const vek = await speicher.vektoren(qid), da = meta.stuecke.filter(s => vek.has(s.h));
        const mat = new Matrix(meta.dim, meta.form, Math.max(1, da.length));
        for (const s of da) mat.add(vek.get(s.h));
        const neu = { key, mat, da }; matrizen.set(qid, neu); return neu;
    }

    async function suche(qid, frage, { max = 5, stand } = {}) {
        if (!an()) return { zustand: setze(qid, 'aus'), treffer: [] };
        const meta = await speicher.meta(qid);
        if (!meta) return { zustand: setze(qid, 'kein-index'), treffer: [] };
        if (meta.zustand !== 'bereit') return { zustand: setze(qid, 'aufbau'), treffer: [] };
        if (stand != null && stand !== meta.stand) return { zustand: setze(qid, 'veraltet'), treffer: [] };
        try {
            const modell = await anbieter.modell();
            if (modell !== meta.modell) return { zustand: setze(qid, 'veraltet'), treffer: [] };
            const { mat, da } = await lade(qid, meta);
            const r = await anbieter.embed([schemaFuer(modell).frage(frage)], { dimensions: meta.dimWunsch || undefined });
            const q = kuerze(r.vectors[0], meta.dimWunsch);
            if (q.length !== meta.dim) return { zustand: setze(qid, 'veraltet'), treffer: [] };
            const gesehen = new Set(), treffer = [];
            for (const t of mat.suche(q, max * 3)) {
                const s = da[t.i], k = s.id + '|' + s.abschnitt;
                if (gesehen.has(k)) continue; gesehen.add(k);
                treffer.push({ id: s.id, abschnitt: s.abschnitt, ref: s.ref, refBis: s.refBis, punkte: t.punkte });
                if (treffer.length >= max) break;
            }
            setze(qid, 'bereit');
            return { zustand: 'bereit', treffer };
        } catch (e) {
            const z = e && e.kind === 'modell' ? 'kein-modell' : 'fehler';
            return { zustand: setze(qid, z), treffer: [], fehler: fehlerInfo(e) };
        }
    }

    async function status(qid) {
        const meta = await speicher.meta(qid);
        if (!an()) return { zustand: setze(qid, 'aus'), fertig: 0, gesamt: meta ? meta.anzahl : 0, bytes: 0 };
        if (!meta) return { zustand: setze(qid, 'kein-index'), fertig: 0, gesamt: 0, bytes: 0 };
        const vorh = meta.zustand === 'bereit' ? null : await speicher.vektoren(qid);
        const fertig = vorh ? meta.stuecke.filter(s => vorh.has(s.h)).length : meta.anzahl;
        const bytes = new Set(meta.stuecke.map(s => s.h)).size * meta.dim * bytesJe(meta.form);
        return { zustand: setze(qid, meta.zustand === 'bereit' ? 'bereit' : 'aufbau'), fertig, gesamt: meta.anzahl, bytes, modell: meta.modell, dim: meta.dim, form: meta.form, stand: meta.stand };
    }

    async function verwirf(qid) { matrizen.delete(qid); zuletzt.delete(qid); await speicher.loesche(qid); }

    function fuerQuelle(qid, { stand } = {}) {
        return {
            zustand: () => zuletzt.get(qid) || (an() ? 'unbekannt' : 'aus'),
            pruefe: async () => (await status(qid)).zustand,
            status: () => status(qid),
            suche: (frage, o = {}) => suche(qid, frage, { ...o, stand })
        };
    }

    return { plane, baue, suche, status, verwirf, fuerQuelle };
}
