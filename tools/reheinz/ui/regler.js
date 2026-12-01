/* tools/reheinz/ui/regler.js – Drehregler und Wertanzeige, die auf vertikales Ziehen reagieren (nie auf Kreisbewegung).
 * ES module. `regler(el, opt)`: `el` bekommt role="slider" und Tastaturbedienung; Zeiger hoch = mehr.
 *   opt: { min, max, standard, schritt, wert, pixel (Ziehweg für den ganzen Bereich, Standard 180), fein (Faktor beim langsamen Ziehen, Standard 0.25),
 *          beiAenderung(wert, quelle) }
 * Langsames Ziehen (unter 0,12 Pixel je Millisekunde) wirkt nur zu einem Viertel: Feineinstellung. Doppeltipp setzt den Standardwert.
 * Liefert { setze(wert, still), wert() }; das Element bekommt die CSS-Variable --w (0..1) und aria-valuenow. */
export function regler(el, opt) {
    const { min, max, standard, schritt = 1 } = opt;
    const pixel = opt.pixel || 180, fein = opt.fein || 0.25;
    let wert = opt.wert === undefined ? standard : opt.wert, roh = wert;
    const klemme = (v) => Math.min(max, Math.max(min, v));
    const runde = (v) => { const r = Math.round((v - min) / schritt) * schritt + min; return Math.round(klemme(r) * 1000) / 1000; };
    el.setAttribute('role', 'slider');
    if (!el.hasAttribute('tabindex')) el.tabIndex = 0;
    el.setAttribute('aria-valuemin', String(min)); el.setAttribute('aria-valuemax', String(max));
    const zeige = () => { el.style.setProperty('--w', String((wert - min) / (max - min))); el.setAttribute('aria-valuenow', String(wert)); };
    function setze(v, still, quelle) {
        const n = runde(v);
        if (n === wert) { zeige(); return; }
        wert = n; zeige();
        if (!still && opt.beiAenderung) opt.beiAenderung(wert, quelle || 'setze');
    }
    let ziehen = null, letzterTipp = 0, tippX = 0, tippY = 0;
    el.addEventListener('pointerdown', (e) => {
        const jetzt = e.timeStamp;
        if (jetzt - letzterTipp < 320 && Math.abs(e.clientX - tippX) < 12 && Math.abs(e.clientY - tippY) < 12) {   // Doppeltipp
            letzterTipp = 0; setze(standard, false, 'standard'); e.preventDefault(); return;
        }
        letzterTipp = jetzt; tippX = e.clientX; tippY = e.clientY;
        ziehen = { y: e.clientY, t: jetzt, id: e.pointerId };
        roh = wert;
        try { el.setPointerCapture(e.pointerId); } catch (x) { /* kein Capture: Ziehen endet am Rand */ }
        e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
        if (!ziehen || e.pointerId !== ziehen.id) return;
        const dy = ziehen.y - e.clientY, dt = Math.max(1, e.timeStamp - ziehen.t);
        const faktor = Math.abs(dy) / dt < 0.12 ? fein : 1;
        ziehen.y = e.clientY; ziehen.t = e.timeStamp;
        roh = klemme(roh + dy * faktor * (max - min) / pixel);
        setze(roh, false, 'ziehen');
    });
    const ende = (e) => { if (ziehen && e.pointerId === ziehen.id) ziehen = null; };
    el.addEventListener('pointerup', ende); el.addEventListener('pointercancel', ende);
    el.addEventListener('keydown', (e) => {
        const r = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
        if (r) { setze(wert + r * schritt, false, 'taste'); e.preventDefault(); }
        else if (e.key === 'Home') { setze(standard, false, 'standard'); e.preventDefault(); }
    });
    zeige();
    return { setze: (v, still) => setze(v, still), wert: () => wert };
}
