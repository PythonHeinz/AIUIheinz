/* lib/shared/xypad.js – XY-Pad: zwei Werte mit einem Daumen (Strang AIUIheinz-Design, 29.12.2026, docs/agent/AUFTRAG_XYPad.md).
 * Eine quadratische Fläche mit einem Griff („Puck“). Waagerecht x, senkrecht y, beide 0..1; y = 0 ist unten, y = 1 oben.
 *   baueXYPad(opts) -> { el, get(), set(x, y), setLocked({ x, y }), destroy() }
 *   opts: x, y (Anfangswerte 0..1) · snap (0 = stufenlos, Ganzzahl > 1 = so viele Stufen je Achse, z. B. 5 -> 0, .25, .5, .75, 1)
 *         labels { left, right, top, bottom } · ariaLabel · onInput({x, y}) beim Ziehen und bei Pfeiltasten
 *         onChange({x, y}) beim Loslassen und nach einem Tastenschritt (dort speichern) · onTick() bei jedem Stufenwechsel (Snap)
 *   set() ändert nur die Anzeige und ruft keinen Rückruf; setLocked() friert eine Achse für die Bedienung ein (set() wirkt trotzdem).
 * Ohne Abhängigkeiten, kennt weder eine Seite noch ein Seitenobjekt (Regel für lib/shared/, test_rules.py). Aussehen: .xypad in lib/core.css. */

const RAND = 11;   // halber Puck in Pixel: der Griff bleibt ganz auf der Fläche (gleicher Wert wie in core.css)

function klemme(v) { v = Number(v); return v > 0 ? (v < 1 ? v : 1) : 0; }

export function baueXYPad(opts) {
    const o = opts || {};
    const n = Math.floor(Number(o.snap)) > 1 ? Math.floor(Number(o.snap)) : 0;
    const schritt = n ? 1 / (n - 1) : 0.05;
    const lbl = o.labels || {};
    const sperre = { x: false, y: false };
    let x = einrasten(klemme(o.x)), y = einrasten(klemme(o.y)), zieht = false, bewegt = false;

    function einrasten(v) { return n ? Math.round(v * (n - 1)) / (n - 1) : v; }
    function stufe(v) { return n ? Math.round(v * (n - 1)) : -1; }

    const el = document.createElement('div');
    el.className = 'xypad';
    el.tabIndex = 0;
    el.setAttribute('role', 'group');
    if (o.ariaLabel) el.setAttribute('aria-label', String(o.ariaLabel));

    const grid = document.createElement('div');
    grid.className = 'xypad-grid';
    if (n) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const d = document.createElement('i');
        d.style.left = (100 * i / (n - 1)) + '%';
        d.style.top = (100 * j / (n - 1)) + '%';
        grid.appendChild(d);
    }
    el.appendChild(grid);
    [['l', lbl.left], ['r', lbl.right], ['t', lbl.top], ['b', lbl.bottom]].forEach(function (p) {
        const s = document.createElement('span');
        s.className = 'xypad-lbl ' + p[0];
        s.textContent = p[1] == null ? '' : String(p[1]);
        el.appendChild(s);
    });
    const puck = document.createElement('div');
    puck.className = 'xypad-puck';
    el.appendChild(puck);

    function zeichne() {
        puck.style.left = 'calc(' + RAND + 'px + ' + x + ' * (100% - ' + (2 * RAND) + 'px))';
        puck.style.top = 'calc(' + RAND + 'px + ' + (1 - y) + ' * (100% - ' + (2 * RAND) + 'px))';
        el.dataset.x = String(x); el.dataset.y = String(y);
    }
    function wert() { return { x: x, y: y }; }
    // neue Werte annehmen (Sperre und Raster gelten hier); gibt true zurück, wenn sich etwas geändert hat
    function nimm(nx, ny) {
        nx = sperre.x ? x : einrasten(klemme(nx));
        ny = sperre.y ? y : einrasten(klemme(ny));
        if (nx === x && ny === y) return false;
        const gewechselt = stufe(nx) !== stufe(x) || stufe(ny) !== stufe(y);
        x = nx; y = ny; zeichne();
        if (n && gewechselt && o.onTick) o.onTick();
        if (o.onInput) o.onInput(wert());
        return true;
    }
    function ausZeiger(e) {
        const r = el.getBoundingClientRect(), w = el.clientWidth - 2 * RAND, h = el.clientHeight - 2 * RAND;      // innerhalb des Rahmens, wie der Puck gesetzt ist
        if (w <= 0 || h <= 0) return;
        nimm((e.clientX - r.left - el.clientLeft - RAND) / w, 1 - (e.clientY - r.top - el.clientTop - RAND) / h);
    }
    function runter(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        zieht = true; bewegt = false;
        try { el.setPointerCapture(e.pointerId); } catch (err) { /* ohne Capture folgt der Zeiger nur auf der Fläche */ }
        try { el.focus({ preventScroll: true }); } catch (err) { /* Fokus ist nur Zugabe */ }
        ausZeiger(e);
        bewegt = true;
        e.preventDefault();
    }
    function weiter(e) { if (zieht) ausZeiger(e); }
    function hoch(e) {
        if (!zieht) return;
        zieht = false;
        try { el.releasePointerCapture(e.pointerId); } catch (err) { /* schon frei */ }
        if (bewegt && o.onChange) o.onChange(wert());
        bewegt = false;
    }
    function taste(e) {
        let dx = 0, dy = 0;
        if (e.key === 'ArrowLeft') dx = -schritt;
        else if (e.key === 'ArrowRight') dx = schritt;
        else if (e.key === 'ArrowDown') dy = -schritt;
        else if (e.key === 'ArrowUp') dy = schritt;
        else return;
        e.preventDefault();
        if (nimm(x + dx, y + dy) && o.onChange) o.onChange(wert());
    }
    el.addEventListener('pointerdown', runter);
    el.addEventListener('pointermove', weiter);
    el.addEventListener('pointerup', hoch);
    el.addEventListener('pointercancel', hoch);
    el.addEventListener('keydown', taste);
    zeichne();

    return {
        el: el,
        get: wert,
        set: function (nx, ny) { x = einrasten(klemme(nx)); y = einrasten(klemme(ny)); zeichne(); },
        setLocked: function (l) {
            const s = l || {};
            sperre.x = !!s.x; sperre.y = !!s.y;
            el.classList.toggle('lock-x', sperre.x);
            el.classList.toggle('lock-y', sperre.y);
        },
        destroy: function () {
            el.removeEventListener('pointerdown', runter);
            el.removeEventListener('pointermove', weiter);
            el.removeEventListener('pointerup', hoch);
            el.removeEventListener('pointercancel', hoch);
            el.removeEventListener('keydown', taste);
            if (el.parentNode) el.parentNode.removeChild(el);
        }
    };
}
