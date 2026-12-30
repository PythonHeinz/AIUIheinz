/* tools/mischpult/mod/rezepte.js – Fader, Ziel-Modi, Prompt-Bau, Sampling und Diff (Auftrag docs/agent/AUFTRAG_Mischpult.md). Rein, ohne DOM, mit Node testbar.
 * Das Modell mischt nicht: Welche Anweisung in welcher Stärke drinsteht, entscheidet allein dieser Code. Gleiche Eingabe, gleiche Nachrichten.
 * Die System-Nachricht ist je Sprache fest (docs/LOKALE_MODELLE.md, Regel 10: Zwischenspeicher der Engine); alles Veränderliche steht in der User-Nachricht. */
import { HeinzDiff } from '../../../lib/diffwort.js';

export const FADER = ['skeptiker', 'kuerzer', 'stilist', 'fakten', 'praezise'];
export const ZIELE = ['straffen', 'schaerfen', 'neutralisieren', 'laien'];
export const STUFEN = 5;   // Fader und XY-Achsen: 0 bis 4

const stufe = (v) => Math.min(STUFEN - 1, Math.max(0, Math.round(Number(v) || 0)));
export const faderNormal = (f) => Object.fromEntries(FADER.map((k) => [k, stufe(f && f[k])]));
// XY 0..1 -> Stufe 0..4; fehlt ein Wert, gilt die Mitte
export const xyStufe = (v) => stufe((typeof v === 'number' && isFinite(v) ? v : 0.5) * (STUFEN - 1));

const TEMPERATUR = [0.2, 0.35, 0.5, 0.7, 0.9], TOP_P = [0.7, 0.8, 0.85, 0.9, 0.95];
// y (sachlich -> pointiert) stellt die Temperatur, x (Fokus -> Streuung) Top-P
export function sampling(xy) { return { temperature: TEMPERATUR[xyStufe(xy && xy.y)], top_p: TOP_P[xyStufe(xy && xy.x)] }; }

const T = {
    de: {
        system: 'Du überarbeitest Texte nach den Vorgaben des Auftrags. Behalte die Sprache des Textes bei. Erfinde keine Fakten. Gib nur den überarbeiteten Text aus, ohne Einleitung und ohne Erklärung.',
        auftrag: 'Auftrag', text: 'Text', vorgaben: 'Vorgaben',
        ziel: { straffen: 'Straffe den Text: Wiederholungen und Füllwörter raus.', schaerfen: 'Schärfe den Text: die Kernaussage klar und deutlich.', neutralisieren: 'Formuliere den Text neutral und ohne Wertungen.', laien: 'Schreibe den Text so, dass Laien ihn verstehen.' },
        grad: ['', 'leicht', 'mittel', 'deutlich', 'sehr stark'],
        fader: {
            skeptiker: 'Skeptiker: Hänge unter „Einwände:“ höchstens {n} Einwände oder Risiken an.',
            kuerzer: 'Kürzen ({g}): Ziel sind etwa {p} Prozent weniger Text.',
            stilist: 'Stil ({g}): Verbessere Ton und Satzrhythmus.',
            fakten: 'Fakten ({g}): Trenne Belegtes von Meinung und kennzeichne unbelegte Behauptungen.',
            praezise: 'Präzision ({g}): Ersetze vage Wörter durch klare Begriffe.',
        },
        x: ['Bleib eng am Gedankengang des Textes.', 'Bleib weitgehend beim Gedankengang des Textes.', '', 'Du darfst Nebengedanken aufgreifen.', 'Du darfst neue Blickwinkel und Ideen einbringen.'],
        y: ['Ton: streng sachlich.', 'Ton: eher sachlich.', '', 'Ton: eher pointiert.', 'Ton: deutlich pointiert.'],
    },
    en: {
        system: 'You revise texts according to the brief. Keep the language of the text. Do not invent facts. Output only the revised text, without introduction or explanation.',
        auftrag: 'Brief', text: 'Text', vorgaben: 'Settings',
        ziel: { straffen: 'Tighten the text: remove repetition and filler.', schaerfen: 'Sharpen the text: make the core message clear.', neutralisieren: 'Rewrite the text in neutral words without judgement.', laien: 'Rewrite the text so that lay readers understand it.' },
        grad: ['', 'light', 'medium', 'clear', 'very strong'],
        fader: {
            skeptiker: 'Sceptic: under “Objections:” add at most {n} objections or risks.',
            kuerzer: 'Shorten ({g}): aim for about {p} percent less text.',
            stilist: 'Style ({g}): improve tone and sentence rhythm.',
            fakten: 'Facts ({g}): separate evidence from opinion and mark unsupported claims.',
            praezise: 'Precision ({g}): replace vague words with clear terms.',
        },
        x: ['Stay close to the line of thought of the text.', 'Mostly stay with the line of thought of the text.', '', 'You may pick up side thoughts.', 'You may bring in new angles and ideas.'],
        y: ['Tone: strictly factual.', 'Tone: rather factual.', '', 'Tone: rather pointed.', 'Tone: clearly pointed.'],
    },
};
const PROZENT = [0, 10, 25, 40, 55];

export function bauePrompt({ text = '', ziel = 'straffen', fader = {}, xy = {}, lang = 'en' } = {}) {
    const d = T[lang] || T.en, f = faderNormal(fader);
    const zeilen = FADER.filter((k) => f[k] > 0).map((k) => d.fader[k].replace('{n}', f[k]).replace('{g}', d.grad[f[k]]).replace('{p}', PROZENT[f[k]]));
    zeilen.push(d.x[xyStufe(xy.x)], d.y[xyStufe(xy.y)]);
    const extra = zeilen.filter(Boolean).map((z) => '- ' + z).join('\n');
    const user = d.auftrag + ': ' + (d.ziel[ziel] || d.ziel.straffen) + (extra ? '\n' + d.vorgaben + ':\n' + extra : '') + '\n\n' + d.text + ':\n' + String(text).trim();
    return { system: d.system, user, messages: [{ role: 'system', content: d.system }, { role: 'user', content: user }] };
}

// { teile, anzahl } oder null (Text zu lang für den Vergleich)
export function werteDiff(alt, neu) { return HeinzDiff.vergleiche(alt, neu); }
