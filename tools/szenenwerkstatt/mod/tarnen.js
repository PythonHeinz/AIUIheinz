/* tools/szenenwerkstatt/mod/tarnen.js – Namen anonymisieren je Stück (ohne DOM). Gegen den „Autopilot“: Bei bekannten Figuren- und Ortsnamen
 * erzählt ein Modell gern die Handlung des Buchs nach. Ist der Schalter an, gehen Ersatznamen hinaus und die Antwort wird zurückübersetzt;
 * gespeichert, gezeigt und kopiert werden immer die echten Namen. Ersatznamen statt Platzhaltern, damit das Deutsch natürlich bleibt. */
import { finde } from './daten.js';

export const VORRAT = {
    m: ['Aurel', 'Korbin', 'Levin', 'Jaro', 'Tamo', 'Enno', 'Falk', 'Ruven'],
    w: ['Mira', 'Talea', 'Runa', 'Elva', 'Jorid', 'Liv', 'Alwine', 'Silja'],
    ort: ['Falkenried', 'Eschengrund', 'Haselbrück', 'Tannwerder', 'Moorlinde', 'Birkenrode']
};
const SATZ = {
    de: 'Dies ist eine neue, eigenständige Geschichte. Folge keinem bekannten Buch oder Film. Es gilt nur, was hier beschrieben ist und in den Szenen passiert. Nenne Personen und Orte genau so, wie sie hier heißen.',
    en: 'This is a new story of its own. Do not follow any known book or film. Only what is described here and what happens in the scenes counts. Call people and places exactly what they are called here.'
};

/* Zeilen der Namenstabelle: Besetzung und die Menschen aus ihren Bögen stehen immer da (`fest`), dazu die selbst ergänzten (Orte, Kurznamen) */
export function zeilen(d, st) {
    const eigene = (st.tarnung && st.tarnung.namen) || [], fest = [];
    st.besetzung.map((id) => finde(d, id)).filter(Boolean).forEach((f) => fest.push(f.name, ...f.personen.map((p) => p.name)));
    const namen = [...new Set(fest.map((n) => String(n || '').trim()).filter(Boolean))];
    return namen.map((klar) => ({ klar, ersatz: (eigene.find((z) => z.klar === klar) || {}).ersatz || '', fest: true }))
        .concat(eigene.filter((z) => !namen.includes(z.klar)).map((z) => ({ klar: z.klar, ersatz: z.ersatz, fest: false })));
}

const zisch = (n) => /([sßxz]|ce)$/i.test(n);
export const genitiv = (n) => (zisch(n) ? n + '’' : n + 's');
const sicher = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ersetzt ganze Wörter in einem Durchgang, längste zuerst; der Genitiv wird für den neuen Namen neu gebildet */
function tausche(paare) {
    const ziel = new Map();
    paare.forEach(([von, nach]) => { if (!ziel.has(von)) ziel.set(von, nach); });
    if (!ziel.size) return (text) => String(text);
    const re = new RegExp('(?<![\\p{L}\\p{N}])(' + [...ziel.keys()].sort((a, b) => b.length - a.length).map(sicher).join('|') + ')([’\']s|s|[’\'])?(?![\\p{L}\\p{N}])', 'gu');
    return (text) => String(text).replace(re, (ganz, von, endung) => {
        const nach = ziel.get(von);
        const istGenitiv = endung && (zisch(von) ? endung === '’' || endung === '\'' : endung === 's');
        return istGenitiv ? genitiv(nach) : nach + (endung || '');
    });
}

/* null, wenn das Stück nicht anonymisiert */
export function tarnung(d, st, lang) {
    if (!st || !st.tarnung || !st.tarnung.an) return null;
    const paare = zeilen(d, st).map((z) => [z.klar.trim(), z.ersatz.trim()]).filter(([k, e]) => k && e && k !== e);
    const hin = tausche(paare), zurueck = tausche(paare.map(([k, e]) => [e, k]));
    return {
        nachrichten: (liste) => liste.map((m, i) => ({ role: m.role, content: hin(m.content) + (i === 0 && m.role === 'system' ? '\n\n' + SATZ[lang] : '') })),
        /* `laufend`: ein halb angekommener Ersatzname am Ende wird zurückgehalten */
        zeigen(text, laufend) {
            let s = String(text);
            if (laufend) {
                const wort = (s.match(/(?<!\p{L})\p{Lu}[\p{L}-]*$/u) || [''])[0];
                if (wort && paare.some(([, e]) => e.length > wort.length && e.startsWith(wort))) s = s.slice(0, -wort.length);
            }
            return zurueck(s);
        },
        /* Auffälligkeiten einer Antwort: echte Namen (das Modell hat die Vorlage erkannt) und verbogene Ersatznamen */
        pruefe(roh) {
            const fertig = zurueck(roh).toLowerCase();
            return {
                echt: paare.filter(([k]) => tausche([[k, '\u0000']])(roh).includes('\u0000')).map(([k]) => k),
                rest: [...new Set(paare.filter(([k, e]) => !k.toLowerCase().includes(e.toLowerCase()) && fertig.includes(e.toLowerCase())).map(([, e]) => e))]
            };
        }
    };
}
