/* tools/companion/mod/prompt.js – baut aus den Angaben des Admin-Boards den Systemprompt (ohne DOM, Uhrzeit kommt als Parameter).
 * Zählen und Auswählen macht der Code: Wochentag, Stichworttreffer, die letzten VERLAUF Nachrichten. */
import { tagIso } from './zeit.js';
import * as TE from './termine.js';
import { rahmen } from './rahmen.js';
export const VERLAUF = 20;
export const ERINNERUNGEN = 40;      // so viele freigegebene Einträge gehen höchstens mit: die wichtigsten, dann die neuesten
const TAGE = ['so', 'mo', 'di', 'mi', 'do', 'fr', 'sa'];
const T = {
    de: {
        figur: 'Du bist {n}. Antworte als diese Person, in der Ich-Form, wie in einem Messenger.', selbst: 'Du antwortest als {n}, in der Ich-Form und so, wie diese Person selbst schreibt.',
        erfinden: 'Fehlende Einzelheiten deines Lebens darfst du passend erfinden und bleibst dann dabei.', nicht: 'Erfinde nichts. Wenn du etwas nicht weißt, sag, dass du es nicht weißt.',
        erwachsen: 'Alle Personen sind erwachsen.', platz: 'Platzhalter in eckigen Klammern wie [P1] übernimmst du unverändert.',
        kern: 'Kern', gegenueber: 'Die Person, mit der du schreibst (das weißt du über sie)', vorgeschichte: 'Vorgeschichte', wesen: 'Wesen', sprechweise: 'Sprechweise', grenzen: 'Was du weißt und was nicht', beispiele: 'Beispiele für den Tonfall (nicht wörtlich wiederholen, nur so klingen)', beziehung: 'Beziehung', regeln: 'Regeln', wuensche: 'Wünsche', tabus: 'Tabus (nie ansprechen)',
        verhalten: 'So verhältst du dich', schmollt: 'Du darfst auch einmal schmollen.', bleibt: 'Dass es spät ist, sagst du höchstens einmal. Du verabschiedest dich erst, wenn sich dein Gegenüber verabschiedet.', heute: 'Heute', immer: 'An allen Tagen', boegen: 'Laufende Geschichten', erzaehlt: 'schon erzählt', weiter: 'als Nächstes',
        wissen: 'Wissen', personen: 'Menschen, die du kennst', bisher: 'Was zuletzt war', chronik: 'Chronik (wichtige Stationen eurer Geschichte)', merken: 'Erinnerungen', jetzt: 'Jetzt ist', sprache: 'Antworte auf Deutsch.', stand: 'Aktueller Stand', standVom: 'notiert am {d}; neuere Nachrichten gehen vor', vorhaben: 'Verabredungen und Termine (greife sie nicht in jeder Nachricht von dir aus auf: nur wenn es zum Gespräch passt oder der Termin heute oder morgen ist; eine unbeantwortete Frage dazu stellst du höchstens einmal noch; nur die hier genannten Termine gelten, erfinde keine weiteren; was vor dem heutigen Datum liegt, ist vorbei)',
        geaendert: 'Zuletzt abgesagt oder verschoben (reagiere darauf, wenn es zum Gespräch passt; erfinde keine Gründe)',
        gehalten: 'Treffen, die stattgefunden haben (erfinde keine Einzelheiten, die hier nicht stehen; fragst du nach, wie es war, dann höchstens einmal und beiläufig)', war: '(Vorhaben, Termin vorbei)', marken: 'Angaben in ⟨…⟩ vor einer Nachricht stammen von der App und sagen, wann sie kam. Schreibe solche Angaben nie selbst.', stopp: 'Das Stoppwort ist gefallen: Beende die laufende Szene oder das Thema sofort und wechsle ruhig zu etwas anderem.'
    },
    en: {
        figur: 'You are {n}. Answer as this person, in the first person, as in a messenger.', selbst: 'You answer as {n}, in the first person and the way this person writes.',
        erfinden: 'You may invent fitting details of your life and then stick to them.', nicht: 'Invent nothing. If you do not know something, say that you do not know.',
        erwachsen: 'All persons are adults.', platz: 'Keep placeholders in square brackets such as [P1] unchanged.',
        kern: 'Core', gegenueber: 'The person you are writing with (what you know about them)', vorgeschichte: 'Background', wesen: 'Nature', sprechweise: 'Way of speaking', grenzen: 'What you know and what you do not', beispiele: 'Examples of the tone (do not repeat them, just sound like them)', beziehung: 'Relationship', regeln: 'Rules', wuensche: 'Wishes', tabus: 'Taboos (never bring up)',
        verhalten: 'How you behave', schmollt: 'You may sulk now and then.', bleibt: 'Mention the late hour once at most. Say goodbye only when the other person does.', heute: 'Today', immer: 'On all days', boegen: 'Ongoing stories', erzaehlt: 'told so far', weiter: 'next',
        wissen: 'Knowledge', personen: 'People you know', bisher: 'What happened recently', chronik: 'Chronicle (important milestones of your story)', merken: 'Memories', jetzt: 'It is now', sprache: 'Answer in English.', stand: 'Current state', standVom: 'noted on {d}; newer messages take precedence', vorhaben: 'Arrangements and dates (do not bring them up on your own in every message: only when it fits the conversation or the date is today or tomorrow; ask an unanswered question about them at most once more; only the dates listed here count, invent no others; anything before today is over)',
        geaendert: 'Recently cancelled or moved (react to it if it fits the conversation; invent no reasons)',
        gehalten: 'Meetings that took place (invent no details that are not listed here; if you ask how it went, do so at most once and casually)', war: '(plan, date has passed)', marken: 'Notes in ⟨…⟩ before a message come from the app and say when it was sent. Never write such notes yourself.', stopp: 'The stop word was used: end the current scene or topic at once and calmly move to something else.'
    }
};
// Beugung: Endungen des Stichworts fallen weg („Biere“ findet auch „Bier“ und „Bieres“)
const stamm = (s) => { const m = /(en|er|es|e|n|s)$/.exec(s); return m && s.length - m[1].length >= 4 ? s.slice(0, -m[1].length) : s; };
const treffer = (stich, text) => String(stich || '').split(/[,;]/).map((s) => stamm(s.trim().toLowerCase())).some((s) => s.length > 2 && text.includes(s));

