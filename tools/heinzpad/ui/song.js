/* tools/heinzpad/ui/song.js – Ansicht „Song“: Arrangement-Raster (8 frei belegbare Spuren × bis 160 Takte, Zeitbasis 1 Beat = 4 Sechzehntel).
 * Blöcke sind Patterns (`p`) oder Audio-Clips (`klang`) an einer Taktposition (`S.set.arr`, Clip-Bibliothek `S.set.clips`). Die Pattern-Spuren spielt der Takt-Geber (klang.js, Song-Modus, mehrere Spuren gleichzeitig),
 * die Audio-Blöcke startet band.js taktgenau. Aufnahmen: 16-Bit-Mono-WAV in der Ablage, ab der Startmarke, Versatzausgleich automatisch; beim Abspielen werden nur belegte Clips dekodiert und danach freigegeben. */
import { S, K, SP, t, msg, sichern, latenzMs } from './state.js';
import { PATTERNS, ARR, BAND, patternBelegt, taktSekunden, blockLaenge, arrSetzen, arrBlockBei, arrFuellen, arrLaenge, arrSchritt, arrHoerbar, neuesArr } from '../mod/set.js';
import { wavVonInt16 } from '../mod/wav.js';
import * as B from '../mod/band.js';
import { patternName, patternWaehlen } from './muster.js';

const $ = (id) => document.getElementById(id);
let CB = 40, OFF = 0, zoom = 1;   // Breite einer Takt-Spalte in px; OFF = feste Spur-Kopfspalte (nur Hochformat)
const hoch = () => window.matchMedia('(orientation: portrait)').matches;
let spurFrage = { i: -1, zeit: 0 };
const offen = new Set();   // Spuren mit aufgeklappten Reglern (Hochformat)
let sel = [], multi = false, ablage = [], einfuegen = false;   // Mehrfachauswahl (sel), Zwischenablage (Kopieren/Einfügen)
let kette = false, dupOffen = false, pin = null, gew = null, clearZeit = 0, clipWegZeit = 0, arm = -1, rec = null, laeuft = false, raf = 0, endSchritte = 0;
const LEER = { schritte: 16, humanize: false, spuren: [] };

