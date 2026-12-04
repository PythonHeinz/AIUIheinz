# AUFTRAG Personas (Strang AIUIheinz-Personas)

Angelegt 04.12.2026 im Root-Strang auf Wunsch des Entwicklers (14:53). Startsatz: „AIUIheinz-Personas: nach `docs/agent/AUFTRAG_Personas.md`.“ **Abgrenzung:** Der Strang `AIUIheinz-Personen` (Personenleiste, Laufzeit, Konfigurationen, `AUFTRAG_Personen.md`) ist fertig und betrifft die **Bedienung**. Dieser Strang betrifft den **Inhalt** der Personen: Rolle, Systemprompt, Ton, Beispiele, Stoppwörter, Modellwahl. Begriffe: „Person“ ist die Auswahl in der Leiste (Nativ, Heinz, Wilson, Audit, Code, Kreativ), „Persona“ die Rollenbeschreibung als Daten (`docs/agent/BEGRIFFE.md`).

## Ziel
Die einzelnen Personen weiter ausarbeiten und spezifizieren: Wer ist die Person, wofür taugt sie, wie klingt sie, was tut sie nie, wie reagiert sie auf Deutsch und Englisch. Ergebnis ist je Person ein kurzes Datenblatt im Repo und ein am Gerät erprobter Prompt.

## Ausgangslage (Root, Code gelesen, nicht am Gerät geprüft)
- `lib/personas.js` enthält nur **Wilson** und **Heinz** (Texte aus den früheren Modelfiles von `heinz-wilson` und `heinz-fakt`, unverändert übernommen). **Audit, Code und Kreativ** stehen als Modi in `lib/data/modes.json`. Die Daten sind also auf zwei Stellen verteilt.
- Heinz und Wilson wurden für **Ollama-Modelle** geschrieben (Heinz für ein abliteriertes Qwen 2.5 3B, Wilson für Gemma 2 2B). Mit dem Beschluss vom 04.12.2026 laufen alle Personen auf **LiteRT `gemma4-e4b`** (`ANFRAGE_Standardmodell_E4B.md`). **Offen ist, ob ein normales Gemma die rauen Rollen (kein Ausweichen, keine Belehrung) überhaupt so spielt**, oder ob es sie abschwächt oder verweigert. Das ist die erste Messung.
- Regel `docs/LOKALE_MODELLE.md`: Modelle kommen nativ, Personen liegen außerhalb des Modells und werden mit der Anfrage gesendet.

## Aufgaben
1. **Bestandsaufnahme:** alle fünf Personen (und Nativ) mit Prompt, Ton, Stoppwörtern und Modellvorgabe in einer Tabelle erfassen, Daten aus `personas.js` und `modes.json` nebeneinander. Vorschlag zur Zusammenführung der zwei Quellen **nur vorlegen** (Rückfrage; berührt das Fundament).
2. **Datenblatt je Person** (Datei `docs/PERSONEN.md`, ein Abschnitt je Person, EN/DE-Hinweise): Zweck, Zielgruppe, Tonfall, Grenzen („tut nie“), Antwortlänge, Verhalten bei fremder Sprache, Beispiel-Dialoge (je Person mindestens drei, Deutsch und Englisch), bevorzugtes Modell und Rückfall.
3. **Erproben am Gerät mit `gemma4-e4b` (und `gemma4-e2b` als schneller Ablauf):** gleiche Testfragen je Person; Entwickler bewertet (Ton, Länge, Befolgen der Rolle, Sprache). Prompts nachschärfen, bis die Rolle trägt. Befund festhalten, wo das Modell die Rolle nicht hält; keine Regeln des Anbieters umgehen, sondern die Rolle im Rahmen dessen formulieren, was das Modell zulässt.
4. **Messung der Sprachregel:** hält die Person die Sprache der Nutzer-Nachricht (Heinz: „Dude,“ / „Digger,“)? Ergebnis in `docs/PERSONEN.md`; die Frage „Sprachanweisung in die Nutzer-Nachricht“ steht als Vorschlag in `ANFRAGE_Standardmodell_E4B.md` Abschnitt 5, Punkt 3 (Dashboard-Strang), hier nur messen.
5. **Neue Personen:** nur auf Wunsch des Entwicklers; Vorschläge im Datenblatt, nicht eingebaut.
6. Änderungen an Texten in `lib/personas.js` und `lib/data/modes.json` sind erlaubt (Inhalt, keine Struktur); Tests anpassen, die Texte prüfen. Neue Texte in EN und DE, Katalog beachten.

## Grenzen
- **Fundament** (Struktur von `personas.js`, Zusammenlegen mit `modes.json`, Konfigurationen, Personenleiste): nicht ändern, nur vorschlagen. Berührt der Strang das Fundament, vorher fragen.
- Der Strang `AIUIheinz-Modelle` baut gerade die Standardkonfiguration (`lib/personas.js` Felder `model`, `alt`); **Zeilen unter „Aktive Arbeit“ lesen**, die Felder `model` und `alt` fasst dieser Strang nicht an, solange Modelle daran arbeitet.
- Ohne „Online erlauben“ keine Anfrage nach außen. Messwerte vom Handy nur mit Ausgabe des Entwicklers eintragen (`docs/OLLAMA_UND_MODELLE.md` bzw. `docs/PERSONEN.md`); nie „am Gerät bestätigt“ ohne seine Rückmeldung.

## Abschluss
Routine nach `docs/agent/UEBERGABE.md`: Zeile unter „Aktive Arbeit“, Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md` und `STAND.md` ergänzen, pushen; dem Entwickler sagen, was er am Handy prüfen soll.
