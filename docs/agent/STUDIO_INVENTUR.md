# STUDIO_INVENTUR – Bildstudio, Phase 0 (kein Bau)

Strang AIUIheinz-Studio, 03.12.2026. Grundlage: `AUFTRAG_Studio.md`, `NEUES_WERKZEUG.md`, gelesen wurden `lib/shared/bild.js`, `medien.js`, `erzeugen.js`, `kosten.js`, `entwurf.js`, `lib/providers.js` (Bildteil, Plätze), `lib/capabilities.json` (`mediaPrices`, `media`), `lib/wissen/zip.js`, die Muster in `tools/heinzpad/` und `tools/filter/`. Nichts davon wurde geändert und nichts am Gerät gemessen. **Was ich nur aus dem Code weiß, steht als Befund; was ich vermute, steht als „Annahme, am Pixel zu messen“.**

## 1. Wiederverwendbar

| Baustein | Was er kann | Nutzung im Studio |
|---|---|---|
| `lib/providers.js` `P.generate(id, { model, prompt, n, aspect, size, images, signal })` | Erzeugen **und Bearbeiten** (`images` = `[{ mime, data }]`, Base64). Google: `generateContent`, ein Aufruf je Bild (`n` bis 4), `aspect` und `size` (512/1K/2K/4K). OpenRouter und OpenAI-kompatibel: nur Erzeugen, mit `images` kommt `EDIT_UNSUPPORTED`. Mauer (`guard`) steckt drin. Rückgabe `{ images: [{ data | url, mime }], cost }`. | Phase 3 direkt, **kein eigenes `P.edit` nötig** (der Auftrag nennt es noch „fehlt“; es steht seit 01.12. als `images` an `P.generate`, siehe STAND). |
| `P.imageModels(id)`, `P.mediaCan(id, model, 'image_in'\|'image_out')`, `P.vision(id, model)` | Welche Modelle Bilder lesen oder ausgeben (`yes`/`no`/`unknown`). **Es gibt keinen Wert „kann bearbeiten“**: Bearbeiten gilt heute für jedes Google-Bildmodell (Eingang Bild+Text, Ausgang Bild). | Auswahllisten, graue Fläche mit Grund. Für „Bearbeiten“ gilt: Engine ist Google (native Schnittstelle oder eigene Engine mit Googles Adresse) und das Modell gibt Bilder aus. |
| `P.chat(id, { model, messages: [{ role, content, images }], stream: false, options })` | Bild lesen (so macht es `bild.js` `lesen()`); Ollama (`images`), LiteRT-LM, Google, OpenRouter. | Phase 2 (Stapel). |
| `P.chatSlot('bildLesen' \| 'bildErzeugen')`, `P.prepare` | Plätze der Konfiguration des Heinz Chat (Engine, Modell, Ersatz; Erzeugen auch Seitenverhältnis, Anzahl, Größe). `prepare` vor jeder lokalen Anfrage. | Vorgabe im Studio, überschreibbar je Lauf. |
| `lib/shared/kosten.js` | `preisFuer`, `schaetzeLesen` (Obergrenze nach Pixeln), `schaetzeErzeugen` (Preis je Bild nach Größe), `kostenNachher` (OpenRouter `usage.cost` oder Token mal Preis), `formatUsd`. Preise nur aus `mediaPrices` (Stand 30.11.2026) oder aus der Modellliste. | Vorschau, Anzeige „zuletzt“, Summe. |
| `lib/shared/erzeugen.js` | `kiText`, `kiMarkdown` (Kennzeichnung), Muster für Wahl, Preisanzeige und Aufruf. Die Funktion `baueErzeugen` hängt an Dashboard-Elementen (Eingabe, Sendeknopf) und passt **nicht** als Ganzes. | Nur `kiText` und `kiMarkdown`; Panel im Studio eigen. |
| `lib/shared/bild.js` | `bildMarke`, `zeigeBilder`. `verkleinern` macht **immer JPEG, längste Seite 1280, ohne Metadaten**: für Senden gedacht. | Für Export und Bearbeiten unbrauchbar (Format und Größe nicht frei); Studio braucht eigene Canvas-Logik. Das Verkleinern für die Cloud-Vorschau (Phase 2/3) kann es mitbenutzen. |
| `lib/shared/medien.js` (`HeinzMedien`) | Medienspeicher von Dashboard und Heinz Chat (IndexedDB `heinz`, Store `media`): `liste`, `holen`, `url`, `base64`, `legen`, `exportieren`. | Nur **lesen** (siehe 3). |
| `lib/wissen/zip.js` (`zip([{ name, bytes }])`, ohne Kompression) | ZIP schreiben. JPEG/PNG/WebP sind schon komprimiert, ohne Kompression reicht. heinzPAD und docHeinz halten je eine eigene Kopie. | Stapelexport. Entweder Import aus `lib/wissen/` (Fundament lesend) oder, wie bei den anderen Werkzeugen, eine Kopie in `tools/studio/mod/`: **Frage an dich (Abschnitt 6, Punkt 3).** |
| `lib/shared/entwurf.js` | Formularstand 12 Stunden, nur JSON, in `HeinzStore`. | Nur für Formularfelder. **Nicht** für Stapelläufe (Blobs, länger als 12 Stunden). |
| `tools/filter/` (Lauf mit Abbruch, Fortsetzen) | Muster für Stapel mit Fortschritt. | Muster für Phase 2, Zustand dort in einer eigenen DB. |
| Hub | `studio` steht bereits in `AREAS` (`index.html`, Zeile 99). | Nur `tool.json` von `placeholder` auf `beta`; **kein Eingriff ins Fundament nötig**. |