const arr = () => { if (!S.set.arr || !Array.isArray(S.set.arr.spuren)) S.set.arr = neuesArr(); return S.set.arr; };
const clips = () => { if (!Array.isArray(S.set.clips)) S.set.clips = []; return S.set.clips; };
const aktiv = () => (Number.isInteger(S.set.aktiv) ? S.set.aktiv : 0);
const vorlauf = () => { try { const v = localStorage.getItem('hp-vorlauf'); return v === null ? 2 : [0, 1, 2, 4].includes(+v) ? +v : 2; } catch (e) { return 2; } };
const bpm = () => S.set.bpm;
const bar = () => taktSekunden(bpm());
const bl = (b) => blockLaenge(b, bpm(), clips());
const laenge = () => arrLaenge(arr(), bpm(), clips());
const spurKlasse = (i) => 'hp-c' + (i % 4);
function zeit(sekunden) { const s = Math.round(sekunden); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
const nachSekunden = (takte) => takte * bar();

function infoText() {
    const n = laenge();
    return n ? t('soInfo', { n, z: zeit(nachSekunden(n)), s: arr().start + 1 }) : t('soLeerHinweis');
}
function gebrauchteKlaenge() { const s = new Set(); arr().spuren.forEach((sp) => sp.bloecke.forEach((b) => { if (b.klang) s.add(b.klang); })); return s; }

/* ---- Raster zeichnen ---- */
function raster() {
    CB = (hoch() ? 50 : 40) * zoom; OFF = hoch() ? 84 : 112;
    const a = arr(), n = Math.min(ARR.takte, Math.max(32, laenge() + 16)), pats = S.set.patterns, cl = clips();
    const links = $('so-spuren'), innen = $('so-innen'); links.textContent = ''; innen.textContent = ''; links.classList.toggle('offen-an', offen.size > 0 && !hoch()); innen.style.width = OFF + n * CB + 'px';
    const mk = (txt, cls, label) => { const x = document.createElement('button'); x.type = 'button'; x.className = cls; x.textContent = txt; x.setAttribute('aria-label', label); x.title = label; return x; };
    const kopfL = document.createElement('div'); kopfL.className = 'so-lk'; kopfL.textContent = t('soTakt'); links.appendChild(kopfL);
    const lineal = document.createElement('div'); lineal.className = 'so-lineal';
    for (let i = 0; i < n; i++) {
        const c = document.createElement('button'); c.type = 'button'; c.className = 'so-lz' + (i % 4 === 0 ? ' vier' : '') + (i === a.start ? ' start' : ''); c.style.left = OFF + i * CB + 'px'; c.dataset.takt = String(i);
        c.innerHTML = '<b>' + (i + 1) + '</b><small>' + (i % 4 === 0 ? zeit(nachSekunden(i)) : '') + '</small>'; c.setAttribute('aria-label', t('soStartAria', { n: i + 1 }));
        c.addEventListener('click', () => { if (rec || laeuft) return; a.start = i; sichern(); raster(); infoZeigen(); });
        lineal.appendChild(c);
    }
    if (OFF) { const ec = document.createElement('div'); ec.className = 'so-tag so-ecke'; ec.textContent = t('soTakt'); lineal.appendChild(ec); }
    innen.appendChild(lineal);
    const solo = a.spuren.some((x) => x.solo);
    a.spuren.forEach((sp, i) => {
        const kopf = document.createElement('div'); kopf.className = 'so-kopf2 ' + spurKlasse(i) + (sp.stumm || (solo && !sp.solo) ? ' stumm' : '') + (arm === i ? ' armiert' : '');
        const nm = document.createElement('button'); nm.type = 'button'; nm.className = 'so-name'; nm.textContent = sp.name; nm.setAttribute('aria-label', t('soUmbenennen'));
        nm.addEventListener('click', () => {
            const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 12; inp.value = sp.name; inp.className = 'so-name'; inp.setAttribute('aria-label', t('soUmbenennen'));
            const fertig = () => { sp.name = inp.value.trim().slice(0, 12) || 'TRACK ' + (i + 1); sichern(); raster(); };
            inp.addEventListener('blur', fertig); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
            nm.replaceWith(inp); inp.focus(); inp.select();
        });
        const mu = mk('M', 'so-m', t('muMute')); mu.setAttribute('aria-pressed', sp.stumm ? 'true' : 'false');
        mu.addEventListener('click', () => { sp.stumm = !sp.stumm; sichern(); mischen(); raster(); });
        const so = mk('S', 'so-s', t('soSolo')); so.setAttribute('aria-pressed', sp.solo ? 'true' : 'false');
        so.addEventListener('click', () => { sp.solo = !sp.solo; sichern(); mischen(); raster(); });
        const r1 = document.createElement('div'); r1.className = 'so-r1'; r1.append(nm, mu, so);
        const rc = mk('●', 'so-r', t('soArm')); rc.setAttribute('aria-pressed', arm === i ? 'true' : 'false');
        rc.addEventListener('click', () => { if (rec) return; if (sp.sperre) { msg(t('soGesperrt', { n: i + 1 }), 'warn'); return; } arm = arm === i ? -1 : i; raster(); knoepfe(); });
        const vo = document.createElement('input'); vo.type = 'range'; vo.min = '0'; vo.max = '100'; vo.value = String(Math.round(sp.vol * 100)); vo.className = 'so-pegel'; vo.setAttribute('aria-label', t('soPegel')); vo.title = t('soPegel');
        vo.addEventListener('input', () => { sp.vol = +vo.value / 100; mischen(); }); vo.addEventListener('change', () => sichern());
        const fad = document.createElement('div'); fad.className = 'so-fader'; const mess = document.createElement('i'); mess.className = 'so-meter'; fad.append(mess, vo);
        const r2 = document.createElement('div'); r2.className = 'so-r2'; const me = mk('\u22EF', 'so-mehr', t('soMehr')); me.setAttribute('aria-expanded', offen.has(i) ? 'true' : 'false'); me.addEventListener('click', () => { if (offen.has(i)) offen.delete(i); else { offen.clear(); offen.add(i); } raster(); }); r2.append(rc, fad, me);
        // Mischpult (Hochformat): Schleife/1×, Sperre, Pan und Filter
        const lp = mk(sp.schleife ? '\u{1F501} Loop' : '1\u00D7', 'so-lp', t('soSchleife')); lp.setAttribute('aria-pressed', sp.schleife ? 'true' : 'false');
        lp.addEventListener('click', () => { sp.schleife = !sp.schleife; sichern(); raster(); });
        const lk = mk(sp.sperre ? '\u{1F512}' : '\u{1F513}', 'so-l', t('soSperre')); lk.setAttribute('aria-pressed', sp.sperre ? 'true' : 'false');
        lk.addEventListener('click', () => { sp.sperre = !sp.sperre; if (sp.sperre && arm === i) arm = -1; sichern(); raster(); knoepfe(); });
        const reg = (cls, label, min, max, wert, set) => {
            const w = document.createElement('label'); w.className = 'so-reg'; const sm = document.createElement('small'); sm.textContent = label;
            const x = document.createElement('input'); x.type = 'range'; x.min = String(min); x.max = String(max); x.value = String(Math.round(wert * 100)); x.className = cls; x.setAttribute('aria-label', label);
            x.addEventListener('input', () => { set(+x.value / 100); mischen(); }); x.addEventListener('change', () => sichern()); w.append(sm, x); return w;
        };
        const wg = mk('\u{1F5D1}', 'so-weg', t('soSpurL'));   // Spur leeren: alle Blöcke dieser Spur entfernen (zweimal tippen)
        wg.addEventListener('click', () => {
            if (sp.sperre) { msg(t('soGesperrt', { n: i + 1 }), 'warn'); return; } if (!sp.bloecke.length) { msg(t('soSpurLLeer', { n: i + 1 }), ''); return; }
            if (spurFrage.i !== i || Date.now() - spurFrage.zeit > 4000) { spurFrage = { i, zeit: Date.now() }; msg(t('soSpurLFrage', { n: i + 1, b: sp.bloecke.length }), 'warn'); return; }
            spurFrage = { i: -1, zeit: 0 }; sp.bloecke = []; sel = sel.filter((q) => q.spur !== i); gew = sel.length ? sel[sel.length - 1] : null; sichern(); mischen(); zeichnen(); msg(t('soSpurLOk', { n: i + 1 }), '');
        });
        const ex = document.createElement('div'); ex.className = 'so-extra'; ex.append(lp, lk, wg, reg('so-pan', t('soPan'), -100, 100, sp.pan, (v) => { sp.pan = v; }), reg('so-filter', t('soFilter'), 0, 100, sp.filter, (v) => { sp.filter = v; }));
        kopf.classList.toggle('offen', offen.has(i)); kopf.append(r1, r2, ex); links.appendChild(kopf);
        const z = document.createElement('div'); z.className = 'so-zeile ' + spurKlasse(i) + (sp.stumm || (solo && !sp.solo) ? ' stumm' : ''); z.dataset.spur = String(i); z.classList.toggle('offen', offen.has(i));
        if (OFF) {
            const tg = document.createElement('div'); tg.className = 'so-tag'; const tn = document.createElement('b'); tn.textContent = sp.name.replace(/^TRACK /, 'TRK ');
            if (!hoch()) { tn.className = 'so-tn'; tn.setAttribute('role', 'button'); tn.addEventListener('click', (e) => { e.stopPropagation(); const w = offen.has(i); offen.clear(); if (!w) offen.add(i); raster(); }); } tg.appendChild(tn);
            const tm = mk('M', 'so-tm', t('muMute')); tm.setAttribute('aria-pressed', sp.stumm ? 'true' : 'false'); tm.addEventListener('click', (e) => { e.stopPropagation(); sp.stumm = !sp.stumm; sichern(); mischen(); raster(); });
            const ts = mk('S', 'so-ts', t('soSolo')); ts.setAttribute('aria-pressed', sp.solo ? 'true' : 'false'); ts.addEventListener('click', (e) => { e.stopPropagation(); sp.solo = !sp.solo; sichern(); mischen(); raster(); });
            tg.append(tm, ts);
            if (!hoch()) { const tr = mk('\u25CF', 'so-tr', t('soArm')); tr.setAttribute('aria-pressed', arm === i ? 'true' : 'false'); tr.addEventListener('click', (e) => { e.stopPropagation(); rc.click(); }); tg.appendChild(tr); }
            z.appendChild(tg);
        }
        sp.bloecke.forEach((b) => {
            const len = bl(b), d = document.createElement('div'); d.className = 'so-blk' + (b.klang ? ' audio' : ''); d.style.left = OFF + b.ab * CB + 1 + 'px'; d.style.width = len * CB - 2 + 'px';
            const c = b.klang ? cl.find((x) => x.klang === b.klang) : null;
            d.classList.toggle('gew', sel.some((q) => q.spur === i && q.ab === b.ab)); d.textContent = b.klang ? (c ? c.name : '?') : patternName(b.p); d.classList.toggle('leer', !b.klang && !patternBelegt(pats[b.p])); z.appendChild(d);
        });
        z.addEventListener('click', (e) => { if (performance.now() - langZeit < 600) { langZeit = -1e9; return; } if (bewegt()) return; const x = e.clientX - z.getBoundingClientRect().left - OFF; if (x < 0) return; platzieren(i, Math.floor(x / CB)); });
        innen.appendChild(z);
    });
    const kopf = document.createElement('div'); kopf.id = 'so-kopf'; kopf.className = 'so-kopf'; kopf.hidden = true; innen.appendChild(kopf);
    const m = $('so-matrix'); links.style.height = ''; void m;
}
let tipp = null;   // Fingerbewegung seit dem Aufsetzen: ein Wisch zum Scrollen darf nichts setzen
function bewegt() {
    if (!tipp) return false; const m = $('so-matrix'), sc = $('song');
    return Math.abs(tipp.dx) > 8 || Math.abs(tipp.dy) > 8 || Math.abs(m.scrollLeft - tipp.sl) > 2 || Math.abs(sc.scrollTop - tipp.st) > 2 || performance.now() - tipp.t > 700;
}
function tippenAnbinden() {
    const m = $('so-matrix'), sc = $('song');
    m.addEventListener('pointerdown', (e) => { tipp = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, sl: m.scrollLeft, st: sc.scrollTop, t: performance.now() }; });
    m.addEventListener('pointermove', (e) => { if (tipp) { tipp.dx = e.clientX - tipp.x; tipp.dy = e.clientY - tipp.y; } });
    m.addEventListener('pointercancel', () => { tipp = { x: 0, y: 0, dx: 99, dy: 99, sl: 0, st: 0, t: 0 }; });
    // Lange drücken auf einen Block: auswählen und das Block-Menü (◀ ▶ VERSCHIEBEN, DUPLIZIEREN, ENTFERNEN) zeigen
    let lt = null;
    m.addEventListener('pointerdown', (e) => {
        clearTimeout(lt); const q = blockAn(e); if (!q || rec || laeuft || (e.pointerType === 'mouse' && e.button > 0)) return; const { spur, ab } = q;
        lt = setTimeout(() => { if (bewegt() && performance.now() - tipp.t <= 700) return; langZeit = performance.now(); sel = [{ spur, ab }]; gew = sel[0]; raster(); klonLeiste(); blockInfo(); }, 500);
    });
    ['pointerup', 'pointercancel', 'pointermove'].forEach((n) => m.addEventListener(n, () => { if (n !== 'pointermove' || (tipp && (Math.abs(tipp.dx) > 8 || Math.abs(tipp.dy) > 8))) clearTimeout(lt); }));
    // Doppeltippen auf einen Block: Pattern im Sequencer bzw. Clip im Werk-Editor öffnen
    let letzter = { t: 0, spur: -1, ab: -1 };
    m.addEventListener('click', (e) => {
        const q = blockAn(e); if (!q || rec || laeuft) return; const { spur, ab } = q, jetzt = performance.now();
        if (jetzt - letzter.t < 380 && letzter.spur === spur && letzter.ab === ab) { letzter.t = 0; blockOeffnen(spur, ab); } else letzter = { t: jetzt, spur, ab };
    });
    // Zwei-Finger-Zoom (Berührung); die Tasten − / + und Strg+Mausrad ergänzen es
    let pinch = null; const dist = (ts) => Math.hypot(ts[0].clientX - ts[1].clientX, ts[0].clientY - ts[1].clientY);
    m.addEventListener('touchstart', (e) => { if (e.touches.length === 2) pinch = { d: dist(e.touches), z: zoom }; }, { passive: true });
    m.addEventListener('touchmove', (e) => { if (pinch && e.touches.length === 2) { e.preventDefault(); zoomSetzen(pinch.z * dist(e.touches) / pinch.d, true); } }, { passive: false });
    m.addEventListener('touchend', () => { if (pinch) { pinch = null; langZeit = performance.now(); } });
    m.addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); zoomSetzen(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); } }, { passive: false });
}
let langZeit = -1e9;
function blockAn(e) {   // Block unter dem Finger (Zeile + Takt) oder null
    const z = e.target.closest && e.target.closest('.so-zeile'); if (!z) return null; const x = e.clientX - z.getBoundingClientRect().left - OFF; if (x < 0) return null;
    const spur = +z.dataset.spur, sp = arr().spuren[spur], i = sp ? arrBlockBei(sp, Math.floor(x / CB), bpm(), clips()) : -1; return i >= 0 ? { spur, ab: sp.bloecke[i].ab } : null;
}
function zoomSetzen(z, fein) {
    const neu = Math.max(0.5, Math.min(3, Math.round(z * (fein ? 20 : 4)) / (fein ? 20 : 4))); if (neu === zoom) return;
    const m = $('so-matrix'), mitte = (m.scrollLeft + m.clientWidth / 2 - OFF) / CB; zoom = neu; raster(); klonLeiste(); m.scrollLeft = Math.max(0, OFF + mitte * CB - m.clientWidth / 2);
    $('so-zoom-wert').textContent = Math.round(zoom * 100) + '%';
}
function blockInfo() {   // Was steckt im gewählten Block? (z. B. warum P01 stumm bleibt)
    const g = gewaehlt(); if (!g) return;
    if (g.b.klang) { const c = clips().find((x) => x.klang === g.b.klang); msg(t('soBlkClip', { n: c ? c.name : '?', b: g.b.ab + 1, l: bl(g.b) }), ''); return; }
    const m = S.set.patterns[g.b.p]; if (!m) return; let schlaege = 0, ohne = 0, stumm = 0;
    m.spuren.forEach((sp) => { const h = (sp.an || []).slice(0, m.schritte).filter(Boolean).length; if (!h) return; schlaege += h; if (sp.stumm) stumm++; const pd = S.set.pads[String(sp.pad)]; if (!(pd && pd.klang)) ohne++; });
    msg(t('soBlkPat', { p: patternName(g.b.p), b: g.b.ab + 1, h: schlaege }) + (ohne ? ' ' + t('soBlkOhne', { n: ohne }) : '') + (stumm ? ' ' + t('soBlkStumm', { n: stumm }) : '') + (!schlaege ? ' ' + t('soBlkLeer') : ''), ohne || stumm || !schlaege ? 'warn' : '');
}
function blockOeffnen(spur, ab) {
    const b = arr().spuren[spur].bloecke.find((x) => x.ab === ab); if (!b) return;
    if (b.p !== undefined) document.dispatchEvent(new CustomEvent('hp-pattern-oeffnen', { detail: { p: b.p } }));
    else if (b.klang) { pin = { klang: b.klang }; zeichnen(); $('so-werk-auf').click(); }
}
function blockSchieben(d) {
    const g = gewaehlt(); if (!g || sel.length !== 1 || rec || laeuft) return; if (g.sp.sperre) { msg(t('soGesperrt', { n: gew.spur + 1 }), 'warn'); return; }
    const alt = g.sp.bloecke.slice(), neu = Object.assign({}, g.b, { ab: g.b.ab + d });
    g.sp.bloecke = g.sp.bloecke.filter((x) => x !== g.b);
    if (!arrSetzen(g.sp, neu, bpm(), clips())) { g.sp.bloecke = alt; msg(t('soPasstNicht'), 'warn'); return; }
    gew = sel[0] = { spur: gew.spur, ab: neu.ab }; sichern(); zeichnen(); msg(t('soVerschoben', { b: neu.ab + 1 }), '');
    const m = $('so-matrix'), x = OFF + neu.ab * CB; if (x < m.scrollLeft + OFF || x > m.scrollLeft + m.clientWidth - 2 * CB) m.scrollLeft = Math.max(0, x - OFF - CB);
}
function auswaehlen(spur, ab, zusatz) {
    const i = sel.findIndex((q) => q.spur === spur && q.ab === ab);
    if (zusatz) { if (i >= 0) sel.splice(i, 1); else sel.push({ spur, ab }); } else sel = i >= 0 && sel.length === 1 ? [] : [{ spur, ab }];
    gew = sel.length ? sel[sel.length - 1] : null;
}
function einfuegenBei(spur, takt) {   // Zwischenablage ab `takt` einfügen (Abstände bleiben, die Spur verschiebt sich mit der angetippten Zeile)
    if (!ablage.length) return; const a = arr(), a0 = Math.min(...ablage.map((b) => b.ab)), s0 = Math.min(...ablage.map((b) => b.spur)); let n = 0, neu = [];
    ablage.forEach((b) => {
        let sz = b.spur + (spur - s0); const klang = b.klang !== undefined; if (sz < 0 || sz >= a.spuren.length || (klang && sz === 0) || (!klang && sz !== 0)) sz = b.spur;
        const sp = a.spuren[sz]; if (sp.sperre) return;
        const blk = Object.assign({}, b.blk, { ab: takt + (b.ab - a0) }); delete blk.spur;
        if (arrSetzen(sp, blk, bpm(), clips())) { n++; neu.push({ spur: sz, ab: blk.ab }); }
    });
    if (!n) { msg(t('soPasstNicht'), 'warn'); return; }
    sel = neu; gew = sel[sel.length - 1]; einfuegen = false; sichern(); zeichnen(); msg(t('soEingefuegt', { n }), '');
}
function platzieren(spur, takt) {
    if (rec || laeuft) return; const a = arr(), sp = a.spuren[spur];
    const bi = arrBlockBei(sp, takt, bpm(), clips());
    if (einfuegen && ablage.length) { einfuegenBei(spur, takt); return; }
    if (bi >= 0) { const b = sp.bloecke[bi]; auswaehlen(spur, b.ab, multi); raster(); klonLeiste(); return; }   // Block antippen = auswählen (Mehrfach: dazu-/abwählen)
    if (sp.sperre) { msg(t('soGesperrt', { n: spur + 1 }), 'warn'); return; }
    if (!pin) { msg(t('soWaehle'), 'warn'); return; }
    if (spur === 0 && pin.klang) { msg(t('soNurPattern'), 'warn'); return; }
    if (spur > 0 && pin.p !== undefined) { msg(t('soNurClip'), 'warn'); return; }
    let block;
    if (pin.p !== undefined) { const m = S.set.patterns[pin.p]; block = { ab: takt, len: Math.max(1, Math.ceil(m.schritte / 16)), p: pin.p }; }
    else block = { ab: takt, len: 1, klang: pin.klang };
    if (!arrSetzen(sp, block, bpm(), clips())) { msg(t('soPasstNicht'), 'warn'); return; }
    sel = [{ spur, ab: takt }]; gew = sel[0]; sichern(); zeichnen();
}
function gewaehlt() { if (!gew) return null; const sp = arr().spuren[gew.spur], b = sp && sp.bloecke.find((x) => x.ab === gew.ab); return b ? { sp, b } : null; }
function klonLeiste() {
    const a = arr(); sel = sel.filter((q) => a.spuren[q.spur] && a.spuren[q.spur].bloecke.some((b) => b.ab === q.ab)); gew = sel.length ? sel[sel.length - 1] : null;
    const g = gewaehlt(); $('so-klon').hidden = !g; $('so-dup').hidden = !g || !dupOffen || sel.length !== 1; $('so-dup-an').classList.toggle('on', dupOffen); $('so-dup-an').setAttribute('aria-pressed', dupOffen ? 'true' : 'false'); $('so-dup-an').disabled = sel.length !== 1;
    $('so-kette').classList.toggle('on', kette); $('so-kette').setAttribute('aria-pressed', kette ? 'true' : 'false'); ketteInfo();
    $('so-multi').classList.toggle('on', multi); $('so-multi').setAttribute('aria-pressed', multi ? 'true' : 'false');
    $('so-kopieren').disabled = !sel.length; $('so-einfuegen').disabled = !ablage.length; $('so-einfuegen').classList.toggle('on', einfuegen); $('so-einfuegen').setAttribute('aria-pressed', einfuegen ? 'true' : 'false');
    $('so-sel-info').textContent = einfuegen ? t('soEinfuegenHinweis', { n: ablage.length }) : sel.length > 1 ? t('soAuswahlN', { n: sel.length }) : multi ? t('soMultiHinweis') : '';
    if (!g) return;
    const eins = sel.length === 1; $('so-klon-go').disabled = $('so-klon-ende').disabled = $('so-klon-n').disabled = $('so-links').disabled = $('so-rechts').disabled = !eins;
    $('so-klon-info').textContent = eins ? t('soKlonInfo', { n: bl(g.b), b: g.b.ab + 1 }) : t('soAuswahlN', { n: sel.length }); $('so-klon-go').textContent = t('soKlon', { n: Math.max(1, +$('so-klon-n').value || 1) });
}
function ketteInfo() {   // Spur 1 als lesbare Kette: P01×2 → P02 → P03
    const a = arr(); if (!a) return; const teile = [];
    a.spuren[0].bloecke.filter((b) => b.p !== undefined).forEach((b) => { const l = teile[teile.length - 1]; if (l && l.p === b.p) l.n++; else teile.push({ p: b.p, n: 1 }); });
    $('so-kette-info').textContent = teile.length ? t('soKetteInfo') + ' ' + teile.map((x) => patternName(x.p) + (x.n > 1 ? '\u00D7' + x.n : '')).join(' \u2192 ') : (kette ? t('soKetteHinweis') : '');
}
function anhaengen(p) {   // Pattern ans Ende der Kette (Spur 1) setzen
    const a = arr(), sp = a.spuren[0]; if (sp.sperre) { msg(t('soGesperrt', { n: 1 }), 'warn'); return; }
    const m = S.set.patterns[p], ab = sp.bloecke.reduce((e, b) => Math.max(e, b.ab + bl(b)), 0);
    if (!arrSetzen(sp, { ab, len: Math.max(1, Math.ceil(m.schritte / 16)), p }, bpm(), clips())) { msg(t('soPasstNicht'), 'warn'); return; }
    sel = [{ spur: 0, ab }]; gew = sel[0]; sichern(); msg(t('soKetteOk', { p: patternName(p), b: ab + 1 }), '');
}
function klonen(bis) {   // gewählten Block lückenlos wiederholen: `n` Blöcke insgesamt oder bis Takt `bis`
    const g = gewaehlt(); if (!g) return; if (g.sp.sperre) { msg(t('soGesperrt', { n: gew.spur + 1 }), 'warn'); return; }
    const len = bl(g.b), n = bis === undefined ? Math.max(1, Math.min(ARR.takte, Math.round(+$('so-klon-n').value || 1))) : 0;
    let ende = bis === undefined ? g.b.ab + len * n : bis; if (!(ende > g.b.ab + len)) ende = g.b.ab + len * 4;
    const k = arrFuellen(g.sp, g.b, ende, bpm(), clips()); if (!k) msg(t('soPasstNicht'), 'warn');
    sichern(); zeichnen();
}

