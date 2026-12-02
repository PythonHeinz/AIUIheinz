---
titel: "Neues Handy einrichten"
typ: anleitung
domaene: it_elektronik
---
# Neues Handy einrichten

Ziel: Auf einem neuen oder zurückgesetzten Handy läuft Heinz UI wieder wie vorher. Dauer etwa eine Stunde, mehr, wenn viele Modelle neu geladen werden. Vorher lesen: [[Heinz UI sichern und Daten retten]] (was du von der Sicherung brauchst).

## Du brauchst

- Termux aus **F-Droid** (nicht aus dem Play Store, dort ist es veraltet). Optional Termux:API aus derselben Quelle.
- WLAN und Strom.
- Die letzte Sicherungsdatei `heinz-ui-backup-<Datum>.json` und, falls vorhanden, Export von Mein Wiki und Ordner `data/` (auf dem PC oder in den Downloads).
- API-Schlüssel aus dem Passwortmanager.

## 1. Android vorbereiten

1. Einstellungen › Akku › Termux: **Nicht eingeschränkt**.
2. Entwickleroptionen: Beschränkungen für Unterprozesse deaktivieren (sonst beendet Android Ollama und Server, siehe [[Termux: Server nach Update oder Neustart weg]]).
3. Termux öffnen, einmal `termux-setup-storage` eingeben und den Zugriff erlauben (Ordner `~/storage/downloads`).

## 2. Projekt und Ollama

```bash
pkg update -y && pkg install -y git python
git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz
pkg install -y ollama
```

Kurzbefehl einrichten, danach gilt: `heinz` startet alles.

```bash
echo "alias heinz='cd ~/AIUIheinz && git pull && bash start.sh'" >> ~/.bashrc && source ~/.bashrc
```

## 3. Modelle laden

```bash
ollama serve &          # falls Ollama noch nicht läuft
ollama pull qwen2.5:3b
ollama list
```

Meine weiteren Modelle trage ich hier ein: ______ (Vorlage: `ollama list` am alten Gerät oder der Abschnitt Modelle im Hub unter „Modelle“). Mit „Online erlauben“ lassen sich Ollama-Modelle auch in der App laden (Hub › Modelle › Verwalten).

## 4. LiteRT-LM (nur wenn ich Gemma darüber nutze)

1. `litert-lm` wie auf dem alten Gerät installieren (Befehl hier eintragen: ______).
2. Modell importieren: `litert-lm import --from-huggingface-repo <Repo>`. In Termux bricht das nach dem Download mit `os has no attribute link` ab. Dann das Hilfsskript benutzen, das `os.link` abfängt (Ablage: ______; Hintergrund steht in `docs/agent/TECHNIK.md`).
3. Gestartet wird LiteRT-LM von `start.sh` mit `--cors-origin http://localhost:3000`; ohne diesen Schalter blockiert der Browser die Aufrufe.

## 5. Starten und Daten zurückholen

```bash
heinz
```

1. Browser: `http://localhost:3000`. Hub erscheint. Bei Bedarf „Zum Startbildschirm hinzufügen“ (App). App und Browsertab haben getrennten Speicher: die Sicherung in dem einspielen, den ich benutze.
2. Dashboard › App › Info, Sicherung, Update › **Sicherung importieren**. Die Datei wählen und bestätigen. Der Import **ersetzt**, er mischt nicht.
3. Fehlen Schlüssel (Sicherung ohne Haken gemacht): im Dashboard unter Verbindung & Datenschutz neu eintragen.
4. WikiHeinz › Mein Wiki › **Wiederherstellen**: die Export-Datei (JSON) wählen.
5. Wikipedia und andere Wissensquellen: `data/wiki/` vom PC zurückkopieren (siehe [[Termux: Dateien kopieren und suchen]]) oder die Wikipedia-Datei neu importieren. Der Server importiert Dateien im Ordner `data/wiki` selbst im Hintergrund.

## Prüfen

```bash
curl -s http://localhost:11434/api/tags | head -c 200     # Ollama antwortet
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000    # 200
```

Im Dashboard ein Modell wählen, „Hallo“ senden. Kommt eine Antwort, ist alles da. Danach das Dashboard-Menü, die Konfigurationen und die Zuweisung für den Heinz Chat ansehen (Teil der Sicherung).

#heinz #termux #neues-handy #sicherung
