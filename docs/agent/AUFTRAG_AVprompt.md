# AUFTRAG AVprompt: Prompt-Werkzeug für Bild und Video (Strang AIUIheinz-AVprompt)

Angelegt 01.12.2026 im Root-Strang nach Idee des Entwicklers (04:32 und 04:39). Startsatz: „AIUIheinz-AVprompt: nach `docs/agent/AUFTRAG_AVprompt.md`.“ Das Werkzeug heißt **AVprompt** (Entscheidung des Entwicklers 01.12.2026), id `avprompt`, Ordner `tools/avprompt/`. Regeln für Werkzeuge: `docs/agent/NEUES_WERKZEUG.md` (Insel, eigene IndexedDB `heinz_avprompt`, keine Importe aus anderen Werkzeugen).

## Ziel (Entwickler)
Eine **geführte Seite**, auf der der Benutzer ohne Fachwissen einen guten Prompt für ein Bild- oder Videomodell zusammenstellt.
1. **Fragekatalog oben:** Welche Art Szene wird gebraucht (zum Beispiel Porträt, Landschaft, Produkt, Innenraum, Action; Bild oder Video).
2. **Danach geführte Auswahl** mit leicht verständlichen Namen: Kameraeinstellungen (Perspektive, Brennweite, Einstellungsgröße, bei Video Kamerabewegung), **Farbwirkung** (Film Noir, Kodak-Kinolook, „wie in Film X“ …), Tageszeit, Wetter, Licht, Mode, Epoche, Stil und Medium (bis „wie ein Ölgemälde“), bei Video Dauer, Bewegung und Ton.
3. **Ergebnis:** ein fertiger Prompt, live angezeigt, kopierbar und per Postfach (`lib/shared/postfach.js`) an Bildfenster und Studio übergebbar.
4. **Der Strang recherchiert die Grundlage:** Quellen, in denen die üblichen Parameter beschrieben sind, auf die Bild- und Videomodelle ansprechen, und wertet sie aus. Daraus entsteht der Katalog.

## Leitregeln
- **Code und Daten, nicht Modell:** Auswahl, Zusammenbau und Anzeige des Prompts sind reiner Code über einen Katalog als Daten (JSON). Das Modell wird höchstens **optional** zum Ausformulieren oder für Varianten gerufen (Phase 3). Ohne Modell und ohne Netz muss die Seite vollständig funktionieren.
- **Katalog = Daten, erweiterbar:** Der Benutzer kann eigene Einträge und eigene Voreinstellungen („Looks“) anlegen. Der Katalog liegt in der Insel (`tools/avprompt/data/`); erst bei einem zweiten Werkzeug, das ihn braucht, wird er nach `lib/` gehoben.
- **Nichts erfinden:** Jeder Eintrag hat Herkunft und Verlässlichkeit (siehe Schema). Was nur „üblich“ oder ungeprüft ist, wird so gekennzeichnet. Wirkung auf bestimmte Modelle wird nur eingetragen, wenn sie belegt oder vom Entwickler am Gerät beziehungsweise per Testreihe bestätigt ist.
- **Bild und Video getrennt:** Jeder Eintrag sagt, für welche Art er gilt (`bild`, `video`, beides). Videomodelle reagieren auf Kamerabewegung, Dauer, Handlungsablauf und teils Ton; Bildmodelle nicht.
- **Offline zuerst, keine Anfrage nach außen** ohne „Online erlauben“; Kosten wie im Chat (`lib/shared/kosten.js`), falls Phase 3 ein Modell ruft.
- Oberfläche EN und DE; **Prompt-Sprache wählbar** (Standard Englisch, weil die meisten Modelle damit am besten arbeiten; Frage 2).
- Designregeln: `docs/DESIGN.md`, `TECHNIK.md`; Viewport Pixel 9 Pro 426 × 803 px. Nach jeder Phase Zwischenstand und Handytest; nichts als am Gerät geprüft melden, was nur simuliert lief.

## Phasen
### Phase 0: Recherche und Katalogentwurf (kein Bau am Werkzeug)
- **Quellen suchen und auswerten** (WebSearch, WebFetch): (a) offizielle Prompt-Leitfäden der Anbieter und Modelle, die Heinz UI anspricht oder ansprechen wird (Google Gemini-Bild und Imagen, Veo, Gemini Omni Flash, OpenAI-Bild, Stability, Black Forest Labs/Flux, Midjourney-Dokumentation, Runway, Kling u. a. nach Verfügbarkeit); (b) Fachbegriffe aus Fotografie und Film (Einstellungsgrößen, Perspektiven, Brennweiten und Blende, Beleuchtungsarten, Kamerabewegungen, Bildformate, Filmlooks und Farbgebung); (c) Kunststile, Epochen und Mode als Begriffslisten.
- **Je Modell festhalten**, welche Parameter belegt wirken (Wortwahl, Reihenfolge, Länge, Negativprompt ja/nein, Seitenverhältnis, Dauer, Ton bei Video).
- **Quellenregeln:** Jede Quelle mit Titel, Adresse, Abrufdatum und Art (offiziell, Fachbuch/Lexikon, Gemeinschaft). Keine Texte kopieren; Begriffe und Fakten in eigenen Worten festhalten (Urheberrecht). Offizielle Quellen vor Foren; widersprüchliche Angaben als solche kennzeichnen.
- **Ergebnis:** `docs/AVPROMPT_QUELLEN.md` (Recherchebericht mit Quellenliste und Befunden je Modell) und ein **Katalogentwurf** mit Gruppen und Einträgen im Schema unten; dazu eine Liste „unsicher / braucht Test“. Am Ende Zwischenbericht an den Entwickler, bevor Phase 1 beginnt.

