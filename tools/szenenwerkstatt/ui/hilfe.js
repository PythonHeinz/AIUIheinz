/* tools/szenenwerkstatt/ui/hilfe.js – Seite „So funktioniert’s“ (#hilfe): Aufbau und Handlungsbaum mit zwei Grafiken. Gleicher Inhalt wie im Handbuch C41. */
const T = {
    en: {
        h1: 'The building blocks', bau: [['Character', 'a person with a sheet. All characters form one pool.'], ['Piece', 'your book: a cast from the pool and its scenes.'], ['Scene', 'a chapter: two characters, place, time, situation.'], ['Contribution', 'what one says or does. You can add directions.']],
        pool: 'Character pool', cast: 'cast', stueck: 'Piece', szene: 'Scene', beitr: 'Contributions', folgen: 'Consequences', weg: 'Way A / B',
        h2: 'How the story grows', wachsen: ['Play a scene.', '“End scene”: the narrator writes what has changed and two ways to go on.', '“Play this way”: it becomes the next scene.'],
        h3: 'Two versions of one book', baum: 'You can also play the second way later. From there the story splits. Each way from the start is one version. “Copy the path up to here” in its last scene gives that version as a whole.', fassung: 'one version',
        h4: 'Who knows what', wissen: 'A character only remembers what happened on its own way. In 2A nobody knows anything about 2B.',
        h5: 'The numbers', nummern: 'The digit is the chapter, the letters show which way was taken: 3B follows 2B. The line above a scene (1 → 2B) takes you back.',
        h7: 'Rewriting and deleting', aendern: [['Rewrite a scene', 'later scenes stay as they are. If the story has changed, use “Rewrite consequences” or correct what the characters remember. Contributions already written do not change by themselves.'], ['Delete a scene', 'the whole branch after it is deleted too. The button says how many scenes and asks once more. This cannot be undone.'], ['Change “Follows”', 'the scene moves with its whole branch.']], h6: 'The buttons', knoepfe: [['Open this way', 'jumps to the scene already played from this proposal.'], ['Copy the path up to here', 'all scenes from the start to this one, as a script.'], ['Copy consequences', 'what has changed and both ways, as a note.'], ['Rewrite consequences', 'the narrator proposes anew. Ways already played keep their text, the rest is replaced.']]
    },
    de: {
        h1: 'Die Bausteine', bau: [['Figur', 'eine Person mit ihrem Bogen. Alle Figuren bilden einen Pool.'], ['Stück', 'dein Buch: eine Besetzung aus dem Pool und seine Szenen.'], ['Szene', 'ein Kapitel: zwei Figuren, Ort, Zeit, Ausgangslage.'], ['Beitrag', 'was eine Figur sagt oder tut. Du kannst Regie geben.']],
        pool: 'Figurenpool', cast: 'Besetzung', stueck: 'Stück', szene: 'Szene', beitr: 'Beiträge', folgen: 'Folgen', weg: 'Weg A / B',
        h2: 'So wächst die Geschichte', wachsen: ['Spiele eine Szene.', '„Szene beenden“: Der Erzähler schreibt, was sich geändert hat, und zwei Wege, wie es weitergeht.', '„Diesen Weg spielen“: Daraus wird die nächste Szene.'],
        h3: 'Zwei Fassungen eines Buchs', baum: 'Den zweiten Weg kannst du auch später spielen. Ab dort teilt sich die Geschichte. Jeder Weg vom Anfang an ist eine Fassung. „Weg bis hier kopieren“ in seiner letzten Szene gibt diese Fassung am Stück.', fassung: 'eine Fassung',
        h4: 'Wer weiß was', wissen: 'Eine Figur erinnert sich nur an das, was auf ihrem Weg passiert ist. In 2A weiß niemand etwas von 2B.',
        h5: 'Die Nummern', nummern: 'Die Zahl ist das Kapitel, die Buchstaben zeigen den gewählten Weg: 3B folgt auf 2B. Die Zeile über einer Szene (1 → 2B) führt zurück.',
        h7: 'Umschreiben und löschen', aendern: [['Szene umschreiben', 'spätere Szenen bleiben, wie sie sind. Hat sich die Geschichte geändert, nimm „Folgen neu schreiben“ oder korrigiere, was die Figuren mitnehmen. Schon geschriebene Beiträge ändern sich nicht von selbst.'], ['Szene löschen', 'der ganze Ast dahinter wird mitgelöscht. Der Knopf nennt die Zahl der Szenen und fragt noch einmal. Das lässt sich nicht rückgängig machen.'], ['„Folgt auf“ ändern', 'die Szene zieht mit ihrem ganzen Ast um.']], h6: 'Die Knöpfe', knoepfe: [['Weg öffnen', 'springt zu der Szene, die aus diesem Vorschlag schon gespielt wurde.'], ['Weg bis hier kopieren', 'alle Szenen vom Anfang bis zu dieser, als Skript.'], ['Folgen kopieren', 'was sich geändert hat und beide Wege, als Notiz.'], ['Folgen neu schreiben', 'der Erzähler schlägt neu vor. Gespielte Wege behalten ihren Text, der Rest wird ersetzt.']]
    }
};
const kasten = (x, y, b, text, an) => '<rect x="' + x + '" y="' + y + '" width="' + b + '" height="34" rx="9" class="' + (an ? 'an' : '') + '"/><text x="' + (x + b / 2) + '" y="' + (y + 22) + '"' + (an ? ' class="an"' : '') + '>' + text + '</text>';
const linie = (d, an) => '<path d="' + d + '"' + (an ? ' class="an"' : '') + '/>';
const svg = (h, titel, inhalt) => '<svg class="sz-grafik" viewBox="0 0 320 ' + h + '" role="img" aria-label="' + titel + '">' + inhalt + '</svg>';

