---
id: C39
typ: aufgabe
titel_de: Bildstudio: zuschneiden, beschriften, anpassen und exportieren
titel_en: Image studio: crop, annotate, adjust and export
stand: 2026-12-03 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › Bildstudio
voraussetzungen: [A3, C21]
tags: [werkzeug:studio, editor, zuschneiden, export]
---

# Bildstudio: zuschneiden, beschriften, anpassen und exportieren

## Ziel

Du hast ein Foto zugeschnitten, beschriftet oder farblich angepasst und als Datei exportiert, ohne dass das Original verändert wurde.

## Wozu / wann

Wenn du Fotos auf dem Handy bearbeiten willst: zuschneiden, zeichnen, Pfeile und Text einfügen, Helligkeit und Farbe ändern, Format und Größe für den Export wählen. Optional mit einer KI: ein Bild erzeugen oder das geöffnete Bild per Anweisung ändern.

## Voraussetzungen

- Fotos im Handy (Galerie oder Kamera).
- Für die KI-Funktionen: „Online erlauben“ ist eingeschaltet und ein Schlüssel eines Bildanbieters ist eingetragen (C9, C26). Ein Bild per Anweisung ändern geht derzeit nur mit Google AI Studio.

## Schritte

1. Öffne `Hub › Werkzeuge › Bildstudio`. Du siehst: eine schwarze Bühne mit „Foto wählen“ und „Mit KI erstellen“, unten die Werkzeugleiste.
2. Tippe auf „Foto wählen“ und wähle ein Bild aus der Galerie. Die Bibliothek öffnest du über „Bibliothek“. Dort kannst du Fotos importieren, mit „Foto aufnehmen“ die Kamera nutzen oder dort Bilder aus deinen Unterhaltungen als Kopie in die Bibliothek holen. Du siehst: „{name} geöffnet ({w} × {h} px)“. Das Original bleibt unverändert.
3. Wähle in der Werkzeugleiste ein Werkzeug: „Zuschneiden“ (frei, Original oder Seitenverhältnis, „Zuschnitt zurücksetzen“), „Stift“, „Markierstift“, „Formen“ (Rechteck, Ellipse, Linie, Pfeil), „Text“ (tippe auf die Stelle im Bild) oder „Anpassen“ (Helligkeit, Kontrast, Sättigung, Wärme, „Farben zurücksetzen“).
4. Mit „Auswählen“ tippst du ein Element an, verschiebst es oder änderst die Größe. „Elemente“ zeigt die Liste mit „Nach oben“, „Nach unten“, „Duplizieren“ und „Löschen“. „Rückgängig“ und „Wiederholen“ gehen mehrere Schritte zurück.
5. Tippe auf „Export“. Wähle Format, „Qualität“ und Größe („Originalgröße“, „Lange Seite“ oder „Prozent“) und tippe auf „Exportieren“. Du siehst: „{name} exportiert ({mb} MB)“. Der Export rechnet in voller Auflösung, mit Zuschnitt und allen Objekten.
6. Optional KI: Tippe auf „KI“. „Bild erzeugen“ macht aus deiner Beschreibung ein neues Bild. „Offenes Bild ändern“ schickt das geöffnete Bild mit deiner Anweisung an den Anbieter. Du siehst vor dem Start eine Kostenschätzung („Schätzung: …“) und die „Grenze je Lauf“. Liegt die Schätzung über der Grenze, ist der Lauf gesperrt. Ergebnisse kommen als neues Bild mit der Kennzeichnung „KI“ in die Bibliothek.
7. Optional „Stapel mit KI“: eine KI-Aufgabe (Beschreiben, Schlagwörter, Einordnen, Text lesen, Zählen) über mehrere Fotos, ein Foto je Anfrage, mit Ergebnistabelle zum Kopieren. Zuerst auf dem Gerät, die Cloud ist je Lauf wählbar.

## Woran du erkennst, dass es geklappt hat

Im Export liegt eine Bilddatei mit deinem Zuschnitt und deinen Zeichnungen, das Original in der Bibliothek ist unverändert, und der Arbeitsstand bleibt nach dem Neuladen erhalten.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Der Export ist fehlgeschlagen.“ | Das Bild ist für diesen Browser zu groß | Kleinere „Lange Seite“ wählen |
| „Nicht verfügbar: „Online erlauben“ ist aus“ | KI-Funktionen brauchen die Cloud | Online erlauben einschalten (C9) oder ohne KI arbeiten |
| „Nicht verfügbar: API-Schlüssel für … fehlt“ | Kein Schlüssel eingetragen | Schlüssel eintragen (C26) |
| „Gesperrt: Die Schätzung liegt über der Grenze.“ | Kostengrenze je Lauf (Standard 5 USD) zu niedrig | Grenze unter „Einstellungen“ erhöhen oder weniger Bilder wählen |
| „Ein Bild ändern geht nur mit Google AI Studio.“ | Andere Anbieter können (noch) keine Bilder ändern | Google AI Studio als Engine wählen |
| Bibliothek weg nach Neuladen | Der Browser kann nicht dauerhaft speichern | Unter „Einstellungen“ „Speicher dauerhaft anfordern“ |

## Auch gesucht als

Bildbearbeitung, Editor, zuschneiden, Pfeil einzeichnen, Text ins Bild schreiben, verkleinern, Helligkeit, Kontrast, Fotostudio

## Typische Fragen

- Wie schneide ich im Bildstudio zu?
- Wie schreibe ich Text auf eine Aufnahme?
- Wie verkleinere ich eine Aufnahme für den Export?
- Wird mein Original verändert?

## Siehe auch

C21, C26, C9, A3

## Stand und Status

Teilweise am Gerät bestätigt (Entwickler, 03.12.2026: Layout und Editor-Funktionen am Pixel in Ordnung). Farbanpassung, KI (Erzeugen, Offenes Bild ändern) und Stapel mit KI nur simuliert getestet; der Strang baut weiter (Drehen und Spiegeln, Metadaten, Stapel-ZIP). Das Kapitel ist deshalb ein Gerüst mit Status `beta` und wird nachgeführt.
