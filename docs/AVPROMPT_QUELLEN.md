# AVprompt (Prompt-Werkzeug für Bild und Video): Recherchebericht und Katalogentwurf

Strang AIUIheinz-AVprompt, Phase 0 (Recherche, kein Bau am Werkzeug). Abgerufen am 01.12.2026. Auftrag: `docs/agent/AUFTRAG_AVprompt.md`. **Nichts davon ist gebaut oder am Gerät geprüft.** Alle Befunde sind in eigenen Worten festgehalten; wörtliche Zitate kommen nicht vor, Begriffslisten sind Fakten.

**Beschlüsse des Entwicklers (01.12.2026, 04:48, stehen im Auftrag) und wie der Bericht sie umsetzt:** (1) Name AVprompt. (2) Prompts standardmäßig Englisch. (3) Filmtitel und Marken sind als Look-Referenz erlaubt, daneben steht die beschreibende Fassung (D8). (4) Keine Namen realer Personen, **Ausnahme verstorbene Künstler**: Hauptbegriff ist die Strömung, der Künstlername steht als „zum Beispiel“; Vorschlagsliste in D16. (5) Der Katalog bietet die **richtigen Fachbegriffe** an (Barock, Impressionismus, Chiaroscuro, Dutch angle, Rembrandt-Licht), mit kurzer Erklärung; Umgangsnamen („Film Noir“, „Kodak Cinema“) bleiben zusätzliche Einträge (D8, D9). (6) Zuerst die Google-Modelle des Entwicklers (Gemini-Bild/Nano Banana, Veo 3.1, Gemini Omni Flash); Lyria nur falls später Klänge dazukommen (**nicht untersucht**).

