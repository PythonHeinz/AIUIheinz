/* tools/szenenwerkstatt/mod/stueckvorlage.js – ein Stück mit einem anderen Modell anlegen (ohne DOM): Anweisung samt vorhandenen Figuren
 * als Hintergrund zum Kopieren, Antwort (JSON) einlesen, Stück und optional erste Szene anlegen. Besetzt wird hier nichts: Figuren und
 * die beiden Figuren der Szene wählt der Nutzer von Hand. */
import { json } from './vorlage.js';
import * as S from './szenenvorlage.js';
import * as M from './daten.js';

const TEXTE = {
    de: { auftrag: `Du hilfst mir, ein Stück für eine Schreib-App anzulegen: Zwei Romanfiguren sprechen darin miteinander, ein Stück besteht aus Szenen. Ich erzähle dir frei, worum es gehen soll, vielleicht in mehreren Nachrichten. Frag nach, wenn etwas Wichtiges fehlt. Wenn ich „fertig“ sage, antwortest du mit genau einem JSON-Codeblock in der Form unten, ohne Text davor oder danach.
- name: kurzer Titel des Stücks
- szene: optional, die erste Szene; lass den Schlüssel weg, wenn ich noch keine habe
  - titel: kurzer Name der Szene
  - ort, zeit: wo und wann
  - lage: was beide zu Beginn sehen oder wissen
  - will_a, will_b: was nur diese eine Figur heute erreichen will; die andere erfährt es nicht (A fängt an)
  - laenge: Beitragslänge, "kurz", "mittel", "lang" oder leer
Welche Figuren mitspielen, trage ich selbst in der App ein. Die Figuren unten sind nur Hintergrund, damit Szene und Wünsche zu ihnen passen; erfinde keine Figurendaten dazu.`, figuren: 'Meine vorhandenen Figuren:', keine: 'Ich habe noch keine Figuren angelegt.', form: 'Antwortformat:' },
    en: { auftrag: `You help me create a piece for a writing app: two characters of novels talk to each other in it, and a piece consists of scenes. I tell you freely what it should be about, maybe in several messages. Ask if something important is missing. When I say "done", answer with exactly one JSON code block in the form below, with no text before or after.
- name: short title of the piece
- szene: optional, the first scene; leave the key out if I have none yet
  - titel: short name of the scene
  - ort, zeit: where and when
  - lage: what both see or know at the start
  - will_a, will_b: what only this one character wants today; the other does not learn it (A starts)
  - laenge: length of each turn, "kurz" (short), "mittel" (medium), "lang" (long) or empty
I add the characters who take part myself in the app. The characters below are only background so that scene and wishes fit them; do not invent character data.`, figuren: 'My existing characters:', keine: 'I have not created any characters yet.', form: 'Answer format:' }
};
const eins = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const MAX = 30;

export function anweisung(d, lang) {
    const L = TEXTE[lang === 'de' ? 'de' : 'en'];
    const figuren = d.figuren.slice(0, MAX).map((f) => '- ' + f.name + (f.unterzeile ? ' (' + eins(f.unterzeile) + ')' : '') + (f.felder && f.felder.kern ? ' – ' + eins(f.felder.kern).slice(0, 300) : ''));
    const form = { name: '', szene: { titel: '', ort: '', zeit: '', lage: '', will_a: '', will_b: '', laenge: '' } };
    return [L.auftrag, L.figuren + '\n' + (figuren.join('\n') || L.keine), L.form + '\n```json\n' + JSON.stringify(form, null, 1) + '\n```'].join('\n\n');
}

const txt = (v) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
export function lese(text) {
    const j = json(text);
    return j && txt(j.name) ? j : null;
}
/* legt das Stück an (noch ohne Besetzung) und, falls die Antwort eine Szene enthält, deren erste Szene ohne Figuren */
export function uebernehmen(d, j) {
    const st = M.neuesStueck(txt(j.name).replace(/\s+/g, ' ').slice(0, 80));
    d.stuecke.push(st);
    const z = j.szene && typeof j.szene === 'object' ? j.szene : null;
    const hat = z && S.lese(JSON.stringify(z));
    if (hat) { const s = M.neueSzene('', ''); s.stueck = st.id; S.uebernehmen(s, z); d.szenen.push(s); }
    return { id: st.id, name: st.name, szene: !!hat };
}
