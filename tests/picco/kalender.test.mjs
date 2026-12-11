// Tests von tools/picco/mod/kalender.js (iCal lesen, Wiederholungen, Seite „Kalender“). Läuft mit TZ=Europe/Berlin (setzt test_picco.py).
import test from 'node:test';
import assert from 'node:assert/strict';
import { termine, nachTagen, seitenText, seiten, bald, mitKopfzeile, adresseFehler, zeilen, MAX_SEITE_BYTES } from '../../tools/picco/mod/kalender.js';

const JETZT = new Date(2026, 11, 11, 0, 41);            // Fr 11.12.2026 00:41 Ortszeit
const cal = (...ev) => 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//DE\r\n' + ev.join('\r\n') + '\r\nEND:VCALENDAR\r\n';
const ev = (...z) => ['BEGIN:VEVENT', ...z, 'END:VEVENT'].join('\r\n');
const text = (ics, jetzt = JETZT, lang = 'de') => seitenText(nachTagen(termine(ics, jetzt), jetzt), jetzt, lang);

test('Zeitzone der Prüfung ist Berlin', () => { assert.equal(new Date(2026, 11, 11, 12).getTimezoneOffset(), -60); });

test('Seite wie im Auftrag: heute, morgen, später; ganztägig; Zeiten in Ortszeit', () => {
    const ics = cal(
        ev('UID:a', 'DTSTART:20261211T080000Z', 'DTEND:20261211T090000Z', 'SUMMARY:Zahnarzt'),            // 09:00 Berlin
        ev('UID:b', 'DTSTART;TZID=Europe/Berlin:20261211T143000', 'DTEND;TZID=Europe/Berlin:20261211T150000', 'SUMMARY:Anruf Bank'),
        ev('UID:c', 'DTSTART;VALUE=DATE:20261212', 'DTEND;VALUE=DATE:20261213', 'SUMMARY:Geburtstag Anna'),
        ev('UID:d', 'DTSTART:20261214T090000', 'DTEND:20261214T100000', 'SUMMARY:Team'));                   // schwebend
    const s = seiten(termine(ics, JETZT), JETZT, 'de');
    assert.equal(seiten(termine(ics, JETZT), JETZT).kalender,
        '# Kalender\n@ 11.12. 00:41\n\nHeute, Fr 11.12.\n09:00 Zahnarzt\n14:30 Anruf Bank\n\nMorgen, Sa 12.12.\nganztägig Geburtstag Anna\n\nMo 14.12.\n09:00 Team');
    assert.equal(s.anzahl, 4);
    assert.equal(s.gleich, null);
});

test('Englisch', () => {
    const ics = cal(ev('UID:a', 'DTSTART;VALUE=DATE:20261211', 'DTEND;VALUE=DATE:20261212', 'SUMMARY:Holiday'));
    assert.equal(text(ics, JETZT, 'en'), 'Today, Fri 11.12.\nall day Holiday');
    assert.equal(text(cal(), JETZT, 'en'), 'No events in the next 7 days.');
    assert.equal(text(cal()), 'Keine Termine in den nächsten 7 Tagen.');
});

test('Fenster: heute bis in 7 Tagen, nicht der achte Tag, nicht gestern', () => {
    const t = (d) => ev('UID:' + d, 'DTSTART;VALUE=DATE:202612' + d, 'DTEND;VALUE=DATE:202612' + String(+d + 1).padStart(2, '0'), 'SUMMARY:T' + d);
    const l = termine(cal(t('10'), t('11'), t('18'), t('19')), JETZT).map((x) => x.titel);
    assert.deepEqual(l, ['T11', 'T18']);
});

test('Beendete Termine von heute fehlen, laufende bleiben', () => {
    const jetzt = new Date(2026, 11, 11, 12, 0);
    const ics = cal(ev('UID:a', 'DTSTART;TZID=Europe/Berlin:20261211T090000', 'DTEND;TZID=Europe/Berlin:20261211T100000', 'SUMMARY:Vorbei'),
        ev('UID:b', 'DTSTART;TZID=Europe/Berlin:20261211T113000', 'DTEND;TZID=Europe/Berlin:20261211T130000', 'SUMMARY:Läuft'),
        ev('UID:c', 'DTSTART;TZID=Europe/Berlin:20261211T150000', 'DTEND;TZID=Europe/Berlin:20261211T160000', 'SUMMARY:Später'));
    assert.equal(text(ics, jetzt), 'Heute, Fr 11.12.\n11:30 Läuft\n15:00 Später');
});

test('Termin über Mitternacht seit gestern: „bis“', () => {
    const ics = cal(ev('UID:a', 'DTSTART;TZID=Europe/Berlin:20261210T220000', 'DTEND;TZID=Europe/Berlin:20261211T020000', 'SUMMARY:Nachtschicht'));
    assert.equal(text(ics), 'Heute, Fr 11.12.\nbis 02:00 Nachtschicht');
});

