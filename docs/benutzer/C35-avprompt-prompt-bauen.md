---
id: C35
typ: aufgabe
titel_de: AVprompt: Einen Prompt für ein Bild- oder Videomodell bauen
titel_en: AVprompt: build a prompt for an image or video model
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › AVprompt
voraussetzungen: [A3]
tags: [werkzeug:avprompt, prompt, bild, video]
---

# AVprompt: Einen Prompt für ein Bild- oder Videomodell bauen

## Ziel

Du wählst aus einem Katalog, was dein Bild oder Video zeigen soll. Das Werkzeug setzt daraus einen fertigen Prompt in der Form zusammen, die das Zielmodell mag. Du kopierst ihn und fügst ihn im Bild- oder Videodienst ein.

## Wozu / wann

Wenn ein Bild- oder Videomodell nur mit Stichworten schlechte Ergebnisse liefert und du Fachbegriffe (Einstellungsgröße, Perspektive, Linse, Licht) nicht auswendig kennst. Das Werkzeug arbeitet offline und sendet nichts. Ein Sprachmodell ist nicht beteiligt.

## Voraussetzungen

- Keine. Es werden keine Engines gebraucht.

## Schritte

1. Öffne `Hub › Werkzeuge › AVprompt`. Du siehst: „Art“ (Bild / Video), „Zielmodell“, „Sprache des Prompts“.
2. Wähle die Art und das Zielmodell. Das Modell bestimmt Satzform, Reihenfolge und wo Seitenverhältnis oder Ausschlüsse stehen.
3. Optional: tippe unter „Szenenart“ eine Vorlage (zum Beispiel „Porträt“). Sie schlägt nur Auswahlen vor; du kannst jede ändern.
4. Fülle unter „Deine Idee“ die freien Felder (Motiv, Handlung, Ort, Text im Bild, Beibehalten, Ausschluss). Du kannst die Tastaturdiktierfunktion deines Handys nutzen.
5. Öffne die Karten (Kamera, Licht, Stil und weitere) und tippe Begriffe an. Unter einer Auswahl steht eine kurze Erklärung. Fehlt ein Begriff, schreibe ihn bei „Eigener Begriff“ und tippe „Hinzufügen“.
6. Unten steht der Prompt als Vorschau. Tippe „Zeigen“ für den vollen Text und die Hinweise zum Modell. Du kannst den Text von Hand ändern; „Aus Auswahl neu bauen“ setzt ihn zurück.
7. Tippe „Kopieren“ und füge den Prompt im Dienst ein. „Neu beginnen“ leert alles.

## Woran du erkennst, dass es geklappt hat

- Der Prompt ändert sich sofort, wenn du eine Auswahl änderst.
- Wechselst du das Zielmodell, ändern sich Form und Hinweise.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Hinweis „zu lang“ | mehr als rund 200 Wörter | Auswahl verringern |
| Hinweis „Pflichtgruppe leer“ | Motiv oder Ähnliches fehlt | Feld unter „Deine Idee“ füllen |
| Kopieren ohne Wirkung | Zwischenablage vom Browser gesperrt | Vorschau öffnen, Text markieren und von Hand kopieren |

## Siehe auch

A3

## Stand und Status

Nur simuliert getestet, nicht am Gerät (Status `beta`). Ob die Zielmodelle auf die Formulierungen so reagieren wie in den Quellen beschrieben, ist nicht geprüft (Wirkungstest folgt in Phase 4).
