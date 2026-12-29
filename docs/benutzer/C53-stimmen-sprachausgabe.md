---
id: C53
typ: aufgabe
titel_de: Stimmen: Standardstimme, eigene Stimme aufnehmen und als KI-Stimme nutzen
titel_en: Voices: default voice, record your own and use it as AI voice
stand: 2026-12-29 (Version 2.5)
status: beta
pfad: Hub › Einrichten › Stimmen
voraussetzungen: [A3]
tags: [werkzeug:stimmen, stimme, sprachausgabe, vorlesen]
---

# Stimmen: Standardstimme, eigene Stimme aufnehmen und als KI-Stimme nutzen

## Ziel

Du legst fest, mit welcher Stimme die Heinz UI spricht, und hörst sie an einem Testsatz. Außerdem nimmst du eigene Stimmen auf und speicherst sie auf dem Handy.

## Wozu / wann

Wenn die automatisch gewählte Stimme nicht gefällt oder zu schnell spricht. Eine eigene Stimme kann jeden Text als KI-Stimme sprechen; dafür braucht es das Netz und kostet meist etwas. Ist deine eigene Stimme die Standardstimme, sprechen auch der Vorlese-Knopf im Chat und im Dashboard und das Vorlesen in docHeinz mit ihr.

## Voraussetzungen

- Ein Browser mit Sprachausgabe und mindestens eine installierte Stimme (Android: Einstellungen für die Text-in-Sprache-Ausgabe).
- Für die KI-Stimme: „Online erlauben“ (Dashboard, Verbindung & Datenschutz) und ein OpenRouter-Schlüssel (Dashboard › Modelle).

## Schritte

1. Öffne `Hub › Einrichten › Stimmen`. Die Seite hat vier Tabs: „Vorlesen“ (Start), „Meine Stimmen“, „KI & Hörprobe“ und „Testblatt“.
2. Passe bei Bedarf den Testsatz an und stelle das Tempo mit dem Regler ein.
3. Wähle unter „Standardstimme“ eine Stimme oder „Automatisch“. Oben stehen „Automatisch“ und deine Stimmen, darunter die Gerätestimmen der App-Sprache. „Alle Sprachen zeigen“ ergänzt jede weitere Sprache als zugeklappte Zeile mit Anzahl; antippen zum Öffnen.
4. Tippe „Sprechen“. „Stopp“ bricht ab.

### Eigene Stimme aufnehmen

1. Wechsle in den Tab „Meine Stimmen“, tippe „Neue Stimme aufnehmen“, gib einen Namen ein und wähle die Sprache.
2. Such dir einen ruhigen Raum. Tippe „Aufnehmen“, erlaube das Mikrofon, sei eine Sekunde still und lies den angezeigten Text vor. Du kannst den Text im Feld ändern oder durch eigenen ersetzen, auch in Dialektschreibung; schreib ihn so, wie du ihn sprichst. Willst du frei oder im Dialekt sprechen, setz vorher den Haken „Frei sprechen“: dann geht zu dieser Aufnahme kein Vorlesetext mit. Tippe „Fertig“. Je Aufnahme 10 bis 30 Sekunden; die Laufzeit steht unter dem Knopf, die Punkte 1 bis 3 zeigen den Stand.
3. Hör die Aufnahme an; der Knopf wird dabei zu „Stopp“ und hält die Wiedergabe an. Passt sie nicht, verwirf sie und nimm neu auf. Bis zu drei Aufnahmen sind möglich, eine reicht zum Speichern. Jede hat ihren eigenen Vorlesetext: 1 „Melodie“, 2 „Zischlaute“, 3 „Harte Laute“ (mit Zahlen). Nach jeder Aufnahme erscheint der nächste Text. Die Reihenfolge ist frei: Tipp eines der drei Felder an. Bei einem schon aufgenommenen Feld ersetzt „Neu aufnehmen“ die alte Aufnahme, erst wenn die neue geklappt hat.
4. Gib an, wessen Stimme es ist, bestätige die Zustimmung und tippe „Stimme speichern“. Der Knopf ist erst nutzbar, wenn eine Aufnahme da und der Haken gesetzt ist. „Abbrechen“ führt ohne Speichern zurück zur Liste.
5. In der Liste spielt der Lautsprecher die Aufnahme ab, der Papierkorb löscht die Stimme (zweimal tippen).