**Umfang:** Google zuerst (B1 bis B4). Dazu eine erste Runde zu Flux, OpenAI-Bild, Midjourney und Runway, weil sie dieselben Fragen anders beantworten und das Schema prägen. Kunststile, Epochen und Mode: zweite Runde in D9, D11, D16 (Quellen Q29 bis Q37, nur Suchauszüge). **Nicht ausgewertet:** Kling, Stability, Lyria.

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
| Q29 | Art in Context, Art Periods (Zeittafel), `artincontext.org/art-periods/` | fach | Auszug |
| Q30 | StudioBinder, Art History Timeline, `studiobinder.com/blog/art-history-timeline` | fach | Auszug |
| Q31 | The Collector, Top 30 Western Art Movements, `thecollector.com/top-30-art-movements/` | fach | Auszug |
| Q32 | The Metropolitan Museum of Art, Post-Impressionism (Essay), `metmuseum.org/essays/post-impressionism` | off (Museum) | Auszug |
| Q33 | Medium (Thinksheet), Essential Guide to Artistic Styles in Western Art History, `medium.com/thinksheet/essential-guide-to-artistic-styles-in-western-art-history-37be74bdd867` | dritt | Auszug |
| Q34 | GeeksforGeeks, Most Famous Art Movements and Styles, `geeksforgeeks.org/?p=1153552` | dritt | Auszug |
| Q35 | Fashion-Era.com, Fashion Eras, `fashion-era.com/fashion-eras` | fach | Auszug |
| Q36 | Kinnu, 20th Century: Fashion Through the Decades, `kinnu.xyz/?p=8705` | dritt | Auszug |
| Q37 | Who What Wear, Fashion Trends Decade by Decade, `whowhatwear.com/uk/fashion-by-the-decade` | dritt | Auszug |
| Q38 | Suchauszüge zu Kunstrichtungen mit Jahreszahlen (Impressionismus, Expressionismus, Künstlernamen). **Genaue Adresse in der Sitzung nicht festgehalten; vor Phase 1 durch eine benannte Quelle ersetzen.** | dritt | Auszug |
| Q41 | Google Cloud Blog, Ultimate prompting guide for Veo 3.1, `cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-veo-3-1` | off | Auszug |
| Q42 | Google Blog, 7 tips for Nano Banana Pro, `blog.google/products/gemini/prompting-tips-nano-banana-pro/` | off | Auszug |
| Q43 | Google DeepMind, Prompt guide Gemini Image, `deepmind.google/models/gemini-image/prompt-guide/` | off | nur Titel und Kopf |
| Q44 | Google Cloud Blog, Ultimate prompting guide for Nano Banana, `cloud.google.com/blog/products/ai-machine-learning/ultimate-prompting-guide-for-nano-banana` | off | nur Kopf |
| Q45 | Dreamhost, Ultimate Veo 3.1 Prompt Guide, `dreamhost.com/blog/veo-3-1-prompt-guide/` | dritt | Auszug |
| Q46 | invideo, Veo-Prompt-Leitfaden und FAQ-Reihe zu Kamera, Reihenfolge, Vokabular, `invideo.io/blog/google-veo-prompt-guide/`, `invideo.io/faq/what-are-the-elements-of-a-structured-ai-video-prompt/` | dritt | Auszug |
| Q47 | Picsart, Veo prompts, `picsart.com/blog/veo-prompts/` | dritt | Auszug |
| Q48 | Filmora, Veo 3.1 prompt, `filmora.wondershare.com/ai-prompt/veo3-1-prompt.html` | dritt | Auszug |
| Q49 | Luma Labs, How to Write AI Video Prompts, `lumalabs.ai/news/write-ai-video-prompts` und `lumalabs.ai/news/ai-video-prompts` | dritt (Anbieter) | Auszug |
| Q50 | Adobe Firefly, AI video prompts guide, `adobe.com/in/products/firefly/discover/ai-video-prompts-guide.html` | dritt (Anbieter) | Auszug |
| Q51 | Renderforest, Prompts for AI video generation, `renderforest.com/blog/how-to-write-prompts-for-ai-video-generation` | dritt | Auszug |
| Q52 | Figma, AI cinematography, `figma.com/resource-library/ai-cinematography/` | dritt | Auszug |
| Q53 | VEED, Nano Banana (Pro) prompting guides, `veed.io/learn/nano-banana-prompting-guide` | dritt | Auszug |
| Q54 | aihubinfo, Nano Banana Prompt Guide 2026 (9-Teile-Struktur), `aihubinfo.github.io/familypro/en/blog/nanobanana-image-prompt-guide-model-comparison-50-examples-2026/` | dritt | Auszug |
| Q55 | TechRadar, Gemini-Rat zu Licht, Layout, Schrift, `techradar.com/ai-platforms-assistants/gemini/i-upgraded-my-ai-image-prompts-using-geminis-advice-...` | dritt | Auszug |
| Q56 | Sider, Prompt-Struktur Nano Banana Pro (7 Teile), `sider.ai/en/blog/ai-image/best-prompt-structure-for-nano-banana-pro-realism-a-practical-guide` | dritt | Auszug |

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
**Filmtitel und Marken (Beschluss 3):** Jeder Look ist ein Eintrag mit beschreibender Fassung (Spalte EN, so wirkt er bei jedem Modell) und optional **`referenzen`** (Liste aus `name` und `art`: `film` oder `marke`). Der Prompt-Baustein nennt die Beschreibung immer und die Referenz nur, wenn der Benutzer sie wählt („in the look of …, <Beschreibung>“), weil Modelle Titel unterschiedlich umsetzen. Die Quellen belegen Looks über Verfahren und Filmmaterial, kaum über Titel. Titel mit schwachem Beleg aus den bisherigen Auszügen: Teal-Orange: Iron Man 2, Hot Tub Time Machine (Wikipedia-Auszug „Color grading“); Film Noir und Vorläufer: Laura, Das Cabinet des Dr. Caligari (NoFilmSchool-Auszug). **Phase 1 stellt die Titelliste erst aus einer Quelle je Titel zusammen; nichts wird aus dem Gedächtnis eingetragen.** Umgangsnamen („Kodak Cinema“, „Film Noir“) bleiben eigene Einträge neben den Fachbegriffen (Beschluss 5).

### D9 stil und medium (Fachbegriff als Hauptname, kurze Erklärung dabei; Beschluss 5)
**Fotografie und Film:** Foto, Filmstandbild (cinematic still, Q18 Beispiel), Dokumentarfoto, Studiofoto, Straßenfotografie (Q18), Produktfoto (Q05). **Technik und Medium:** Ölgemälde (b: Q11, Q04), Aquarell, Bleistiftskizze, Impasto (Farbe dick aufgetragen) (b: Q11), Pixel Art, Papierschnitt, Infografik (b: Q13), Tuschezeichnung (u). **Digital und Illustration:** Konzeptzeichnung, Matte Painting, 3D-Render, flaches Design, Vektor, Comic, Anime, Graphic Novel (b: Q11). **Video:** Animation, Realfilm (b: Q01), Stop-Motion, Dokumentarstil (ü).

