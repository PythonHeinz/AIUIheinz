/* tools/heinzpad/mod/aufnahme.js – Mikrofonaufnahme als Klangquelle (Phase 1). ES module, Ebene 0 (importiert nichts).
 * Die Berechtigung wird erst beim Aufruf von `aufnehmen` angefordert (nie beim Laden der Seite). Echo-, Rausch- und Lautstärkeautomatik sind aus, damit ein Klang nicht verfälscht wird.
 *   unterstuetzt()                      -> bool
 *   aufnehmen({ maxS, bei })            -> Promise<{ stoppen(), fertig: Promise<Blob> }>   `bei(sekunden)` etwa fünfmal je Sekunde; endet von selbst nach `maxS`
 * Fehler beim Anfordern (verweigert, kein Gerät): die Promise von `aufnehmen` wird abgelehnt (e.name: NotAllowedError, NotFoundError …). */
export const unterstuetzt = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);

export async function aufnehmen({ maxS = 30, bei } = {}) {
    const strom = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const teile = [], rec = new MediaRecorder(strom), t0 = performance.now();
    let fertigOk, fertigNein, aus = false;
    const fertig = new Promise((ok, nein) => { fertigOk = ok; fertigNein = nein; });
    const zaehler = setInterval(() => { const s = (performance.now() - t0) / 1000; if (bei) bei(s); if (s >= maxS) stoppen(); }, 200);
    function stoppen() { if (aus) return; aus = true; clearInterval(zaehler); if (rec.state !== 'inactive') rec.stop(); }
    rec.ondataavailable = (e) => { if (e.data && e.data.size) teile.push(e.data); };
    rec.onerror = (e) => { clearInterval(zaehler); strom.getTracks().forEach((x) => x.stop()); fertigNein(e.error || new Error('Aufnahme')); };
    rec.onstop = () => { clearInterval(zaehler); strom.getTracks().forEach((x) => x.stop()); fertigOk(new Blob(teile, { type: rec.mimeType || 'audio/webm' })); };
    rec.start();
    return { stoppen, fertig };
}
