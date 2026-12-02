import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bereinige, erkenne, erfasse, MODULE } from '../../lib/wissen/erfassen.js';
import { TYPEN } from '../../lib/wissen/karte.js';

const ifixit = readFileSync(new URL('./ifixit-beispiel.txt', import.meta.url), 'utf8');

test('jeder Typ mit festen Feldern ist ein gültiger Seitentyp', () => { for (const t of Object.keys(MODULE)) assert.ok(TYPEN.includes(t), t); });
test('bereinige: Shop, Bedienleisten und doppelte Zeilen verschwinden, der Rest bleibt', () => {
    const l = bereinige('In den Warenkorb legen\nFrag FixBot\nSpudger\nSpudger\n\n\n\nText\n1 Kommentar\n');
    assert.deepEqual(l, ['Spudger', '', 'Text']);
});
test('erkenne: Anleitung, Rezept, Störung, Kommentar, sonst Notiz', () => {
    assert.equal(erkenne(ifixit), 'anleitung');
    assert.equal(erkenne('Kuchen\nZutaten\n3 Eier\nZubereitung\nBacken'), 'rezept');
    assert.equal(erkenne('Symptom\nRuckelt\nUrsache\nZündkerze'), 'stoerung');
    assert.equal(erkenne('Mein Kommentar\nSchön geschrieben'), 'kommentar');
    assert.equal(erkenne('Einkaufen nicht vergessen'), 'notiz');
});
test('Anleitung aus dem iFixit-Rohtext: Titel, Kennzahlen, Werkzeug, Schritte, Abschluss, Quelle', () => {
    const r = erfasse(ifixit, { quelle: 'iFixit' });
    assert.equal(r.typ, 'anleitung'); assert.equal(r.titel, 'Nintendo DS Rückabdeckung Austausch'); assert.deepEqual(r.hinweise, []);
    assert.deepEqual(r.kennzahlen.map(k => k.key + '=' + k.val), ['Zeitaufwand=5 Minuten', 'Schwierigkeitsgrad=Leicht']);
    const t = r.inhalt;
    assert.match(t, /## Werkzeug & Material\n- iFixit Öffnungswerkzeug\n- Spudger\n- Tri-Point Y00 Schraubendreher\n/);
    assert.equal((t.match(/^### Schritt \d/gm) || []).length, 3); assert.match(t, /### Schritt 1 – Akku\n- Entferne die Cartridge/);
    assert.match(t, /## Abschluss\nUm dein Gerät wieder/); assert.match(t, /\*Quelle: iFixit, Stand 13\. Mai 2024, Creative Commons\*/);
    for (const rausch of ['€', 'Warenkorb', 'FixBot', 'Kommentar hinzufügen', 'Geschenksuche', 'Bild 1 von']) assert.ok(!t.includes(rausch), rausch);
    for (const z of t.split('\n').filter(x => x.startsWith('- '))) assert.ok(ifixit.includes(z.slice(2)), 'nichts erfunden: ' + z);
});
test('Rezept und Störung: feste Abschnitte, Titel aus der ersten Zeile, Kennzahl', () => {
    const r = erfasse('Apfelkuchen\nPortionen: 8\nZutaten\n3 Eier\n500 g Äpfel\nZubereitung:\nAlles mischen und backen.');
    assert.equal(r.typ, 'rezept'); assert.equal(r.titel, 'Apfelkuchen'); assert.deepEqual(r.kennzahlen, [{ key: 'Portionen', val: '8', einheit: '' }]);
    assert.match(r.inhalt, /## Zutaten\n3 Eier\n500 g Äpfel\n\n## Zubereitung\nAlles mischen/);
    const s = erfasse('Motor ruckelt\nSymptom\nRuckeln im Leerlauf\nUrsache\nZündkerze\nLösung\nTauschen');
    assert.equal(s.typ, 'stoerung'); assert.match(s.inhalt, /## Symptom\nRuckeln.*\n\n## Ursache\nZündkerze\n\n## Lösung\nTauschen/);
});
test('Anleitung ohne Schritte und leere Eingabe: Hinweis statt Absturz, Typ lässt sich vorgeben', () => {
    const r = erfasse('Etwas Text', { typ: 'anleitung' }); assert.ok(r.hinweise.includes('noSteps')); assert.equal(r.typ, 'anleitung');
    assert.equal(erfasse('').typ, 'notiz'); assert.equal(erfasse('Text', { typ: 'unsinn' }).typ, 'notiz');
});

import { fuegeUmbrueche, ordneSchritte, baueTypAnfrage, pruefeTyp, baueZeilenAnfrage, pruefeZeilen, ordneZu, sortiereMitKi, zeilenVon } from '../../lib/wissen/erfassen.js';
const DOM = ['technik_kfz', 'it_elektronik', 'allgemein_lexikon'];
// ein „Modell“, das die Zeilen nach dem iFixit-Muster beschriftet (wie ein gutes kleines Modell), mit Gerede und fehlerhaften Nummern dazwischen
function fakeModell() {
    const aufrufe = [];
    return { aufrufe, senden: async (a) => {
        aufrufe.push(a);
        if (/Word 1/.test(a.user)) return 'Anleitung: it_elektronik.';
        const out = [];
        for (const m of a.user.matchAll(/^(\d+) \| (.*)$/gm)) {
            const z = m[2]; let c = 'X';
            if (/^Nintendo DS Rückabdeckung Austausch$/.test(z)) c = 'T';
            else if (/^(Zeitaufwand|Schwierigkeitsgrad)/.test(z) || /^(5 Minuten|Leicht)$/.test(z)) c = 'K';
            else if (/Öffnungswerkzeug|^Spudger|Tri-Point/.test(z)) c = 'W';
            else if (/^Der Austausch/.test(z)) c = 'E';
            else if (/^Schritt \d/.test(z)) c = 'H';
            else if (/^(Entferne|Der Deckel|Heble)/.test(z)) c = 'S';
            else if (/^Um dein Gerät/.test(z)) c = 'A';
            out.push(m[1] + c);
        }
        return 'Here are the labels: ' + out.join(' ') + ' 999Q 5Z';       // unbekannte Nummer und unerlaubter Buchstabe werden verworfen
    } };
}
test('KI-Zuordnung: Typ und Gebiet aus der Antwort, Zeilen nach Buchstaben, Text nur aus dem Rohtext', async () => {
    const m = fakeModell(), r = await sortiereMitKi({ text: ifixit, quelle: 'iFixit', senden: m.senden, domaenen: DOM, chunkGroesse: 12 });
    assert.equal(r.ki, true); assert.equal(r.typ, 'anleitung'); assert.equal(r.domaene, 'it_elektronik'); assert.equal(r.titel, 'Nintendo DS Rückabdeckung Austausch');
    assert.deepEqual(r.kennzahlen.map(k => k.key + '=' + k.val), ['Zeitaufwand=5 Minuten', 'Schwierigkeitsgrad=Leicht']);
    assert.match(r.inhalt, /## Werkzeug & Material\n- iFixit Öffnungswerkzeug\n- Spudger\n- Tri-Point Y00 Schraubendreher/);
    assert.equal((r.inhalt.match(/^### Schritt \d/gm) || []).length, 3); assert.match(r.inhalt, /### Schritt 1 – Akku\n- Entferne die Cartridge/); assert.match(r.inhalt, /## Abschluss\nUm dein Gerät/);
    assert.ok(m.aufrufe.length > 2, 'Zeilen werden in Stücken gesendet'); assert.ok(m.aufrufe.every(a => a.maxTok > 0));
    for (const z of r.inhalt.split('\n').filter(x => x.startsWith('- '))) assert.ok(ifixit.includes(z.slice(2)), 'nichts erfunden: ' + z);
});
test('KI-Zuordnung: vorgegebener Typ ruft das Modell nicht nach dem Typ; Stopp bricht ab; unbeschriftete Zeilen fallen weg (Hinweis)', async () => {
    const m = fakeModell(); await sortiereMitKi({ text: ifixit, typ: 'anleitung', senden: m.senden, domaenen: DOM });
    assert.ok(!m.aufrufe.some(a => /Word 1/.test(a.user)));
    const ac = new AbortController(); ac.abort(); await assert.rejects(sortiereMitKi({ text: ifixit, typ: 'anleitung', senden: m.senden, signal: ac.signal, domaenen: DOM }), /aborted/);
    const z = ['Titel Eins', 'Zutat A', 'Werbung', 'Mischen'], r = ordneZu(z, new Map([[1, 'T'], [2, 'W'], [4, 'Z']]), 'rezept', { text: '' });   // Zeile 3 ohne Buchstabe -> weg
    assert.match(r.inhalt, /## Zutaten\n- Zutat A\n\n## Zubereitung\nMischen/); assert.ok(!r.inhalt.includes('Werbung')); assert.ok(r.hinweise.includes('unlabeled'));
});
test('KI-Zuordnung: Prüfung der Antworten', () => {
    assert.deepEqual(pruefeTyp('Rezept, allgemein_lexikon', DOM), { typ: 'rezept', domaene: 'allgemein_lexikon' }); assert.deepEqual(pruefeTyp('keine Ahnung', DOM), { typ: '', domaene: '' });
    const chunk = [{ nr: 3, z: 'a' }, { nr: 4, z: 'b' }];
    assert.deepEqual([...pruefeZeilen('3T 4: S 9X 3X 4Q', chunk, 'anleitung')], [[3, 'T'], [4, 'S']]);
    assert.match(baueZeilenAnfrage(chunk, 'stoerung').user, /Y = symptom[\s\S]*3 \| a/); assert.match(baueTypAnfrage(['x'], DOM).user, /it_elektronik/);
    assert.equal(zeilenVon('a\n\nIn den Warenkorb legen\nb').length, 2);
});

test('Seitenende (Danksagung, Autorenprofil, Kommentare) wird vor dem Modell abgeschnitten, der Abschlusssatz bleibt', () => {
    const l = zeilenVon(ifixit + '\nGeschafft – Punkte geben!\n20 weitere Personen\nBesonderer Dank\nVauWeh\nWhere do I get a gamepak?');
    assert.ok(l.some(z => z.startsWith('Um dein Gerät'))); assert.ok(!l.some(z => /Geschafft|VauWeh|gamepak/.test(z)));
});
test('KI-Zuordnung: ohne Titel- und Kennzahl-Beschriftung greifen die Regeln, fehlende Zeilen werden einmal nachgefragt', async () => {
    let n = 0; const senden = async (a) => { n++; if (/Word 1/.test(a.user)) return 'anleitung'; const z = [...a.user.matchAll(/^(\d+) \| (.*)$/gm)];
        return z.map(m => m[1] + (/^Schritt \d/.test(m[2]) ? 'H' : /^(Entferne|Der Deckel|Heble)/.test(m[2]) ? 'S' : /Spudger/.test(m[2]) ? 'W' : 'X')).filter((x, i) => n > 3 || i % 2 === 0).join(' '); };
    const r = await sortiereMitKi({ text: ifixit, senden, domaenen: DOM, chunkGroesse: 100 });
    assert.equal(r.titel, 'Nintendo DS Rückabdeckung Austausch'); assert.deepEqual(r.kennzahlen.map(k => k.key), ['Zeitaufwand', 'Schwierigkeitsgrad']); assert.ok(n >= 3, 'Nachfrage');
});

test('Screenshots in falscher Reihenfolge: Statusleiste weg, Schritte nach Nummer sortiert, doppelte Nummern zusammengeführt', () => {
    const t = readFileSync(new URL('./screenshots-beispiel.txt', import.meta.url), 'utf8'), r = erfasse(t, { typ: 'anleitung' }), kopf = (r.inhalt.match(/^### Schritt .*$/gm) || []);
    assert.deepEqual(kopf, ['### Schritt 1 – Akku', '### Schritt 2', '### Schritt 3', '### Schritt 5']);
    assert.match(r.inhalt, /### Schritt 1 – Akku\n- Entferne die Cartridge\n- Der Deckel zum Akkufach[^\n]*\n(- [^\n]*\n)*- Entferne den Akkufachdeckel\./);
    assert.match(r.inhalt, /### Schritt 2\n- Heble den Akku/); assert.match(r.inhalt, /### Schritt 5\n- Ziehe die Rückabdeckung/);
    for (const x of ['07:27', 'C24', 'FixBot', 'Probleme mit', 'Wobei', '1004']) assert.ok(!r.inhalt.includes(x), x);
    assert.ok(zeilenVon(t).some(z => z.startsWith('Entferne den Akkufachdeckel')), 'KI-Weg: „Probleme mit der Anleitung?“ mitten im Text schneidet nichts ab');
    assert.deepEqual(ordneSchritte([{ n: '2', name: '', z: ['Heble den Akku', 'Heble'] }, { n: '2', name: 'Akku', z: ['Heble den Akku'] }, { n: '1', name: '', z: ['A'] }]).map(s => s.n + s.name + s.z.join('|')), ['1A', '2AkkuHeble den Akku']);
});

test('Module: Schritt, Sicherheitshinweis und Hinweis werden eigene Module, Rundreise bleibt stabil', async () => {
    const { modulAusInhalt, inhaltAusModule } = await import('../../lib/wissen/module.js');
    const r = erfasse('Rührkuchen\nZutaten\n200 g Mehl\n100 g Butter\nZubereitung\nButter schmelzen.\nAchtung: Topf ist heiß.\nTipp: Butter vorher kühlen.\nMehl unterrühren.', { typ: 'rezept' });
    assert.deepEqual(r.module.map(m => m.t), ['liste', 'schritt', 'warnung', 'hinweis', 'schritt']);
    assert.equal(r.module[2].titel, 'Sicherheitshinweis'); assert.equal(r.module[2].text, 'Topf ist heiß.'); assert.equal(r.module[3].titel, 'Tipp');
    const w = r.module.map(m => [m.t, m.titel, m.text]), md = inhaltAusModule(r.module);
    assert.deepEqual(modulAusInhalt(md, 'rezept').map(m => [m.t, m.titel, m.text]), w);
    const a = erfasse('Schritt 1 Akku\n• Heble den Akku heraus.\nWarnung Nicht knicken.\nSchritt 2\n• Fertig.', { typ: 'anleitung' });
    assert.deepEqual(a.module.map(m => m.t), ['schritt', 'warnung', 'schritt']);
});

test('Fehlender Titel (nur Schritte, z. B. Fotos): Modell schlägt einen vor, Hinweis steht dabei', async () => {
    const { pruefeTitel } = await import('../../lib/wissen/erfassen.js');
    assert.equal(pruefeTitel('Titel: "Akku im Nintendo DS wechseln".\nWeitere Erklärung'), 'Akku im Nintendo DS wechseln');
    const text = readFileSync(new URL('./screenshots-beispiel.txt', import.meta.url), 'utf8'); let titelFragen = 0;
    const senden = async (a) => {
        if (/at most 8 words/.test(a.user)) { titelFragen++; return 'Akku wechseln'; }
        const z = [...a.user.matchAll(/^(\d+) \| (.*)$/gm)]; return z.map(m => m[1] + (/^Schritt/i.test(m[2]) ? 'H' : 'S')).join(' ');
    };
    const r = await sortiereMitKi({ text, typ: 'anleitung', senden, domaenen: [] });
    assert.equal(titelFragen, 1); assert.equal(r.titel, 'Akku wechseln'); assert.ok(r.hinweise.includes('titleSuggested') && !r.hinweise.includes('noTitle'));
});

test('Zeilenumbrüche aus Fotos werden zusammengeführt, echte Einzelzeilen bleiben', () => {
    assert.deepEqual(fuegeUmbrueche(['Entferne die Cartridge', 'Der Deckel ist mit einer', 'Kreuzschlitzschraube #00 gesichert.', 'Ziehe die Abdeckung mit den Händen', 'vom Gehäuse.', 'Ersatz für einen Kreuzschlitz-Schraubendreher', '#00 dienen soll.', 'Fertig']),
        ['Entferne die Cartridge', 'Der Deckel ist mit einer Kreuzschlitzschraube #00 gesichert.', 'Ziehe die Abdeckung mit den Händen vom Gehäuse.', 'Ersatz für einen Kreuzschlitz-Schraubendreher #00 dienen soll.', 'Fertig']);
    const r = erfasse(readFileSync(new URL('./screenshots-beispiel.txt', import.meta.url), 'utf8'), { typ: 'anleitung' });
    assert.match(r.inhalt, /- Der Deckel zum Akkufach ist mit einer Kreuzschlitzschraube #00 gesichert\./); assert.match(r.inhalt, /- Ziehe die Rückabdeckung mit den Händen vom Gehäuse\./);
});

test('Schwache KI-Zuordnung: nur Regelergebnis, wenn das Modell fast alles verwirft; Kleinbuchstaben werden gelesen', async () => {
    const { pruefeZeilen } = await import('../../lib/wissen/erfassen.js');
    assert.equal(pruefeZeilen('1 s, 2: x', [{ nr: 1, z: 'a' }, { nr: 2, z: 'b' }], 'anleitung').get(1), 'S');
    const text = readFileSync(new URL('./ifixit-beispiel.txt', import.meta.url), 'utf8');
    const schwach = async (a) => /Word 1/.test(a.user) ? 'anleitung' : '1T';                     // beschriftet nur Zeile 1
    const r = await sortiereMitKi({ text, typ: 'anleitung', senden: schwach, domaenen: [] }), regel = erfasse(text, { typ: 'anleitung' });
    assert.equal(r.module.filter(m => m.t === 'schritt').length, regel.module.filter(m => m.t === 'schritt').length); assert.ok(r.hinweise.includes('kiWeak'));
});

test('Volltext einer iFixit-Seite: Regelweg und KI-Weg mit schwachem Modell ergeben alle fünf Schritte, Schrittüberschriften setzt der Code', async () => {
    const text = readFileSync(new URL('./ifixit-volltext.txt', import.meta.url), 'utf8'), regel = erfasse(text, { typ: 'anleitung', quelle: 'iFixit' });
    assert.equal(regel.titel, 'Nintendo DS Rückabdeckung Austausch'); assert.equal(regel.module.filter(m => m.t === 'schritt').length, 5);
    assert.ok(!regel.inhalt.includes('Warenkorb') && !regel.inhalt.includes('Kommentar') && regel.inhalt.includes('Abschluss'));
    const r = await sortiereMitKi({ text, typ: 'anleitung', senden: async () => 'X', domaenen: [] });
    assert.equal(r.module.filter(m => m.t === 'schritt').length, 5); assert.ok(r.antworten.length >= 1);
});

test('Bild-Module: Markdown-Bildzeile <-> Modul, auch hinter einem Schritt; ungültige Pfade fallen weg', async () => {
    const { modulAusInhalt, inhaltAusModule, normModule } = await import('../../lib/wissen/module.js');
    const md = '## Schritte\n### Schritt 1 – Menü öffnen\n- Öffne das Chatmenü.\n![Das Chatmenü ist offen, Konfiguration ist markiert](bilder/B6-1-menue.png)\n### Schritt 2\n- Tippe auf „Konfiguration“.';
    const m = modulAusInhalt(md, 'anleitung');
    assert.deepEqual(m.map(x => x.t), ['schritt', 'bild', 'schritt']);
    assert.equal(m[1].titel, 'Das Chatmenü ist offen, Konfiguration ist markiert'); assert.equal(m[1].text, 'bilder/B6-1-menue.png');
    const zurueck = inhaltAusModule(m); assert.match(zurueck, /!\[Das Chatmenü ist offen[^\]]*\]\(bilder\/B6-1-menue\.png\)/);
    assert.deepEqual(modulAusInhalt(zurueck, 'anleitung').map(x => x.t), ['schritt', 'bild', 'schritt'], 'Rundreise');
    assert.equal(normModule([{ t: 'bild', titel: 'x', text: 'https://fremd.example/a.png' }, { t: 'bild', titel: 'x', text: '../geheim.png' }, { t: 'bild', titel: 'ok', text: 'bilder/a.webp' }]).length, 1, 'nur Pfade unter bilder/');
});