Nimm nur deine eigene Stimme auf oder die einer Person, die zugestimmt hat. Die Aufnahmen bleiben auf dem Handy. Wird später über einen Online-Dienst mit dieser Stimme gesprochen, gehen sie bei jeder Anfrage mit. Es passen bis zu 20 Stimmen hinein. Sie sind nicht Teil der Sicherungen.

### Eine gespeicherte Stimme verbessern

1. Im Tab „Meine Stimmen“ zeigt jede Stimme, wie viele Aufnahmen sie hat (zum Beispiel „1/3 Aufnahmen“).
2. Tippe „Verbessern: Aufnahme hinzufügen“ (bei drei Aufnahmen: „Aufnahmen bearbeiten“).
3. Nimm die fehlenden Texte auf oder verwirf eine Aufnahme mit dem Papierkorb und sprich sie neu. Du kannst auch den Namen ändern.
4. Bestätige die Zustimmung erneut und tippe „Änderungen speichern“. „Abbrechen“ lässt die Stimme, wie sie war.

Beim Sprechen gehen alle Aufnahmen der Stimme mit. Nimmt ein Modell nur einen Clip, werden sie aneinandergehängt. Die Anfrage wird dadurch größer. Ob drei Aufnahmen hörbar besser klingen als eine, ist nicht belegt; vergleiche in der Hörprobe.

### Mit der eigenen Stimme sprechen (KI-Stimme)

1. Wähle unter „Standardstimme“ deine Stimme und tippe „Sprechen“.
2. Beim ersten Mal je Sitzung erscheint der Kostenhinweis mit Schätzung. Tippe „Senden“.
3. Während der Wiedergabe steht „KI-Stimme“ unter den Knöpfen. Derselbe Text kommt beim nächsten Mal aus dem Speicher: ohne Netz und ohne neue Kosten.

Bei jeder neuen Anfrage gehen deine Aufnahme und der Text an OpenRouter und den Anbieter des Modells. Wie diese die Aufnahme behandeln, ist nicht geprüft. Ohne „Online erlauben“ oder ohne Schlüssel spricht stattdessen eine Browser-Stimme. Lange Texte werden satzweise in Abschnitte geteilt und nacheinander gesprochen. Je Tag sind standardmäßig 20.000 Zeichen möglich (einstellbar im Tab „KI & Hörprobe“, dort mit Balken für den Verbrauch), etwa 20 Minuten Sprache.

### Im Chat, im Dashboard und in docHeinz

1. Wähle hier unter „Standardstimme“ deine eigene Stimme.
2. **Chat und Dashboard:** Tippe unter der letzten Antwort auf den Vorlese-Knopf (Lautsprecher, der letzte). Ohne eigene Standardstimme liest dort eine Gerätestimme. Beim ersten Mal je Sitzung fragt die App, ob gesendet werden darf. Daneben steht „KI-Stimme“, derselbe Knopf hält an.
3. **docHeinz:** Im Buch die Leseeinstellungen öffnen und „Vorlesen“ antippen. Die Leiste zeigt „KI-Stimme“. Willst du für Bücher lieber eine Gerätestimme, halte an und wähle sie in der Stimmenliste; die Wahl gilt nur für docHeinz.

In docHeinz geht der Buchtext Abschnitt für Abschnitt an OpenRouter und kostet Geld: je nach Modell grob 0,15 USD für 10.000 Zeichen (rund 10 Minuten), ein ganzes Buch also mehrere Dollar. Springen mit „Voriger“ oder „Nächster Satz“ erzeugt neue Abschnitte und damit neue Kosten.

### Hörprobe

1. Öffne den Tab „KI & Hörprobe“ und schreib dort einen Testsatz (derselbe wie unter „Vorlesen“).
2. Wähle unter „Hörprobe“ die Stimme, die Modelle und die Länge der mitgeschickten Aufnahme (alle Aufnahmen, nur die erste oder die ersten 20 Sekunden).
3. Tippe „Hörprobe starten“. Die Modelle sprechen nacheinander; jedes wird einzeln berechnet. Beim ersten Mal erscheint vorher der Kostenhinweis direkt unter dem Knopf. Mit „Anhören“ spielst du ein Beispiel noch einmal ab, ohne neue Kosten.
4. Gefällt eines, tippe „Dieses Modell nehmen“.

### Testblatt: welche Laut-Hinweise klappen

Hinweise wie `[laughing]` oder `[sigh]` im Text sind Vorschläge an das Modell, keine festen Befehle.