## 2. Fehlt (nicht im Fundament; im Studio selbst zu bauen)

- **EXIF/IPTC/XMP lesen, ändern, entfernen:** kein Parser im Repo (Treffer nur in Kommentaren). Eigener kleiner Parser für JPEG (APP1/APP13), PNG (`eXIf`, `tEXt`), WebP (`EXIF`, `XMP `), TIFF-Struktur; Ortsdaten sind GPS-Tags. **Entfernen ohne Neu-Codieren** (JPEG-Segmente streichen) ist verlustfrei und schneller als Neuzeichnen; Neuzeichnen (Canvas) löscht alles, auch das Farbprofil, und codiert verlustbehaftet neu.
- **Export mit freiem Format, Qualität, Auflösung, Zuschnitt:** `canvas.toBlob` (`image/jpeg`, `image/png`, `image/webp`; AVIF-Export kann Chrome nach meinem Wissen nicht, Annahme, am Pixel zu prüfen).
- **Bildformate HEIC/TIFF/RAW:** kein Dekoder im Repo. **Wichtig:** Ob Chrome auf dem Pixel HEIC, AVIF oder DNG selbst dekodiert, weiß ich nicht. Vorschlag für Phase 1: eine **Formatprobe** (Einstellungen: eine Testdatei je Format wählen, `createImageBitmap` aufrufen, Ergebnis anzeigen), dann entscheiden wir mit Messung statt Vermutung. Bibliotheken (libheif, LibRaw als WASM) nur nach deiner Rückfrage.
- **Bearbeiten als Funktion „P.edit“:** nicht nötig für Google, andere Anbieter bleiben `EDIT_UNSUPPORTED` (Strang Bild, falls du es willst).
- **Kosten nach dem Aufruf bei Google:** `P.generate` gibt Google-Kosten nicht zurück (`cost` nur OpenRouter), `usageMetadata` wird verworfen. Die Anzeige „danach“ ist bei Google also der **Listenpreis je Bild** (`mediaPrices`), kein gemessener Wert. Das Studio zeigt es als „nach Preisliste“. Echte Token liefert nur eine Änderung in `lib/providers.js` (Fundament, nicht dieser Strang).
- **Startwert (Seed) und Negativ-Prompt:** `P.generate` reicht nichts davon durch, `generateContent` für Bildmodelle kennt es nach der Doku, die ich nicht geprüft habe, nicht verlässlich. Phase 3 bietet beides erst an, wenn eine Anbieterseite es belegt; „Varianten“ sind dann einfach mehrere Aufrufe.
- **Obergrenze je Lauf/Projekt, die den Aufruf blockiert:** Chat und Dashboard zeigen nur an (Beschluss 30.11.). Im Studio ist sie Pflicht laut Auftrag; sie wäre im Studio-Code, nicht im Fundament.
- **Rezept-Format `heinz-recipe`, Rezept-Läufer, Segmentierung/Freistellen:** neu. Freistellen: **offene Frage, ob lokal geht** (Phase 4, getrennt zu messen).

