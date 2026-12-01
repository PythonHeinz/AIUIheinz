# Prompt-Assistent für Bild und Video: Recherchebericht und Katalogentwurf

Strang AIUIheinz-AVprompt, Phase 0 (Recherche, kein Bau am Werkzeug). Abgerufen am 01.12.2026. Auftrag: `docs/agent/AUFTRAG_AVprompt.md`. **Nichts davon ist gebaut oder am Gerät geprüft.** Alle Befunde sind in eigenen Worten festgehalten; wörtliche Zitate kommen nicht vor, Begriffslisten sind Fakten.

**Umfang:** Nach dem Vorschlag in Frage 5 des Auftrags zuerst die Google-Modelle (Gemini-Bild, Veo, Gemini Omni Flash). Dazu eine erste Runde zu Flux, OpenAI-Bild, Midjourney und Runway, weil sie dieselben Fragen anders beantworten und das Schema prägen. **Nicht ausgewertet:** Kling, Stability, Mode, Epochen und Kunststile als eigene Begriffslisten (siehe Abschnitt F).

## A Quellen
Art: **off** = offizielle Anbieterquelle, **fach** = Fachlexikon, Lehrseite oder Fachpresse, **dritt** = Gemeinschaft, API-Händler, Blog (nur zur Gegenprüfung). „Gelesen“ sagt, wie viel ich von der Seite hatte.

| ID | Titel, Adresse | Art | Gelesen |
|---|---|---|---|
| Q01 | Google Cloud, Veo video generation prompt guide, `docs.cloud.google.com/vertex-ai/generative-ai/docs/video/video-gen-prompt-guide` | off | Hauptteil |
| Q02 | Google Cloud, Best practices for Gemini Omni and Veo videos, `docs.cloud.google.com/gemini-enterprise-agent-platform/models/video/best-practice` | off | ganz |
| Q03 | Google Cloud Blog, Ultimate prompting guide for Veo 3.1, `cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1` | off | nur Auszug (Auflösung, Seitenverhältnis, Clip-Längen) |
| Q04 | Google DeepMind, Gemini Image (Nano Banana) prompt guide, `deepmind.google/models/gemini-image/prompt-guide/` | off | ganz |
| Q05 | Google Developers Blog, How to prompt Gemini 2.5 Flash Image, `developers.googleblog.com/en/how-to-prompt-gemini-2-5-flash-image-generation-for-the-best-results/` | off | ganz |
| Q06 | Gemini API, Image generation, `ai.google.dev/gemini-api/docs/image-generation` | off | erste 100.000 von 238.000 Zeichen |
| Q07 | Gemini API, Imagen (Hinweisseite), `ai.google.dev/gemini-api/docs/imagen-prompt-guide` | off | ganz (nur Abschaltungshinweis) |
| Q08 | Gemini API, Veo 3.1 (Hinweis zur Abschaltung), `ai.google.dev/gemini-api/docs/veo` | off | nur Auszug |
| Q09 | Gemini API, Gemini Omni Flash, `ai.google.dev/gemini-api/docs/omni` | off | nur Auszug (Abruf der Seite war gesperrt) |
| Q10 | Google DeepMind, Gemini Omni prompt guide, `deepmind.google/models/gemini-omni/prompt-guide/` | off | nur Auszug |
| Q11 | Black Forest Labs, FLUX Prompt Reference, `docs.bfl.ai/guides/prompting_unified_reference.md` | off | ganz |
| Q12 | Black Forest Labs, Prompting fundamentals, `docs.bfl.ai/guides/prompting_guide_t2i_fundamentals` | off | nur Auszug |
| Q13 | OpenAI, GPT Image prompting guide, `developers.openai.com/api/docs/guides/image-prompting` | off | erste 100.000 von 203.000 Zeichen |
| Q14 | OpenAI Cookbook, GPT Image Prompting Guide (21.04.2026), `developers.openai.com/cookbook/examples/multimodal/image-gen-models-prompting-guide` | off | nur Auszug |
| Q15 | Midjourney, Parameter List, `docs.midjourney.com/parameter-list` | off | Hauptteil |
| Q16 | Runway, AI camera prompts, `runway.com/resources/ai-camera-prompts` | off | ganz |
| Q17 | Runway, AI video prompting guide, `runway.com/resources/ai-video-prompting-guide` | off | nur Auszug |
| Q18 | Google Cloud, Prompt and image attribute guide (Imagen), `docs.cloud.google.com/vertex-ai/generative-ai/docs/image/img-gen-prompt-guide` | off | nur Auszug (Kategorien) |
| Q19 | MasterClass, Guide to the Film Noir Style, `masterclass.com/articles/guide-to-the-film-noir-style` | fach | Auszug |
| Q20 | PetaPixel, Low-key black-and-white style of film noir, `petapixel.com/2015/07/04/a-look-at-the-striking-low-key-black-and-white-style-of-film-noir-cinema` | fach | Auszug |
| Q21 | Fiveable, Film noir (Lehrseite), `library.fiveable.me/film-history-and-form/unit-2/film-noir/study-guide/ox6tJnwXH2l0aADA` | fach | Auszug |
| Q22 | Storyblocks, What is color grading, `storyblocks.com/resources/blog/what-is-color-grading` | fach | Auszug |
| Q23 | getimg.ai, Film Looks Explained, `getimg.ai/blog/film-looks-explained` | fach/dritt | Auszug |
| Q24 | O'Reilly, Color Correction Look Book, Kap. 2 Bleach Bypass, `oreilly.com/library/view/color-correction-look/9780133818482/ch02.html` | fach | Auszug |
| Q25 | OpenArt, Gemini Omni Flash Prompt Guide (02.07.2026), `openart.ai/blog/gemini-omni-flash-prompt-guide/` | dritt | Auszug |
| Q26 | Morphic, Gemini Omni Flash 1.1 und 1.2 Guide, `morphic.com/resources/how-to/gemini-omni-flash-1-1-guide` | dritt | Auszug |
| Q27 | Picsart, Gemini Omni Prompts, `picsart.com/blog/?p=263286` | dritt | Auszug |
| Q28 | Veed, Veo 3 prompts, `veed.io/learn/veo-3-prompts` | dritt | Auszug |

