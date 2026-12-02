# AUFTRAG Embedding (Strang AIUIheinz-Embedding)

Angelegt 02.12.2026 im Root-Strang nach Entscheidung des Entwicklers (16:52: „Embedding ist jetzt sinnvoll zu untersuchen“). Startsatz: „AIUIheinz-Embedding: nach `docs/agent/AUFTRAG_Embedding.md`.“ Grundlage: `docs/KONZEPT.md` 19.6, `docs/GEPLANT.md` (Eigene Bestände als Wissensquelle), `docs/SCHNITTSTELLEN.md` (LiteRT-LM `/v1/embeddings`, Ollama, Google `embedContent`), `docs/agent/AUFTRAG_Wissen.md`, `docs/agent/AUFTRAG_KIHilfe.md`. **Stand heute: nichts gebaut, nichts am Gerät geprüft.** Der Baustein `lib/wissen/` kann nur Titelsuche (Präfix), Volltext für kleine Quellen und Wortzählung für die Abschnittswahl; eine Suche nach Bedeutung gibt es nicht.

## Ziel
Klären, **ob und wie** eine kleine Einbettungssuche („Embedding“, Suche nach Bedeutung) auf dem Pixel 9 Pro sinnvoll ist, und bei Ja einen **Prototyp** liefern. Erster Anwendungsfall ist das **Handbuch** (Frag Heinz), danach WikiHeinz („Mein Wiki“, eigene Quellen) und eigene Bestände (INCIheinz, Notizen). Das Angebot richtet sich an den KI-affinen Benutzer; **ohne Embedding muss alles weiter funktionieren** (Wortsuche bleibt Grundlage).

## Leitregeln
- **Modell übersetzt, Code rechnet:** Das Einbettungsmodell macht nur aus Text Vektoren. Ähnlichkeit, Auswahl und Rangfolge rechnet der Code.
- **Offline zuerst:** Standard ist ein lokales Einbettungsmodell (EmbeddingGemma über LiteRT-LM, `nomic-embed-text` über Ollama). Cloud (`embedContent`) nur mit „Online erlauben“ und nur für kurze Texte, nie für ganze Datenbestände oder Unterhaltungen.
- **Kein Zwang:** Embedding ist optional und abschaltbar; ohne Modell läuft die Wortsuche weiter. Kein neuer Pflichtdownload.
- **Nichts behaupten:** Alles, was nur simuliert lief, steht als simuliert im Bericht. Messwerte vom Handy trägt der Entwickler ein.
- **Einbettungsmodelle sind keine Chatmodelle:** Sie erscheinen nicht in der Modellliste des Dashboards (KONZEPT 19.6); eigener Funktionsplatz `embed.local` (`docs/MODELLQUELLEN.md`).
- **Vektoren sind an das Modell gebunden:** Wechselt das Einbettungsmodell, ist der Index ungültig und wird neu gebaut. Modellname und -version stehen im Index.

## Phase 0: Inventur und Messplan (nur lesen, rechnen, planen)
- Stand lesen: oben genannte Dokumente, `lib/providers.js`, `lib/capabilities.json` (Einträge `embed`, `google-embedding`), `lib/wissen/` (Speicherform der Quellen, `volltext.js`).
- **Prüfen und belegen:** Läuft `POST /v1/embeddings` bei `litert-lm serve` mit EmbeddingGemma (Modell holen, Größe, Vektorlänge, Tempo je Text)? Läuft `nomic-embed-text` in Ollama auf dem Handy? Wie viel Speicher braucht das neben einem geladenen Chatmodell?
- **Entscheiden mit Zahlen:** Wie liegt der Index in den Browserdaten (Beschluss 3: lokal, nie im Repo; Aufbau der Datenbank, Sicherung)? Wie groß wird er für das Handbuch (Kapitelabschnitte, grob einige hundert), für „Mein Wiki“ und für eine große Wikipedia-Quelle (4,6 Mio. Einträge: Embedding aller Artikel ist sehr wahrscheinlich unrealistisch; Alternativen prüfen, zum Beispiel nur Einleitungen, nur Treffer der Titelsuche neu ordnen)? Brute-Force-Vergleich im Browser oder Index-Struktur?
- **Messplan** für den Entwickler (am Gerät, mit Checkliste in `docs/HANDYTEST.md`): Tempo je Abschnitt, Gesamtzeit für den Aufbau, Speicher, Akku/Wärme bei Aufbau, Suchzeit je Frage.
- **Ergebnis:** Bericht `docs/EMBEDDING_PHASE0.md` mit Empfehlung (bauen, nur für kleine Quellen bauen, oder lassen) und Auswahl des Modells. Dann Rückfrage im Root.