**Kunstrichtungen** (Hauptbegriff in den Katalog; Zeiträume nach Quellen gerundet, **die Quellen weichen um 10 bis 30 Jahre voneinander ab**, daher „ca.“; Q29, Q30, Q33, Q38):

| id | EN | DE | ca. | Merkmal in einem Satz (Quelle) | V |
|---|---|---|---|---|---|
| kunst.renaissance | Renaissance | Renaissance | 1400–1600 | Wiederbelebung der Antike, Harmonie (Q34) | ü |
| kunst.barock | Baroque | Barock | 1600–1750 | Dramatik, Hell-Dunkel, Pracht, Religion; „Caravaggio, Rubens, Velázquez, Rembrandt“ (Q30, Q33) | ü |
| kunst.rokoko | Rococo | Rokoko | 1720–1780 | zart, Pastellfarben, spielerisch-dekorativ, höfisch (Q31) | ü |
| kunst.klassizismus | Neoclassicism | Klassizismus | 1750–1830 | Rückkehr zu Ordnung und Strenge, antike Themen (Q31, Q33) | ü |
| kunst.romantik | Romanticism | Romantik | 1790–1850 | Gefühl, Natur, atmosphärische Landschaft (Q31, Q33) | ü |
| kunst.realismus | Realism | Realismus | 1840–1870 | unbeschönigte Wirklichkeit, Alltag und Arbeit (Q31) | ü |
| kunst.impressionismus | Impressionism | Impressionismus | 1865–1890 | flüchtiges Licht, sichtbare Pinselstriche (Q38) | ü |
| kunst.postimpressionismus | Post-Impressionism | Post-Impressionismus | 1885–1910 | kräftige, ausdrucksstarke Farbe (Van Gogh, Gauguin), Struktur und Punkte (Cézanne, Seurat) (Q32) | b (Museum) |
| kunst.symbolismus | Symbolism | Symbolismus | 1886–1900 | Gegenbewegung zum Naturalismus (Q29) | ü |
| kunst.jugendstil | Art Nouveau | Jugendstil | 1890–1910 | florale, natürliche Formen, Linie (Q29, Q11) | b |
| kunst.expressionismus | Expressionism | Expressionismus | 1905–1930 | verzerrte Form, Gefühl vor Wirklichkeit (Q33, Q38) | ü |
| kunst.kubismus | Cubism | Kubismus | 1907–1914 | Geometrie, mehrere Ansichten zugleich (Q33) | ü |
| kunst.futurismus | Futurism | Futurismus | 1909–1918 | Bewegung, Technik (Q29) | ü |
| kunst.dada | Dadaism | Dadaismus | 1912–1923 | (Q29) | ü |
| kunst.surrealismus | Surrealism | Surrealismus | 1924–1945 | Traum, unmögliche Kombinationen (Q29) | ü |
| kunst.artdeco | Art Deco | Art déco | 1920–1939 | geometrisch, lange Linien, kräftige Farben (Q36) | b (Drittquelle) |
| kunst.bauhaus | Bauhaus | Bauhaus | 1919–1933 | Schönheit mit Nutzen verbunden, Schule 1919 gegründet (Q30) | b |
| kunst.abstraktexpr | Abstract Expressionism | Abstrakter Expressionismus | 1945–1960 | spontane, gestische Pinselführung (Q34) | ü |
| kunst.popart | Pop Art | Pop-Art | 1956–1969 | Wiederholung, Massenproduktion (Q34) | ü |
| kunst.fotorealismus | Photorealism | Fotorealismus | ab 1968 | (Q29) | ü |
| kunst.minimalismus | Minimalism | Minimalismus | 1960–1975 | (Q29) | ü |
„Merkmal“ ist meine Kurzfassung aus den Auszügen, **Phase 1 prüft jeden Satz gegen die volle Seite**, bevor er als `erklaerung` in den Katalog geht. Nicht belegt, dass Bildmodelle alle Richtungen gleich gut umsetzen: ungeprüft (Phase 4).

