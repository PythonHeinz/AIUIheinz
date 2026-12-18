---
id: A3
typ: konzept
titel_de: Offline und Datenschutz
titel_en: Offline and privacy
stand: 2026-11-30 (Version 1.0)
status: beta
pfad: Hub › Einrichten
voraussetzungen: [A2]
tags: [datenschutz, offline, online-erlauben]
---

# Offline und Datenschutz

## Grundregel

Standardmäßig bleibt alles auf deinem Handy. Deine Nachrichten gehen nur an die Engine auf demselben Gerät. Es gibt keinen Heinz-Server im Internet, an den etwas gesendet wird.

## „Online erlauben“

Es gibt zusätzlich Online-Engines (zum Beispiel Google AI Studio, OpenRouter, Groq, Mistral oder eine eigene). Sie sind nur nutzbar, wenn du den Haken **„Online erlauben“** einschaltest. Der Haken ist **standardmäßig aus**.

- **Aus:** Es geht keine Anfrage nach außen. Online-Einträge erscheinen nicht. Eine einer Konfiguration zugewiesene Online-Engine bleibt wirkungslos. Das ist per automatischem Test abgesichert (simuliert).
- **An:** Die Nachrichten der aktuellen Unterhaltung gehen an die von dir gewählte Engine. Sonst nichts. Der Chip der Engine zeigt dann „ONLINE“.
- Der Chat fragt bei einer Online-Konfiguration zusätzlich nach und gilt nur für die laufende Sitzung. Der globale Haken bleibt dabei aus. Dieses Verhalten ist nur simuliert getestet.

## Companions und Szenenwerkstatt

Die Werkzeuge Companions und Szenenwerkstatt nutzen nur Cloud-Modelle (OpenRouter, die Szenenwerkstatt auch Google). Ohne „Online erlauben“ senden sie nichts. Mit „Online erlauben“ gehen die Nachrichten der Person bzw. der Szene an den Anbieter. Gespräche, Figuren und Gedächtnis selbst bleiben auf dem Gerät (C41, C45).

## Was wo gespeichert wird

- **Unterhaltungen** liegen im Speicher deines Browsers oder deiner App auf dem Handy (IndexedDB). Am Handy bestätigt: Sie überstehen Updates und Neustarts.
- **Einstellungen und Konfigurationen** liegen ebenfalls im Browser-Speicher.
- **API-Schlüssel** für Online-Engines bleiben im Browser. Sie landen nie in Dateien des Servers oder im Projekt.
- **Tabellen und Messwerte** einzelner Werkzeuge liegen als Dateien im Ordner `data/` des Servers auf dem Handy. Sie sind nicht Teil des Projekts im Netz.
- App und Browsertab haben jeweils eigenen Speicher (siehe A2).

## Der Wissens-Schalter

Der Schalter „Wissen“ über dem Eingabefeld holt Auszüge aus lokalem Wissen (zum Beispiel einer Wikipedia-Kopie auf dem Handy). Das geschieht nur mit lokalen Engines. Standard ist aus.

## Selbst prüfen

Du kannst den Offline-Betrieb mit dem Flugmodus selbst prüfen. Eine Schritt-für-Schritt-Anleitung kommt als Kapitel C25 (noch nicht geschrieben).

## Auch gesucht als

Datenschutz, privat, Daten bleiben auf dem Gerät, Cloud, Internet

## Typische Fragen

- Verlassen meine Daten das Handy?
- Was bedeutet „Online erlauben“?
- Wie nutze ich Heinz UI komplett offline?
- Wo werden meine Unterhaltungen gespeichert?

## Siehe auch

A2, A6, C9 (Online-Modelle, Phase 2), C25 (Privatsphäre prüfen, Phase 2).

## Stand und Status

Aus Projektdokumenten (Konzept, Bedienkonzept, Speicher-Strang). Am Handy bestätigt: Speicherung der Unterhaltungen. Nur simuliert getestet: keine Anfrage nach außen ohne Haken, Rückfrage im Chat.
