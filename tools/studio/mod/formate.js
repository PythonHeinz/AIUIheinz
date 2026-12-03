/* tools/studio/mod/formate.js – reine Logik des Bildstudios (kein Zugriff auf Seite oder Speicher, mit Node testbar).
 *   erkenneFormat(bytes)                  -> { id, mime, label }    nach den ersten Bytes (nie nach Dateiendung): jpeg, png, gif, webp, bmp, avif, heic, tiff, svg, unbekannt
 *   EXPORT_FORMATE                        { jpeg, png, webp } -> { mime, ext, qualitaet }
 *   zielGroesse(w, h, ziel, maxMP)        -> { w, h, begrenzt }     ziel = { modus: 'original' | 'langkante' | 'prozent', wert }; höchstens maxMP Megapixel
 *   exportName(name, format, w, h)        -> Dateiname ohne Pfadzeichen, mit Endung des Zielformats
 *   mb(bytes)                             -> '1,2 MB' (Zahl mit Punkt, Text kommt von der Oberfläche)
 *   speicherMB(w, h)                      -> ungefährer Arbeitsspeicher eines dekodierten Bildes (4 Byte je Pixel) in MB */

const FORMATE = {
    jpeg: { mime: 'image/jpeg', label: 'JPEG' }, png: { mime: 'image/png', label: 'PNG' }, gif: { mime: 'image/gif', label: 'GIF' }, webp: { mime: 'image/webp', label: 'WebP' },
    bmp: { mime: 'image/bmp', label: 'BMP' }, avif: { mime: 'image/avif', label: 'AVIF' }, heic: { mime: 'image/heic', label: 'HEIC/HEIF' }, tiff: { mime: 'image/tiff', label: 'TIFF/DNG' },
    svg: { mime: 'image/svg+xml', label: 'SVG' }, unbekannt: { mime: '', label: '?' },
};
const asc = (b, a, n) => { let s = ''; for (let i = a; i < Math.min(b.length, a + n); i++) s += String.fromCharCode(b[i]); return s; };

export function erkenneFormat(bytes) {
    const b = bytes || new Uint8Array(0);
    let id = 'unbekannt';
    if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) id = 'jpeg';
    else if (b[0] === 0x89 && asc(b, 1, 3) === 'PNG') id = 'png';
    else if (asc(b, 0, 4) === 'GIF8') id = 'gif';
    else if (asc(b, 0, 4) === 'RIFF' && asc(b, 8, 4) === 'WEBP') id = 'webp';
    else if (asc(b, 0, 2) === 'BM' && b.length > 14) id = 'bmp';
    else if (asc(b, 4, 4) === 'ftyp') {
        const m = asc(b, 8, 4);
        if (m === 'avif' || m === 'avis') id = 'avif';
        else if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heim', 'heis'].indexOf(m) >= 0) id = 'heic';
    } else if ((b[0] === 0x49 && b[1] === 0x49 && b[2] === 0x2A && b[3] === 0) || (b[0] === 0x4D && b[1] === 0x4D && b[2] === 0 && b[3] === 0x2A)) id = 'tiff';
    else if (/<svg[\s>]/i.test(asc(b, 0, 512))) id = 'svg';
    return { id: id, mime: FORMATE[id].mime, label: FORMATE[id].label };
}

export const EXPORT_FORMATE = {
    jpeg: { mime: 'image/jpeg', ext: 'jpg', qualitaet: true }, png: { mime: 'image/png', ext: 'png', qualitaet: false }, webp: { mime: 'image/webp', ext: 'webp', qualitaet: true },
};

export function zielGroesse(w, h, ziel, maxMP) {
    ziel = ziel || { modus: 'original' };
    let f = 1;
    if (ziel.modus === 'langkante' && ziel.wert > 0) f = ziel.wert / Math.max(w, h);
    else if (ziel.modus === 'prozent' && ziel.wert > 0) f = ziel.wert / 100;
    let nw = Math.max(1, Math.round(w * f)), nh = Math.max(1, Math.round(h * f)), begrenzt = false;
    const grenze = (maxMP > 0 ? maxMP : 24) * 1e6;
    if (nw * nh > grenze) { const g = Math.sqrt(grenze / (nw * nh)); nw = Math.max(1, Math.floor(nw * g)); nh = Math.max(1, Math.floor(nh * g)); begrenzt = true; }
    return { w: nw, h: nh, begrenzt: begrenzt };
}

export function exportName(name, format, w, h) {
    const f = EXPORT_FORMATE[format] || EXPORT_FORMATE.jpeg;
    let base = String(name || 'image').replace(/\.[A-Za-z0-9]{1,5}$/, '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').trim().slice(0, 80) || 'image';
    return base + (w && h ? '_' + w + 'x' + h : '') + '.' + f.ext;
}

export const mb = (bytes) => ((bytes || 0) / 1048576).toFixed((bytes || 0) < 104857 ? 2 : 1);
export const speicherMB = (w, h) => Math.round(((w || 0) * (h || 0) * 4) / 1048576);
