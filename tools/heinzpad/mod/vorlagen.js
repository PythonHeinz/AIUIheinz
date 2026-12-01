/* tools/heinzpad/mod/vorlagen.js – fertige Text-Prompts für Schlagzeug, Begleitung und Gesang (Lyria nimmt nur Text und Bilder, kein Audio); reine Daten und Funktionen (Ebene 0).
 * Platzhalter {BPM} und {KEY} werden vor dem Senden ersetzt. Prompts im Muster „Solo <Instrument> …, <Instrument> only, no …“, ohne Markennamen und ohne „silence“-Formulierungen (sonst droht ein Recitation-Block, HTTP 400).
 * `kat` ist die Farbkategorie der Taste: drums 0 (orange), loop 1 (grün), vocal 2 (gelb). */
export const KAT = { drums: 0, loop: 1, vocal: 2 };
export const TONARTEN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const VORLAGEN = [
    { id: "drum_rock_blues", modus: "generate", kat: "drums", ohneGesang: true, en: "Acoustic Rock / Blues", de: "Akustik Rock / Blues", prompt: "Solo acoustic drum kit groove at {BPM} BPM, dry close-mic studio recording, tight punchy kick drum, crisp snare backbeat, clean closed hi-hat, zero reverb, drums only, no bass, no melody" },
    { id: "drum_cajon_folk", modus: "generate", kat: "drums", ohneGesang: true, en: "Folk / Cajón", de: "Folk / Cajón", prompt: "Solo wooden cajon and light brush snare groove at {BPM} BPM, subtle shaker, dry close-mic studio recording, percussion only, no bass, no melody" },
    { id: "drum_boombap_lofi", modus: "generate", kat: "drums", ohneGesang: true, en: "90s Boom-Bap", de: "90s Boom-Bap", prompt: "Solo drum machine boom-bap beat at {BPM} BPM, thumping kick, snappy rimshot snare, swung hi-hats, dry studio mix, drums only, no bass, no melody" },
    { id: "drum_electro_pop", modus: "generate", kat: "drums", ohneGesang: true, en: "Modern Electro / Pop", de: "Modern Electro / Pop", prompt: "Solo electronic drum beat at {BPM} BPM, deep sub kick, crisp clap on beats 2 and 4, driving sixteenth hi-hats, clean studio mix, drums only, no bass, no melody" },
    { id: "drum_kit_oneshots", modus: "generate", kat: "drums", ohneGesang: true, en: "Drum Kit (Auto-Slice)", de: "Schlagzeug-Kit (Slicing)", prompt: "Solo acoustic drum kit playing slow simple hits at {BPM} BPM, one hit at a time with long gaps: kick, snare, closed hi-hat, open hi-hat, crash cymbal, dry close-mic studio recording, zero reverb, drums only" },
    { id: "back_walking_bass", modus: "generate", kat: "loop", ohneGesang: true, en: "Walking Bassline", de: "Walking Bassline", prompt: "Solo upright acoustic double bass walking bassline in {KEY} at {BPM} BPM, warm woody pluck tone, dry studio recording, bass only, no drums, no piano" },
    { id: "back_drawbar_organ", modus: "generate", kat: "loop", ohneGesang: true, en: "Drawbar Organ", de: "Drawbar-Orgel", prompt: "Solo drawbar organ playing sustained soulful chords in {KEY} at {BPM} BPM, gentle rotating speaker effect, dry studio recording, organ only, no drums, no guitar" },
    { id: "back_ambient_synth", modus: "generate", kat: "loop", ohneGesang: true, en: "Ambient Synth Pad", de: "Ambient Synth-Fläche", prompt: "Solo warm analog synthesizer pad swelling slowly in {KEY} at {BPM} BPM, wide stereo, synth pad only, no drums, no percussion, no melody" },
    { id: "back_chamber_strings", modus: "generate", kat: "loop", ohneGesang: true, en: "Chamber Strings", de: "Kammerstreicher", prompt: "Solo string ensemble playing warm sustained chords in {KEY} at {BPM} BPM, gentle dynamic swell, dry studio recording, strings only, no drums, no piano" },
    { id: "back_funk_bass", modus: "generate", kat: "loop", ohneGesang: true, en: "Funky Finger Bass", de: "Funky Finger-Bass", prompt: "Solo fingerstyle electric bass guitar playing a groovy melodic bassline in {KEY} at {BPM} BPM, warm direct-input studio tone, clean low end, bass instrument only, no drums, no guitar" },
    { id: "back_tube_guitar", modus: "generate", kat: "loop", ohneGesang: true, en: "Tube-Amp E-Guitar Riff", de: "Röhren-E-Gitarre Riff", prompt: "Solo electric guitar playing a rhythm riff in {KEY} at {BPM} BPM, warm tube-amp tone with light overdrive, dry studio recording, guitar only, no drums, no bass" },
    { id: "back_analog_lead", modus: "generate", kat: "loop", ohneGesang: true, en: "Analog Synth Lead", de: "Analog-Synth Lead", prompt: "Solo warm analog monophonic synthesizer melody in {KEY} at {BPM} BPM, soft filter sweep, dry studio recording, synth only, no drums, no bass" },
    { id: "back_choir_pad", modus: "generate", kat: "vocal", ohneGesang: false, en: "3-Part Choir Pad", de: "3-stimmiger Chor-Pad", prompt: "Solo choir singing sustained wordless vowel chords in {KEY} at {BPM} BPM, natural studio reverb, voices only, no drums, no instruments" },
    { id: "drum_acoustic_perc", modus: "generate", kat: "drums", ohneGesang: true, en: "Acoustic Percussion Groove", de: "Akustik-Percussion Groove", prompt: "Solo acoustic percussion groove at {BPM} BPM with shaker, tambourine and woodblock, dry close-mic studio recording, percussion only, no bass, no melody" }
];

/** Prompt mit eingesetztem Tempo und Tonart; `tonart` z. B. "A minor". */
export function vorlageText(v, bpm, tonart) { return v.prompt.replace(/\{BPM\}/g, String(Math.round(bpm))).replace(/\{KEY\}/g, tonart || 'C major'); }

/** Hängt das Tempo an, wenn der Text nach Loop oder Begleitung klingt und noch keines nennt. */
export function bpmEinfuegen(text, bpm) {
    if (/\b\d{2,3}\s*bpm\b/i.test(text) || !/\b(drum loop|backing track|beat|groove|loop)\b/i.test(text)) return text;
    return text.replace(/[\s.,]+$/, '') + ', ' + Math.round(bpm) + ' BPM';
}
