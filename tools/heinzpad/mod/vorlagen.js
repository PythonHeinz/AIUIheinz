/* tools/heinzpad/mod/vorlagen.js – fertige Text-Prompts für Schlagzeug, Begleitung und Gesang (Lyria nimmt nur Text und Bilder, kein Audio); reine Daten und Funktionen (Ebene 0).
 * Platzhalter {BPM} und {KEY} werden vor dem Senden ersetzt. Prompts ohne Markennamen und ohne „silence“-Formulierungen (sonst droht ein Recitation-Block, HTTP 400).
 * `kat` ist die Farbkategorie der Taste: drums 0 (orange), loop 1 (grün), vocal 2 (gelb). */
export const KAT = { drums: 0, loop: 1, vocal: 2 };
export const TONARTEN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const VORLAGEN = [
    { id: "drum_rock_blues", modus: "generate", kat: "drums", ohneGesang: true, en: "Acoustic Rock / Blues", de: "Akustik Rock / Blues", prompt: "Clean acoustic drum kit groove, punchy kick, crisp snare with light room reverb, steady closed hi-hat, {BPM} BPM, tight studio recording, no melody, no bass" },
    { id: "drum_cajon_folk", modus: "generate", kat: "drums", ohneGesang: true, en: "Folk / Cajón", de: "Folk / Cajón", prompt: "Warm wooden cajon and light brush snare rhythm, subtle shaker, organic unplugged acoustic feel, {BPM} BPM, dry close-mic recording, no instruments" },
    { id: "drum_boombap_lofi", modus: "generate", kat: "drums", ohneGesang: true, en: "90s Boom-Bap", de: "90s Boom-Bap", prompt: "Dusty vinyl drum break, warm thumping kick, snappy rimshot snare, swung hi-hats, {BPM} BPM, vintage sampler texture, drums only" },
    { id: "drum_electro_pop", modus: "generate", kat: "drums", ohneGesang: true, en: "Modern Electro / Pop", de: "Modern Electro / Pop", prompt: "Tight modern pop electronic beat, deep sub kick, crisp clap on 2 and 4, driving 16th hi-hats, {BPM} BPM, clean studio mix, percussion only" },
    { id: "drum_kit_oneshots", modus: "generate", kat: "drums", ohneGesang: true, en: "Drum Kit (Auto-Slice)", de: "Schlagzeug-Kit (Slicing)", prompt: "Isolated single drum hits, each hit played alone and spaced far apart: punchy kick drum, acoustic snare, closed hi-hat, open hi-hat, crash cymbal, dry studio recording, no reverb tail" },
    { id: "back_walking_bass", modus: "generate", kat: "loop", ohneGesang: true, en: "Walking Bassline", de: "Walking Bassline", prompt: "Warm upright acoustic bass walking bassline in {KEY}, steady groove, {BPM} BPM, clean warm tone, solo bass instrument only, no drums" },
    { id: "back_drawbar_organ", modus: "generate", kat: "loop", ohneGesang: true, en: "Drawbar Organ", de: "Drawbar-Orgel", prompt: "Warm vintage drawbar tonewheel organ sustained chords with slow rotating speaker in {KEY}, soulful backing pad, {BPM} BPM, no drums, no guitar" },
    { id: "back_ambient_synth", modus: "generate", kat: "loop", ohneGesang: true, en: "Ambient Synth Pad", de: "Ambient Synth-Fläche", prompt: "Lush warm analog synthesizer pad swelling slowly in {KEY}, wide stereo, atmospheric background for acoustic guitar soloing, {BPM} BPM, no percussion" },
    { id: "back_chamber_strings", modus: "generate", kat: "loop", ohneGesang: true, en: "Chamber Strings", de: "Kammerstreicher", prompt: "Intimate chamber string ensemble playing warm sustained harmonies in {KEY}, emotional dynamic swell, {BPM} BPM, clean studio recording" },
    { id: "back_funk_bass", modus: "generate", kat: "loop", ohneGesang: true, en: "Funky Finger Bass", de: "Funky Finger-Bass", prompt: "Warm fingerstyle electric bassline groove in {KEY} at {BPM} BPM, tight pocket rhythm, solo bass instrument only, no drums" },
    { id: "back_tube_guitar", modus: "generate", kat: "loop", ohneGesang: true, en: "Tube-Amp E-Guitar Riff", de: "Röhren-E-Gitarre Riff", prompt: "Warm vintage tube-amp electric guitar rhythm riff in {KEY} at {BPM} BPM, light blues overdrive, clean studio recording, no drums" },
    { id: "back_analog_lead", modus: "generate", kat: "loop", ohneGesang: true, en: "Analog Synth Lead", de: "Analog-Synth Lead", prompt: "Warm polyphonic analog synthesizer melody line in {KEY} at {BPM} BPM, soft filter sweep, instrumental only" },
    { id: "back_choir_pad", modus: "generate", kat: "vocal", ohneGesang: false, en: "3-Part Choir Pad", de: "3-stimmiger Chor-Pad", prompt: "Lush warm vocal choir harmony pad singing sustained chords in {KEY} at {BPM} BPM, natural studio reverb, no percussion" },
    { id: "drum_acoustic_perc", modus: "generate", kat: "drums", ohneGesang: true, en: "Acoustic Percussion Groove", de: "Akustik-Percussion Groove", prompt: "Organic acoustic percussion groove with shaker, tambourine and woodblock at {BPM} BPM, tight dry studio mix, percussion only" }
];

/** Prompt mit eingesetztem Tempo und Tonart; `tonart` z. B. "A minor". */
export function vorlageText(v, bpm, tonart) { return v.prompt.replace(/\{BPM\}/g, String(Math.round(bpm))).replace(/\{KEY\}/g, tonart || 'C major'); }

/** Hängt das Tempo an, wenn der Text nach Loop oder Begleitung klingt und noch keines nennt. */
export function bpmEinfuegen(text, bpm) {
    if (/\b\d{2,3}\s*bpm\b/i.test(text) || !/\b(drum loop|backing track|beat|groove|loop)\b/i.test(text)) return text;
    return text.replace(/[\s.,]+$/, '') + ', ' + Math.round(bpm) + ' BPM';
}
