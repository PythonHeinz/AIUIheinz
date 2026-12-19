---
id: C3
typ: aufgabe
titel_de: Konfiguration anlegen
titel_en: Create a configuration
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Dashboard › Konfigurationen
voraussetzungen: [A6, C7]
tags: [werkzeug:dashboard, konfiguration, dashboard]
---

# Konfiguration anlegen

## Ziel

Du hast Engine, Modell, Person, Prompt, Ton und Laufzeit unter einem Namen gespeichert.

## Wozu / wann

Wenn dir ein Zustand des Dashboards gefällt und du ihn wiederfinden oder dem Chat geben willst.

## Voraussetzungen

- Ein Modell ist gewählt und nach deinem Geschmack eingestellt (C7).

## Schritte

1. Öffne im Dashboard die Seite „Konfigurationen“ (in der linken Seitenleiste). Du siehst: das Feld „Name für die aktuellen Einstellungen“.
2. Tippe einen Namen ein und wähle „Speichern“. Du siehst: den neuen Eintrag in der Liste. Ohne Namen meldet die App, dass du zuerst einen Namen brauchst; ohne Modell, dass du zuerst ein Modell wählen sollst.
3. Speicherst du erneut unter demselben Namen mit gleichem Modell und gleicher Engine, ersetzt der neue Eintrag den alten. Passt der aktuelle Stand zu einer vorhandenen Konfiguration, steht an ihr „Speichern (überschreiben)“.
4. Zum späteren Laden wähle die Konfiguration und tippe „Laden“. Du siehst: Person, Prompt, Ton und Laufzeit wie gespeichert. Gehört sie zu einer anderen Engine, wechselt das Dashboard auf diese Engine (Meldung „Engine auf … gewechselt“).

## Woran du erkennst, dass es geklappt hat

Die Konfiguration steht in der Liste und auch unter `Hub › Einrichten › Konfigurationen`.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Wähle zuerst ein Modell.“ | kein Modell geladen | Modell wählen (C8) |
| „Ihr Modell … ist hier nicht installiert“ | das Modell der Konfiguration fehlt auf diesem Gerät | selbst ein anderes wählen oder das Modell installieren (B5) |
| „Ihre Engine … ist online; erlaube zuerst Online“ | Online-Konfiguration bei ausgeschaltetem „Online erlauben“ | Online erlauben (A3) |

## Auch gesucht als

Neue Konfiguration, Voreinstellung, Profil, Preset, Modellprofil

## Typische Fragen

- Wie lege ich eine Konfiguration an?
- Was steckt in einer Konfiguration?
- Wozu brauche ich eine Konfiguration?
- Wie ändere ich Temperatur und Kontext in einer Konfiguration?

## Siehe auch

A6, C4, C5, C7

## Stand und Status

Aus dem Code und den Beschriftungen der App vom 01.12.2026 geschrieben, am Gerät nicht mit diesem Text durchgespielt (Status `beta`). Stellen mit „zu prüfen“ sind Bedienwege, die der Code nicht eindeutig zeigt.