## 3. Speicher: Entscheidungsvorlage

**Befund, der die Wahl bestimmt:** `lib/dashboard/menu.js` Zeile 40 ruft „Aufräumen“ mit der Menge der Medien-IDs aus allen Unterhaltungen auf und **löscht jedes andere Medium** im Store `media` der Datenbank `heinz`. Alles, was das Studio dort ablegt (Ergebnisse, Importe), würde beim Aufräumen im Dashboard verschwinden. Außerdem sind Bilder, die Dashboard oder Heinz Chat anhängen, bereits auf 1280 px, JPEG und ohne EXIF verkleinert (`verkleinern`); nur **erzeugte** Bilder liegen unverändert dort.

| | A: Nur eigene DB `heinz_studio`, kein Blick in den gemeinsamen Speicher | B (Empfehlung): eigene DB; der gemeinsame Speicher wird **nur gelesen**, übernommen wird per **Kopie** | C: Ergebnisse auch in `heinz`/`media` |
|---|---|---|---|
| Aufräumen im Dashboard | unberührt | unberührt (Kopien liegen in `heinz_studio`) | **löscht Studio-Ergebnisse** |
| Fundament | nichts | nichts: `HeinzMedien.liste/holen` ist vorhandene, öffentliche Schnittstelle | Eingriff nötig (Aufräumen muss Studio kennen) |
| Galerie sieht Bilder des Chats | nein | ja: „Aus Chat und Dashboard übernehmen“ legt eine Kopie an, mit Verweis auf die alte ID | ja, aber fragil |
| Portierbarkeit als eigene App (NEUES_WERKZEUG) | voll | voll (der Lesezugriff ist optional) | schlecht |

**Empfehlung: B.** Studio-Bilder und Ergebnisse (Blobs, Herkunft, Rezept, Kosten, Läufe) in `heinz_studio` (Objektspeicher `bilder`, `ergebnisse`, `projekte`, `laeufe`, `rezepte`), Einstellungen klein über `HeinzStore` mit Präfix `heinz_studio_…`. Die Galerie zeigt auf Wunsch eine Auswahl aus dem gemeinsamen Speicher und kopiert nur, was du übernimmst. Das Original-Foto aus der Galerie (volle Auflösung) hat das Studio nur, wenn du es dort importierst; Chat-Anhänge sind verkleinert.

Frage an dich dazu: Soll das Studio je Projekt die Originale **kopieren** (belegt Speicher, sicher gegen Aufräumen) oder nur auf Dateien **verweisen**? Im Browser gibt es für Dateien vom Handy keinen dauerhaften Verweis; ohne Kopie wäre das Original beim nächsten Besuch weg. Empfehlung: Kopie, mit Größenanzeige und „Aufräumen“ im Studio.

## 4. Gerätegrenzen am Pixel 9 Pro (Annahmen, nichts gemessen)

