# Auftrag: Sicherung der Browserdaten (Hub, Werkzeuge)

Anlass (01.12.2026, Entwickler): Beim Löschen der Websitedaten für `localhost:3200` hat Chrome die Daten von `localhost` insgesamt entfernt; alle Unterhaltungen des Hub waren weg. Browserspeicher gilt hier für alle Ports eines Hosts, es gibt keine Wiederherstellung.

## Ziel
Eigene Daten dürfen nie nur im Browserspeicher liegen. Ein Verlust des Browserspeichers kostet höchstens die Zeit seit der letzten Sicherung.

## Umfang
- Unterhaltungen, Ergebnisse, Einstellungen (`heinz_settings`, Engines ohne Schlüssel), Eigenes aus WikiHeinz („Mein Wiki“), heinzPAD (Pads, Muster), docHeinz (Bibliothek, Leseposition), Sheet-Listen. Nicht: Wikipedia-Import (neu erzeugbar), Medien-Cache, API-Schlüssel (Absicht, siehe Datenschutz).
- Eine Sicherung als eine Datei (`heinz-sicherung-<datum>.json` oder Zip) über das bestehende Backup (`HeinzStore`, Info-Menü); Import stellt alles wieder her.

## Schritte
1. Server-Weg: `server.py` bekommt `POST /api/sicherung` und `GET /api/sicherung`, schreibt nach `data/sicherung/` (außerhalb Browser, nicht im Repo, `.gitignore`). Die Seite sichert automatisch nach Änderungen (mit Verzögerung) und beim Verlassen, solange der Server läuft.
2. Wiederherstellung beim Start: Ist der Browserspeicher leer und liegt eine Sicherung im Server, fragt der Hub „Sicherung wiederherstellen?“.
3. Mehrere Stände (die letzten 7), Größe begrenzt, Datei prüfbar (Version, Zähler).
4. Hinweis im Hub, wenn die letzte Sicherung älter als 7 Tage ist.
5. Tests: Sicherung schreiben, Speicher leeren, wiederherstellen, Rundlauf gleich; Fehlerfälle (Server aus, Datei beschädigt).

## Regeln
Fundament (`lib/store.js`, `server.py`, Hub): nur ein Strang zur Zeit, vorher fragen. Ohne Haken „Online erlauben“ keine Anfrage nach außen (die Sicherung geht nur an `localhost`). Texte EN und DE.
