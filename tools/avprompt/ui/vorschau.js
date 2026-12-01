/* tools/avprompt/ui/vorschau.js – feste Vorschau unten: Prompt live, Einstellungen, Hinweise, Kopieren. */
import { Heinz, $ } from './base.js';
import { S, t, profil, sichern } from './state.js';
import { bauen } from '../mod/bauen.js';

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
let offen = false, resetAsk = 0;

export function zeichnen() {
    const p = profil();
    const r = bauen(S.katalog, p, { art: S.z.art, sprache: S.z.sprache, auswahl: S.z.auswahl, frei: S.z.frei, texte: S.z.texte, eigene: S.z.eigene });
    const manuell = typeof S.z.prompt === 'string';
    const text = manuell ? S.z.prompt : r.prompt;
    const ta = $('v-text');
    if (ta.value !== text) ta.value = text;
    $('v-kurz').textContent = text || t('empty');
    $('v-kurz').classList.toggle('leer', !text);
    $('v-n').textContent = t('words', { n: (text.trim().match(/\S+/g) || []).length });
    $('v-edited').hidden = !manuell;
    $('v-rebuild').hidden = !manuell;
    const set = $('v-set'); set.textContent = '';
    if (r.einstellungen.length) {
        set.appendChild(el('div', 'caps', t('settings')));
        for (const e of r.einstellungen) { const li = el('div', 'av-set'); li.append(el('b', '', t('s_' + e.id) + ': '), document.createTextNode(e.wert)); set.appendChild(li); }
    }
    const hn = $('v-hints'); hn.textContent = '';
    for (const h of r.hinweise) hn.appendChild(el('p', 'help av-hint', t('h_' + h.id, h.vars)));
    const note = $('v-model'); note.textContent = '';
    if (p.hinweise) { note.appendChild(el('div', 'caps', t('modelNote') + ': ' + p.name)); note.appendChild(el('p', 'help', p.hinweise[Heinz.lang] || p.hinweise.en)); }
    if (p.unsicher) note.appendChild(el('p', 'help', p.unsicher[Heinz.lang] || p.unsicher.en));
    return r;
}

function umschalten(an) {
    offen = typeof an === 'boolean' ? an : !offen;
    $('vorschau').classList.toggle('open', offen);
    $('v-toggle').setAttribute('aria-expanded', String(offen));
    $('v-toggle').textContent = offen ? t('hide') : t('show');
    document.body.classList.toggle('av-open', offen);
}

export function initVorschau(onReset) {
    $('v-toggle').addEventListener('click', () => umschalten());
    $('v-kurz').addEventListener('click', () => umschalten(true));
    $('v-text').addEventListener('input', () => { S.z.prompt = $('v-text').value; sichern(); zeichnen(); });
    $('v-rebuild').addEventListener('click', () => { S.z.prompt = null; sichern(); zeichnen(); });
    $('v-copy').addEventListener('click', async () => {
        const v = $('v-text').value; if (!v) return;
        let ok = false;
        try { ok = await Heinz.copy(v); } catch (e) { ok = false; }
        const m = $('v-msg'); m.textContent = ok === false ? t('copyFail') : t('copied'); m.hidden = false;
        setTimeout(() => { m.hidden = true; }, 2200);
    });
    $('v-reset').addEventListener('click', () => {
        const jetzt = Date.now();
        if (jetzt - resetAsk > 3500) { resetAsk = jetzt; const b = $('v-reset'); b.textContent = t('resetAsk'); setTimeout(() => { b.textContent = t('reset'); }, 3500); return; }
        resetAsk = 0; $('v-reset').textContent = t('reset'); onReset();
    });
    umschalten(false);
}
export function textenNeu() {
    $('v-toggle').textContent = offen ? t('hide') : t('show');
    $('v-reset').textContent = t('reset'); $('v-copy').textContent = t('copy'); $('v-rebuild').textContent = t('rebuild');
    $('v-edited').textContent = t('edited'); $('t-prompt').textContent = t('prompt');
}
