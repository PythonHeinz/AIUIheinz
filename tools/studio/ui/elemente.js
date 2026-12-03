/* tools/studio/ui/elemente.js – Blatt „Elemente“: Liste aller Objekte des Dokuments (oberstes zuerst) mit Auswählen, Reihenfolge, Löschen. */
import { Heinz, $ } from './base.js';
import { t, on } from './state.js';
import { symbol } from './symbole.js';
import { E, waehle, reihenfolge, loescheObjekt } from './buehne.js';
import { schliesseBlaetter } from './dock.js';

const NAME = { rect: 'eRect', ellipse: 'eEllipse', line: 'eLine', arrow: 'eArrow', text: 'eText' };
const name = (o) => (o.typ === 'path' ? t(o.marker ? 'eMarker' : 'ePen') : o.typ === 'text' ? t('eText') + ': ' + String(o.text || '').split('\n')[0].slice(0, 20) : t(NAME[o.typ]));

export function zeichneElemente() {
    const l = $('elem-list'), d = E.dok;
    if (!d || !d.objekte.length) { l.innerHTML = '<div class="help">' + Heinz.esc(t('elemNone')) + '</div>'; return; }
    l.innerHTML = d.objekte.slice().reverse().map((o) => '<div class="st-el' + (o.id === E.sel ? ' on' : '') + '" data-id="' + o.id + '">'
        + '<button type="button" class="nm" data-a="sel">' + symbol(o.typ) + '<span>' + Heinz.esc(name(o)) + '</span></button>'
        + '<button type="button" class="ibtn" data-a="up" aria-label="' + Heinz.esc(t('up')) + '">' + symbol('up') + '</button>'
        + '<button type="button" class="ibtn" data-a="down" aria-label="' + Heinz.esc(t('down')) + '">' + symbol('down') + '</button>'
        + '<button type="button" class="ibtn" data-a="del" aria-label="' + Heinz.esc(t('del')) + '">' + symbol('trash') + '</button></div>').join('');
}
export function initElemente() {
    $('elem-list').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-a]'), r = ev.target.closest('[data-id]'); if (!b || !r) return;
        const id = +r.dataset.id, a = b.dataset.a;
        if (a === 'sel') { waehle(id); schliesseBlaetter(); }
        else if (a === 'up') reihenfolge(id, 1); else if (a === 'down') reihenfolge(id, -1); else if (a === 'del') loescheObjekt(id);
        zeichneElemente();
    });
    on('blatt', (n) => { if (n === 'elem') zeichneElemente(); });
}
