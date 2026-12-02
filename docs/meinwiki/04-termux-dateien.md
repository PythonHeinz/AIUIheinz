---
titel: "Termux: Dateien kopieren und suchen"
typ: anleitung
domaene: it_elektronik
---
# Termux: Dateien kopieren und suchen

Die Befehle, die ich im Projekt wirklich brauche. Projektordner am Handy: `~/AIUIheinz`.

## Orientieren

| Ziel | Befehl |
|---|---|
| Wo bin ich? | `pwd` |
| In einen Ordner | `cd ~/AIUIheinz` |
| Eine Ebene hoch | `cd ..` |
| Inhalt mit Größen | `ls -lh` |
| Versteckte Dateien | `ls -la` |
| Belegter Platz eines Ordners | `du -sh ~/AIUIheinz/data` |
| Freier Speicher | `df -h ~` |

## Zugriff auf die Handy-Ordner

Einmalig `termux-setup-storage`. Danach liegen die Downloads unter `~/storage/downloads`, die Bilder unter `~/storage/pictures`.

## Kopieren und verschieben

```bash
cp datei.txt ~/storage/downloads/              # eine Datei kopieren
cp -r ~/AIUIheinz/data ~/storage/downloads/heinz-data   # Ordner kopieren
mv alt.txt neu.txt                             # umbenennen
mv datei.txt ~/storage/downloads/              # verschieben
mkdir -p ~/AIUIheinz/data/wiki                 # Ordner anlegen
```

`rm datei` löscht **endgültig**, es gibt keinen Papierkorb. `rm -r` löscht Ordner samt Inhalt: vorher mit `ls` prüfen.

## Vom Handy zum PC und zurück

1. Handy per USB anschließen, Modus „Dateiübertragung“.
2. Am Handy nach `~/storage/downloads` kopieren, am PC im Ordner „Download“ des Handys abholen.
3. Zurück genauso: Datei in „Download“ legen, in Termux `cp ~/storage/downloads/datei ziel/`.
4. Große Wissensdateien (zum Beispiel `wikipedia-de.jsonl.gz`) nach `~/AIUIheinz/data/wiki/` kopieren; der Server importiert sie im Hintergrund.

## Suchen

```bash
find ~/AIUIheinz -name "*.md"                              # Dateien nach Namen
find ~/AIUIheinz -name "*wiki*" -not -path "*/data/*"      # ohne Datenordner
find ~/AIUIheinz -mtime -1                                 # in den letzten 24 Stunden geändert
grep -rn "Suchwort" ~/AIUIheinz/docs                       # Text in Dateien
grep -rln "Suchwort" ~/AIUIheinz --include="*.js"          # nur die Dateinamen
grep -rni "suchwort" ~/AIUIheinz/docs/agent/STAND.md       # ohne Groß/Klein
```

Einmal `pkg install -y ripgrep` macht `rg "Suchwort" ~/AIUIheinz` schneller und übersichtlicher.

## Lesen und bearbeiten

| Ziel | Befehl |
|---|---|
| Datei ansehen | `cat datei` oder seitenweise `less datei` (Beenden mit `q`) |
| Anfang oder Ende | `head -20 datei`, `tail -20 datei` |
| Live mitlesen | `tail -f datei` (Ctrl+C beendet) |
| Bearbeiten | `nano datei` (Speichern Ctrl+O, Beenden Ctrl+X) |
| Stand des Projekts | `cd ~/AIUIheinz && git status`, `git log --oneline -5` |

## Am PC (nur lesen)

Der Klon `%USERPROFILE%\Toolsbyclaude\AIUIheinz\repo` wird nur gelesen. In der Eingabeaufforderung: `git pull` zum Aktualisieren, `dir /s /b *.md` listet Markdown-Dateien, `findstr /s /i /n "Suchwort" *.md` sucht Text.

Weiter: [[Termux: Server starten, prüfen, beenden]], [[Heinz UI sichern und Daten retten]].

#heinz #termux #befehle #dateien
