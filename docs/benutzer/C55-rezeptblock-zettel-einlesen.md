---
id: C55
typ: aufgabe
titel_de: Rezeptblock: handschriftliche Zettel fotografieren und ablegen
titel_en: Recipe pad: photograph handwritten notes and keep them
stand: 2026-12-30 (Version 1.8)
status: beta
pfad: Hub › Werkzeuge › Rezeptblock
voraussetzungen: []
tags: [werkzeug:rezeptblock, rezept, handschrift, foto, ordner]
---

# Rezeptblock: handschriftliche Zettel fotografieren und ablegen

## Ziel

Aus einem Zettel wird eine Notiz mit Titel, Modulen, Foto und gelesenem Text, abgelegt in einem Ordner auf deinem Gerät.

## Wozu / wann

Für Naturkosmetik- und Kochrezepte auf Papier, als Zettel oder gedruckte Buch- und Heftseite, auch für andere Zettel. Gelesen werden soll der ganze Text mit Anleitung. Zwei Mengenspalten werden beide übernommen. Mengen rechnet die App auf Wunsch um (C56), mit einem Lager gleicht sie nichts ab.

## Voraussetzungen

- Ein Modell, das Bilder liest: ein Cloud-Modell („Online erlauben“ und ein Schlüssel; den Gemini-Schlüssel trägst du im Rezeptblock unter Einstellungen ein) oder ein Modell auf dem Gerät mit Bildverständnis.

## Schritte

1. Öffne `Hub › Werkzeuge › Rezeptblock` und tippe auf „Zettel fotografieren“ oder das Bild-Symbol daneben (Galerie). Ohne Schlüssel öffnen sich beim ersten Start die Einstellungen (oben rechts auch später): Sprache, „Online erlauben“, Gemini-Schlüssel mit „Speichern und testen“ oder „Schlüssel löschen“.
2. Gehören mehrere Fotos zu einer Notiz, füge sie mit „Weiteres Foto“ an.
3. Wähle Anbieter und Modell und tippe auf „Einlesen“. Erst schreibt das Modell die Seite ab, dann wird der Text in Module gegliedert.
4. Prüfe oben Titel, Art, Ordner (auch „Sonja Rezepte/Seifen“) und Schlagwörter; beim Tippen werden vorhandene vorgeschlagen.
5. Vergleiche mit dem Foto, besonders Zahlen und „?“. Menge, Einheit und Zutat änderst du direkt in der Zeile; eine fehlende zweite Spalte legst du mit „⋯“ › „Zweite Menge dazu“ an. Mehrere eingefügte Zeilen werden zu mehreren Zeilen. „+ Zutat“ und „+ Schritt“ stehen unter jedem Modul.
6. „⋯“ an einer Zeile verschiebt oder entfernt sie, auch in ein anderes Modul. Im Modulkopf führt „⤒“ mit dem Modul darüber zusammen; „⋯“ verschiebt, entfernt oder macht aus der Notiz eines Moduls einzelne Zutaten oder Schritte.
7. Unter „Nicht zugeordnet“ schickt „→ Modul“ eine Zeile mit einem weiteren Tipp in ein Modul.
Stehen zwei Rezepte auf dem Zettel, erscheint „In 2 Notizen teilen“; beide werden sofort gespeichert und behalten das Foto. Wird das nicht erkannt: am Modul „⋯“ › „In eigene Notiz speichern“.

Die Einheit tippst du an und wählst sie aus einer Liste („Andere Einheit“ für eigene). „−“ und „+“ ändern Mengen ohne Tastatur (gedrückt halten zählt weiter); Tippen auf die Zahl öffnet die Tastatur. Am Griff „⠿“ ziehst du Zutaten und Schritte, auch in ein anderes Modul. Der Pfeil oben (oder die Zurück-Geste) geht eine Seite zurück; Ungespeichertes bleibt als Entwurf liegen.

**Statt Foto: Text oder Link.** Das Dokument-Symbol neben der Galerie öffnet „Text oder Link“. „Aus Zwischenablage“ holt kopierten Text (oder lange ins Feld drücken und „Einfügen“). Steht nur eine Web-Adresse im Feld, holt „Seite holen“ den Text der Seite, nur mit „Online erlauben“; die Website sieht dabei deinen Abruf. Lösche Überflüssiges und tippe auf „Gliedern“. Die Notiz hat kein Foto, bei einem Link merkt sie sich die Quelle. Seiten mit Anmeldung oder Bezahlschranke lassen sich nicht holen: Text kopieren und einfügen.

**Schnellerfassung.** Der Schalter auf der Startseite (anfangs aus) spart die Schritte 2 bis 9: Jedes Foto, auch jedes aus einer Galerie-Auswahl, wird eine eigene Notiz, geht sofort an den Anbieter und wird als „ungeprüft“ gespeichert. Ebenso ein Text nach „Gliedern“. Ohne Netz oder bei einem Fehler bleibt der Eintrag in der Warteschlange; „Jetzt lesen“ versucht es erneut, „⋯“ liest von Hand oder löscht. Einmal musst du vorher ein Modell gewählt haben. Gelesen wird nur, solange der Rezeptblock offen ist. Mehrseitige Zettel erfasst du mit ausgeschaltetem Schalter. „Ungeprüft (n)“ über der Liste zeigt, was noch zu prüfen ist; in der Notiz „Als geprüft markieren“ oder bearbeiten und speichern.

8. Stimmt der gelesene Text nicht, öffne „Gelesener Text“: verbessern und „Aus diesem Text neu gliedern“, oder „Fotos neu einlesen“.
9. Unten: ↶ nimmt Änderungen zurück, „Speichern“ legt ab, „⋯“ enthält Export, Kopieren, „Zurück ohne Speichern“ und „Löschen“. Ungespeichert hält das Gerät eine Notiz zum Weiterbearbeiten fest.

## Woran du erkennst, dass es geklappt hat

Die Notiz steht in der Liste unter ihrem Ordner. Antippen öffnet sie zum Lesen (siehe C56).

## Wenn etwas nicht klappt

| Symptom | Ursache | Lösung |
|---|---|---|
| „Online erlauben“ ist aus | Cloud-Modell gewählt | In den Einstellungen einschalten oder ein Modell auf dem Gerät wählen |
| Kein Modell, das Bilder liest | Auf dem Gerät fehlt ein solches Modell | Anderen Anbieter wählen |
| Anleitung oder Spalte fehlt | Das Modell hat nicht die ganze Seite gelesen | „Fotos neu einlesen“ mit stärkerem Modell oder Seite in zwei Fotos |
| „Gliedern misslungen“ | Das Modell hat nicht wie verlangt geantwortet | Neu gliedern oder ein anderes Gliederungsmodell wählen |
| Wörter oder Zahlen falsch | Handschrift falsch gelesen | Im Feld ändern, oder ein anderes Modell versuchen |

## Auch gesucht als

Notizzettel, Schnellerfassung, Warteschlange, ungeprüft, offline fotografieren, Rezept aus Link, Text einfügen, Zwischenablage, Rezept abfotografieren, Handschrift lesen, Rezeptordner.

## Typische Fragen

- Wie lese ich einen handschriftlichen Zettel ein?
- Was geht dabei in die Cloud?
- Wie lege ich Notizen in Ordnern ab?
- Wo werden meine Notizen gespeichert?

## Siehe auch

- C56
- C21

## Stand und Status

Status `beta`. Nur simuliert getestet, noch mit keinem echten Modell und keinem echten Zettel. Notizen und Fotos liegen nur im Speicher dieses Browsers und sind **nicht** in der Sicherung: Wer die Websitedaten löscht, verliert sie.
