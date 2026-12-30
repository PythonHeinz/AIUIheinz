---
id: C57
typ: aufgabe
titel_de: Mischpult: Text mit Reglern umschreiben lassen
titel_en: Mixing desk: rewrite a text with faders
stand: 2026-12-30 (Version 1.8)
status: beta
pfad: Hub › Werkzeuge › Mischpult
voraussetzungen: []
tags: [werkzeug:mischpult, text, umschreiben, regler]
---

# Mischpult: Text mit Reglern umschreiben lassen

## Ziel

Du bekommst eine neue Fassung deines Textes und siehst jede Änderung.

## Wozu / wann

Zum Straffen, Schärfen, Neutralisieren oder verständlicher Machen eines Textes, ohne selbst einen Auftrag zu formulieren. Die App baut den Auftrag aus deinen Reglern, das Modell schreibt nur um, die Änderungen zählt die App. Fakten prüft dabei niemand.

## Voraussetzungen

- Ein Modell auf dem Gerät (Ollama oder LiteRT-LM) oder ein Cloud-Modell mit „Online erlauben“ und Schlüssel.

## Schritte

1. Öffne `Hub › Werkzeuge › Mischpult` und füge deinen Text ein.
2. Wähle unter „Ziel“: Straffen, Schärfen, Neutralisieren oder Für Laien.
3. Stelle die Fader von 0 (aus) bis 4: Skeptiker (hängt Einwände an), Kürzer, Stilist, Fakten, Präzise.
4. Ziehe den Punkt im Feld (einzelne Werte auch unter „Feinjustierung“): Fokus bis Streuung, sachlich bis pointiert. Sie wirken auf den Auftrag und auf die Werte des Modells (Top-P, Temperatur). Nimmt ein Modell einen Wert nicht an, steht diese Richtung fest. Bei einer gespeicherten Konfiguration steht „Fokus ↔ Streuung“ immer fest.
5. Wähle Engine und Modell oder eine Konfiguration und tippe auf „Mischen“. „Stopp“ bricht ab.
6. Gestrichenes ist rot, Neues grün; mit „Änderungen zeigen“ schaltest du die Markierung aus. Bei sehr langen Texten entfällt sie.
7. „Kopieren“, „.md speichern“ oder „Ins Postfach“. Aus dem Postfach übernimmt WikiHeinz den Text erst nach deiner Bestätigung.

Unter „Voreinstellungen“ speicherst du Ziel und Regler unter einem Namen. „Verlauf“ hält die letzten zehn Ergebnisse.

## Woran du erkennst, dass es geklappt hat

Über dem Ergebnis steht die Zahl der Änderungen.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Online erlauben“ ist aus | Cloud-Engine gewählt | Haken setzen oder Engine auf dem Gerät wählen |
| Modellliste nicht geladen | Engine läuft nicht | Ollama oder LiteRT-LM starten |
| Das Modell redet über den Text, statt ihn umzuschreiben | Kleines Modell | Anderes Modell wählen oder weniger Fader setzen |

## Auch gesucht als

Text umschreiben, kürzen, Lektorat, Stil verbessern, Regler, Synthesizer.

## Typische Fragen

- Wie kürze ich einen Text?
- Was bedeuten die Fader?
- Warum lässt sich ein Regler nicht bewegen?

## Siehe auch

- C34
- C3

## Stand und Status

Status `beta`. Nur simuliert getestet, noch mit keinem echten Modell und nicht am Handy.
