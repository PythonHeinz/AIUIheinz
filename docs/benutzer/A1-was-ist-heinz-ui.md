---
id: A1
typ: konzept
titel_de: Was ist Heinz UI, für wen, was braucht man
titel_en: What Heinz UI is, who it is for, what you need
stand: 2026-11-30 (Version 1.0)
status: beta
pfad: außerhalb der App
voraussetzungen: []
tags: [einstieg, überblick]
---

# Was ist Heinz UI, für wen, was braucht man

## Kurz gesagt

Heinz UI ist eine Oberfläche für kleine Sprachmodelle, die **auf deinem Android-Handy selbst laufen**. Du chattest mit dem Modell, stellst es ein und nutzt kleine Werkzeuge dazu, ohne dass deine Texte das Gerät verlassen. Eine Internetverbindung ist für die Grundfunktion nicht nötig.

## Für wen

Für Menschen, die private, lokale KI auf dem Handy ausprobieren und im Alltag nutzen wollen. Du brauchst keine Programmierkenntnisse. Einmalig tippst du ein paar Befehle in einer Terminal-App ein; das beschreibt Teil B.

## Was du bekommst

- **Chat:** eine ruhige Seite zum Chatten mit dem Modell.
- **Dashboard:** die Werkbank. Hier wählst du Modell und Engine, stellst Person, Prompt, Ton und Laufzeit ein, misst das Tempo und speicherst Einstellungen als Konfiguration.
- **Hub:** die Startseite, von der aus du alles erreichst: Chat, Werkzeuge und Einrichten (zum Beispiel die Verwaltung der Konfigurationen).
- **Werkzeuge:** kleine Helfer, zum Beispiel ein eBook-Reader (docHeinz), ein Wissensnachschlagewerk (WikiHeinz), ein Konverter (Convert2), ein Bildstudio, eine Tabelle zum Fragen (Sheet) ein Prompt-Assistent (AVprompt), die Szenenwerkstatt für Romanfiguren und Dialoge sowie Companions (selbst eingerichtete Gesprächspartner; beide brauchen Cloud-Modelle). Jedes hat ein eigenes Kapitel im Teil „Werkzeuge“ des Aufgabenindex.

## Was du brauchst

- Ein Android-Handy. Entwickelt und geprüft ist die App auf einem **Pixel 9 Pro**. Auf anderen Geräten ist sie nicht geprüft; wie schnell sie dort läuft, hängt vom Gerät ab (zu prüfen).
- **Termux:** eine Terminal-App, in der Modell-Engine und Server laufen (siehe B2).
- **Ollama** als Modell-Engine und mindestens **ein Modell**. Als Ausgangspunkt dient `qwen2.5:3b` (siehe B5).
- Optional **LiteRT-LM** als zweite Engine (siehe B6).
- Einen Browser auf dem Handy (die App läuft im Browser oder als installierte Web-App).
- Freien Speicherplatz für die Modelle. Wie viel genau, hängt vom Modell ab (zu prüfen, siehe B1).

## Was die App bewusst nicht ist

Kein Ersatz für große Cloud-Modelle. Kleine lokale Modelle sind langsamer und weniger zuverlässig; was sie gut und schlecht können, steht in A7.

## Auch gesucht als

Was ist das, Offline-KI, lokales Sprachmodell, Voraussetzungen, Handy-Anforderungen

## Typische Fragen

- Was ist Heinz UI?
- Brauche ich Internet, um Heinz UI zu benutzen?
- Welches Handy brauche ich für Heinz UI?
- Für wen ist Heinz UI gedacht?

## Stand und Status

Beschreibung auf Grundlage der Projektdokumente, Version 1.0. Am Pixel 9 Pro bestätigt sind Ollama und LiteRT-LM im Dashboard, der Chat und der Hub. Auf anderen Geräten ungeprüft.
