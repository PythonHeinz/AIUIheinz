---
id: C7
typ: aufgabe
titel_de: Im Dashboard ein Modell einstellen
titel_en: Tune a model in the dashboard
stand: 2026-12-29 (Version 1.1)
status: beta
pfad: Dashboard › Menü › Modell & Person
voraussetzungen: [A4, A6]
tags: [werkzeug:dashboard, dashboard, person, prompt, ton, laufzeit]
---

# Im Dashboard ein Modell einstellen

## Ziel

Du hast Person, Prompt, Ton und Laufzeit für ein Modell so eingestellt, wie du sie brauchst.

## Wozu / wann

Zum Ausprobieren, wie ein Modell antwortet, bevor du die Einstellung als Konfiguration speicherst.

## Voraussetzungen

- Die App läuft, ein Modell ist gewählt (C8).

## Schritte

1. Wähle in der Personenleiste eine Person: Nativ, Heinz, Wilson, Audit, Code oder Kreativ. Du siehst: die Taste in der Farbe der Person. Nativ heißt: kein Prompt, kein Ton, das Modell wie geliefert.
2. Öffne das Zahnrad (`Menü › Modell & Person`). Du siehst: die Reiter „Prompt“ und „Ton“ und darunter die Laufzeit.
3. **Prompt:** Bearbeite den Text im Reiter „Prompt“. Du siehst: eine orange LED am Reiter und eine kleine LED am Knopf der Person. Leer heißt: kein Prompt.
4. **Ton:** Verschiebe Temperatur, Top-P oder Top-K im Reiter „Ton“. Oben im Reiter steht ein Pad: Ziehe den Griff nach rechts für weiter gefasstes Top-P, nach oben für höhere Temperatur; beide Werte ändern sich dabei zugleich, gespeichert wird beim Loslassen. Sperrt die Engine einen der beiden Werte, bleibt seine Achse am Pad stehen. Du siehst: die LED am Reiter „Ton“.
5. **Laufzeit:** Stelle „Kontextfenster“ und „Threads“ ein. Sie gelten für jede Person und ändern sich beim Personenwechsel nie. Am Pixel 9 Pro sind oft 2 Threads am besten; „Tempo-Test“ (`Beste Thread-Zahl finden`) ermittelt den Wert für dein Modell.
6. **Zurücksetzen:** Der Reset im Reiter wirkt nur auf diesen Block. Tippe auf die aktive Person: Prompt und Ton gehen auf die Vorgabe zurück. Die Laufzeit hat einen eigenen Reset.
7. „Letzten Stand laden“ holt den zuletzt geänderten Prompt und Ton dieser Person für dieses Modell zurück.
8. Willst du, dass dieses Modell immer so lädt, wähle „Dem Modell zuordnen“ (siehe C3); willst du es dem Chat geben, speichere eine Konfiguration (C3, C4).
9. **Denken:** Bei Modellen, die denken, steht in der Eingabezeile die Pille „Denken“ mit der aktuellen Stufe (Standard, Schnell, Tief). Tippe darauf: Das Popup bietet „Schnell“ und „Tief“; ein Tipp auf die gewählte Stufe geht zurück auf den Standard des Modells. Die gesendete Stufe steht neben der Antwort.
10. Frage etwas im Dashboard. Du siehst: die Antwort mit Kennzahlen wie Token pro Sekunde und Zeit bis zur ersten Antwort.

## Woran du erkennst, dass es geklappt hat

Die LEDs zeigen, was von der Vorgabe abweicht, und die Antworten klingen nach deiner Einstellung.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Keine Wirkung bei „Nativ“ | Nativ sendet weder Prompt noch Ton | Eine Person wählen |
| Modell lädt nach Threadänderung neu | Threads und Kontext erzwingen ein Neuladen | Werte nicht ständig ändern (Dauer: Sekunden bis Minuten) |
| Regler wirkt nicht | die Engine ignoriert die Einstellung (Hinweis im Menü) | Hinweistext am Regler lesen |

## Auch gesucht als

Modell wählen, Temperatur, Kontext, Regler, Parameter, Einstellungen, Systemprompt, Systemanweisung, Anweisung an das Modell ändern

## Typische Fragen

- Wie stelle ich das Modell im Dashboard ein?
- Was bedeutet Temperatur?
- Wie ändere ich die Kontextlänge?
- Wo finde ich Modell & Person?

## Siehe auch

A4, A6, C3, C8

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Das Pad für Top-P und Temperatur (29.12.2026) ist nur simuliert getestet. Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