export function hilfe(lang) {
    const L = T[lang], liste = (x) => '<ul>' + x.map(([a, b]) => '<li><b>' + a + '</b>: ' + b + '</li>').join('') + '</ul>';
    const bausteine = svg(214, L.h1, linie('M160 34V70M160 104V126M115 143H105M205 143H215M160 160V180') + kasten(90, 0, 140, L.pool) + '<text x="200" y="56" class="leise">' + L.cast + '</text>' +
        kasten(105, 70, 110, L.stueck) + kasten(115, 126, 90, L.szene) + kasten(0, 126, 105, L.folgen) + kasten(215, 126, 105, L.beitr) + linie('M52 160V197H105') + kasten(105, 180, 110, L.weg));
    const baum = svg(194, L.h3, linie('M145 34L80 76M80 110V146') + linie('M175 34L240 76M240 110V146', true) + kasten(125, 0, 70, '1', true) + kasten(45, 76, 70, '2A') + kasten(205, 76, 70, '2B', true) +
        kasten(45, 146, 70, '3A') + kasten(205, 146, 70, '3B', true) + '<text x="240" y="193" class="leise">' + L.fassung + '</text>');
    return '<div class="sz-hilfetext"><h3 class="caps">' + L.h1 + '</h3>' + bausteine + liste(L.bau) + '<h3 class="caps">' + L.h2 + '</h3><ol>' + L.wachsen.map((x) => '<li>' + x + '</li>').join('') + '</ol>' +
        '<h3 class="caps">' + L.h3 + '</h3>' + baum + '<p>' + L.baum + '</p><h3 class="caps">' + L.h4 + '</h3><p>' + L.wissen + '</p><h3 class="caps">' + L.h5 + '</h3><p>' + L.nummern + '</p><h3 class="caps">' + L.h7 + '</h3>' + liste(L.aendern) + '<h3 class="caps">' + L.h6 + '</h3>' + liste(L.knoepfe) + '</div>';
}
