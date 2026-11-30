/* lib/shared/glocke.js – Glocke und Verlaufsblatt zeichnen (Strang AIUIheinz-Meldungen, Schritt 2; Optik: .bell und .mv-* in lib/core.css).
 * Gemeinsam für Dashboard und Heinz Chat. Kennt keine Seite: Elemente und Funktionen kommen als Parameter (Regel für lib/shared/, test_rules.py).
 *   const g = baueGlocke({ zentrale, knopf, blatt, liste, mehr, sprache, t, oeffneBlatt, schliesseBlatt, knoepfe })
 *     zentrale      neueMeldungen(...) aus ./meldungen.js
 *     knopf         <button class="bell"> mit .n (Zähler); blatt = das Blatt (.bsheet), liste = .mv-list darin, mehr = Knopf „Mehr“
 *     sprache()     'en' | 'de';   t(key)  Text der Seite: mvTitle, mvMore, mvLess, mvEmpty, mvConfirm und die Knopftexte (m.knopf)
 *     oeffneBlatt() / schliesseBlatt()   die Seite öffnet und schließt ihr Blatt (zum Beispiel Heinz.sheetOpen / sheetClose)
 *     knoepfe       { <m.knopf>: (eintrag) => … }   Aktion eines Knopfes in einer Meldung (zum Beispiel „Verwerfen“); danach wird die Meldung erledigt
 *   -> { zeichne }   `zeichne()` bei Sprachwechsel aufrufen. Öffnen und Schließen des Blatts erkennt die Glocke am Stil `.open` des Blatts, egal wer es öffnet
 *   (Tipp auf die Glocke, Hintergrund, Escape): beim Öffnen gelten die Meldungen als gelesen, beim Schließen fallen gelesene Infos weg. */
import { textVon } from './meldungen.js';

export function baueGlocke(o) {
    const z = o.zentrale, n = o.knopf.querySelector('.n');
    let alle = false, offen = o.blatt.classList.contains('open');
    const zeit = (ms) => new Date(ms).toLocaleTimeString(o.sprache() === 'de' ? 'de-DE' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    const knopf = (text, tut) => { const k = document.createElement('button'); k.type = 'button'; k.className = 'pill'; k.textContent = text; k.onclick = tut; return k; };

    function zeichne() {
        const s = z.zustand();
        o.knopf.className = 'bell' + (s.farbe ? ' ' + s.farbe : '') + (s.zaehler ? '' : ' leer') + (s.blinkt ? ' blinkt' : '');
        n.textContent = s.zaehler > 99 ? '99+' : String(s.zaehler);
        o.knopf.setAttribute('aria-label', o.t('mvTitle') + ' ' + s.zaehler);
        o.liste.replaceChildren();
        const v = z.verlauf({ alle });
        if (!v.length) { const e = document.createElement('div'); e.className = 'mv-empty'; e.textContent = o.t('mvEmpty'); o.liste.append(e); }
        for (const m of v) {
            const r = document.createElement('div'); r.className = 'mv-row ' + m.art; r.dataset.id = m.id;
            const tx = document.createElement('div'); tx.textContent = textVon(m, o.sprache());
            const ti = document.createElement('time'); ti.textContent = zeit(m.zeit);
            r.append(tx, ti);
            const acts = document.createElement('div'); acts.className = 'acts';
            if (m.knopf) acts.append(knopf(o.t(m.knopf), () => { const f = o.knoepfe && o.knoepfe[m.knopf]; z.erledige(m.id, m.instanz); if (f) f(m); }));
            if (m.art === 'warn' && m.bleibt === 'bisErledigt' && !m.bestaetigt) acts.append(knopf(o.t('mvConfirm'), () => z.bestaetige(m.id, m.instanz)));
            if (acts.children.length) r.append(acts);
            o.liste.append(r);
        }
        o.mehr.hidden = !(s.mehr || alle); o.mehr.textContent = o.t(alle ? 'mvLess' : 'mvMore');
    }
    new MutationObserver(() => {
        const an = o.blatt.classList.contains('open'); if (an === offen) return;
        offen = an;
        if (an) z.oeffnen(); else { alle = false; z.schliessen(); }
        zeichne();
    }).observe(o.blatt, { attributes: true, attributeFilter: ['class'] });
    o.knopf.onclick = () => { if (o.blatt.classList.contains('open')) o.schliesseBlatt(); else o.oeffneBlatt(); };
    o.mehr.onclick = () => { alle = !alle; zeichne(); };
    z.beiAenderung(zeichne);
    zeichne();
    return { zeichne };
}
