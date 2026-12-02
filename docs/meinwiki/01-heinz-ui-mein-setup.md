---
titel: "Heinz UI – Mein Setup"
typ: begriff
domaene: it_elektronik
kennzahlen: Seiten (server.py)=3000; Ollama=11434; LiteRT-LM=9379
---
# Heinz UI – Mein Setup

Die Übersicht über mein eigenes Heinz-UI-System. Von hier gehe ich zu den Anleitungen. Alle Seiten sind kurz und für mich geschrieben, nicht für andere Nutzer (dafür gibt es das Handbuch in der App).

## Das Setup auf einen Blick

```
 Pixel 9 Pro
 └─ Termux
     ├─ Ollama          Port 11434   Modelle (qwen2.5:3b u. a.)
     ├─ LiteRT-LM       Port 9379    Gemma (nur wenn installiert)
     └─ server.py       Port 3000    liefert die Seiten, speichert in data/
          ▲
          └─ Browser oder App:  http://localhost:3000  (Hub)
```

| Was | Wert |
|---|---|
| Gerät | Pixel 9 Pro (Termux, Android) |
| Projektordner am Handy | `~/AIUIheinz` |
| Repo (maßgebliche Fassung) | GitHub `PythonHeinz/AIUIheinz`, Zweig `main` |
| Klon am PC (nur lesen) | `%USERPROFILE%\Toolsbyclaude\AIUIheinz\repo` |
| Kurzbefehl | `heinz` (holt Update, startet alles) |
| Oberfläche | `http://localhost:3000` |
| Daten (nicht im Repo) | `~/AIUIheinz/data/` |

## Wenn etwas ist

- Alles weg nach Update oder Neustart: [[Termux: Server nach Update oder Neustart weg]]
- Handy verloren oder neu: [[Neues Handy einrichten]]
- Vorher vorsorgen: [[Heinz UI sichern und Daten retten]]
- Befehle für Dateien: [[Termux: Dateien kopieren und suchen]]
- Server starten und beenden: [[Termux: Server starten, prüfen, beenden]]

## Merksätze

- Erst `heinz`, dann nachdenken. Der Kurzbefehl startet alles Fehlende.
- Mein Wiki und eigene Daten sind **nicht** im Repo und nicht im App-Backup. Sie extra sichern.
- API-Schlüssel gehören in den Passwortmanager, nie in eine Wikiseite.

#heinz #setup #termux
