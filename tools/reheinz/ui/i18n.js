/* tools/reheinz/ui/i18n.js – Texte der Oberfläche, EN und DE (Format wie Heinz.t: D[lang][key]). */
export const D = {
    en: {
        sub: 'groovebox', play: 'PLAY', stop: 'STOP', tap: 'TAP', bpm: 'BPM', slower: 'Slower by 0.1', faster: 'Faster by 0.1',
        bpmAria: 'Tempo in beats per minute (drag up or down, double-tap resets)', kit: 'Drum kit', k808: '808 style', k909: '909 style',
        clear: 'CLEAR', clearAgain: 'CONFIRM', clearHelp: 'Tap CLEAR again to remove all steps.', cleared: 'All steps removed.',
        hintStart: 'Tap PLAY or a track name to start the sound.', hintHidden: 'Stopped because the app went to the background. Tap PLAY to continue.',
        noAudio: 'This browser has no Web Audio. ReHeinz cannot make sound here.',
        kick: 'KICK', snare: 'SNARE', hatc: 'HAT', hato: 'OPEN HAT', clap: 'CLAP', rim: 'RIM',
        step: 'Step {n}, {spur}', hear: 'Hear {spur}', mute: 'Mute {spur}', solo: 'Solo {spur}', vol: 'Volume {spur}',
        pslink: 'Test bench', steps: 'Steps', led: 'Beat {n}', clock: 'Clock: {art}', clockWorker: 'Web Worker', clockMain: 'main thread'
    },
    de: {
        sub: 'Groovebox', play: 'PLAY', stop: 'STOP', tap: 'TAP', bpm: 'BPM', slower: 'Um 0,1 langsamer', faster: 'Um 0,1 schneller',
        bpmAria: 'Tempo in Schlägen pro Minute (hoch oder runter ziehen, Doppeltipp setzt zurück)', kit: 'Drum-Kit', k808: '808-Stil', k909: '909-Stil',
        clear: 'LEEREN', clearAgain: 'SICHER?', clearHelp: 'LEEREN noch einmal antippen, um alle Schritte zu entfernen.', cleared: 'Alle Schritte entfernt.',
        hintStart: 'PLAY oder einen Spurnamen antippen, dann startet der Ton.', hintHidden: 'Gestoppt, weil die App im Hintergrund war. Mit PLAY geht es weiter.',
        noAudio: 'Dieser Browser hat kein Web Audio. ReHeinz kann hier keinen Ton machen.',
        kick: 'KICK', snare: 'SNARE', hatc: 'HAT ZU', hato: 'HAT AUF', clap: 'CLAP', rim: 'RIM',
        step: 'Schritt {n}, {spur}', hear: '{spur} anhören', mute: '{spur} stumm', solo: '{spur} solo', vol: 'Lautstärke {spur}',
        pslink: 'Prüfstand', steps: 'Schritte', led: 'Schlag {n}', clock: 'Takt: {art}', clockWorker: 'Web Worker', clockMain: 'Hauptthread'
    }
};
