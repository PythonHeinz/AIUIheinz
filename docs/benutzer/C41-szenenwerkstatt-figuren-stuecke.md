---
id: C41
typ: aufgabe
titel_de: Szenenwerkstatt: Figuren und Stücke anlegen
titel_en: Scene workshop: create characters and pieces
stand: 2026-12-29 (Version 1.2)
status: beta
pfad: Hub › Werkzeuge › Szenenwerkstatt › Figuren
voraussetzungen: [C9]
tags: [werkzeug:szenenwerkstatt, roman, figur, stück, besetzung]
---

# Szenenwerkstatt: Figuren und Stücke anlegen

## Ziel

Du hast Figuren für deine Geschichte angelegt, sie zu einem Stück (deinem Buch) zusammengestellt und ein Modell gewählt, das sie spielt.

## Wozu / wann

Die Szenenwerkstatt ist für angehende Autoren: Zwei selbst erfundene Figuren führen einen Dialog, du führst Regie und kopierst das Ergebnis als Skript. Dieses Kapitel ist der Anfang. Der Dialog selbst steht in C42, Folgen und Wege in C43, Skript und Export in C44. Die Werkstatt schickt Texte an OpenRouter oder Google; je nach Modell kostet das Guthaben. Alles andere (Figuren, Szenen, Skripte) bleibt auf deinem Gerät.

## Die Bausteine

Eine **Figur** ist eine Person mit ihrem Bogen; alle Figuren bilden einen gemeinsamen Pool. Ein **Stück** ist dein Buch: eine Besetzung aus dem Pool und seine Szenen. Eine **Szene** ist ein Kapitel mit zwei Figuren, Ort, Zeit und Ausgangslage. Ein **Beitrag** ist, was eine Figur sagt oder tut. Eine Figur kann in mehreren Stücken mitspielen. Jede Figur kennt nur ihren eigenen Bogen und das, was in ihrer Szene gesagt oder getan wurde.

## Voraussetzungen

- „Online erlauben“ ist eingeschaltet (Hub, Kopfzeile; siehe C9).
- Ein Schlüssel für OpenRouter oder Google ist hinterlegt (Dashboard › Modelle; siehe C9).
- Ein Standardmodell ist gewählt (Schritt 2).
- ZDR (Zero Data Retention) gilt nur für OpenRouter; wo es kein Anbieter für das Modell bietet, fragt die Werkstatt nach.

## Schritte

