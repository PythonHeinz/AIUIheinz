import test from 'node:test';
import assert from 'node:assert/strict';
import { bildZeile, kopfZeile, zerlege, ohneBilder, bildUrl } from '../../lib/wissen/bild.js';

test('Bildzeilen werden erkannt, nur gültige Namen', () => {
    assert.deepEqual(bildZeile('[[img:ab12cd34-display.jpg|Das Display]]'), { name: 'ab12cd34-display.jpg', text: 'Das Display' });
    assert.deepEqual(bildZeile('  [[img:ab12cd34-x.png]]  '), { name: 'ab12cd34-x.png', text: '' });
    for (const bad of ['[[img:../x.jpg|a]]', '[[img:x.exe]]', 'Text [[img:x.jpg]]', '[[Datei:x.jpg]]', '', null, undefined]) assert.equal(bildZeile(bad), null, String(bad));
});

test('zerlege trennt Text und Bilder zeilenweise', () => {
    const t = zerlege('Eins\n\n[[img:aa-b.jpg|Cap]]\nZwei\n');
    assert.deepEqual(t.map(x => x.art), ['text', 'bild', 'text']);
    assert.equal(t[1].name, 'aa-b.jpg'); assert.equal(t[1].text, 'Cap');
});

test('ohneBilder lässt die Beschriftung als Abbildung stehen und entfernt die Zeile', () => {
    assert.equal(ohneBilder('Eins\n[[img:aa-b.jpg|Das Display]]\n[[img:cc-d.png]]\nZwei'), 'Eins\nAbbildung: Das Display\nZwei');
    assert.equal(ohneBilder(null), '');
});

test('bildUrl kodiert Quelle und Name', () => {
    assert.equal(bildUrl('t4 wiki', 'a-b.jpg'), '/api/wissen/bild?q=t4%20wiki&n=a-b.jpg');
});

test('Überschriftsmarken: Ebene 2 und ab 3, nur ganze Zeilen mit Text', () => {
    assert.deepEqual(kopfZeile('[[h:Funktion]]'), { ebene: 2, text: 'Funktion' });
    assert.deepEqual(kopfZeile(' [[h3:Einbau hinten]] '), { ebene: 3, text: 'Einbau hinten' });
    for (const bad of ['[[h:]]', '[[h5:x]]', 'Text [[h:x]]', '[[img:a-b.jpg]]', null]) assert.equal(kopfZeile(bad), null, String(bad));
    const t = zerlege('Einleitung\n[[h:Funktion]]\nText\n[[h3:Detail]]');
    assert.deepEqual(t.map(x => x.art), ['text', 'kopf', 'text', 'kopf']); assert.equal(t[1].ebene, 2); assert.equal(t[3].ebene, 3);
    assert.equal(ohneBilder('Einleitung\n[[h:Funktion]]\nText'), 'Einleitung\nFunktion\nText');
});
