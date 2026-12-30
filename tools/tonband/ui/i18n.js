/* tools/tonband/ui/i18n.js – Texte EN und DE. */
export const D = {
    en: {
        sub: 'tape', hAufnahme: 'Recording', rec: 'Record', stoppRec: 'Stop recording', abbrechen: 'Discard', keinRec: 'Recording is not possible in this browser or over this address. Type, paste or load a file.',
        keinTipp: 'The app does not transcribe. Listen and type below, or load a transcript. Keyboard dictation works too, but depending on its settings it may send audio online.',
        audioSpeichern: 'Save audio', audioWeg: 'Delete audio', audioWegFrage: 'Delete the recording?', audioNeuFrage: 'Replace the saved recording with a new one?', mikro: 'No access to the microphone.', recFehler: 'Recording failed.', audioNurKurz: 'The recording could not be kept. Save it now.',
        hRoh: 'Transcript', rohPh: 'Type, paste or load the text …', datei: 'Load file', dateiFehler: 'File not loaded (text, .md, .srt or .vtt up to 1 MB).', geladen: 'File added.', destillieren: 'Tidy and structure', leer: 'Enter a text first.', ueberschreiben: 'Replace the draft you have edited?',
        hEntwurf: 'Draft', entwurfPh: 'The draft appears here. Select a passage to file only that.', hModell: 'Rework with a model (optional)', anbieter: 'Engine or configuration', modell: 'Model', konfig: 'Configuration: {n}', online: '“Allow online” (whole app)',
        offline: '“Allow online” is off. Switch it on or choose an engine on the device.', keinKey: 'No API key for this engine. Enter it in the Heinz Dashboard.', liste: 'Model list not loaded: {e}', keineModelle: 'No model found for this engine.', geht: 'Your text goes to the engine online.',
        los: 'Rework', stopp: 'Stop', waehlen: 'Choose a model first.', laeuft: 'The model is writing …', abbruch: 'Stopped. The draft is unchanged.', fehler: 'Not done: {e}', nichts: 'The model returned no text.', lang: 'Long text: a small model may not read all of it. Check the result.',
        kopieren: 'Copy', kopiert: 'Copied.', kopierFehler: 'Copying is not possible here.', export: 'Save .md', ziel: 'Destination', z_wikiheinz: 'WikiHeinz', z_szenenwerkstatt: 'Scene workshop', z_picco: 'Picco', postfach: 'To mailbox',
        nochNicht: 'This tool does not collect from the mailbox yet. The entry expires after 30 days.',
        gelegt: 'In the mailbox for {z}.', voll: 'The mailbox is full.', zulang: 'Too long for the mailbox. Select a shorter passage.', ungueltig: 'Not put into the mailbox.',
    },
    de: {
        sub: 'Tonband', hAufnahme: 'Aufnahme', rec: 'Aufnehmen', stoppRec: 'Aufnahme beenden', abbrechen: 'Verwerfen', keinRec: 'Aufnehmen geht in diesem Browser oder über diese Adresse nicht. Text tippen, einfügen oder als Datei laden.',
        keinTipp: 'Die App tippt nicht ab. Anhören und unten schreiben oder ein Transkript laden. Das Diktat der Tastatur geht auch, kann aber je nach Einstellung Ton ins Netz senden.',
        audioSpeichern: 'Ton speichern', audioWeg: 'Ton löschen', audioWegFrage: 'Aufnahme löschen?', audioNeuFrage: 'Gespeicherte Aufnahme durch eine neue ersetzen?', mikro: 'Kein Zugriff auf das Mikrofon.', recFehler: 'Aufnahme fehlgeschlagen.', audioNurKurz: 'Die Aufnahme konnte nicht behalten werden. Jetzt speichern.',
        hRoh: 'Transkript', rohPh: 'Text tippen, einfügen oder laden …', datei: 'Datei laden', dateiFehler: 'Datei nicht geladen (Text, .md, .srt oder .vtt bis 1 MB).', geladen: 'Datei angehängt.', destillieren: 'Bereinigen und gliedern', leer: 'Erst einen Text eingeben.', ueberschreiben: 'Den bearbeiteten Entwurf ersetzen?',
        hEntwurf: 'Entwurf', entwurfPh: 'Hier erscheint der Entwurf. Markiere eine Stelle, um nur sie abzulegen.', hModell: 'Mit Modell nacharbeiten (wahlweise)', anbieter: 'Engine oder Konfiguration', modell: 'Modell', konfig: 'Konfiguration: {n}', online: '„Online erlauben“ (ganze App)',
        offline: '„Online erlauben“ ist aus. Schalte es ein oder wähle eine Engine auf dem Gerät.', keinKey: 'Für diese Engine fehlt der API-Schlüssel. Trage ihn im Heinz Dashboard ein.', liste: 'Modellliste nicht geladen: {e}', keineModelle: 'Kein Modell bei dieser Engine gefunden.', geht: 'Dein Text geht an die Engine im Netz.',
        los: 'Nacharbeiten', stopp: 'Stopp', waehlen: 'Erst ein Modell wählen.', laeuft: 'Das Modell schreibt …', abbruch: 'Gestoppt. Der Entwurf ist unverändert.', fehler: 'Nicht erledigt: {e}', nichts: 'Das Modell hat keinen Text geliefert.', lang: 'Langer Text: ein kleines Modell liest vielleicht nicht alles. Ergebnis prüfen.',
        kopieren: 'Kopieren', kopiert: 'Kopiert.', kopierFehler: 'Kopieren geht hier nicht.', export: '.md speichern', ziel: 'Ziel', z_wikiheinz: 'WikiHeinz', z_szenenwerkstatt: 'Szenenwerkstatt', z_picco: 'Picco', postfach: 'Ins Postfach',
        nochNicht: 'Dieses Werkzeug holt noch nichts aus dem Postfach ab. Der Eintrag verfällt nach 30 Tagen.',
        gelegt: 'Liegt im Postfach für {z}.', voll: 'Das Postfach ist voll.', zulang: 'Zu lang fürs Postfach. Markiere eine kürzere Stelle.', ungueltig: 'Nicht ins Postfach gelegt.',
    },
};
export const t = (k, v) => window.Heinz.t(D, k, v);
