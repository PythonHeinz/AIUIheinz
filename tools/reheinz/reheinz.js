/* tools/reheinz/reheinz.js – Texte der Infoseite, EN und DE (Heinz.lang, Heinz.onLang aus lib/core.js). */
(function () {
    var D = {
        en: {
            intro: 'ReHeinz is a native Android groovebox: acid bass, drum machines, effects, patterns and song mode, all synthesized on the device. It runs offline in its own app.',
            f1: 'Two bass lines, two drum machines (808 and 909 style) with 16-step patterns',
            f2: 'Mixer with pan, delay send and effect tower (filter, delay, distortion, compressor)',
            f3: 'Song mode, loop and WAV export',
            f4: 'No network needed for playing; the network is used only when you press UPD for an update.',
            open: 'OPEN APP',
            apk: 'DOWNLOAD APP (APK)',
            doc: 'READ: HOW THE RH-338 WORKS',
            hint: 'First install: open the download page, load the APK, allow installing from this source, install. Updates later come from inside the app (≡, then UPD).',
            net: 'The download button opens a web page on GitHub. Nothing is sent from AIUIheinz.'
        },
        de: {
            intro: 'ReHeinz ist eine native Android-Groovebox: Acid-Bass, Drumcomputer, Effekte, Patterns und Song-Modus, alles im Gerät synthetisiert. Sie läuft offline als eigene App.',
            f1: 'Zwei Bass-Stimmen, zwei Drumcomputer (808- und 909-Stil) mit 16-Step-Patterns',
            f2: 'Mixer mit Pan, Delay-Send und Effektturm (Filter, Delay, Distortion, Kompressor)',
            f3: 'Song-Modus, Loop und WAV-Export',
            f4: 'Zum Spielen ist kein Netz nötig; das Netz wird nur genutzt, wenn du für ein Update UPD drückst.',
            open: 'APP ÖFFNEN',
            apk: 'APP HERUNTERLADEN (APK)',
            doc: 'LESEN: SO FUNKTIONIERT DER RH-338',
            hint: 'Erste Installation: Downloadseite öffnen, APK laden, Installieren aus dieser Quelle erlauben, installieren. Spätere Updates kommen in der App selbst (≡, dann UPD).',
            net: 'Der Download-Knopf öffnet eine Webseite bei GitHub. AIUIheinz sendet dabei nichts.'
        }
    };
    function texte() {
        var l = (window.Heinz && window.Heinz.lang) === 'de' ? 'de' : 'en';
        document.documentElement.lang = l;
        document.querySelectorAll('[data-i]').forEach(function (e) { e.textContent = D[l][e.getAttribute('data-i')] || ''; });
    }
    texte();
    if (window.Heinz && window.Heinz.onLang) window.Heinz.onLang(texte);
    window.HeinzReheinz = { ready: true, texte: D };
})();