Zusätzlich als Umgangseinträge (nicht als Fachbegriff): „wie ein Ölgemälde“, „wie ein Aquarell“, „wie ein Comic“.
**Keine lebenden Künstler und keine Namen realer Personen** (Beschluss 4). Verstorbene Künstler als Zusatz: D16.

### D10 stimmung (neu, nur Begriffe)
freudig, melancholisch, spannend, ruhig, episch, romantisch, Horror, Retro/Vintage, Science-Fiction (alle b: Q01). Gemini: Stimmung zusammen mit Licht nennen (Q05).

### D11 epoche und mode
**Epoche** ist Zeitraum, Mode zusätzlich Kleidungsart. Beides folgt dem Schema „Fachbegriff plus Zeitraum“ (Beschluss 5). Kunstzeiträume stehen in D9. **Modezeiträume** (Q35 Fashion-Era, Q36 Kinnu, Q37 Who What Wear; Auszüge, V ü):

| id | EN | DE | ca. | Merkmal (Quelle) |
|---|---|---|---|---|
| mode.georgian | Georgian / Regency fashion | Georgianisch, Regency | 1714–1830 (Regency 1811–1820) | antik inspiriert, Empire-Linie (Q35) |
| mode.viktorianisch_frueh | Early Victorian (crinoline era) | Frühviktorianisch (Krinoline) | 1837–1856 | weite Röcke, Korsett, hochgeschlossen (Q35, Historyoasis-Auszug) |
| mode.viktorianisch_mitte | Mid-Victorian (first bustle era) | Mittelviktorianisch (Tournüre) | 1860–1882 | Tournüre (Q35) |
| mode.edwardian | Edwardian fashion | Edwardianisch | 1901–1914 | S-Kurve durch Korsett, romantisch, dezent (Q36, Auszüge) |
| mode.20er | 1920s flapper style | 1920er (Flapper) | 1920–1929 | gerade, kniekurze Kleider, Fransen und Perlen, Glockenhut (Q36, Q37) |
| mode.30er | 1930s fashion | 1930er | 1930–1939 | schmal, lang, wieder feminin (Q36) |
| mode.40er | 1940s utility fashion | 1940er (Rationierung) | 1940–1945 | sparsam wegen Rationierung (Q35) |
| mode.newlook | Dior New Look, 1950s | 1950er (Dior „New Look“) | 1947–1959 | schmale Taille, betonte Büste, weiter Tüllrock, Petticoat (Q36, Q37) |
| mode.60er | 1960s mini dress | 1960er (Minikleid) | 1960–1969 | (Q35) |
| mode.70er | 1970s disco | 1970er (Disco) | 1970–1979 | (Q35) |
| mode.80er | 1980s New Romantics, power dressing | 1980er | 1980–1989 | (Q35) |
**Allgemeine Epochen** (Antike, Mittelalter, Neuzeit, Gegenwart, Zukunft): Q01 nennt „historische oder fantastische Epoche“ nur als Ortsangabe; eigene Quelle für Begriffe steht aus, daher nur als Zeitrahmen ohne Kleidungsvorschlag, V ü. Männermode ist in den Auszügen nur am Rand belegt (Dreiteiler, Frack, Zylinder); Phase 1 ergänzt aus den vollen Seiten.

### D12 format
Bild: 1:1, 3:2, 2:3, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9 (Q06; dort für Gemini 3.1 Flash Lite Image genannt, für die übrigen Modelle nicht geprüft). OpenAI-Voreinstellungen 1024×1024, 1536×1024, 1024×1536 (Q13). Midjourney `--ar` ganzzahlig (Q15). Video: 16:9, 9:16 (Q02, Q03). **Ort der Angabe je Profil:** im Prompt (Gemini), als Parameter (OpenAI, Omni, Veo), als Zusatz am Ende (Midjourney). Auflösung (Gemini 1K bis 4K, Omni bis 1080p) ist API-Einstellung, nicht Prompt-Text.

### D13 dauer, tempo (nur Video)
Veo: 8 s im Gemini API, 4/6/8 s auf Vertex (Q03, Q08). Omni: Dauer als API-Wert (Beispiele 8 s, Q26); Obergrenzen und Verlängerungen **ungeprüft**. Regel: ein Moment je Clip (Q02).