test('Ganztägig über mehrere Tage steht an jedem Tag', () => {
    const ics = cal(ev('UID:a', 'DTSTART;VALUE=DATE:20261211', 'DTEND;VALUE=DATE:20261214', 'SUMMARY:Urlaub'));
    assert.equal(text(ics), 'Heute, Fr 11.12.\nganztägig Urlaub\n\nMorgen, Sa 12.12.\nganztägig Urlaub\n\nSo 13.12.\nganztägig Urlaub');
});

test('Andere Zeitzone: New York 15:00 ist in Berlin 21:00', () => {
    const ics = cal(ev('UID:a', 'DTSTART;TZID=America/New_York:20261211T150000', 'DTEND;TZID=America/New_York:20261211T160000', 'SUMMARY:Call'));
    assert.match(text(ics), /21:00 Call/);
});

test('Unbekannte Zeitzone fällt auf Ortszeit zurück', () => {
    const ics = cal(ev('UID:a', 'DTSTART;TZID=Mitteleuropa/Fantasie:20261211T150000', 'DTEND;TZID=Mitteleuropa/Fantasie:20261211T160000', 'SUMMARY:Irgendwo'));
    assert.match(text(ics), /15:00 Irgendwo/);
});

test('Wöchentlich (BYDAY, Sommerzeit): Dienstag 09:00 Berlin bleibt im Dezember 09:00', () => {
    const ics = cal(ev('UID:w', 'DTSTART;TZID=Europe/Berlin:20260707T090000', 'DTEND;TZID=Europe/Berlin:20260707T100000', 'RRULE:FREQ=WEEKLY;BYDAY=TU', 'SUMMARY:Jour fixe'));
    const l = termine(ics, JETZT);
    assert.equal(l.length, 1);                                        // nur Di 15.12.
    assert.match(text(ics), /Di 15\.12\.\n09:00 Jour fixe/);
});

test('Wöchentlich mit Intervall 2 und mehreren Tagen', () => {
    const ics = cal(ev('UID:w', 'DTSTART;TZID=Europe/Berlin:20261207T180000', 'DTEND;TZID=Europe/Berlin:20261207T190000', 'RRULE:FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE', 'SUMMARY:Chor'));
    // Woche ab Mo 07.12.: Mo 07.12. (vorbei vor dem Fenster), Mi 09.12. (vorbei); danach Woche ab 21.12. liegt außerhalb (Fenster endet 18.12.)
    assert.equal(termine(ics, JETZT).length, 0);
    const fr = termine(ics, new Date(2026, 11, 20, 8, 0));            // Fenster 20.12. bis 27.12.: Mo 21.12. und Mi 23.12.
    assert.deepEqual(fr.map((x) => new Date(x.von).getDate()), [21, 23]);
});

test('Ausnahme (EXDATE) und verschobener Einzeltermin (RECURRENCE-ID)', () => {
    const ics = cal(
        ev('UID:t', 'DTSTART;TZID=Europe/Berlin:20261201T090000', 'DTEND;TZID=Europe/Berlin:20261201T093000', 'RRULE:FREQ=DAILY', 'EXDATE;TZID=Europe/Berlin:20261212T090000', 'SUMMARY:Daily'),
        ev('UID:t', 'RECURRENCE-ID;TZID=Europe/Berlin:20261213T090000', 'DTSTART;TZID=Europe/Berlin:20261213T110000', 'DTEND;TZID=Europe/Berlin:20261213T113000', 'SUMMARY:Daily verschoben'));
    const t = text(ics);
    assert.match(t, /Heute, Fr 11\.12\.\n09:00 Daily/);
    assert.doesNotMatch(t, /Sa 12\.12\./);                            // ausgenommen
    assert.match(t, /So 13\.12\.\n11:00 Daily verschoben/);
    assert.doesNotMatch(t, /So 13\.12\.\n09:00/);
    assert.match(t, /Mo 14\.12\.\n09:00 Daily/);
});

test('COUNT und UNTIL', () => {
    const c = cal(ev('UID:c', 'DTSTART;VALUE=DATE:20261209', 'DTEND;VALUE=DATE:20261210', 'RRULE:FREQ=DAILY;COUNT=4', 'SUMMARY:Kur'));   // 9., 10., 11., 12.
    assert.equal(termine(c, JETZT).length, 2);                         // von 4 Tagen bleiben heute und morgen im Fenster
    assert.match(text(c), /Heute, Fr 11\.12\.\nganztägig Kur\n\nMorgen, Sa 12\.12\.\nganztägig Kur$/);
    const u = cal(ev('UID:u', 'DTSTART;TZID=Europe/Berlin:20261201T080000', 'DTEND;TZID=Europe/Berlin:20261201T083000', 'RRULE:FREQ=DAILY;UNTIL=20261213T073000Z', 'SUMMARY:Lauf'));
    assert.match(text(u), /So 13\.12\.\n08:00 Lauf$/);               // 13.12. 08:00 Berlin = 07:00Z ≤ UNTIL
});

