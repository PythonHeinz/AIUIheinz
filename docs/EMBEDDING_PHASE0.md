# Embedding, Phase 0: Inventur, Zahlen, Messplan (Strang AIUIheinz-Embedding)

Stand: 02.12.2026. Nur gelesen, gerechnet, geplant; **kein Code, nichts am Gerät gemessen, nichts simuliert** (der Container erreicht keine Modellhosts, Hugging Face und die Ollama-Registry sind gesperrt). Jede Zahl ist als **belegt** (Quelle), **gerechnet** (aus belegten Größen) oder **Annahme** (muss am Handy gemessen werden) gekennzeichnet. Grundlage: `agent/AUFTRAG_Embedding.md`, `KONZEPT.md` 19.6, `SCHNITTSTELLEN.md`, `MODELLQUELLEN.md`, `GEPLANT.md`, `lib/hilfe/`, `lib/wissen/`.

## 1. Empfehlung

1. **Bauen, aber klein und mit Messtor.** Einbettungssuche lohnt sich vor allem für **„Mein Wiki“, T4-Wiki und eigene Bestände**, wo Fragen und Texte in verschiedenen Wörtern reden (Beispiel aus dem Handytest: „Standheizung programmieren“ gegen „Vorwahluhr“). Für das **Handbuch allein** ist der Nutzen voraussichtlich gering: Die Wortsuche liegt bei 90 % Platz 1 und 97 % unter den ersten 3 (31 Testfragen, `tests/hilfe/bericht.mjs`), der Entwickler nennt sie am Handy „sehr zuverlässig“ (HI1). Das Handbuch ist aber das **billigste Testbett** (rund 370 Abschnitte, unter 1,2 MB Index) und bleibt deshalb Phase 1.
2. **Wortsuche bleibt Grundlage, Embedding ist die zweite Stufe** (Listen zusammenführen). Ohne Embedding-Modell ändert sich nichts.
3. **Modell:** auf dem Handy zuerst **`embeddinggemma`** (Ollama, mehrsprachig) und, falls es sich holen lässt, die kleine Textfassung von **EmbeddingGemma 2** messen; **`nomic-embed-text`** ist schon installiert und dient als Vergleich, ist aber vermutlich für Deutsch schwächer (englisch trainiert, Annahme). Entscheidung erst nach der Messung (Abschnitt 7).
4. **Kein Vollindex der Wikipedia.** Phase 3 nur als Neuordnung der Treffer der Titelsuche (Abschnitt 6).
5. **Gate für Phase 1** (Zahlen, nicht Gefühl): Embedding kommt ins Handbuch, wenn die Hybridsuche an einer **größeren, unabhängigen Fragenliste** die Treffer unter den ersten 3 um mindestens 5 Prozentpunkte hebt oder die drei bekannten Fehlgriffe behebt, ohne bestehende Treffer zu verlieren. Sonst bleibt das Handbuch bei der Wortsuche und Embedding wandert direkt zu Phase 2.

## 2. Was belegt ist

| Thema | Befund | Quelle / Art |
|---|---|---|
| LiteRT-LM | `POST /v1/embeddings` bei `litert-lm serve` mit `embedding-gemma-v2.litertlm` (Modellname im Aufruf mit Backend-Suffix, etwa `,gpu`); Aufgaben-Präfixe (asymmetrisch) nötig, sonst schlechtere Ähnlichkeit | developers.google.com/edge/litert-lm/embedding_models, belegt (Doku). **Am Handy ungeprüft** |
| EmbeddingGemma 2 | 740M gesamt (Text 270M), **768 Dimensionen**, bis 8192 Token, über 100 Sprachen im Text, auch Bild, Audio, Video | ai.google.dev/gemma/docs/embeddinggemma, belegt |
| EmbeddingGemma 1 | 308M, mehrsprachig, Matryoshka (Kürzen der Vektoren bis 128 Dimensionen, Gewichte bis 4 Bit tragen ohne großen Verlust) | arXiv 2509.20354, belegt |
| LiteRT-Umwandlung von Fassung 1 (Drittanbieter) | 256 Dimensionen, 512 Token, rund 171 MB, int8/fp16 | Hugging Face `kontextdev/embeddinggemma-300m-litertlm`, belegt, **nicht das offizielle Paket** |
| Ollama | `POST /api/embed` mit `input` (Text oder Liste), optional `dimensions` und `truncate`; `nomic-embed-text`: 137M, **274 MB**, 768 Dimensionen, Karte nennt 2048 Token (nativ 8192) | docs.ollama.com, ollama.com/library, belegt |
| Ollama-Modelle (Zweitquelle) | `embeddinggemma` 300M, 622 MB, 768 Dim.; `embeddinggemma-2:270m` 378 MB, `:440m` 714 MB, `:740m` 1,3 GB | morphllm.com (9.6.2026), **nur Zweitquelle**; mit `ollama pull` prüfen |
| Handy | `nomic-embed-text` ist installiert (`docs/OLLAMA_UND_MODELLE.md`); `gemma2:2b` geladen: freier RAM fällt von rund 3,4 GB auf unter 1 GB (15,6 GB gesamt, Beobachtung 26.10.2026) | eigene Messung früher |
| Quelle der Wahrheit im Code | `lib/providers.js` hat **keinen** `embed()`-Aufruf (Embedding-Modelle werden nur aus der Modellliste gefiltert, Zeile 201); `lib/capabilities.json` kennt `embed.local` und `google-embedding` | gelesen |

