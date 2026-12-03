---
id: A2
typ: konzept
titel_de: So hängt alles zusammen
titel_en: How everything fits together
stand: 2026-11-30 (Version 1.0)
status: beta
pfad: außerhalb der App
voraussetzungen: [A1]
tags: [überblick, aufbau, engine]
---

# So hängt alles zusammen

## Die Teile

Auf dem Handy arbeiten drei Programme zusammen, die in **Termux** laufen, und ein Browser, der die Oberfläche zeigt.

```
Handy
├─ Termux
│   ├─ Ollama        (Modell-Engine)      Adresse localhost:11434
│   ├─ LiteRT-LM     (zweite Engine)      Adresse 127.0.0.1:9379 (optional)
│   └─ Seitenserver  (liefert die Seiten) Adresse localhost:3000
└─ Browser oder installierte Web-App
    └─ Hub  →  Heinz Chat · Heinz Dashboard · Werkzeuge · Einrichten
```

## Die Teile im Einzelnen

Die Teile der App und ihre Aufgaben in Heinz UI:

- **Seitenserver:** ein kleines Programm, das die Seiten der App ausliefert. Du öffnest `http://localhost:3000`. „localhost“ heißt: dein eigenes Handy, nicht das Internet.
- **Engine:** das Programm, das das Sprachmodell wirklich rechnet. Ollama ist die Hauptengine, LiteRT-LM die optionale zweite. Online-Engines gibt es zusätzlich, aber nur, wenn du sie ausdrücklich erlaubst (siehe A3).
- **Modell:** die Datei mit dem „Wissen“, die eine Engine lädt. Es ist immer nur ein Modell gleichzeitig im Arbeitsspeicher; das hält das Handy stabil.
- **Browser oder App:** Du kannst die Seite im Browser öffnen oder als App auf den Startbildschirm legen. App und Browsertab haben **getrennten Speicher**: Einstellungen und Unterhaltungen aus dem einen sind im anderen nicht sichtbar.

## Die Oberfläche

- **Hub:** Startseite mit den Reitern **Chat**, **Werkzeuge** und **Einrichten** (dort auch Handbuch und Frag Heinz).
- **Heinz Chat:** ruhige Leseseite. Er läuft mit genau einer Konfiguration (siehe A6) und kennt keine Reglerwand.
- **Heinz Dashboard:** hier stellst du ein und probierst aus. Von hier aus legst du fest, welche Konfiguration der Heinz Chat benutzt.

## Was passiert beim Senden

Du tippst eine Nachricht. Die Seite schickt sie an die Engine auf demselben Handy. Die Engine rechnet die Antwort Wort für Wort und die Seite zeigt sie sofort an. Beim Wechsel zwischen Heinz Chat und Dashboard bleibt das Modell im Speicher, damit die erste Antwort schnell kommt (am Pixel 9 Pro rund 4 bis 6 Sekunden bestätigt).

## Wenn Termux beendet wird

Ohne Termux gibt es keine Engine und keinen Server: die Seite lädt nicht oder meldet, dass die Engine nicht erreicht wird. Dann Termux wieder starten (siehe B10).

## Auch gesucht als

Aufbau, Architektur, Server, Ollama, Zusammenspiel, Ports

## Typische Fragen

- Wie hängen Heinz UI, Ollama und LiteRT-LM zusammen?
- Welche Teile laufen auf dem Handy?
- Welcher Port gehört zu welchem Programm?
- Was macht der Server in Termux?

## Siehe auch

A3 (was bleibt auf dem Gerät), A6 (wer steuert was), B10 (Alltag).

## Stand und Status

Aufbau und Adressen aus den Projektdokumenten; am Pixel 9 Pro bestätigt. Die Aussage zum getrennten Speicher von App und Browsertab stammt aus der Projektpraxis und gilt als bestätigt.
