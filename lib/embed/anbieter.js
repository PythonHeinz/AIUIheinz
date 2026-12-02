/* lib/embed/anbieter.js – verbindet kern.js mit HeinzProviders (Funktionsplatz embed.local). Einzige Datei des Bausteins, die lib/providers.js kennt.
 * Modellwahl: gespeichert (P.embedModel()), sonst das erste installierte Einbettungsmodell der Engine, bevorzugt EmbeddingGemma (mehrsprachig), dann andere.
 * Nach einem Aufbau gibt `freigeben()` den Speicher des Einbettungsmodells wieder frei (nur ein Modell im Arbeitsspeicher, docs/LOKALE_MODELLE.md). */
import { HeinzProviders as PV } from '../providers.js';

const BEVORZUGT = [/embeddinggemma-2/i, /embeddinggemma/i, /bge-m3/i, /nomic/i];

export function neuerAnbieter(P = PV) {
    let gewaehlt = '';
    return {
        async modell() {
            const w = P.embedModel();
            if (w.model) return (gewaehlt = w.model);
            const liste = await P.embedModels(w.provider);
            for (const re of BEVORZUGT) { const m = liste.find(n => re.test(n)); if (m) return (gewaehlt = m); }
            if (liste.length) return (gewaehlt = liste[0]);
            throw Object.assign(new Error('Kein Einbettungsmodell installiert'), { code: 'NO_MODEL', kind: 'modell' });
        },
        async embed(texte, { dimensions } = {}) {
            const w = P.embedModel(), model = gewaehlt || await this.modell();
            return P.embed(w.provider, { model, input: texte, dimensions });
        },
        async freigeben() { const w = P.embedModel(); if (gewaehlt) await P.unload(w.provider, gewaehlt); }
    };
}