### D14 ton (nur Video)
Umgebungsgeräusche, Effekte, Musik (Stil, Takt), Dialog (mit Doppelpunkt, Stimme beschreiben), „kein Dialog“, „kein Text im Bild“ (b: Q01, Q02, Q25–Q27). Regel: Ton immer in eigenen Sätzen und ausdrücklich, sonst erfindet Omni ihn.

### D15 ausschluss (neu)
Eine Eingabe „soll nicht vorkommen“; Umsetzung je Profil (C2).

### D16 Verstorbene Künstler (Vorschlagsliste zu Beschluss 4)
**Auslegung des Root, hier übernommen:** „alt“ = verstorben und Tod mehr als 70 Jahre her (also gestorben 1955 oder früher). Die Strömung ist der Hauptbegriff im Prompt, der Name ein Zusatz („zum Beispiel“). Der Katalog führt nur Namen, die in der Liste unten stehen; die Liste ist vom Entwickler zu bestätigen.

| Künstler | Strömung (id) | Lebensdaten | Beleg |
|---|---|---|---|
| Vincent van Gogh | Post-Impressionismus | 1853–1890 | Q32 |
| Paul Cézanne | Post-Impressionismus | 1839–1906 | Q32 |
| Paul Gauguin | Post-Impressionismus | 1848–1903 | Q32 |
| Georges Seurat | Post-Impressionismus (Pointillismus) | 1859–1891 | Q32 |
| Caravaggio | Barock | 1571–1610 | Q33 |
| Peter Paul Rubens | Barock | 1577–1640 | Q33 |
| Diego Velázquez | Barock | 1599–1660 | Q33 |
| François Boucher | Rokoko | 1703–1770 | Q33 |
| Jean-Honoré Fragonard | Rokoko | 1732–1806 | Q33 |
| Rembrandt | Barock | 1606–1669 | Allgemeinwissen; Q30 nennt ihn nur als Barockkünstler |
| Claude Monet | Impressionismus | 1840–1926 | Allgemeinwissen; Q38 nennt ihn als Impressionisten |
| Pierre-Auguste Renoir, Edgar Degas, Camille Pissarro | Impressionismus | 1841–1919, 1834–1917, 1830–1903 | Allgemeinwissen; Q38 nennt sie |
| Paul Klee | Bauhaus | 1879–1940 | Allgemeinwissen; Q30 nennt ein Werk |
| Edvard Munch | Expressionismus | 1863–1944 | Allgemeinwissen; Q32 nennt ihn als beeinflusst |
**Nicht aufnehmen (Tod nach 1955 oder lebend):** Pablo Picasso, Salvador Dalí, René Magritte, Mark Rothko, Roy Lichtenstein, Andy Warhol und alle Lebenden (Q34 nennt zum Beispiel Damien Hirst, Ai Weiwei, Yayoi Kusama als Gegenwartskunst). **Grenzfall:** Jackson Pollock (gestorben 1956, Frist läuft erst 2027 ab) bleibt draußen. Lebensdaten ohne Quellenspalte sind aus meinem Allgemeinwissen und **vor der Aufnahme je Eintrag zu belegen**. Ob Bildmodelle den Zusatz „im Stil von …“ umsetzen, prüft Phase 4; Anbieter können Künstlernamen in Prompts auch einschränken (nicht geprüft).

