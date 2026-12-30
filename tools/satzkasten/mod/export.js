/* tools/satzkasten/mod/export.js – SVG aus dem Layout und eine einseitige PDF um ein Rasterbild, rein (kein DOM). */

export const SCHRIFTEN = { serif: "Georgia, 'Noto Serif', 'Times New Roman', serif", sans: "Roboto, 'Helvetica Neue', Arial, sans-serif" };

const xml = (s) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function svgAusLayout(l, motivUrl) {
    const teile = l.elemente.map((e) => {
        if (e.typ === 'rect') return `<rect x="${e.x}" y="${e.y}" width="${e.b}" height="${e.h}" fill="${e.farbe}"/>`;
        if (e.typ === 'motiv') return motivUrl ? `<image x="${e.x}" y="${e.y}" width="${e.b}" height="${e.h}" href="${xml(motivUrl)}"/>` : '';
        return `<text x="${e.x}" y="${e.y}" font-family="${xml(SCHRIFTEN[e.familie])}" font-size="${e.size}" font-weight="${e.weight}" text-anchor="${e.anker}" fill="${e.farbe}">${xml(e.text)}</text>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${l.mmB}mm" height="${l.mmH}mm" viewBox="0 0 ${l.b} ${l.h}">\n<rect width="${l.b}" height="${l.h}" fill="${l.kontrast.papier}"/>\n${teile.join('\n')}\n</svg>\n`;
}

/* daten: zlib-komprimierte Pixel (1 oder 3 Byte je Pixel). Seitengröße in Millimetern, das Bild füllt die Seite. */
export function pdfAusBild({ breite, hoehe, daten, grau, mmB, mmH }) {
    const enc = new TextEncoder(), stuecke = [], stellen = [];
    let laenge = 0;
    const dazu = (s) => { const u = typeof s === 'string' ? enc.encode(s) : s; stuecke.push(u); laenge += u.length; };
    const objekt = (n, kopf, strom) => {
        stellen[n] = laenge;
        dazu(`${n} 0 obj\n${kopf}\n`);
        if (strom) { dazu('stream\n'); dazu(strom); dazu('\nendstream\n'); }
        dazu('endobj\n');
    };
    const pt = (mm) => (mm * 72 / 25.4).toFixed(2), bw = pt(mmB), bh = pt(mmH), inhalt = enc.encode(`q ${bw} 0 0 ${bh} 0 0 cm /Im0 Do Q`);
    dazu('%PDF-1.4\n');
    objekt(1, '<< /Type /Catalog /Pages 2 0 R >>');
    objekt(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objekt(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${bw} ${bh}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
    objekt(4, `<< /Type /XObject /Subtype /Image /Width ${breite} /Height ${hoehe} /ColorSpace /${grau ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /FlateDecode /Length ${daten.length} >>`, daten);
    objekt(5, `<< /Length ${inhalt.length} >>`, inhalt);
    const xref = laenge;
    dazu('xref\n0 6\n0000000000 65535 f \n' + [1, 2, 3, 4, 5].map((n) => String(stellen[n]).padStart(10, '0') + ' 00000 n \n').join(''));
    dazu(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    const alles = new Uint8Array(laenge);
    let i = 0;
    for (const u of stuecke) { alles.set(u, i); i += u.length; }
    return alles;
}