function palette() {
    const pal = $('so-pal'); pal.textContent = ''; const pats = S.set.patterns, cl = clips();
    const kopfz = (k) => { const h = document.createElement('div'); h.className = 'so-grp'; h.textContent = t(k); pal.appendChild(h); }; kopfz('soGrpPat');
    for (let i = 0; i < PATTERNS; i++) {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = patternName(i);
        b.className = 'so-chip so-p' + (pin && pin.p === i ? ' on' : '') + (patternBelegt(pats[i]) ? ' belegt' : ''); b.setAttribute('aria-pressed', pin && pin.p === i ? 'true' : 'false'); b.setAttribute('aria-label', t('soPatAria', { p: patternName(i) }));
        b.addEventListener('click', () => { pin = { p: i }; patternWaehlen(i); if (kette && !K.songLaeuft()) anhaengen(i); zeichnen(); });
        pal.appendChild(b);
    }
    kopfz('soGrpClips'); if (!cl.length) { const h = document.createElement('small'); h.className = 'so-grp-leer'; h.textContent = t('soGrpLeer'); pal.appendChild(h); }
    cl.forEach((c) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'so-chip so-cl' + (c.ki ? ' ki' : '') + (pin && pin.klang === c.klang ? ' on' : '');
        b.textContent = (c.ki ? '✨ ' : '') + c.name + ' · ' + zeit(c.dauer); b.setAttribute('aria-pressed', pin && pin.klang === c.klang ? 'true' : 'false');
        b.addEventListener('click', () => { pin = { klang: c.klang }; zeichnen(); });
        pal.appendChild(b);
    });
}
function knoepfe() {
    const a = arr(), spielt = K.songLaeuft() || !!rec, bereit = laenge() > 0 || arm >= 0;
    $('so-play').disabled = !bereit && !spielt;
    $('so-play').textContent = spielt ? '■ ' + t(rec ? 'soStopRec' : 'soStop') : arm >= 0 ? '● ' + t('soRecSpur', { n: arm + 1, t: a.start + 1 }) : '▶ ' + t('soPlay', { t: a.start + 1 });
    $('so-play').classList.toggle('lauf', spielt); $('so-play').classList.toggle('aufnahme', !spielt && arm >= 0);
    $('so-leeren').disabled = !laenge();
    const c = pin && pin.klang ? clips().find((x) => x.klang === pin.klang) : null; $('so-clipweg').disabled = !c || spielt; $('so-werk-auf').disabled = !c || spielt;
    const mb = clips().reduce((s, x) => s + x.dauer * 44100 * 2 / 1048576, 0);
    $('so-band-info').textContent = t('soBandInfo', { n: clips().length, mb: Math.round(mb * 10) / 10, m: BAND.maxSekunden / 60 });
}
function infoZeigen() { $('so-info').textContent = infoText(); knoepfe(); }