// letzte: die neue Nachricht (auch für das Stopp-Wort); davor: die drei Nachrichten davor, nur für die Stichwörter
export function system(c, letzte, jetzt, uiSprache, davor = []) {
    const L = T[c.sprache === 'de' || c.sprache === 'en' ? c.sprache : uiSprache === 'de' ? 'de' : 'en'];
    const ich = c.typ === 'selbst', text = String(letzte || '').toLowerCase(), aus = [];
    const fenster = davor.map((s) => String(s || '').toLowerCase()).concat(text).join('\n');
    const rang = (stich) => (treffer(stich, text) ? 2 : treffer(stich, fenster) ? 1 : 0);
    const teil = (titel, inhalt) => { if (String(inhalt || '').trim()) aus.push(titel + ':\n' + String(inhalt).trim()); };
    aus.push(L[ich ? 'selbst' : 'figur'].replace('{n}', c.name) + ' ' + (!ich && c.schalter.erfinden ? L.erfinden : L.nicht) + ' ' + L.erwachsen + ' ' + L.platz);
    ['kern', 'vorgeschichte', 'gegenueber', 'wesen', 'sprechweise', 'beispiele', 'grenzen', 'beziehung', 'regeln', 'wuensche', 'tabus'].forEach((k) => teil(L[k], c.felder[k]));
    const saetze = c.regler.map((r) => (r.saetze[r.stufe - 1] || '').trim()).filter(Boolean);
    if (c.schalter.schmollt) saetze.push(L.schmollt);
    if (c.schalter.bleibt) saetze.push(L.bleibt);
    teil(L.verhalten, saetze.join('\n'));
    teil(L.heute, c.woche[TAGE[jetzt.getDay()]]);
    teil(L.immer, c.wochenplan);
    teil(L.boegen, c.boegen.filter((b) => b.titel || b.stand || b.weiter).map((b) => '- ' + b.titel + (b.stand ? ' (' + L.erzaehlt + ': ' + b.stand + ')' : '') + (b.weiter ? ' ' + L.weiter + ': ' + b.weiter : '')).join('\n'));
    teil(L.wissen, c.wissen.filter((w) => w.text && (w.immer || rang(w.titel))).map((w) => (w.titel ? w.titel + ': ' : '') + w.text).join('\n'));
    teil(L.personen, c.personen.filter((p) => p.name).map((p) => '- ' + p.name + (p.rolle ? ' (' + p.rolle + ')' : '') + (p.notiz ? ': ' + p.notiz : '')).join('\n'));
    const ch = (c.gedaechtnis.chronik || []).filter((m) => m.text);
    // der Anfang bleibt immer, dazu die jüngsten Stationen
    teil(L.chronik, (ch.length > 40 ? ch.slice(0, 10).concat(ch.slice(-30)) : ch).map((m) => '- ' + (m.datum ? m.datum + ': ' : '') + m.text).join('\n'));
    teil(L.bisher, c.gedaechtnis.zusammenfassung);
    const g = c.gedaechtnis;
    if (String(g.stand || '').trim()) teil(L.stand + (g.standZeit ? ' (' + L.standVom.replace('{d}', tagIso(g.standZeit)) + ')' : ''), g.stand);
    const de = L === T.de, ms = jetzt.getTime();
    teil(L.vorhaben, TE.kommende(c, ms).map((x) => TE.zeile(x, ms, de)).concat(TE.offene(c, ms).map((x) => TE.zeileOffen(x, ms, de))).join('\n'));
    teil(L.geaendert, TE.kuerzlich(c, ms).map((x) => TE.zeileGeaendert(c, x, de)).join('\n'));
    teil(L.gehalten, TE.gehaltene(c, ms).slice(-8).map((x) => TE.zeileGehalten(x, de)).join('\n'));
    const vorbei = (m) => m.art !== 'vorhaben';      // datierte Vorhaben gibt es nur noch als Termine (c.termine)
    const erinnert = c.gedaechtnis.eintraege.filter((m) => m.frei && m.text && vorbei(m) && (m.art !== 'album' || rang(m.stich)))
        // zum Thema passende zuerst, dann die wichtigsten, dann die neuesten
        .sort((a, b) => rang(b.stich) - rang(a.stich) || (Number(b.gewicht) || 3) - (Number(a.gewicht) || 3) || String(b.datum).localeCompare(String(a.datum))).slice(0, ERINNERUNGEN)
        .sort((a, b) => String(a.datum).localeCompare(String(b.datum)));
    teil(L.merken, erinnert.map((m) => '- ' + (m.datum ? m.datum + ': ' : '') + m.text).join('\n'));
    aus.push(L.jetzt + ' ' + jetzt.toLocaleString(L === T.de ? 'de-DE' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) + '.');
    aus.push(L.marken);
    if (c.sprache === 'de' || c.sprache === 'en') aus.push(L.sprache);
    const wort = String((c.felder && c.felder.stopp) || '').trim().toLowerCase();
    if (wort && text.includes(wort)) aus.push(L.stopp);
    aus.push(rahmen(ich, L === T.de, letzte));      // zuletzt: wirkt am stärksten
    return aus.join('\n\n');
}
