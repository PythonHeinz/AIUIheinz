/* tools/szenenwerkstatt/ui/i18n.js – Texte EN/DE */
const D = {
    en: {
        sub: 'Scene workshop', tFiguren: 'Characters', tModelle: 'Models', zurueck: 'Characters',
        neu: 'New character', neuName: 'Character', leer: 'No characters yet. A scene needs two.', ohneKern: 'No description yet',
        tFigur: 'Character', tWissen: 'Knowledge', tLeute: 'People', tRegler: 'Sliders', tModell: 'Model',
        name: 'Name', kern: 'Core', kernH: 'Who is this, in a few sentences.', vorgeschichte: 'Background', vorgeschichteH: 'Life so far.',
        wesen: 'Nature', wesenH: 'Temper, strengths, quirks.', sprechweise: 'Way of speaking', sprechweiseH: 'Words, sentence length, dialect.',
        beispiele: 'Examples of the tone', beispieleH: 'A few typical sentences, one per line. They set the tone and are not repeated.',
        grenzen: 'Knowledge limits', grenzenH: 'What this character knows and what not.', regeln: 'Rules', regelnH: 'What always applies.',
        tabus: 'Taboos', tabusH: 'What must never come up.', ziel: 'Goal', zielH: 'What this character wants across the whole novel.',
        geheimnis: 'Secret', geheimnisH: 'The other character does not learn this from the sheet.',
        wissenH: 'Topics this character knows about. “Always send” goes with every request.', wissenNeu: 'Add topic', titel: 'Title', text: 'Text', immer: 'Always send',
        leuteH: 'People this character knows, and how they stand to them.', leuteNeu: 'Add person', rolle: 'Who is this', notiz: 'Relationship and notes',
        r_zurueck: 'reserved ↔ adoring', r_frech: 'gentle ↔ cheeky', r_albern: 'serious ↔ silly', r_eigen: 'yielding ↔ stubborn', r_schmollen: 'calm ↔ sulky', r_laenge: 'short ↔ long answers', r_dialekt: 'standard ↔ dialect',
        stufe: 'Step {n} of 5', satz: 'Sentence for this step', satzH: 'This sentence goes to the model when the slider is on this step.', stufenAlle: 'All 5 steps', stufenZu: 'Close steps',
        modell: 'Default model', modellH: 'Speaks for every character and the narrator without a model of their own.', erzaehler: 'Narrator model', erzaehlerH: 'Writes what follows from a scene. Empty: default model.',
        figModell: 'Own model for this character', figModellH: 'Empty: default model ({m}).', keines: 'none chosen', standard: 'Default model', hand: 'Model ID (OpenRouter)',
        laden: 'Load model list', geladen: '{n} models loaded.', ladeFehler: 'Model list not loaded: {e}', ladeH: 'Needs “Allow online” and the OpenRouter key.',
        zdr: 'Zero Data Retention (ZDR)', zdrH: 'Only providers that do not store data may answer. Off does not override a ZDR setting in your OpenRouter account.',
        online: '“Allow online” is off, so nothing is sent.', onlineAn: 'Allow online', onlineH: 'The switch applies to the whole app.',
        keyL: 'OpenRouter API key', keyH: 'Same key as in the Dashboard. It stays in this browser only.', keySpeichern: 'Save key', keyDa: 'API key is stored.',
        leerFeld: 'Tap to fill in', speichern: 'Save', abbrechen: 'Cancel', verwerfen: 'Discard?', gesichert: 'Saved ✓', weg: 'Remove', sicher: 'Tap again to remove',
        einf: 'Character as text (JSON)', einfH: 'Copy the instruction into a chat with another model, tell it about the character and paste its answer here. Filled values replace existing ones. The other model sees what you tell it as it is.', einfKopie: 'Copy instruction', einfKopiert: 'Copied', ausKopie: 'Copy person', ausKopiert: 'Copied, {n} characters', einfFeld: 'Paste the answer with JSON', einfAblage: 'Paste from clipboard', einfOk: 'Apply', einfKeinZugriff: 'No access to the clipboard. Allow it, or paste into the field.', einfFehler: 'No readable JSON found. Ask the model to print the whole code block again.', einfSicher: 'Tap again: overwrite “{n}”', einfFertig: 'Applied.', einfTeil: 'Applied, but the text was cut off. Ask the model for the missing part only, as JSON, and paste it here as well.', einfZeichen: '{n} characters in the field.',
        wegFigur: 'Delete this character', wegFigurSicher: 'Tap again: delete “{n}”', fehler: 'Not saved: {e}'
    },
    de: {
        sub: 'Szenenwerkstatt', tFiguren: 'Figuren', tModelle: 'Modelle', zurueck: 'Figuren',
        neu: 'Neue Figur', neuName: 'Figur', leer: 'Noch keine Figur. Eine Szene braucht zwei.', ohneKern: 'Noch nicht beschrieben',
        tFigur: 'Figur', tWissen: 'Wissen', tLeute: 'Leute', tRegler: 'Regler', tModell: 'Modell',
        name: 'Name', kern: 'Kern', kernH: 'Wer ist das, in wenigen Sätzen.', vorgeschichte: 'Vorgeschichte', vorgeschichteH: 'Das Leben bisher.',
        wesen: 'Wesen', wesenH: 'Gemüt, Stärken, Eigenheiten.', sprechweise: 'Sprechweise', sprechweiseH: 'Wörter, Satzlänge, Dialekt.',
        beispiele: 'Beispiele für den Tonfall', beispieleH: 'Ein paar typische Sätze, einer je Zeile. Sie geben den Ton an und werden nicht wiederholt.',
        grenzen: 'Was die Figur weiß und was nicht', grenzenH: 'Beruf, Interessen, blinde Flecken.', regeln: 'Regeln', regelnH: 'Was immer gilt.',
        tabus: 'Tabus', tabusH: 'Was nie vorkommen darf.', ziel: 'Ziel', zielH: 'Was die Figur über den ganzen Roman hinweg will.',
        geheimnis: 'Geheimnis', geheimnisH: 'Die andere Figur erfährt es nicht aus dem Blatt.',
        wissenH: 'Themen, die diese Figur kennt. „Immer mitschicken“ geht mit jeder Anfrage.', wissenNeu: 'Thema hinzufügen', titel: 'Titel', text: 'Text', immer: 'Immer mitschicken',
        leuteH: 'Menschen, die diese Figur kennt, und wie sie zu ihnen steht.', leuteNeu: 'Person hinzufügen', rolle: 'Wer ist das', notiz: 'Beziehung und Notizen',
        r_zurueck: 'zurückhaltend ↔ anhimmelnd', r_frech: 'sanft ↔ frech', r_albern: 'ernst ↔ albern', r_eigen: 'nachgiebig ↔ eigensinnig', r_schmollen: 'gelassen ↔ schmollend', r_laenge: 'kurze ↔ lange Antworten', r_dialekt: 'Hochdeutsch ↔ Dialekt',
        stufe: 'Stufe {n} von 5', satz: 'Satz für diese Stufe', satzH: 'Dieser Satz geht ans Modell, wenn der Regler auf dieser Stufe steht.', stufenAlle: 'Alle 5 Stufen', stufenZu: 'Stufen schließen',
        modell: 'Standardmodell', modellH: 'Spricht für jede Figur und den Erzähler ohne eigenes Modell.', erzaehler: 'Modell des Erzählers', erzaehlerH: 'Schreibt, was aus einer Szene folgt. Leer: Standardmodell.',
        figModell: 'Eigenes Modell dieser Figur', figModellH: 'Leer: Standardmodell ({m}).', keines: 'keins gewählt', standard: 'Standardmodell', hand: 'Modell-ID (OpenRouter)',
        laden: 'Modellliste laden', geladen: '{n} Modelle geladen.', ladeFehler: 'Modellliste nicht geladen: {e}', ladeH: 'Braucht „Online erlauben“ und den OpenRouter-Schlüssel.',
        zdr: 'Zero Data Retention (ZDR)', zdrH: 'Nur Anbieter, die nichts speichern, dürfen antworten. „Aus“ hebt eine ZDR-Vorgabe in deinem OpenRouter-Konto nicht auf.',
        online: '„Online erlauben“ ist aus, es geht nichts hinaus.', onlineAn: 'Online erlauben', onlineH: 'Der Schalter gilt für die ganze App.',
        keyL: 'OpenRouter-API-Schlüssel', keyH: 'Derselbe Schlüssel wie im Dashboard. Er bleibt nur in diesem Browser.', keySpeichern: 'Schlüssel speichern', keyDa: 'API-Schlüssel ist gespeichert.',
        leerFeld: 'Antippen zum Ausfüllen', speichern: 'Speichern', abbrechen: 'Abbrechen', verwerfen: 'Verwerfen?', gesichert: 'Gespeichert ✓', weg: 'Entfernen', sicher: 'Nochmal tippen zum Entfernen',
        einf: 'Figur als Text (JSON)', einfH: 'Kopiere die Anweisung in einen Chat mit einem anderen Modell, erzähle ihm von der Figur und füge seine Antwort hier ein. Gefüllte Angaben ersetzen die vorhandenen. Was du dort erzählst, sieht das andere Modell unverändert.', einfKopie: 'Anweisung kopieren', einfKopiert: 'Kopiert', ausKopie: 'Person kopieren', ausKopiert: 'Kopiert, {n} Zeichen', einfFeld: 'Antwort mit JSON einfügen', einfAblage: 'Aus Zwischenablage einfügen', einfOk: 'Übernehmen', einfKeinZugriff: 'Kein Zugriff auf die Zwischenablage. Erlaube ihn oder füge ins Feld ein.', einfFehler: 'Kein lesbares JSON gefunden. Lass das Modell den ganzen Codeblock erneut ausgeben.', einfSicher: 'Nochmal tippen: „{n}“ überschreiben', einfFertig: 'Übernommen.', einfTeil: 'Übernommen, aber der Text war abgeschnitten. Lass dir vom Modell nur den fehlenden Teil als JSON geben und füge ihn auch hier ein.', einfZeichen: '{n} Zeichen im Feld.',
        wegFigur: 'Diese Figur löschen', wegFigurSicher: 'Nochmal tippen: „{n}“ löschen', fehler: 'Nicht gespeichert: {e}'
    }
};
export const t = (k, v) => Heinz.t(D, k, v);

