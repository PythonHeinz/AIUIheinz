# Vorgabe: Handbuch als Wiki (für den Handbuch-Strang)

Ziel: Die Dokumentation der App ist zugleich Wiki für WikiHeinz. Man liest sie als eBook, findet Treffer zu Funktionen in der Suche, und ein lokales Sprachmodell beantwortet Fragen zur Bedienung aus diesen Seiten („Wissen nutzen“).

## Ablauf
1. Der Handbuch-Strang schreibt Kapitel in `docs/benutzer/` mit der festen Vorlage (`_vorlage.md`). Die Vorlage ist die Taxonomie, nichts erfinden.
2. `python3 tools/wikiheinz/make_handbuch_wiki.py` baut daraus `docs/meinwiki/heinz-handbuch.json` (Format `wikiheinz-1`). Die Datei gehört zum Commit des Kapitels.
3. Am Handy: WikiHeinz › Mein Wiki › Wiederherstellen. Danach in Stöbern suchen, im docHeinz-Knopf als Buch lesen, im Chat mit „Wissen“ fragen.

## Abbildung Vorlage → Wiki
| Kapitel (Kopfdaten) | Seite |
|---|---|
| `typ: aufgabe` | Seitentyp `anleitung` |
| `typ: konzept` / `referenz` | Seitentyp `begriff` |
| `titel_de` | Titel; `id` und `pfad` werden Kennzahlen „Kapitel“ und „Pfad in der App“ |
| `tags` | Schlagwörter (plus `handbuch`) |

| Abschnitt der Vorlage | Modul |
|---|---|
| Ziel, Wozu / wann, jeder andere Textabschnitt | `text` (Name = Abschnittsüberschrift) |
| Voraussetzungen, Aufzählungen | `liste` |
| Schritte (nummerierte Liste) | je Punkt ein Modul `schritt` mit Nummer |
| Wenn etwas nicht klappt (Tabelle) | je Zeile ein Modul `hinweis` (Name = Symptom, Text = Ursache und Lösung) |
| Zeile „Achtung: …“, „Warnung: …“, „Vorsicht: …“ | Modul `warnung` (Sicherheitshinweis) |
| Siehe auch, Stand und Status | nicht übernommen |

## Regeln fürs Schreiben
- Ein Schritt = eine Handlung, ein Satz plus „Du siehst: …“.
- Sicherheitsrelevantes steht als eigene Zeile mit „Achtung:“ am Anfang, damit daraus ein Warnungsmodul wird.
- Tabellen „Begriff | Bedeutung“ werden je Zeile ein Textmodul, also Begriff und Bedeutung in je eine Zelle schreiben.
- Seitentitel eindeutig halten (Titel = Schlüssel in Mein Wiki).