1. Öffne den Tab „Testblatt“ und wähle Stimme und Modell. Das Modell gilt dann auch sonst beim Sprechen.
2. Tippe bei einem Hinweis auf den Lautsprecher. Ein kurzer Satz wird erzeugt und abgespielt; jede neue Erzeugung kostet Geld, beim ersten Mal erscheint der Kostenhinweis.
3. Bewerte mit „klappt“, „halb“ oder „nein“. Ein zweites Tippen nimmt die Wertung zurück.
4. Unter „Bisher brauchbar“ stehen die Hinweise mit „klappt“, mit „Kopieren“ übernimmst du sie.

Die Wertungen werden je Stimme und Modell nur in diesem Browser gespeichert. Im Hörspiel erzeugt `[pause: 2]` immer zwei Sekunden Stille, weil die App sie selbst einsetzt.

### Deutsch oder Englisch

Ein eigener Sprachschalter für die Wiedergabe fehlt. Was gilt, hängt von der Stimme ab:

| Stimme | Welche Sprache |
|---|---|
| Eigene Stimme (KI-Stimme) | die Sprache des Textes; der Schalter EN/DE ändert daran nichts. Englischer Text wird englisch gesprochen, ein Akzent ist möglich (nicht am Handy geprüft) |
| „Automatisch“ auf der Seite „Stimmen“, Vorlese-Knopf in Chat und Dashboard | folgt dem Schalter EN/DE oben rechts, nicht dem Text |
| Fest gewählte Gerätestimme auf der Seite „Stimmen“ | ihre eigene Sprache |
| docHeinz | die Sprache des Buchs, wenn bekannt, sonst der Schalter |

Für einen englischen Text mit Gerätestimme stellst du also vor dem Vorlesen auf EN, oder du wählst auf der Seite „Stimmen“ eine englische Stimme („Alle Sprachen zeigen“). „Sprache der Aufnahme“ bestimmt nur, welche Vorlesetexte du beim Aufnehmen bekommst.

## Woran du erkennst, dass es geklappt hat

- Du hörst den Testsatz mit der gewählten Stimme und dem gewählten Tempo.
- Eine neue Stimme steht unter „Meine Stimmen“, und der Lautsprecher daneben spielt ihre Aufnahme ab (nochmal tippen hält an).

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „braucht das Netz“ | gewählte Stimme ist eine Netzstimme und „Online erlauben“ ist aus | Stimme mit dem Kennzeichen „Lokal“ wählen |
| „keine Offline-Stimme“ | für die Sprache ist keine Stimme installiert | Stimmpaket in Android laden |
| „Kein Zugriff aufs Mikrofon“ | Erlaubnis abgelehnt | in den Website-Einstellungen des Browsers das Mikrofon erlauben |
| „Zu kurz“ | Aufnahme unter 10 Sekunden | länger sprechen |
| „Störgeräusche“ oder „Sehr leise“ | lauter Raum oder zu weit weg | ruhiger Raum, näher ans Mikrofon; notfalls den Rauschfilter einschalten |
| „Dieses Modell kann keine Stimme nachbilden“ | der Anbieter bietet das Klonen nicht an | anderes Modell wählen |
| „Keine Antwort in 90 Sekunden“ | Dienst oder Netz hängt | später noch einmal; berechnet werden kann die Anfrage trotzdem |
| „Gescheitert: HTTP …“ | Antwort des Dienstes, z. B. Schlüssel falsch oder Guthaben leer | Meldung lesen, Schlüssel und Guthaben bei OpenRouter prüfen; mit dem Haken „ohne Datenspeicherung“ ihn ausschalten |
| Nichts zu hören | Medienlautstärke aus | Lautstärke prüfen |

Netzstimmen des Browsers schicken den Text an ihren Anbieter. Ohne „Online erlauben“ verwendet die Heinz UI sie nicht.

## Auch gesucht als

Sprachausgabe, Stimme aufnehmen, Stimme klonen, Vorlesestimme, TTS, Stimme ändern, Sprechtempo

## Typische Fragen

- Wie ändere ich die Stimme?
- Kann ich offline vorlesen lassen?
- Wie stelle ich das Sprechtempo ein?
- Kann ich meine eigene Stimme aufnehmen?

## Siehe auch

A3, C18

## Stand und Status

Status `beta`. Browser-Stimmen und Aufnahme hat der Entwickler am 26.12.2026 am Handy bestätigt. Die KI-Stimme und die Hörprobe sind nur simuliert getestet, nie mit einem Schlüssel; die Modellliste stammt aus der Doku vom 26.12.2026.