## B Befunde je Modell
**„Belegt“ heißt hier: die Quelle sagt es.** Ob ein Baustein bei einem bestimmten Modell wirkt, ist damit nicht bewiesen; das prüft erst Phase 4.

### B1 Google Gemini-Bild („Nano Banana“)
- **Form:** zusammenhängende Szenenbeschreibung statt Stichwortliste; das Modell versteht Sprache, ein Absatz ergibt ein stimmigeres Bild (Q05). Bausteine laut DeepMind: Stil, Motiv, Ort mit Tageszeit, Handlung, Komposition mit Format und Einstellung (Q04).
- **Fotorealismus:** „wie ein Fotograf denken“: Einstellung, Winkel, Linse, Licht, Stimmung, Texturen und Seitenverhältnis nennen (Q05). Als Vorlage nennt Google: Einstellungsart, Motiv und Handlung, Umgebung, Licht, Stimmung, Kamera- und Linsendaten, Details.
- **Begriffe, die Google nennt:** Nahaufnahme, Weitwinkel, Makro, Froschperspektive, schräger („Dutch“) Winkel, leicht erhöhter 45-Grad-Winkel; 85-mm-Porträtlinse mit weichem Hintergrund; goldene Stunde, weiches diffuses Licht, Drei-Punkt-Softbox, hartes dramatisches Licht (Q05).
- **Ausschluss:** positiv beschreiben („leere Straße“ statt „keine Autos“) (Q05); die Kernseite führt keine Negativprompts auf (Q04). → keine Negativ-Eingabe für dieses Modell.
- **Format:** Seitenverhältnis wird im Prompt genannt (Q04, Q05); Auflösung 1K, 2K, 4K, bei Nano Banana 2 zusätzlich 512 px (Q06). Beim Bearbeiten bleibt das Seitenverhältnis des Eingabebilds, wenn man nichts anderes sagt (Q05).
- **Text im Bild:** Wortlaut in Anführungszeichen, Schriftart beschreiben (Q04).
- **Stand der Modelle (Q06, Seite vom 30.11.2026):** empfohlen `gemini-nano-banana-2.1`; weitere `gemini-3.1-flash-lite-image` (schnell, billig, ohne mehrere Referenzbilder), `gemini-3-pro-image` (Premium), `gemini-3.1-flash-image` (Vorgänger), `gemini-2.5-flash-image` (Altbestand). Der Katalog darf keine Modell-ID festschreiben.

### B2 Google Imagen
- **Im Gemini API abgeschaltet** (Q07: Hinweis auf `gemini-2.5-flash-image` bzw. Nano Banana 2 als Ersatz; passt zu `lib/capabilities.json`, Eintrag `imagen_predict`). Die frühere Vertex-Seite (Q18) kennt die Kategorien Fotografie-Begriffe, Formen und Materialien, historische Kunstrichtungen und Qualitätszusätze; ihre Beispiele („Filmszene, gedämpfte orange Warmtöne“) stützen die Farbwirkungs-Gruppe. **Ob Imagen auf Vertex weiterläuft, ist nicht geprüft.** Imagen bekommt keinen eigenen Modellplatz im Katalog.