Folgerung: **Ob EmbeddingGemma 2 auf dem Pixel 9 Pro über LiteRT-LM oder Ollama wirklich läuft, ist unbekannt.** Ollama-Weg und LiteRT-Weg werden beide gemessen; der Ollama-Weg ist der einfachere (keine zweite Engine nötig).

## 3. Das Handbuch in Zahlen (gerechnet mit `lib/hilfe/parse.js`)

- 44 fertige Kapitel (Gerüste zählen nicht), **356 Module** (Abschnitte), zusammen **87.787 Zeichen**, grob **27.000 Token** (Annahme: 3,2 Zeichen je Token).
- Länge je Modul: Median 137 Zeichen, 90 % unter 669, längstes 2.697; 83 Module unter 100 Zeichen.
- Daraus **Abschnittseinheiten für den Index:** kleine Module mit dem Kapiteltitel zusammenfassen, lange bei rund 1.200 Zeichen teilen: **rund 170 bis 370 Einträge** (Obergrenze ohne Zusammenfassen gerechnet: 367; mit dem Teiler aus `lib/embed/teilen.js`, Mindestlänge 300 Zeichen, tatsächlich 168 Stücke, Stand 02.12.2026). Der Eintrag trägt Kapitel-ID, Abschnittsname und Hash des Textes.
- Dem Modell geht je Eintrag „Kapiteltitel, Abschnitt, Text“ voran (Dokument-Präfix des Modells, dazu Frage-Präfix bei der Suche).

## 4. Speicher und Rechenzeit

Gerechnet; ein Vektor hat bei 768 Dimensionen 3.072 Byte (32 Bit), 1.536 (16 Bit), 768 (8 Bit, dazu ein Skalenwert); bei auf 256 gekürzten Vektoren (Matryoshka) ein Drittel davon.

| Quelle | Einträge | 32 Bit | 16 Bit | 8 Bit | 8 Bit, 256 Dim. |
|---|---|---|---|---|---|
| Handbuch | 370 | 1,1 MB | 0,57 MB | 0,28 MB | 0,09 MB |
| Mein Wiki / T4-Wiki | 10.000 | 31 MB | 15 MB | 7,7 MB | 2,6 MB |
| größere eigene Quelle | 100.000 | 307 MB | 154 MB | 77 MB | 26 MB |
| Wikipedia, alle Artikel | 4.600.000 | 14 GB | 7 GB | 3,5 GB | 1,2 GB |

