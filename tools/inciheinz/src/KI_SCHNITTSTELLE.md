# KI-Schnittstelle: Anforderung von INCIheinz an `lib/providers.js` (Plattform AIUIheinz)

Stand 01.12.2026, aus `src/proto/js33.js` (`kiCall`/`kiRaw`, Google nativ `generateContent`). Antwort auf Abschnitt D der Antwort des Root-Strangs. Gilt, bis die Plattform die Funktionen kennt; bis dahin bleibt `kiCall` der Adapter.

## 1 Aufruf
`kiCall(system, user, opts)`; `opts`: `json:true` (JSON-Modus), `images:[{mime,data}]` (Base64 ohne Präfix; vorher auf höchstens 1600 px verkleinert, `kiShrink`), `max` (Eingabegrenze in Zeichen, Vorgabe 60 000), `timeout` (ms). Eingabe über der Grenze oder Bilder über 18 MB: Fehler `zu-lang`, ohne Netzaufruf. Wirft `aus`, wenn KI nicht freigeschaltet ist (kein Schlüssel oder nicht geprüft): **ohne Freigabe nie ein Netzaufruf**. Schlüssel liegen nie im Datenbestand und nie in der Sicherung.

## 2 Fehlercodes (genau diese; Text je Code in `kiErrText`)
| Code | Auslöser |
|---|---|
| `aus` | KI nicht freigeschaltet |
| `zu-lang` | Eingabe über `max` oder Bilder über 18 MB |
| `key` | HTTP 400 oder 403 |
| `modell` | HTTP 404 |
| `limit` | HTTP 429 |
| `dienst` | anderer HTTP-Fehler |
| `leer` | Antwort ohne Text |
| `zeit` | Zeitgrenze erreicht (Abbruch) |
| `netz` | Netzwerkfehler |
| `format` | JSON nicht lesbar (`kiJson` entfernt Codezäune und sucht das äußere `{…}`) |

## 3 Zeitgrenze
Vorgabe `min(170 s, 45 s + 8 ms je Zeichen der Nutzereingabe + 15 s je Bild)`; `opts.timeout` überschreibt.

## 4 Aufrufstellen (10) und was sie brauchen
App-Guide (js34, Text), Rezept aus Text (js36, Text, JSON), Rezept aus Foto (js36, Bilder, JSON), Prüfung Ausstattung/Bestand (js37, Text/JSON), Rechnung (js37, Text/JSON), Auswertung (js38, `json:true`), Gesprächszusammenfassung (js39, Text), Rohstoff aus Bildern (js41, Bilder, JSON), Lokalisierung der Zutaten (js42, JSON), Übersetzung (js43, JSON, Glossar).

## 5 Testfälle (je Code ein Fall, simulierter Anbieter)
1. HTTP 400/403 → `key`; 404 → `modell`; 429 → `limit`; 500 → `dienst`; leere Antwort → `leer`.
2. Antwort verzögert über die Zeitgrenze → `zeit`; Netz abgeschnitten → `netz`.
3. JSON mit Codezaun und Vor-/Nachtext → wird gelesen; kaputtes JSON → `format`.
4. Eingabe über `max` und Bilder über 18 MB → `zu-lang`, kein Netzaufruf (Zähler 0).
5. Ohne Schlüssel oder ohne Prüfung → `aus`, kein Netzaufruf.
6. Mock-Haken `window.KI_MOCK(system,user,model,opts)` für Tests der Aufrufstellen (bleibt als Testschnittstelle erwünscht).
7. Mauer: ohne Haken „Online erlauben“ geht keine Anfrage nach außen (die Plattform prüft das; INCIheinz hat statt des Hakens die Freigabe über den geprüften Schlüssel).