### B3 Google Veo
- **Bausteine (Q01):** Motiv, Handlung, Ort/Kontext (innen/außen, Tageszeit, Wetter, Epoche), Stil mit vier Teilen (Licht, Stimmung, Kunststil, Atmosphäre mit Farbpalette), zeitlicher Ablauf (Tempo, Zeitlupe, Zeitraffer), Ton, Schnitt (Match Cut, Jump Cut, Montage). Nicht jeder Baustein ist nötig.
- **Kamera (Q01):** Winkel: Augenhöhe, Untersicht, Aufsicht, Vogelperspektive, Froschperspektive, Dutch-Winkel. Größen: Nahaufnahme, Detail, halbnah, ganz, weit/Establishing, über die Schulter, Ich-Perspektive. Bewegung: statisch, Schwenk, Neigen, Dolly, Truck, Pedestal, Zoom (Dolly bewegt die Kamera, Zoom die Brennweite), Kran, Drohne, Handkamera, Reißschwenk, Bogenfahrt. Linse und Schärfe: Weitwinkel, Tele, Fisheye, flache und tiefe Schärfentiefe, Lens Flare, Schärfeverlagerung, Vertigo-Effekt. **Google sagt selbst, dass fortgeschrittene Winkel und Linsen nicht offiziell unterstützt sind und die Wirkung schwanken kann.**
- **Licht und Stimmung (Q01):** natürlich, künstlich, Low-Key, High-Key, Rembrandt, volumetrisch; freudig, melancholisch, spannend, ruhig, episch, romantisch, Horror, Retro.
- **Ton (Q01, Q02):** Ton ausdrücklich nennen, in eigenen Sätzen. **Dialog mit Doppelpunkt nach der Handlung des Sprechers, nicht in Anführungszeichen** (sonst erscheint der Text als Schrift im Bild); Stimme (Klang, Akzent, Stil) beschreiben (Q02).
- **Ausschluss (Q01):** unerwünschte Dinge als Liste nennen, nicht als „kein/nicht“.
- **Länge und Format:** Veo 3.1 liefert 8-Sekunden-Clips (Gemini API, 720p, 1080p, 4K); auf Vertex 4, 6 oder 8 Sekunden; 16:9 oder 9:16 (Q03, Q08). Ein Moment je Clip; mehrere Ereignisse in einem Prompt werden unscharf (Q02). Eine Wortzahl nennt Google nicht; „100 bis 200 Wörter“ stammt nur aus einer Drittquelle (Q28).
- **Stand:** Die Veo-3.1-Vorschau im Gemini API wurde **am 22.10.2026 abgeschaltet**, Ersatz ist Gemini Omni Flash oder die allgemein verfügbaren Veo-Modelle der Gemini Enterprise Agent Platform (Q08).

### B4 Google Gemini Omni Flash (Video mit Ton, `gemini-omni-1.1-flash`)
- **Aufgaben:** Text zu Video, Bild zu Video, Referenz zu Video, Bearbeiten (Q09, Q26). Seitenverhältnis 16:9 oder 9:16, Auflösung bis 1080p (Q09, Q02).
- **Standard ist Mehrfachschnitt:** ohne Gegenangabe baut das Modell eine kurze Folge aus mehreren Einstellungen (Q25, Q27). Für eine Einstellung: „single continuous shot“, „no scene cuts“, oder „oner“ (Q10, Q25, Q27). Für feste Kamera „static“, „locked off“, „fixed“ (Q10).
- **Ton selbst vorgeben:** sonst erfindet das Modell den Ton (Q25, Q26). Musik beschreiben („upbeat lo-fi beat“). Geräusche, Dialog ja/nein, Schrift im Bild ja/nein angeben.
- **Aufbau:** kurzes Drehbuch aus Motiv und Handlung, Ort, Kamera, Licht, Ton (Q26). Bearbeitungsanweisungen kurz halten und „alles andere unverändert“ ergänzen (Q25).
- **Unsicher:** Obergrenzen der Dauer und Verlängerungen (15 s, 30 s, 40 s) stehen nur bei Dritten und widersprechen sich zwischen Version 1.1 und 1.2 (Q26). Die offizielle Seite (Q09) war nicht lesbar.

### B5 Flux (Black Forest Labs)
- **Form:** strukturierte Beschreibung schlägt Stichwortliste; wichtigstes zuerst (Q12). Je nach Modell: FLUX 3 Image beginnt kurz und erweitert selbst, FLUX.2 [pro]/[max] stellt die Beschreibung voran, FLUX.2 [klein] liest Prosa wörtlich und endet mit einer Stil-und-Stimmung-Zeile (Q11).
- **Kamera (Q11):** Blende f/1,4 bis f/2,8 = unscharfer Hintergrund, f/8 bis f/16 = durchgehend scharf; 24 mm weit, 35 mm dokumentarisch, 50 mm Augenhöhe, 85 mm Porträt, ab 135 mm Hintergrund gestaucht; ISO 100 sauber, ISO 1600–3200 körnig; Makro, Anamorphot (ovales Bokeh).
- **Licht (Q11):** goldene Stunde, blaue Stunde, bedeckt, Rembrandt, Split, Chiaroscuro, Gegenlicht/Kantenlicht, hartes Licht, Softbox, praktische Lichter im Bild; Quelle, Richtung und weich/hart beschreiben.
- **Komposition (Q11):** Drittelregel, führende Linien, Vorder-/Hintergrundebenen, Symmetrie, Negativraum; Untersicht = Dominanz, Aufsicht = Muster, schräger Winkel = Unruhe.
- **Looks (Q11):** Kodak Portra 400, 35-mm-Film, IMAX, Hasselblad, Teal-Orange, Film Noir, anamorphes Flare, Ölgemälde, Aquarell, Bleistift, Impasto, Art Nouveau, Bauhaus, Konzeptzeichnung, Matte Painting, flaches Design, Vektor, Comic, Anime, Vintage-Foto der 1980er, Digicam der 2000er, VHS, Polaroid, Sepia. **Die Liste enthält auch den Namen eines lebenden Kameramanns** (siehe Frage 4).
- **Ausschluss:** **kein Negativprompt** bei FLUX 3 Image und FLUX.2 [pro]/[max] (Q11). Hexfarben für einzelne Elemente möglich.

