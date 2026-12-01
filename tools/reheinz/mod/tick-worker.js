/* tools/reheinz/mod/tick-worker.js – Taktgeber im Web Worker (klassisches Worker-Skript, kein Modul).
 * Ein Zeitgeber im Hauptthread (`setInterval`) wird bei Last der Oberfläche und im Hintergrund gedrosselt; im Worker läuft er gleichmäßiger.
 * Nachrichten hinein: { cmd: 'start', ms } | { cmd: 'stop' }; hinaus: 'tick'. Er plant nichts selbst, der Scheduler in takt.js rechnet mit der Audiozeit. */
let id = null;
self.onmessage = (e) => {
    const d = e.data || {};
    if (id) { clearInterval(id); id = null; }
    if (d.cmd === 'start') id = setInterval(() => self.postMessage('tick'), d.ms || 25);
};
