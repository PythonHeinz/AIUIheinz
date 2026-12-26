/* tools/hoerspiel/mod/wach.js – Bildschirm wach halten, solange erzeugt wird; abgelehnt() meldet, wenn es nicht geht. Rückgabe: Sperre lösen. */
export function haltWach(abgelehnt) {
    let sperre = null, vorbei = false;
    const hole = () => {
        if (!navigator.wakeLock) { abgelehnt(); return; }
        navigator.wakeLock.request('screen').then((s) => { if (vorbei) s.release().catch(() => { }); else sperre = s; }, () => abgelehnt());
    };
    const zurueck = () => { if (!vorbei && document.visibilityState === 'visible') hole(); };     // beim App-Wechsel fällt die Sperre weg
    document.addEventListener('visibilitychange', zurueck);
    hole();
    return () => {
        vorbei = true;
        document.removeEventListener('visibilitychange', zurueck);
        if (sperre) sperre.release().catch(() => { });
    };
}
