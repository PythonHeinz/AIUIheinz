// Node-Tests für die Formel-Aufbereitung in lib/shared/markdown.js. Aufruf: node --test tests/markdown/latex.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
const { HeinzMarkdown: M } = await import('../../lib/shared/markdown.js');

test('chemische Formeln aus LaTeX werden Klartext', () => {
    assert.equal(M.latex('es entsteht ($\\text{H}_2\\text{S}$), das'), 'es entsteht (H₂S), das');
    assert.equal(M.latex('$\\text{CO}_2$ und $\\text{H}_2\\text{O}$'), 'CO₂ und H₂O');
    assert.equal(M.latex('$\\text{Fe} + \\text{S} \\rightarrow \\text{FeS}$'), 'Fe + S → FeS');
});
test('Hochzahlen, Brüche, Wurzeln, Symbole', () => {
    assert.equal(M.latex('$x^2 + y^{10}$'), 'x² + y¹⁰');
    assert.equal(M.latex('$\\frac{a}{b}$'), '(a)/(b)');
    assert.equal(M.latex('$\\sqrt{2} \\approx 1{,}4$'), '√(2) ≈ 1{,}4');
    assert.equal(M.latex('\\(\\text{Na}^+\\)'), 'Na⁺');
    assert.equal(M.latex('$$E = mc^2$$'), 'E = mc²');
});
test('Preise und normaler Text bleiben unberührt', () => {
    assert.equal(M.latex('Das kostet $5 und das $10.'), 'Das kostet $5 und das $10.');
    assert.equal(M.latex('Nimm $ HOME und $PATH'), 'Nimm $ HOME und $PATH');
    assert.equal(M.latex('a_b und c^d ohne Dollar'), 'a_b und c^d ohne Dollar');
});
test('parse zeigt keine Dollarzeichen und escaped weiter', () => {
    const h = M.parse('Gas ($\\text{H}_2\\text{S}$) <b>x</b>');
    assert.ok(h.includes('H₂S'), h); assert.ok(!h.includes('$'), h); assert.ok(h.includes('&lt;b&gt;'), h);
});
test('Code-Blöcke bleiben, wie sie sind', () => {
    const h = M.parse('```\nprice = "$\\text{x}_1$"\n```');
    assert.ok(h.includes('\\text{x}_1'), h);
});