1. Öffne `Hub › Werkzeuge › Szenenwerkstatt`. Du siehst oben die Register „Figuren“, „Stücke“, „Modelle“ und „Einstellungen“.
2. Tippe im Register „Modelle“ beim Standardmodell auf die Modellzeile. Du siehst von unten die Auswahl: oben „OpenRouter“ oder „Google“, darunter die Suche (zum Beispiel „gemma“). Die Liste lädt selbst, ↻ lädt sie neu. Fehlen „Online erlauben“ oder der Schlüssel, fragt die Auswahl danach. Der Erzähler nimmt ohne eigene Wahl das Standardmodell.
3. Tippe im Register „Figuren“ auf den runden Knopf oben rechts („Neue Figur“). Du siehst das Figurenblatt mit Name, Kern, Vorgeschichte, Wesen, Sprechweise, Wissensgrenzen, Regeln, Tabus, Ziel und Geheimnis; dazu die Rubriken Wissen, Leute (auch Beziehungen), Regler und Modell. In der Rubrik Regler steht über den Reglerkarten ein Pad für „sanft ↔ frech“ (waagerecht) und „nachgiebig ↔ eigensinnig“ (senkrecht); der Griff rastet auf den fünf Stufen ein, gespeichert wird beim Loslassen, und die beiden Einzelregler darunter bewegen sich mit. Ziel ist, was die Figur im ganzen Roman will; das Geheimnis kennt nur sie. Bilder gibt es hier nicht.
4. Lass dir beim Ausfüllen von einem anderen Modell helfen: Tippe im Figurenblatt auf „Anweisung kopieren“, gib sie einem KI-Chat deiner Wahl, erzähle ihm von der Figur und füge seine Antwort ein. Du siehst die Felder gefüllt. „Person kopieren“ gibt die Figur als Text (JSON) aus, zum Sichern oder Weitergeben; einfügen kannst du ihn im selben Blatt.
5. Oder lass das Modell direkt ausfüllen: Im selben Blatt (Figur, Szene, „Stück mit KI anlegen“) beschreibst du oben in eigenen Worten, was du willst, und tippst „Mit Modell ausfüllen“. Es antwortet das unter „Modelle“ als Erzähler eingestellte Cloud-Modell (nur mit „Online erlauben“ und Schlüssel). Den Entwurf siehst du im Einfügefeld, änderst ihn und tippst „Übernehmen“. Gesendet wird nur deine Beschreibung und die Anweisung. Das Kopieren aus anderen Quellen bleibt daneben bestehen.
6. Unter „Welches Modell“ wählst du den Weg: „Cloud“ nimmt das Erzählermodell (ohne eigenes: das Standardmodell), „Auf diesem Gerät“ nutzt LiteRT-LM, das in Termux laufen muss (`litert-lm serve --cors-origin http://localhost:3000`). Eine Figur entsteht lokal in vier kleinen Schritten (Kern, Wesen, Wissen und Personen, Regler-Stufen); die Regler-Sätze bleiben die Vorgaben. Szene und Stück laufen in einem Schritt. Schlägt ein Schritt fehl, bleibt der Rest im Entwurf stehen.
5. Lege eine Abwandlung an: „Als neue Figur kopieren“ erzeugt eine Kopie, etwa dieselbe Person zehn Jahre älter. Du siehst die Kopie als eigene Figur in der Liste.
6. Ordne die Figuren. Trage eine „Unterzeile“ ein (zum Beispiel Werk und Typ): Sie steht in Liste und Auswahl und hilft beim Wiederfinden; das Modell sieht sie nie. Wähle eine Gruppe (zum Beispiel „Denker & Grübler“): Sie bestimmt die Farbe, ohne Gruppe ist die Figur grau.
7. Filtere die Liste: Über der Liste stehen acht farbige Felder (die achte Gruppe, „Frei“, benennst du selbst; „Alle“ hebt die Wahl auf) und ein Suchfeld. Der runde Knopf ⚥ schaltet zwischen allen, weiblichen und männlichen Figuren um. Du siehst nur noch passende Figuren.
8. Lass fehlende Angaben ergänzen: „Gruppe und Geschlecht vorschlagen“ erscheint nur, solange bei einer Figur etwas fehlt. Es schickt Name und Kern dieser Figuren an das Erzähler-Modell (braucht „Online erlauben“). Du prüfst und übernimmst erst dann.
9. Wechsle ins Register „Stücke“ und tippe auf „Neues Stück“. Gib einen Titel ein. Du siehst das leere Stück.
10. Tippe im Stück auf „+ Figur hinzufügen“. Du siehst ein Blatt von unten mit Suche; die gewählte Figur gehört jetzt zur Besetzung.
11. Nimm eine Figur wieder heraus: Halte ihren Namen lange gedrückt und bestätige im Blatt. „Rückgängig“ holt sie zurück. Die Figur selbst bleibt im Pool.
12. Verwalte das Stück über „⋯“ oben rechts: Umbenennen, Duplizieren (Kopie samt Szenen, zum Ausprobieren) und Löschen (nimmt die Szenen mit, die Figuren bleiben).
13. Lass dir ein ganzes Stück anlegen: Tippe unter „Stücke“ auf „Stück mit KI anlegen“. Du siehst ein Blatt mit einer Anweisung für ein anderes Modell; deine Figuren stehen darin nur als Hintergrund. Füge die Antwort (Titel und auf Wunsch die erste Szene) ein und tippe auf „Übernehmen“. Du siehst das neue Stück. Die Figuren trägst du danach selbst ein, auch die beiden der ersten Szene.
14. Sieh in der Figur nach, wo sie mitspielt: Unter „Stücke“ stehen nur ihre eigenen. Mit × nimmst du sie aus einem Stück, mit „Zu Stück hinzufügen …“ (mit Suchfeld) kommt eines dazu. In der Figurenliste wählst du „Alle Figuren“, „Ohne Stück“ oder ein Stück.

## Woran du erkennst, dass es geklappt hat

Die Figuren stehen in der Liste, das Stück zeigt seine Besetzung, und beim Standardmodell steht der Name des gewählten Modells. Jetzt kannst du eine Szene anlegen (C42).

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Noch nicht bereit“ | „Online erlauben“, Schlüssel oder Standardmodell fehlt | Im Register „Modelle“ nachholen |
| Die Modellliste ist leer | Kein Schlüssel oder „Online erlauben“ aus | Schlüssel hinterlegen, ↻ antippen |
| Der Vorschlag für Gruppe und Geschlecht erscheint nicht | Bei allen Figuren sind beide Angaben schon da | Das ist richtig; der Knopf erscheint nur bei fehlenden Angaben |
| „Person kopieren“ lässt sich nicht einfügen | Der Text ist abgeschnitten oder kein JSON | Das andere Modell den ganzen Codeblock noch einmal ausgeben lassen |
| Die Figur fehlt im Stück | Sie gehört nicht zur Besetzung | „+ Figur hinzufügen“ oder in der Figur „Zu Stück hinzufügen …“ |

## Auch gesucht als

Roman schreiben, Figur erfinden, Charakter anlegen, Besetzung, Buch planen, Rollenspiel

## Typische Fragen

- Wie lege ich eine Figur für meinen Roman an?
- Wie bekomme ich eine Figur schneller ausgefüllt?
- Kann dieselbe Figur in mehreren Stücken mitspielen?
- Wie ordne ich viele Figuren?
- Wie lege ich ein ganzes Stück mit KI an?

## Siehe auch

- C42 Dialog führen und lenken
- C43 Szene beenden, Folgen und Wege
- C44 Skript kopieren, ausgeben und sichern
- C9 Online-Modelle

## Stand und Status

Figuren, Stücke und Modellwahl am Gerät bestätigt (17.12.2026); Gruppen mit Farben, Suche, KI-Vorschlag, Unterzeile und „Stück mit KI anlegen“ sowie das Pad für frech und eigensinnig (29.12.2026) nur simuliert getestet (Status `beta`).
