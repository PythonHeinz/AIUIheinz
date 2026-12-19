---
id: C9
typ: aufgabe
titel_de: Online-Modelle nutzen (optional)
titel_en: Use online models (optional)
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Verbindung & Datenschutz
voraussetzungen: [A3, C8]
tags: [werkzeug:dashboard, online, engine, schlüssel]
---

# Online-Modelle nutzen (optional)

## Ziel

Du nutzt ein Modell eines Online-Dienstes, bewusst und mit eigenem API-Schlüssel.

## Wozu / wann

Wenn ein lokales Modell für eine Aufgabe nicht reicht. Dabei verlassen deine Nachrichten das Handy; sonst bleibt alles lokal (A3).

## Voraussetzungen

- Ein Konto bei einem Online-Dienst und dessen API-Schlüssel (Google AI Studio, OpenRouter, Groq, Mistral oder ein eigener OpenAI-kompatibler Dienst). Manche Dienste berechnen Kosten.

## Schritte

1. Öffne im Dashboard `Verbindung & Datenschutz`. Du siehst: den Schalter „Online erlauben“ mit dem Zusatz „Aus: nichts verlässt dieses Gerät“.
2. Schalte „Online erlauben“ ein. Du siehst: Der Zusatz wechselt, und Online-Engines erscheinen in der Auswahl. Der Chip des Dashboards zeigt später „ONLINE“.
3. Öffne `Verbindung & Datenschutz › Engine` und wähle die Online-Engine. Trage bei „API-Schlüssel (bleibt in diesem Browser)“ deinen Schlüssel ein. Eine eigene Engine fügst du mit „Eigene Engine hinzufügen“ an; dort gibst du die „Adresse des Endpunkts (…/v1)“ an.
4. Wähle ein Modell (C8) und sende eine Nachricht. Du siehst: die Antwort des Online-Dienstes. Nur die Nachrichten der aktuellen Unterhaltung gehen an den Dienst, nie andere Unterhaltungen oder Daten.
5. Chat: Hat er eine Online-Konfiguration zugewiesen (C4), fragt er „Diese Konfiguration nutzt einen Cloud-Dienst. Online für diese Sitzung zulassen?“. Mit „Für diese Sitzung zulassen“ gilt es nur für die laufende Sitzung; der globale Schalter bleibt aus.
6. Zurück zu rein lokal: „Online erlauben“ ausschalten. Du siehst: Online-Einträge sind gesperrt oder weg, und es geht nichts mehr nach außen.

## Woran du erkennst, dass es geklappt hat

Der Chip zeigt die Online-Engine mit „ONLINE“, und die Antwort kommt vom Dienst. Der Statusring meldet „Cloud-Engine verbunden“.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Online ist ausgeschaltet …“ | Haken „Online erlauben“ aus | Einschalten (Schritt 2) |
| „Cloud-Engine: API-Schlüssel fehlt“ / „Diese Engine braucht einen API-Schlüssel“ | Schlüssel nicht eingetragen | Schlüssel unter Engine eintragen |
| „Verbindung zu … fehlgeschlagen“ | Dienst nicht erreichbar, falsche Adresse, kein Internet | Adresse und Verbindung prüfen |
| Sorge um den Schlüssel | Er liegt im Browserspeicher | Sicherungen ohne Schlüssel exportieren (der Haken „API-Schlüssel einschließen“ ist Absicht) |

## Auch gesucht als

Cloud, API-Schlüssel, Online erlauben, Gemini, OpenRouter, Kosten, Internet

## Typische Fragen

- Wie erlaube ich Online-Modelle?
- Wo trage ich den API-Schlüssel ein?
- Was kosten Online-Modelle?
- Wie schalte ich Online wieder aus?

## Siehe auch

A3, C4, C8

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
