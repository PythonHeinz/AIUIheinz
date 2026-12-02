# Vorgabe: Handbuch als Wiki (für den Handbuch-Strang)

Ziel: Die Dokumentation der App ist zugleich Wiki für WikiHeinz. Man liest sie als eBook, findet Treffer zu Funktionen in der Suche, und ein lokales Sprachmodell beantwortet Fragen zur Bedienung aus diesen Seiten („Wissen nutzen“).

## Ablauf
1. Der Handbuch-Strang schreibt Kapitel in `docs/benutzer/` mit der festen Vorlage (`_vorlage.md`). Die Vorlage ist die Taxonomie, nichts erfinden.
2. Am Ende jedes Laufs (auch bei Korrekturen): `python3 tools/wikiheinz/make_handbuch_wiki.py`. Das Skript baut `docs/meinwiki/heinz-handbuch.json` (Format `wikiheinz-1`) mit allen Kapiteln als fertige Module, einer Startseite „Heinz Handbuch – Inhalt“ und Weiter/Zurück-Links. Die Datei gehört in denselben Commit wie das Kapitel. Das Skript liest die Kapitel nur, es ändert sie nicht.
3. Neues Kapitel: Der Strang trägt es in `docs/benutzer/manifest.json` ein (die Reihenfolge ergibt sich aus Buchstabe und Nummer der Kapitel-ID). Fehlt eine Kopfzeile der Vorlage, bricht das Skript ab, dann ist das Kapitel noch nicht fertig.
4. Am Handy: `git pull`, Datei nach Downloads kopieren, WikiHeinz › **Quellen** › Block „Wiki-Datei importieren“ (unten; der normale Datei-Import ist ausgeblendet, sobald der Server-Import da ist). Das Handbuch ist eine eigene, schreibgeschützte Quelle „Heinz Handbuch“ (nicht Teil von Mein Wiki). Ein erneuter Import ersetzt die alte Fassung. Danach in Stöbern suchen, Kapitel mit Schritt-Karten lesen, im Chat mit „Wissen“ fragen. Löschen: Quellen › Quelle löschen.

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

# Regelwerk: Das Handbuch ist die Online-Hilfe der App

Die Hilfe in der App (Fragen und Schalter „Wissen“) arbeitet so: Ein kleines lokales Modell übersetzt die Frage in Suchbegriffe, der Code sucht in der Quelle „Heinz Handbuch“, nimmt die passenden **Module** (jeweils bis etwa 900 Zeichen, zusammen rund 3200 Zeichen) und das Modell antwortet nur aus diesen Auszügen. Es gibt keine Bilder-Erkennung und kein Hintergrundwissen. Was nicht als Text im Handbuch steht, kann die Hilfe nicht sagen. Deshalb gelten diese Regeln für jedes Kapitel.

## 1. Das Modul ist die Einheit
- Jedes Modul versteht sich allein, wenn man es einzeln liest. Kein „wie oben“, „wie vorher“, „der Schalter“ ohne Namen. Nenne beim ersten Satz Gegenstand und Ort („Im Heinz Dashboard, Chatmenü …“).
- Richtwert höchstens 900 Zeichen je Modul, besser 300 bis 600. Längere Module teilen (das Bauskript meldet sie).
- Ein Schritt ist eine Handlung. Eine Warnung ist ein eigenes Modul, kein Nebensatz im Schritt.

## 2. Wörter, die Nutzer wirklich benutzen
- Schreibe die Aufgabe in der Sprache des Fragenden („Heinz UI aktualisieren“, nicht „Update-Prozess“). Titel sind eindeutig und beschreiben die Aufgabe.
- Schreibe die Namen der Bedienelemente genau wie in der App, in Anführungszeichen („Online erlauben“, „Quelle löschen“). Beim ersten Vorkommen steht die englische Beschriftung dahinter, wenn die Oberfläche beide Sprachen hat.
- Abschnitt „Auch gesucht als“: zwei bis fünf Synonyme und Alltagswörter („Update, neue Version, aktualisieren“). Das ist der größte Hebel für die Suche.
- Fehlermeldungen **wörtlich** in „Wenn etwas nicht klappt“. Das Symptom in den Worten, mit denen jemand fragt („Es erscheint nichts“, „Datei nicht lesbar“), dann Ursache und Lösung.
- Einheitliche Begriffe laut `BEGRIFFE.md` („Heinz Chat“, „Heinz Dashboard“, „Unterhaltung“, „Strang“). Ein Ding hat einen Namen.

