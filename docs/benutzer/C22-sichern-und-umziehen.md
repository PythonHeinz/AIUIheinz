---
id: C22
typ: aufgabe
titel_de: Sichern, Umziehen und Speicher von App und Browsertab
titel_en: Back up, move and the storage of app and browser tab
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Heinz Dashboard › App › Info, Sicherung, Update
voraussetzungen: [A2, A3]
tags: [sicherung, speicher, umzug]
---

# Sichern, Umziehen und Speicher von App und Browsertab

## Ziel

Du hast Unterhaltungen und Einstellungen als Datei gesichert oder auf ein anderes Gerät oder zwischen App und Browsertab übertragen.

## Wozu / wann

Vor größeren Änderungen, beim Gerätewechsel oder wenn du Einstellungen aus dem Browsertab in der App brauchst (beide haben getrennten Speicher, A2).

## Voraussetzungen

- Die App läuft (B4).

## Schritte

1. Öffne im Dashboard `App › Info, Sicherung, Update`. Du siehst: die Speicherzeile („IndexedDB · dauerhaft: ja · belegt … von …“) und den Block „Sicherung“.
2. Setze bei Bedarf die Haken „API-Schlüssel einschließen (Datei sicher aufbewahren)“ und „Bilder einschließen“. Ohne Haken bleiben Schlüssel und Bilder aus der Datei.
3. Tippe „Sicherung exportieren“. Du siehst: „Sicherung gespeichert ({n} Einträge).“ und eine Datei `heinz-ui-backup-<Datum>.json` (Ablageort: zu prüfen).
4. **Wiederherstellen oder Umziehen:** Öffne auf dem Zielgerät (oder im Ziel, App oder Browsertab) dieselbe Seite und tippe „Sicherung importieren“. Bestätige die Rückfrage („Chats und Einstellungen auf diesem Gerät durch die Sicherung ersetzen?“). Du siehst: „Sicherung eingespielt. Seite lädt neu …“. **Der Import ersetzt, er mischt nicht.** Exportiere vorher auf dem Ziel, wenn dort etwas liegt, das du behalten willst.
5. Mit „Unbenutzte Bilder entfernen“ räumst du Fotos auf, auf die keine Unterhaltung mehr verweist.
6. Die Datei mit Schlüsseln bewahrst du sicher auf; gib sie nicht weiter.

## Woran du erkennst, dass es geklappt hat

Nach dem Import sind Unterhaltungen und Einstellungen wie in der Sicherung vorhanden.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Diese Datei ist keine Heinz-UI-Sicherung.“ | falsche Datei | die exportierte Datei wählen |
| „Speicher voll“ / „mehr als 80 % voll“ | viele Unterhaltungen oder Bilder | Sicherung exportieren, dann alte Unterhaltungen löschen (C2) |
| „Die Sicherung konnte nicht auf dieses Gerät geschrieben werden“ | Speicher voll | Platz schaffen, erneut importieren |
| Daten fehlen im Browsertab, sind aber in der App | getrennter Speicher | Sicherung in der App exportieren, im Browsertab importieren |

## Auch gesucht als

Backup, Datensicherung, neues Handy, Export, Import, Speicher, Browsertab

## Typische Fragen

- Wie sichere ich meine Daten?
- Wie ziehe ich auf ein neues Handy um?
- Was passiert beim Import der Sicherung?
- Wo werden die Daten der App gespeichert?

## Siehe auch

A2, A3, C2

## Stand und Status

Aus den Beschriftungen der App und den Handytest-Schritten geschrieben. Die zugrunde liegende Funktion ist am Handy bestätigt (Entwickler, 30.11. und 01.12.2026); der Text selbst wurde am Gerät noch nicht nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
