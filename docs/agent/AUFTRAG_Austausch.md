# Auftrag: Austausch (Strang AIUIheinz-Austausch)

Stand 19.12.2026. Konzept geklärt, **nichts gebaut**. Der Strang berührt das Fundament (`phoneproxy.py`, `server.py`, `lib/shared/`).

## Zuerst
Dem Entwickler in wenigen Sätzen sagen, was gebaut werden soll, und auf sein Los warten. Vor jedem Eingriff ins Fundament Root fragen. Antworten kurz (er liest am Handy). Nicht vorab bauen.

## Ziel
Inhalte, die der Entwickler am Pixel angelegt oder begonnen hat, bearbeitet er am Tablet weiter. Was er am Tablet überarbeitet hat, liest er unterwegs am Pixel. **Nur reiner Text.** Bücher und Bilder sind ausdrücklich nicht Teil des Austauschs. Drive oder andere Clouds sind kein Thema (Entscheidung 19.12.2026).

## Ausgangslage
- Die Daten der Werkzeuge liegen im Browser des jeweiligen Geräts; der Server auf dem Pixel kann sie nicht lesen.
- Das Tablet ist ein dünner Client über `phoneproxy.py`. Dort ist die Serversicherung aus, der Pixel bleibt der Stamm und darf von nichts am Tablet betroffen sein.
- Wiederverwendbar: `lib/shared/sicherung.js` (`exportAll`) und die Werkzeug-Sicherungen mit „Einspielen löscht nichts“ (z. B. `tools/szenenwerkstatt/mod/sicherung.js`, Format `heinz-szenenwerkstatt`).

## Beschlossen (Entwickler, 19.12.2026)
- Hinweg (Pixel → Tablet) **und Rückweg** (Tablet → Pixel).
- Der Knopf „Bereitstellen“ bietet die Auswahl **einzelner Werkzeuge oder aller**.
- Nur reiner Text, keine Bücher, keine Bilder.
- Kein Drive, keine Cloud.

## Vorschlag (noch nicht im Einzelnen bestätigt): Ablage mit zwei Fächern auf dem Pixel-Server
- `data/austausch/vom-handy/<werkzeug>.json` und `data/austausch/vom-tablet/<werkzeug>.json`. Jedes Paket trägt Zeitstempel und Absendergerät.
- **Bereitstellen** (an beiden Geräten gleich bedient): Auswahl „Alle“ oder einzelne Werkzeuge, das Textpaket geht ins eigene Fach. Der Pixel schreibt direkt, das Tablet über den Durchreicher, aber nur nach `vom-tablet/`.
- **Holen** (an beiden Geräten): zeigt die Pakete des anderen Fachs mit Datum und Vorschau (neu, vorhanden, neuer, älter). Behalten oder Ersetzen wählt der Entwickler, gelöscht wird nichts.
- Der Durchreicher bekommt genau zwei Pfade: Lesen aus `vom-handy/`, Schreiben nach `vom-tablet/`. Der Datenbestand des Pixel bleibt für das Tablet gesperrt.
- Am Pixel zeigt eine Meldung (Glocke wie bei „nutzt deine KI“), dass ein Paket vom Tablet wartet.

## Umfang (nur Text), vom Entwickler zu bestätigen
Szenenwerkstatt (Stücke, Szenen, Figuren), Companions (Personen als Text, ohne Bilder), Mein Wiki (nur die eigenen Seiten, nicht importierte Handbücher und Wikipedia-Daten), Filter (Eingaben und Ergebnisse), docHeinz nur Notizen und Leseposition, falls gewünscht. Weitere Werkzeuge nur auf Wunsch. API-Schlüssel und Modelleinstellungen sind nie im Paket.

## Zu klären
- Konflikte bei Arbeit auf beiden Geräten: je Eintrag der Zeitstempel (falls die Einträge ein Änderungsdatum tragen, sonst das Paketdatum), Vorschau zeigt „neuer/älter“, entschieden wird per Tipp. Prüfen, welche Werkzeuge ein Änderungsdatum je Eintrag haben.
- Größenlimit je Paket.
- Der Rückweg geht nur, wenn das Tablet den Pixel erreicht (Heimnetz oder Hotspot): Paket bereitstellen, bevor er aus dem Haus geht. Die Datei-Sicherung der Werkzeuge bleibt als Notweg.

## Schritte
1. Schnittstelle festlegen (zwei Pfade, Fächer, Paketformat mit Zeitstempel und Gerät), in `TECHNIK.md` beschreiben, vorher Root fragen (Fundament).
2. Gemeinsame Funktionen in `lib/shared/` (Paket schreiben, Pakete listen, Vorschau, Einspielen auf Basis der Sicherungslogik); die Werkzeuge rufen sie nur auf.
3. Knöpfe „Bereitstellen“ (mit Auswahl) und „Holen“, zuerst im Hub (Einrichten), dann je Werkzeug, wo sinnvoll.
4. Zuerst die Szenenwerkstatt anbinden, dann Companions, Mein Wiki, Filter.
5. Tests mit simuliertem Pixel-Server und simuliertem Tablet (Playwright), inklusive Sperre: Das Tablet darf nie in den Datenbestand des Pixel schreiben. `bash tests/run_all.sh` grün.
6. Handbuch anpassen (C44 und ein Kapitel zum Tablet), `STAND.md`, `ENTWICKLUNGSVERLAUF.md`, bei Fallstricken `TECHNIK.md`.

## Nicht Teil des Auftrags
Laufender automatischer Abgleich, Konten, Cloud-Speicher (auch Drive), Bücher und Bilder, Änderung der Browser-Speicherung der Werkzeuge.

## Handytest (später, vom Entwickler)
1. Am Pixel „Bereitstellen“ (Szenenwerkstatt), am Tablet „Holen“: Stück, Szenen und Figuren vollständig da?
2. Am Tablet eine Szene ändern, „Bereitstellen“. Am Pixel „Holen“: Vorschau zeigt die geänderte Szene als neuer, Einspielen übernimmt sie.
3. Prüfen, dass der Pixel zwischendurch unverändert bleibt, solange nichts eingespielt wurde.