- Die Obergrenzen aus dem Beschluss (Handbuch 5 MB, eigene Quelle 50 MB) reichen bis etwa 100.000 Einträge bei 8 Bit und 256 Dimensionen, bis etwa 32.000 bei 16 Bit und 768 Dimensionen (65.000 bei 8 Bit). **Welche Form genügt, entscheidet die Trefferquote (Messplan).**
- **Suchzeit (Annahme, Brute Force über alle Vektoren im Arbeitsspeicher, Fließkommafelder in JavaScript):** 370 Einträge unter 1 ms, 10.000 etwa 10 ms, 100.000 etwa 100 bis 200 ms. Eine Index-Struktur (Näherungssuche) ist bis dahin **nicht nötig** und wird nicht gebaut.
- **Aufbauzeit (Annahme, entscheidet am Handy):** je Eintrag 0,05 s / 0,2 s / 1 s ergibt für das Handbuch 18 s / 74 s / 6 min; für 10.000 Einträge 8 min / 33 min / 2,8 h. Ab etwa 30 Minuten braucht der Aufbau Fortschritt, Abbruch, Wiederaufnahme und einen Hinweis zu Akku und Wärme (steht im Auftrag).
- **Arbeitsspeicher beim Aufbau:** Das Einbettungsmodell (274 MB bis 1,3 GB) liegt neben einem möglicherweise geladenen Chatmodell. Plan: Aufbau mit Chatmodell **entladen** (`keep_alive` 0 nach dem Aufbau), Messung der RAM-Reserve gehört in den Messplan. Frage zur Suchzeit: Das Modell muss bei jeder Frage **einmal** laufen (Fragevektor); Kaltstart des Modells gehört in die Messung.

## 5. Index-Ablage und Datenfluss (Vorschlag, noch nichts gebaut)

- **Eigene IndexedDB** `heinz_embed` (Insel wie `heinz_wikiheinz`, `lib/wissen/db.js`; berührt weder `heinz` noch `heinz_wikiheinz`). Speicher `quellen` (Schlüssel id; Modellname, Modellversion oder Datei-Hash, Dimension, Vektorform 32/16/8 Bit, **Präfix-Schema**, Anzahl, Stand, Zustand aufgebaut/teilweise) und `vektoren` (Schlüssel [quelle, eintrag]; Bytes als `ArrayBuffer`, Hash des Quelltextes). Beim Start wird ein Quellindex als ein `Float32Array`/`Int8Array` geladen.
- **Wechsel des Modells oder des Präfix-Schemas macht den Index ungültig** (Leitregel); die Oberfläche zeigt „neu aufbauen“. Änderungen einzelner Einträge werden über den Hash erkannt (Phase 2: nur geänderte neu).
- **Aufbau mit Fortschritt, Abbruch, Wiederaufnahme:** Stapel von 8 bis 32 Einträgen je Aufruf (`input` als Liste), nach jedem Stapel speichern; Wiederaufnahme ab dem ersten Eintrag ohne Vektor. Vor dem Start Schätzung von Größe und Dauer (aus einer Probe von 8 Einträgen), Bestätigung durch den Benutzer.
- **Wo gerechnet wird:** Der Browser ruft das Modell über `HeinzProviders` (neuer Aufruf `embed()`, Zeitgrenze, Fehlerart, Mauer `guard()`, Muster der anderen Aufrufe); die Ähnlichkeit rechnet der Code in der Seite. Nichts geht an den Python-Server außer, falls später nötig, ein Stückchen für die Sicherung.
- **Cloud-Hinweis (wichtig):** Fragevektor und Index müssen vom **selben Modell** stammen. Ein Cloud-Modell (`embedContent`) für nur die Frage geht deshalb **nicht** mit einem lokalen Index. Ein Cloud-Index hieße, alle Texte nach außen zu schicken; das gilt für eigene Bestände **nie**. Nur das öffentliche Handbuch käme dafür in Frage, ist aber nicht nötig. Vorschlag: Cloud-Embedding in diesem Strang **nicht bauen**.
- **Sicherung:** Der Index soll Teil der Sicherung der Browserdaten werden (Beschluss 3). `lib/wissen/db.js` hält fest, dass Wiki-Inhalte nicht im App-Backup liegen; die Sicherungsformate (`AUFTRAG_Sicherung.md`) gehören einem anderen Strang. **Rückfrage nötig, bevor etwas geändert wird** (Abschnitt 8). Da der Index jederzeit aus der Quelle neu gebaut werden kann, ist ein Verzicht in der ersten Fassung vertretbar.

## 6. Große Quellen (Wikipedia)

Alle Artikel einzubetten ist **unrealistisch**: 4,6 Mio. Einträge sind bei 8 Bit und 256 Dimensionen noch 1,2 GB, und selbst bei 0,05 s je Eintrag wären es rund 64 Stunden Rechenzeit am Handy (gerechnet). Alternativen, in dieser Reihenfolge zu prüfen:
1. **Titelsuche und Volltext der Treffer neu ordnen:** die besten 30 bis 50 Treffer der Titelsuche bekommen zur Anfragezeit ihre Einleitung eingebettet (Aufwand je Frage 30 bis 50 Modellaufrufe, **muss gemessen werden**, bei 0,2 s je Aufruf rund 6 bis 10 s, ein Zwischenspeicher für schon berechnete Einleitungen hilft).
2. **Nur Einleitungen** vorab einbetten für ein auswählbares Teilgebiet (zum Beispiel Kategorie oder Liste vom Benutzer gewählt), nicht für alle.
3. **Fragewörter erweitern lassen** (das Chatmodell nennt Suchbegriffe, die Wortsuche läuft). Bei rund 7 Token/s (gemma:2b) langsam; nur Zusatz.
Entscheidung erst nach Phase 2.

