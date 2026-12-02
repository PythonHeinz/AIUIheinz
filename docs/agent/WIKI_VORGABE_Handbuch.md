# Vorgabe: Handbuch als Wiki (für den Handbuch-Strang)

Ziel: Die Dokumentation der App ist zugleich Wiki für WikiHeinz. Man liest sie als eBook, findet Treffer zu Funktionen in der Suche, und ein lokales Sprachmodell beantwortet Fragen zur Bedienung aus diesen Seiten („Wissen nutzen“).

## Ablauf
1. Der Handbuch-Strang schreibt Kapitel in `docs/benutzer/` mit der festen Vorlage (`_vorlage.md`). Die Vorlage ist die Taxonomie, nichts erfinden.
2. Am Ende jedes Laufs (auch bei Korrekturen): `python3 tools/wikiheinz/make_handbuch_wiki.py`. Das Skript baut `docs/meinwiki/heinz-handbuch.json` (Format `wikiheinz-1`) mit allen Kapiteln als fertige Module, einer Startseite „Heinz Handbuch – Inhalt“ und Weiter/Zurück-Links. Die Datei gehört in denselben Commit wie das Kapitel. Das Skript liest die Kapitel nur, es ändert sie nicht.
3. Neues Kapitel: Der Strang trägt es in `docs/benutzer/manifest.json` ein (die Reihenfolge ergibt sich aus Buchstabe und Nummer der Kapitel-ID). Fehlt eine Kopfzeile der Vorlage, bricht das Skript ab, dann ist das Kapitel noch nicht fertig.
4. Am Handy: `git pull`, Datei nach Downloads kopieren, WikiHeinz › **Quellen** › Block „Handbuch oder Sammlung importieren“ (unten; der normale Datei-Import ist ausgeblendet, sobald der Server-Import da ist). Das Handbuch ist eine eigene, schreibgeschützte Quelle „Heinz Handbuch“ (nicht Teil von Mein Wiki). Ein erneuter Import ersetzt die alte Fassung. Danach in Stöbern suchen, Kapitel mit Schritt-Karten lesen, im Chat mit „Wissen“ fragen. Löschen: Quellen › Quelle löschen.

Mein Wiki ist für selbst gesammelte Wissenseinheiten. Das Handbuch gehört nicht dorthin.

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