### B6 OpenAI-Bild (GPT Image 2.x, Seitenstand 01.12.2026 uneinheitlich benannt)
- **Reihenfolge (Q13):** Ergebnis und Verwendungszweck, Szene und Komposition, Motiv mit Pose und Handlung, Details (Material, Licht, Farbe, Textur), **Einschränkungen und Ausschlüsse zuletzt**. Beschriftete Abschnitte (Szene, Motiv, Details, Einschränkungen) helfen bei langen Aufträgen.
- **Kamera:** „Fotografie“ ausdrücklich sagen; Linse, Brennweite, Filmtyp wirken als Aussehenshinweise, **nicht als genaue Simulation** (Q13); Kamera- und Kompositionsbegriffe steuern Realismus verlässlicher als allgemeine Qualitätswörter wie „8K“ (Q14, Auszug).
- **Ausschluss:** ausdrücklich nennen (zusätzlicher Text, Wasserzeichen, Logos, Verläufe) (Q13).
- **Format:** Voreinstellungen 1024×1024, 1536×1024, 1024×1536 oder `auto`; frei wählbar, wenn beide Seiten Vielfache von 16 sind und das Verhältnis zwischen 1:3 und 3:1 liegt (Q13).
- **Bearbeiten:** „ändere nur X“ und aufzählen, was bleibt (Q13).

### B7 Midjourney
- **Parameter am Ende des Prompts (Q15):** `--ar` (Seitenverhältnis, Standard 1:1; V6 1:14 bis 14:1), `--chaos` 0–100, `--stylize` 0–1000 (Standard 100), `--weird`, `--style raw`, `--no` (Ausschluss), `--seed`, Stilreferenz. → Midjourney braucht ein eigenes Ausgabeformat (Text plus Parameterzeile). Die Seite führt keine Begriffswirkungen auf; Midjourney bleibt im Katalog zunächst nur Ausgabeformat.

### B8 Runway (Video)
- **Aufbau (Q17):** Kamerabewegung, Szene, Handlung, Details. Positiv formulieren. **Bei Bild zu Video nur die Bewegung beschreiben, nicht das Bild noch einmal** (auch Q02).
- **Kamera (Q16):** Dolly ein/aus, Schwenk, Reißschwenk, Neigen, Truck, Pedestal, Orbit (Vollkreis), Bogen (Teilkreis), Kran/Drohne, Crash-Zoom, Handkamera, Steadicam, Gimbal, fest. Größen: Extremnah, Nah (Schultern aufwärts), Halbnah (Hüfte aufwärts), Ganz, Weit, Extrem weit. Winkel: Augenhöhe, Unter-, Aufsicht, über die Schulter, Ich-Sicht, Vogel-, Froschperspektive, schräg (sparsam).
- **Regeln (Q16):** Bewegung mit Tempowort (langsam, ruhig, schnell) oder Dauer („5-Sekunden-Schwenk“) verbinden, sonst unruhig oder zu schnell. Kamera und Motiv mit einem Verb verknüpfen („folgt“). Phasen beschreiben statt Bewegungen zu stapeln; bei Verzerrung eine Bewegung je Clip. Für fest: Bewegung anderswo im Bild beschreiben und „Kamera fest“ sagen. Dolly und Zoom nicht verwechseln.

### B9 Nicht ausgewertet
Kling, Stability (und Stable Diffusion mit Gewichtungssyntax), Pika, Luma, Seedance, Midjourney-Prompt-Grundlagen. Dazu nichts behauptet.

## C Querbefunde: Folgen für den Bau
1. **Der Prompt hat je Modell eine andere Form.** Gemini: fließender Absatz mit Format im Text. OpenAI: Abschnitte, Ausschlüsse zuletzt. Flux: Wichtigstes zuerst, kein Negativfeld. Midjourney: Text plus Parameterzeile. Runway: Kamera zuerst. Veo/Omni: eigene Sätze für Kamera und Ton, Dialog mit Doppelpunkt. **Der Katalog liefert nur Bausteine; ein kleines Modellprofil bestimmt Reihenfolge, Ausschlussform und Formatort.**
2. **Ausschlüsse sind vier verschiedene Dinge:** gar nicht (Flux), positiv umschreiben (Gemini), Liste (Veo), Parameter oder Zusatz am Ende (Midjourney, OpenAI). Die Oberfläche fragt „was soll nicht vorkommen“ einmal; der Bau setzt es je Profil um.
3. **Kamerawerte sind Hinweise, keine Physik** (Q13, Q01). Der Assistent sagt das dem Benutzer einmal und drängt keine Zahlen auf. Wörter wie „8K“ oder „ultra detailed“ kommen nicht in den Katalog (Q14).
4. **Video:** eine Handlung je Clip, Kamera mit Tempo, Bild-zu-Video nur Bewegung, Ton ausdrücklich, Omni: Schnittverhalten ausdrücklich festlegen (Q02, Q16, Q25).
5. **Modelle kommen und gehen** (Imagen, Veo-3.1-Vorschau). Profile liegen als Daten und tragen Quelle und Stand; eine Zeile „Stand geprüft am“ genügt.

