---
id: C6
typ: aufgabe
titel_de: Konfiguration exportieren, importieren, als Modelfile
titel_en: Export, import and Modelfile
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Konfigurationen
voraussetzungen: [C3]
tags: [werkzeug:dashboard, konfiguration, export, import, modelfile]
---

# Konfiguration exportieren, importieren, als Modelfile

## Ziel

Du sicherst eine Konfiguration als Datei, holst sie auf ein anderes Gerät oder machst daraus ein Ollama-Modelfile.

## Wozu / wann

Zum Weitergeben, Sichern oder für ein eigenes Ollama-Modell.

## Voraussetzungen

- Eine eigene Konfiguration (C3).

## Schritte

1. **Exportieren:** Tippe in der Karte auf das Export-Symbol („Exportieren“). Du siehst: eine Datei im Format „heinz-configuration“ wird gespeichert. Sie enthält den Modellnamen.
2. **Importieren:** Tippe oben auf „Import“ und wähle die Datei. Du siehst: „„Name“ importiert.“ Der Import legt immer einen neuen Eintrag an und überschreibt nichts.
3. **Modelfile:** Bei Ollama-Konfigurationen gibt es zusätzlich „Modelfile“. Du siehst: eine Datei und den Hinweis `ollama create <Name> -f <Datei>`. Diesen Befehl führst du in Termux aus (zu prüfen).
4. Ein Export für LM Studio gibt es nicht.

## Woran du erkennst, dass es geklappt hat

Die Datei liegt auf dem Gerät, beziehungsweise der importierte Eintrag steht in „Meine Konfigurationen“.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Diese Datei ist keine Konfiguration dieser App.“ | falsche oder beschädigte Datei | Eine mit „Exportieren“ erzeugte Datei wählen |
| Kein Modelfile-Knopf | Engine ist nicht Ollama | Modelfile gibt es nur bei Ollama |

## Auch gesucht als

Teilen, Sicherung, Modelfile, Datei, Datei laden, Backup

## Typische Fragen

- Wie exportiere ich eine Konfiguration?
- Wie importiere ich eine Konfiguration aus einer Datei?
- Was ist ein Modelfile?
- Wie übertrage ich Konfigurationen auf ein anderes Handy?

## Siehe auch

C3, C5, B5

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