## 2a. Typische Fragen
Jedes Kapitel hat einen Abschnitt „Typische Fragen“ mit drei bis fünf Fragen, so wie jemand sie in die Hilfe tippt („Wie starte ich Heinz UI nach einem Neustart?“). Das Bauskript macht daraus eine Liste. Frageform findet die Hilfe am besten.

## 3. Wo in der App
- Jedes Kapitel gibt den Pfad an, genau so: `Hub › Werkzeuge › WikiHeinz › Quellen`. Die Hilfe kann damit „Wo finde ich …?“ beantworten. Er steht in den Kopfdaten (`pfad`) und im Text des Schritts, in dem man dorthin geht.

## 4. Keine Platzhalter, keine Doppelungen
- Kein „(noch aus der Probe zu füllen)“, kein „(Phase 2)“, kein leeres „Ursache/Lösung“. Das Bauskript entfernt sie und meldet jede Fundstelle. Ein Kapitel ohne eigenen Inhalt kommt gar nicht ins Wiki. Die Hilfe würde sonst Platzhalter als Antwort zitieren. Gehört etwas noch nicht in die Hilfe, bleibt es aus der Datei.
- Jede Tatsache steht genau einmal, in dem Kapitel, in das sie gehört. Andere Kapitel verweisen mit Nummer und Titel („B4 – Heinz UI holen und starten“). Zwei Fassungen derselben Tatsache laufen irgendwann auseinander.
- Stimmt eine Angabe nicht auf dem Gerät, gilt sie nicht als fertig. Unsicheres steht im Entwurf, nicht im Wiki.

## 5. Bilder und Screenshots
- Ablage im Repo: `docs/benutzer/bilder/`, Name `<Kapitel>-<Nr>-<kurz>.png` (zum Beispiel `B6-1-litert-start.png`; Buchstaben, Ziffern, Punkt, Bindestrich, Unterstrich, nicht am Anfang). PNG oder WebP, **höchstens 400 KB**, Hochformat in Pixel-9-Größe. Eine Kurzfassung steht in `docs/benutzer/bilder/README.md`.
- Einbindung im Kapitel als eigene Zeile `![Beschreibung](bilder/B6-1-litert-start.png)`, direkt hinter der Handlung des Schritts (bei Schritten) oder hinter dem Abschnitt. Das Bauskript macht daraus ein Modul „Bild“, die App zeigt es mit Beschriftung und lädt es erst beim Lesen. Fehlt die Datei, bleibt keine Lücke, das Skript meldet es.
- Die **Beschreibung ist Pflicht** und mindestens ein ganzer Satz: Sie sagt, was zu sehen ist und worauf es ankommt („Das Chatmenü ist offen, der Punkt ‚Konfiguration‘ ist markiert“). Sie wird durchsucht und von der Hilfe gelesen. Das Modell kann das Bild selbst nicht lesen.
- Ein Bild nur, wenn es etwas zeigt, das der Text nicht ersetzt: ein Menü, ein Knopf, ein Ergebnis. Der Schritt muss auch ohne Bild verständlich sein.
- Keine persönlichen Daten auf Screenshots (Namen, Schlüssel, Adressen, Pfade mit Benutzername). Schwärzen oder Testdaten nutzen.
- Nur Pfade `bilder/<Name>` werden akzeptiert. Fremde Adressen und `..` fallen beim Import weg.

## 6. Prüfen vor dem Commit
1. `python3 tools/wikiheinz/make_handbuch_wiki.py` laufen lassen und die ausgegebenen Hinweise lesen: Platzhalter, überlange Module, Anleitungen ohne Schritte. Hinweise abarbeiten oder bewusst stehen lassen und im Verlauf begründen.
2. Drei echte Fragen zum Kapitel stellen sich selbst: Findet die Suche im Wiki (WikiHeinz › Stöbern, nur Handbuch) das Kapitel mit diesen Wörtern? Wenn nicht, fehlt ein Wort aus Regel 2.
3. Die Wiki-Datei gehört in denselben Commit wie das Kapitel.
