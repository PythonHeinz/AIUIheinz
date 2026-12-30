/* tools/tonband/ui/aufnahme.js – Aufnahme über MediaRecorder; die letzte Aufnahme liegt in der eigenen Datenbank `tonband_audio`.
 * Der Name beginnt absichtlich nicht mit „heinz“: so nimmt lib/shared/sicherung.js die Stimme nicht in eine Sicherung auf. */
export const kannAufnehmen = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

/** Startet; { ende() -> Promise<Blob> , verwerfen() }. Das Mikrofon wird in jedem Fall wieder freigegeben. */
export async function starte() {
    const strom = await navigator.mediaDevices.getUserMedia({ audio: true });
    const frei = () => strom.getTracks().forEach((s) => s.stop());
    let mr;
    try { mr = new MediaRecorder(strom); mr.start(1000); } catch (e) { frei(); throw e; }
    const teile = [];
    mr.ondataavailable = (e) => { if (e.data.size) teile.push(e.data); };
    const fertig = new Promise((ok) => { mr.onstop = () => { frei(); ok(new Blob(teile, { type: mr.mimeType })); }; });
    const halt = () => { if (mr.state !== 'inactive') mr.stop(); frei(); };
    return { ende: () => { halt(); return fertig; }, verwerfen: halt };
}

function db() {
    return new Promise((ok, no) => {
        const r = indexedDB.open('tonband_audio', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('audio');
        r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
}
async function tu(art, fn) {
    const d = await db();
    try {
        return await new Promise((ok, no) => {
            const tx = d.transaction('audio', art), r = fn(tx.objectStore('audio'));
            tx.oncomplete = () => ok(r.result); tx.onerror = tx.onabort = () => no(tx.error);
        });
    } finally { d.close(); }
}
export const audioLesen = () => tu('readonly', (s) => s.get('letzte'));
export const audioSchreiben = (blob) => tu('readwrite', (s) => s.put(blob, 'letzte'));
export const audioLoeschen = () => tu('readwrite', (s) => s.delete('letzte'));