test('Monatlich: letzter Freitag und erster Montag', () => {
    const j = new Date(2026, 11, 1, 8, 0);                             // Fenster 1.12. bis 8.12.
    const erster = cal(ev('UID:m', 'DTSTART;TZID=Europe/Berlin:20260105T100000', 'DTEND;TZID=Europe/Berlin:20260105T110000', 'RRULE:FREQ=MONTHLY;BYDAY=1MO', 'SUMMARY:Plenum'));
    assert.match(text(erster, j), /Mo 07\.12\.\n10:00 Plenum/);
    const letzter = cal(ev('UID:l', 'DTSTART;TZID=Europe/Berlin:20260130T100000', 'DTEND;TZID=Europe/Berlin:20260130T110000', 'RRULE:FREQ=MONTHLY;BYDAY=-1FR', 'SUMMARY:Abschluss'));
    assert.match(text(letzter, new Date(2026, 11, 25, 8, 0)), /Fr 25\.12\.\n10:00 Abschluss/);
    const tag = cal(ev('UID:d', 'DTSTART;VALUE=DATE:20260131', 'DTEND;VALUE=DATE:20260201', 'RRULE:FREQ=MONTHLY;BYMONTHDAY=31', 'SUMMARY:Ultimo'));
    assert.match(text(tag, new Date(2026, 11, 28, 8, 0)), /Do 31\.12\.\nganztägig Ultimo/);   // Monate ohne 31. werden übersprungen
});

test('Jährlich: Geburtstag aus dem Jahr 1990', () => {
    const ics = cal(ev('UID:g', 'DTSTART;VALUE=DATE:19901212', 'DTEND;VALUE=DATE:19901213', 'RRULE:FREQ=YEARLY', 'SUMMARY:Geburtstag Anna'));
    assert.equal(text(ics), 'Morgen, Sa 12.12.\nganztägig Geburtstag Anna');
});

test('Abgesagt wird übersprungen, DURATION wird gelesen', () => {
    const ics = cal(ev('UID:x', 'DTSTART:20261211T100000Z', 'DTEND:20261211T110000Z', 'STATUS:CANCELLED', 'SUMMARY:Abgesagt'),
        ev('UID:y', 'DTSTART;TZID=Europe/Berlin:20261210T230000', 'DURATION:PT2H', 'SUMMARY:Lang'));
    assert.equal(text(ics), 'Heute, Fr 11.12.\nbis 01:00 Lang');
});

test('Text: Entfaltung, Maskierung, Anführungszeichen in Parametern, Titelkürzung', () => {
    const ics = 'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:z\r\nDTSTART;TZID="Europe/Berlin":20261211T090000\r\nDTEND;TZID="Europe/Berlin":20261211T100000\r\nSUMMARY:Arzt\\, Dr. M\;ller\\nneu\r\n  ergänzt\r\nEND:VEVENT\r\nEND:VCALENDAR';
    assert.equal(text(ics), 'Heute, Fr 11.12.\n09:00 Arzt, Dr. M;ller neu ergänzt');
    const lang = cal(ev('UID:l', 'DTSTART;VALUE=DATE:20261211', 'SUMMARY:' + 'x'.repeat(100)));
    assert.equal(text(lang).split('\n')[1], 'ganztägig ' + 'x'.repeat(59) + '…');
    assert.equal(zeilen('A:1\r\n B\r\nC;P=\"a:b\":2').length, 2);
});

test('Beschreibung, Ort und Teilnehmer erscheinen nie', () => {
    const ics = cal(ev('UID:a', 'DTSTART;VALUE=DATE:20261211', 'SUMMARY:Treffen', 'DESCRIPTION:geheim', 'LOCATION:Hinterzimmer', 'ATTENDEE;CN=Max:mailto:max@example.com', 'ORGANIZER:mailto:o@example.com'));
    const t = seiten(termine(ics, JETZT), JETZT).kalender;
    for (const w of ['geheim', 'Hinterzimmer', 'Max', 'mailto', 'example']) assert.ok(!t.includes(w), w);
});

test('Länge: höchstens 2 KB, gekürzt mit „…“, Umlaute zählen als Bytes', () => {
    const viele = []; for (let i = 0; i < 300; i++) viele.push(ev('UID:v' + i, 'DTSTART;TZID=Europe/Berlin:20261211T' + String(8 + (i % 14)).padStart(2, '0') + '0000', 'DTEND;TZID=Europe/Berlin:20261211T235900', 'SUMMARY:Übung ' + i));
    const t = text(cal(...viele));
    assert.ok(new TextEncoder().encode(t).length <= MAX_SEITE_BYTES, String(new TextEncoder().encode(t).length));
    assert.ok(t.endsWith('\n…'));
    assert.ok(t.startsWith('Heute, Fr 11.12.\n'));
});