## 7. Messmaßstab und Messplan

**Maßstab.** `tests/hilfe/fragen.json` hat 31 Fragen mit Antwort; die Wortsuche trifft schon 97 % unter den ersten 3, die Liste kann also kaum noch etwas **zeigen** (Deckeneffekt) und stammt vom selben Strang wie die Suche. Für die Entscheidung gebraucht:
- Die 31 Fragen **plus** mindestens 30 neue, absichtlich ohne Wörter aus dem Kapitel (Umschreibungen, Fachbegriff gegen Alltagswort), plus die **echten Fehlgriffe vom Handy**, die der Entwickler bei Frag Heinz sammelt.
- Für „Mein Wiki“ eine eigene Liste aus dem T4-Wiki (mit „Vorwahluhr“ als Prüfstein) von rund 20 Fragen mit erwartetem Eintrag.
- Kennzahlen je Verfahren (Wortsuche, Embedding, Hybrid): Platz 1, unter den ersten 3, Fragen ohne Antwort (müssen leer bleiben), Zeit je Frage.

**Messplan am Gerät** (Entwickler, Checkliste `HANDYTEST.md` EM1 bis EM6; ein Messskript, das nur die Standardbibliothek braucht und in Termux läuft, baue ich auf Zuruf):
- **EM1:** Ollama: `ollama pull embeddinggemma`, dann `curl` auf `/api/embed` (ein Text, danach 16 Texte als Liste): Antwortzeit, Vektorlänge. Gleiches für `nomic-embed-text`. Ergebnis: Vektorlänge, Zeit je Text, Zeit je Stapel.
- **EM2:** `ollama pull embeddinggemma-2:270m` (falls vorhanden): geht das auf dem Handy? Größe, Zeit, Vektorlänge.
- **EM3:** LiteRT-LM: `litert-lm serve --cors-origin http://localhost:3000`, `POST /v1/embeddings` mit `embedding-gemma-v2.litertlm` (zuerst ohne, dann mit Suffix `,gpu`): geht es, wie lange, welche Vektorlänge, braucht es das Präfix aus der Doku.
- **EM4:** RAM und Wärme: freier Speicher (`free -m` oder Termux-Anzeige) vor dem Laden, mit nur dem Einbettungsmodell, mit Chatmodell (z. B. gemma2:2b) daneben; Handbuch-Gesamtlauf (370 Texte) mit Zeit, Akku in Prozent, Wärmeeindruck.
- **EM5:** Kaltstart: erste Anfrage nach längerer Pause gegen die folgenden.
- **EM6:** Sprachprobe: 10 deutsche Satzpaare (gleiche Bedeutung, verschiedene Wörter) und 10 ähnlich aussehende Paare mit anderer Bedeutung: Ähnlichkeit je Modell (kleines Skript rechnet den Cosinus). Zeigt, ob `nomic-embed-text` für Deutsch taugt.
Fehlt EM1 bis EM3, bleibt jede Aufbauzeit in diesem Bericht Annahme.

## 8. Berührt Fundament (Rückfragen vor dem Bau, Phase 1)

1. **`lib/providers.js`:** neuer Aufruf `embed()` und Funktionsplatz `embed.local` (Modellseite zeigt ihn nicht in der Chatliste). Fundament, nur mit Freigabe.
2. **`lib/wissen/`:** Phase 2 (eigene Quellen) berührt es; Phase 1 kommt ohne aus, wenn der Embedding-Baustein in `lib/embed/` liegt und `lib/hilfe/` nur einen optionalen Haken bekommt (`HeinzHilfe.suche()` bleibt stabil, nach Absprache in `STAND.md`). Zeile des Strangs WikiHeinz ist verschwunden, trotzdem erst fragen.
3. **`lib/capabilities.json`:** nur Einträge für `embed`/`embed.local` ergänzen, falls nötig.
4. **`server.py`, `sw.js`:** nicht berührt (Index liegt in IndexedDB, nicht im Zwischenspeicher der App).
5. **Sicherung:** Index in die Sicherung aufnehmen oder in der ersten Fassung bewusst nicht (Vorschlag: nicht; Neuaufbau aus der Quelle).
6. **Hilfe-Seite `tools/hilfe/`:** Der Schalter „Suche nach Bedeutung“ wird vom **Strang KIHilfe** gebaut (Entscheidung des Entwicklers 02.12., 17:06); dieser Strang liefert nur den Baustein und die Schnittstelle. Gesamtbild: `EMBEDDING_KONZEPT_RAG.md`.