/** Der in der Palette gewählte Clip (oder null) – die Workbench arbeitet darauf. */
export function aktuellerClip() { return pin && pin.klang ? clips().find((x) => x.klang === pin.klang) || null : null; }

export function zeichnen() {
    if (!S.set) return;
    if (!pin) pin = { p: aktiv() };
    raster(); palette(); infoZeigen(); klonLeiste(); document.dispatchEvent(new Event('hp-song-gezeichnet'));
}

function mischen() {
    const a = arr();
    a.spuren.forEach((sp, i) => { if (K.kontext()) K.spurKetteSetzen(i, { pegel: arrHoerbar(a, sp) ? sp.vol : 0, pan: sp.pan, filter: sp.filter }); });
    document.querySelectorAll('#so-spuren .so-kopf2').forEach((k, i) => k.classList.toggle('stumm', !arrHoerbar(a, a.spuren[i])));
}

/* ---- Abspielen und Aufnehmen ---- */
function kopfLoop(start) {
    cancelAnimationFrame(raf);
    const lauf1 = () => {
        const kopf = $('so-kopf'), p = K.position(), b = K.musterBeginn();
        if (!laeuft) { if (kopf) kopf.hidden = true; document.querySelectorAll('#so-spuren .so-meter').forEach((m) => { m.style.width = '0'; }); return; }
        document.querySelectorAll('#so-spuren .so-meter').forEach((m, i) => { m.style.width = Math.round(K.spurPegel(i) * 100) + '%'; });
        if (kopf && !$('song').hidden && p !== null && b !== null) {
            const takte = start + Math.max(-1, (p - b) / 16);
            if (takte >= start) {
                kopf.hidden = false; kopf.style.left = Math.round(OFF + takte * CB) + 'px'; kopf.style.height = $('so-innen').offsetHeight + 'px';
                const m = $('so-matrix'), x = OFF + takte * CB; if (x < m.scrollLeft || x > m.scrollLeft + m.clientWidth - 30) m.scrollLeft = Math.max(0, x - 40);
                if (rec) $('so-info').textContent = t('soRecLaeuft', { n: rec.i + 1, s: Math.round(nachSekunden(takte - start)) });
            } else { kopf.hidden = true; if (rec) $('so-info').textContent = t('soEinzaehlen', { s: Math.ceil(-(takte - start) * bar()) }); }
        }
        raf = requestAnimationFrame(lauf1);
    };
    raf = requestAnimationFrame(lauf1);
}
function ablauf(idx) {
    if (idx < 0 && !rec && laeuft) { B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf); if (!$('song').hidden) { const k = $('so-kopf'); if (k) k.hidden = true; infoZeigen(); } }
    else if (idx < 0 && !$('song').hidden) knoepfe();
}