## D Katalogentwurf
Aufbau der Einträge siehe Abschnitt E. Der Baustein (`fragment`) ist der englische Begriff, wenn nichts anderes steht; die deutsche Oberfläche zeigt den deutschen Namen. **V** = Verlässlichkeit des Begriffs: **b** belegt (Anbieterquelle oder mehrere Fachquellen nennen ihn), **ü** üblich (Fachbegriff, nur Drittquelle oder Allgemeinwissen), **u** ungeprüft. **gilt:** B = Bild, V = Video; Klammer = nur üblich, nicht belegt. Wirkung je Modell ist überall `ungeprueft`, bis Phase 4 sie einträgt. **Marke** = Name einer Marke oder eines Filmstoffs (Frage 3).

### D1 szene (Fragekatalog oben; Vorlagen, keine Fachbegriffe)
Porträt, Landschaft, Produkt, Innenraum, Architektur, Straße, Action, Tier, Essen, Makro/Detail, Nacht in der Stadt. gilt: Bild, Video. V: ü (Vorlagenformen Fotorealismus, Produkt, Minimal/Negativraum, Sticker, Comic bei Q05 belegt; Q13: Verwendungszweck zuerst nennen). Je Szene eine **Vorlage** mit Vorbelegung der Gruppen (zum Beispiel Porträt: Nah, Augenhöhe, 85 mm, flache Schärfentiefe, weiches Licht).

### D2 kamera, Untergruppe einstellung
| id | EN-Baustein | DE | gilt | V | Q |
|---|---|---|---|---|---|
| groesse.extremnah | extreme close-up | Extrem nah (Detail) | B,V | b | Q01, Q16 |
| groesse.nah | close-up | Nah | B,V | b | Q01, Q05, Q16 |
| groesse.halbnah | medium shot | Halbnah | B,V | b | Q01, Q16 |
| groesse.ganz | full shot | Ganz (Kopf bis Fuß) | B,V | b | Q01, Q16 |
| groesse.weit | wide shot / establishing shot | Weit, Überblick | B,V | b | Q01, Q05, Q16 |
| groesse.schulter | over-the-shoulder shot | Über die Schulter | V (B) | b | Q01, Q16 |
| groesse.pov | point-of-view shot | Ich-Perspektive | V (B) | b | Q01, Q16 |

### D3 kamera, Untergruppe perspektive
| id | EN | DE | gilt | V | Q |
|---|---|---|---|---|---|
| persp.augenhoehe | eye-level | Augenhöhe | B,V | b | Q01, Q16 |
| persp.untersicht | low angle | Untersicht (von unten) | B,V | b | Q01, Q05, Q11 |
| persp.aufsicht | high angle | Aufsicht (von oben) | B,V | b | Q01, Q11 |
| persp.vogel | bird's-eye view, top-down | Vogelperspektive | B,V | b | Q01, Q16 |
| persp.frosch | worm's-eye view | Froschperspektive | B,V | b | Q01, Q16 |
| persp.dutch | Dutch angle (tilted horizon) | Schräger Horizont | B,V | b (Google: Wirkung schwankt) | Q01, Q05, Q11 |
| persp.drohne | aerial drone shot | Drohnenaufnahme | B,V | b | Q01, Q16 |

### D4 kamera, Untergruppe linse und schärfe
| id | EN | DE | gilt | V | Q |
|---|---|---|---|---|---|
| linse.weitwinkel | wide-angle lens (24 mm) | Weitwinkel | B,V | b | Q01, Q05, Q11 |
| linse.35 | 35 mm lens, documentary feel | 35 mm, dokumentarisch | B | b | Q11 |
| linse.50 | 50 mm lens, natural perspective | 50 mm, natürliche Sicht | B | b | Q11 |
| linse.85 | 85 mm portrait lens, soft blurred background | 85 mm Porträt | B | b | Q05, Q11 |
| linse.tele | telephoto lens, compressed background | Teleobjektiv, gestauchter Hintergrund | B,V | b | Q01, Q11 |
| linse.makro | macro lens | Makro | B,V | b | Q05, Q11 |
| linse.fisheye | fisheye lens | Fisheye | B,V | b | Q01 |
| linse.anamorph | anamorphic lens, oval bokeh, widescreen | Anamorphot, Kinobreitbild | B,V | b | Q11 |
| schaerfe.flach | shallow depth of field, background blur | Flache Schärfentiefe (Hintergrund unscharf) | B,V | b | Q01, Q11 |
| schaerfe.tief | deep depth of field, everything sharp | Alles scharf | B,V | b | Q01, Q11 |
| schaerfe.rack | rack focus | Schärfeverlagerung | V | b | Q01 |
| schaerfe.flare | lens flare | Linsenreflex | B,V | b | Q01, Q11 |
Blenden- und ISO-Werte (f/1,4 bis 2,8 unscharf; f/8 bis 16 scharf; ISO 1600 bis 3200 körnig, Q11) kommen **nur als Erklärtext** in die Hilfe, nicht als Baustein: Q13 sagt, Kamerazahlen wirken als Hinweise.

