---
id: C37
typ: aufgabe
titel_de: ReHeinz: die Groovebox-App öffnen und installieren
titel_en: ReHeinz: open and install the groovebox app
stand: 2026-12-03 (Version 1.1)
status: beta
pfad: Hub › Werkzeuge › ReHeinz
voraussetzungen: [A3]
tags: [werkzeug:reheinz, klang, drums, sequencer, app]
---

# ReHeinz: die Groovebox-App öffnen und installieren

## Ziel

Du installierst die App ReHeinz (RH-338) auf dem Handy und öffnest sie aus dem Hub. Sie ist eine eigene Android-App mit Acid-Bass, Drumcomputern, Effekten und Song-Modus; alle Klänge entstehen im Gerät.

## Wozu / wann

Für einen Rhythmus oder eine Bassline zum Üben, Skizzieren oder als Grundlage für ein Stück. Die frühere Web-Fassung mit sechs Drum-Spuren ist entfernt; die App ersetzt sie.

## Voraussetzungen

- Ein Android-Handy (gebaut für arm64, Pixel 9 Pro getestet). Zum Spielen braucht die App kein Netz und kein Modell.
- Zum Installieren: einmal Netz für den Download.

## Schritte

1. Öffne `Hub › Werkzeuge › ReHeinz`. Die Seite zeigt zwei Knöpfe.
2. Erste Installation: Tippe **APP HERUNTERLADEN (APK)**. Es öffnet sich die Downloadseite bei GitHub. Lade die APK, erlaube „Installieren aus dieser Quelle“ und installiere sie.
3. Danach öffnet **APP ÖFFNEN** die installierte App direkt aus dem Hub.
4. Updates holst du in der App selbst: Taste `≡` rechts neben dem Typenschild, dann `UPD`, „Nach Update suchen“. Nur dabei nutzt die App das Netz.
5. Bedienung in der App: oben die Transportleiste (SHUFFLE, TEMPO, PATTERN/SONG MODE, Transporttasten, BAR, LOOP, START, LENGTH), links die Reiter BASS A, BASS B, DRUM 1, DRUM 2 und FX. Die Taste `≡` klappt zusätzlich SONG EDIT, SET / MODS, WAND, UPD, WAV EXP und PATTERN EDIT auf.

## Woran du erkennst, dass es geklappt hat

- „APP ÖFFNEN“ startet ReHeinz, und ▶ spielt das Muster.
- Nach dem Schließen und erneuten Öffnen ist dein Muster noch da.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „APP ÖFFNEN“ tut nichts | Die App ist noch nicht installiert oder der Browser blockiert den Aufruf | Zuerst installieren; die App ersatzweise über das Symbol auf dem Startbildschirm öffnen |
| Installation wird verweigert | „Installieren aus dieser Quelle“ ist für den Browser nicht erlaubt | In den Android-Einstellungen für den Browser erlauben und die APK noch einmal öffnen |
| `UPD` meldet einen Fehler | Kein Netz oder GitHub nicht erreichbar | Netz prüfen und noch einmal drücken |

## Auch gesucht als

Drumcomputer, Beat bauen, Schlagzeug, Acid, Groovebox, Step-Sequencer, RH-338

## Typische Fragen

- Wie installiere ich ReHeinz?
- Wie öffne ich ReHeinz aus dem Hub?
- Wie hole ich ein Update der App?

## Siehe auch

- A3
- C38 (wie die Groovebox funktioniert)
- C36 (heinzPAD: Tasten mit Klängen)

## Stand und Status

Seit 02.12.2026 ist ReHeinz eine eigene Android-App (Repo ReHeinz338, Build über GitHub Actions); die Hub-Seite ist eine reine Info- und Downloadseite. Status `beta`. Die Seite ist nur simuliert getestet; „APP ÖFFNEN“ (Android-Intent) und der Download am Gerät noch nicht (Handytest RH2).