## 9. Offen

- Läuft EmbeddingGemma 2 im Ollama von Termux (ARM, Version) und über `litert-lm serve`? (EM2, EM3)
- Wie viel RAM bleibt neben einem Chatmodell? Lädt Ollama beide, oder verdrängt das eine das andere? (EM4)
- Präfix-Schema von EmbeddingGemma 2 (Doku nennt Aufgaben-Präfixe, den genauen Wortlaut vor dem Bau aus der Modellkarte übernehmen und im Index speichern).
- Deutsch-Güte von `nomic-embed-text` gegen `embeddinggemma` (EM6).
- Ob sich ein echtes Bedürfnis im Handbuch zeigt (Fehlgriffe vom Handy).

## 10. Messung am Handy, 02.12.2026 (Entwickler, Pixel 9 Pro, Termux, `tests/embed/messen.mjs`, Ollama, Form f32, 768 Dimensionen)

**Erste echte Zahlen; sie ersetzen die Annahmen aus Abschnitt 4 und das Messtor aus Abschnitt 1.** Nicht erfasst: Akku (Entwickler hat keine Werte; „ein wenig warm geworden“). Engine-Backend (CPU/GPU) von Ollama und der Zustand des Handys während des Laufs sind nicht bekannt. LiteRT-LM (EM3) und `embeddinggemma-2:270m` (EM2) sind noch **nicht** gemessen.

| | `embeddinggemma` (649 MB geladen) | `nomic-embed-text` (359 MB geladen) |
|---|---|---|
| Vektorlänge | 768 | 768 |
| Erste Anfrage (kalt) / kurze Frage warm | 3,6 s / 1,6 s | 1,4 s / 0,3 s |
| 16 Stücke à 1.036 Zeichen am Stück | 129,5 s (8,1 s je Stück) | 47,4 s (3,0 s je Stück) |
| Aufbau Handbuch (179 Stücke, 91.190 Zeichen) | **1.149 s (19 min)**, 6,4 s je Stück | **258 s (4,3 min)**, 1,4 s je Stück |
| Suchzeit je Frage (Median, Modell geladen) | 1,85 s | 0,32 s |
| RAM frei: vorher / mit Modell / nach Aufbau | 2.229 / 1.644 / 1.337 MB | 1.445 / 1.823 / 1.895 MB (Werte schwanken, andere Apps) |
| Platz 1 / unter den ersten 3 (32 Fragen): Wortsuche | 29 (91 %) / 31 (97 %) | gleich |
| nur Bedeutung | 21 (66 %) / 30 (94 %) | 18 (56 %) / 25 (78 %) |
| beides, Rangmischung (RRF, k = 60) | **30 (94 %) / 31 (97 %)** | 27 (84 %) / 31 (97 %) |
| Kosinus Platz 1: Fragen mit / ohne Antwort (Ø) | 0,487 / 0,246 | 0,756 / 0,693 |
| EM6 Deutsch-Probe: gleiche Bedeutung / ähnlich aussehend (Ø), gleich höher | 0,642 / 0,730, 3 von 10 | 0,715 / 0,848, 1 von 10 |

