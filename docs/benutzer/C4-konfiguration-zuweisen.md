---
id: C4
typ: aufgabe
titel_de: Konfiguration dem Chat zuweisen
titel_en: Assign a configuration to Chat
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Konfigurationen
voraussetzungen: [C3]
tags: [werkzeug:chat, konfiguration, zuweisung, heinz-chat]
---

# Konfiguration dem Chat zuweisen

## Ziel

Der Chat läuft mit der Konfiguration, die du ausgewählt hast.

## Wozu / wann

Wenn der Chat ein anderes Modell, einen anderen Prompt oder Ton nutzen soll als die Standardkonfiguration.

## Voraussetzungen

- Mindestens eine eigene Konfiguration (C3).

## Schritte

1. Öffne `Hub › Einrichten › Konfigurationen`. Du siehst: oben den Bereich „Standard“ mit der Standardkonfiguration, darunter „Meine Konfigurationen“.
2. Tippe an der gewünschten Konfiguration auf „Im Chat verwenden“. Du siehst: die Meldung „„Name“ gilt jetzt im Chat.“ und die Markierung „Im Chat“ an der Karte.
3. Öffne den Chat. Du siehst: oben das Modell der Konfiguration. Tippe darauf: Das Modellblatt zeigt Konfiguration, Engine, Modell, Person, Prompt, Ton und Laufzeit; bedienen kannst du dort nichts.
4. Zum Lösen tippe an derselben Konfiguration noch einmal. Du siehst: „Der Chat nutzt wieder seine Standardkonfiguration.“
5. Alternativ geht die Zuweisung im Dashboard über die Konfigurationsseite („Im Chat verwenden“).

## Woran du erkennst, dass es geklappt hat

Das Modellblatt des Chat nennt deine Konfiguration. Die Antworten kommen mit Engine, Modell, Prompt und Ton dieser Konfiguration.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| Chat bleibt beim alten Modell | Seite war offen | Chat neu öffnen |
| Rote Anzeige im Chat | die Engine der Konfiguration ist nicht erreichbar | Engine starten (B10); der Chat wechselt nie still auf eine andere Engine |
| Online-Konfiguration wirkt nicht | „Online erlauben“ ist aus | A3; der Chat fragt bei Online-Konfigurationen für die laufende Sitzung nach |

## Auch gesucht als

Konfiguration auswählen, Standard setzen, dem Chat geben, zuordnen

## Typische Fragen

- Wie weise ich dem Chat eine Konfiguration zu?
- Wie ändere ich das Modell im Chat?
- Warum nutzt der Chat nicht meine Konfiguration?
- Wie setze ich eine Standardkonfiguration?

## Siehe auch

A6, C3, C5

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
