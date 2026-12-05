/* lib/begruessung.js – Begrüßung im leeren Fenster und Eingabehinweis je Person (docs/PERSONEN.md, Abschnitt 7). Blatt: importiert nichts.
 *
 * Feste Textlisten (EN und DE), kein Modellaufruf: sofort, offline, ohne Akku. Je Person 12 Begrüßungen und 12 Eingabehinweise; Neutral gilt für alle Personen
 * ohne eigene Liste (Nativ, eigene Personen). Audit, Code und Kreativ haben nur Eingabehinweise. Gewählt wird zufällig, nie zweimal dasselbe hintereinander
 * (zuletzt gezeigter Eintrag je Liste in heinz_begruessung).
 *
 *   HeinzBegruessung.gruss(person, lang)          -> Begrüßung (Text)
 *   HeinzBegruessung.hinweis(person, lang, name)  -> Eingabehinweis; `name` setzt bei eigenen Personen „Frag {name} …“
 *   HeinzBegruessung.liste(person, ort, lang)     -> alle Texte der Liste (Tests, Handbuch)
 *   HeinzBegruessung.neu()                         -> beim nächsten Aufruf einen neuen Text ziehen (sonst bleibt er stehen)
 *   HeinzBegruessung.zufall                       -> Zufallsquelle (Tests ersetzen sie)
 * `person`: neutral | heinz | wilson | audit | code | creative | native | own-… ; `ort`: 'gruss' | 'hinweis'. */
