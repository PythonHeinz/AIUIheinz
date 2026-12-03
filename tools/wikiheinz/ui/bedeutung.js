/* tools/wikiheinz/ui/bedeutung.js – Reiter „Quellen“: Suche nach Bedeutung (Index je Buch oder kleinem Wiki bauen, anhalten, löschen) und der Haken für Fragen.
 * Logik in ../../../lib/wissen/bedeutung.js, Index und Modell in ../../../lib/embed/ (wird erst beim ersten Gebrauch geladen). Standard aus; ohne Index läuft die Wortsuche allein. */
import { $, t, S, on, esc, zahl, msg } from './state.js';
import { HeinzProviders as PV } from './base.js';
import { embedQuelle, zusatzFuer, bedeutungMoeglich } from '../../../lib/wissen/bedeutung.js';

let lib = null, ac = null, plan = null, modelle = [], zeile = '';
const mb = (n) => n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB';
async function holeLib() { if (!lib) { try { lib = (await import('../../../lib/embed/index.js')).HeinzEmbed; } catch (e) { lib = null; } } return lib; }
const qid = () => $('sem-q').value;

/** Für Fragen: Funktion für `beantworte({ zusatz })` oder undefined, solange die Suche nach Bedeutung aus ist. */
export async function holeZusatz() {
    let an = false; try { an = JSON.parse(localStorage.getItem('heinz_embed_on')) === true; } catch (e) { an = false; }
    if (!an) return undefined;
    const l = await holeLib(); return l ? zusatzFuer(l, S.sp) : undefined;
}

async function zeigeStatus() {
    const l = await holeLib(), q = qid(), an = !!(l && l.an());
    $('sem-an').hidden = !l || !q; $('sem-an').textContent = t(an ? 'semOn' : 'semOffBtn'); $('sem-an').classList.toggle('acc', !an);
    for (const id of ['sem-go', 'sem-del']) $(id).hidden = true;
    if (!l || !q) { zeile = !q ? t('semNone') : ''; $('sem-status').textContent = zeile; $('sem-plan').hidden = true; return; }
    if (!an) { $('sem-status').textContent = t('semOff'); $('sem-plan').hidden = true; return; }
    let z = 'kein-index', st = null; try { st = await l.status(q); z = (await l.fuerQuelle(q).pruefe()) || st.zustand; } catch (e) { z = 'fehler'; }
    const ok = z === 'bereit', teil = z === 'aufbau';
    $('sem-status').textContent = ok ? t('semStateBereit', { n: zahl(st.gesamt), mb: mb(st.bytes), m: st.modell || '' }) : teil ? t('semStateAufbau', { a: zahl(st.fertig), b: zahl(st.gesamt) }) : z === 'veraltet' ? t('semStateVeraltet') : z === 'kein-modell' ? t('semStateModell') : z === 'fehler' ? t('semStateFehler') : t('semStateKein');
    $('sem-del').hidden = !(ok || teil || z === 'veraltet'); $('sem-del').textContent = t('semDel');
    $('sem-go').hidden = ok || !!plan || !!ac; $('sem-go').textContent = t(teil ? 'semResume' : 'semCheck');
}

async function listeFuellen() {
    const sel = $('sem-q'), alt = sel.value, qs = S.quellen.filter(bedeutungMoeglich);
    sel.innerHTML = qs.map(q => '<option value="' + esc(q.id) + '">' + esc(q.name) + '</option>').join(''); if (qs.some(q => q.id === alt)) sel.value = alt;
    await zeigeStatus();
}

async function pruefen() {                                                            // Größe schätzen, Modelle suchen
    const l = await holeLib(); if (!l || !qid()) return;
    try {
        const p = await l.plane(await embedQuelle(S.sp, qid()));
        modelle = []; for (const id of ['litert', 'ollama']) { try { (await PV.embedModels(id)).forEach(n => modelle.push({ engine: id, model: n })); } catch (e) { /* Engine nicht erreichbar */ } }
        const w = PV.embedModel(), i = modelle.findIndex(x => x.engine === w.provider && x.model === w.model);
        plan = { stuecke: p.stuecke, bytes: p.bytes, wahl: i >= 0 ? i : 0 };
        $('sem-need').textContent = modelle.length ? t('semNeed', { mb: mb(p.bytes), n: zahl(p.stuecke) }) : t('semNoModels');
        $('sem-model').innerHTML = modelle.map((x, k) => '<option value="' + k + '">' + esc(x.engine + ' · ' + x.model) + '</option>').join(''); $('sem-model').value = String(plan.wahl);
        $('sem-plan').hidden = false; $('sem-go').hidden = !modelle.length; $('sem-go').textContent = t('semGo');
    } catch (e) { msg(t('semErr', { m: e.message || String(e) }), 'err'); }
}

async function bauen() {
    const l = await holeLib(); if (!l || ac) return;
    const x = modelle[Number($('sem-model').value)]; if (x) PV.setEmbedModel(x.engine, x.model);
    ac = new AbortController(); const t0 = Date.now(); plan = null; $('sem-plan').hidden = true; $('sem-go').hidden = true; $('sem-stop').hidden = false; $('sem-prog').hidden = false; $('sem-bar').style.width = '0';
    try {
        const r = await l.baue(await embedQuelle(S.sp, qid()), { stapel: 4, abbruch: ac.signal, onFortschritt: (f) => { $('sem-bar').style.width = Math.round(100 * f.fertig / Math.max(1, f.gesamt)) + '%'; $('sem-status').textContent = t('semProg', { a: zahl(f.fertig), b: zahl(f.gesamt), s: Math.round((Date.now() - t0) / 1000) }); } });
        msg(t(r.zustand === 'bereit' ? 'semDone' : 'semStopped'), 'ok');
    } catch (e) { msg(t('semErr', { m: e.message || String(e) }), 'err'); }
    ac = null; $('sem-stop').hidden = true; $('sem-prog').hidden = true; await zeigeStatus();
}

export function initBedeutung() {
    on('quellen', listeFuellen); on('lang', listeFuellen); on('tabwechsel', (n) => { if (n === 'quellen') listeFuellen(); });
    $('sem-q').addEventListener('change', () => { plan = null; $('sem-plan').hidden = true; zeigeStatus(); });
    $('sem-an').addEventListener('click', async () => { const l = await holeLib(); if (!l) return; l.setzeAn(!l.an()); plan = null; $('sem-plan').hidden = true; await zeigeStatus(); });
    $('sem-go').addEventListener('click', () => { if (plan) bauen(); else pruefen(); });
    $('sem-stop').addEventListener('click', () => { if (ac) ac.abort(); });
    $('sem-del').addEventListener('click', async () => { const l = await holeLib(); if (!l || !qid()) return; await l.verwirf(qid()); plan = null; $('sem-plan').hidden = true; msg(t('semDeleted'), 'ok'); await zeigeStatus(); });
}