### Phase 1: Katalog als Daten
`tools/avprompt/data/katalog.json` nach dem Schema; Prüfskript (jeder Eintrag vollständig, EN und DE vorhanden, Quellenverweis gültig, keine Dubletten); Tests.

### Phase 2: Oberfläche
Werkzeug `avprompt` (Platzhalterkachel im Hub ersetzen, `tool.json`): Fragekatalog, geführte Auswahl, Live-Prompt, Kopieren, „An Bildfenster/Studio senden“ (Postfach), eigene Einträge und Looks speichern, Vorlagen für typische Szenen. Playwright-Tests, Handytest.

### Phase 3 (optional, nach Freigabe): Ausformulieren
Knopf „Mit Modell ausformulieren“ und „Varianten“; lokal oder online mit Haken und Kostenanzeige; Ergebnis nur als Vorschlag, der Benutzer bestätigt.

### Phase 4: Wirksamkeit prüfen
Testreihe: dieselbe Szene mit und ohne Katalogbausteine an den verfügbaren Modellen (der Entwickler erzeugt am Gerät oder per Cloud, mit Kosten). Ergebnisse als Hinweise je Modell in den Katalog („wirkt“, „wirkt kaum“, „ungeprüft“).

## Katalogschema (Entwurf, Phase 0 darf es begründet ändern)
Gruppe: `szene`, `kamera`, `licht`, `tageszeit`, `wetter`, `farbwirkung`, `mode`, `epoche`, `stil`, `bewegung` (nur Video), `ton` (nur Video), `format`.
Eintrag: `id`, `gruppe`, `name` {en, de}, `fragment` {en, de} (Baustein für den Prompt), `erklaerung` {en, de} (kurz, für den Benutzer), `gilt` [`bild`, `video`], `verlaesslichkeit` (`belegt` | `ueblich` | `ungeprueft`), `quellen` [Quellen-IDs], `modelle` {Modell-ID: `wirkt` | `kaum` | `ungeprueft`}, `eigen` (Benutzer-Eintrag).

## Nicht anfassen / Berührung
Neu: `tools/avprompt/`, `docs/AVPROMPT_QUELLEN.md`, Tests. Berührt: `tools/avprompt/tool.json` und die Hub-Kachel nach dem Muster anderer Werkzeuge. **Kein Eingriff in `lib/`, `server.py`, `sw.js`, Hub-Kopfzeile oder gemeinsame Schlüssel.** Braucht eine Phase etwas davon, meldet der Strang es und fragt. Das Postfach wird nur benutzt, nicht geändert. Phase 0 ist reine Recherche und kollidiert mit keinem Strang.

## Beschlüsse des Entwicklers (01.12.2026, 04:48)
1. **Name:** AVprompt.
2. **Prompt-Sprache:** Englisch als Standard (Oberfläche und Erklärungen EN/DE wie überall).
3. **Filmtitel, Marken, Looks:** „Alles zulassen, was für gute Orientierung gebraucht wird.“ Filmtitel und Marken (zum Beispiel Kodak-Looks) sind als Look-Referenz erlaubt; der Katalog nennt daneben die beschreibende Fassung (Farbwirkung in Worten), weil Modelle Titel unterschiedlich umsetzen.
4. **Personen:** Keine Namen realer Personen im Katalog. **Ausnahme: alte Künstler.** Ein Bild „im Stil von Van Gogh“ soll möglich sein; der Hauptbegriff ist aber die Strömung (hier Post-Impressionismus beziehungsweise Impressionismus), der Künstlername steht als Zusatz („zum Beispiel“). Auslegung des Root (bei Bedarf korrigieren): „alt“ heißt verstorben und das Werk ist gemeinfrei (Tod mehr als 70 Jahre her); Phase 0 liefert dazu eine Vorschlagsliste, lebende Künstler kommen nicht hinein.
5. **Fachsprache:** Der Katalog richtet sich **nicht an völlig unerfahrene** Benutzer. Er bietet die **richtigen Fachbegriffe** für Epoche, Stil, Kamera und Licht zur Auswahl an (zum Beispiel Barock, Impressionismus, Chiaroscuro, Dutch angle, Rembrandt-Licht). Die kurze Erklärung steht dabei, ersetzt den Fachbegriff aber nicht. Umgangsnamen („Film Noir“, „Kodak Cinema“) bleiben als zusätzliche Einträge.
6. **Modellrecherche:** Zuerst die **Google-Modelle, die der Entwickler nutzt** (Gemini-Bild beziehungsweise Nano Banana, Veo 3.1, Gemini Omni Flash, dazu Lyria nur falls später Klänge dazukommen); weitere Anbieter erst danach.