## E Schema: begründete Änderungen am Entwurf des Auftrags
1. **`untergruppe`** (Pflicht bei `kamera`: `groesse`, `perspektive`, `linse`, `schaerfe`; `bewegung` bleibt eigene Gruppe, nur Video). Grund: 40 Einträge in einer Liste sind auf dem Handy nicht führbar.
2. **Neue Gruppen:** `stimmung` (Q01 führt sie getrennt von Licht und Stil), `ausschluss`, `tempo`, `dauer` (unter `format`).
3. **`verlaesslichkeit` meint den Begriff, nicht die Wirkung.** Wirkung steht nur in `modelle` (`wirkt`, `kaum`, `ungeprueft`) und ist bis Phase 4 überall `ungeprueft`. Ein offizieller Begriff mit dem Zusatz „Wirkung schwankt“ (Q01 zu Dutch-Winkel und Vertigo) bekommt `hinweis` {en, de}.
4. ~~`marke`~~ ersetzt durch `referenzen` (Punkt 7).
5. **Modellprofile als eigene Datei** `tools/avprompt/data/profile.json` (Erweiterung des Auftrags): je Profil `id`, `art` (bild/video), `reihenfolge` (Liste der Gruppen), `ausschluss` (`keiner`, `positiv`, `liste`, `ende`, `parameter`), `formatort` (`prompt`, `parameter`, `ende`), `satzform` (Absatz, Abschnitte, Stichworte), `hinweise` {en, de}, `quellen`, `geprueft` (Datum). Erste Profile: gemini-bild, openai-bild, flux, midjourney, veo, omni, runway. **Keine Modell-IDs festschreiben** (B1, B3).
6. **`quellen`-Datei** `tools/avprompt/data/quellen.json` mit den IDs aus Abschnitt A (Titel, Adresse, Art, Abrufdatum), damit das Prüfskript Quellenverweise prüfen kann.
7. **`referenzen`** [{`name`, `art`: `film`|`marke`}] je Look-Eintrag (Beschluss 3); ersetzt das Feld `marke` aus Punkt 4. Der Baustein `fragment` bleibt die beschreibende Fassung.
8. **`kuenstler`** [{`name`, `leben`}] je Kunstrichtung (Beschluss 4): Zusatznamen, nur aus D16, Hauptbegriff bleibt die Strömung.
9. **Fachbegriff als `name`, Umgangsname als eigener Eintrag mit `siehe` auf den Fachbegriff** (Beschluss 5); `erklaerung` ist Pflicht und ersetzt den Fachbegriff nie.

## F Unsicher oder braucht Test
**Recherche noch offen (Lücke, keine Unsicherheit der Quelle):**
1. Offizielle Omni-Seite (Q09) im Volltext; Kling, Stability, Midjourney-Grundlagen, Lyria; Veo-Seite des Gemini API. **Der Abruf dieser Seiten wurde in der Sitzung nicht freigegeben und ist nicht gelaufen.** Die Zeitreihen zu Kunst und Mode (D9, D11) stammen nur aus Suchauszügen, nicht aus vollen Seiten.
2. Ob Imagen auf Vertex noch läuft (B2).
3. Männermode, allgemeine Epochenbegriffe, Titel für Film-Looks (D8, D11).

**Befund unsicher oder widersprüchlich:**
4. Dutch-Winkel, Vertigo, Fisheye, Rack Focus bei Veo: Google nennt sie, schränkt die Unterstützung aber ein (Q01).
5. Brennweiten, Blenden, Filmstoffe: nach Q13 nur Aussehenshinweise. Test, ob Gemini sie ähnlich locker behandelt.
6. Prompt-Länge Veo: offiziell keine Grenze (Q01), „100 bis 200 Wörter“ nur dritt (Q28).
7. Omni: Standard Mehrfachschnitt und die drei Formeln für eine Einstellung stammen von Dritten (Q25, Q27) und einem Auszug von DeepMind (Q10); Dauergrenzen (15, 30, 40 s) widersprüchlich (Q26).
8. Markenlooks (Portra, Kodachrome, CineStill, Velvia): Q11 belegt nur Portra und 35-mm-Film für Flux; die übrigen stammen aus einer Drittquelle (Q23). Wirkung bei Gemini und OpenAI offen.
9. Ob Modelle Filmtitel, Kameraleute und Künstlernamen als Look- oder Stilhinweis umsetzen: die Quellen sagen dazu nichts. Nur per Testreihe (Phase 4) zu klären.
10. OpenAI-Seite: dieselbe Adresse trägt je nach Abruf die Namen GPT Image 2.5 und 2.6; die Modelle wechseln schnell. Profil „openai-bild“ ohne Versionsnummer führen.
11. Zeiträume der Kunstrichtungen: die Quellen weichen um 10 bis 30 Jahre ab (zum Beispiel Impressionismus 1870–1900 in Q29, 1860–1890 in Q33). Im Katalog „ca.“, die Zeitangabe ist Erklärung, kein Prompt-Baustein.

## G Stand der Fragen aus dem Auftrag
Beschlossen vom Entwickler am 01.12.2026, 04:48 (Auftrag, Abschnitt „Beschlüsse“): 1 Name AVprompt, 2 Englisch als Standard, 3 Filmtitel und Marken erlaubt (mit Beschreibung daneben), 4 keine realen Personen außer verstorbenen Künstlern, 5 Fachbegriffe plus Erklärung, 6 Google zuerst. Der Bericht setzt sie in D8, D9, D11, D16 und E um.

