---
titel: "Termux: Server starten, prüfen, beenden"
typ: anleitung
domaene: it_elektronik
kennzahlen: Seiten (server.py)=3000; Ollama=11434; LiteRT-LM=9379
---
# Termux: Server starten, prüfen, beenden

Drei Dienste laufen in Termux. Normalfall: ein Befehl, `heinz`.

| Dienst | Port | Zweck |
|---|---|---|
| `server.py` | 3000 | liefert die Seiten, speichert Dateien in `data/` |
| Ollama | 11434 | Modelle |
| LiteRT-LM | 9379 | Gemma-Modelle (nur wenn installiert) |

## Starten

```bash
heinz
```

Das ist `cd ~/AIUIheinz && git pull && bash start.sh`. `start.sh` hält das Handy wach, startet Ollama und LiteRT-LM nur, wenn sie nicht laufen, beendet einen alten Seitenserver und startet ihn neu.

Ohne Update oder ohne Netz:

```bash
cd ~/AIUIheinz && bash start.sh
```

Der Seitenserver läuft im Vordergrund und belegt die Termux-Sitzung. Für weitere Befehle eine **zweite Sitzung** öffnen (von links wischen, „New session“).

Nur ein Dienst einzeln:

```bash
nohup ollama serve >/dev/null 2>&1 &
nohup litert-lm serve --cors-origin http://localhost:3000 >/dev/null 2>&1 &
cd ~/AIUIheinz && python server.py
```

## Prüfen

```bash
curl -s -m 2 -o /dev/null -w "Seiten %{http_code}\n" http://localhost:3000
curl -s -m 2 http://localhost:11434/api/tags | head -c 120
curl -s -m 2 http://127.0.0.1:9379/v1/models | head -c 120
ollama ps          # welches Modell ist geladen?
pgrep -af server.py
```

Antwort 200 beziehungsweise JSON heißt: läuft. Keine Ausgabe: läuft nicht (siehe [[Termux: Server nach Update oder Neustart weg]]).

## Beenden

| Was | Befehl |
|---|---|
| Seitenserver (Vordergrund) | in seiner Sitzung Ctrl+C |
| Seitenserver (von woanders) | `pkill -f server.py` |
| Ollama | `pkill ollama` |
| LiteRT-LM | `pkill -f "litert-lm serve"` |
| Ein Modell entladen | `ollama stop qwen2.5:3b` |
| Handy wieder schlafen lassen | `termux-wake-unlock` |

Alles auf einmal: `pkill -f server.py; pkill ollama; pkill -f "litert-lm serve"; termux-wake-unlock`

## Hinweise

- Es soll nur **ein** Modell im Speicher sein (`OLLAMA_MAX_LOADED_MODELS=1` setzt `start.sh`). Zwei große Modelle gleichzeitig führen zu Abstürzen (Signal 9).
- Termux sichtbar lassen oder im Hintergrund mit Wake-Lock; mit Termux im Hintergrund sinkt das Tempo deutlich.
- Optionen des Servers: `python server.py --vitals-interval 0` schaltet die Messwerte aus.

Verwandt: [[Termux: Dateien kopieren und suchen]], [[Heinz UI – Mein Setup]].

#heinz #termux #server #befehle
