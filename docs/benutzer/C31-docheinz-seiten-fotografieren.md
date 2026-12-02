---
id: C31
typ: aufgabe
titel_de: docHeinz: Buchseiten fotografieren und Text erkennen (OCR)
titel_en: docHeinz: photograph pages and recognize text
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › docHeinz
voraussetzungen: [C18]
tags: [werkzeug:docheinz, ocr, kamera]
---

# docHeinz: Buchseiten fotografieren und Text erkennen (OCR)

## Ziel

Aus Fotos von Buchseiten oder aus einem gescannten PDF wird ein lesbares Buch; die Texterkennung läuft auf dem Gerät.

## Wozu / wann

Wenn du Papierseiten oder Scans lesbar, durchsuchbar und markierbar machen willst.

## Voraussetzungen

- docHeinz geöffnet (C18).
- Für die Kamera die Erlaubnis des Browsers; sonst nimm Fotos aus der Galerie.
- Geduld und Strom: die Erkennung dauert und belastet den Akku.

## Schritte

1. Tippe auf **+** › „Kamera“ (Seiten nacheinander fotografieren) oder „Fotos von Seiten“ (Bilder aus der Galerie). Du siehst bei der Kamera: Sucher mit Auslöser, „Zurück“ (letztes Foto verwerfen), „Fertig“, „Abbrechen“ und eine Taste zum Drehen der Ansicht.
2. Fotografiere eine Seite nach der anderen und tippe auf „Fertig“. Du siehst: ein neues Buch „Fotos“ mit dem Hinweis, die Texterkennung dafür zu starten. Ein gescanntes PDF ohne Textebene verhält sich genauso.
3. Tippe in der Liste beim Buch auf „Text erkennen (OCR)“. Wähle die „Sprache des Buches“ (Deutsch, Englisch oder Deutsch + Englisch) und „Start“. Du siehst: „Erkenne Seite i von n …“. Mit „Stopp“ hältst du an und machst später weiter; erkannte Seiten bleiben erhalten. Lass den Bildschirm an.
4. Weitere Seiten hängst du an ein vorhandenes Buch an (Symbol „Seiten hinzufügen“ beim Buch) und startest die Erkennung nur für die neuen Seiten.
5. Optional und besser bei Fotos: „Mit Cloud-Modell erkennen (Google Gemini)“. Das braucht „Online erlauben“ und einen Google-Schlüssel im Dashboard (C9). Danach gehen die Seitenfotos dieses Buches an Google; docHeinz warnt davor.

## Woran du erkennst, dass es geklappt hat

Beim Buch steht „… ist bereit zum Lesen“; es lässt sich öffnen, durchsuchen und markieren.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Die Kamera ist nicht verfügbar“ | Zugriff verweigert | Erlaubnis geben oder Fotos aus der Galerie wählen |
| „Texterkennung fehlgeschlagen“ | Abbruch durch Speicher oder Verbindung | erkannte Seiten bleiben; OCR erneut starten |
| Cloud-Erkennung abgelehnt | Online oder Schlüssel fehlt | siehe C9; ohne beides bleibt alles auf dem Gerät |

## Auch gesucht als

OCR, Foto von Buchseite, Scan, Text aus Bild, Seite abfotografieren

## Typische Fragen

- Wie fotografiere ich eine Buchseite?
- Wie wird aus dem Foto Text?
- Warum ist der erkannte Text fehlerhaft?

## Siehe auch

C18, C9, A3

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