test('Gleich: Termin in der nächsten Stunde als eigene Seite mit „! prio=1“', () => {
    const jetzt = new Date(2026, 11, 11, 8, 30);
    const ics = cal(ev('UID:a', 'DTSTART;TZID=Europe/Berlin:20261211T090000', 'DTEND;TZID=Europe/Berlin:20261211T100000', 'SUMMARY:Zahnarzt'),
        ev('UID:b', 'DTSTART;TZID=Europe/Berlin:20261211T093000', 'DTEND;TZID=Europe/Berlin:20261211T100000', 'SUMMARY:Anruf'),
        ev('UID:c', 'DTSTART;TZID=Europe/Berlin:20261211T143000', 'DTEND;TZID=Europe/Berlin:20261211T150000', 'SUMMARY:Später'),
        ev('UID:d', 'DTSTART;VALUE=DATE:20261211', 'SUMMARY:Ganztag'));
    const s = seiten(termine(ics, jetzt), jetzt, 'de');
    assert.equal(s.gleich, '# Gleich\n@ 11.12. 08:30\n! prio=1\n\n09:00 Zahnarzt\n09:30 Anruf');
    assert.equal(bald(termine(ics, jetzt), new Date(2026, 11, 11, 7, 0)).length, 0);      // 2 Stunden vorher: noch nichts
    assert.equal(bald(termine(ics, jetzt), new Date(2026, 11, 11, 9, 30)).map((x) => x.titel).join(), 'Anruf');   // ein begonnener zählt nicht mehr
    assert.equal(mitKopfzeile('# A\n@ x\n\nB', '! prio=1'), '# A\n@ x\n! prio=1\n\nB');
});

test('Zeile „@“ zeigt den Abruf, der Inhaltshash ändert sich dadurch nicht', async () => {
    const { inhaltsHash } = await import('../../tools/picco/mod/rahmen.js');
    const ics = cal(ev('UID:a', 'DTSTART;VALUE=DATE:20261211', 'SUMMARY:Treffen'));
    const a = seiten(termine(ics, JETZT), JETZT, 'de', new Date(2026, 11, 11, 0, 41)).kalender;
    const b = seiten(termine(ics, JETZT), JETZT, 'de', new Date(2026, 11, 11, 7, 2)).kalender;
    assert.notEqual(a, b);
    assert.equal(inhaltsHash(a), inhaltsHash(b));
});

test('Leere und kaputte Eingaben stürzen nicht ab', () => {
    assert.deepEqual(termine('', JETZT), []);
    assert.deepEqual(termine('Quatsch\r\nohne Doppelpunkt', JETZT), []);
    assert.deepEqual(termine(cal(ev('UID:a', 'DTSTART:kaputt', 'SUMMARY:x')), JETZT), []);
    assert.deepEqual(termine(cal(ev('UID:a', 'SUMMARY:ohne Start')), JETZT), []);
    assert.deepEqual(termine(cal(ev('UID:a', 'DTSTART;VALUE=DATE:20261211', 'RRULE:FREQ=SECONDLY', 'SUMMARY:x')), JETZT).length, 1);   // unbekannte Regel: nur der Einzeltermin
});

test('Tempo: 300 wöchentliche Termine seit 2015 in unter 2 Sekunden', () => {
    const viele = []; for (let i = 0; i < 300; i++) viele.push(ev('UID:p' + i, 'DTSTART;TZID=Europe/Berlin:20150106T090000', 'DTEND;TZID=Europe/Berlin:20150106T100000', 'RRULE:FREQ=WEEKLY;BYDAY=TU,FR', 'SUMMARY:W' + i));
    const t0 = Date.now(); const l = termine(cal(...viele), JETZT); const ms = Date.now() - t0;
    assert.equal(l.length, 300 * 3);                                  // Fr 11.12., Di 15.12. und Fr 18.12. (das Fenster hat 8 Tage)
    assert.ok(ms < 2000, ms + ' ms');
});

test('Adresse grob prüfen', () => {
    assert.equal(adresseFehler(''), 'leer');
    assert.equal(adresseFehler('hallo'), 'form');
    assert.equal(adresseFehler('http://calendar.google.com/x/basic.ics'), 'form');
    assert.equal(adresseFehler('https://calendar.google.com/calendar/ical/abc%40gmail.com/private-1234/basic.ics'), '');
    assert.equal(adresseFehler('webcal://calendar.google.com/calendar/ical/abc/private-1/basic.ics'), '');
});
