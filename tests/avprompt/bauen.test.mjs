// Node-Test für tools/avprompt/mod/bauen.js: reiner Zusammenbau gegen den echten Katalog.
import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { bauen, profileFuer, vorbelegen, eintraegeFuer } from '../../tools/avprompt/mod/bauen.js';
const lade = (n) => JSON.parse(readFileSync(new URL('../../tools/avprompt/data/' + n, import.meta.url), 'utf8'));
const K = lade('katalog.json'), P = lade('profile.json');
const profil = (id) => P.profile.find(p => p.id === id);
const basis = (art, extra = {}) => ({ art, sprache: 'en', auswahl: {}, frei: { subjekt: 'an old fisherman', handlung: 'mends a net', ort: 'on a pier' }, texte: {}, eigene: [], ...extra });
let n = 0; const t = (name, fn) => { fn(); n++; };

t('Gemini: ein Absatz, Format im Prompt', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { auswahl: { 'kamera.groesse': ['groesse.nah'], licht: ['licht.weich'], format: ['format.16_9'] } }));
    assert.match(r.prompt, /^Close-up, an old fisherman, mends a net, on a pier, soft diffused light, aspect ratio 16:9\.$/);
    assert.deepEqual(r.einstellungen, []);
});
t('Veo: Sätze, Dauer und Format als Einstellung, Ausschluss als Liste', () => {
    const r = bauen(K, profil('veo'), basis('video', { auswahl: { 'kamera.groesse': ['groesse.weit'], bewegung: ['cam.dolly_ein'], tempo: ['tempo.langsam'], format: ['format.16_9'], dauer: ['dauer.8s'] }, frei: { subjekt: 'a fox', handlung: 'trots', ort: 'in snow', ausschluss: 'text, logos' } }));
    assert.ok(r.prompt.startsWith('Wide shot / establishing shot.'), r.prompt);
    assert.doesNotMatch(r.prompt, /16:9/);
    assert.deepEqual(r.einstellungen.map(e => e.id).sort(), ['ausschluss', 'dauer', 'format']);
});
t('Flux: kein Ausschluss, Hinweis statt Text', () => {
    const r = bauen(K, profil('flux'), basis('bild', { frei: { subjekt: 'a cat', handlung: 'sleeps', ort: 'on a sofa', ausschluss: 'dogs' } }));
    assert.doesNotMatch(r.prompt, /dogs/);
    assert.ok(r.hinweise.some(h => h.id === 'ausschlussKeiner'));
});
t('Gemini: Ausschluss nur als Hinweis (positiv umschreiben)', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { frei: { subjekt: 'a street', handlung: 'lies quiet', ort: 'at dawn', ausschluss: 'cars' } }));
    assert.doesNotMatch(r.prompt, /cars/);
    assert.ok(r.hinweise.some(h => h.id === 'ausschlussPositiv'));
});
t('Midjourney: Parameter am Ende', () => {
    const r = bauen(K, profil('midjourney'), basis('bild', { auswahl: { format: ['format.16_9'] }, frei: { subjekt: 'a castle', handlung: 'stands', ort: 'on a hill', ausschluss: 'people, text' } }));
    assert.match(r.prompt, / --ar 16:9/);
    assert.match(r.prompt, / --no people,text/);
});
t('OpenAI: Abschnitte, Einschränkungen zuletzt', () => {
    const r = bauen(K, profil('openai-bild'), basis('bild', { frei: { subjekt: 'a mug', handlung: 'stands', ort: 'on a desk', ausschluss: 'watermark' } }));
    const zeilen = r.prompt.split('\n');
    assert.match(zeilen[zeilen.length - 1], /^Constraints: watermark\.$/);
    assert.ok(zeilen[0].startsWith('Scene:'));
});
t('Deutsche Prompt-Sprache nutzt die deutschen Bausteine', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { sprache: 'de', auswahl: { licht: ['licht.weich'] }, frei: { subjekt: 'ein Fischer', handlung: 'flickt ein Netz', ort: 'am Steg' } }));
    assert.match(r.prompt, /Weiches/);
});
t('Platzhalter ohne Text wird ausgelassen und gemeldet', () => {
    const r = bauen(K, profil('veo'), basis('video', { auswahl: { ton: ['ton.dialog', 'ton.musik'] }, texte: { 'ton.musik': 'calm piano' } }));
    assert.match(r.prompt, /Music: calm piano\./);
    assert.ok(r.hinweise.some(h => h.id === 'platzhalterLeer'));
});
t('Bewegung ohne Tempo und Omni ohne Schnitt geben Hinweise', () => {
    const r = bauen(K, profil('omni'), basis('video', { auswahl: { bewegung: ['cam.schwenk'] } }));
    assert.ok(r.hinweise.some(h => h.id === 'tempoFehlt'));
    assert.ok(r.hinweise.some(h => h.id === 'omniSchnitt'));
});
t('Pflichtfelder leer: Hinweise', () => {
    const r = bauen(K, profil('flux'), basis('bild', { frei: {} }));
    assert.equal(r.hinweise.filter(h => h.id === 'pflichtLeer').length, 3);
});
t('Videoeinträge erscheinen im Bildprofil nicht', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { auswahl: { bewegung: ['cam.schwenk'] } }));
    assert.doesNotMatch(r.prompt, /pan/);
});
t('Eigener Eintrag wird eingebaut', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { auswahl: { stimmung: ['eigen.1'] }, eigene: [{ id: 'eigen.1', gruppe: 'stimmung', text: 'quietly hopeful' }] }));
    assert.match(r.prompt, /quietly hopeful/);
});
t('Vorbelegung Porträt', () => {
    const v = vorbelegen(K, 'szene.portraet', 'bild');
    assert.deepEqual(v['kamera.linse'], ['linse.85']);
});
t('Profile nach Art', () => {
    assert.deepEqual(profileFuer(P, 'video').map(p => p.id), ['veo', 'omni', 'runway']);
    assert.ok(eintraegeFuer(K, 'bild').every(e => e.gilt.includes('bild')));
});
t('Hinweis des Eintrags (Dutch angle) erscheint', () => {
    const r = bauen(K, profil('gemini-bild'), basis('bild', { auswahl: { 'kamera.perspektive': ['persp.dutch'] } }));
    assert.ok(r.hinweise.some(h => h.id === 'eintragHinweis'));
});
console.log('ok', n);
