# AUFTRAG Picco (Strang AIUIheinz-Picco)

Angelegt 10.12.2026. Gebaut wurde bisher im Claude-Projekt „Boox picco esp32“ (anderes Projekt, gleicher Entwickler). Diese Datei ist die Übergabe, damit ein Strang im Projekt „AIUIheinz“ dort weitermachen kann. Startsatz: „AIUIheinz-Picco: nach `docs/agent/AUFTRAG_Picco.md`.“

## Ziel
Der BOOX Picco (E-Ink-Reader, ESP32-S3, 480 × 800 Touch, BLE 5) wird zum **Dashboard von Heinz UI**. Das Handy schickt Inhalte per **Bluetooth LE** (Web Bluetooth aus Chrome, Werkzeug `tools/picco`). Kein PC und kein Heimnetz im Betrieb, auch unterwegs. **Der Picco bleibt ein Reader** (Bücher von SD), das Dashboard ist nur ein zusätzlicher Menüpunkt. Später: kleine Apps (z. B. Schach), Posteingang, Kalender, RSS, Bilder für den Sperrbildschirm, eine Android-Begleit-App für Sync im Hintergrund.

## Zwei Teile
1. **App (dieses Repo):** `tools/picco/` (Insel nach `NEUES_WERKZEUG.md`), Reiter Einkaufsliste und Notizen (mehrere, höchstens 19), „Alles senden“, „Diese Seite am Picco löschen“, Übernahme der am Picco abgehakten Artikel. Reine Logik in `mod/rahmen.js` (Format), `mod/funk.js` (Web Bluetooth), `mod/liste.js`, `mod/notizen.js`. Tests: `tests/test_picco.py` (simuliertes Bluetooth). Handytest: `docs/HANDYTEST.md`, Abschnitt Picco.
2. **Firmware (nicht in diesem Repo):** Fork von CrossPoint 2.0.0, Branch `heinz-dashboard`, nur lokal auf dem Notebook des Entwicklers unter `Toolsbyclaude\Picco\dashboard-dev` (Notizen dort in `SETUP-NOTES.md`). Gebaut mit PlatformIO (Umgebung `picco`), nur aus PowerShell. **Geflasht wird nur die App-Partition ab `0xE0000`**, nie `erase-flash`, nie `0x0` oder `0x10000`, und nur nach ausdrücklicher Freigabe des Entwicklers. Rückweg: offizielle `crosspoint-2.0.0-picco.bin` an `0xE0000`. Sicherung der Werksfirmware liegt in `Toolsbyclaude\Picco\picco-backup`.

## Schnittstelle App ↔ Picco (fest, beide Seiten müssen passen)
- GATT-Dienst `7b3e1000-6c1a-4e4b-9f6d-2a5c8e1d4b01`, Gerätename beginnt mit `Picco`.
- `…1001…` Text (schreiben mit Antwort). Rahmen = 1 Flag-Byte (3 einzeln, 1 erster, 0 mitte, 2 letzter) + bis 180 Bytes UTF-8, höchstens 16 KB je Sendung.
- Inhalt: `# Titel`, optional `@ Zeit`, Leerzeile, Text. **Eine Seite je Titel**, höchstens 20 Seiten, gespeichert auf SD. Leerer Text löscht die Seite. `Einkauf` (EN `Shopping`) ist die Einkaufsliste mit Zeilen `[ ] Artikel` / `[x] Artikel`.
- `…1002…` Status (lesen, notify): `bereit;akku=NN`, `empfangen`, `geloescht`.
- `…1003…` Haken (lesen, notify, höchstens 512 Bytes): am Picco abgehakte Artikel der Einkaufsliste, einer pro Zeile. Die App setzt nur Haken, nimmt nie welche weg.
- Ab Firmware v0.5 (Abgleich): `…1004…` Steuerung (schreiben): ein Befehl je Schreibvorgang, `uhr=<UTC-Sekunden>` stellt die Uhr (Status danach `uhr-gestellt`). `…1005…` Inhalt (lesen, höchstens 512 Bytes): je Seite eine Zeile `<ID-Hash><Inhalts-Hash>`, je 8 Hex-Ziffern, FNV-1a 32 Bit; ID wie `idFuerTitel` in `mod/rahmen.js`, Inhalts-Hash über die Nachricht ohne `@`-Zeilen. `…1006…` Aktion (lesen, notify): `<Zähler>;<Aktion>`, bisher nur `abgleich` (Tipp am Picco auf die Bluetooth-Zeile). Kopfzeilen `! schluessel=wert` nach dem Titel sind erlaubt (Seitenoptionen, noch ohne Wirkung). Die App gleicht beim Verbinden ab und löscht am Picco nur Seiten, die sie selbst einmal gesendet hat (`heinz_picco_gesendet`).
- Bluetooth am Picco läuft nur, solange das Dashboard offen ist (ab v0.3: aus nach 2 Minuten ohne Handy). Chrome trennt, wenn die App in den Hintergrund geht (Grenze von Web Bluetooth).