**Lesart (nur was die Zahlen tragen):**
1. **Messtor für das Handbuch nicht erreicht.** Unter den ersten 3 bleibt es bei 97 % (Hybrid wie Wortsuche); Platz 1 gewinnt mit `embeddinggemma` eine Frage (+3 Prozentpunkte), mit `nomic-embed-text` verliert es zwei. Die Fehlgriffe der Wortsuche (`C27`, Wiki-Nachschlagen) behebt die Mischung nicht. Die Liste ist mit Blick auf die Kapitel geschrieben (Deckeneffekt); die 30 Umschreibungsfragen von KIHilfe (`fragen_umschreibung.json`) gibt es noch nicht. **Das Urteil für das Handbuch ist erst mit ihnen und echten Handyfragen endgültig; nach heutigen Zahlen lohnt sich der Aufwand dort nicht.**
2. **`nomic-embed-text` taugt für Deutsch nicht** (78 % unter den ersten 3 allein, Mischung verschlechtert Platz 1). `embeddinggemma` ist der einzige Kandidat.
3. **Die Annahmen zum Tempo waren um das 6- bis 100-Fache zu optimistisch.** Gemessen: etwa 79 Zeichen/s (`embeddinggemma`) und 353 Zeichen/s (`nomic-embed-text`). Gerechnet für die Quellen: **1 MB Text ≈ 3,5 h (`embeddinggemma`) bzw. 0,8 h (`nomic-embed-text`)**; ein PDF-Lehrbuch von 300 Seiten (rund 0,6 MB) etwa 2 h bzw. 30 min; das T4-Wiki (8.000 bis 20.000 Stücke) 14 bis 36 h bzw. 3 bis 8 h. **Ein Index über T4-Wiki oder Wikipedia mit Ollama auf dem Handy ist so nicht machbar**, ein Lehrbuch nur als einmaliger langer Lauf (Wärme, Akku).
4. **Eine „nicht gefunden“-Schwelle ist mit `embeddinggemma` möglich** (Kosinus Platz 1: Ø 0,49 mit Antwort gegen 0,25 ohne; nur 4 Fragen ohne Antwort, kleinster und größter Wert werden ab Skriptstand 02.12.2026 abends mitgemessen); mit `nomic-embed-text` nicht.
5. **Suchzeit:** 1,9 s je Frage bei geladenem Modell; in der App kommt das Entladen und Neuladen des Chatmodells hinzu (Regel „ein Modell im Speicher“), nicht gemessen.
6. **EM6:** Die Probe ist absichtlich schwer (ähnlich aussehende Paare mit Gegenteil haben fast gleiche Wörter und damit hohe Ähnlichkeit). Das Ergebnis zeigt, dass beide Modelle Gegenteile („einschalten“ gegen „ausschalten“) kaum trennen; für die Handbuchsuche ist das unerheblich (dasselbe Kapitel), für Fragen mit Verneinung nicht.

**Folgen für den Plan:**
- Die Entscheidung hängt jetzt an **EM3 (LiteRT-LM mit GPU)**: Google nennt für EmbeddingGemma auf Beschleunigern zweistellige Millisekunden je Stück (Quelle: Modellseite, nicht am Gerät bestätigt). Bestätigt sich eine Größenordnung Schneller, wird Lehrbuch und T4-Wiki wieder machbar; sonst nicht.
- **Alternative für große Quellen: Index auf dem PC bauen und aufs Handy kopieren** (Surface oder späterer PC, derselbe Modellname). Der Index ist reine Zahlen plus Beschreibung; dann braucht das Handy nur noch das Modell für die Frage (1,9 s). Erfordert Export/Import des Index (nicht gebaut, Fundament `lib/wissen`/Sicherung berührt, Rückfrage).
- **Handbuch:** Embedding nicht ausliefern, bis die Umschreibungsfragen und echte Handyfragen das Messtor erreichen; der Baustein bleibt als abschaltbare Option.

**Nachtrag 19:58:** Die LiteRT-LM-Doku nennt für EmbeddingGemma 2 andere Präfixe als Fassung 1: Dokument `task: search result | text: …`, Frage `task: search query | text: …`. `lib/embed/schema.js` unterscheidet jetzt beide (`embeddinggemma:latest` = Fassung 1 mit `title: … | text: …`). Der Ollama-Name `embeddinggemma-2:270m` wird als Fassung 2 behandelt (Annahme, am Gerät zu prüfen).

## 11. EM3: LiteRT-LM, 02.12.2026 20:06 (Entwickler, Pixel 9 Pro, Termux)

Modell: `litert-community/embeddinggemma-2-740m-litert-lm` (Datei `embeddinggemma-2-740m.litertlm`, 462 MB), als `embeddinggemma2` importiert. Aufruf `POST http://127.0.0.1:9379/v1/embeddings` mit `{"model","input":"<ein Text>"}`, Antwort im OpenAI-Format (`data[0].embedding`, `usage` mit 0 Tokens). Ein Stück von 1200 Zeichen, vier Läufe je Variante:

| Variante | 1. Lauf (lädt) | 2. bis 4. Lauf | Vektor |
|---|---|---|---|
| `embeddinggemma2` (CPU) | 1,13 s | **0,16 s** | 768 |
| `embeddinggemma2,gpu` | 1,34 s | **0,18 s** | 768 |

**Lesart:**
- Rund **95-mal schneller als Ollama** (`embeddinggemma`: etwa 15 s je Stück). Das sind etwa 7.500 Zeichen/s. Die GPU bringt nichts, die CPU genügt.
- **Gerechnet, nicht gemessen:** Handbuch (179 Stücke) etwa 30 s; PDF-Lehrbuch mit 300 Seiten etwa 1,5 min; 100 MB Text etwa 4 h; die ganze deutsche Wikipedia bleibt außer Reichweite.
- **Offen:** (a) ob das Modell lange Stücke still abschneidet (gleichbleibende Zeit könnte eine feste Eingabelänge bedeuten; prüfen über Trefferqualität und Stücke verschiedener Länge); (b) Trefferqualität mit den Präfixen von Fassung 2 gegen die Handbuchfragen (`messen.mjs --litert`, EM7 in `docs/HANDYTEST.md`); (c) Stapel in `/v1/embeddings` ist nicht belegt, das Skript sendet Einzelanfragen; (d) Arbeitsspeicher und Wärme nicht erfasst; (e) Zeiten bei laufendem Chatmodell.
- **Import-Stolperstein:** `litert-lm import` bricht in Termux mit `AttributeError: module 'os' has no attribute 'link'` ab (Hardlink fehlt). Umgehung: `os.link` vor dem Aufruf durch eine Funktion ersetzen, die `OSError` wirft; dann wird kopiert (Block in `docs/HANDYTEST.md`, EM7).

**EM7 (Entwickler, 02.12.2026 20:10, `messen.mjs --litert --modell embeddinggemma2`, Handbuch 179 Stücke, 32 Fragen mit Antwort, 4 ohne):**

| | Ollama `embeddinggemma` | LiteRT-LM `embeddinggemma2` |
|---|---|---|
| Aufbau Handbuch | 19 min | 38 s (0,21 s je Stück) |
| Suchzeit je Frage | 1,9 s | 0,2 s |
| Wortsuche Platz 1 / Top 3 | 91 % / 97 % | 91 % / 97 % |
| Bedeutung allein Top 3 | 94 % | 84 % |
| Beides Platz 1 / Top 3 | – | 88 % / 100 % |

- Messtor (mindestens 5 Punkte mehr unter den ersten 3) **wieder nicht erreicht**: die Mischung bringt eine Frage mehr in die Top 3, Platz 1 wird schlechter (88 % statt 91 %).
- **Schwelle „nicht gefunden“ trägt mit Fassung 2 nicht**: kleinster Kosinus mit Antwort 0,761, größter ohne Antwort 0,805. Kosinus-Werte liegen insgesamt eng beisammen (EM6: gleiche Bedeutung Ø 0,81, ähnlich aussehend Ø 0,89).
- **Kein stilles Abschneiden** (Handtest, Frage nach einem Satz am Ende eines Textes von 1255 Zeichen: Satz hinten 0,705, Satz vorn 0,759, ohne Satz 0,649; bei 681 Zeichen 0,723 / 0,762 / 0,651). Die schwächere Bedeutungssuche liegt am Modell (Fassung 2 mit deutschem Handbuchtext), nicht an der Stückgröße.
- Folge: Für das **Handbuch** reicht die Wortsuche; Embedding bleibt abschaltbare Option. Der Nutzen der schnellen Engine liegt bei **großen eigenen Quellen** (PDF-Lehrbuch: Minuten statt Stunden). Fassung 1 (`embeddinggemma` in Ollama) bleibt für die Schwelle „nicht gefunden“ die bessere Wahl, ist aber 95-mal langsamer.

**EM7 mit Umschreibungsfragen (Entwickler, 02.12.2026 21:45, `messen.mjs --litert --modell embeddinggemma2`, 62 Fragen mit Antwort = 32 wörtliche + 30 Umschreibungen von Frag Heinz, 6 ohne Antwort):**

