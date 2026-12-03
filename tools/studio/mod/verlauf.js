/* tools/studio/mod/verlauf.js – Rückgängig/Wiederholen über Schnappschüsse des Dokuments (JSON), rein.
 *   const v = neuerVerlauf(dok, max = 60)
 *   v.push(dok)      Stand nach einer abgeschlossenen Aktion merken (verwirft den Wiederholen-Zweig)
 *   v.undo() / v.redo()      -> Kopie des früheren/späteren Stands oder null
 *   v.kannUndo() / v.kannRedo() / v.stand()   aktueller Stand (Kopie) */
const klon = (d) => JSON.parse(JSON.stringify(d));
export function neuerVerlauf(start, max) {
    const grenze = max || 60;
    let liste = [klon(start)], i = 0;
    return {
        push(d) { liste = liste.slice(0, i + 1); liste.push(klon(d)); if (liste.length > grenze) liste.shift(); i = liste.length - 1; },
        undo() { if (i <= 0) return null; i--; return klon(liste[i]); },
        redo() { if (i >= liste.length - 1) return null; i++; return klon(liste[i]); },
        kannUndo: () => i > 0, kannRedo: () => i < liste.length - 1, stand: () => klon(liste[i]),
        schritte: () => i,
    };
}