async function speichern(i, r) {
    const a = arr(), sp = a.spuren[i], cl = clips();
    if (cl.length >= ARR.clips) throw new Error('VOLL');
    const name = sp.name.slice(0, 24), blob = new Blob([wavVonInt16(r.daten, r.rate)], { type: 'audio/wav' });
    const meta = { name, art: 'aufnahme', ki: false, dauer: r.dauer, rate: r.rate, kanaele: 1 };
    const id = await SP.klangLegen(blob, meta); S.klaenge.set(id, Object.assign({ id, kosten: null }, meta));
    cl.push({ klang: id, name, dauer: Math.round(r.dauer * 100) / 100, ki: false, peaks: B.spitzen(r.daten, BAND.peaks) });
    if (!arrSetzen(sp, { ab: a.start, len: 1, klang: id }, bpm(), cl)) msg(t('soPasstNicht'), 'warn');
    pin = { klang: id }; sichern();
}
async function stoppen() {
    const war = rec; rec = null; K.musterStopp(); B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf);   // rec sofort leeren: sonst speichert der fertig-Hörer ein zweites Mal
    if (war) {
        war.r.stopp(); msg(t('soSpeichert'), '');
        try { const r = await war.r.fertig; await speichern(war.i, r); msg(t('soGespeichert', { n: war.i + 1, s: Math.round(r.dauer) }), ''); }
        catch (e) { const c = e && e.message; if (c !== 'ABBRUCH') msg(t(['MIC', 'LEISE', 'TAKT', 'KURZ', 'VOLL'].includes(c) ? 'soFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn'); }
        arm = -1;
    }
    zeichnen();
}
async function spielen() {
    if (K.songLaeuft() || rec) { await stoppen(); return; }
    const a = arr(); if (!laenge() && arm < 0) { msg(t('soLeerHinweis'), 'warn'); return; }
    await K.starten(); document.dispatchEvent(new Event('hp-song-start'));   // Beat, Looper-Spuren und Pad-Schleifen aus: im Song klingt nur der Song
    K.setzeTakt({ bpm: S.set.bpm, quant: S.set.quant, raster: S.set.raster, klick: S.set.klick });
    let strom = null;
    try {
        if (arm >= 0) strom = await B.mikro();
        msg(t('soLaedt'), ''); await B.laden(gebrauchteKlaenge(), SP.klangHolen); msg('', '');
        endSchritte = laenge() * 16;
        const st = K.songStarten(arm >= 0 ? vorlauf() : 0); if (!st) return;
        mischen(); B.abspielen(a, clips(), bpm(), a.start, st.zeit, arm, laenge()); laeuft = true;
        if (arm >= 0) { rec = { i: arm, r: B.aufnehmen({ strom, zeit: st.zeit, latenzMs: latenzMs(), maxSek: BAND.maxSekunden }) }; strom = null; rec.r.fertig.catch(() => {}); }
        zeichnen(); kopfLoop(a.start);
        if (rec) rec.r.fertig.then(() => { if (rec) stoppen(); }, () => { if (rec) stoppen(); });   // Höchstlänge erreicht oder Fehler: Song anhalten und sichern
    } catch (e) {
        if (strom) strom.getTracks().forEach((x) => x.stop());
        K.musterStopp(); B.stopp(); K.musterPegel(1); laeuft = false; rec = null; msg('', '');
        const c = e && e.message; msg(t(['MIC', 'TAKT'].includes(c) ? 'soFehler_' + c : 'aufnahmeFehler', { e: c || 'error' }), 'warn'); zeichnen();
    }
}
export function stoppAlles() { if (rec) { stoppen(); return; } B.stopp(); K.musterPegel(1); laeuft = false; cancelAnimationFrame(raf); }

