/* Probe für den JSON-Modus (req.schema), die Zeitgrenze (timeoutMs) und die Fehlerart (e.kind) mit einem echten Modell. Setzt weder Schlüssel noch „Online erlauben“. */
import { HeinzProviders as PV } from '/lib/providers.js';
const $ = (id) => document.getElementById(id), out = (t) => { $('o').textContent += t + '\n'; };
const SCHEMA = { type: 'object', properties: { name: { type: 'string' }, inci: { type: 'string' }, kategorie: { type: 'string' } }, required: ['name', 'inci'] };
$('eng').innerHTML = PV.list().map((p) => '<option value="' + p.id + '">' + p.name + '</option>').join('');
async function modelle() {
    $('mod').innerHTML = '<option>…</option>';
    try { const l = await PV.models($('eng').value); $('mod').innerHTML = l.map((m) => '<option>' + (m.id || m.name || m) + '</option>').join(''); }
    catch (e) { $('mod').innerHTML = ''; out('Modellliste: ' + (e.kind || '-') + ' / ' + (e.code || e.name) + ' ' + e.message); }
}
$('eng').addEventListener('change', modelle); modelle();
$('go').addEventListener('click', async () => {
    $('o').textContent = '';
    const req = { model: $('mod').value, stream: false, schema: SCHEMA, options: { temperature: 0, num_predict: 400 },
        messages: [{ role: 'user', content: 'Gib den Rohstoff Sheabutter als JSON: name, inci (INCI-Name), kategorie.' }] };
    if ($('ms').value) req.timeoutMs = Number($('ms').value);
    const t0 = Date.now();
    try {
        const r = await PV.chat($('eng').value, req);
        out('OK ' + (Date.now() - t0) + ' ms\nTEXT: ' + r.text);
        try { out('parseJson: ' + JSON.stringify(PV.parseJson(r.text))); } catch (e) { out('parseJson Fehler: kind=' + e.kind); }
    } catch (e) { out('FEHLER nach ' + (Date.now() - t0) + ' ms\nkind=' + (e.kind || '-') + ' code=' + (e.code || '-') + ' name=' + e.name + '\n' + e.message + (e.partial ? '\npartial: ' + e.partial : '')); }
});