- Ein dekodiertes Bild belegt etwa **4 Byte je Pixel** im Arbeitsspeicher: 12 MP etwa 50 MB, 50 MP (Pixel-Modus „hohe Auflösung“) etwa 200 MB, ein Stapel gleichzeitig nicht tragbar. Folge fürs Studio: **ein Bild zur Zeit** dekodieren, sofort `close()`, Vorschaubilder klein (z. B. 256 px) in der DB halten.
- Canvas-Größe: Chrome hat eine Obergrenze je Seite und Fläche; auf Android liegt sie nach meinem Wissen niedriger als am Desktop und hängt vom freien Speicher ab. **Zu messen:** größtes Canvas, das auf dem Pixel noch gelingt (Test mit 12, 25, 50, 100 MP), und was bei Überschreitung passiert (leeres Bild statt Fehler ist möglich). Das Studio begrenzt die Ausgabe bis dahin auf eine einstellbare Obergrenze (Vorschlag 24 MP) und meldet es.
- Android entlädt Seiten im Hintergrund (TECHNIK.md, Fix-Zustand): lange Stapel brauchen **Fortschritt in der DB** und „Fortsetzen“ nach dem Neuladen, nicht nur im Arbeitsspeicher.
- Speicherplatz: IndexedDB fasst einige hundert MB bis mehr (Chrome kann bei Platzmangel räumen, Konzept 20.6). Ein Studio mit Originalen füllt das schnell: **Größenanzeige und Aufräumen im Studio** von Anfang an, Anfrage nach dauerhaftem Speicher (`navigator.storage.persist()`) als Vorschlag.
- Lokales Lesen (Gemma über LiteRT-LM/Ollama): ein Foto je Anfrage, Modell vorher mit `P.prepare` laden. Wie lange ein Foto am Pixel dauert, ist **nicht gemessen**; Phase 2 baut eine Zeitanzeige je Foto und trägt Messwerte nach deinem Handytest in `docs/OLLAMA_UND_MODELLE.md` ein.

## 5. Vorschlag Reihenfolge und Zuschnitt

Phase 1 (Gerüst, Bibliothek, Formatprobe, Export, Farbe, Metadaten) und Phase 2 (Stapel-KI) zuerst, Phase 3 danach. Phase 3 ist mit Google schon möglich (`images` an `P.generate`), andere Anbieter erst nach Erweiterung durch den Strang Bild. Phase 1 teile ich in zwei Lieferungen mit Handytest dazwischen: **1a** Gerüst, Hub-Status `beta`, Bibliothek, Import (Browserformate), Formatprobe, Export einzeln; **1b** Farbe/Zuschnitt, Metadaten (lesen, entfernen, Export JSON/CSV), Stapel-ZIP.

## 6. Fragen an dich (Beschluss nötig, bevor ich baue)

1. **Speicher:** Variante B (eigene DB, gemeinsamer Speicher nur lesend, Kopie beim Übernehmen)? Und: Originale kopieren (Empfehlung)?
2. **Formate:** Reichen für Phase 1a die Browserformate (JPEG, PNG, WebP, GIF, BMP, SVG, AVIF je nach Gerät), plus die **Formatprobe** am Pixel, bevor wir über HEIC, TIFF oder RAW (WASM-Bibliotheken) entscheiden?
3. **ZIP:** Import aus `lib/wissen/zip.js` oder, wie heinzPAD und docHeinz, eine Kopie im Studio?
4. **Freistellen/Objekte (Phase 4):** erst Cloud, oder zuerst ein lokales Modell messen? (Erst später fällig.)
5. **Gestaltung:** Soll der Designer-Strang die Oberfläche (Reiter, Galerie, Bearbeitungsfenster) vor dem Bau von 1a entwerfen? Sonst baue ich 1a schlicht aus den Bausteinen des Design-Katalogs und der Designer überarbeitet es danach.
6. **Obergrenze der Kosten je Lauf/Projekt:** Soll sie den Aufruf blockieren (laut Auftrag Pflicht im Studio)? Standardwert?

## 7. Berührungen mit dem Fundament

Keine nötig für Phase 0 bis 2: nur Lesen von `lib/` und `HeinzMedien`, Hub nur `tool.json` (`AREAS` enthält `studio` schon). Berühren würden das Fundament: echte Google-Kosten (`usageMetadata` in `P.generate`), Bearbeiten bei OpenRouter/OpenAI-kompatibel (Strang Bild), `art: 'bearbeitet'` und Verweis auf das Original im gemeinsamen Medienspeicher (entfällt bei Variante B). Jeweils nur nach deiner Rückfrage.
