/* tools/reheinz/mod/muster.js – Datenmodell von ReHeinz (Stufe 1): Muster mit sechs Drum-Spuren zu je 16 Schritten, Tempo, Kit.
 * ES module, Ebene 0 (importiert nichts), reine Logik ohne DOM und ohne Audio; läuft auch unter Node (Tests).
 * Das Muster ist klein (nur Parameter, keine Klänge): so wird es später als `.reheinz.json` gesichert (Stufe 4).
 *   leeresMuster()          -> neues Muster { v, bpm, kit, spuren: { kick: { an[16], vol, stumm, solo }, … } }
 *   bereinigen(m)           -> gültiges Muster aus beliebigem Eingang (Müll wird zu Standardwerten, nichts wirft)
 *   klemmeBpm(x)            -> Tempo im Bereich 60,0 bis 180,0, eine Nachkommastelle
 *   schrittSekunden(bpm)    -> Dauer eines Sechzehntels in Sekunden
 *   tapBpm(zeiten)          -> Tempo aus Tipp-Zeitpunkten (ms), null bei weniger als zwei Tipps; ein Abstand über 2 s beginnt neu
 *   hoerbar(m)              -> { spur: boolean } nach Stumm und Solo
 *   umschalten(m, spur, i)  -> setzt oder löscht einen Schritt; gibt den neuen Wert (0 oder 1) zurück */
export const SCHRITTE = 16;
export const BPM_MIN = 60;
export const BPM_MAX = 180;
export const BPM_STANDARD = 120;
export const SPUREN = ['kick', 'snare', 'hatc', 'hato', 'clap', 'rim'];
export const KITS = ['808', '909'];
export const VOL_STANDARD = 80;

export const klemmeBpm = (x) => {
    const n = Number(x);
    if (!Number.isFinite(n)) return BPM_STANDARD;
    return Math.round(Math.min(BPM_MAX, Math.max(BPM_MIN, n)) * 10) / 10;
};
export const schrittSekunden = (bpm) => 60 / klemmeBpm(bpm) / 4;

const leereSpur = () => ({ an: new Array(SCHRITTE).fill(0), vol: VOL_STANDARD, stumm: false, solo: false });

export function leeresMuster() {
    const spuren = {};
    SPUREN.forEach((n) => { spuren[n] = leereSpur(); });
    return { v: 1, bpm: BPM_STANDARD, kit: '808', spuren };
}

export function bereinigen(eingang) {
    const m = leeresMuster();
    if (!eingang || typeof eingang !== 'object') return m;
    m.bpm = klemmeBpm(eingang.bpm);
    m.kit = KITS.includes(eingang.kit) ? eingang.kit : '808';
    const sp = eingang.spuren && typeof eingang.spuren === 'object' ? eingang.spuren : {};
    SPUREN.forEach((n) => {
        const s = sp[n];
        if (!s || typeof s !== 'object') return;
        if (Array.isArray(s.an)) m.spuren[n].an = Array.from({ length: SCHRITTE }, (_, i) => (s.an[i] ? 1 : 0));
        const v = Number(s.vol);
        m.spuren[n].vol = Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : VOL_STANDARD;
        m.spuren[n].stumm = s.stumm === true;
        m.spuren[n].solo = s.solo === true;
    });
    return m;
}

export function tapBpm(zeiten) {
    if (!Array.isArray(zeiten)) return null;
    const z = zeiten.filter((x) => Number.isFinite(x));
    let start = 0;
    for (let i = 1; i < z.length; i++) if (z[i] - z[i - 1] > 2000) start = i;   // lange Pause: neue Messreihe
    const f = z.slice(start).slice(-5);
    if (f.length < 2) return null;
    const mittel = (f[f.length - 1] - f[0]) / (f.length - 1);
    if (!(mittel > 0)) return null;
    return klemmeBpm(60000 / mittel);
}

export function hoerbar(m) {
    const jemand = SPUREN.some((n) => m.spuren[n].solo);
    const r = {};
    SPUREN.forEach((n) => { const s = m.spuren[n]; r[n] = jemand ? s.solo : !s.stumm; });
    return r;
}

export function umschalten(m, spur, i) {
    const s = m.spuren[spur];
    if (!s || !(i >= 0 && i < SCHRITTE)) return 0;
    s.an[i] = s.an[i] ? 0 : 1;
    return s.an[i];
}