**Noch offen, Entscheidung des Entwicklers:**
1. **Auslegung „alt“** (Tod 1955 oder früher) und die Namensliste in D16 bestätigen oder ändern.
2. **Titelliste für Film-Looks:** erst in Phase 1 aus je einer Quelle; sag, wenn du bestimmte Titel willst.
3. **Umfang von Phase 1:** Profile gemini-bild, veo, omni zuerst (Beschluss 6), openai-bild, flux, runway, midjourney als Zugabe, weil sie belegt sind; Kling, Stability, Lyria nur auf Zuruf.
4. **Freigabe für Phase 1** (Katalog als Daten, Prüfskript, Tests) nach diesem Bericht.

## H Phase 0b: Was professionelle Prompts tatsächlich enthalten (von den Prompts her gerechnet)
Anlass: Die Kategorien in D1 bis D15 folgen dem Auftrag, nicht der Praxis. Hier das Gegenstück: Bestandteile aus den Formeln von Anbietern und Praxisleitfäden, Google zuerst. Grundlage: 18 Formeln aus Q41 bis Q56 (Auszüge, nicht die vollen Seiten).

### H1 Die Formeln im Vergleich (Reihenfolge wie in der Quelle)
| Quelle | Bestandteile |
|---|---|
| Veo 3.1, Google offiziell (Q41) | Kameraführung, Subjekt, Handlung, Kontext, Stil und Atmosphäre |
| Veo 3.1, 7 Schichten (Q46) | Kamera und Linse, Subjekt, Handlung und Physik, Umgebung, Licht, Stil und Textur, Ton |
| Veo, 7 Elemente (Q47) | Subjekt, Handlung, Kontext, Kamera, Stil, Ton, Einschränkungen |
| Veo, 6 Zutaten (Q45) | Subjekt und Handlung, visueller Stil, Kamera, Licht und Atmosphäre, Ort, technische Angaben |
| Veo, 5 Elemente (Q48) | Einstellungsart, Subjekt und Handlung, Szene, Stil und Licht, Ton |
| Nano Banana, Vorlage (Q55 u. a.) | Einstellungsart, Subjekt, Handlung, Umgebung, Licht, Stimmung, Kamera und Linse, Texturen, Seitenverhältnis |
| Nano Banana Pro, Google-Tipp (Q42) | Kamera- und Lichtdetails (Winkel, Schärfentiefe, Lichtrichtung, Farbgrading), Bearbeitungsanweisung, Format |
| Nano Banana, 9 Teile (Q54) | Subjekt, Szene, Handlung, Komposition und Kamera, Stil, Licht und Farbe, Materialdetails, Ausgabeangaben, Ausschlüsse |
| Nano Banana Pro, 7 Teile (Q56) | Person, Szene und Komposition, Kamera und Linse, Licht, Materialeigenschaften, u. a. |
| Allgemein Video, Luma (Q49) | Kamerabewegung, Subjekt, Handlung, Umgebung, Licht, Stimmung |
| Allgemein Video, Adobe (Q50) | Stil, Einstellung, Figur, Handlung, Ort, Ästhetik |
| Allgemein Video, invideo, 9 Elemente (Q46) | Kamera, Linse und Seitenverhältnis, Lichtquelle, Palette, Komposition, Atmosphäre, Stimmung, Film- oder Kameramann-Bezug, Ausschluss |

