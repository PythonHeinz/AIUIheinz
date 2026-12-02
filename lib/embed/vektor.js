/* lib/embed/vektor.js – Vektorrechnung für die Einbettungssuche (Strang Embedding). Reiner Code.
 * Alle Vektoren werden auf Länge 1 normiert; dann ist der Kosinus ein Skalarprodukt. Formen: 'f32' (Float32) oder 'int8' (Wert · 127, ein Byte je Zahl).
 * kuerze(v, dim): Matryoshka-Kürzung (erste dim Zahlen, danach neu normiert). */
export function normiere(v) {
    const n = v.length, out = new Float32Array(n); let s = 0;
    for (let i = 0; i < n; i++) { out[i] = v[i]; s += v[i] * v[i]; }
    s = Math.sqrt(s) || 1;
    for (let i = 0; i < n; i++) out[i] /= s;
    return out;
}
export const kuerze = (v, dim) => (dim && dim < v.length) ? normiere(Array.prototype.slice.call(v, 0, dim)) : normiere(v);

/** Normierter Vektor -> Bytes (ArrayBuffer) in der gewählten Form. */
export function packe(v, form) {
    if (form === 'int8') { const a = new Int8Array(v.length); for (let i = 0; i < v.length; i++) a[i] = Math.max(-127, Math.min(127, Math.round(v[i] * 127))); return a.buffer; }
    return new Float32Array(v).buffer;
}
export const bytesJe = (form) => form === 'int8' ? 1 : 4;

/** Matrix aller Vektoren einer Quelle im Arbeitsspeicher. add() in der Reihenfolge der Stücke, suche() ist Brute Force. */
export class Matrix {
    constructor(dim, form, kapazitaet) {
        this.dim = dim; this.form = form; this.n = 0;
        this.daten = form === 'int8' ? new Int8Array(dim * kapazitaet) : new Float32Array(dim * kapazitaet);
    }
    add(buf) {
        const a = this.form === 'int8' ? new Int8Array(buf) : new Float32Array(buf);
        if (a.length !== this.dim) throw new Error('Vektorlänge passt nicht: ' + a.length + ' statt ' + this.dim);
        this.daten.set(a, this.n * this.dim); return this.n++;
    }
    /** frage: normierter Float32Array. Liefert [{ i, punkte }] absteigend, höchstens max Einträge. */
    suche(frage, max = 10) {
        const { dim, daten, n } = this, f = this.form === 'int8' ? 1 / 127 : 1, top = [];
        let schwelle = -Infinity;
        for (let i = 0; i < n; i++) {
            let s = 0; const o = i * dim;
            for (let j = 0; j < dim; j++) s += daten[o + j] * frage[j];
            s *= f;
            if (top.length < max || s > schwelle) {
                let p = top.length; while (p > 0 && top[p - 1].punkte < s) p--;
                top.splice(p, 0, { i, punkte: s });
                if (top.length > max) top.pop();
                schwelle = top.length === max ? top[top.length - 1].punkte : -Infinity;
            }
        }
        return top;
    }
}
