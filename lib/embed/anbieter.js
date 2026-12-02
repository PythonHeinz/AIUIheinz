/* lib/embed/anbieter.js – verbindet kern.js mit HeinzProviders (Funktionsplatz embed.local). Einzige Datei des Bausteins, die lib/providers.js kennt.
 * Modellwahl: gespeichert (P.embedModel()), sonst das erste installierte Einbettungsmodell der Engine, bevorzugt EmbeddingGemma (mehrsprachig), dann andere.
 * Nach einem Aufbau gibt `freigeben()` den Speicher des Einbettungsmodells wieder frei (nur ein Modell im Arbeitsspeicher, docs/LOKALE_MODELLE.md). */
import { HeinzProviders as PV } from '../providers.js';

const BEVORZUGT = [/embedding-?gemma-?(2|v2)/i, /embeddinggemma/i, /bge-m3/i, /nomic/i];
const ENGINEN = ['litert', 'ollama'];   // ohne gespeicherte Wahl: erste Engine mit Einbettungsmodell. LiteRT-LM zuerst: gleiche Trefferquote in der Mischung (82 % gegen 84 % unter den ersten 3, EMBEDDING_PHASE0.md Abschnitt 11) bei rund 30-fach kürzerem Aufbau

function localStorageHatWahl() { try { return !!localStorage.getItem('heinz_embed_model'); } catch (e) { return false; } }

export function neuerAnbieter(P = PV) {
    let gewaehlt = '', engine = '';
    const wahl = (liste) => { for (const re of BEVORZUGT) { const m = liste.find(n => re.test(n)); if (m) return m; } return liste[0] || ''; };
    return {
        async modell() {
            const w = P.embedModel();
            if (w.model) { engine = w.provider; return (gewaehlt = w.model); }
            // gespeicherte Engine ohne Modell: nur dort suchen; nie gespeichert: Ollama, dann LiteRT-LM (nicht erreichbare Engine überspringen)
            const lauf = P.embedModel().provider && localStorageHatWahl() ? [w.provider] : ENGINEN;
            let letzter = null;
            for (const id of lauf) {
                try { const m = wahl(await P.embedModels(id)); if (m) { engine = id; return (gewaehlt = m); } } catch (e) { letzter = e; }
            }
            if (letzter && lauf.length === 1) throw letzter;
            throw Object.assign(new Error('Kein Einbettungsmodell installiert'), { code: 'NO_MODEL', kind: 'modell' });
        },
        async embed(texte, { dimensions } = {}) {
            const model = gewaehlt || await this.modell();
            return P.embed(engine, { model, input: texte, dimensions });
        },
        async freigeben() { if (gewaehlt && engine) await P.unload(engine, gewaehlt); }
    };
}
