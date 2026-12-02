/* tools/wikiheinz/ui/module.js – Seitenmodule anzeigen (nach Art formatiert) und im Erfassen-Tab bearbeiten (Karte je Modul: Art, Name, Text, verschieben, löschen). Logik in ../../../lib/wissen/module.js. */
import { t, esc } from './state.js';
import { ARTEN, KATALOG, BILD_PFAD, schrittNr } from '../../../lib/wissen/module.js';

const inl = (s) => esc(s).replace(/\[\[([^\[\]|]+?)(?:\|([^\[\]]*))?\]\]/g, (m, a, b) => '<a data-wh="' + a.trim() + '">' + (b || a).trim() + '</a>');      // [[Seite|Anzeige]] wird ein Link (Ziel und Anzeige sind schon maskiert)
const zeilen = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
export function rendereModule(module) {
    return (module || []).map((m, i) => {
        const z = zeilen(m.text), kopf = m.titel ? '<div class="wh-mt">' + esc(m.titel) + '</div>' : '';
        if (m.t === 'bild') return BILD_PFAD.test(m.text) ? '<figure class="wh-fig"><a href="/docs/benutzer/' + esc(m.text) + '" target="_blank" rel="noopener"><img loading="lazy" src="/docs/benutzer/' + esc(m.text) + '" alt="' + esc(m.titel) + '"></a>' + (m.titel ? '<figcaption>' + esc(m.titel) + '</figcaption>' : '') + '</figure>' : '';
        if (m.t === 'schritt') return '<section class="wh-m wh-m-schritt"><div class="wh-mt"><span class="wh-nr">' + esc(t('art_schritt')) + ' ' + schrittNr(module, i) + '</span>' + esc(m.titel || '') + '</div><ul>' + z.map(x => '<li>' + inl(x) + '</li>').join('') + '</ul></section>';
        if (m.t === 'warnung') return '<section class="wh-m wh-m-warnung" role="note"><div class="wh-mt">⚠ ' + esc(m.titel || t('art_warnung')) + '</div>' + z.map(x => '<p>' + inl(x) + '</p>').join('') + '</section>';
        if (m.t === 'hinweis') return '<section class="wh-m wh-m-hinweis">' + (m.titel ? '<div class="wh-mt">' + esc(m.titel) + '</div>' : '') + z.map(x => '<p>' + inl(x) + '</p>').join('') + '</section>';
        if (m.t === 'liste') return '<section class="wh-m wh-m-liste">' + kopf + '<ul>' + z.map(x => '<li>' + inl(x) + '</li>').join('') + '</ul></section>';
        return '<section class="wh-m wh-m-text">' + (m.titel && m.titel !== 'Einleitung' && m.titel !== 'Quelle' ? kopf : '') + z.map(x => '<p' + (m.titel === 'Quelle' ? ' class="help"' : '') + '>' + inl(x) + '</p>').join('') + '</section>';
    }).join('');
}
let zaehler = 0;
/* Bearbeiten: `box` ist der Container, `liste()`/`setze(liste)` lesen und schreiben die Modulliste, `typ()` liefert den Seitentyp für die Namensvorschläge, `geaendert()` wird nach jeder Änderung gerufen. */
export function modulEditor(box, { liste, setze, typ, geaendert }) {
    function neu() {
        const l = liste(); box.replaceChildren();
        const dl = document.createElement('datalist'); dl.id = 'c-modnamen'; dl.innerHTML = (KATALOG[typ()] || []).map(k => '<option value="' + esc(k.name) + '">').join(''); box.appendChild(dl);
        l.forEach((m, i) => {
            const k = document.createElement('div'); k.className = 'wh-mk wh-m-' + m.t; k.dataset.i = i;
            k.innerHTML = '<div class="wh-row wh-mh"><select class="sel" data-f="t">' + ARTEN.map(a => '<option value="' + a + '"' + (a === m.t ? ' selected' : '') + '>' + esc(t('art_' + a)) + (a === 'schritt' ? ' ' + schrittNr(l, i) : '') + '</option>').join('') + '</select>'
                + '<input class="inp" data-f="titel" list="c-modnamen" placeholder="' + esc(t('modName')) + '" value="' + esc(m.titel) + '">'
                + '<button type="button" class="pill" data-a="auf" aria-label="' + esc(t('modUp')) + '">↑</button><button type="button" class="pill" data-a="ab" aria-label="' + esc(t('modDown')) + '">↓</button><button type="button" class="pill" data-a="weg" aria-label="' + esc(t('modDel')) + '">✕</button></div>'
                + '<textarea class="wh-ta wh-mx" data-f="text" spellcheck="false">' + esc(m.text) + '</textarea>';
            box.appendChild(k);
        });
        const add = document.createElement('button'); add.type = 'button'; add.className = 'pill'; add.dataset.a = 'neu'; add.textContent = t('modAdd'); box.appendChild(add);
    }
    box.addEventListener('input', (e) => { const k = e.target.closest('.wh-mk'); if (!k || !e.target.dataset.f) return; const l = liste(), m = l[+k.dataset.i]; m[e.target.dataset.f] = e.target.value; setze(l); geaendert(false); });
    box.addEventListener('change', (e) => { if (e.target.dataset.f === 't') { const l = liste(); l[+e.target.closest('.wh-mk').dataset.i].t = e.target.value; setze(l); neu(); geaendert(true); } });
    box.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-a]'); if (!b) return; const l = liste(), k = b.closest('.wh-mk'), i = k ? +k.dataset.i : l.length, a = b.dataset.a;
        if (a === 'weg') l.splice(i, 1); else if (a === 'auf' && i > 0) [l[i - 1], l[i]] = [l[i], l[i - 1]]; else if (a === 'ab' && i < l.length - 1) [l[i + 1], l[i]] = [l[i], l[i + 1]];
        else if (a === 'neu') l.push({ id: 'n' + Date.now().toString(36) + (zaehler++), t: 'schritt', titel: '', text: '' });
        setze(l); neu(); geaendert(true);
    });
    return { neu };
}
