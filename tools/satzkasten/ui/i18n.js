/* tools/satzkasten/ui/i18n.js – Texte EN und DE. */
import { H } from './base.js';

export const D = {
    en: {
        sub: 'type case', p_boox: 'E-ink page', p_cover: 'Book cover', p_picco: 'Picco card', preset: 'Format',
        xyL: 'Calm', xyR: 'Dramatic', xyT: 'Modern', xyB: 'Classic', xyAria: 'Calm to dramatic, classic to modern', raster: 'Snap to 5 steps',
        hRaster: 'Dithering', m_none: 'Off', m_gray4: '4 greys', m_bayer4: '1-bit grid', m_floyd: '1-bit Floyd',
        hText: 'Content', titel: 'Title', untertitel: 'Subtitle', text: 'Body text', spalten: 'Columns', auto: 'Automatic',
        hMotiv: 'Picture', motiv: 'Add picture', motivWeg: 'Remove picture', motivFehler: 'This file is not a readable picture.',
        hExport: 'Export', kopieren: 'Copy text', kopiert: 'Copied.', kopierFehler: 'Copying is not possible here.', leer: 'There is no text yet.',
        exportiert: 'Saved: {n}', exportFehler: 'Export failed: {e}', zuviel: '{n} lines do not fit on the sheet.', zuviel1: '1 line does not fit on the sheet.', blatt: 'Preview of the sheet',
    },
    de: {
        sub: 'Satzkasten', p_boox: 'E-Ink-Seite', p_cover: 'Buchcover', p_picco: 'Picco-Karte', preset: 'Format',
        xyL: 'Ruhig', xyR: 'Dramatisch', xyT: 'Modern', xyB: 'Klassisch', xyAria: 'Ruhig bis dramatisch, klassisch bis modern', raster: 'In 5 Stufen einrasten',
        hRaster: 'Dithering', m_none: 'Aus', m_gray4: '4 Grautöne', m_bayer4: '1-Bit Raster', m_floyd: '1-Bit Floyd',
        hText: 'Inhalt', titel: 'Titel', untertitel: 'Untertitel', text: 'Fließtext', spalten: 'Spalten', auto: 'Automatisch',
        hMotiv: 'Bild', motiv: 'Bild hinzufügen', motivWeg: 'Bild entfernen', motivFehler: 'Diese Datei ist kein lesbares Bild.',
        hExport: 'Export', kopieren: 'Text kopieren', kopiert: 'Kopiert.', kopierFehler: 'Kopieren geht hier nicht.', leer: 'Noch kein Text vorhanden.',
        exportiert: 'Gespeichert: {n}', exportFehler: 'Export nicht gelungen: {e}', zuviel: '{n} Zeilen passen nicht auf das Blatt.', zuviel1: '1 Zeile passt nicht auf das Blatt.', blatt: 'Vorschau des Blatts',
    },
};
export const t = (k, v) => H.t(D, k, v);