/** Brücke vom Looper: legt einen Clip in die Bibliothek und, wenn eine Spur ganz frei ist, an die Startmarke dieser Spur. Gibt { spur (1..8 oder 0), takt } zurück oder null (Bibliothek voll). */
export async function clipUebernehmen({ daten, rate, name, ki = false }) {
    const cl = clips(); if (cl.length >= ARR.clips) { msg(t('soClipsVoll'), 'warn'); return null; }
    const dauer = daten.length / rate, int16 = new Int16Array(daten.length); for (let i = 0; i < daten.length; i++) int16[i] = Math.max(-32768, Math.min(32767, Math.round(daten[i] * 32767)));
    const nm = String(name || 'CLIP').slice(0, 24), blob = new Blob([wavVonInt16(int16, rate)], { type: 'audio/wav' }), meta = { name: nm, art: ki ? 'erzeugt' : 'aufnahme', ki, dauer, rate, kanaele: 1 };
    const id = await SP.klangLegen(blob, meta); S.klaenge.set(id, Object.assign({ id, kosten: null }, meta));
    cl.push({ klang: id, name: nm, dauer: Math.round(dauer * 100) / 100, ki, peaks: B.spitzen(daten, BAND.peaks) }); pin = { klang: id };
    const a = arr(), i = a.spuren.findIndex((x, k) => k > 0 && !x.sperre && !x.bloecke.length); let spur = 0;   // Clips nur auf Spur 2–8
    if (i >= 0 && arrSetzen(a.spuren[i], { ab: a.start, len: 1, klang: id }, bpm(), cl)) spur = i + 1;
    let beat = null;   // der Sequencer-Beat gehört zum Song: leere Spur 1 bekommt das aktive Pattern über die Länge des Clips
    const pn = aktiv(), pm = S.set.patterns && S.set.patterns[pn], s1 = a.spuren[0];
    if (spur && pm && patternBelegt(pm) && s1 && !s1.sperre && !s1.bloecke.length) {
        const L = Math.max(1, Math.ceil(pm.schritte / 16)), clipTakte = Math.max(1, Math.ceil(dauer / bar() - 1e-6)), blk = { ab: a.start, len: L, p: pn };
        if (arrSetzen(s1, blk, bpm(), cl)) { arrFuellen(s1, blk, a.start + Math.ceil(clipTakte / L) * L, bpm(), cl); beat = patternName(pn); }
    }
    sichern(); if (!$('song').hidden) zeichnen();
    return { spur, takt: a.start + 1, beat };
}

