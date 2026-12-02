---
id: C18
typ: aufgabe
titel_de: docHeinz: Bücher hinzufügen und lesen
titel_en: docHeinz: add and read books
stand: 2026-12-01 (Version 1.0)
status: beta
pfad: Hub › Werkzeuge › docHeinz
voraussetzungen: [A3]
tags: [werkzeug:docheinz, buecher, lesen]
---

# docHeinz: Bücher hinzufügen und lesen

## Ziel

Du hast eigene Bücher und Texte auf dem Handy und liest sie offline in docHeinz.

## Wozu / wann

Wenn du EPUB, PDF, Markdown, HTML oder Textdateien ohne Konto und ohne Cloud lesen willst. Alles bleibt auf diesem Gerät.

## Voraussetzungen

- Heinz UI läuft (Hub erreichbar).
- Mindestens eine Datei auf dem Handy: EPUB, PDF **mit Textebene**, Markdown, HTML oder Text. Kopiergeschützte Bücher (DRM) liest docHeinz nicht.

## Schritte

1. Öffne `Hub › Werkzeuge › docHeinz`. Du siehst: die Bibliothek mit den Reitern „Bibliothek“, „Notizen“, „Wörterbücher“ und „Statistik“. Ohne Bücher steht dort „Deine Bibliothek ist leer. Tippe auf +, um Bücher hinzuzufügen.“
2. Tippe auf den runden **+**-Knopf. Du siehst: ein Menü „Hinzufügen“ mit „Bücher und Dateien“, „Fotos von Seiten“ und „Kamera“.
3. Wähle „Bücher und Dateien“ und markiere eine oder mehrere Dateien. Du siehst: „… hinzugefügt.“ und die Bücher in der Liste mit Titel, Autor, Format und Fortschritt.
4. Tippe ein Buch an. Du siehst: den Text als Seiten. Tippe **links oder rechts neben den Text**, um umzublättern. Tippe auf den **oberen Rand**, um die Leiste einzublenden: Zurück zur Bibliothek, Inhalt, Vollbild und Leseeinstellungen.
5. Mit „Inhalt“ springst du zu einem Kapitel; unten steht „Seite x von y“ mit Fortschrittsbalken.
6. Mit „Leseeinstellungen“ änderst du Schriftgröße, Schrift, Abstände, Ränder, Spalten und Farben (Thema: Auto, Hell, Sepia, Dunkel, Schwarz). Standardmäßig gilt eine Einstellung für alle Bücher; innerhalb eines Buches kannst du sie nur für dieses Buch ändern („Dieses Buch“).
7. Zurück in der Bibliothek: Mit dem Suchfeld („Titel oder Autor suchen …“) und der Sortierung (Zuletzt gelesen, Titel, Autor, Hinzugefügt, Fortschritt) findest du Bücher wieder. Oben erscheint die Karte „Weiterlesen“ mit dem zuletzt gelesenen Buch.
8. Löschen: Tippe beim Buch auf das Papierkorb-Symbol und bestätige. Das Buch verschwindet nur von diesem Gerät.

## Woran du erkennst, dass es geklappt hat

Das Buch steht in der Liste, öffnet sich und blättert. Nach dem Schließen zeigt die Karte „Weiterlesen“ die Stelle, an der du aufgehört hast.

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „… ist kopiergeschützt (DRM)“ | Das Buch hat einen Kopierschutz | docHeinz liest solche Bücher nicht; eine Datei ohne Kopierschutz verwenden |
| „… hat keine Textebene (vermutlich eingescannte Seiten)“ | Das PDF besteht aus Bildern | Texterkennung starten (C31) |
| „Das Format .xyz wird nicht unterstützt“ | Dateityp nicht lesbar | in EPUB, Markdown, HTML oder Text umwandeln (Werkzeug convert2) |
| „Speicher ist nicht verfügbar“ oder „nicht genug Speicher“ | Privates Fenster oder Gerät voll | normales Fenster nutzen, Bücher löschen; Speicherhinweis im Menü › Speicher |
| Bücher fehlen nach dem Wechsel zwischen App und Browser-Tab | App und Browser-Tab haben getrennte Speicher (A2) | immer im selben Zugang arbeiten, siehe C22 |

## Auch gesucht als

eBook, EPUB, lesen, Reader, Buch öffnen, Bibliothek

## Typische Fragen

- Wie füge ich ein Buch hinzu?
- Wie lese ich ein EPUB in Heinz UI?
- Wo finde ich meine Bücher?
- Welche Buchformate kann docHeinz öffnen?

## Siehe auch

C28, C29, C30, C31, C32, C22, A3

## Stand und Status

Aus den Beschriftungen und dem Code der App geschrieben. Das Werkzeug selbst ist am Handy bestätigt (Entwickler, 26.11. bis 01.12.2026); dieser Text wurde am Gerät noch nicht Schritt für Schritt nachvollzogen (Status `beta`). Stellen mit „zu prüfen“ sind Angaben, die der Code nicht eindeutig zeigt.
