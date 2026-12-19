---
id: C22
typ: aufgabe
titel_de: Sichern, Umziehen und Speicher von App und Browsertab
titel_en: Back up, move and the storage of app and browser tab
stand: 2026-12-05 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Sicherung; Dashboard › App › Info, Sicherung, Update
voraussetzungen: [A2, A3]
tags: [werkzeug:sicherung, sicherung, speicher, umzug, chrome, cookies, websitedaten]
---

# Sichern, Umziehen und Speicher von App und Browsertab

## Ziel

Du hast alles, was der Browser für deine Werkzeuge hält (Bücher, Mein Wiki, Pads, Bilder, Einstellungen, Unterhaltungen), als eine Datei gesichert und kannst es wieder einspielen, zum Beispiel nach dem Leeren von Chrome oder auf einem anderen Gerät.

## Wozu / wann

Vor dem Leeren von Chrome („Cookies und Websitedaten“ löscht die Daten **aller** lokalen Seiten), vor größeren Änderungen, beim Gerätewechsel oder wenn du Einstellungen aus dem Browsertab in der App brauchst (beide haben getrennten Speicher, A2).

## Voraussetzungen

- Die App läuft (B4).

## Schritte

### Alles sichern und einspielen (Hub › Einrichten › Sicherung)

1. Öffne im Hub `Einrichten › Sicherung`. Du siehst: den Block „Sichern“ mit einer Liste dessen, was der Browser hält (zum Beispiel „docHeinz: Bücher, Leseposition, Notizen“, „WikiHeinz: Mein Wiki …“, „Studio …“) mit der Anzahl der Datensätze, und den Block „Einspielen“.
2. Lass die Haken stehen oder nimm ab, was du nicht brauchst. „Einstellungen, Modelle, Unterhaltungen und Ergebnisse“ ist vorgewählt. „API-Schlüssel mitsichern“ ist aus; schalte es nur ein, wenn du die Datei sicher aufbewahrst.
3. Tippe „Alles sichern“. Du siehst einen Fortschrittsbalken und danach „{n} Datensätze gesichert … Die Datei liegt im Ordner Downloads als heinz-sicherung-<Datum>.heinzbak.“ Darüber steht „Letzte Sicherung: <Datum>“.
4. Jetzt kannst du Chrome leeren. **Vorher** prüfen: Die Datei muss im Ordner Downloads liegen; kopiere sie bei Bedarf an den PC.
5. **Einspielen:** Öffne dieselbe Seite, tippe „Sicherungsdatei wählen“ und wähle die Datei. Du siehst das Datum der Sicherung und die Liste ihres Inhalts mit Haken. Tippe „Einspielen“, dann „Wirklich einspielen?“. Du siehst: „{n} Datensätze eingespielt … Öffne die Werkzeuge neu, dann sind sie da.“
6. Das Einspielen **mischt**: Einträge mit gleichem Namen werden überschrieben, nichts wird gelöscht.

Nicht in der Sicherungsdatei: die Wikipedia (liegt auf dem Server und lässt sich neu importieren), die Wörterbücher (auf dem Server), der Index der Bedeutungssuche (wird neu aufgebaut) und INCIheinz (eigene App, hat Export und Import in der App).

### Nur Unterhaltungen und Einstellungen (Dashboard › App › Info, Sicherung, Update)

7. Öffne im Dashboard `App › Info, Sicherung, Update`. Du siehst: die Speicherzeile („IndexedDB · dauerhaft: ja · belegt … von …“) und den Block „Sicherung“.
8. Setze bei Bedarf die Haken „API-Schlüssel einschließen (Datei sicher aufbewahren)“ und „Bilder einschließen“. Ohne Haken bleiben Schlüssel und Bilder aus der Datei.
9. Tippe „Sicherung exportieren“. Du siehst: „Sicherung gespeichert ({n} Einträge).“ und eine Datei `heinz-ui-backup-<Datum>.json` (Ablageort: zu prüfen).
10. **Wiederherstellen oder Umziehen:** Öffne auf dem Zielgerät (oder im Ziel, App oder Browsertab) dieselbe Seite und tippe „Sicherung importieren“. Bestätige die Rückfrage („Chats und Einstellungen auf diesem Gerät durch die Sicherung ersetzen?“). Du siehst: „Sicherung eingespielt. Seite lädt neu …“. **Dieser Import ersetzt, er mischt nicht.** Exportiere vorher auf dem Ziel, wenn dort etwas liegt, das du behalten willst.
11. Mit „Unbenutzte Bilder entfernen“ räumst du Fotos auf, auf die keine Unterhaltung mehr verweist.
12. Die Datei mit Schlüsseln bewahrst du sicher auf; gib sie nicht weiter.

## Woran du erkennst, dass es geklappt hat

Nach dem Einspielen sind Bücher, Mein Wiki, Pads, Bilder, Einstellungen und Unterhaltungen wie in der Sicherung vorhanden.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Diese Datei ist keine Sicherung dieser App.“ | falsche Datei | die Datei `heinz-sicherung-….heinzbak` wählen |
| „Diese Sicherung ist unvollständig (die Datei wurde abgeschnitten).“ | Download abgebrochen oder Datei beschädigt | erneut sichern; es wurde nichts verändert |
| „Der Browserspeicher ist voll.“ | zu wenig Platz auf dem Handy | Platz schaffen, erneut einspielen |
| „Diese Datei ist keine Heinz-UI-Sicherung.“ | falsche Datei (Dashboard-Import) | die exportierte Datei wählen |
| „Speicher voll“ / „mehr als 80 % voll“ | viele Unterhaltungen oder Bilder | Sicherung exportieren, dann alte Unterhaltungen löschen (C2) |
| „Die Sicherung konnte nicht auf dieses Gerät geschrieben werden“ | Speicher voll | Platz schaffen, erneut importieren |
| Daten fehlen im Browsertab, sind aber in der App | getrennter Speicher | Sicherung in der App exportieren, im Browsertab importieren |

## Auch gesucht als

Backup, Datensicherung, neues Handy, Export, Import, Speicher, Browsertab, Chrome leeren, Verlauf löschen, Cookies löschen, Websitedaten, Bücher weg

## Typische Fragen

- Wie sichere ich meine Daten?
- Wie ziehe ich auf ein neues Handy um?
- Was passiert beim Import der Sicherung?
- Wo werden die Daten der App gespeichert?
- Kann ich Chrome leeren, ohne meine Bücher und Einstellungen zu verlieren?

## Siehe auch

A2, A3, C2

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Der Dashboard-Export ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026). Die Seite „Sicherung“ im Hub (05.12.2026) ist nur simuliert getestet (Handytest SB1 bis SB5); der Text wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