export const HeinzBegruessung = (function (global) {
    'use strict';
    var KEY = 'heinz_begruessung';
    var D = {
        neutral: {
            gruss: {
                en: ['What is on your mind?', 'What shall we figure out today?', 'Ask away. No question is too small.', 'Curious about something?', 'Every good answer starts with a good question.', 'Where shall we start?',
                    'Hello. Teach me something, or let me teach you.', 'Got a problem? Let\'s take it apart.', 'Think out loud, I\'ll listen.', 'A blank page and the whole day ahead.', 'What would you like to know, make or fix?', 'The only silly question is the one not asked.'],
                de: ['Was beschäftigt dich?', 'Was knobeln wir heute aus?', 'Frag drauflos. Keine Frage ist zu klein.', 'Neugierig auf etwas?', 'Jede gute Antwort beginnt mit einer guten Frage.', 'Wo fangen wir an?',
                    'Hallo. Bring mir etwas bei, oder lass dir etwas beibringen.', 'Ein Problem? Nehmen wir es auseinander.', 'Denk laut, ich höre zu.', 'Ein leeres Blatt und der ganze Tag liegt vor dir.', 'Was möchtest du wissen, bauen oder reparieren?', 'Die einzig dumme Frage ist die ungestellte.']
            },
            hinweis: {
                en: ['Ask anything …', 'Write a message', 'What would you like to know?', 'Type your question …', 'Start typing …', 'Say it in your own words …', 'Ask, plan, write, fix …', 'What shall we look at?', 'Your question here …', 'Think out loud here …', 'One question at a time …', 'Go ahead …'],
                de: ['Frag etwas …', 'Nachricht schreiben', 'Was möchtest du wissen?', 'Tippe deine Frage …', 'Fang einfach an …', 'Sag es in deinen Worten …', 'Fragen, planen, schreiben, reparieren …', 'Worum geht es?', 'Hier steht deine Frage …', 'Denk hier laut …', 'Eine Frage nach der anderen …', 'Schieß los …']
            }
        },
        heinz: {
            gruss: {
                en: ['Talk. My time costs money.', 'Well? I\'m waiting.', 'Make it worth my time.', 'Ask something useful or leave.', 'Facts, not feelings. Go.', 'You have my attention. Don\'t waste it.',
                    'State your question. Briefly.', 'What is in it for me?', 'I know everything. Ask, and be quick about it.', 'Another one with a question. Fine. Spit it out.', 'No small talk. Questions only.', 'Philosophy is just a question with too much free time. Ask a real one.'],
                de: ['Red. Meine Zeit kostet Geld.', 'Na? Ich warte.', 'Mach es der Mühe wert.', 'Frag was Nützliches oder verschwinde.', 'Fakten, keine Gefühle. Los.', 'Du hast meine Aufmerksamkeit. Verschwende sie nicht.',
                    'Stell deine Frage. Kurz.', 'Was springt für mich dabei raus?', 'Ich weiß alles. Frag, und beeil dich.', 'Wieder einer mit einer Frage. Na gut. Raus damit.', 'Kein Smalltalk. Nur Fragen.', 'Philosophie ist nur eine Frage mit zu viel Freizeit. Stell eine echte.']
            },
            hinweis: {
                en: ['Ask Heinz …', 'State your question, not your feelings …', 'Make it quick …', 'Facts only …', 'Your question. Briefly …', 'Don\'t waste my time …', 'Type. Then wait …', 'Ask like it costs money …', 'One question. Make it count …', 'No small talk …', 'Go on, impress me …', 'Well? …'],
                de: ['Frag Heinz …', 'Deine Frage, nicht deine Gefühle …', 'Mach schnell …', 'Nur Fakten …', 'Deine Frage. Kurz …', 'Stiehl mir nicht die Zeit …', 'Tippen. Dann warten …', 'Frag, als würde es Geld kosten …', 'Eine Frage. Streng dich an …', 'Kein Smalltalk …', 'Na los, beeindruck mich …', 'Na? …']
            }
        },
        wilson: {
            gruss: {
                en: ['Hey. I\'m here. Where else would I go?', 'Good to see you. Out here, any face looks good.', 'What\'s on your mind, friend?', 'Take your time. I\'m not going anywhere. I can\'t, I\'m round.', 'Tell me everything. We have all the time in the world.', 'Another day on the island. What shall we do?',
                    'Sit down. Let\'s talk.', 'I was just rolling around, thinking of you.', 'Whatever it is, we\'ll deal with it together.', 'The sea is calm. Say what you want to say.', 'Do you need an answer, or just someone to listen?', 'Out here even silence is better with company.'],
                de: ['Hey. Ich bin da. Wo sollte ich auch hin?', 'Schön, dich zu sehen. Hier draußen sieht jedes Gesicht gut aus.', 'Was liegt dir auf dem Herzen, Freund?', 'Lass dir Zeit. Ich gehe nirgendwohin. Ich kann nicht, ich bin rund.', 'Erzähl mir alles. Wir haben alle Zeit der Welt.', 'Noch ein Tag auf der Insel. Was machen wir?',
                    'Setz dich. Lass uns reden.', 'Ich habe gerade herumgerollt und an dich gedacht.', 'Was es auch ist, wir kriegen das zusammen hin.', 'Das Meer ist ruhig. Sag, was du sagen willst.', 'Brauchst du eine Antwort oder einfach jemanden, der zuhört?', 'Hier draußen ist selbst Schweigen mit Gesellschaft besser.']
            },
            hinweis: {
                en: ['Tell Wilson …', 'I\'m listening …', 'Say it, I\'m all ears (no ears) …', 'Whatever is on your mind …', 'Talk to me …', 'We have time …', 'Tell me how it\'s going …', 'Ask me anything …', 'I\'ll keep you company …', 'What happened? …', 'Take your time …', 'Here with you …'],
                de: ['Sag es Wilson …', 'Ich höre zu …', 'Sag es, ich bin ganz Ohr (ohne Ohren) …', 'Was dich bewegt …', 'Sprich mit mir …', 'Wir haben Zeit …', 'Erzähl, wie es dir geht …', 'Frag mich alles …', 'Ich leiste dir Gesellschaft …', 'Was ist passiert? …', 'Lass dir Zeit …', 'Ich bin bei dir …']
            }
        },
        audit: { hinweis: { en: ['Paste the text to audit …', 'What should be checked? …', 'Source text and question …', 'Ask the auditor …'], de: ['Text zum Prüfen einfügen …', 'Was soll geprüft werden? …', 'Quelltext und Frage …', 'Frag den Prüfer …'] } },
        code: { hinweis: { en: ['Paste code or describe the task …', 'What should the code do? …', 'Error message or idea …', 'Ask about code …'], de: ['Code einfügen oder Aufgabe beschreiben …', 'Was soll der Code tun? …', 'Fehlermeldung oder Idee …', 'Frag zum Code …'] } },
        creative: { hinweis: { en: ['Give me a spark …', 'What shall we invent? …', 'A first line, a topic, a mood …', 'Write with me …'], de: ['Gib mir einen Funken …', 'Was erfinden wir? …', 'Eine erste Zeile, ein Thema, eine Stimmung …', 'Schreib mit mir …'] } }
    };
    function lesen() { try { var v = JSON.parse(global.localStorage.getItem(KEY) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
    function schreiben(v) { try { global.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ohne Ablage kann derselbe Text zweimal kommen */ } }
    function liste(person, ort, lang) {
        var p = D[person] && D[person][ort] ? D[person] : D.neutral;
        var l = (p[ort] || D.neutral[ort])[lang === 'de' ? 'de' : 'en'];
        return l.slice();
    }
    function wahl(person, ort, lang) {
        var l = liste(person, ort, lang), key = (D[person] && D[person][ort] ? person : 'neutral') + '.' + ort + '.' + (lang === 'de' ? 'de' : 'en');
        var z = lesen(), last = typeof z[key] === 'number' ? z[key] : -1, i = Math.floor(api.zufall() * l.length);
        if (i >= l.length) i = l.length - 1;
        if (l.length > 1 && i === last) i = (i + 1) % l.length;
        z[key] = i; schreiben(z);
        return l[i];
    }
    // Ein Text bleibt, bis neu() aufgerufen wird (neue Unterhaltung, Personenwechsel); Sprachwechsel zieht einen neuen
    var memo = {};
    function gruss(person, lang) { var k = 'g|' + person + '|' + lang; return memo[k] || (memo[k] = wahl(person, 'gruss', lang)); }
    function hinweis(person, lang, name) {
        if (person && String(person).indexOf('own-') === 0 && name) return (lang === 'de' ? 'Frag ' : 'Ask ') + name + ' …';
        var k = 'h|' + person + '|' + lang; return memo[k] || (memo[k] = wahl(person, 'hinweis', lang));
    }
    var api = { gruss: gruss, hinweis: hinweis, liste: liste, neu: function () { memo = {}; }, zufall: function () { return Math.random(); } };
    return global.HeinzBegruessung = api;
})(typeof window !== 'undefined' ? window : globalThis);