### H2 Auszählung der Bestandteile (nur über diese 18 Formeln, Näherung, Auszüge)
- **In fast allen:** Subjekt/Figur, Handlung, Kamera/Einstellung, Umgebung/Ort, Stil bzw. Stimmung. **Licht** steht in den meisten als eigener Punkt, in Googles Veo-Formel steckt es in „Stil und Atmosphäre“.
- **Bei Video mit Ton:** Ton (Dialog, Geräusche, Musik) als eigener Punkt; bei Google-Veo ausdrücklich ein Vorzug des Modells.
- **Häufig, aber nicht überall:** Linse bzw. Technikangaben (Brennweite, Blende), Farbpalette/Grading, Format, Ausschlüsse oder Einschränkungen.
- **Nur bei einzelnen:** Materialdetails (Texturen, Oberflächen), Bearbeitungsanweisung, Referenzbilder, Text im Bild, Beibehalten („what must stay unchanged“), Film- oder Kameramann-Bezug (invideo).
- **Reihenfolge:** Kamera zuerst (Google Veo offiziell, Luma, invideo) oder Subjekt zuerst (Nano-Banana-Vorlage, eine Entwickler-Anleitung); das ist **modellabhängig**, also Sache des Profils, nicht des Katalogs.
- **Warnung gegen Stimmungswörter allein** („cinematic“, „realistic“, „4K“): Figma, LinkedIn-Beitrag und Luma sagen übereinstimmend, erst die konkreten Aufnahmeangaben tragen, Stimmung kommt danach (Q49, Q52).
- **Länge:** nur dritt belegt („100 bis 200 Wörter“, Q28, Q45). Google selbst nennt keine Grenze.

### H3 Abgleich mit den Kategorien des Auftrags
| Kategorie des Auftrags | Befund |
|---|---|
| szene | In der Praxis zwei Teile: **Subjekt/Figur** (Aussehen, Kleidung, Ausdruck) und **Handlung**. Beides fehlt als eigene Gruppe, ist aber der Kern jedes Prompts. |
| kamera (Einstellung, Perspektive, Linse) | Bestätigt, in allen Formeln. |
| bewegung | Bestätigt, nur Video. |
| licht | Bestätigt. |
| tageszeit, wetter | Gehört zu **Umgebung/Atmosphäre**, nicht in eine eigene Säule. |
| farbwirkung | Bestätigt als Palette/Grading (invideo, Google-Tipp Q42). |
| stil, medium | Bestätigt. |
| mode, epoche | **Keine eigene Säule in den Formeln.** Sie erscheinen als Beschreibung von Subjekt und Ort. Für den Katalog sinnvoll als Unterpunkt von Subjekt (Kleidung) und Ort (Zeit). |
| format | Bestätigt, bei Google im Prompt selbst (B1). |
| ton | Bestätigt, nur Video. |
| ausschluss | Bestätigt (invideo, Q47, Q54), je Modell andere Form. |
| fehlt | **Subjekt/Figur, Handlung, Materialdetails, Beibehalten, Text im Bild, Referenzbild, Bearbeitungsanweisung** |

### H4 Folgen für den Katalog (Vorschlag, für Phase 1 nach Freigabe)
1. **Säulen als Gerüst:** Subjekt, Handlung, Ort/Umgebung, Kamera, Licht, Farbe, Stil, Ton (nur Video), Format, Ausschluss. Mode und Epoche wandern unter Subjekt bzw. Ort, Tageszeit und Wetter unter Ort und Licht. Bewegung bleibt Teil von Kamera.
2. Neu als Eingabefelder (frei oder aus kurzer Liste): **Subjekt (Wer/Was, Aussehen, Kleidung, Ausdruck)** und **Handlung (ein Verb, eine Aktion)**. Das ist der Teil, den Modelle nicht aus Katalogbegriffen erraten.
3. Neu als Option: **Beibehalten** (bei Bearbeitung/Folgebildern), **Text im Bild**, **Referenzbild** (nur Hinweis auf Modellfähigkeit, kein Upload in AVprompt).
4. Pro **Modellprofil** nur die Reihenfolge der Säulen und die Form (Fließtext, Liste, Parameter am Ende); die Säulen selbst bleiben für alle gleich.
5. Die Begriffslisten aus D1 bis D15 bleiben gültig, ordnen sich aber unter diese Säulen.

### H5 Grenzen dieser Runde
- Alle 18 Formeln aus Auszügen. Die Google-Cloud-Seiten (Q41, Q44) und die DeepMind-Seite (Q43) sind nur im Kopf gelesen; **Phase 0b, zweiter Teil: volle Seiten nachlesen**, sobald der Abruf freigegeben ist.
- Eine Auszählung ist keine Wirkungsmessung. Welche Säule das Ergebnis am stärksten verbessert, zeigt nur ein Test (Phase 4).
- Nicht ausgewertet: Midjourney-, Flux-, OpenAI- und Runway-Formeln in dieser Runde (stehen aus B5 bis B8); Kling, Stability, Lyria.
