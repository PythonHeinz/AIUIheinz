# Auftrag: Serverdateien als Hauptablage im Hub (statt Browserspeicher)

Anlass (01.12.2026, Entwickler): Beim Löschen der Websitedaten für `localhost:3200` hat Chrome die Daten von `localhost` insgesamt entfernt (alle Ports eines Hosts); Unterhaltungen und die eBook-Bibliothek in docHeinz waren weg, es gibt keine Wiederherstellung. **Entscheidung des Entwicklers:** Modelle, Zuweisungen und Einstellungen sowie die eBooks sollen nicht im Browser gespeichert werden.

## Ziel
Im Hub liegt alles, was der Entwickler behalten will, als Dateien in `data/` auf dem Handy (Termux, vom Server geschrieben). Der Browser hält höchstens eine schnelle Kopie und kann jederzeit geleert werden, ohne dass etwas verloren geht.

## Ausnahme
INCIheinz (eigenständige App, Pages-Adresse) bleibt beim Browserspeicher; dort sind Import und Export wesentliche Funktionen (Sicherung als Datei, Bestandstabelle als CSV). Ein regelmäßiger Hinweis zum Sichern ist dort ausreichend.

## Umfang (Reihenfolge nach Wichtigkeit)
1. **Modelle und Zuweisungen:** Auswahl je Modus/Werkzeug, eigene Engines (`heinz_engines`, Schlüssel getrennt und nur auf dem Gerät), Einstellungen (`heinz_settings`), Presets, Wissensschalter.
2. **eBooks (docHeinz):** Bibliothek, Dateien, Leseposition, Notizen, Lesezeichen; die Bücher selbst als Dateien unter `data/` (nicht als Blob im Browser), der Browser holt sie über den Server.
3. **Unterhaltungen, Ergebnisse, Postfach:** wie bisher aus `HeinzStore`, aber mit dem Server als Hauptablage.
4. **Eigenes aus WikiHeinz („Mein Wiki“), heinzPAD (Pads, Muster), Sheet-Listen.**
Nicht: Wikipedia-Import als Browserdatenbank (Variante B liest die ZIM auf dem Server; Variante A ist neu erzeugbar), API-Schlüssel in Sicherungsdateien (Datenschutz).

## Schritte
1. **Entwurf (Fundament, Freigabe des Entwicklers vorher):** Ablageschicht in `lib/store.js`: austauschbarer Speicher-Teil (`setBackend`, schon vorgesehen) bekommt einen Server-Teil: Lesen beim Start vom Server, Schreiben nach jeder Änderung (mit Verzögerung), Browser nur Zwischenspeicher. Server: `GET/PUT /api/speicher/<bereich>` in `server.py`, Dateien in `data/speicher/`, atomar geschrieben (erst Temp-Datei, dann umbenennen), Pfade nur aus festen Bereichsnamen, nie vom Client (Regel wie bei der ZIM).
2. **Wiederherstellung:** Ist der Browserspeicher leer, liest die Seite einfach vom Server; kein Sonderweg nötig.
3. **Mehrere Stände:** Server hält die letzten 7 Tagesstände je Bereich (`data/speicher/_alt/`), Größe begrenzt.
4. **Ohne Server:** Läuft der Hub ohne `server.py` (reine Dateiauslieferung), bleibt der Browserspeicher wie heute, mit deutlichem Hinweis „nicht gesichert“.
5. **eBooks:** Import legt die Datei auf dem Server ab; Bibliothek und Leseposition als Dateien; das Löschen im Browser betrifft nur den Zwischenspeicher.
6. **Tests:** Schreiben, Browserspeicher leeren, Rundlauf gleich; Server aus; beschädigte Datei; gleichzeitige Seiten; Berechtigungen (nur `localhost`, keine Anfrage nach außen).

## Regeln
Fundament (`lib/store.js`, `server.py`, Hub): nur ein Strang zur Zeit, vorher mit dem Entwickler abstimmen. Ohne Haken „Online erlauben“ keine Anfrage nach außen (der Server liegt auf dem Gerät). Texte EN und DE. `data/` bleibt in `.gitignore`. Bei Änderungen an `HeinzStore` die Tests `test_store.py` und die Seitentests erweitern.

## Nachtrag 05.12.2026 (Strang AIUIheinz-Sicherung)
Der Entwickler will Chrome regelmäßig leeren und wünschte eine Gesamtsicherung (Variante A, Entscheidung 05.12.2026, 09:27): Werkzeug `tools/sicherung/` mit `lib/shared/sicherung.js` sichert alle Browserdatenbanken der Werkzeuge in eine Datei und spielt sie wieder ein. Es ergänzt die Serverablage aus Stufe 1 und ersetzt sie nicht; die Punkte 2 (eBooks als Serverdateien), 3 und 4 des Umfangs bleiben offen. Siehe `ENTWICKLUNGSVERLAUF.md` 05.12.2026.