### D5 bewegung (nur Video)
| id | EN | DE | V | Q |
|---|---|---|---|---|
| cam.fest | static shot, locked off | Feste Kamera | b | Q01, Q10, Q16 |
| cam.schwenk | pan left / right | Schwenk | b | Q01, Q16 |
| cam.neigen | tilt up / down | Neigen | b | Q01, Q16 |
| cam.dolly_ein | slow dolly in (push-in) | Heranfahren | b | Q01, Q02, Q16 |
| cam.dolly_aus | dolly out (pull-back) | Zurückfahren | b | Q01, Q16 |
| cam.truck | truck left / right | Seitliche Fahrt | b | Q01, Q16 |
| cam.pedestal | pedestal up / down | Kamera heben/senken | b | Q01, Q16 |
| cam.zoom | zoom in / out (lens zoom) | Zoom | b | Q01, Q16 |
| cam.kran | crane up, aerial rise | Kranfahrt, Aufstieg | b | Q01, Q02, Q16 |
| cam.orbit | orbit around the subject | Kreis um das Motiv | b (Runway) | Q16 |
| cam.bogen | arc shot | Bogenfahrt | b | Q01, Q16 |
| cam.hand | handheld | Handkamera | b | Q01, Q16 |
| cam.steadicam | steadicam / gimbal, smooth | Steadicam, ruhig | b (Runway) | Q16 |
| cam.reiss | whip pan | Reißschwenk | b | Q01, Q16 |
| cam.vertigo | dolly zoom (vertigo effect) | Vertigo-Effekt | b (Google: evtl. nicht unterstützt) | Q01, Q16 |
| cam.folgt | camera follows the subject | Kamera folgt dem Motiv | ü | Q16 |
Tempowörter als eigene kleine Gruppe `tempo`: slow, steady, rapid, slow motion, time-lapse (Q01, Q16). Regel im Bau: eine Bewegung je Clip, immer mit Tempo (Q16).

### D6 licht
| id | EN | DE | gilt | V | Q |
|---|---|---|---|---|---|
| licht.weich | soft diffused light | Weiches, diffuses Licht | B,V | b | Q05, Q11 |
| licht.hart | harsh direct light, hard shadows | Hartes Licht | B,V | b | Q05, Q11 |
| licht.gegen | backlit, rim light | Gegenlicht, Kantenlicht | B,V | b | Q11 |
| licht.rembrandt | Rembrandt lighting | Rembrandt-Licht | B,V | b | Q01, Q11 |
| licht.split | split lighting | Seitenlicht geteilt | B | b | Q11 |
| licht.chiaroscuro | chiaroscuro | Starker Hell-Dunkel-Kontrast | B,V | b | Q11, Q19 |
| licht.lowkey | low-key lighting | Low-Key (dunkel, hoher Kontrast) | B,V | b | Q01, Q19 |
| licht.highkey | high-key lighting | High-Key (hell, wenig Schatten) | B,V | b | Q01 |
| licht.volumetrisch | volumetric light, light rays | Lichtstrahlen im Dunst | B,V | b | Q01 |
| licht.studio | three-point softbox studio lighting | Studiolicht (Softbox) | B | b | Q05, Q11 |
| licht.praktisch | practical lights visible in the scene | Lampen im Bild als Lichtquelle | B,V | b | Q11 |
| licht.neon | neon lighting | Neonlicht | B,V | ü | Q13 |

### D7 tageszeit und wetter
Tageszeit: Sonnenaufgang (sunrise), Morgen, Mittag, Nachmittag, goldene Stunde (golden hour, b: Q05, Q11), Sonnenuntergang, blaue Stunde (blue hour, b: Q11), Nacht, Dämmerung. Wetter: sonnig, bedeckt (overcast, b: Q11), Regen (b: Q13 nennt Regenszenen), Nebel (b: Q02), Schnee, Gewitter, Wind. V: Tageszeit und Wetter als Ortsangabe nennt Q01 ausdrücklich; die Einzelwörter sind üblich (ü), außer wo angegeben. gilt: Bild, Video.