export function init() {
    window.matchMedia('(orientation: portrait)').addEventListener('change', () => { if (!$('song').hidden) zeichnen(); });
    K.setzeSong((rel) => {
        const a = arr(), abs = rel + a.start * 16;
        if (!rec && abs >= endSchritte) return null;
        const liste = arrSchritt(a, S.set.patterns, abs, bpm(), clips()).filter((x) => !(rec && x.spur === rec.i)); return { liste: liste.length ? liste : [{ muster: LEER, idx: 0, vol: 1 }], pos: abs };
    });
    K.beiSchritt(ablauf);
    $('so-klon-minus').addEventListener('click', () => { $('so-klon-n').value = String(Math.max(1, (+$('so-klon-n').value || 1) - 1)); klonLeiste(); });
    $('so-klon-plus').addEventListener('click', () => { $('so-klon-n').value = String(Math.min(ARR.takte, (+$('so-klon-n').value || 1) + 1)); klonLeiste(); });
    $('so-klon-n').addEventListener('input', klonLeiste);
    tippenAnbinden();
    $('so-links').addEventListener('click', () => blockSchieben(-1)); $('so-rechts').addEventListener('click', () => blockSchieben(1));
    $('so-zoom-minus').addEventListener('click', () => zoomSetzen(zoom / 1.25)); $('so-zoom-plus').addEventListener('click', () => zoomSetzen(zoom * 1.25)); $('so-zoom-wert').addEventListener('click', () => zoomSetzen(1));
    $('so-multi').addEventListener('click', () => { multi = !multi; if (!multi && sel.length > 1) { sel = sel.slice(-1); gew = sel[0]; raster(); } klonLeiste(); });
    $('so-kopieren').addEventListener('click', () => {
        const a = arr(); ablage = sel.map((q) => { const b = a.spuren[q.spur].bloecke.find((x) => x.ab === q.ab); return b ? { spur: q.spur, ab: b.ab, klang: b.klang, blk: JSON.parse(JSON.stringify(b)) } : null; }).filter(Boolean);
        einfuegen = false; msg(t('soKopiert', { n: ablage.length }), ''); klonLeiste();
    });
    $('so-einfuegen').addEventListener('click', () => { if (!ablage.length) return; einfuegen = !einfuegen; if (einfuegen) msg(t('soEinfuegenHinweis', { n: ablage.length }), ''); klonLeiste(); });
    $('so-kette').addEventListener('click', () => { kette = !kette; klonLeiste(); });
    $('so-dup-an').addEventListener('click', () => { dupOffen = !dupOffen; klonLeiste(); });
    $('so-klon-go').addEventListener('click', () => klonen());
    $('so-klon-ende').addEventListener('click', () => {   // bis zum Ende der übrigen Spuren (mindestens 4 Wiederholungen)
        const a = arr(); let anderes = 0; a.spuren.forEach((x, i) => { if (!gew || i !== gew.spur) x.bloecke.forEach((b) => { anderes = Math.max(anderes, b.ab + bl(b)); }); }); klonen(anderes);
    });
    $('so-blkweg').addEventListener('click', () => {
        if (!sel.length) return; const a = arr(); let gesperrt = 0;
        sel.forEach((q) => { const sp = a.spuren[q.spur]; if (!sp) return; if (sp.sperre) { gesperrt++; return; } sp.bloecke = sp.bloecke.filter((x) => x.ab !== q.ab); });
        sel = []; gew = null; if (gesperrt) msg(t('soGesperrt', { n: gesperrt }), 'warn'); sichern(); zeichnen();
    });
    document.addEventListener('hp-pattern-in-song', (e) => {   // Brücke aus dem Sequencer: Pattern als Block an die Startmarke der ersten freien Spur
        const a = arr(), p = e.detail.p, m = S.set.patterns[p], len = Math.max(1, Math.ceil(m.schritte / 16)); let ziel = -1;
        for (let i = 0; i < 1 && ziel < 0; i++) { const sp = a.spuren[i]; if (!sp.sperre && !sp.bloecke.some((b) => b.ab < a.start + len && b.ab + bl(b) > a.start)) ziel = i; }
        if (ziel < 0 || !arrSetzen(a.spuren[ziel], { ab: a.start, len, p }, bpm(), clips())) { msg(t('soInSongVoll'), 'warn'); return; }
        sel = [{ spur: ziel, ab: a.start }]; gew = sel[0]; pin = { p }; sichern(); msg(t('soInSongOk', { p: patternName(p), s: ziel + 1, b: a.start + 1 }), ''); if (!$('song').hidden) zeichnen();
    });
    $('so-leeren').addEventListener('click', () => {   // zweimal tippen, wie beim Papierkorb im Sequencer
        if (Date.now() - clearZeit > 4000) { clearZeit = Date.now(); msg(t('soLeerenFrage'), 'warn'); return; }
        clearZeit = 0; gew = null; sel = []; arr().spuren.forEach((sp) => { sp.bloecke = []; }); msg('', ''); sichern(); zeichnen();
    });
    $('so-clipweg').addEventListener('click', async () => {
        if (!pin || !pin.klang) return;
        if (Date.now() - clipWegZeit > 4000) { clipWegZeit = Date.now(); msg(t('soClipWegFrage'), 'warn'); return; }
        clipWegZeit = 0; msg('', ''); const id = pin.klang; pin = null; document.dispatchEvent(new Event('hp-clip-weg'));
        S.set.clips = clips().filter((c) => c.klang !== id); arr().spuren.forEach((sp) => { sp.bloecke = sp.bloecke.filter((b) => b.klang !== id); });
        if (!Object.values(S.set.pads).some((p) => p.klang === id)) { await SP.klangLoeschen(id); S.klaenge.delete(id); K.vergiss(id); }
        sichern(); zeichnen();
    });
    $('so-play').addEventListener('click', spielen);
    document.addEventListener('hp-pattern-gewechselt', () => { if (!$('song').hidden) { pin = { p: aktiv() }; zeichnen(); } });
}