## Phase 1: Prototyp Handbuch (nur mit Freigabe nach Phase 0)
- Vektoren für die Handbuchabschnitte; Frage → Vektor → ähnlichste Abschnitte, **kombiniert mit der Wortsuche** (beide Listen zusammenführen, doppelte entfernen), Ausgabe wie bei `kontext()` mit Kapitelverweis.
- **Trefferquote messen:** dieselbe Fragenliste (rund 30 Fragen mit erwartetem Kapitel, aus Frag Heinz Phase 1) für Wortsuche allein, Embedding allein, beides. Die Zahlen gehören in den Bericht; das Ergebnis entscheidet, ob Embedding im Handbuch überhaupt gebraucht wird.
- Index fürs Handbuch **auf dem Gerät aufbauen** (Beschluss 3): Fortschritt, Abbruch, Wiederaufnahme; Aufbauzeit am Handy messen (bei wenigen hundert Abschnitten voraussichtlich Minuten).

## Phase 2: Eigene Quellen (später)
„Mein Wiki“, Notizen, Bestände (INCIheinz): Index beim Import oder auf Knopfdruck aufbauen (wie beim Handbuch, nur lokal), mit Fortschritt, Abbruch und Wiederaufnahme; Aktualisierung bei Änderung einzelner Einträge. Bestandsfragen mit Mengen rechnet weiter der Code aus den strukturierten Daten (erst filtern, dann ähnlichste Einträge, siehe `GEPLANT.md`).

## Phase 3: Große Quellen (nur wenn Phase 0 es trägt)
Wikipedia: Neuordnung der Treffer aus der Titelsuche, kein Voll-Index. Entscheidung später.

## Nicht anfassen / Berührung
Neu: Embedding-Baustein (Vorschlag `lib/wissen/embed.js` oder `lib/embed/`), `tests/test_embed.py`, Skript für den Handbuch-Index, Berichte. **Berührt das Fundament, deshalb vor dem Bau fragen:** `lib/providers.js` (`embed()`, Funktionsplatz `embed.local`), `lib/wissen/`, `lib/capabilities.json`, Modellseite. Kein Eingriff in `server.py` und `sw.js` ohne Rückfrage (Index-Dateien und Größe des Zwischenspeichers). Wartet, bis die Zeile des Strangs WikiHeinz aus „Aktive Arbeit“ verschwunden ist, soweit `lib/wissen/` betroffen ist.

## Abhängigkeiten
- **Frag Heinz (KI-Hilfe):** Phase 1 liefert Fragenliste und Wortsuche als Vergleich; Embedding ist dort die optionale zweite Stufe.
- **Handbuch:** Die Kapitel sind der Testbestand.
- **Anbieter-Schicht:** `embed()` folgt dem Muster der anderen Aufrufe (Fehlerart, Zeitgrenze, Mauer `guard()`).

## Beschlüsse (Entwickler 02.12.2026, 16:54; Fragen 2 und 3 hat der Root beurteilt)
1. **Reihenfolge:** Handbuch zuerst (größter Nutzen für den Benutzer, wenn es als Wissen vorliegt), danach „Mein Wiki“ und eigene Bestände.
2. **Speicher (Root-Annahme, Phase 0 prüft nach):** Ein Vektor kostet je nach Modell etwa 1 bis 3 KB (768 Zahlen zu je 4 Byte, mit 16 Bit oder 8 Bit kleiner; Vektorlänge des Modells in Phase 0 belegen). Handbuch mit einigen hundert Abschnitten: rund 1 MB, also vernachlässigbar. Ein Wiki mit 10.000 Einträgen: grob 8 bis 30 MB. **Vorschlag als Obergrenze:** Handbuch bis 5 MB, eigene Quelle standardmäßig bis 50 MB; vor dem Aufbau zeigt die Oberfläche die geschätzte Größe und Dauer, der Benutzer bestätigt oder ändert die Grenze. Vektoren werden verkleinert gespeichert (16 oder 8 Bit), wenn die Trefferquote es erlaubt (messen).
3. **Index immer lokal, nie im Repo:** Der Index entsteht **auf dem Gerät** (beim ersten Gebrauch oder per Knopf, mit Fortschritt) und liegt in den Browserdaten (eigene Datenbank je Quelle). Das gilt für das Handbuch genauso wie für fremde Quellen; so gibt es nur einen Weg. Er ist **Teil der Sicherung** der Browserdaten (Sicherungsformat ergänzen, mit Rückfrage), kann aber jederzeit aus der Quelle neu gebaut werden. Die „vorab erzeugte Datei im Repo“ aus Phase 1 entfällt; ein Skript darf Vektoren höchstens für Tests erzeugen (nicht eingecheckt). Modellname und -version stehen im Index; bei Wechsel wird neu gebaut.