### D8 farbwirkung (Wirkung vorsichtig: Looks beschreiben, Marken getrennt)
| id | EN | DE | gilt | V | Marke | Q |
|---|---|---|---|---|---|---|
| farbe.noir | film noir look, black and white, low-key, hard shadows | Film Noir | B,V | b | nein | Q11, Q19–Q21 |
| farbe.tealorange | teal and orange color grading | Teal und Orange (Kinolook) | B,V | b | nein | Q11, Q22, Q23 |
| farbe.bleach | bleach bypass look, desaturated, high contrast | Bleach Bypass (entsättigt, hart) | B,V | b | nein | Q22, Q23, Q24 |
| farbe.warmkino | cinematic movie still, muted orange warm tones | Kino, gedämpfte Warmtöne | B,V | b | nein | Q18 |
| farbe.sw | black and white photograph | Schwarzweiß | B,V | ü | nein | Q11 |
| farbe.sepia | sepia | Sepia | B | b | nein | Q11 |
| farbe.entsaettigt | muted, desaturated colors | Gedämpfte Farben | B,V | ü | nein | Q22 |
| farbe.vintage80 | 1980s vintage photo | Foto der 1980er | B | b | nein | Q11 |
| farbe.digicam | 2000s digicam look | Digitalkamera der 2000er | B | b | nein | Q11 |
| farbe.polaroid | Polaroid instant photo | Sofortbild | B | b | ja (Marke) | Q11 |
| farbe.vhs | VHS look | VHS-Look | B,V | b | nein | Q11 |
| farbe.portra | Kodak Portra 400 look | Kodak Portra 400 (weich, warme Hauttöne) | B | b | ja | Q11, Q23 |
| farbe.kodachrome | Kodachrome look | Kodachrome (Retro-Kampagne) | B | ü | ja | Q23 |
| farbe.cinestill | CineStill 800T look | CineStill 800T | B | ü | ja | Q23 |
| farbe.velvia | Fujifilm Velvia look, saturated | Velvia (satt) | B | ü | ja | Q23 |
| farbe.eterna | Fujifilm Eterna look, low contrast | Eterna (flach, filmisch) | B,V | ü | ja | Q23 |
| farbe.hochkey | bright, airy, high-key color | Hell und luftig | B,V | ü | nein | Q22 |
**„Wie in Film X“** (Frage 3) ist nicht im Entwurf. Die Quellen kennen Looks über Filmmaterial, Verfahren und Kinoästhetik, nicht über Filmtitel. Eigene Looks des Benutzers nehmen solche Bezüge auf (Feld `eigen`).

### D9 stil und medium
Fotografie: Foto, Filmstandbild (cinematic still), Dokumentarfoto, Studiofoto, Straßenfotografie (Q18 Beispiel), Produktfoto (Q05). Malerei und Zeichnung: Ölgemälde (b: Q11, Q04 „Foto zu Ölgemälde“), Aquarell (b: Q11), Bleistiftskizze (b: Q11), Impasto (b: Q11), Tuschezeichnung (u). Richtungen: Art Nouveau, Bauhaus (b: Q11). Digital: Konzeptzeichnung, Matte Painting, 3D-Render, flaches Design, Vektor, Pixel Art (b: Q13), Papierschnitt (b: Q13), Infografik (b: Q13). Illustration: Comic, Anime, Graphic Novel, verspielt (b: Q11). Video: Animation, Realfilm, Stop-Motion (ü), Dokumentarstil (ü). **Keine Namen lebender Künstler** (Frage 4). Weitere Kunstrichtungen und Epochen: Recherche steht aus (F1).

### D10 stimmung (neu, nur Begriffe)
freudig, melancholisch, spannend, ruhig, episch, romantisch, Horror, Retro/Vintage, Science-Fiction (alle b: Q01). Gemini: Stimmung zusammen mit Licht nennen (Q05).

### D11 mode, epoche
Beides **ungeprüft, Recherche steht aus**. Grobe Epochenstufen sind aus Q01 („historische oder fantastische Epoche“ als Ortsangabe) und Q11 (Vintage-Liste) nur dem Prinzip nach belegt. Vorschlag: Epoche als Zeitraum (Antike, Mittelalter, Renaissance, Barock, 19. Jahrhundert, 1920er, 1950er, 1980er, Gegenwart, Zukunft), Mode als Zeitraum plus Kleidungsart, Quelle erst klären (F1).

### D12 format
Bild: 1:1, 3:2, 2:3, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9 (Q06; dort für Gemini 3.1 Flash Lite Image genannt, für die übrigen Modelle nicht geprüft). OpenAI-Voreinstellungen 1024×1024, 1536×1024, 1024×1536 (Q13). Midjourney `--ar` ganzzahlig (Q15). Video: 16:9, 9:16 (Q02, Q03). **Ort der Angabe je Profil:** im Prompt (Gemini), als Parameter (OpenAI, Omni, Veo), als Zusatz am Ende (Midjourney). Auflösung (Gemini 1K bis 4K, Omni bis 1080p) ist API-Einstellung, nicht Prompt-Text.

### D13 dauer, tempo (nur Video)
Veo: 8 s im Gemini API, 4/6/8 s auf Vertex (Q03, Q08). Omni: Dauer als API-Wert (Beispiele 8 s, Q26); Obergrenzen und Verlängerungen **ungeprüft**. Regel: ein Moment je Clip (Q02).

### D14 ton (nur Video)
Umgebungsgeräusche, Effekte, Musik (Stil, Takt), Dialog (mit Doppelpunkt, Stimme beschreiben), „kein Dialog“, „kein Text im Bild“ (b: Q01, Q02, Q25–Q27). Regel: Ton immer in eigenen Sätzen und ausdrücklich, sonst erfindet Omni ihn.

### D15 ausschluss (neu)
Eine Eingabe „soll nicht vorkommen“; Umsetzung je Profil (C2).

