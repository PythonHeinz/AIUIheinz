---
id: A6
typ: konzept
titel_de: Heinz Chat und Dashboard: wer steuert was
titel_en: Heinz Chat and Dashboard: who controls what
stand: 2026-11-30 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Konfigurationen
voraussetzungen: [A4]
tags: [konfiguration, rangfolge, heinz-chat, dashboard]
---

# Heinz Chat und Dashboard: wer steuert was

## Die Idee in einem Satz

Das **Dashboard** ist die Werkbank, in der du einstellst und ausprobierst. Der **Heinz Chat** ist ein eigenes Werkzeug, das nur mit **einer zugewiesenen Konfiguration** läuft und das Dashboard nicht mitliest.

## Das Dashboard

Du wählst Engine und Modell, eine Person, bearbeitest Prompt und Ton und stellst die Laufzeit ein. Drei getrennte Blöcke mit je einer eigenen LED:

- **Prompt** und **Ton** gehören zur gewählten Person.
- **Laufzeit** (Kontextfenster, Threads) gilt für jede Person und ändert sich beim Personenwechsel nie.

Jeder Block lässt sich einzeln zurücksetzen, ohne die anderen zu ändern. Wenn du zu einer Person zurückkehrst, kommen deine Änderungen an Prompt und Ton für dieses Modell von selbst wieder.

## Konfiguration: der Weg ins Dashboard und in den Heinz Chat

Eine **Konfiguration** speichert Engine, Modell, Person, Prompt, Ton und Laufzeit unter einem Namen. Zwei Dinge kannst du damit tun:

- **Dem Modell zuordnen** (im Dashboard): Das Modell lädt künftig immer mit dieser Konfiguration. Das ist die **Zuordnung**.
- **Im Heinz Chat verwenden:** Der Heinz Chat startet mit Engine, Modell, Prompt und Ton dieser Konfiguration. Das ist die **Zuweisung**. Ein zweiter Tipp löst sie; dann gilt wieder die **Standardkonfiguration** des Heinz Chat.

## Was gilt wann (Rangfolge)

Von oben nach unten, das Höhere gewinnt:

1. Quelltext-Feld und Eingabe: nur für die einzelne Anfrage.
2. **Dashboard:** der aktuelle Stand der Blöcke (Vorgabe der Person oder deine Änderung).
3. **Heinz Chat:** die ihm zugewiesene Konfiguration, sonst seine Standardkonfiguration.
4. Die Vorgabe (Standard des Modells bzw. der Seite).

Wichtig für die Praxis:

- Einstellungen aus dem Dashboard erreichen den Heinz Chat **nur über eine Konfiguration**. Zum Ausprobieren im Heinz Chat: Konfiguration speichern, „Im Heinz Chat verwenden“ tippen.
- Kontextfenster und Threads kommen im Heinz Chat aus seiner Konfiguration.
- Fehlt die Engine, zeigt der Heinz Chat einen roten Ring und einen Hinweis. Er wechselt nie still auf eine andere Engine oder ein anderes Modell.
- Eine zugewiesene Online-Konfiguration wirkt nur mit „Online erlauben“ (siehe A3).

## Die Standardkonfiguration des Heinz Chat

Immer vorhanden und nicht löschbar: Modell `qwen2.5:3b`, Ton 0,6 / 0,9 / 40, Kontext 4096, 2 Threads und ein Prompt für flüssige, formatierte Antworten. Ein früher gewähltes Modell hat Vorrang. Beim allerersten Start bietet der Heinz Chat einmal eine Modellwahl an.

## Auch gesucht als

Chat oder Dashboard, Unterschied, welche Seite, Einstellungen, Zuweisung

## Typische Fragen

- Was ist der Unterschied zwischen Heinz Chat und Heinz Dashboard?
- Wo stelle ich das Modell für den Heinz Chat ein?
- Warum gelten Dashboard-Einstellungen nicht im Heinz Chat?
- Wer bestimmt die Konfiguration im Heinz Chat?

## Siehe auch

A4 (Begriffe), C3 bis C5 (Konfigurationen, Phase 2), C7 (Modell im Dashboard einstellen, Phase 2).

## Stand und Status

Aus dem Bedienkonzept (Stand 13.11.2026). Am Handy bestätigt: Zuordnung, Zuweisung, Standardkonfiguration, einmalige Modellwahl; Seite Konfigurationen (30.11.2026). Nur simuliert getestet: Rückfrage bei Online-Konfigurationen im Heinz Chat.
