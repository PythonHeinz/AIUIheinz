# Mein Wiki: persönliche Anleitungen

Kurze Anleitungen für den Entwickler selbst (nicht für andere Nutzer; die stehen im Handbuch `docs/benutzer/`). Jede Seite ist eine Markdown-Datei mit Kopf (`titel`, `typ`, `domaene`), höchstens ein bis zwei DIN-A4-Seiten lang, verlinkt mit `[[Titel]]`, mit Schlagwörtern `#wort` in der letzten Zeile. So liest WikiHeinz sie als eigene Seiten ein und alle Werkzeuge, die an WikiHeinz teilhaben, finden sie über die Suche.

| Datei | Seite | Typ |
|---|---|---|
| `01-heinz-ui-mein-setup.md` | Übersicht, Eckdaten, Einstieg | begriff |
| `02-neues-handy-einrichten.md` | Handy verloren oder neu: alles wieder einrichten | anleitung |
| `03-termux-server-weg.md` | Server nach Update oder Neustart weg | stoerung |
| `04-termux-dateien.md` | Dateien kopieren, verschieben, suchen | anleitung |
| `05-termux-server-starten.md` | Server starten, prüfen, beenden | anleitung |
| `06-heinz-ui-sichern.md` | Was ich sichern muss und wie | anleitung |

## In WikiHeinz einlesen

1. `heinz-meinwiki.json` in die Downloads legen: in Termux `cp ~/AIUIheinz/docs/meinwiki/heinz-meinwiki.json ~/storage/downloads/` (nach `git pull`; einmalig `termux-setup-storage`).
2. WikiHeinz › Mein Wiki › **Wiederherstellen**, die Datei wählen. Meldung: „6 Seiten wiederhergestellt.“ Vorhandene Seiten gleichen Titels werden überschrieben, andere bleiben.
3. Danach WikiHeinz › Fragen oder die Suche testen: „Wie starte ich den Server?“

## Pflege

- Die Markdown-Dateien sind die Quelle. Nach jeder Änderung `python3 tools/handbuch/make_meinwiki.py` ausführen; dabei entsteht `heinz-meinwiki.json` neu (der Test `tests/test_meinwiki.py` prüft das).
- Änderungen, die ich am Handy in Mein Wiki mache, gehen nicht zurück in diese Dateien: erst exportieren und hier einarbeiten, sonst überschreibt das nächste Wiederherstellen sie.
- Keine Schlüssel, Kennwörter oder Kontodaten in Seiten.
- Bilder: Fotos eigener Seiten sind in WikiHeinz noch nicht eingebaut (Etappe 3 im Strang AIUIheinz-WikiHeinz). Bis dahin stehen Skizzen als Text in Codeblöcken; sobald es Fotos gibt, kommen Aufnahmen (zum Beispiel der Android-Einstellungen) als `medien` dazu.