## Stand 10.12.2026
- Am Gerät bestätigt: v0 (Text, Liste, Umlaute), v0.2 (Seiten je Titel, Löschen, Symbol vor „Dashboard“), v0.3 (Abhaken per Touch, Rückmeldung an die App), v0.3.1 geflasht (Absturz beim Zurück: NimBLE löschte einen internen Timer, jetzt nur gestoppt).
- Firmware v0.4 geflasht 10.12.2026 02:30 (lokaler Commit `0f9b00ec`): Übersicht zuerst (Einkauf oben, darunter Notizen mit Empfangszeit; Zurück → Übersicht, zweites Zurück → Menü), Scrollen um etwa zwei Drittel Bildschirm mit Balken rechts statt Seitenanzeige, Einkaufsliste 18 pt mit großen Kästchen (ganze Zeile tippbar), Hinweis „Bluetooth: off (tap here to connect)“ wird gezeichnet und schaltet per Tipp wieder ein. Schriftgröße und Scrollweite sind leicht anpassbar.
- 10.12.2026 abends am Gerät bestätigt: v0.4.1 (Übersicht, Scrollen, Liste 20 % kleiner, Bluetooth-aus-Hinweis nach 2 Minuten ohne Handy, spätestens 10 Minuten bei stummem Handy), Löschen von Notizen und Liste am Picco.
- App: mehrere Notizen, „Alles senden“, Notiz lange drücken → nur „Löschen“ (auch am Picco, wenn verbunden). Einkaufsliste bleibt vorerst eine einzige.
- Nächstes Thema (Entwickler): welche Inhalte auf den Picco (Posteingang, Kalender, RSS, EPUBs) und automatischer Abgleich beim Verbinden (Handshake/Sync).

## Nächster Wunsch (Entwickler 10.12.2026)
EPUBs aus dem Hub direkt auf den Picco: Texte aus `convert2` (als EPUB) und Fotos-als-Buch aus `docHeinz` per Knopf „An Picco senden“. Weg: WLAN-Upload von CrossPoint („File transfer“, Webserver am Picco; unterwegs über den Hotspot des Handys), nicht Bluetooth (zu langsam für MB). Zu prüfen: Upload-Schnittstelle des CrossPoint-Webservers, CORS (eventuell über `server.py` am Handy weiterreichen), wie der Picco im Hotspot gefunden wird. Noch nicht geplant oder gebaut.

## Regeln für den Strang
- App-Änderungen auf `main` (Wunsch des Entwicklers: kommt per Update-Knopf), sonst Regeln aus `PROJEKTANWEISUNG.md`.
- Das Format oben nur zusammen mit der Firmware ändern; ältere Firmware muss mit neuer App weiter funktionieren (fehlende Characteristic = still ohne die Funktion).
- Firmware-Arbeit braucht das Notebook des Entwicklers (Build, Flash über USB, COM-Port).

## Kalender (11.12.2026, Strang AIUIheinz-Picco-Kalender)
Die Seiten „Kalender“ und „Gleich“ (`! prio=1`) baut `tools/picco/mod/kalender.js` aus Heinz' Google-Kalender (geheime iCal-Adresse, Abruf über `POST /api/kalender`, siehe `ENTWICKLUNGSVERLAUF.md` 11.12.2026). Sie gehen wie Notizen in die Sendeliste (`allePaket()`), der Abgleich beim Verbinden sendet sie nur bei geändertem Inhalt. Am Format in `mod/rahmen.js` und an der Firmware ändert das nichts. Die Titel „Kalender“, „Calendar“ und „Gleich“ sind für Notizen reserviert.

## Bücher per WLAN (11.12.2026, Stufe 2)

- Reiter „Bücher“ in `tools/picco`, Logik in `mod/buch.js`. Schnittstelle: Steuerbefehle `wlan=an` / `wlan=aus`, Statuswörter `wlan-verbinde`, `wlan=<IP>`, `wlan-fehler`, `wlan-aus` (Firmware ab v0.14). Upload `POST http://<IP>/upload?path=/`, Multipart-Feld `file`.
- Nächster Schritt: Bücher aus convert2 und docHeinz direkt anbieten.

## Monatskalender (11.12.2026)

- Versteckte Seite „_termine“ (`kalender.js`: `SEITE_TERMINE`, `termineText`), Format je Zeile `JJJJMMTT HH:MM Titel` bzw. `JJJJMMTT - Titel`, Fenster 31 Tage zurück bis 92 voraus. Die Firmware ab v0.14 öffnet mit der Kachel „Kalender“ ein Monatsblatt daraus.

## Buch mit einem Tipp (11.12.2026)

- Steuerbefehle für den Bildschirm am Picco (Firmware ab v0.15): `buch=<Titel>`, `buch=fertig`, `buch=fehler`. Senden verbindet selbst per Bluetooth. Entscheidung des Entwicklers: keine CrossPoint-Menüs mehr zeigen, alles eigene Menüs; Reihenfolge: WLAN-Kachel, dann Einstellungen, Dateien, Bibliothek.

## Buch über den Heinz-Server (11.12.2026)

- Am Handy kam der direkte Upload aus der App nicht beim Picco an (Abbruch nach 0,6 s, 0 Byte), obwohl der Picco im WLAN vom PC aus erreichbar war. Neu: `POST /api/picco/buch?ip=&name=` in `server.py` reicht das EPUB an `http://<ip>/upload?path=/&overwrite=1` weiter (nur private IPv4, höchstens 64 MB). Die Seite nimmt diesen Weg, wenn der direkte Versuch ohne gesendetes Byte scheitert.
