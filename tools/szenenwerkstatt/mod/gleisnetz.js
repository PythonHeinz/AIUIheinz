/* tools/szenenwerkstatt/mod/gleisnetz.js – das Gleisnetz eines Stücks (ohne DOM): Szenen als Knoten, Fortsetzungen als Drähte, noch nicht gespielte
 * Vorschläge des Erzählers als gestrichelte „offene“ Knoten. Rein rechnend: Knoten mit Koordinaten, Kanten mit Pfaddaten, Maße der Zeichenfläche. */
import { imStueck, fortsetzungen, fassung, nummern } from './folgen.js';

export const MASSE = { w: 136, h: 56, gapX: 20, gapY: 36, pad: 16 };

/* d: Daten, st: das Stück, opt: Maße überschreiben */
export function baue(d, st, opt) {
    const m = Object.assign({}, MASSE, opt || {});
    const hier = imStueck(d, st.id), nr = nummern(d, st.id), aktivIds = new Set(fassung(d, st).map((k) => k.s.id));
    const knoten = [], kanten = [], gesehen = new Set();

    /* 1. Baum: Szenenknoten samt Kindern (Fortsetzungen) und offenen Vorschlägen; `kinder` ist nur Hilfsfeld und wird am Ende entfernt */
    const gehe = (id, kap) => {
        const stufe = [];
        fortsetzungen(hier, id).liste.forEach(({ s }) => {
            if (gesehen.has(s.id)) return;      // Zyklusschutz
            gesehen.add(s.id);
            const n = {
                art: 'szene', id: s.id, eltern: s.eltern || '', zweig: s.zweig, kap, row: kap - 1, col: 0, x: 0, y: 0, w: m.w, h: m.h, nr: (nr.get(s.id) || {}).nr || String(kap),
                titel: s.titel || '', ort: s.ort || '', beitraegeN: s.beitraege.filter((b) => b.wer !== 'regie').length, aktiv: aktivIds.has(s.id), luecke: ''
            };
            n.luecke = n.beitraegeN && !s.folgen ? 'ohneErinnerung' : s.folgen && s.folgen.stand !== s.beitraege.length ? 'erinnerungAlt' : '';
            n.kinder = gehe(s.id, kap + 1);
            const belegt = new Set(fortsetzungen(hier, s.id).liste.map((k) => k.s.zweig));
            if (s.folgen && Array.isArray(s.folgen.vorschlaege)) {
                s.folgen.vorschlaege.forEach((v, i) => {
                    if (belegt.has(i)) return;      // dieser Zweig ist schon gespielt
                    n.kinder.push({ art: 'offen', id: 'offen:' + s.id + ':' + i, vorId: s.id, zweig: i, b: 'AB'[i] || String(i + 1), row: kap, col: 0, x: 0, y: 0, w: m.w, h: m.h, titel: (v && v.titel) || '', ort: (v && v.ort) || '', aktiv: false, kinder: [] });
                });
            }
            stufe.push(n);
        });
        return stufe;
    };
    /* 2. Spalten: Blätter (auch offene Knoten) fortlaufend, Eltern mittig über ihren Kindern; mehrere Anfänge nebeneinander */
    let spalte = 0;
    const setze = (n) => {
        if (!n.kinder.length) { n.col = spalte++; return; }
        n.kinder.forEach(setze);
        n.col = (n.kinder[0].col + n.kinder[n.kinder.length - 1].col) / 2;
    };
    const wurzeln = gehe('', 1);
    wurzeln.forEach(setze);
    /* 3. Knoten und Kanten in Lesereihenfolge herauslösen */
    const sammle = (n) => {
        knoten.push(n);
        n.kinder.forEach((k) => { kanten.push({ von: n.id, nach: k.id, aktiv: k.art === 'szene' && k.aktiv && n.aktiv, offen: k.art === 'offen', d: '' }); sammle(k); });
    };
    wurzeln.forEach(sammle);
    let maxReihe = -1;
    knoten.forEach((n) => { n.x = m.pad + n.col * (m.w + m.gapX); n.y = m.pad + n.row * (m.h + m.gapY); if (n.row > maxReihe) maxReihe = n.row; delete n.kinder; });
    const nach = new Map(knoten.map((n) => [n.id, n]));
    kanten.forEach((k) => {
        const a = nach.get(k.von), b = nach.get(k.nach), x1 = a.x + a.w / 2, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y, my = (y1 + y2) / 2;
        k.d = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + my + ' ' + x2 + ' ' + my + ' ' + x2 + ' ' + y2;
    });
    const spalten = knoten.length ? Math.max(...knoten.map((n) => n.col)) + 1 : 0;
    const breite = m.pad * 2 + (spalten ? spalten * m.w + (spalten - 1) * m.gapX : 0), hoehe = m.pad * 2 + (maxReihe >= 0 ? (maxReihe + 1) * m.h + maxReihe * m.gapY : 0);
    const hatStartWeiche = fortsetzungen(hier, '').liste.length > 1, hatListenWeiche = fassung(d, st).some((k) => k.vor && k.wege.length > 1), hatOffeneWege = knoten.some((n) => n.art === 'offen');
    return { knoten, kanten, breite, hoehe, hatStartWeiche, hatListenWeiche, hatOffeneWege, hatVerzweigung: hatStartWeiche || hatListenWeiche || hatOffeneWege };
}
