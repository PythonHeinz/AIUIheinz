/* tools/wikiheinz/ui/entwurf.js – Entwurf von WikiHeinz (Strang AIUIheinz-Fix-Zustand, Teil 2): Reiter, Frage, Filter in „Mein Wiki“ und der offene Eintrag
 * überleben App-Wechsel und Seitenwechsel. Speicher und Wächter: lib/shared/entwurf.js (Schlüssel `heinz_entwurf_wikiheinz`, 12 Stunden, nie im Export).
 * Ein Entwurf entsteht nur bei Text in Frage, Filter oder Eintrag; Speichern des Eintrags und Fragen (Feld bleibt, Antwort ist nicht Teil) ändern nur, was im Feld steht. */
import { $, entwurfLesen, entwurfWaechter } from './base.js';
import { editorSetzen, editorStand } from './wiki.js';
import { emit, msg, t } from './state.js';

const TABS = ['stoebern', 'fragen', 'wiki', 'erfassen', 'quellen'];
function sammle() {
    const frage = $('f-frage').value, filter = $('wq').value, ed = editorStand();
    const edLeer = !ed || (!ed.titel.trim() && !ed.text.trim());
    if (!frage.trim() && !filter.trim() && edLeer) return null;
    return { v: 1, tab: TABS.find(id => !$('p-' + id).hidden) || 'stoebern', frage, filter, ed: edLeer ? null : ed };
}
export function initEntwurf() {
    const d = entwurfLesen('wikiheinz');
    if (d && d.v === 1) {
        if (typeof d.tab === 'string' && TABS.includes(d.tab)) emit('tab', d.tab);
        if (d.frage) $('f-frage').value = d.frage;
        if (d.filter) { $('wq').value = d.filter; $('wq').dispatchEvent(new Event('input')); }
        if (d.ed && typeof d.ed.titel === 'string' && typeof d.ed.text === 'string') editorSetzen(d.ed);
        msg(t('draft'), 'ok');
    }
    entwurfWaechter({ seite: 'wikiheinz', sammle });
}
