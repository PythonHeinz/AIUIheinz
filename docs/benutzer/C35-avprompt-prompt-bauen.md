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

1. Öffne `Hub › Werkzeuge › AVprompt`. Oben stehen links „Art“ (Bild / Video) und rechts „Zielmodell“. Darunter teilt sich die Seite in zwei Spalten: links die Eingabe, rechts der fertige Prompt.
2. Wähle Art und Zielmodell. Das Modell bestimmt Satzform, Reihenfolge und wo Seitenverhältnis oder Ausschlüsse stehen.
3. Fülle links unter „Deine Idee“ die Felder (Subjekt, Handlung, Ort). Unter „Mehr“ stehen Text im Bild, Beibehalten und Ausschluss. Du kannst die Tastaturdiktierfunktion deines Handys nutzen.
4. Unter „Stile & Parameter“ stehen Zellen (Szenenart, Kamera, Licht und weitere). Rechts in der Zelle zeigt „+“ leer, „✓“ gewählt, darunter in Blau die gewählten Begriffe. Tippe auf eine Zelle: die Auswahl klappt in der linken Spalte auf. Unter einer Auswahl steht eine kurze Erklärung. Fehlt ein Begriff, schreibe ihn bei „Eigener Begriff“ und tippe „Hinzufügen“.
5. Rechts steht der Prompt und wächst live mit. Darüber wählst du die Sprache des Prompts (English / Deutsch). Du kannst direkt im Text ändern; dann erscheint „Handänderung aktiv“. „Neu bauen“ setzt den Text aus den Auswahlen neu zusammen und überschreibt deine Änderung. Darunter stehen Hinweise zum Modell.
6. Unten: „Kopieren“, „Neu bauen“, „Zurücksetzen“ (zweimal tippen leert alles).

## Woran du erkennst, dass es geklappt hat

- Der Prompt ändert sich sofort, wenn du eine Auswahl änderst.
- Wechselst du das Zielmodell, ändern sich Form und Hinweise.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| Hinweis „zu lang“ | mehr als rund 200 Wörter | Auswahl verringern |
| Hinweis „Pflichtgruppe leer“ | Motiv oder Ähnliches fehlt | Feld unter „Deine Idee“ füllen |
| Kopieren ohne Wirkung | Zwischenablage vom Browser gesperrt | Vorschau öffnen, Text markieren und von Hand kopieren |

## Auch gesucht als

Prompt schreiben, Bildprompt, Videoprompt, Midjourney, Stable Diffusion, Prompt-Assistent

## Typische Fragen

- Wie baue ich einen Prompt für ein Bildmodell?
- Wie erstelle ich einen Videoprompt?
- Brauche ich dafür ein Modell auf dem Handy?
- Wie kopiere ich den fertigen Prompt?

## Siehe auch

A3

## Stand und Status

Nur simuliert getestet, nicht am Gerät (Status `beta`). Ob die Zielmodelle auf die Formulierungen so reagieren wie in den Quellen beschrieben, ist nicht geprüft (Wirkungstest folgt in Phase 4).
