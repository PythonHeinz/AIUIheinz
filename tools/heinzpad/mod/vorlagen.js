/* tools/heinzpad/mod/vorlagen.js – fertige Prompts für Schlagzeug, Begleitung und (später) Audio-zu-Audio; reine Daten und Funktionen (Ebene 0).
 * Platzhalter {BPM} und {KEY} werden vor dem Senden ersetzt. `modus: 'transform'` braucht einen Audio-Eingang und ist erst nutzbar, wenn der Weg geprüft ist.
 * `kat` ist die Farbkategorie der Taste: drums 0 (orange), loop 1 (grün), vocal 2 (gelb). */
export const KAT = { drums: 0, loop: 1, vocal: 2 };
export const TONARTEN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const VORLAGEN = [
    { id: "drum_rock_blues", modus: "generate", kat: "drums", ohneGesang: true, en: "Acoustic Rock / Blues", de: "Akustik Rock / Blues", prompt: "Clean acoustic drum kit groove, punchy kick, crisp snare with light room reverb, steady closed hi-hat, {BPM} BPM, tight studio recording, no melody, no bass" },
    { id: "drum_cajon_folk", modus: "generate", kat: "drums", ohneGesang: true, en: "Folk / Cajón", de: "Folk / Cajón", prompt: "Warm wooden cajon and light brush snare rhythm, subtle shaker, organic unplugged acoustic feel, {BPM} BPM, dry close-mic recording, no instruments" },
    { id: "drum_boombap_lofi", modus: "generate", kat: "drums", ohneGesang: true, en: "90s Boom-Bap", de: "90s Boom-Bap", prompt: "Dusty vinyl drum break, warm thumping kick, snappy rimshot snare, swung hi-hats, {BPM} BPM, vintage sampler texture, drums only" },
    { id: "drum_electro_pop", modus: "generate", kat: "drums", ohneGesang: true, en: "Modern Electro / Pop", de: "Modern Electro / Pop", prompt: "Tight modern pop electronic beat, deep sub kick, crisp clap on 2 and 4, driving 16th hi-hats, {BPM} BPM, clean studio mix, percussion only" },
    { id: "drum_kit_oneshots", modus: "generate", kat: "drums", ohneGesang: true, en: "Drum Kit (Auto-Slice)", de: "Schlagzeug-Kit (Slicing)", prompt: "Isolated single drum hits with silence between hits: punchy kick drum, acoustic snare, closed hi-hat, open hi-hat, crash cymbal, dry studio recording, no reverb tail" },
    { id: "back_walking_bass", modus: "generate", kat: "loop", ohneGesang: true, en: "Walking Bassline", de: "Walking Bassline", prompt: "Warm upright acoustic bass walking bassline in {KEY}, steady groove, {BPM} BPM, clean warm tone, solo bass instrument only, no drums" },
    { id: "back_hammond_organ", modus: "generate", kat: "loop", ohneGesang: true, en: "Hammond B3 Organ", de: "Hammond B3 Orgel", prompt: "Warm vintage Hammond B3 organ sustained chords with slow Leslie rotary speaker in {KEY}, soulful backing pad, {BPM} BPM, no drums, no guitar" },
    { id: "back_ambient_synth", modus: "generate", kat: "loop", ohneGesang: true, en: "Ambient Synth Pad", de: "Ambient Synth-Fläche", prompt: "Lush warm analog synthesizer pad swelling slowly in {KEY}, wide stereo, atmospheric background for acoustic guitar soloing, {BPM} BPM, no percussion" },
    { id: "back_chamber_strings", modus: "generate", kat: "loop", ohneGesang: true, en: "Chamber Strings", de: "Kammerstreicher", prompt: "Intimate chamber string ensemble playing warm sustained harmonies in {KEY}, emotional dynamic swell, {BPM} BPM, clean studio recording" },
    { id: "trans_tap_to_drums", modus: "transform", kat: "drums", ohneGesang: true, en: "Tapping -> Studio Drums", de: "Klopfen -> Schlagzeug", prompt: "Replace this percussive tapping rhythm with a realistic, punchy acoustic studio drum kit playing the exact same timing and groove, dry mix" },
    { id: "trans_hum_to_bass", modus: "transform", kat: "loop", ohneGesang: true, en: "Hummed -> Electric Bass", de: "Summen -> E-Bass", prompt: "Transform this hummed vocal melody into a warm, deep fingerstyle electric bass guitar playing the exact same notes and rhythm" },
    { id: "trans_acoustic_to_electric", modus: "transform", kat: "loop", ohneGesang: true, en: "Acoustic -> Tube E-Guitar", de: "Akustik -> Röhren-E-Gitarre", prompt: "Re-amp and transform this acoustic guitar riff into a warm vintage tube-amp electric guitar with light overdrive and subtle spring reverb, keeping the exact playing" },
    { id: "trans_guitar_to_synth", modus: "transform", kat: "loop", ohneGesang: true, en: "Guitar -> Analog Synth", de: "Gitarre -> Analog-Synth", prompt: "Convert this guitar melody into a warm polyphonic analog synthesizer lead with soft filter sweep, preserving exact pitch and timing" },
    { id: "trans_vocal_harmony", modus: "transform", kat: "vocal", ohneGesang: false, en: "Vocal -> 3-Part Choir", de: "Gesang -> Mehrstimmiger Chor", prompt: "Keep the lead vocal and add lush, warm 3-part backing vocal harmonies underneath in the same key and tempo, natural studio blend" }
];

/** Prompt mit eingesetztem Tempo und Tonart; `tonart` z. B. "A minor". */
export function vorlageText(v, bpm, tonart) { return v.prompt.replace(/\{BPM\}/g, String(Math.round(bpm))).replace(/\{KEY\}/g, tonart || 'C major'); }

/** Hängt das Tempo an, wenn der Text nach Loop oder Begleitung klingt und noch keines nennt. */
export function bpmEinfuegen(text, bpm) {
    if (/\b\d{2,3}\s*bpm\b/i.test(text) || !/\b(drum loop|backing track|beat|groove|loop)\b/i.test(text)) return text;
    return text.replace(/[\s.,]+$/, '') + ', ' + Math.round(bpm) + ' BPM';
}
