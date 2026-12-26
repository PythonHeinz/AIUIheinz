/* tools/hoerspiel/mod/takes.js – aus den Blöcken von `aufbereiten.js` werden Takes (AUFTRAG_Hoerspiel.md, Beschluss 5). Ohne DOM, ohne Speicher.
 * Liste: [{ typ: 'take', rolle, text, szene } | { typ: 'pause', sekunden, szene }]. rolle: 'erz', 'regie' oder die Kennung der Figur. */
export const MAX_TAKE = 600;
export const ERZAEHLER = 'erz', REGIE = 'regie';

const glatt = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ([,.;:!?…])/g, '$1').trim();
const sprechbar = (s) => /[\p{L}\p{N}]/u.test(s);

/* An Satzenden (samt schließendem Anführungszeichen) teilen; ein überlanger Satz am Leerzeichen. */
export function teileLang(text, max = MAX_TAKE) {
    const saetze = text.match(/[^.!?…]*[.!?…]+[“”"‘’»«)]*\s*|[^.!?…]+$/g) || [text];
    const aus = [];
    let cur = '';
    const ab = () => { if (cur.trim()) aus.push(cur.trim()); cur = ''; };
    saetze.forEach((s) => {
        if (cur && cur.length + s.trimEnd().length > max) ab();
        while (s.trimEnd().length > max) {
            let i = s.lastIndexOf(' ', max);
            if (i < 1) i = max;
            aus.push(s.slice(0, i).trim()); s = s.slice(i).trimStart();
        }
        cur += s;
    });
    ab();
    return aus;
}

/* Text an [pause:1.5] trennen -> Zeichenketten und Zahlen (Sekunden, höchstens 30) */
function mitPausen(text) {
    return String(text).split(/\[\s*pause\s*:\s*(\d+(?:[.,]\d+)?)\s*\]/i)
        .map((x, i) => (i % 2 ? Math.min(30, parseFloat(x.replace(',', '.'))) : x));
}
const ohneKlammern = (s) => s.replace(/\([^()]*\)/g, ' ');

/* kapitel: [{ szene, bloecke, ids: { Name: Kennung } }]; o: { regie: 'stumm'|'erz'|'eigen', klammern: bool } */
export function zuTakes(kapitel, o) {
    const aus = [];
    kapitel.forEach((k) => {
        let lauf = null;                                    // gesammelter Text derselben Rolle
        const leere = () => {
            if (lauf) teileLang(glatt(lauf.text)).filter(sprechbar).forEach((text) => aus.push({ typ: 'take', rolle: lauf.rolle, text, szene: k.szene }));
            lauf = null;
        };
        const dazu = (rolle, roh) => mitPausen(roh).forEach((x) => {
            if (typeof x === 'number') { leere(); if (x > 0) aus.push({ typ: 'pause', sekunden: x, szene: k.szene }); return; }
            const text = glatt(o.klammern ? x : ohneKlammern(x));
            if (!sprechbar(text)) return;
            if (lauf && lauf.rolle !== rolle) leere();
            if (lauf) lauf.text += ' ' + text; else lauf = { rolle, text };
        });
        k.bloecke.forEach((b) => {
            if (b.art === 'erzaehler') b.absaetze.forEach((a) => dazu(ERZAEHLER, a));
            else if (b.art === 'regie') { if (o.regie !== 'stumm') dazu(o.regie === 'eigen' ? REGIE : ERZAEHLER, b.text); }
            else {
                const teile = b.teile.filter((t) => o.klammern || !t.tat);
                if (teile.length) dazu(k.ids[b.name] || b.name, teile.map((t, i) => (i && !t.klebt ? ' ' : '') + t.text).join(''));
            }
        });
        leere();
    });
    return aus;
}
