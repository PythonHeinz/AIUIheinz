---
id: B4
typ: aufgabe
titel_de: Heinz UI holen und starten
titel_en: Get Heinz UI and start it
stand: 2026-11-30 (Version 1.0)
status: in-arbeit
pfad: außerhalb der App
voraussetzungen: [B2]
tags: [inbetriebnahme]
---

# Heinz UI holen und starten

## Ziel

Die Oberfläche läuft unter `http://localhost:3000`.

## Wozu / wann

Nach der Installation von Termux.

## Voraussetzungen

- B2 erledigt.

## Schritte

1. Hole das Projekt einmalig mit `git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz` (laut README, zu prüfen). Du siehst: einen Ordner `AIUIheinz`.
2. Starte mit `cd ~/AIUIheinz && bash start.sh`. Du siehst: Meldungen zu Ollama und dem Server (zu prüfen).
3. Öffne `http://localhost:3000` im Browser. Du siehst: den Hub.
4. **Empfohlen: der Kurzbefehl `heinz`.** Gib in Termux einmalig ein: `echo "alias heinz='cd ~/AIUIheinz && git pull && bash start.sh'" >> ~/.bashrc && source ~/.bashrc` (laut README). Danach genügt in Termux das Wort `heinz`: Es holt die neueste Fassung (`git pull`), hält das Handy wach, startet Ollama und, falls installiert, LiteRT-LM und dann den Seitenserver. Mehr musst du nach einem Neustart des Handys oder nach einem Absturz nicht tippen. Der Kurzbefehl ist erprobt (Entwickler, 01.12.2026).

## Woran du erkennst, dass es geklappt hat

Der Hub öffnet sich mit den Reitern Chat, Werkzeuge und Einrichten.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Seite lädt nicht | Server läuft nicht | In Termux `heinz` eingeben (oder `cd ~/AIUIheinz && bash start.sh`) |
| `heinz` tut nichts oder meldet einen Fehler bei `git pull` | Kein Netz: `git pull` scheitert, und wegen `&&` startet dann nichts | Mit Netz erneut versuchen oder ohne Update starten: `cd ~/AIUIheinz && bash start.sh` |

## Auch gesucht als

Starten, Server starten, Update holen, Kurzbefehl heinz, Neustart, git pull, nach dem Neustart wieder starten

## Typische Fragen

- Wie starte ich Heinz UI nach einem Neustart?
- Wie hole ich die neueste Version von Heinz UI?
- Was macht der Kurzbefehl heinz?
- Wie starte ich den Server in Termux?

## Siehe auch

B5, B10, B12

## Stand und Status

Gerüst nach dem Auftrag Handbuch (Phase 1). **Status in-arbeit:** Der Text wird erst aus dem Protokoll der frischen Probe auf einem leeren oder zweiten Gerät geschrieben. Angaben mit „zu prüfen“ sind aus den Projektdokumenten übernommen und am Gerät nicht mit diesem Text nachvollzogen.
