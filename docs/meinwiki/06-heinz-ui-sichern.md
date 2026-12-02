---
titel: "Heinz UI sichern und Daten retten"
typ: anleitung
domaene: it_elektronik
---
# Heinz UI sichern und Daten retten

Was ich regelmäßig sichern muss, damit ein verlorenes Handy ([[Neues Handy einrichten]]) nur Arbeit macht, aber nichts kostet. Gesichert wird **ohne Cloud**: Dateien auf den PC.

## Was liegt wo

| Inhalt | Wo | Gesichert durch |
|---|---|---|
| Programm | Repo `PythonHeinz/AIUIheinz` | GitHub (`git clone`) |
| Unterhaltungen, Konfigurationen, Zuweisungen, Einstellungen | Speicher der App im Browser (und Spiegel auf dem Server) | **App-Sicherung** (Schritt 1) |
| API-Schlüssel | App-Speicher | nur mit Haken in der Sicherung, sonst Passwortmanager |
| Mein Wiki | App-Speicher von WikiHeinz | **eigener Export** (Schritt 2), nicht in der App-Sicherung |
| Bücher und Markierungen (docHeinz) | App-Speicher | docHeinz-Export (Buch oder Notizen) |
| Wikipedia, T4-Wiki, Bilder | `~/AIUIheinz/data/wiki/` | Ordner kopieren (Schritt 3) |
| Tabellen, Messwerte | `~/AIUIheinz/data/` | Ordner kopieren (Schritt 3) |
| Ollama-Modelle | `~/.ollama` | nicht sichern, neu laden |

## 1. App-Sicherung

1. Dashboard › App › Info, Sicherung, Update.
2. Haken „API-Schlüssel einschließen“ nur setzen, wenn ich die Datei sicher aufbewahre. Haken „Bilder einschließen“ nach Bedarf.
3. **Sicherung exportieren**. Es entsteht `heinz-ui-backup-<Datum>.json`.
4. Datei zum PC kopieren (siehe [[Termux: Dateien kopieren und suchen]]).

Der Import **ersetzt** den Stand auf dem Zielgerät, er mischt nicht.

## 2. Mein Wiki exportieren

WikiHeinz › Mein Wiki › Export (JSON) für das Wiederherstellen, Export (Markdown) zum Lesen. WikiHeinz meldet „Seit dem letzten Export geändert“, wenn es wieder Zeit ist.

## 3. Datenordner kopieren

```bash
termux-setup-storage          # einmalig
cd ~/AIUIheinz
tar czf ~/storage/downloads/heinz-data-$(date +%F).tar.gz data
```

Wiederherstellen auf dem neuen Handy:

```bash
cd ~/AIUIheinz
tar xzf ~/storage/downloads/heinz-data-<Datum>.tar.gz
```

Die Wikipedia-Datei ist am schnellsten aus der Sicherung zurück, das Neuholen des T4-Wikis mit Bildern dauert lange (445 MB).

## Rhythmus

- Nach größeren Änderungen an Konfigurationen: App-Sicherung.
- Wöchentlich: Mein Wiki exportieren.
- Vor Updates und vor jeder Reise: alles, plus Passwortmanager prüfen.

Die Dateien am PC in einen Ordner `Heinz-Sicherung\<Datum>` legen.

#heinz #sicherung #backup
