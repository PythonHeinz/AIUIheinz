/* lib/shared/requestjson.js – Sektion „Request-JSON / Custom Overrides“ (einklappbar), gemeinsam für Text (Dashboard, Reiter PROMPT) und Bild (Dashboard, Bilder).
 * ES module (docs/MODULE.md): keine Seitenglobale; Sprache, Vorschau und Speicher kommen als Parameter.
 *   baueRequestJson({ PV, sprache, vorschau, holen, setzen, onChange, ohne })  -> { el, aktualisieren() }
 *     vorschau(text)  liefert { url, body } (oder null): die vollständige Anfrage, in die `text` (gültiges Custom-JSON, sonst '') schon eingemischt ist
 *     holen() / setzen(text)  der Speicher des Custom-JSON (Rohtext, wie getippt)
 *     onChange()      nach jeder Änderung (LED, Speichern, Konfiguration)
 *     ohne            Schlüssel, die „Vorschau übernehmen“ weglässt (Platzhalter für Verlauf und Auftrag, z. B. messages, contents, prompt)
 * Regeln: Alle Parameter und Werte der Anfrage stehen offen in der Vorschau (nichts ist verdeckt) und lassen sich im Editor ändern. Der Merge geht tief
 * (Objekte Schlüssel für Schlüssel, sonst ersetzt der Wert), es gibt keine Liste erlaubter Schlüssel und keinen Filter. Ungültiges JSON wird nicht gesendet: die Anfrage bricht mit Meldung ab. */
const T = {
    en: {
        title: 'Request JSON / Custom Overrides', active: 'active', preview: 'Live preview (read-only): the request as it is sent', previewNone: 'No preview: choose an engine and a model first.',
        custom: 'Custom JSON (editable)', ph: '{ "temperature": 0.2, "seed": 42 }', ok: 'Valid. These keys replace the app\'s values in the request, new keys are added.', empty: 'Empty: nothing is changed.',
        bad: 'Not valid JSON: {e}. Nothing is merged; sending is blocked until it is fixed or reset.', take: 'Take over preview', takeNote: 'Copies every parameter above into the editor so you can change each value. Taken values stay fixed until you reset.',
        reset: 'Reset', note: 'The conversation (messages, prompt) is a placeholder here and stays untouched when you take over. Objects are merged key by key ("options": {"seed": 1} changes only the seed); numbers, text and lists replace.',
    },
    de: {
        title: 'Request-JSON / Custom Overrides', active: 'aktiv', preview: 'Live-Vorschau (nur lesen): die Anfrage, wie sie gesendet wird', previewNone: 'Keine Vorschau: erst Engine und Modell wählen.',
        custom: 'Eigenes JSON (änderbar)', ph: '{ "temperature": 0.2, "seed": 42 }', ok: 'Gültig. Diese Schlüssel ersetzen die Werte der App in der Anfrage, neue werden ergänzt.', empty: 'Leer: nichts wird geändert.',
        bad: 'Kein gültiges JSON: {e}. Es wird nichts eingemischt; Senden ist gesperrt, bis es behoben oder zurückgesetzt ist.', take: 'Vorschau übernehmen', takeNote: 'Kopiert alle Parameter von oben in den Editor, damit du jeden Wert ändern kannst. Übernommene Werte bleiben fest, bis du zurücksetzt.',
        reset: 'Zurücksetzen', note: 'Der Verlauf (messages, prompt) ist hier ein Platzhalter und bleibt beim Übernehmen unberührt. Objekte werden Schlüssel für Schlüssel zusammengeführt ("options": {"seed": 1} ändert nur den Seed); Zahlen, Text und Listen ersetzen.',
    },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function baueRequestJson(o) {
    const tx = (k, v) => { let s = (T[o.sprache() === 'de' ? 'de' : 'en'])[k]; Object.keys(v || {}).forEach((n) => { s = s.replace('{' + n + '}', v[n]); }); return s; };
    const el = document.createElement('details');
    el.className = 'rj st-det';
    el.addEventListener('toggle', () => { if (el.open) zeichneInhalt(); });
    const status = () => { const t = (o.holen() || '').trim(); return t ? o.PV.parseExtra(t) : null; };
    function zeichneInhalt() {
        if (!el.open) return;   // zugeklappt kostet nichts; beim Aufklappen wird gezeichnet
        const text = o.holen() || '', r = status();
        const gueltig = r && r.ok ? text : '';
        let pv = null; try { pv = o.vorschau(gueltig); } catch (e) { pv = null; }
        const body = el.querySelector('.rj-body'); if (!body) return;
        const hat = !!(text.trim());
        body.querySelector('.rj-pre').textContent = pv ? pv.url + '\n' + JSON.stringify(pv.body, null, 2) : tx('previewNone');
        const hint = body.querySelector('.rj-hint');
        hint.textContent = !hat ? tx('empty') : r.ok ? tx('ok') : tx('bad', { e: r.error });
        hint.classList.toggle('gen-off', hat && !r.ok);
        const ta = body.querySelector('.rj-ta'); if (document.activeElement !== ta && ta.value !== text) ta.value = text;
    }
    function aufbau() {
        el.innerHTML = '<summary><span class="rj-t"></span><i class="rj-dot" aria-hidden="true"></i></summary>' +
            '<div class="rj-body"><p class="hint rj-l"></p><pre class="rj-pre" tabindex="0"></pre>' +
            '<label class="rj-l2"><span class="rj-c"></span><textarea class="rj-ta" rows="6" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea></label>' +
            '<p class="hint rj-hint" role="status"></p>' +
            '<div class="row"><button type="button" class="pill rj-take"></button> <button type="button" class="pill rj-reset"></button></div>' +
            '<p class="hint rj-n1"></p><p class="hint rj-n2"></p></div>';
        el.querySelector('.rj-ta').addEventListener('input', (e) => { o.setzen(e.target.value); zeichneInhalt(); kopf(); if (o.onChange) o.onChange(); });
        el.querySelector('.rj-reset').addEventListener('click', () => { o.setzen(''); el.querySelector('.rj-ta').value = ''; zeichneInhalt(); kopf(); if (o.onChange) o.onChange(); });
        el.querySelector('.rj-take').addEventListener('click', () => {
            let pv = null; try { pv = o.vorschau(''); } catch (e) { pv = null; }
            if (!pv) return;
            const b = Object.assign({}, pv.body); (o.ohne || []).forEach((k) => { delete b[k]; });
            const alt = status(); if (alt && alt.ok) Object.assign(b, alt.value);   // schon Eigenes bleibt erhalten und gewinnt
            const text = JSON.stringify(b, null, 2); o.setzen(text); zeichneInhalt(); kopf(); if (o.onChange) o.onChange();
        });
        texte();
    }
    function texte() {
        el.querySelector('.rj-t').textContent = tx('title');
        el.querySelector('.rj-l').textContent = tx('preview'); el.querySelector('.rj-c').textContent = tx('custom');
        el.querySelector('.rj-ta').placeholder = tx('ph');
        el.querySelector('.rj-take').textContent = tx('take'); el.querySelector('.rj-reset').textContent = tx('reset');
        el.querySelector('.rj-n1').textContent = tx('takeNote'); el.querySelector('.rj-n2').textContent = tx('note');
    }
    function kopf() {
        const hat = !!(o.holen() || '').trim();
        el.classList.toggle('rj-on', hat);
        el.querySelector('.rj-dot').title = hat ? tx('active') : '';
    }
    aufbau();
    return { el, aktualisieren() { texte(); kopf(); zeichneInhalt(); } };
}
