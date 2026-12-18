---
id: C49
typ: aufgabe
titel_de: Companion: Bilder einer Person erzeugen
titel_en: Companion: create images of a person
stand: 2026-12-18 (Version 1.0)
status: beta
pfad: Hub › Einrichten › Companion Admin-Board › Bilder
voraussetzungen: [C46, C26]
tags: [werkzeug:companion, companion, bild, wavespeed, lora, openrouter]
---

# Companion: Bilder einer Person erzeugen

## Ziel

Eine Person darf Bilder schicken: Du hast Bildanbieter, Bildmodell und festes Aussehen eingestellt und im Chat ein Foto angefordert.

## Wozu / wann

Wenn eine Person ein Foto von sich oder der Szene schicken soll. Das Textmodell beschreibt die Szene, ein Bildmodell erzeugt das Bild. Bilder zeigen immer erfundene Erwachsene. Die Schlüssel der Bildanbieter hinterlegst du nicht hier, sondern im Dashboard (C26).

## Voraussetzungen

- „Online erlauben“ und der Schlüssel des Bildanbieters (OpenRouter oder WaveSpeed, Dashboard › Bilder; siehe C26).
- Eine eingerichtete Person (C46).
- Wissen vorab: Bilder bleiben in keiner Sicherung. Gute Bilder lädst du selbst herunter.

## Schritte

1. Öffne im Admin-Board die Person und den Reiter „Bilder“. Du siehst die Karten „Bilder“, „Aussehen“ und „Bildmodell“; Erklärungen stehen hinter „i“.
2. Schalte „Bilder erlaubt“ ein und wähle „Bilder pro Tag“ (3, 10 oder 30). Um Mitternacht beginnt die Zählung neu. Du siehst den Schalter an.
3. Beschreibe das feste Aussehen: Trage unter „Festes Aussehen“ eine kurze Beschreibung ein (Gesicht, Haare, Statur). Sie wird jeder Bildanfrage beigefügt, damit die Person immer gleich aussieht. Zubehör gehört nicht hierher, sondern in „Bildhinweise für die Szene“ (einer je Zeile); die Person wählt, was zur Szene passt. Erkennt das Board Zubehör im festen Aussehen, zeigt es einen Hinweis.
4. Wähle das Bildmodell: Tippe in der Karte „Bildmodell“ auf die Zeile. Du siehst das Suchblatt mit den Chips „OpenRouter“ und „WaveSpeed“. Bei OpenRouter wählst du ein Bildmodell aus der Liste (kein LoRA). Bei WaveSpeed wählst du MOSS oder FLUX.
5. Stelle bei WaveSpeed das LoRA ein, falls du eines hast: Trage die LoRA-Adresse ein (ohne Anmeldung erreichbar; ein Token in der Adresse wird beim Speichern entfernt), die Stärke (zum Start etwa 0,8), das Auslösewort (steht am Anfang jeder Bildanfrage) und optional einen Seed. Ein LoRA passt nur zum Basismodell, mit dem es trainiert wurde. Mit festem Seed siehst du Änderungen besser; unter jedem Bild steht der benutzte Wert.
6. Lege ein Ersatzmodell fest: Bei WaveSpeed ist OpenRouter der Rückfall, aber nur über „Mit OpenRouter erzeugen (ohne LoRA)“.
7. Fordere im Chat ein Foto an: Tippe neben der Eingabe auf das Kamerasymbol („Mit der nächsten Nachricht ein Foto anfordern“) und schreibe. Du siehst, dass die Person ein Bild schickt; die Anfrage ist abrufbar („Prompt kopieren“).
8. Oder erzeuge ein Bild selbst: Tippe im Menü der Chatseite auf „Bild erzeugen“, beschreibe die Szene („Was soll auf dem Bild zu sehen sein?“) und tippe auf „Erzeugen“. Du siehst „Heute noch … von … Bildern.“
9. Speichere oder lösche das Bild: Unter dem Bild stehen „Bild speichern“, „Bild teilen“ und „Bild löschen“ (zweimal tippen, gibt einen Platz im Tageslimit frei). Das Bild trägt den Hinweis „KI-erzeugt“.
10. Hole ein Ergebnis nach: Kam bei WaveSpeed kein Bild an, tippe auf „Ergebnis nachholen“. Das holt den Auftrag ohne neuen Aufruf.

Achtung: Bei WaveSpeed gehen Prompt und Bild an den Anbieter; es gibt keine Zusage zur Nicht-Speicherung, Bilder bleiben dort 7 Tage. Es gelten die Nutzungsregeln von WaveSpeed. Die geschätzten Kosten („~“) sind Listenpreise.

## Woran du erkennst, dass es geklappt hat

Im Chat erscheint ein Bild mit dem Hinweis „KI-erzeugt“, und bei WaveSpeed steht unter dem Bild der benutzte Seed. Das Tageslimit zählt herunter.

## Wenn etwas nicht klappt

| Meldung / Symptom | Ursache | Lösung |
|---|---|---|
| „Bilder sind für diese Person aus (Admin-Board, Reiter Bilder).“ | „Bilder erlaubt“ ist aus | Schalter einschalten |
| „Kein Bildmodell eingetragen (Admin-Board, Reiter Bilder).“ | Es ist kein Bildmodell gewählt | Bildmodell in der Karte „Bildmodell“ wählen |
| „Heute keine Bilder mehr.“ | Das Tageslimit ist erreicht | Bis Mitternacht warten oder das Limit erhöhen |
| „Nicht verfügbar: „Online erlauben“ ist aus oder der OpenRouter-Schlüssel fehlt.“ | Netzfreigabe oder Schlüssel fehlt | „Online erlauben“ einschalten, Schlüssel im Dashboard hinterlegen (C26) |
| „Nicht verfügbar: … der WaveSpeed-Schlüssel fehlt.“ | WaveSpeed ohne Schlüssel | Schlüssel im Dashboard unter „Bilder“ hinterlegen |
| „Kein Bild: …“ | Der Anbieter hat abgelehnt oder ist ausgefallen | Meldung lesen, noch einmal versuchen oder „Ergebnis nachholen“ |
| Die Person sieht nicht immer gleich aus | Festes Aussehen fehlt oder zu allgemein | „Festes Aussehen“ genauer beschreiben, Seed festlegen |

## Auch gesucht als

Companion-Bild, LoRA, WaveSpeed, MOSS, FLUX, Aussehen festlegen, Tageslimit

## Typische Fragen

- Wie lasse ich eine Person ein Bild schicken?
- Wie sieht die Person immer gleich aus?
- Wie viele Bilder pro Tag sind möglich?
- Was ist ein LoRA und wo trage ich es ein?
- Was tue ich, wenn kein Bild ankommt?

## Siehe auch

- C26 Bilder erzeugen
- C46 Companion einrichten
- C45 Mit einer Person chatten

## Stand und Status

Fotos im Chat (stehend, sitzend, mit Bildhinweisen) und Seed am Gerät bestätigt (17.12.2026); das neue Suchblatt für Bildmodelle und der Reiter „Bilder“ in Karten (18.12.2026) nur simuliert getestet (Status `beta`).