## E Schema: begründete Änderungen am Entwurf des Auftrags
1. **`untergruppe`** (Pflicht bei `kamera`: `groesse`, `perspektive`, `linse`, `schaerfe`; `bewegung` bleibt eigene Gruppe, nur Video). Grund: 40 Einträge in einer Liste sind auf dem Handy nicht führbar.
2. **Neue Gruppen:** `stimmung` (Q01 führt sie getrennt von Licht und Stil), `ausschluss`, `tempo`, `dauer` (unter `format`).
3. **`verlaesslichkeit` meint den Begriff, nicht die Wirkung.** Wirkung steht nur in `modelle` (`wirkt`, `kaum`, `ungeprueft`) und ist bis Phase 4 überall `ungeprueft`. Ein offizieller Begriff mit dem Zusatz „Wirkung schwankt“ (Q01 zu Dutch-Winkel und Vertigo) bekommt `hinweis` {en, de}.
4. **`marke`** (Wahrheitswert) für Marken- und Filmstoffnamen (Frage 3), damit die Oberfläche sie kennzeichnen und ausblenden kann.
5. **Modellprofile als eigene Datei** `tools/avprompt/data/profile.json` (Erweiterung des Auftrags): je Profil `id`, `art` (bild/video), `reihenfolge` (Liste der Gruppen), `ausschluss` (`keiner`, `positiv`, `liste`, `ende`, `parameter`), `formatort` (`prompt`, `parameter`, `ende`), `satzform` (Absatz, Abschnitte, Stichworte), `hinweise` {en, de}, `quellen`, `geprueft` (Datum). Erste Profile: gemini-bild, openai-bild, flux, midjourney, veo, omni, runway. **Keine Modell-IDs festschreiben** (B1, B3).
6. **`quellen`-Datei** `tools/avprompt/data/quellen.json` mit den IDs aus Abschnitt A (Titel, Adresse, Art, Abrufdatum), damit das Prüfskript Quellenverweise prüfen kann.

## F Unsicher oder braucht Test
**Recherche noch offen (Lücke, keine Unsicherheit der Quelle):**
1. Mode, Epochen, Kunstrichtungen: eigene Begriffslisten (Wikipedia-Übersichten, Kunstlexika). Der Abruf dieser Seiten wurde in dieser Sitzung nicht freigegeben und ist nicht gelaufen.
2. Offizielle Omni-Seite (Q09) im Volltext; Kling, Stability, Midjourney-Grundlagen; Veo-Seite des Gemini API.
3. Ob Imagen auf Vertex noch läuft (B2).

**Befund unsicher oder widersprüchlich:**
4. Dutch-Winkel, Vertigo, Fisheye, Rack Focus bei Veo: Google nennt sie, schränkt die Unterstützung aber ein (Q01).
5. Brennweiten, Blenden, Filmstoffe: nach Q13 nur Aussehenshinweise. Test, ob Gemini sie ähnlich locker behandelt.
6. Prompt-Länge Veo: offiziell keine Grenze (Q01), „100 bis 200 Wörter“ nur dritt (Q28).
7. Omni: Standard Mehrfachschnitt und die drei Formeln für eine Einstellung stammen von Dritten (Q25, Q27) und einem Auszug von DeepMind (Q10); Dauergrenzen (15, 30, 40 s) widersprüchlich (Q26).
8. Markenlooks (Portra, Kodachrome, CineStill, Velvia): Q11 belegt nur Portra und 35-mm-Film für Flux; die übrigen stammen aus einer Drittquelle (Q23). Wirkung bei Gemini und OpenAI offen.
9. Ob Modelle Filmtitel („wie in Film X“) und Kameraleute als Look-Hinweis umsetzen: Q11 listet einen lebenden Kameramann als Stilreferenz, die Quellen sagen sonst nichts zu Filmtiteln. Nur per Testreihe (Phase 4) zu klären.
10. OpenAI-Seite: dieselbe Adresse trägt je nach Abruf die Namen GPT Image 2.5 und 2.6; die Modelle wechseln schnell. Profil „openai-bild“ ohne Versionsnummer führen.

## G Offene Fragen an den Entwickler (aus dem Auftrag, mit Empfehlung nach der Recherche)
1. **Name:** Empfehlung „Prompt-Assistent“ (id `avprompt`). „Szenenbauer“ klingt nach Szenenbild; „Promptwerkstatt“ nach Bearbeitung eigener Texte.
2. **Prompt-Sprache:** Standard Englisch, Umschalter Deutsch. Die Anbieter-Leitfäden sind englisch und alle belegten Begriffe englisch; ob Gemini deutsche Prompts gleich gut umsetzt, ist ungeprüft (Phase 4).
3. **Filmtitel und Marken:** Marken über Film und Filmstoff (Portra, Kodachrome) ja, mit Kennzeichnung und Hinweis; Filmtitel nicht im Katalog, aber als eigener Look des Benutzers möglich (Abschnitt D8).
4. **Lebende Künstler und reale Personen:** nicht aufnehmen (wie vorgeschlagen). Q11 führt einen Kameramann als Beispiel; der Katalog übernimmt das nicht.
5. **Umfang:** Google zuerst ist erledigt. Für Phase 1 vorgeschlagen: Profile gemini-bild, veo, omni, openai-bild, flux, runway, midjourney (alles in B belegt); Kling und Stability erst nach Bedarf.
