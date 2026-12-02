---
titel: "Termux: Server nach Update oder Neustart weg"
typ: stoerung
domaene: it_elektronik
---
# Termux: Server nach Update oder Neustart weg

**Symptom:** Nach einem Android-Update, Neustart oder langer Pause öffnet `localhost:3000` nicht, die Modellliste ist leer oder „Engine nicht erreichbar“.

**Ursache:** Android beendet Prozesse in Termux (Neustart, Speicherdruck, Signal 9). Ollama, LiteRT-LM und `server.py` laufen dann nicht mehr. Die Daten sind nicht weg.

## Schnell beheben

```
 Termux öffnen
      │
      ▼
   heinz            ← startet alles, was fehlt
      │
      ├─ „command not found“ ──► cd ~/AIUIheinz && bash start.sh
      ├─ git pull schlägt fehl (kein Netz) ──► cd ~/AIUIheinz && bash start.sh
      └─ läuft ──► Seite neu laden (http://localhost:3000)
```

1. Termux öffnen, `heinz` eingeben. `start.sh` hält das Handy wach, startet Ollama und LiteRT-LM (nur wenn sie nicht laufen) und danach den Seitenserver.
2. Die Seite im Browser oder in der App **neu laden**. Android entlädt Seiten im Hintergrund, sie startet danach neu.
3. Im Dashboard das Modell neu wählen, falls es nicht geladen wird.

## Prüfen, was läuft

```bash
pgrep -af ollama
pgrep -af "litert-lm serve"
pgrep -af server.py
curl -s -m 2 http://localhost:11434/api/tags | head -c 120
curl -s -m 2 -o /dev/null -w "%{http_code}\n" http://localhost:3000
```

Eine leere Ausgabe heißt: läuft nicht. Dann `heinz` (siehe [[Termux: Server starten, prüfen, beenden]]).

## Wenn `heinz` nicht klappt

| Meldung | Lösung |
|---|---|
| `heinz: command not found` | `.bashrc` ist weg oder Termux ist neu: Kurzbefehl neu einrichten (siehe [[Neues Handy einrichten]], Schritt 2) |
| `git pull` meldet Konflikte oder lokale Änderungen | `cd ~/AIUIheinz && git status`; Änderungen sichern, dann `git stash` und `git pull` |
| `python: not found`, `ollama: not found` oder Bibliotheksfehler nach einem Termux-Update | `pkg update && pkg upgrade -y`, dann `pkg install -y python ollama` |
| Ollama startet, aber `ollama list` ist leer | Modelle fehlen: `ollama pull qwen2.5:3b` |
| Alles da, aber Antworten sehr langsam | Termux war im Hintergrund oder zwei Modelle geladen: `ollama ps`, Modell mit `ollama stop <Name>` entladen, Termux sichtbar lassen |
| Termux-Ordner `~/AIUIheinz` fehlt | Neu einrichten: [[Neues Handy einrichten]] |

## Vorbeugen

- Akku für Termux auf „Nicht eingeschränkt“, Entwickleroption für Unterprozesse bleibt aus (siehe [[Neues Handy einrichten]], Schritt 1).
- Termux nicht aus der Übersicht wegwischen, solange Modelle laufen.
- Vor größeren Updates sichern: [[Heinz UI sichern und Daten retten]].

#heinz #termux #stoerung #server
