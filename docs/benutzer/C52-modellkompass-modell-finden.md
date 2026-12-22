---
id: C52
typ: aufgabe
titel_de: Modellkompass: Ein passendes Modell finden und die Werte der Anfrage verstehen
titel_en: Model compass: find a suitable model and understand the values of the request
stand: 2026-12-21 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Modellkompass (der Hub-Eintrag folgt nach Freigabe; bis dahin Adresse /tools/modellkompass/index.html)
voraussetzungen: [A3]
tags: [werkzeug:modellkompass, modell, filter, parameter, request-json]
---

# Modellkompass: Ein passendes Modell finden und die Werte der Anfrage verstehen

## Ziel

Du siehst alle Modelle deiner Vermittler in einer Liste, filterst nach Zweck, Datenschutz und Kosten und liest zu jedem Modell, welche Werte du einstellen kannst und was sie bewirken.

## Wozu / wann

Wenn du nicht durch Ausprobieren herausfinden willst, welches Modell zu einem Zweck passt, oder wenn du im Dashboard das Request-JSON siehst und wissen willst, welcher Wert wofür steht.

## Voraussetzungen

- Lokale Modelle erscheinen immer. Online-Listen laden nur mit gesetztem Haken „Online erlauben“ und eingetragenem Schlüssel.

## Schritte

1. Öffne den Modellkompass. Oben wählst du den Reiter „Kompass“ oder „Werte erklärt“.
2. Unter der Suche stehen zwei Tasten. „Zweck“ öffnet die Zwecke (zum Beispiel „Code“ oder „Bild lesen“; mehrere möglich). „Filter“ öffnet Fachgebiet, Herkunft, Kosten, Kontext, LoRA, Datenschutzstufe, Inhaltsfilter und Vermittler; eine Zahl an der Taste zeigt die aktiven Filter. „Unbekanntes zeigen“ ist ein Schalter.
3. Unter „Fachgebiet“ (Medizin, Recht, Code, Finanzen) zeigt der Kompass nur Modelle aus der von Hand geprüften Fachliste, mit Quelle und einem Hinweis zum Fachgebiet (zum Beispiel: nicht für klinische Entscheidungen validiert, keine Rechts- oder Anlageberatung). Bekannte Fachmodelle, die in deinen Listen fehlen, stehen darunter mit Quelle. Allgemeine Modelle können im Fach trotzdem gut sein; dazu hat die App keine Daten.
4. Die Liste ist nach Vermittler gruppiert. Tippe ein Modell an: Du siehst Kontext, Preis, Datenschutz, Region und Inhaltsfilter, jeweils mit Herkunft und Datum der Angabe. Darunter „Was du einstellen kannst“ mit Zustand, Wirkung und Bereich jedes Werts sowie den Feldern des Request-JSON.
5. „Merken“, eine Bewertung von 1 bis 5 und eine Notiz bleiben auf deinem Gerät.
6. „↻ Listen aktualisieren“ holt die Listen der Online-Anbieter (nur mit „Online erlauben“). Die zuletzt geladene Liste bleibt mit Datum auf dem Gerät und ist auch offline sichtbar.
7. Sobald du einen Zweck gewählt hast, erscheinen unter dem Filter bis zu 5 Vorschläge. Gibt es für den Zweck einen von Hand geprüften Eintrag, steht dort die Begründung mit Quelle. Sonst heißt der Kasten „Vorschläge nach Merkmalen“: Die Modelle passen laut Daten zu deinen Filtern, sind nur nach Preis geordnet (höchstens 2 je Vermittler) und sagen nichts über die Güte. Die Listen darunter sind zunächst zu; tippe einen Vermittler an, um ihn zu öffnen (je 20 Modelle, dann „Mehr anzeigen“).
8. Im Reiter „Werte erklärt“ stehen alle Parameter, die Zustände (zum Beispiel „fest“ oder „unbekannt“), die Regeln des Request-JSON und die Felder je Schnittstelle. „du“ heißt: frei änderbar; „App“ heißt: die App baut den Wert, du kannst ihn im Request-JSON aber überschreiben.

## Woran du erkennst, dass es geklappt hat

- Die Liste ändert sich mit jedem Filter. Ohne passendes Modell steht „Kein Modell passt.“
- Bei Angaben ohne Datenlage steht „unbekannt“, nie eine geschätzte Zahl.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Online erlauben“ ist aus | Schalter nicht gesetzt | Haken in den Einstellungen setzen; ohne ihn zeigt der Kompass nur die letzte Kopie |
| „kein Schlüssel“ beim Anbieter | Schlüssel fehlt | Schlüssel in den Einstellungen eintragen |
| „Vorschläge nach Merkmalen“ statt Empfehlung | Kein von Hand geprüfter Eintrag für den Zweck | Als Vorauswahl nutzen und selbst testen; die geprüfte Liste wächst nur mit Quelle |

## Auch gesucht als

Modell finden, welches Modell, Modellauswahl, Parameter erklärt, Request-JSON, Temperatur, top_p

## Typische Fragen

- Welches Modell passt zu einem Zweck?
- Was bedeutet ein Wert im Request-JSON?
- Welche Werte kann ich selbst ändern?
- Was kostet ein Modell und wohin gehen meine Daten?

## Siehe auch

A3, C7, C9

## Stand und Status

Nur simuliert getestet, nicht am Gerät (Status `beta`). Die geprüfte Liste und die Fachliste sind Entwürfe mit wenigen Einträgen, die Erklärtexte der Parameter sind noch nicht gegengelesen. Rangfolgen aus Fremdquellen (zum Beispiel LMArena) sind nicht eingebaut: Zugriff und Antwortform sind am Handy noch zu prüfen.