| | Platz 1 | unter den ersten 3 |
|---|---|---|
| Wortsuche | 35 (56 %) | 39 (63 %) |
| Bedeutung allein | 30 (48 %) | 48 (77 %) |
| Beides (RRF k=60) | 39 (63 %) | **51 (82 %)** |

- **Messtor für das Handbuch erreicht:** Beides liegt unter den ersten 3 um 19 Punkte über der Wortsuche allein (12 Fragen mehr), auf Platz 1 um 7 Punkte. Mit den wörtlichen Fragen allein war es nicht erreicht (§11, EM7 erste Messung).
- **Gerechnet (aus den früheren 32 wörtlichen Fragen: Wort 31, Bedeutung 27, Beides 32):** Auf den 30 Umschreibungen liegt die Wortsuche bei 8 Treffern (27 %), die Bedeutung bei 21 (70 %), Beides bei 19 (63 %). Die Mischung mit gleichem Gewicht verwässert die Bedeutung dort. Der Vorschlag, die Bedeutung doppelt zu gewichten, ist im Skript als zusätzliche Zeile eingebaut („Bedeutung doppelt gewichtet“), noch nicht gemessen.
- **Schwelle „nicht gefunden“ trägt weiter nicht:** kleinster Kosinus mit Antwort 0,745, größter ohne Antwort 0,825.
- Aufbau 38,7 s, 0,15 s je Frage, RAM frei 2999 MB vorher, 2979 MB danach (kein Hinweis auf Speicherdruck).
- Offene Treffer: Fragen nach dem Systemprompt (C7), dem Wechsel der Engines (C8), Datei aus dem Lesegerät (C18), Browser öffnet sich nicht (B12) fehlen auch der Mischung; sie zeigen Lücken in den Kapiteltexten oder Fragen, die ein Modell besser verstehen müsste (Hinweis an Frag Heinz).

**EM7, Vergleichslauf Fassung 1 (Entwickler, 02.12.2026 21:16, `messen.mjs --modell embeddinggemma`, Ollama, dieselben 62 Fragen):**

| 62 Fragen, unter den ersten 3 / Platz 1 | `embeddinggemma` (Ollama, Fassung 1) | `embeddinggemma2` (LiteRT-LM, Fassung 2) |
|---|---|---|
| Wortsuche | 63 % / 56 % | 63 % / 56 % |
| Bedeutung allein | 85 % / 55 % | 77 % / 48 % |
| Beides | 84 % / 65 % | 82 % / 63 % |
| Aufbau Handbuch (179 Stücke) | 1191 s (6,7 s je Stück) | 38,7 s (0,22 s je Stück) |
| Suchzeit je Frage | 1,28 s | 0,15 s |
| RAM frei vorher / nachher | 2832 / 2411 MB | 2999 / 2979 MB |

- **Beides ist in der Mischung gleich gut** (84 % gegen 82 %, ein bis zwei Fragen Unterschied, nicht belastbar). Fassung 1 ist allein etwas besser (Bedeutung 85 % gegen 77 %), aber rund 30-mal langsamer im Aufbau und 8-mal langsamer in der Suche; in Ollama muss zusätzlich das Chatmodell entladen werden.
- **Schwelle „nicht gefunden“ trägt mit keinem Modell** (Fassung 1: kleinster Wert mit Antwort 0,23, größter ohne 0,565 bei 6 Fragen ohne Antwort; früher mit 4 Fragen hatte es noch getragen).
- **Folge:** `lib/embed/anbieter.js` nimmt ohne gespeicherte Wahl zuerst LiteRT-LM, dann Ollama. Wer nur Ollama hat, bekommt Fassung 1 und kann den Aufbau über Nacht laufen lassen. EM2 (`embeddinggemma-2:270m` in Ollama) ist noch nicht gemessen.
- Auf dem Handy wurde der Lauf mit dem Chatmodell im Hintergrund gestartet; Wärme und Akku wurden nicht erfasst.

**EM7, gewichtete Mischung (Entwickler, 02.12.2026 22:38, LiteRT-LM `embeddinggemma2`, dieselben 62 Fragen):** Bedeutung doppelt gewichtet ergibt 38 Treffer auf Platz 1 (61 %) und 51 unter den ersten 3 (82 %), gleich viele wie die gleich gewichtete Mischung (39 / 51). **Kein Gewinn, deshalb bleibt es bei gleichem Gewicht (RRF k = 60).** Aufbau diesmal 31 s (0,17 s je Stück), Suche 0,10 s je Frage.
