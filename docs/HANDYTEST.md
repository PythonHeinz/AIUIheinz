# Prüfliste für das Handy (Pixel 9 Pro)

Alles, was im Container nur simuliert getestet ist (Playwright, simulierte Server), muss einmal auf dem Gerät gesehen werden. Nach jedem Eintrag: Datum und Commit (`git log -1`) notieren. Vorbereitung: `git pull`, `bash start.sh`, Oberfläche http://localhost:3000; für LiteRT-LM `litert-lm serve --cors-origin http://localhost:3000`.

Format: `[ ] Prüfpunkt – Datum, Commit`

## Allgemein (jede Seite)

- [x] Start der installierten App (Startbildschirm-Symbol): Seite erscheint, keine weiße Fläche – bestätigt 19.11.2026 (Entwickler)
- [ ] Start im Browser-Tab, danach hartes Neuladen: gleiche Ansicht, Einstellungen bleiben
- [x] Nach Neustart von Termux und Browser: Einstellungen und Unterhaltungen sind noch da – bestätigt 19.11.2026 (Entwickler)
- [ ] Flugmodus (ohne „Online erlauben“): Seite lädt und arbeitet, keine Fehlermeldung zu Netz
- [x] Hell, Dunkel, Automatisch: Farben lesbar, kein weißer Blitz beim Laden – bestätigt 19.11.2026 (Entwickler)
- [x] Aktualisieren-Knopf: meldet Stand, lädt nach Update neu – bestätigt 19.11.2026 (Entwickler)
- [x] Tastatur: Eingabefeld bleibt sichtbar, Leiste springt nicht – bestätigt 19.11.2026 (Entwickler)

## Hub

- [x] Kacheln erreichbar, jede öffnet ihre Seite und führt zurück – bestätigt 19.11.2026 (Entwickler)
- [ ] Kopfzeile (Logo, Titel, Sprache EN/DE) auf allen Seiten gleich

## Chat (chat.html)

- [ ] Modell wählen, Modellblatt öffnet und schließt (Tippen daneben)
- [ ] Nachricht senden: erste Antwort nach 4–6 s, Text läuft, Cursor blinkt
- [ ] Abbrechen während der Antwort: Text bleibt, Eingabe frei
- [x] Antwort mit Überschrift, Liste, Tabelle und Codeblock (z. B. „Gib mir eine Tabelle und ein Python-Beispiel“): Darstellung lesbar, Kopierknopf am Codeblock kopiert nur den Code – bestätigt 19.11.2026 (Entwickler)
- [ ] Streamen bleibt flüssig (neu seit Phase 2: reicheres Markdown je Token)
- [ ] Unterhaltungsliste: keine drei Punkte; Tipp auf Titel oder Zeile darunter lädt, Tipp auf den zarten Kreis rechts zeigt/versteckt die fünf Symbol-Pillen (so breit wie der Eintrag); angepinnt = Punktbalken links, Dashboard-Modus = Farbbalken; langes Drücken wählt mehrere (Löschen, X)
- [ ] Unterhaltung laden nach Neustart: Verlauf vollständig
- [x] Sprache EN/DE umschalten: alle Texte wechseln – bestätigt 19.11.2026 (Entwickler)

## Dashboard (dashboard.html)

- [x] Engine Ollama: Modell laden, Antwort, Kennzahlen (Token/s, Zeit bis zur ersten Antwort) – bestätigt 19.11.2026 (Entwickler)
- [x] Engine LiteRT-LM: dasselbe – bestätigt 19.11.2026 (Entwickler)
- [ ] Regler (Temperatur, Kontext, Threads): Wert bleibt nach Neustart, „Standard“-Haken schaltet um
- [ ] Chatmenü: Gruppen und Geltungsbereich lesbar, Tippen daneben schließt
- [ ] Unterhaltungsliste: Suche, Alle/Modus, langes Drücken (Mehrfachauswahl), Moduspunkt
- [ ] Antwort: Kopieren, Herunterladen, Vorlesen, Testprotokoll
- [x] Serie starten, stoppen, nach Neuladen fortsetzen – bestätigt 19.11.2026 (Entwickler)
- [ ] Modellblatt (von rechts): Filter, Laden-Knopf

## Tool-Seiten

- [ ] Tabelle (sheet.html): Einfügen aus Zwischenablage, Export
- [ ] Vitals (vitals.html): Werte erscheinen
- [ ] Bild/Text auslesen und Zwischenablage (scan), Filter, Studio, Models, Setup: jeweils öffnen und eine Grundaktion ausführen

## Nur auf dem Gerät prüfbar (nie im Container)

Echte Modellantworten, Geschwindigkeit, Speicherdruck, Akku, Wake-Lock bei Serien, Zwischenablage-Rechte, Installation als App, Verhalten bei Hintergrund und Rückkehr.

## Dashboard: Personenleiste, Prompt, Ton (Strang Personen, 13.11.2026)

Du brauchst nichts vorher zu wissen. Jeder Schritt sagt, was du tippst und was du sehen sollst. Regel: Orange LED = „hier ist etwas anders als die Vorgabe“.

**A. Start**
- [ ] App öffnen. Sieh die Leiste: sechs Knöpfe. Heinz ist in seiner Farbe gefüllt (gewählt) und hat eine helle Fläche dahinter. Keine orange LED irgendwo.

**B. Person wechseln**
- [ ] Tippe Wilson. Wilson ist in seiner Farbe gefüllt, Heinz nicht mehr, hat aber weiter die helle Fläche. Noch keine LED im Knopf.

**C. Ton ändern und zurücksetzen**
- [ ] Menü öffnen (Burger), Reiter „Ton“. Schiebe Temperatur irgendwohin. Erwartung: orange LED am Reiter „Ton“ und eine orange LED unten in der Mitte des Knopfes Wilson (auch sichtbar, wenn du das Menü schließt); der Reiter „Prompt“ hat keine LED.
- [ ] Tippe „Reset“ unter den Reglern. Erwartung: Regler springen zurück, beide LEDs und die LED im Knopf aus.

**D. Prompt ändern und zurücksetzen**
- [ ] Reiter „Prompt“, tippe ans Ende des Textes „xx“. Erwartung: orange LED am Reiter „Prompt“ und LED unten im Knopf Wilson; Reiter „Ton“ ohne LED.
- [ ] Tippe „Reset“ unter dem Prompt. Erwartung: „xx“ ist weg, Wilson-Prompt steht wieder da, beide LEDs und die LED im Knopf aus.

**E. Beides ändern, mit einem Tipp zurück**
- [ ] Ändere Prompt („xx“) und Temperatur. Beide Reiter-LEDs leuchten und die LED im Knopf Wilson.
- [ ] Tippe im Menü zu, dann nochmal auf den leuchtenden Knopf Wilson. Erwartung: beide Änderungen weg, alle LEDs und die LED im Knopf aus.

**F. Person wechseln mit Änderungen**
- [ ] Wilson, Prompt „xx“. Tippe Heinz. Erwartung: Heinz-Prompt, „xx“ ist weg (ohne Rückfrage), keine LED.

**G. Nativ**
- [ ] Tippe Nativ. Reiter „Prompt“ ist leer, bei „Ton“ stehen die Werte des Modells (oder „–“). Stelle eine Frage: Antwort kommt ohne Persönlichkeit. Schiebe einen Regler: LED am Reiter „Ton“ und LED im Knopf Nativ; Reset: aus.

**H. Laufzeit bleibt**
- [ ] Reiter „Ton“, ganz unten steht „Laufzeit (gilt für jede Person)“ mit Kontextfenster und Threads. Stelle Kontextfenster auf 4096. Wechsle Wilson, Nativ, Heinz: der Wert bleibt 4096.

**I. Namen**
- [ ] Das Feld über dem Eingabefeld heißt „Quelltext“ (Audit: Pflicht). Das Wort „Kontext“ steht nirgends allein.

**J. Ansicht**
- [ ] Bei Hell und Dunkel, EN und DE: Leiste überlappt nicht, LEDs gut sichtbar.
- [ ] Nur LiteRT-LM: Schritt B und G wiederholen (B2 offen).

**K. Laufzeit**
- [ ] Menü, „Laufzeit“: schiebe das Kontextfenster auf 4096. Erwartung: orange LED an der Überschrift „Laufzeit“, der Personenknopf bekommt keine LED. „Reset“ in diesem Abschnitt: zurück auf 8192, LED aus.

**L. Letzter Stand**
- [ ] Wilson, Prompt „xx“ und Temperatur ändern. Tippe Heinz, dann wieder Wilson: Vorgabe ist da, keine LED.
- [ ] Menü, „Letzten Stand laden“ tippen: „xx“ und die Temperatur sind zurück, LEDs leuchten. Bei Audit ist der Knopf ausgegraut (dort wurde nichts geändert).
- [ ] App schließen, neu öffnen, Wilson wählen: „Letzten Stand laden“ ist weiter möglich.

**M. Konfigurationen** (Entwickler: bestanden, 13.11.2026)
- [ ] Dashboard, Menü, Abschnitt „Konfiguration“: Stelle Person, Prompt, Ton ein. Schreibe einen Namen („Meine erste“) und tippe „Speichern“. Erwartung: Hinweis „Als … gespeichert“, die Konfiguration steht in der Auswahl daneben.
- [ ] Ändere etwas (andere Person). Wähle die Konfiguration, tippe „Laden“. Erwartung: Person, Prompt, Ton und Kontextfenster wie beim Speichern, LEDs leuchten, wenn sie von der Vorgabe abweichen.
- [ ] Startseite, Bereich „Einrichten“: neue Kachel „Konfigurationen“. Öffnen: deine Konfiguration steht mit Modell, Engine und Person da.
- [ ] Tippe „Im Chat verwenden“ (geht auch im Dashboard-Menü unter der Auswahl; der Knopf zeigt dann „Im Chat“), dann Chat öffnen: Er startet mit dem Modell der Konfiguration und antwortet mit deinem Prompt und Ton. Zurück, nochmal tippen: der Chat nutzt wieder seine eigenen Einstellungen.
- [ ] Umbenennen (Namen im Feld ändern), „Exportieren“ (Datei mit dem Modellnamen), „Aus Datei importieren“ (neuer Eintrag), „Löschen“ (zweiter Tipp nötig).

## Strang Konfiguration, Stufen (a) und (b) (13.11.2026; nur simuliert getestet)
Vorbereitung: `git pull`, `bash start.sh`; LiteRT-LM bei Bedarf neu starten: `litert-lm serve --cors-origin http://localhost:3000`. Danach Version im Dashboard-Menü prüfen.

**N. Zuordnung Modell → Konfiguration (Dashboard)**
- [x] Dashboard: Modell `gemma2:2b` (oder ein anderes), Person Wilson, Kontextfenster verkleinern, Temperatur ändern. Menü, Konfiguration: Name „Test A“, Speichern, dann „Dem Modell zuordnen“. Erwartung: Knopf zeigt „Dem Modell zugeordnet (tippen zum Lösen)“; der Knopf „Im Chat verwenden“ bleibt unberührt. – bestätigt 19.11.2026 (Entwickler)
- [x] App komplett beenden und neu öffnen. Erwartung: Das Dashboard startet, das Modell lädt, danach schaltet es auf Wilson, Prompt, Ton und Kontextfenster der Konfiguration; ein Band nennt „… mit … geladen. Laufzeit gesetzt: Kontext …, Threads …“. Eine offene Unterhaltung einer anderen Person landet in der Liste (wie bisher). – bestätigt 19.11.2026 (Entwickler)
- [x] Anderes Modell ohne Zuordnung wählen. Erwartung: Kontextfenster geht auf den Standard (8192) zurück. Zurück auf das erste Modell: Konfiguration lädt wieder mit. – bestätigt 19.11.2026 (Entwickler)
- [x] Zuordnung lösen (zweiter Tipp), App neu starten. Erwartung: Dashboard startet auf Heinz mit dem Standard des Modells. – bestätigt 19.11.2026 (Entwickler)

**O. Chat als eigenes Tool**
- [x] Chat öffnen, Modellblatt (Tipp aufs Modell oben): Erwartung nur Anzeige (Konfiguration, Engine, Modell, Person, Prompt lesbar nicht änderbar, Ton, Laufzeit „Teil der Konfiguration“ (Threads 2, Kontext 4096), Status, „Zuletzt gesendet“, Link „Konfigurationen verwalten“). Keine Engine-Leiste, keine Modellliste, kein Schalter „Online erlauben“, kein „Auf Standard zurücksetzen“. – bestätigt 19.11.2026 (Entwickler)
- [x] Dashboard auf ein Ollama-Modell stellen, Chat mit einer LiteRT-LM-Konfiguration zuweisen (Dashboard-Menü „Im Chat verwenden“) und öffnen. Erwartung: Der Chat fragt LiteRT-LM an (nicht Ollama), Modell in der Kopfzeile ist das der Konfiguration. **Offen am Gerät:** ob LiteRT-LM das Modell beim Öffnen vorladen kann; bisher lädt es beim ersten Senden (Ring dann blau). Bitte beobachten, wie lange die erste Antwort braucht. – bestätigt 19.11.2026 (Entwickler)
- [x] LiteRT-LM absichtlich nicht starten, Chat mit LiteRT-Konfiguration öffnen. Erwartung: roter Ring und Hinweis „Die Engine … ist nicht erreichbar“, Senden ergibt eine Fehlermeldung, **nie** eine Antwort von Ollama. – bestätigt 19.11.2026 (Entwickler)
- [x] Zuweisung lösen (Dashboard-Menü, zweiter Tipp). Erwartung: Chat nutzt seine Standardkonfiguration (Markdown-Prompt, Ton 0,6/0,9/40, Threads 2, Kontext 4096, Qwen oder das früher gewählte Modell). – bestätigt 19.11.2026 (Entwickler)
- [x] Standardkonfiguration (Zuweisung lösen, in der Entwicklerkonsole `localStorage.removeItem('heinz_chat_default')`, Seite neu laden): Der Chat startet ohne Modellwahl mit `qwen2.5:3b`, Ton 0,6/0,9/40, Threads 2, Kontext 4096 (Modellblatt). Prüfen: Antworten kommen in sauberem Markdown (Liste, Tabelle, Code), er verweigert nicht ohne Grund und sagt offen, wenn er etwas nicht weiß; Tempo etwa wie im Tempo-Test (2 Threads). – bestätigt 19.11.2026 (Entwickler)
- [x] Dashboard, Menü Konfiguration: eine LiteRT-LM-Konfiguration laden, während Ollama aktiv ist. Erwartung: Das Dashboard wechselt auf LiteRT-LM, wählt das Modell, Hinweis „Engine auf … gewechselt“. – bestätigt 19.11.2026 (Entwickler)
- [x] **B2-Probe (LiteRT-LM):** `litert-lm serve --cors-origin http://localhost:3000` neu starten. Dashboard, Person Audit, Quelltext senden (Modell `gemma4-e2b`). Dann Chat mit einer Nativ-Konfiguration auf `gemma4-e2b` (im Dashboard Person Nativ, Konfiguration speichern, „Im Chat verwenden“) und „Hallo“ senden. Erwartung: antwortet normal, nicht im Wortlaut des Audit-Prompts. Der Chat sendet bei Nativ keine System-Nachricht (simuliert geprüft). Zeigt der Server trotzdem die alte Anweisung, melden: dann muss der Chat bei LiteRT-LM einen leeren Systemprompt ausdrücklich senden. – bestätigt 19.11.2026 (Entwickler)
- [x] Wechsel Dashboard (Modell A) → Chat (Modell B) → Dashboard: Ollama lädt jeweils neu (erwartet, kein Fehler); keine Fehlermeldung, die Antworten kommen. – bestätigt 19.11.2026 (Entwickler)

## Strang Konfiguration, Stufen (c) und (d) (13.11.2026; nur simuliert getestet)
Vorbereitung: `git pull`, `bash start.sh`.

**P. Mauer Offline/Online**
- [ ] Dashboard, Menü Konfiguration: eine Konfiguration mit Online-Engine (zum Beispiel Google AI Studio mit gespeichertem Schlüssel) speichern und dem Chat zuweisen. „Online erlauben“ bleibt aus. Chat öffnen. Erwartung: Rückfrage „Diese Konfiguration nutzt einen Cloud-Dienst. Online für diese Sitzung zulassen?“, Senden ist gesperrt.
- [ ] „Nicht jetzt“: roter Ring und Hinweis, es geht nichts raus. „Für diese Sitzung zulassen“ (nach Neuladen): Ring wird blau, Antwort kommt.
- [ ] Chat schließen und neu öffnen (App im Hintergrund, nicht beendet): keine neue Rückfrage. Danach Dashboard öffnen: der globale Haken „Online erlauben“ ist weiter aus.
- [ ] Lokale Konfiguration zuweisen: nie eine Rückfrage.

**Q. Hub-Kachel „Konfigurationen“**
- [x] Erste Karte ist die Standardkonfiguration („eingebaut, nicht löschbar“, ohne Löschen). Ohne Zuweisung trägt sie die Markierung „Chat“, mit Zuweisung die zugewiesene Karte. – bestätigt 19.11.2026 (Entwickler)
- [x] „Jetzt parametrieren“ an einer eigenen Konfiguration: Dashboard öffnet sich mit Person, Prompt, Ton, Kontext und Threads dieser Konfiguration (Hinweisband). Bei einer Konfiguration einer anderen Engine wechselt das Dashboard die Engine. – bestätigt 19.11.2026 (Entwickler)
- [x] „Jetzt parametrieren“ an der Standardkonfiguration: Qwen-Werte (0,6 / 0,9 / 40, Kontext 4096, Threads 2) im Dashboard; ändern, unter neuem Namen speichern, im Chat verwenden. – bestätigt 19.11.2026 (Entwickler)
- [x] Hub, Knopf „Modelfile“ an der Standardkonfiguration: Datei lädt, enthält FROM, PARAMETER und SYSTEM. Optional in Termux: `ollama create heinz-test -f <Datei>`; danach `ollama rm heinz-test`. – bestätigt 19.11.2026 (Entwickler)

## Strang Design, MVP-Abschluss (17.11.2026; am Handy bestätigt vom Entwickler, 12:16: Start mit `heinz`, LED-Verhalten, Cursorfarbe, Modellblatt, Hub-Marken ohne Fehler; offen: Standard 2 Threads im Browsertab, Konfiguration einer anderen Person laden)
Vorbereitung: `heinz` in Termux (Alias aus der README: `git pull`, Ollama, LiteRT-LM und Server starten).

**R. Start und Standard**
- [x] Nach Beenden von Termux: ein Befehl (`heinz` oder `cd ~/AIUIheinz && bash start.sh`) startet Ollama, LiteRT-LM und die Seite; das Dashboard zeigt beide Engines erreichbar. (Am Handy bestätigt 17.11.2026: LiteRT-LM lief, nachdem der Port frei war.)
- [x] Im Browsertab (nicht der App) zeigt ein Modell ohne gespeicherte Werte 2 Threads. – bestätigt 19.11.2026 (Entwickler)
- [x] Konfiguration einer anderen Person laden: Person wechselt, die laufende Unterhaltung bleibt. – bestätigt 19.11.2026 (Entwickler)

**S. Personenleiste: Änderungs-LED** (am Handy bestätigt 17.11.2026)
- [x] Schlitz in dunkler Mulde unter jedem Namen; voll an bei geänderter Person, gedimmt bernsteinfarben bei einer mit Änderung verlassenen Person.
- [x] Zurück zur Person: Änderung kommt von selbst wieder. Tipp auf die aktive Person setzt zurück, danach beim Wechsel keine LED bei ihr.
- [x] Heller und dunkler Modus: Schlitz an und gedimmt gut erkennbar.

**T. Eingabefelder, Modellblatt, Hub**
- [x] Schreibcursor hat die Farbe der Person (Dashboard) beziehungsweise der Seite (Chat), hell und dunkel sichtbar.
- [x] Dashboard, Modellblatt (Engine ohne Modellliste): Label „Model name“ / „Modellname“, Hinweis steht als Platzhalter im Feld.
- [x] Chat, Modellname oben antippen: Tabelle der Fakten, nichts sieht bedienbar aus, Prompt ohne Ziehgriff, „Konfigurationen verwalten“ oben sichtbar.
- [x] Hub: Filter, Scan, Studio mit Marke „geplant“; Data Lab und Vitals mit „alt“; Sheet mit „Test“; beide Reiter, EN und DE.

## Strang convert2 (17.11.2026; nur im Container simuliert getestet, Playwright mit 426 × 803 und 426 × 400)

Vorher: `git pull`, `bash start.sh`, Seite `http://localhost:3000/tools/convert2/index.html` (Hub, Reiter Werkzeuge, Kachel Convert2).

**U. Convert2**
- [ ] Textdatei laden (Knopf „Datei“): Inhalt erscheint, Erkennung zeigt die Art (Markdown, CSV, JSON, HTML).
- [ ] Aus einer Webseite oder Tabelle kopieren und im Eingabefeld einfügen: Formatierung wird zu Markdown (Haken „Formatierung beim Einfügen bereinigen“ an), mit Haken aus bleibt der reine Text. Knopf „Einfügen“ fragt die Zwischenablage ab (Berechtigung des Browsers).
- [ ] Tabelle als Markdown eingeben, Format TSV wählen, „Kopieren“, in Google Sheets einfügen: Zellen landen in Spalten.
- [ ] Format EPUB wählen, „Herunterladen“, Datei im echten Reader des Handys öffnen (Google Play Books oder anderer): Titel, Inhaltsverzeichnis, Kapitel und Bilder prüfen. Nicht mit `epubcheck` geprüft.
- [ ] „Lesen“: Vollbild-Leser, Inhaltsverzeichnis, vor/zurück, Schrift größer/kleiner. Flugmodus an: weiter alles nutzbar.
- [ ] „Drucken / PDF“: Druckdialog des Handys, Ziel „Als PDF speichern“; nur das Blatt erscheint, keine Bedienelemente; Umbruch bei Tabellen und Überschriften.
- [ ] Großes Dokument (rund 1 MB Text): Tippen bleibt flüssig, Umwandlung ohne Absturz; Entwurf bleibt nach Neuladen erhalten.
- [ ] Hell, dunkel, EN und DE; kein waagerechtes Scrollen.
- [ ] Flugmodus: Seite, EPUB-Erzeugung, Lesen und Drucken ohne Netz (keine Bibliothek aus dem Netz nötig).

## Strang docHeinz, Phase 2c (18.11.2026; nur im Container simuliert getestet, echtes Modell nicht geprüft)

Vorher: `git pull`, `bash start.sh`, docHeinz neu laden. Im Dashboard ein lokales Modell wählen (Ollama läuft in Termux). Ein längeres Buch bereithalten.

**Y. docHeinz Markierungsleiste**
- [ ] Wort lang drücken und markieren: oben am Bildschirm erscheint die Leiste „Suchen, Erklären, Zusammenfassen“ (steht die Markierung selbst ganz oben, sitzt sie unten über dem Chrome-Suchfeld); sie stört weder das Android-Menü noch die Griffe. Tippen im Text blendet sie wieder aus.
- [ ] Suchen: Trefferliste mit Kapitel und Umgebung; Tipp auf einen Treffer springt auf die Seite, die Stelle ist gelb hervorgehoben; nächstes Umblättern löscht die Hervorhebung. Längere Markierung (über 80 Zeichen): „Suchen“ fehlt.
- [ ] Erklären eines Wortes und eines Satzes: Antwort läuft wörtlich ein, Stopp bricht ab, Kopieren legt sie in die Zwischenablage. Bei kaltem Modell dauert der erste Text; wie lange?
- [ ] Zusammenfassen eines längeren Absatzes: Qualität des kleinen Modells bewerten.
- [ ] „Weiter fragen“ unter der Antwort: Fenster „Analyse“ im Vollbild mit der Markierung oben; Frage tippen und senden (Enter sendet, Umschalt+Enter neue Zeile), Antwort läuft ein, Stopp bricht ab; Kopieren je Antwort; Tastatur verdeckt das Eingabefeld nicht.
- [ ] Schalter „Mit Seitentext“: Antworten beziehen sich spürbar auf die Seite; Zurück-Taste des Handys schließt zuerst das Fenster, dann erst bleibt das Buch an derselben Stelle.
- [ ] Ohne gewähltes Modell oder mit ausgeschalteter Engine: klarer Hinweis, nichts bleibt hängen.
- [ ] Cloud-Modell wählen: ohne „Online erlauben“ Hinweis und keine Anfrage; mit „Online erlauben“ steht „geht an …“, danach die Antwort.
- [ ] Wechsel zwischen docHeinz und Dashboard: Modell bleibt im Speicher (`ollama ps`, gleiche ID).

## Strang docHeinz, Phase 2b (18.11.2026; nur im Container simuliert getestet)

Vorher: `git pull`, `bash start.sh`, docHeinz neu laden. Ein EPUB mit Titelbild, eines ohne und eine Markdown-Datei bereithalten.

**X. docHeinz Titelbild**
- [ ] Neues EPUB mit Titelbild hinzufügen: in der Bibliothek erscheint das Bild als kleine Vorschau.
- [ ] Bücher, die schon vorher in der Bibliothek waren (Phase 1): Vorschau erscheint nach einmaligem Neuladen von selbst.
- [ ] Buch öffnen (noch nicht gelesen): erste Seite ist das Titelbild, Tippen rechts blättert zum Text, auf Text-Seite 1 führt Tippen links zurück zur Titelseite. Steuerung oben funktioniert auch dort.
- [ ] Buch ohne Bild (Markdown, Text, EPUB ohne Cover): Titelseite zeigt Titel und Autor, in Bibliothek bleibt der Buchstabe.
- [ ] Ein begonnenes Buch öffnet direkt an der Lesestelle, nicht auf der Titelseite.
- [ ] Bild sieht in Hell, Sepia, Dunkel und Schwarz sauber aus, ragt nicht über den Rand; Hochformat und Querformat probieren.
- [ ] Speicherzeile unten: Wert wächst pro Buch nur um das Buch (Bild nur Zehntel-MB).

## Strang docHeinz, Phase 2a (18.11.2026; nur im Container simuliert getestet)

Vorher: `git pull`, `bash start.sh`; docHeinz neu laden (ggf. Cache der App leeren). Ein EPUB und eine lange Markdown-Datei bereithalten.

**W. docHeinz Lesen**
- [ ] Buch öffnen: Seiten statt Scrollbalken, keine Kopfzeile, Text füllt den Schirm.
- [ ] Tippen rechts neben der Mitte: nächste Seite; links: zurück; Mitte: nichts. Über das Kapitelende hinaus geht es ins nächste Kapitel, zurück an dessen letzte Seite.
- [ ] Tippen oben: Steuerung erscheint (Zurück, Inhalt links oben, Einstellungen, Seite x von n, Balken); Text verschiebt sich nicht; nächster Tipp schließt sie, ohne zu blättern.
- [ ] Langes Drücken auf ein Wort: Markierung (das Menü des Handys; eigenes Menü kommt in 2c); beim Markieren wird nicht geblättert.
- [ ] Einstellungen: Schriftgröße ändert die Seitenzahl, die Lesestelle bleibt ungefähr; 7 Schriften probieren, Themen Hell, Sepia, Dunkel, Schwarz: Lesbarkeit auf dunklem Schirm bewerten.
- [ ] Umblätterknöpfe einschalten: erscheinen unten links/rechts und blättern; ausschalten: weg. Einstellung bleibt nach Neustart.
- [ ] Seite drehen (quer) und App wechseln: Lesestelle bleibt; Zurück-Taste schließt das Buch; Bibliothek zeigt den Prozentwert.
- [ ] Bilder und breite Tabellen: nichts ragt über die Seite oder wird abgeschnitten.

## Strang docHeinz, Phase 1 (17.11.2026; nur im Container simuliert getestet, Playwright mit 426 × 803 und 426 × 400)

Vorher: `git pull`, `bash start.sh`, Hub, Reiter Werkzeuge, Kachel docHeinz. Testdateien bereithalten: ein EPUB (klein und eines mit mehreren MB samt Bildern), eine Markdown-, eine Text- und eine HTML-Datei, eine PDF-Datei.

**V. docHeinz**
- [ ] „Bücher hinzufügen“: Dateidialog des Handys, mehrere Dateien auf einmal wählen; Meldung „n hinzugefügt“, jedes Buch erscheint mit Titel, Autor, Format, Größe.
- [ ] PDF wählen: klare Meldung „PDF wird noch nicht unterstützt“, keine leere Seite. Dieselbe Datei zweimal: Meldung „schon in der Bibliothek“.
- [ ] EPUB öffnen: Text, Bilder, Überschriften; Inhalt (Menü oben) springt zum Kapitel; Verweis im Text springt, Link nach außen tut nichts.
- [ ] Schrift mit dem Regler größer und kleiner (stufenlos), Themen Auto, Hell, Sepia, Dunkel, Schwarz; nach Neuladen gilt dieselbe Einstellung.
- [ ] Lesen, zurück zur Bibliothek (Pfeil und Zurück-Taste des Handys): Prozentzahl und Balken am Buch; erneut öffnen: der Text steht an derselben Stelle.
- [ ] Hintergrund und Rückkehr: Buch öffnen, in eine andere App wechseln, zurückkehren; Lesestelle und Fortschritt sind erhalten. App beenden und neu starten: ebenso.
- [ ] Große Datei (mehrere MB EPUB mit Bildern): Hinzufügen und Öffnen ohne Absturz, Scrollen bleibt flüssig.
- [ ] Löschen: Papierkorb, Rückfrage, danach ist das Buch weg und der Speicherwert unten sinkt.
- [ ] Suche und Sortierung in der Bibliothek (ab 2 Büchern sichtbar).
- [ ] Speicherdruck: Zeile „Speicher: … belegt“ unten; bei fast vollem Gerät erscheint die Warnung, ein zu großes Buch meldet „nicht genug Speicher“ statt still zu scheitern.
- [ ] Hell, dunkel, EN und DE; kein waagerechtes Scrollen; Flugmodus: alles nutzbar, kein Netz nötig.

## Y. Update-Knopf im Hub (18.11.2026, Strang AIUIheinz-Update, Aufgabe 1) – **am Handy bestätigt 19.11.2026 (Entwickler)**
1. `git pull`, `bash start.sh`, App neu öffnen. Im Hub unten steht der Knopf UPDATE und darunter das LCD mit `v… · Commit · Datum`; beides bleibt beim Scrollen am unteren Rand.
2. Tipp auf UPDATE ohne neuen Stand: LCD zeigt kurz PRÜFE GITHUB, dann AKTUELL (grün), nach 5 s wieder die Version.
3. Nach einem Push auf GitHub: Tipp auf UPDATE zeigt AKTUALISIERT und lädt den Hub neu; die Version im LCD ist neu.
4. Ohne Netz: LCD zeigt FEHLER (rot) und eine Zeile mit der Meldung, danach wieder die Version. Der Knopf im Dashboard (Menü Update) geht weiter wie vorher.
5. EN/DE-Umschalter: Texte unter dem LCD wechseln mit.


### Y2. docHeinz: Leiste, Platz unten, Modellwahl (19.11.2026) – **am Handy bestätigt 19.11.2026 (Entwickler)**
1. Reader öffnen, Einstellungen (oben tippen, Zahnrad): unter „KI-Modell für Erklären/Analyse“ ein Modell antippen (am besten 3B oder größer); „Verwendet: …“ erscheint.
2. Text markieren: Leiste erscheint unten über dem Chrome-Suchfeld (oder oben, wenn die Markierung unten liegt). Überdeckt das Android-Menü sie?
3. Erklären antippen: Blatt und „Weiter fragen“-Eingabe müssen über dem Chrome-Streifen liegen; sonst „Platz lassen“ prüfen.
4. Antwortqualität mit dem gewählten Modell beurteilen (nur das Handy zeigt das echte Verhalten).

### Y3. docHeinz: eigene Auswahl (19.11.2026) – **am Handy bestätigt 19.11.2026 (Entwickler)**
1. Reader öffnen, Finger auf ein Wort halten (ca. ½ s): Wort wird markiert, zwei Griffe erscheinen, kurze Vibration. Kein Android-Menü, kein Chrome-Suchfeld.
2. Finger gehalten weiterziehen oder Griffe ziehen: Markierung wächst; die Seite darf sich nicht verschieben.
3. Leiste: Suchen, Erklären, Zusammenfassen, Kopieren; sitzt über der Markierung, unter ihr bei Text ganz oben.
4. Einmal tippen hebt die Markierung auf, ohne zu blättern. Blättern per Zonen und Tippen oben wie bisher.
5. Kopieren: Text in ein anderes Feld einfügen. Wirkt Zoomen per Zwei-Finger-Geste nicht mehr? (touch-action: none, gewollt.)

### Y4. docHeinz: Satzspiegel (19.11.2026) – **am Handy bestätigt 19.11.2026 (Entwickler)**
1. Reader, Zahnrad: oben Umschalter „Alle Bücher / Nur dieses Buch“; Gruppen Abstände, Ränder und Breite, Text und Umbruch, Spalten, Farben, Profile aufklappen. Der Text über dem Blatt folgt live.
2. Zeilenabstand, Rand, Blocksatz, Silbentrennung ausprobieren; Zwei Spalten bei quer gehaltenem Handy.
3. Eigene Farben: Wirkt Thema „Eigene“, bleibt der Text lesbar? Helligkeit testen.
4. Profil speichern, etwas ändern, Profil anwenden. „Nur dieses Buch“: andere Bücher bleiben unverändert; „Zurücksetzen“ im Buch-Modus löscht nur die Überschreibung.
5. Zurück-Pfeil/-Geste: schließt zuerst das Blatt, dann erst das Buch.

## Y5 docHeinz: Vorab-Frage und Einstellungsmenü – **am Handy bestätigt 19.11.2026 (Entwickler)**
1. Text lang drücken: Leiste vollständig sichtbar (Search, Explain, Summarize, Copy).
2. Explain tippen: Fragefeld erscheint; leer senden = Antwort wie bisher; mit Frage = Antwort auf die Frage. Schalter „Vorab eine Frage stellen" aus = sofort Antwort.
3. Einstellungen: Formatierung / KI-Funktionen, Untermenüs öffnen per Tipp, Zurück-Pfeil geht eine Ebene zurück, Buch bleibt sichtbar (Live-Vorschau).

## Z. Filter (20.11.2026) – nur simuliert getestet, Handytest steht aus – zurückgestellt 30.11.2026 (Entwickler: Filter wird derzeit nicht weiterverfolgt)
Vorbereitung: `git pull`, `bash start.sh`, Ollama mit `qwen2.5:3b` und `gemma2:2b`; optional `litert-lm serve --cors-origin http://localhost:3000`.
1. Hub, Werkzeuge, Filter öffnen. „Beispiel“ tippen: 12 Einträge; Regel „Stimmung“; Auswerten. Tempo je Eintrag notieren (Sekunden), Ergebnis mit eigenem Urteil vergleichen.
2. Datei laden (CSV mit Kopfzeile aus dem Dateimanager): Spaltenwahl, Kontrollspalte wählen, Auswerten; Trefferquote und Verwechslungstabelle ansehen.
3. Einfügen aus der Zwischenablage (Tabelle aus Sheets, Text mit Zeilen): „Einfügen“ und Einfügen ins Feld.
4. Abbrechen mitten im Lauf, „Fortsetzen“; App in den Hintergrund schicken und zurückkehren; Seite neu laden: Eingabe und Ergebnisse sind da, Fortsetzen geht.
5. Mit Gemma (`gemma2:2b`) und mit LiteRT-LM wiederholen: Bei LiteRT-LM wird das Antwortformat nicht erzwungen; zählen „unklar“-Antworten, Hinweis im Ergebnis.
6. Kacheln antippen, „Nur die gewählten Einträge zeigen“, Export CSV/TSV/JSON/Markdown, „Für Sheets kopieren“ und in Sheets einfügen (Spalten korrekt?).
7. Online: Haken „Online erlauben“ aus: nur lokale Engines in der Liste. An: Online-Engine wählbar, vor dem Lauf kommt die Rückfrage.
8. Hell/Dunkel, EN/DE, quer gehaltenes Handy.
Messwerte (Tempo je Eintrag, Trefferquote an einem Testsatz) bitte an den Strang melden; sie kommen in `docs/OLLAMA_UND_MODELLE.md`.


## Y6 docHeinz Phase 3: Markierungen, Notizen, Export (nur simuliert getestet, 20.11.2026) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Text lang drücken, ziehen: Leiste mit Lupe, Erklären, Zusammenfassen, Markieren, Kopieren in einer Zeile.
2. „Markieren“: Stelle bekommt die zuletzt benutzte Farbe, darüber erscheint die Leiste (4 Farben, Stift, Mülleimer). Farbe wechseln, Notiz schreiben und speichern.
3. Auf markierten Text tippen: Leiste öffnet sich wieder; anderswo tippen schließt sie. Markierung bleibt nach Schriftgröße ändern, Kapitelwechsel, App neu laden.
4. Inhaltsfeld (Menü oben links): Register „Markierungen“, Tipp springt zur Stelle, Mülleimer löscht.
5. „Als Markdown exportieren“ (Datei `…-notes.md`) und „Als Markdown kopieren“; in einen Editor einfügen.
6. Erklären oder Zusammenfassen: „Als Notiz speichern“ im Blatt und im Fenster „Analyse“; Notiz erscheint mit „KI:“ in der Liste und im Export.
7. (Nachtrag Y6) Inhaltsfeld → „Markierungen & Notizen“ → „+ Notiz zu dieser Seite“: Notiz schreiben, speichern; in der Liste Tipp springt zur Seite zurück. „Nur mit Notiz“ filtert; Export enthält die Seitennotiz.

## Y7 docHeinz: Export je Buch (nur simuliert getestet, 20.11.2026) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Bibliothek: Symbol „Exportieren“ rechts neben dem Papierkorb, Formular in der Zeile (Format, ggf. Schalter für Notizen).
2. EPUB exportieren, in Google Play Books, Kobo-App oder einem anderen Reader öffnen: Titel, Kapitel, Bilder, Inhaltsverzeichnis.
3. Word (.docx): in Google Drive hochladen, mit Google Docs öffnen (Überschriften, Listen, Tabellen, Bilder).
4. Markdown und Text in einem Editor; HTML im Browser.
5. PDF: Druckdialog erscheint, „Als PDF speichern“ wählen; prüfen, ob große Bücher durchlaufen.
6. Mit angehängten Markierungen und Notizen: letzter Abschnitt vorhanden, Kapitelbezug richtig.
7. Ein großes Buch (50 MB und mehr) exportieren: Wartezeit, Speicher, kein Abbruch.

## Y8 docHeinz: PDF lesen und Originalansicht – am Handy bestätigt 20.11.2026 (Entwickler)
1. `git pull`, `bash start.sh`, docHeinz öffnen, ein PDF mit Text (Roman, Anleitung) in die Bibliothek legen.
2. Es öffnet sich im Leser: Absätze, Überschriften, Silbentrennung am Zeilenende aufgelöst, keine Seitenzahlen und Kopfzeilen im Text. Schrift, Farben, Markierungen, Notizen, Export wie bei EPUB.
3. Kapitel: bei PDFs mit Gliederung nach Gliederung, sonst je 10 Seiten. Wie lange dauert das Öffnen eines dicken PDFs (Seitenzahl notieren)?
4. Zweispaltiges PDF: Reihenfolge links vor rechts? Tabellen und Formeln sind nur Text, das ist bekannt.
5. Eingescanntes PDF: Hinweis „keine Textebene“, kein Absturz. (OCR folgt.)
6. Originalansicht (Knopf oben in der Leiste, nur bei PDF): Seiten wie gedruckt, mit zwei Fingern zoomen, Doppeltipp zoomt, Plus/Minus, ruckelt es? Zurück führt an dieselbe Stelle im Text.
7. Norm mit Tabellen (EU 2019/2015, Anhang II): Tabellen als Tabelle, Wörter ohne Lücken mitten im Wort?

## Y9 docHeinz: OCR für gescannte PDFs – am Handy bestätigt 20.11.2026 (Entwickler)
1. `git pull`, `bash start.sh`; ein eingescanntes PDF (Folien-PDF ohne Text) hinzufügen: es erscheint als Buch mit „Scan · Text erkannt 0 / N Seiten“ und Knopf OCR.
2. OCR antippen, Sprache wählen, Start. Bildschirm anlassen. Zeit je Seite notieren (Pixel 9 Pro) und ob der Akku/Wärme auffällt. Beim ersten Mal lädt der Kern und die Sprachdaten (wenige Sekunden).
3. Zwischendurch ■ drücken: es hält nach der Seite an, später mit OCR weitermachen. Seite neu laden und weitermachen geht ebenfalls.
4. Fertig: Buch öffnen, Text prüfen (Umlaute, Zahlen, Spalten). Originalansicht zeigt das Bild der Seite.

## Y10 docHeinz: Fotos von Buchseiten (nur simuliert getestet, 20.11.2026) – am Handy bestätigt 30.11.2026 (Entwickler)
1. „Bücher hinzufügen“, im Dateiwähler Bilder (oder „Kamera“) wählen, mehrere Seiten auf einmal; Reihenfolge = Dateiname. Es entsteht ein Buch „Fotos …“, das Formular der Texterkennung öffnet sich.
2. Sprache wählen, Start. Zeit je Seite notieren. Danach lesen: Umlaute, Zahlen, Zeilenumbrüche, Silbentrennung?
3. Gutes Foto: Seite gerade, gleichmäßig hell, Schrift füllt das Bild. Wie schlecht wird es bei schiefem Foto oder Schatten? (Perspektivkorrektur gibt es noch nicht.)
4. Am Foto-Buch „+ Seite“: „Foto aufnehmen“ (Kamera, eine Seite je Aufnahme) und „Aus der Galerie“. Neue Seiten erscheinen hinten, danach OCR (nur die neuen Seiten).

### Y10 Nachtrag: mehrere Seiten nacheinander fotografieren (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Bibliothek, „Kamera“ antippen, Kamerazugriff erlauben.
2. Mehrere Seiten nacheinander mit dem Auslöser aufnehmen; Zähler und Miniaturen prüfen, „Letztes löschen“ testen.
3. „Fertig“: ein Buch „Fotos …“ mit allen Seiten in Aufnahmereihenfolge, OCR-Formular öffnet sich.
4. Mehrere Fotos aus der Galerie wählen: Reihenfolge = Aufnahmezeit.

### Y10 Nachtrag 2: gedrehte Fotos und Doppelseiten (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Eine Doppelseite quer und eine Einzelseite fotografieren (Telefon beliebig gehalten), OCR starten.
2. Erwartung: Text aufrecht erkannt, linke Seite vor rechter, kein Zeilenmix. Dauer je Seite notieren.

### Y10 Nachtrag 3: Cloud-Erkennung mit Gemini (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Im Dashboard „Online erlauben“ einschalten und den Google-Schlüssel eintragen.
2. Foto-Buch öffnen, OCR-Formular: Knopf „Mit Cloud-Modell erkennen (Google Gemini)“ muss da sein; ohne Haken/Schlüssel nur Hinweis.
3. Antippen: Bestätigung mit Seitenzahl und Modellauswahl, dann „Senden und lesen“. Text, Reihenfolge (links vor rechts) und Dauer je Seite mit der lokalen OCR vergleichen.
4. Haken wieder aus: kein Cloud-Knopf, keine Anfrage nach außen.

## U Heller Modus: Slider, Logo, LCD (24.11.2026; nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
- [ ] Hell: Chat, Logo mittig im Ring (vorher zu hoch), ebenso dunkel.
- [ ] Hell: Logo ohne schwarze Platte, dunkle Schrift „HEINZ UI“, Ring bleibt in Statusfarbe.
- [ ] Hell, Wilson: Einstellungen, Slider-Track hell wie bei Heinz, gefüllter Teil in Akzentfarbe, Daumen greifbar; Wert ändern und Person wechseln, Füllung folgt.
- [ ] Hell: Modell-Anzeige und Gleichzeitig-Pille hellgrau mit dunkler Schrift, gut lesbar; Wechsel auf dunkel und zurück zeichnet beide neu.
- [ ] Dunkel: alles unverändert.
- [ ] Hell: Personen-LED, Änderung (weiß mit Bernsteinhof) und behalten (ruhiges Bernstein) sind direkt zu unterscheiden, wie im dunklen Modus.
### Y11: Vollbild im Leser (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Ein Buch öffnen: Statusleiste und Navigationsleiste sollen verschwinden, nur der Text bleibt.
2. Vom Rand wischen oder die App wechseln, zurückkehren, einmal tippen: Vollbild kommt zurück.
3. Buch schließen: die Bibliothek bleibt im Vollbild, der Hinweis „Zum Beenden von oben ziehen“ kommt nicht noch einmal. Hub über den Pfeil erreichen: Leisten sind wieder da. Notieren, ob die Gestenleiste unten ganz weg ist.

### Y12: Kamera-Hilfen (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Kamera öffnen: gestrichelter Rahmen und ein Ring in der Bildmitte sind zu sehen.
2. Handy parallel über die Seite halten: der Punkt im Ring wird grün (unter etwa 4° Neigung). Schräg halten: Punkt wandert, Ring bleibt weiß.
3. Rückmeldung: Stört der Rahmen, ist die Neigungsrichtung richtig herum, erscheint der Ring überhaupt (Sensor)?

### Y13: Kapitel-KI (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Buch öffnen, oben tippen, Einstellungen: die Zeilen „Kapitel zusammenfassen“, „Kapitel erklären“, „Frage zum Kapitel“ sind da.
2. „Kapitel zusammenfassen“ mit lokalem Modell: Antwort kommt, Hinweis „gekürzt“ bei langen Kapiteln. Danach mit Gemini (Online erlauben): längerer Auszug, Antwort zum ganzen Kapitel.
3. „Frage zum Kapitel“: eigene Frage eintippen, Antwort, im Fenster Analyse nachfragen.

### Y14: Volltextsuche über alle Bücher (am Handy bestätigt 24.11.2026)
1. Bibliothek: einen Begriff ins Suchfeld tippen: Knopf „In allen Büchern suchen“ erscheint. Antippen: Fortschritt „Bereite Buch i von n vor …“, dann Treffer je Buch.
2. Zeit der ersten Suche bei deiner Bibliothek notieren (alle Bücher werden einmal gelesen), danach dieselbe Suche noch einmal: muss deutlich schneller sein.
3. Treffer antippen: Buch öffnet an der Stelle, Fundstelle hervorgehoben. Im Speicherhinweis unten prüfen, wie viel Platz dazukommt.

### Y15: Vorlesen (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Buch öffnen, Tipp oben, Einstellungen, „Vorlesen“ (fehlt die Zeile, bietet der Browser keine Sprachausgabe). Es liest ab der Seite; der gelesene Satz ist markiert, die Seite blättert mit.
2. Steuerleiste unten: Satz zurück/vor, Pause/Weiter, Stopp, Tempo. Bei Pause erscheint die Stimmenwahl (Offline-Stimmen sind gekennzeichnet; Offline wird bevorzugt).
3. Kapitelende: Es geht im nächsten Kapitel weiter. Von Hand blättern liest auf der neuen Seite weiter; Stopp oder Buch schließen beendet es. Bei Pause Stimme wählen, dann Weiter.
3a. Steuerung, „Immer Vollbild“: aus (Standard) = Statusleiste sichtbar; an = Vollbild.
4. Zu beobachten: Bei gesperrtem Bildschirm oder Wechsel in eine andere App stoppt Chrome die Sprachausgabe. Qualität und Offline-Stimmen hängen vom Gerät ab (Android: Spracheinstellungen, Stimmen herunterladen; am Pixel 24.11.2026 bestätigt: geänderte Stimme gilt im Leser). Pause startet den Satz neu.

### Y16: Wörterbuch offline (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Eine kleine Wörterbuch-Datei aufs Handy legen (Textdatei, je Zeile „Wort, Tabulator, Erklärung“; oder ein Wiktionary-Auszug von kaikki.org als .jsonl). Bibliothek, „Wörterbücher“, „Wörterbuch-Datei hinzufügen“. Zeit und Fortschritt („n Einträge gelesen“) bei einer großen Datei notieren; im Speicherhinweis prüfen, wie viel Platz dazukommt.
1a. Empfohlen: `de-extract.jsonl.gz` (deutsche Wiktionary-Ausgabe, 296 MB) von kaikki.org unverändert importieren (nicht entpacken). Zeit, Eintragszahl und Speicherzuwachs notieren; fehlen bei vielen Wörtern die Erklärungen, 5 Zeilen der Datei an den Strang schicken.
2. Im Buch ein Wort markieren, „Wörterbuch“ in der Markierungsleiste. Gebeugte Formen (Häuser, wanderte, studies) sollen über die Grundform gefunden werden. Mehrere Wörter markieren: erst die ganze Gruppe, sonst jedes Wort.
3. Flugmodus: dasselbe muss gehen. In der Bibliothek ein Wörterbuch löschen: Einträge sind danach weg.
4. Zu beobachten: Dateien über etwa 100 MB können das Einlesen verlangsamen; die Grundform-Suche ist eine einfache Regel (keine Sprachanalyse) und findet unregelmäßige Formen (ging, went) nicht.

### Y17: Aufgeräumtes Menü (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Bibliothek: Knopf „Einstellungen“. Dort KI-Modell wählen, „Vor jeder KI-Anfrage fragen“ und „Immer Vollbild“ umschalten; gilt für alle Bücher.
2. Im Buch: Menü oben rechts zeigt nur Formatierung, Kapitel-KI und Vorlesen. Knopf mit Pfeilen oben schaltet Vollbild, Knopf mit Dokument-Symbol zeigt bei Foto- und PDF-Büchern die Originalseite.

### Y18: Wikipedia-Kurztext online (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Dashboard: „Online erlauben“ einschalten. Bibliothek, „Einstellungen“: „In Wikipedia nachschlagen (online)“ einschalten (ohne „Online erlauben“ ist der Schalter gesperrt).
2. Im Buch einen Namen oder Begriff markieren, „Wörterbuch“: unter den Wörterbuch-Einträgen erscheint der Wikipedia-Kurztext mit Link. Gleiche Suche im Flugmodus: kommt aus dem Zwischenspeicher („auf dem Gerät gemerkt“).
3. Zu beobachten: Die Suche nimmt den ersten Treffer der Wikipedia-Suche; bei ganz gewöhnlichen Wörtern kann das ein unpassender Artikel sein (Titel steht darüber).

### Y19: Großes englisches Wörterbuch (PC-Skript) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Am PC: `python tools/docheinz/skripte/filter_wiktionary.py <große kaikki-Datei> englisch.jsonl.gz` (Datei danach aufs Handy kopieren).
2. docHeinz, Bibliothek, Wörterbuch: `englisch.jsonl.gz` importieren und ggf. umbenennen („Wörterbuch Englisch“).
3. Englische Wörter im Buch markieren: Eintrag mit englischer Bedeutung plus Zeile „DE: …“. Seltene Wörter sollten jetzt gefunden werden. Bitte Dateigröße, Zeilenzahl und Importdauer notieren.

### Y20: Wikipedia offline (PC-Skript, nur mit Mini-ZIM simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Am PC `pip install libzim`; in Termux `pip install zstandard` (der eigene Leser wird dann automatisch genommen, bei Fehler vorher `pkg install clang`). ZIM „wikipedia_de_all_mini“ (oder „en“) von Kiwix laden, dann `python tools/docheinz/skripte/zim_zu_woerterbuch.py wikipedia_de_all_mini_<Datum>.zim wikipedia-de.jsonl.gz --lang de`. Zum Probieren zuerst mit `--limit 100000`.
2. Datei aufs Handy, in docHeinz unter Bibliothek, Wörterbuch importieren (Name: „Wikipedia (offline, CC BY-SA)“).
3. Begriff markieren, „Wörterbuch“: Einleitung des Artikels; Synonyme (Weiterleitungen) zeigen den Artikel des Haupteintrags. Bitte Dateigröße, Zeilenzahl, Laufzeit und Importdauer notieren.

### Y21: Weiterlesen und Lesestatistik (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Ein Buch öffnen, ein paar Seiten lesen, schließen: ganz oben erscheint die Karte „Weiterlesen“ mit Titelbild und Prozent. Antippen öffnet das Buch an der letzten Stelle.
2. Mindestens 5 Minuten lesen und dabei mehrmals blättern: auf der Karte erscheint „noch ca. … min“.
3. „Statistik“ antippen: heute, letzte 7 Tage, gesamt, Balken je Tag, meistgelesene Bücher. Bildschirm ausschalten oder 2 Minuten nichts tun: die Zeit läuft nicht weiter. Beim Vorlesen läuft sie weiter.
4. Das beendete Buch (100 %) taucht nicht mehr als „Weiterlesen“ auf.

### Y22: Schlagwörter, Sammlungen und Autorenansicht (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Am Buch „#“ antippen, Schlagwörter durch Komma eingeben, speichern: sie stehen unter dem Titel.
2. Über der Liste erscheint die Leiste mit den Schlagwörtern und Anzahl; antippen zeigt nur diese Bücher, „Alle“ hebt es auf. Die Suche findet Schlagwörter ebenfalls.
3. Sortierung „Autor“: Gruppenköpfe je Autor, Bücher ohne Autor ganz unten unter „Unbekannter Autor“.
4. App neu laden: Schlagwörter und Lesezeit bleiben erhalten.

### Y23: Notizen und Markierungen über alle Bücher (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Im Buch Text markieren, Notiz tippen: unter dem Notizfeld das Feld für Schlagwörter (Komma getrennt); bereits benutzte erscheinen als Vorschlag. Auch bei „Notiz zu dieser Seite“.
2. In der Markierungsliste des Buchs stehen die Schlagwörter unter dem Eintrag.
3. In der Bibliothek „Notizen“ antippen: alle Einträge aller Bücher. Filter: Farbe, Schlagwort, „Nur mit Notiz“, Suche. Gruppieren nach Buch, Schlagwort oder Farbe.
4. Eintrag antippen springt im Buch an die Stelle; „#“ ändert die Schlagwörter, Mülleimer löscht.
5. „Als Markdown kopieren“ / „exportieren“ gibt nur die gefilterte Auswahl aus, z. B. ein Schlagwort aus mehreren Büchern.

### Y24: Neue Oberfläche von docHeinz (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Unter der Kopfzeile vier Reiter gleichmäßig verteilt: Bibliothek, Notizen, Wörterbücher, Statistik. „Bibliothek“ bringt die Liste zurück.
2. Drei Balken rechts in der Kopfzeile: Menü von rechts mit App-Einstellungen (KI-Konfiguration, Frage vorab, Wikipedia online, Immer Vollbild), Darstellung Auto/Hell/Dunkel und Speicher. Tipp daneben schließt es. Keine Hub-Einträge.
3. Runder „+“-Knopf unten rechts in der Bibliothek: Fenster direkt darüber mit Bücher und Dateien, Fotos von Seiten, Kamera. Tipp daneben schließt es. Jeder Punkt öffnet die Auswahl bzw. die Kamera wie bisher.
4. Beim Lesen (Leser offen) ist weder „+“ noch Reiterleiste zu sehen.

### Y25: Notizen-Ansicht und Tastatur beim Erklären (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Notizen: direkt über der Liste ein Auswahlfeld „Alle · N“ (Schlagwörter mit Anzahl) und der Schalter Buch / Schlagwort. Auswahl und Schalter ändern die Liste sofort.
2. Im Buch Text markieren, „Erklären“, dann in die Frage-Zeile tippen: die Eingabezeile steht über der Tastatur und bleibt sichtbar, auch beim Schreiben mehrerer Zeilen. Dasselbe im Notizfenster (Notiz schreiben): Feld und „Speichern“ sind über der Tastatur.
3. Tastatur schließen: das Fenster rutscht wieder nach unten.


### Y26: Notizen-Feinschliff (nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
1. Notizen, Wörterbücher, Statistik: oben rechts ein X; Tipp führt zurück zur Bibliothek.
2. Notizen: eine Farbe antippen, das Auswahlfeld zeigt „Alle · N“ mit der Zahl der gefilterten Einträge, auch die Schlagwort-Zahlen passen sich an.
3. Kopieren, Exportieren, An WikiHeinz stehen nebeneinander in einer Zeile; Text lesbar, nichts abgeschnitten.
4. Notizzeilen sind rund ein Drittel flacher: farbiger Balken links, Zitat einzeilig, darunter kleine Zeile; Symbole #, Teilen, Löschen waagerecht und gut treffbar. Tipp auf die Zeile öffnet das Buch an der Stelle; Schlagwort-Editor klappt weiter auf.

### Y35: Entwurf überlebt App-Wechsel und Seitenwechsel (Strang AIUIheinz-Fix-Zustand, 30.11.2026; nur simuliert getestet: Neuladen und simuliertes „im Hintergrund“, nicht das Entladen durch Android) – am Handy bestätigt 30.11.2026 (Entwickler)
Vorher: `git pull`, Server neu starten (oder im Dashboard ☰ „Nach Updates suchen“). Am besten in der installierten App prüfen.
1. **Audit und Quelltext:** Dashboard, Person Audit, Quelltext in das Kontextfeld einfügen, einen Prompt tippen. Zu einer anderen App wechseln, dort Text kopieren, zurückkehren: Person Audit, Quelltext und Prompt sind da; oben steht „Entwurf wiederhergestellt“ mit „Verwerfen“; **kein** Band „… geladen …“ und die Person ist nicht auf Heinz zurückgesprungen.
2. **Neuer Quelltext:** den kopierten Text ins Kontextfeld einfügen (ersetzen oder anhängen): funktioniert, der Prompt bleibt.
3. **Länger weg:** dieselbe Probe nach mehreren Minuten und nach Beenden der App durch Android (andere schwere App öffnen oder in der Aufgabenübersicht wegwischen und neu öffnen). Nach dem Wegwischen von Hand ist der Entwurf da, wenn die App vorher im Hintergrund war (Sichern beim Verlassen).
4. **Ton und eigener Prompt:** vor dem Wechsel einen Regler (Temperatur) bewegen und im Prompt-Fenster einen eigenen Prompt schreiben: nach der Rückkehr stehen beide so da (nicht die Werte der dem Modell zugeordneten Konfiguration). Kontextfenster und Threads sind unverändert.
5. **Hub → Werkzeug → zurück:** im Dashboard Eingabe tippen, über den Ring in den Hub, ein Werkzeug öffnen, zurück ins Dashboard: Eingabe, Quelltext und Person sind da. Dasselbe im Chat (angefangene Nachricht und Stelle in der Unterhaltung), in WikiHeinz (Frage, Filter in „Mein Wiki“, offener Eintrag, Reiter) und in docHeinz (Suchfeld der Bibliothek); Filter und Convert2 behalten ihre Eingabe wie bisher.
6. **Senden leert:** Eingabe abschicken, App wechseln, zurück: die abgeschickte Eingabe kommt nicht wieder; ohne Quelltext verschwindet der Hinweis. (Mit Quelltext bleibt die offene Unterhaltung samt Person erhalten.)
7. **Verwerfen:** „Verwerfen“ antippen: die Seite lädt neu wie bei einem kalten Start (Heinz, leere Felder, die zugeordnete Konfiguration lädt mit Band).
8. **Kalter Start unverändert:** App am nächsten Tag öffnen (Entwurf älter als 12 Stunden) oder ohne Eingabe neu starten: Start mit Heinz wie bisher, kein Hinweis.
9. **Modellwechsel danach:** ein anderes Modell mit zugeordneter Konfiguration wählen: seine Konfiguration lädt weiterhin mit Band.

## Z Bild anhängen und auswerten (Strang AIUIheinz-Bild, Schritt 2; bisher nur simuliert) – am Handy bestätigt 30.11.2026 (Entwickler)

Vorbereitung: `git pull`, `bash start.sh`; für LiteRT-LM `litert-lm serve --cors-origin http://localhost:3000`.

- [ ] Chat und Dashboard: Bildknopf öffnet ein Menü „Foto aufnehmen“ / „Aus Galerie wählen“; beide liefern ein Foto, Vorschau erscheint, Entfernen-Knopf löscht es
- [ ] Ollama mit bildfähigem Modell: Frage zum Foto wird beantwortet; mit Textmodell kommt der Hinweis „kann keine Bilder lesen“
- [ ] LiteRT-LM mit bildfähigem Modell (z. B. Gemma): gleiche Probe
- [ ] Online-Engine (Haken „Online erlauben“ an): Hinweis „Das Bild verlässt das Gerät“ einmal, „nicht mehr fragen“ wirkt; mit Haken aus wird nichts gesendet
- [ ] Kostenzeile: vor dem Senden Schätzung, danach tatsächliche Kosten (OpenRouter, Google), lokale Engine „ohne Kosten“, sonst „Preis unbekannt“
- [ ] Foto mit Ortsdaten: gesendetes Bild ist verkleinert und ohne Ortsdaten
- [ ] Unterhaltung neu laden: Bild erscheint wieder; Dashboard-Menü zeigt Medienspeicher-Größe, „Unbenutzte Bilder löschen“ wirkt, Sicherung enthält die Bilder

## Z2 Bild erzeugen (Strang AIUIheinz-Bild, Schritt 3; bisher nur simuliert) – am Handy bestätigt 30.11.2026 (Entwickler)

Voraussetzung: „Online erlauben“ an, Schlüssel für OpenRouter (Kosten je Bild kommen dort mit der Antwort) oder Google, kleine Beträge. Chat und Dashboard prüfen.

- [ ] Anhang-Knopf, Menüpunkt „Bild erzeugen“: Panel erscheint über der Eingabe, × schließt es; bei „Online erlauben“ aus ist es grau mit Grund
- [ ] Dashboard: Engine und Modell für Bilder frei wählbar (auch eine frei einstellbare Engine, die auf Google zeigt); die Wahl gilt zugleich für den Chat, dort nur Anzeige, ohne Zuordnung ist das Panel grau
- [ ] Engine OpenRouter: Modellliste zeigt nur Bildmodelle (keine Chatmodelle); Engine Google: nur Bildmodelle (Nano Banana); frei einstellbare Engine mit eigenem Bildserver: Modellname eintippen
- [ ] Text eingeben, Senden: Bild erscheint in der Unterhaltung mit „KI-erzeugt · Modell“; Seitenverhältnis und Anzahl wirken
- [ ] Kostenzeile: Schätzung vorher, danach tatsächliche Kosten (OpenRouter) oder „geschätzt“ (Google); Summe der Sitzung
- [ ] Unterhaltung neu laden: Bild und Kennzeichnung sind noch da; Export einer Unterhaltung enthält die Zeile „KI-erzeugtes Bild“
- [ ] Bildmodus aus, normale Frage an das Chatmodell: das Modell bekommt weder Auftrag noch Bild
- [ ] Sonde: Geht der Browseraufruf an Google (`generateContent` mit Bildmodell) und OpenRouter (`/images`)? Fehlermeldung notieren, wenn nicht (CORS)
- Z2 (Ergänzung): Im Dashboard-Panel „Bild erzeugen“ einen Preis je Bild eintragen (z. B. 0,05); die Schätzung zeigt „von dir eingetragen“, nach dem Erzeugen erscheint die Zeile mit diesem Betrag, falls der Anbieter keinen nennt.
- Z3: Schalter „Chat | Bild“ prüfen: Bild wählen (Platzhalter, Funken-Symbol, Rahmen), Zeile antippen öffnet die Einstellungen, × schließt nur diese; zurück auf „Chat“ sendet wieder normal.
- Z3 (ersetzt die frühere Fassung): Funken-Knopf antippen (Farbe der Eingabekapsel wechselt, Wissen/Thinking/Kontext dunkel); langer Druck öffnet die Einstellungen; × schließt nur diese; erneut antippen = zurück im Chat. Chat ohne zugeordnete Bild-Engine: Knopf grau, Tippen zeigt den Grund. Büroklammer: Menü Foto und Galerie.
- Z4: Dashboard, Konfigurationsblatt: „Bild lesen“ wählen (z. B. LiteRT-LM mit Gemma oder ein Ollama-Modell mit Bild), „Bild erzeugen“ im Funken-Panel einstellen (Nano Banana), Konfiguration speichern, dem Chat zuordnen. Chat mit einem Chatmodell ohne Bildfähigkeit (z. B. Qwen): Foto anhängen und fragen. Erwartet: Hinweiszeile „Bild gelesen von …“, Antwort des Chatmodells aus der Beschreibung; zweite Frage zum selben Bild ohne neues Lesen. Ohne den Platz bleibt die Ablehnung. Funken-Knopf im Chat nimmt Engine, Modell, Format und Anzahl aus der Konfiguration.
- Z5: Heinz offline mit LiteRT-Gemma: Foto anhängen, kein Hinweis „nicht bestätigt“, Antwort liest das Bild. Konfiguration mit Cloud-Chat und Platz „Bild lesen“ = LiteRT-Gemma: das Foto wird lokal gelesen (Zeile „Bild gelesen von …“), das Cloud-Modell bekommt nur Text. Online aus: Zeile „Image creation“ im Konfigurationsblatt grau, Funken-Knopf grau.
- Z6 (Versuch): Chat mit Online-Konfiguration und gesetztem „Bild lesen“-Platz (lokal), Bild anhängen: Symbol Chip/Wolke neben der Vorschau; Chip = Gerät liest, Wolke = Online-Chatmodell liest. Bei lokalem Chat erscheint es nicht.

## V Seite Konfigurationen (30.11.2026; nur simuliert getestet) – am Handy bestätigt 30.11.2026 (Entwickler)
- [ ] Reihenfolge: Standard oben (flach, gestrichelt, Schloss), danach die im Chat benutzte Konfiguration in der Akzentfarbe, dann die übrigen.
- [ ] Auswahlkreis: Tippen setzt oder löst die Zuweisung (Standard wird aktiv, wenn keine eigene gesetzt ist).
- [ ] Namen antippen: Eingabefeld erscheint, Enter speichert, woanders tippen schließt ohne Änderung.
- [ ] Symbolknöpfe: Parametrieren öffnet das Dashboard mit der Konfiguration, Export lädt die Datei, Modelfile nur bei Ollama, Löschen fragt zweimal.
- [ ] Fragezeichen klappt die Einleitung auf; Import funktioniert; hell und dunkel sehen stimmig aus.- [ ] Karten zeigen „Bild lesen“ und „Bild erzeugen“ (gesetzt oder „nicht gesetzt“); Modelfile = Terminal-Symbol, Export = Pfeil-nach-unten, auch beim Standard.
- Z7: Chat, Bild mit Bild-lesen-Platz gesendet: das Bild in der Nachricht antippen zeigt den gelesenen Text, nochmal tippen verbirgt ihn.

## H Handbuch, Teil B und Teil A am Gerät prüfen (Strang AIUIheinz-Handbuch, 30.11.2026; noch nichts am Gerät geprüft)

Diese Schritte stehen im Handbuch (`docs/benutzer/`) als „zu prüfen“. Erst wenn der Entwickler oder die frische Probe sie bestätigt, wird das Kapitel `stabil`.

- [ ] B2: Termux installieren und `pkg install -y git python`: Quelle der App, genaue Meldungen, Dauer notieren.
- [ ] B3: Akku-Optimierung für Termux ausschalten: Pfad in den Android-Einstellungen notieren; Termux bleibt im Hintergrund am Leben (Benachrichtigung?).
- [ ] B4: `git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz`, `bash start.sh`, `http://localhost:3000` öffnet den Hub; Alias `heinz` einrichten.
- [ ] B5: `pkg install -y ollama`, `ollama pull qwen2.5:3b`: Meldungen, Größe, Dauer notieren.
- [ ] B6: LiteRT-LM installieren und mit `litert-lm serve --cors-origin http://localhost:3000` starten; erscheint die Engine im Dashboard?
- [ ] B10 und B11: Neustart des Handys, danach Start; Update im Hub und `git pull`.
- [ ] A5: Beschriftungen des Rundgangs gegen die App abgleichen (Statusring-Farben, Hub-Reiter, Menünamen im Dashboard).

- Z8: Dashboard, Bildfenster, Engine OpenRouter ohne Schlüssel: Hinweis „Schlüssel fehlt. Antippen zum Eintragen.“ führt zur Engine-Seite.
- Z9: Bild erzeugen, Bildmodus aus, Chatmodell fragen „Was hast du gerade erzeugt?“: es nennt den Auftrag und weiß, dass es das Bild nicht sieht. Im Chat: Funken-Knopf lang drücken öffnet Format und Anzahl.
- Z10: Dashboard, Modellliste (Chip oben): Symbol rechts in jeder Zeile (blau = liest Bilder, durchgestrichen = nicht, gestrichelt = unbekannt); bei Ollama füllt es sich nach ein paar Sekunden. LiteRT-Gemma sollte blau sein.
- Z11: Auf ein erzeugtes Bild in einer Nachricht tippen: Vollbild; Symbol Herunterladen legt die Datei in Downloads, Symbol Teilen öffnet das Teilen-Menü von Android; × oder Tipp daneben schließt. Foto mit gelesenem Text: Tipp zeigt weiter den Text.
- Z12: Chat, Bildmodus an (Google-Bildmodell, z. B. Custom mit generativelanguage-Adresse), Foto mit Büroklammer anhängen, Auftrag „mach es schwarzweiß“ senden: Hinweis „verlässt das Gerät“ bestätigen; es kommt ein verändertes Bild. Mit OpenRouter als Bildengine erscheint die Meldung, dass Bearbeiten dort nicht geht.
- Z13: Bildfenster mit Google-Bildmodell: Feld „Auflösung“ neben Seitenverhältnis und Anzahl; 2K oder 4K wählen, Bild erzeugen und die Pixelgröße der Datei prüfen (Vollbild, Herunterladen, Eigenschaften). Bei OpenRouter fehlt das Feld.

## M Glocke und Meldungsverlauf im Dashboard (Strang AIUIheinz-Meldungen, Schritt 2, 01.12.2026; am Handy bestätigt 30.11.2026, 23:35: Meldungen erscheinen wie geplant; Speicher-Auslösung M5 nur simuliert)
Chat und Werkzeuge folgen in Schritt 3 und 4; dort stehen die Bänder noch. `git pull`, `bash start.sh`, App hart neu laden.
- [ ] M1: Dashboard öffnen: Unter dem Logo sitzt die graue Glocke ohne Zahl, links der Statuszeile, mittig zum Logo. Über dem Chat steht kein Band mehr (Hell und Dunkel, EN und DE; Chat und Eingabezeile haben die Höhe der früheren Bänder gewonnen).
- [ ] M2: Modell wechseln oder aus dem Hub „Jetzt parametrieren“ öffnen: Die Glocke blinkt blau und zeigt 1; nach einigen Sekunden beruhigt sie sich (Zähler bleibt). Antippen öffnet das Blatt („Heinz loaded …“ mit Uhrzeit), die Zahl verschwindet; Schließen entfernt die gelesene Meldung.
- [ ] M3: App im Hintergrund lassen (oder Seite neu laden), mit angefangener Eingabe zurückkehren: „Entwurf wiederhergestellt“ steht in der Glocke mit Knopf „Verwerfen“ (setzt wie zuvor zurück). Die Meldung bleibt, bis du sie verwirfst.
- [ ] M4: Modell ohne Bildeingabe wählen, Bild anhängen und senden: Warnung „kann keine Bilder lesen“ in der Glocke (orange, blinkt), kein Band über dem Chat.
- [ ] M5: Speicher nicht verfügbar (am Gerät schwer auszulösen, nur mit simuliertem Zustand prüfbar): orange blinkende Glocke, auch nach dem Lesen; erst „Bestätigen“ im Blatt beruhigt sie. Geprüft ist hier nur das Blinken, nicht das Auslösen.
- [ ] M6: „Mehr“ im Blatt zeigt bis zu zehn Meldungen mit Uhrzeit. Bewegung reduzieren (Android: Animationen entfernen) → statt Blinken ein ruhiger Punkt an der Glocke.
- [ ] M7: Flugmodus an/aus, Hell/Dunkel: Glocke und Blatt bleiben lesbar; Position der Statuszeile und des Punkts links wie vorher.

## N Glocke im Chat (Strang AIUIheinz-Meldungen, Schritt 3, 01.12.2026; am Handy bestätigt 30.11.2026, 23:35: Meldungen erscheinen wie geplant)
`git pull`, `bash start.sh`, Chat öffnen.
- [ ] N1: Die Glocke steht in der Kopfzeile zwischen Statusring und Modellname (grau, ohne Zahl). Über dem Chat steht kein Band mehr außer: Engine nicht erreichbar (rot) und die Fragen (Online erlauben, Bild verlässt das Gerät).
- [ ] N2: Ohne gewähltes Modell senden → Warnung „Wähle zuerst ein Modell“ in der Glocke (orange); beim Senden mit gestoppter Engine: roter Fehler in der Glocke, Text bleibt im Eingabefeld. Zwei verschiedene Fehler nacheinander stehen als zwei Einträge im Verlauf; der nächste Sendeversuch räumt sie weg.
- [ ] N3: Angefangene Nachricht, App verlassen, zurück: „Entwurf wiederhergestellt“ in der Glocke mit „Verwerfen“; nach dem Senden verschwindet der Eintrag.
- [ ] N4: Bild an ein Modell ohne Bildeingabe: Hinweis in der Glocke; liest ein Bildmodell das Bild, nennt der Hinweis es.
- [ ] N5: Hell/Dunkel, EN/DE: Blatt „Meldungen“ öffnet und schließt, Texte wechseln die Sprache.

### Y27: Schlagwörter verwalten (nur simuliert getestet)
1. Rechtes Menü (drei Balken), „Schlagwörter verwalten“. Dort neue Schlagwörter vorab anlegen (mehrere mit Komma); sie zeigen „noch nicht vergeben“.
2. Bei einem Buch (#) und bei einer Notiz (#) erscheinen die angelegten Schlagwörter als Vorschläge; dasselbe Schlagwort lässt sich für Buch und Notiz verwenden. Die Pille „Alle …“ öffnet die Verwaltung.
3. In der Verwaltung: Stift = umbenennen (wirkt in allen Büchern und Notizen), Name eines vorhandenen Schlagworts = zusammenlegen (erst Rückfrage, dann nochmal OK), Papierkorb = überall entfernen (mit Rückfrage).
4. Die Zahlen „x Bücher · y Notizen“ stimmen, die Grenzen (8 je Buch, 6 je Notiz, 24 Zeichen) stehen im Hilfetext.

### Y28: Menü mit vier Kacheln (nur simuliert getestet)
1. Drei Balken oben rechts: vier Kacheln (KI & Wissen, Lesen & Darstellung, Schlagwörter, Speicher), jede mit einer Zeile darunter; kein Zurückpfeil auf der Startseite.
2. Kachel antippen: Unterseite mit Zurückpfeil links und dem Titel; Pfeil führt zur Startseite zurück. Schlagwörter öffnet ebenfalls eine Unterseite mit Zurückpfeil.
3. Design umschalten, Konfiguration wählen, Vollbild: alles wirkt wie vorher.
- Z14: Preis aus der Liste: im Bildfenster mit nano-banana-pro-preview das eigene Feld „Preis je Bild (USD)“ leeren; die Schätzung zeigt 0,134 $ (1K/2K) bzw. 0,24 $ (4K) als Preisliste. Ein eigener Eintrag überschreibt die Liste.

### Y29: Standard im Menü, Buch-Einstellungen im Leser (nur simuliert getestet)
1. Drei Balken, „Lesen & Darstellung“: acht Unterseiten (Schrift und Thema, Abstände, Ränder und Spalten, Text und Umbruch, Farben, Bedienung, Profile, App-Design und Vollbild) und „Zurück auf Werkseinstellung“ (zweimal tippen).
2. „Farben“: neun Farbpaare zum Antippen (u. a. Schwarz auf Weiß, Sepia, Kerzenschein, Grünes Terminal); eigene Farben erst hinter „Eigene Farben …“.
3. Standard ändern (z. B. Zeilenabstand, Farbpaar), dann ein Buch öffnen: der Standard gilt.
4. Im Buch Schrift, Farben, Abstände ändern: nur dieses Buch ändert sich; andere Bücher und das Menü behalten den Standard. Die Auswahl „Alle Bücher / Dieses Buch“ gibt es nicht mehr, oben steht ein Hinweis.
5. Helligkeit im Buch ändern: gilt für alle Bücher (im Menü unter Farben steht derselbe Wert).
6. Umblättertasten und Seitenlücke stehen nur noch im Menü unter „Bedienung“.
- Z15: Ersatzmodell: im Bildfenster (Dashboard) unter „Modell“ ein „Ersatzmodell“ wählen (erscheint bei mehr als einem Bildmodell). Fällt das gewählte Modell bei Google aus der Liste (schwer zu erzwingen; am Handy nur der Normalfall prüfbar), tritt der Ersatz ein und die Glocke meldet „Bildmodell ersetzt: A durch B.“. Prüfen am Handy: Feld erscheint, Auswahl bleibt nach Neuladen.
- Z16: Ersatz in den Plätzen der Konfiguration: Konfigurationen, „Bild lesen“ mit mehr als einem Lesemodell der Engine: darunter erscheint „Ersatzmodell“; wählen, Konfiguration speichern, laden: Feld bleibt gesetzt. „Bild erzeugen“: das Ersatzmodell aus dem Bildfenster steht mit in der Konfiguration. Im Chat mit dieser Konfiguration: fällt das Modell des Platzes weg (z. B. in Ollama gelöscht), liest oder erzeugt der Ersatz, und die Glocke sagt „Bildmodell ersetzt: A durch B.“
- [ ] C1 bis C8 (Stand 01.12.2026, aus dem Code geschrieben): jeden Schritt mit dem Text am Gerät nachgehen und markieren, wo die Beschriftung oder der Weg abweicht. Besonders: Weg zur Liste der Unterhaltungen im Chat (C2), Weg zu „Konfigurationen“ und „Engine“ im Dashboard-Menü (C3, C8), Aussehen des Stopp-Knopfs (C1), Bedeutung der fünf Symbole am Eintrag (C2), Verhalten nach Löschen einer zugewiesenen Konfiguration (C5), Modelfile-Befehl in Termux (C6). C9, C10, C11, C13 (Stand 01.12.2026): Wege `Verbindung & Datenschutz`, `Leistung › Tempo-Test`, `Leistung › Testreihe` gegen die App abgleichen; Beschriftung des Start-Knopfs der Testreihe (C11); Aussagen zu Modellgrößen in C13.
- Z17: Menüseite „Bilder“: drei Balken öffnen die Seitenleiste, dort neuer Punkt „Bilder“ (Zeile zeigt Lesen und Erzeugen). Die Seite nennt, ob das Chatmodell Bilder liest, hat „Bild lesen“ mit Ersatz und darunter dieselben Felder wie der Funken-Knopf (Engine, Modell, Ersatz, Preis, Format, Anzahl, Auflösung, Kosten). Änderungen dort gelten auch im Funken-Fenster; „Bild lesen“ steht nicht mehr unter Konfigurationen.
- [ ] C21, C22, C26, C27 (Stand 01.12.2026, aus Beschriftungen und Handytest-Schritten geschrieben): Weg zum Büroklammer-Menü und zum Funken-Knopf, Ablageort der Sicherungsdatei (C22), Verhalten von „Wissen“ im Dashboard nachgehen und Abweichungen notieren.
- [ ] C18, C19, C28 bis C34 (Werkzeuge docHeinz und WikiHeinz, Stand 01.12.2026, aus Beschriftungen und Code geschrieben): jeden Schritt am Gerät nachgehen. Besonders: Ort von „Kapitel zusammenfassen/erklären/Frage zum Kapitel“ und von „Vorlesen“ (C30, C18), weitere Auswahl beim Antippen einer Markierung (C28), Befehle zum Erzeugen der Wikipedia-Datei (C19; Teil B soll das ersetzen), Ablage der Exportdateien (C32, C34).
- [ ] Nachführung 01.12.2026 (Bedienung geändert): A5, C7, C21, C26 gegen das Gerät prüfen: Plus-Menü (Kamera, Galerie, Bild erzeugen, Bildeinstellungen) statt Büroklammer/Funken, X beendet den Bildmodus, Denken-Pille mit Popup, Bedienpult und Glocke, Personenfarben. C8 und C13: Weg `Hub › Chat › Modelle` und „Verwalten (Ollama)“ (Kachel liegt laut `tool.json` im Bereich Chat) bestätigen. B4, B10, B12: Kurzbefehl `heinz` (nach einem Absturz nur `heinz` eingeben) am Gerät bestätigen; Verhalten ohne Netz (`git pull` scheitert, dann startet nichts) prüfen.
- [ ] Nachführung 03.12.2026 (Hub-Stand): neue Kapitel C15 (Sheet), C17 (Convert2), C39 (Bildstudio), C40 (Frag Heinz und Handbuch) gegen das Gerät lesen: stimmen Pfade, Knopfnamen und Meldungen? A1, A2, A5 nennen jetzt die Werkzeuge und die Kacheln unter Einrichten.
- [ ] Szenenwerkstatt und Companions (Handbuch C41 bis C50, 18.12.2026, aus Beschriftungen, Code und Verlauf geschrieben, nur simuliert): Kapitel gegen das Gerät lesen. Szenenwerkstatt: C41 (Figuren, Stücke, „Stück mit KI anlegen“), C42 (Szene, Regie, Erzähler), C43 (Szene beenden, Weg wählen, Folgen von Hand), C44 (Skript, Export, „Namen vor dem Senden tauschen“, Sicherung). Companions: C45 (Pult, Einstellungen, Spickzettel, Kopieren), C46 (Reiterraster, Smart-Assistent, Textmodell-Suchblatt), C47 (Gedächtnis, Aufräumen), C48 (Terminkarte, Kalender, Kalenderdatei), C49 (Reiter Bilder, WaveSpeed), C50 (Archiv mit PIN, Sichern, Löschen). Stimmen Pfade, Knopfnamen und Meldungen, und passt die Reihenfolge der Schritte?
- [ ] Handbuch nach Werkzeugen (19.12.2026, nur simuliert): Hub › Einrichten › Handbuch, oben „Nach Werkzeugen“ antippen. Du siehst die Kapitel gruppiert (Chat, Dashboard, Companions, Szenenwerkstatt …, zuletzt „Allgemein“); „Nach Teilen“ bringt die alte Liste zurück, die Wahl bleibt nach dem Neuladen. Adresse `/tools/handbuch/index.html?w=szenenwerkstatt` zeigt nur die vier Kapitel der Szenenwerkstatt.
- [ ] M1 (Mein Wiki, persönliche Anleitungen, 02.12.2026): `heinz-meinwiki.json` nach `~/storage/downloads` kopieren (siehe `docs/meinwiki/README.md`), WikiHeinz › Mein Wiki › Wiederherstellen: „6 Seiten wiederhergestellt.“ Seiten öffnen (Codeblöcke mit Kopieren-Knopf, Verweise anklickbar), unter Fragen „Wie starte ich den Server?“ stellen und prüfen, dass Mein Wiki als Quelle antwortet. Nur simuliert getestet (Node-Rundlauf).
- [ ] H0: Handbuch in der App (nur simuliert getestet): Hub, Reiter „Einrichten“, Eintrag „Handbuch“. Du siehst: die Kapitel nach Teilen A, B, C mit Status. Tippe ein Kapitel: Text mit Tabellen lesbar, nichts ragt über den Rand. „Am Gerät geprüft“ markieren, Anmerkung schreiben, zurück zur Liste: Häkchen steht. App schließen und neu öffnen: Markierung und Anmerkung sind noch da. „Prüfliste kopieren“, in eine Nachricht einfügen: Liste der markierten Kapitel mit Anmerkungen. Nach `git pull` bei neuen Kapiteln erscheint die Liste ohne weitere Schritte (Manifest wird mitgeliefert).


## W Dashboard: Gehäuse, Tasten, Eingabezeile (Strang AIUIheinz-Design, 01.12.2026, nur simuliert getestet; Hellmodus ist Platzhalter)
1. Dunkel: der ganze Kopf bis unter die Personenleiste liegt in einem abgesetzten Gehäuse mit runden Ecken oben; die Chat-Pille darunter ist frei. Logo, Modell-Anzeige und Equalizer sitzen davor.
2. Personentasten wirken eingelassen: Tippen drückt die Kappe sichtbar ein, die gewählte Person bleibt eingedrückt mit farbigem Symbol. Die orange Änderungs-LED unter dem Namen geht weiter wie vorher (Prompt oder Ton geändert).
3. Tastatur öffnen (in die Eingabe tippen): das Gehäuse klappt weg, Chat und Eingabe bekommen den Platz; Tastatur zu, es ist wieder da.
4. Eingabezeile: Plus links, Textfeld nimmt wieder den größten Teil, rechts Mikrofon und Senden. Plus öffnet Kamera, Galerie, Bild erzeugen, Bildeinstellungen. „Bild erzeugen“ schaltet den Bildmodus (Plus wird ein violettes X; Tippen auf das X beendet den Modus). „Bildeinstellungen“ öffnet die Seite Bilder.
5. Denken (bei Modellen, die denken): Pille mit „Standard / Schnell / Tief“; Tippen öffnet das Popup, Auswahl schließt es; die gesendete Stufe steht daneben.
6. Mehrzeiliger Text: das Plus wandert nach unten links in die Knopfzeile, Mikrofon und Senden bleiben rechts.
- W7: Chat hat dasselbe Plus: Kamera, Galerie, Bild erzeugen, Bildeinstellungen (öffnet dort das Fenster). Bildmodus an: Plus wird ein violettes X. Ein fehlgeschlagener Bildauftrag: über „Bildeinstellungen“ das Modell wechseln können.
- W8: Glocke sitzt mittig unter „Nativ“ und ist kleiner; Tippen auf die Statuszeile klappt die Meldung als Blase auf, Glocke und Equalizer bleiben dabei stehen; Tipp daneben schließt.
- W9: Bedienpult. Dunkel: Strukturlackplatte mit vier Schrauben, Nut über den Tasten, Kunststofftasten wie vorher. Hell: weiße Platte mit Fasenkante und Messingschrauben, sechs Metall-Kippschalter; der gewählte steht oben mit farbigem Stein, Tippen legt um. Prüfen: Sitzen die Schrauben nicht im Weg (Logo, Burger-Menü, erste und letzte Taste)? Ist die Höhe im Hellmodus noch in Ordnung?
- W10 (Stand 01.12.2026, nur simuliert getestet): Panel reicht weiter nach oben und zu den Seiten, obere Ecken stärker gerundet. Dunkel: die vier Schrauben sind schwarze Löcher mit feinem Rand. Chat-Leiste, Kennzahlen (In, Out, T/s, Start) und Eingabezeile sind genauso breit wie das Panel, links und rechts gleicher Abstand; nur der Chat-Text bleibt eingerückt.
- W11: Denken: kein Wort „Denken“ und kein eigener Streifen mehr. Bei einem Modell, das denkt, steht die Pille („Schnell“ / „Tief“ / „Standard“) in der Knopfzeile der Eingabe neben dem Plus; das Textfeld darüber hat die volle Breite. Tippen öffnet das Popup (unten steht, was gesendet wird). Bei Modellen ohne Denken bleibt die Eingabe einzeilig wie vorher.
- W13: Hellmodus: Eingabezeile und Quelltext-Kasten leicht grau mit dunkelgrauem Text (gut lesbar), Rand färbt sich beim Tippen in der Personenfarbe.
- W15: Farben: Native ist dunkel weiß, hell graphit; Code ist Limone (Schalter-Ring, LED-Umgebung, Chat-Leiste, Eintragsbalken in der Chatliste). Prüfen, ob Schrift auf Limone (Sendepfeil, Plus) lesbar ist.
- W12: Chatliste: die Mulde rechts an jeder Zeile (Anfasser für die Aktionen) ist hell dezent eingesenkt, dunkel als hellere Mulde gut sichtbar.
- Z18: Bildauftrag mit Verlauf: im Chat eine ASCII-Grafik oder einen Text vom Modell schreiben lassen, Bildmodus an, „Ein Bild dieses Diagramms“ senden: das Bild zeigt das Diagramm aus dem Gespräch (nicht irgendein Beispiel). Gegenprobe: ein ganz neuer Auftrag („eine Katze“) mitten im Gespräch soll nicht vom Verlauf verdorben werden.

## AV AVprompt (Strang AIUIheinz-AVprompt, 01.12.2026, Umbau: zwei Spalten, eckig; nur simuliert getestet)
1. `git pull`, `bash start.sh`, Hub › Werkzeuge › AVprompt öffnen (Status Beta).
2. Oben Art und Zielmodell; darunter links Eingabe, rechts der Prompt (sticky, bleibt beim Scrollen stehen). Fußleiste: Kopieren, Neu bauen, Zurücksetzen.
3. Zellen unter „Stile & Parameter“: Tippen klappt auf; „+“ wird „✓“, blauer Begriff darunter. Szenenart „Porträt“ belegt Zellen vor.
4. Text rechts von Hand ändern: Hinweis „Handänderung aktiv“, „Neu bauen“ wird aktiv und überschreibt.
5. Prompt-Sprache English/Deutsch rechts oben; EN/DE oben im Kopf wechselt die Oberfläche.
6. Kopieren in die Zwischenablage; Tastaturdiktat in „Deine Idee“ (Offline-Verhalten ungeprüft). Neu laden: Auswahl bleibt. Hell und dunkel; Tastatur offen (Höhe ca. 400 px).
7. Lesbarkeit: rechte Spalte ist nur etwa 200 px breit (Monospace). Bitte melden, ob das lesbar genug ist.

## SI Sicherung der Browserdaten auf dem Server (Strang AIUIheinz-Portierung, 01.12.2026, nur simuliert getestet; nichts am Gerät)
Vorher: `git pull`, `bash start.sh` (der Server muss neu starten, sonst fehlt `/api/speicher`). Beim ersten Start des Hubs wird der jetzige Browserstand einmal auf den Server gesichert.
- SI1: Hub öffnen, eine Einstellung ändern (zum Beispiel Sprache) und im Chat eine Unterhaltung führen. In Termux `ls ~/AIUIheinz/data/speicher/`: liegen dort `heinz_settings.json`, `heinz_chats.json` (oder `heinz_current.json`) und gegebenenfalls `heinz_engines.json`? `heinz_keys.json` darf **nicht** dort liegen.
- SI2: In Chrome unter Websiteeinstellungen die Daten von `localhost` löschen (nur zum Prüfen, jetzt ist alles gesichert), Hub neu öffnen. Kommen Einstellungen, Modelle/Zuweisungen und Unterhaltungen zurück (die Seite lädt dabei einmal von selbst neu)? Ausnahme: die API-Schlüssel müssen neu eingegeben werden.
- SI3: Server mit `pkill -f server.py` beenden, im (noch geöffneten) Hub etwas ändern: erscheint nach einiger Zeit die orange Glocke „Die Kopie auf dem Server konnte nicht geschrieben werden“? Server wieder starten, Hub neu laden: liegt die Änderung danach in `data/speicher/`?
- SI4: Eine Unterhaltung löschen. Ist `heinz_chats.json` danach aktuell, und liegt der vorherige Stand in `data/speicher/_alt/<Tag>/`?
**Noch nicht gesichert:** eBooks und Dateien (docHeinz), Eigenes aus WikiHeinz (eigene Datenbanken; Stufe 2).
**Ergebnis:** steht aus.

## WS Wikipedia-Import im Hintergrund auf dem Server (Strang AIUIheinz-Portierung, 01.12.2026, nur simuliert getestet; nichts am Gerät)
Vorher: `git pull`, `bash start.sh` (neuer Server nötig, sonst fehlt `/api/wissen`). Die Wikipedia-Datei (`wikipedia-de.jsonl.gz`) muss im Ordner `~/AIUIheinz/data/wiki/` liegen (kopieren oder verschieben, nicht importieren im Browser).
- WS1: WikiHeinz › Quellen: erscheint der Block „Import auf dem Server“ mit der Datei und ihrer Größe? „Importieren“ drücken: läuft der Fortschritt in Prozent?
- WS2: Während es läuft, den Hub verlassen (Zurück) und etwas anderes tun, zum Beispiel einen anderen Bereich öffnen oder im Chat schreiben. Danach WikiHeinz › Quellen wieder öffnen: ist der Import weitergelaufen (Prozent höher) oder fertig? Wie lange hat er insgesamt gedauert (Handy-Uhr), und wie groß ist `data/wiki/wissen.sqlite3` (`ls -lh ~/AIUIheinz/data/wiki/`)? Bitte beide Werte notieren.
- WS3: Wenn fertig: Stöbern › Suche nach einem Begriff (zum Beispiel „Sokrates“ oder „Köln“): kommt der Treffer schnell? Antwortet WikiHeinz › Fragen mit Quellenangabe? Wie fühlt sich die Suche im Vergleich zum Import im Browser an?
- WS4: Abbruch und Fortsetzen: Neu starten (nur wenn du magst, mitten im Import): `pkill -f server.py`, `bash start.sh`, WikiHeinz › Quellen: Datei zeigt „unvollständig“; „Importieren“ setzt bei der gespeicherten Zeile fort. Danach Chrome-Websitedaten von `localhost` löschen: ist die Wikipedia danach noch da (Quelle „vollständig“, Suche funktioniert)?
**Hinweise:** Die SQLite-Datei braucht etwa so viel Platz wie die entpackte Wikipedia-Datei. Das Löschen einer Quelle gibt den Platz nicht von selbst frei. Der Import im Browser („Datei wählen“) bleibt für den Fall ohne Server.
**Ergebnis:** steht aus.

### Wörterbücher im Hintergrund auf dem Server (docHeinz, 01.12.2026)
Voraussetzung: `git pull`, `bash start.sh`. Dateien aus `~/storage/downloads` nach `~/AIUIheinz/data/woerterbuch/` kopieren (Ordner anlegen, falls nötig).
- WB1: docHeinz › Wörterbücher: Im Feld „Import auf dem Server“ steht die Datei mit Größe. „Importieren“ tippen. Fortschrittsbalken und Zahl wachsen, die Seite wechseln (Hub, anderes Werkzeug) und zurückkommen: Import läuft weiter. Notiere die Dauer und die Größe von `data/woerterbuch/woerterbuch.sqlite3`.
- WB2: Nach dem Ende steht das Wörterbuch oben in der Liste („auf dem Server“). Im Buch ein Wort markieren › Wörterbuch: Treffer kommt, auch für Beugungsformen („dummen“ › „dumm“).
- WB3: Anhalten mitten im Import, danach „Importieren“: setzt fort (Zeile „unvollständig“), keine doppelten Treffer.
- WB4: Erst wenn WB2 klappt: Chrome-Websitedaten von `localhost` löschen. Wörterbücher noch da, Nachschlagen geht ohne neuen Import? Alte Browser-Wörterbücher vorher löschen (sonst doppelte Treffer).


- WB5: Browser-Wörterbuch sichern: docHeinz › Wörterbücher › Wolken-Symbol neben dem Wörterbuch (z. B. Deutsch, rund 1 Mio. Einträge). Fortschrittszahl läuft hoch; danach steht eine zweite Zeile „… · auf dem Server“. Notiere die Dauer. Erst dann die Browser-Zeile (ohne „auf dem Server“) mit dem Papierkorb löschen; Nachschlagen im Buch muss weiter Treffer liefern (jetzt vom Server).

### Wiki aus dem Netz holen (wikiholen.py, 02.12.2026)
- WH1: Erst ein kurzer Test (Text und Bilder): `cd ~/AIUIheinz && python3 wikiholen.py https://www.t4-wiki.de/ --out data/wiki/t4-wiki.jsonl.gz --bilder --limit 20`. Meldet das Skript „Schnittstelle: …/api.php“ und „Fertig“? Dann ohne `--limit` (Fortsetzen geht mit demselben Befehl). WikiHeinz › Quellen: Datei „t4-wiki.jsonl.gz“ › Import. Danach Stöbern: Suche nach einem Begriff aus dem Wiki (z. B. Zahnriemen). Notiere Seitenzahl, Dauer, Lesbarkeit des Textes (Reste von Wikitext?).
- WH2: Überschriften und Quellenwahl: `git pull`, Server neu starten, T4-Wiki-Text neu holen (`python3 wikiholen.py https://www.t4-wiki.de/ --out data/wiki/t4-wiki.jsonl.gz --bilder --neu`; ohne `--neu` wird die vorhandene Datei nur fortgesetzt und nichts erneuert; Bilder bleiben), in WikiHeinz › Quellen die alte T4-Quelle löschen und die Datei im Block „Import auf dem Server“ neu importieren. Stöbern: ein Artikel mit Zwischenüberschriften zeigt sie als Überschrift. „Zuheizer“ suchen: Chips „Alle Quellen / Wikipedia / T4-Wiki“ begrenzen die Suche; im Artikel „Auch in: …“ springt zur anderen Quelle.
- WH2: Bilder: Nach dem Probelauf liegen Dateien in `data/wiki/bilder/t4-wiki/` (`ls ~/AIUIheinz/data/wiki/bilder/t4-wiki | head`, `du -sh` für die Größe). WikiHeinz › Quellen › Import, dann Stöbern › Seite mit Bildern öffnen: Bilder erscheinen im Text, Antippen öffnet sie groß. Fehlt eines, wird es ausgeblendet. Der Server muss nach `git pull` neu gestartet sein (`pkill -f server.py; bash start.sh`), sonst fehlen die Bilder. Probelauf: `--limit 60` zeigt 0 Bilder (die ersten Titel sind Teilenummern); für den Test mindestens `--limit 1500`. Notiere Größe je 100 Seiten (Platzbedarf des ganzen Wikis; T4-Wiki gesamt 445 MB) und ob Schaltpläne bei 900 Pixel lesbar sind (sonst `--bildbreite 1400`).
- WH3: Typ und Gebiet: `git pull`, Server neu starten. Quellen › Import auf dem Server: je Datei „Gebiet“ wählen (T4-Wiki: Technik/KFZ), importieren; die Quellenkarte zeigt das Gebiet. Ohne Neuholen: `python3 wikiholen.py https://www.t4-wiki.de/ --out data/wiki/t4-wiki.jsonl.gz --limit 1 --domaene technik_kfz --name T4-Wiki --praefix t4wiki` legt nur die `.meta`-Datei an (die Quelle zuvor löschen, dann neu importieren). Stöbern: im Artikel steht „Typ · Gebiet · ID“ (z. B. `t4wiki:zuheizer`). Mein Wiki: neue Seite mit Typ „Anleitung“ und Gebiet speichern, wieder öffnen, Export und Wiederherstellung behalten beides.
- WH4: Erfassen: `git pull`, Server neu starten, WikiHeinz › Erfassen. Den Text einer Anleitungsseite (z. B. iFixit, ganze Seite markieren und kopieren) einfügen, Quelle „iFixit“, Sortieren. Die Vorschau zeigt Titel, Typ „Anleitung“, Kennzahlen, Werkzeug & Material und Schritte ohne Shop-Reste; Gebiet wählen, in Mein Wiki speichern, dann in Stöbern öffnen. Notiere, welche Zeilen falsch sortiert oder übrig sind (andere Webseiten, Rezepte). Zweimal speichern mit gleichem Titel überschreibt nicht. **Mit KI (WH4b):** in Erfassen „Modell zum Sortieren“ aufklappen (Konfiguration aus dem Dashboard oder Engine und Modell einzeln; beim ersten Mal wie unter „Fragen“), dann „Mit KI sortieren“. Das gewählte Modell ändert „Fragen“ nicht. Notiere Modell, Dauer (die Statuszeile zeigt die Zeilenstücke) und wie viele Zeilen falsch beschriftet sind; mit „Online erlauben“ (Dashboard-Menü) erscheinen Cloud-Engines (☁); vor dem Senden kommt die Rückfrage „Rohtext an … senden?“, ohne „Online erlauben“ sind sie nicht wählbar. Einen echten Cloud-Lauf bitte einmal prüfen (Schlüssel nötig). **Foto (WH4c):** in Erfassen „Foto lesen“, ein oder mehrere Fotos (Kamera oder Galerie) wählen; das Modell muss Bilder lesen können (z. B. gemma4-e2b über LiteRT-LM oder ein Ollama-Bildmodell), sonst erscheint ein Hinweis. Der abgeschriebene Text steht im Rohtext-Feld; notiere Modell, Dauer und Fehler (Zahlen, Umlaute, Reihenfolge).

- WH4d: Mehrere Screenshots einer Anleitung (beliebige Reihenfolge) einlesen/einfügen → Erfassen: Schritte aufsteigend, keine Uhrzeit/Akku-Zeilen, doppelter Schritt zusammengeführt. (Nur simuliert getestet.)

- WH5: Erfassen → Anleitung sortieren: Modul-Karten je Schritt, Warnungen als eigenes Modul; Art umstellen, verschieben, speichern; in Stöbern: Schritte nummeriert, Warnung roter Kasten. (Nur simuliert getestet.)

- WH6: Mein Wiki › Wiederherstellen › `docs/meinwiki/heinz-handbuch.json` (47 Seiten). Eine Aufgabenseite öffnen: Schritte nummeriert, Symptome als Hinweise. Suche nach einer Funktion (z. B. „Konfiguration“) liefert die Kapitel. (Nur simuliert getestet.)

- WH5-Ergebnis (Handy, Foto/Screenshots, Vision-Modell): Anleitung wird relativ gut erkannt und in Module verteilt; Titel fehlte. WH5b: gleiche Fotos nochmal mit „Mit KI sortieren“: Titel wird vorgeschlagen und als Vorschlag gekennzeichnet (nur simuliert getestet).

- WH5c: iFixit-Volltext einfügen, „Mit KI sortieren“ (Cloud-Modell): fünf Schritte erwartet. Bei Abweichung unter „Antworten des Modells“ nachsehen und die Antwort an Claude geben. (Nur simuliert getestet.)

- WH5d: Erfassen → Fotos einer Anleitung lesen lassen, speichern, in Mein Wiki öffnen: Die Fotos erscheinen als Galerie unter dem Text, eine Kennzahl (z. B. Zeitaufwand) als Chip. Gleiches Foto zweimal: nur eine Datei. (Nur simuliert getestet.)
- WH6b: Mein Wiki → falls schon importiert, erst „Sammlung“ wählen und löschen (zweimal tippen). `git pull`, `cp ~/AIUIheinz/docs/meinwiki/heinz-handbuch.json ~/storage/downloads/`, Wiederherstellen. Erwartet: Auswahl „Sammlung“ erscheint; „Heinz Handbuch“ zeigt 48 Seiten, oben „Heinz Handbuch – Inhalt“, dann „A1 · …“, „A2 · …“. Inhalt → Kapitel antippen, unten „Weiter lesen“ funktioniert. „Sammlung löschen“ entfernt nur das Handbuch, eigene Seiten bleiben. (Nur simuliert getestet.)


- WH6c: Das Handbuch ist jetzt eine eigene Quelle, nicht mehr Teil von Mein Wiki. `git pull`, `bash start.sh`, JSON kopieren (`cp ~/AIUIheinz/docs/meinwiki/heinz-handbuch.json ~/storage/downloads/handbuch-quelle.json`), WikiHeinz → Quellen → ganz nach unten zum Block „Wiki-Datei importieren“ → „Wiki-Datei wählen". Erwartet: Quelle „Heinz Handbuch“ (48 Einträge, „Handbuch“); Mein Wiki bleibt unverändert; unter Stöbern/Fragen erscheinen Treffer aus dem Handbuch, ein Kapitel zeigt Schritt-Karten, Links und „Weiter lesen“. Löschen unter Quellen. (Nur simuliert getestet.)

- WH7: Bilder im Handbuch. Sobald das Handbuch Bilder enthält (Handbuch-Strang): `git pull`, Wiki-Datei neu importieren, ein Kapitel mit Screenshot öffnen. Erwartet: Bild unter dem Schritt mit Beschriftung, Antippen öffnet es groß, die Seite lädt zügig (Bilder erst beim Lesen). (Nur simuliert getestet.)
- WH8: Volltext: `git pull`, Server neu starten. Stöbern „Vorwahluhr“ (alle Quellen oder nur T4-Wiki): erscheint „Schalter E111 (Vorwahluhr)“? Fragen „Wie kann ich in meinem VW T4 die Standheizung programmieren?“: steht das T4-Wiki unter den verwendeten Auszügen, mit passendem Absatz? Dauer der Stöbern-Suche bei 3788 Seiten notieren (soll unter 1 s bleiben).
- WH9: PDF-Buch: `git pull`, Server neu starten. Quellen › „PDF-Buch hinzufügen“: ein kleines PDF mit Text wählen (zuerst ca. 20 Seiten, dann ein dickes Lehrbuch). Läuft die Anzeige „Seite n von m“ mit, wie lange dauert es pro 100 Seiten? Erscheint das Buch unter Quellen (Eintragszahl = Seitenzahl), findet Stöbern ein Wort aus dem Text als „Seite N“? Ein gescanntes PDF: Meldung mit „ohne Text“? Quelle löschen, Neuaufbau durch erneutes Hinzufügen. Dauer und Seitenzahl notieren.
- WH10: Suche nach Bedeutung: `git pull`, Server neu starten, LiteRT-LM oder Ollama mit einem Einbettungsmodell laufen lassen. Quellen › „Suche nach Bedeutung“: T4-Wiki oder ein PDF-Buch wählen, „Einschalten“, „Größe prüfen und bauen“ (Stücke und MB plausibel? Modellliste?), „Index bauen“. Fortschritt und Dauer notieren. Dann Fragen mit Umschreibung, z. B. „Wie stelle ich die Zeit der Heizung ein?“ gegen das T4-Wiki: erscheint die Seite „Schalter E111 (Vorwahluhr)“ unter den Auszügen? Index löschen und wieder bauen. Für die Wikipedia gibt es bewusst keinen Index.
- HI1 (Frag Heinz): `git pull`, `bash start.sh`, im Hub unter Einrichten die Kachel „Frag Heinz“ öffnen. Fragen stellen: „Wie hänge ich ein Foto an?“ → C21, „Wie sichere ich meine Daten?“ → C22, „Wo trage ich den API-Schlüssel ein?“ → C9, „Wie lege ich die App auf den Startbildschirm?“ → Hinweis „Kapitel noch nicht geschrieben“, „Wie koche ich Nudeln?“ → „Dazu steht nichts im Handbuch“. Tippen auf eine Karte öffnet das Kapitel im Handbuch. Im Flugmodus muss es genauso gehen. Gefragt wird: Findet die Hilfe bei deinen echten Fragen das richtige Kapitel? Fehlgriffe bitte mit Wortlaut melden (der Handbuch-Strang ergänzt Wörter). (Nur simuliert getestet.)
- HI1-Ergebnis (Entwickler, 02.12.2026, 16:56): Frag Heinz findet auf Fragen zur Bedienung sehr zuverlässig das richtige Kapitel. Offen: Flugmodus, englische Oberfläche, Fehlgriffe mit Wortlaut sammeln.

- EM-Messung (Embedding, nur Zahlen eintragen, kein Browser nötig): in Termux `pkg install nodejs` (einmal), `cd ~/AIUIheinz && git pull`, dann `ollama pull embeddinggemma` und `node tests/embed/messen.mjs --modell embeddinggemma,nomic-embed-text` (nach Wunsch `--form int8`, `--dim 256`, `--stapel 8`). Das Skript misst EM1 (Vektorlänge, Zeit je Text und Stapel), EM4 (RAM frei vor/nach, Aufbau des Handbuch-Index mit Gesamtzeit), EM5 (Kaltstart gegen warm), EM6 (Deutsch-Probe mit 10 + 10 Satzpaaren) und die Trefferquote Wortsuche / Bedeutung / beides an den Handbuch-Fragen. Ergebnis erscheint am Bildschirm und in `data/embed-messung-<Zeit>.json`; bitte Bildschirmausgabe oder Datei an Claude. Von Hand dazu: Akku in Prozent vor und nach dem Aufbau, Wärmeeindruck.
- EM2: `ollama pull embeddinggemma-2:270m` (falls vorhanden), dann dieselbe Messung mit `--modell embeddinggemma-2:270m`. Geht es auf dem Handy, Größe, Fehlermeldung wörtlich.
- EM3: LiteRT-LM: `litert-lm serve --cors-origin http://localhost:3000`, dann `curl -s http://127.0.0.1:9379/v1/embeddings -H 'Content-Type: application/json' -d '{"model":"embedding-gemma-v2.litertlm,gpu","input":"Wie sichere ich meine Daten?"}'` (zuerst ohne `,gpu`). Geht es, Zeit, Vektorlänge, Fehlermeldung wörtlich.
- EM-Messung Ergebnis (Entwickler, 02.12.2026, 19:50): `embeddinggemma` und `nomic-embed-text` gemessen, Zahlen in `docs/EMBEDDING_PHASE0.md` Abschnitt 10 (Aufbau Handbuch 19 min bzw. 4,3 min; Hybrid ändert das Handbuchergebnis kaum; Akku nicht erfasst, Handy „ein wenig warm“). Offen: EM2 (`embeddinggemma-2:270m`), EM3 (LiteRT-LM).


### EM7 – Handbuch-Qualität mit LiteRT-LM (EmbeddingGemma 2)
Voraussetzung: `litert-lm serve --cors-origin http://localhost:3000` läuft in einer zweiten Sitzung, Modell `embeddinggemma2` ist importiert (`litert-lm list`). Bricht `litert-lm import` mit `module 'os' has no attribute 'link'` ab, hilft dieser Aufruf (er ersetzt `os.link` durch eine Funktion, die `OSError` wirft, dann wird kopiert):
```
python - <<'EOF'
import os, sys
def _kein_link(*a, **k):
    raise OSError("kein Hardlink")
os.link = _kein_link
from litert_lm_cli.main import main
sys.argv = ['litert-lm', 'import', '--from-huggingface-repo', 'litert-community/embeddinggemma-2-740m-litert-lm', 'embeddinggemma-2-740m.litertlm', 'embeddinggemma2']
main()
EOF
```
Messung (baut den Handbuch-Index, vergleicht Wort, Bedeutung und beides):
```
cd ~/AIUIheinz && git pull && node tests/embed/messen.mjs --litert http://127.0.0.1:9379 --modell embeddinggemma2
```
Ich brauche die ganze Ausgabe (Aufbauzeit, Trefferzahlen, Kosinus-Werte).
- HI2 (Frag Heinz mit Kontext): `git pull`, im Browser `http://localhost:3000/tools/hilfe/index.html?von=docheinz` öffnen, „Wie mache ich Fotos?“ fragen. Erwartet: oben „Gefragt aus docHeinz“, erstes Kapitel C31; „Überall suchen“ zeigt C21 vorn; der Pfeil führt zu docHeinz. (Nur simuliert getestet; der Menüeintrag in den Werkzeugen folgt.)

- HI3 (Frag Heinz, Schalter „Suche nach Bedeutung“): `git pull`, Ollama oder LiteRT-LM mit einem Einbettungsmodell bereit (LiteRT-LM: `embeddinggemma2`), `http://localhost:3000/tools/hilfe/index.html` öffnen. (a) Schalter steht auf aus; Einschalten zeigt zuerst Hinweis mit Abschnittszahl und Größe, „Abbrechen“ schaltet wieder aus. (b) Erneut einschalten, „Index aufbauen“: Fortschritt „n von m“, am Ende „Der Index ist bereit“ (Zeit notieren, erwartet etwa 40 s mit LiteRT-LM). (c) Fragen mit anderen Worten stellen, z. B. „Wie bringe ich Fotos von Buchseiten in die App?“; Treffer sollten gleich gut oder besser sein als mit aus. (d) Seite neu laden: Schalter bleibt an, kein neuer Aufbau. (e) Ohne laufende Engine einschalten: Meldung „Kein Einbettungsmodell …“ oder Fehler, Wortsuche geht weiter. (f) Bei einer Frage ohne Antwort „Nicht gefunden?“ tippen, dann „Liste kopieren“ und die Liste mir geben. Nur simuliert getestet.

- HI4 (Frag Heinz, „Antwort formulieren“): `git pull`, `bash start.sh`; Modell geladen (LiteRT-LM `litert-lm serve --cors-origin http://localhost:3000` oder Ollama). Frage stellen, z. B. „Wie sichere ich alle meine Daten?“, unter den Karten „Antwort formulieren“ tippen. Erwartet: Karten bleiben, die Antwort läuft zeichenweise ein, endet mit einem Kapitel in Klammern, darunter Verweis-Knöpfe und der Hinweis „kann sich irren“. Prüfen: (a) Stoppen bricht ab. (b) Modellwahl wechseln (LiteRT-LM, Ollama; Cloud nur mit „Online erlauben“) und Zeit bis zum ersten Zeichen und bis zum Ende notieren, dieselben 4 Fragen je Engine: C27 „Wiki nachschlagen“, C7 „Systemprompt ändern“, B10 „nach Neustart starten“, „Fotos von Buchseiten“. (c) Bei Fragen ohne Antwort („Wie viele Planeten hat das Sonnensystem?“) soll das Modell sagen, dass es nicht im Handbuch steht, und nicht raten. (d) Engine aus: Meldung, Karten bleiben. Nur simuliert getestet.

## ST1 Bildstudio, Editor (Strang AIUIheinz-Studio, 03.12.2026; Entwickler 03.12.2026, 15:52: Layout und alle Funktionen am Pixel bestätigt; Messwerte zu großen Fotos und Formatprobe stehen noch aus)
1. `git pull`, `bash start.sh`, Hub › Werkzeuge › Bildstudio (Status Beta). Eine schwarze Bühne, oben Bibliothek, Rückgängig, Wiederholen, Export, Einstellungen; unten Werkzeuge (Auswählen, Zuschneiden, Stift, Markierstift, Formen, Text, Elemente, KI).
2. **Foto öffnen:** „Foto wählen“ oder Bibliothek › „Fotos importieren“ (Galerie), antippen. Aufrecht, scharf, genug Platz?
3. **Zuschneiden:** Rahmen an Ecken und Kanten ziehen, in der Mitte verschieben; Verhältnisse Frei, Original, 1:1, 4:3, 3:4, 16:9, 9:16; „Zuschnitt zurücksetzen“. Greifen sich die Griffe mit dem Finger gut?
4. **Stift, Markierstift, Formen** (Rechteck, Ellipse, Linie, Pfeil), **Text** (Bildmitte antippen, Text im Feld ändern, Größe, Fett): Farbe und Strichstärke; ein Element antippen und verschieben, an den Ecken (bei Linien an den Enden) in der Größe ändern; Duplizieren, Löschen. Wird der Finger-Strich flüssig, oder ruckelt es bei großen Fotos?
5. **Rückgängig / Wiederholen** nach jeder Änderung. Blatt „Elemente“: Liste, Reihenfolge, Löschen.
6. **Neu laden:** Das Bild öffnen: Zuschnitt und Elemente sind noch da (Rückgängig beginnt neu).
7. **Export:** Format, Qualität, Größe; Zuschnitt und Zeichnung sind in der Datei, volle Auflösung des Originals. Prüfen: Metadaten sind weg (Ort!), Bild steht aufrecht. **Große Fotos:** ein 50-MP-Foto (falls vorhanden) öffnen, zeichnen und exportieren. Bitte melden: geht es, wie lange, „Export fehlgeschlagen“? Einstellungen › „Größtes Ergebnis“ (Vorgabe 24 MP) ändern. Das ist die Messung der Leinwandgrenze.
8. **Formatprobe** (Einstellungen): mehrere echte Dateien, möglichst JPEG, PNG, WebP, AVIF, **HEIC**, **DNG**; Tabelle und Zeile „Was dieser Browser schreiben kann“ melden.
9. „Aus Chat“ (Bibliothek): Antippen kopiert; danach im Dashboard Medien aufräumen: die Kopie bleibt. Bibliothek löschen (zweimal tippen). Kostengrenze 5 USD (wirkt erst mit KI).
10. **Anpassen (Farbe):** Werkzeug „Anpassen“: Helligkeit, Kontrast, Sättigung, Wärme; Vorschau folgt dem Regler flüssig? Rückgängig, „Farben zurücksetzen“, Export enthält die Farbe (Datei in der Galerie ansehen). Bei 50-MP-Fotos: Dauer des Exports mit Farbe melden.
11. KI-Knopf: öffnet das Blatt „KI“ (siehe ST2). EN/DE, Hell/Dunkel, Tastatur offen (Höhe ca. 400 px).


## ST2 Bildstudio, KI Ablauf B (Strang AIUIheinz-Studio, 03.12.2026; nur simuliert getestet, echter Google-Schlüssel am Handy nötig)
1. `git pull`, `bash start.sh`, Hub › Werkzeuge › Bildstudio. **Ohne** „Online erlauben“ (Hub-Einstellung): Blatt „KI“ (Funken-Knopf unten oder „Mit KI erzeugen“ im leeren Studio): Knopf grau, Grund steht da. Dann „Online erlauben“ an und Google-Schlüssel eingetragen (Dashboard/Konfiguration).
2. **Erzeugen:** Modus „Bild erzeugen“, Beschreibung, Engine Google, Modell (nur Bildmodelle), Seitenverhältnis, Auflösung, Anzahl. Vor dem Start: Schätzung und Grenze (5 USD) sichtbar, Hinweis „Dein Text verlässt das Gerät“. „Erzeugen“: Ergebnisse als Raster, danach „Kosten“. Auf ein Ergebnis tippen: neues Bild in der Bibliothek (Kennzeichnung „KI“), im Editor offen, mit allen Werkzeugen weiter bearbeitbar. „Alle in die Bibliothek“ für mehrere.
3. **Ändern:** ein Foto öffnen, KI-Blatt, „Offenes Bild ändern“, Anweisung („Himmel dunkler“), „Ändern“. Hinweis „Das Bild und dein Text verlassen das Gerät“. Das Ergebnis ist ein NEUES Bild, das Original und seine Zeichnungen bleiben. Stimmt die Schätzung ungefähr mit dem Preis bei Google? Wird Zuschnitt, Farbe und Zeichnung mitgeschickt (so ist es gedacht)?
4. **Grenze:** Einstellungen › Kostengrenze auf 0,01 setzen: der Knopf wird grau mit „Gesperrt: Schätzung über der Grenze“. Auf 0: „Grenze ist 0“. Wieder auf 5.
5. Andere Engine (OpenRouter) im Modus „Ändern“: grau mit Hinweis „nur Google“; im Modus „Erzeugen“ geht es, wenn der Preis bekannt ist (sonst zweiter Tipp „trotzdem“; die Kosten nach dem Aufruf kommen vom Anbieter).
6. Lehnt der Anbieter ab (kein Bild): Meldung „Der Anbieter hat kein Bild geliefert“, nichts wird gespeichert, kein Umgehen. Abbrechen während des Laufs. EN/DE.
7. Messwerte bitte melden: Dauer je Bild, tatsächlicher Preis, ob die Datei Wasserzeichen/Metadaten enthält (sie bleiben unverändert).

## ST3 Bildstudio, Stapel mit KI (Strang AIUIheinz-Studio, 03.12.2026; nur simuliert getestet (Ollama simuliert), echte Modelle nur am Handy)
1. `git pull`, `bash start.sh`; LiteRT-LM (`litert-lm serve --cors-origin http://localhost:3000`) oder Ollama mit einem Modell, das Bilder liest (z. B. Gemma 3). 10 bis 20 Fotos importieren. Bibliothek › „Stapel mit KI“.
2. **Aufgaben:** „Alle“, Aufgabe „Beschreiben“, Start. Läuft ein Foto nach dem anderen? Wie lange je Foto (bitte melden, mit Modell und Engine)? Dann „Schlagwörter“, „Einordnen“ (Klassen z. B. „Auto, Haus, Tier“), „Text lesen“ (Fotos mit Schildern), „Zählen“ („Autos“). Stimmen Summe und Verteilung (die zählt die App)?
3. **Pausieren:** während des Laufs „Pausieren“, die App schließen, neu öffnen: Stapel › „Fortsetzen (noch n)“ macht nur den Rest, nichts doppelt.
4. **Export:** CSV, JSON, Markdown laden, „Kopieren“ (Markdown): Tabelle in eine Tabellenkalkulation oder Notiz einfügen.
5. **Cloud:** „Cloud“ wählen (Online erlauben, Google-Schlüssel): Hinweis „Foto verlässt das Gerät“, Schätzung und Grenze sichtbar; Grenze auf 0,001 stellen: Start gesperrt. Mit 5 USD ein kleiner Lauf (3 Fotos): echter Preis gegen Schätzung?
6. Personen: das Modell soll sie nur allgemein beschreiben (nicht benennen); bitte melden, wenn ein Modell es doch tut.
7. Fehlerfall: Modell entladen oder Engine stoppen: nach drei Fehlern in Folge hält der Lauf an und meldet es.


## ST6 Bildstudio, Bedienung der Blätter und Bibliothek (Strang AIUIheinz-Studio, 04.12.2026; nur simuliert getestet)
1. Blatt (Bibliothek, Stapel, Export …) am Griff oder an der Kopfzeile nach unten wischen: schließt. Kurzes Wischen: bleibt offen. Inhalt scrollt weiterhin normal.
2. **Scrollen:** Bibliothek mit mehr Bildern als auf den Schirm passen und das Stapel-Blatt: lässt sich mit dem Finger bis zum Ende scrollen? (Im Emulator war das Fingerscrollen nicht eindeutig prüfbar; bitte melden, falls es weiter hakt.)
3. Bibliothek › „Auswählen“: Bilder antippen, „Alle“, „Löschen (n)“ zweimal tippen. Auch das geöffnete Bild darf dabei gelöscht werden.
5. **Zoom:** Bild im Editor mit zwei Fingern auseinanderziehen/zusammenschieben (bis 10×, Mitte der Finger bleibt stehen, zwei Finger verschieben die Ansicht). Zurück auf „einpassen“ durch Zusammenschieben; Werkzeugwechsel passt ebenfalls ein. Zeichnen und Verschieben bei Zoom: stimmen die Positionen? Ändert nur die Vorschau, nicht das Bild.
6. **Zurück zur Bibliothek:** Bild öffnen › Knopf oben links trägt jetzt die Beschriftung „Bibliothek“; die Zurück-Geste des Handys öffnet ebenfalls die Bibliothek (ein offenes Blatt schließt sie zuerst).
7. **KI-Blatt:** oben nur Beschreibung (mit Beispieltext), Kostenzeile und Knopf; Engine, Modell, Format, Auflösung, Anzahl stehen hinter „Mehr Einstellungen“ (Zeile darunter zeigt die aktuelle Wahl). Ist das übersichtlicher? Reicht das, oder fehlt etwas Wichtiges oben?
4. Stapel mit KI: Ergebnisliste zeigt zu jeder Zeile das Foto (Dateiname klein darunter).

## ST5 Bildstudio, Metadaten schreiben (Strang AIUIheinz-Studio, 03.12.2026; nur simuliert getestet)
1. `git pull`, `bash start.sh`, Bildstudio, Pixel-Foto öffnen › Export-Blatt › „Metadaten im Export“ (JPEG).
2. **Keine** (Standard): exportiertes Foto hat keine Metadaten (z. B. in Galerie › Details oder `exiftool`).
3. **Behalten:** Kamera, Zeit, Belichtung bleiben; Ort nur, wenn „Ort (GPS) schreiben“ angekreuzt ist. Zeigt die Galerie den Ort an der richtigen Stelle?
4. **Ändern:** Beschreibung, Urheber, Copyright, Kamera, Zeit, Ort eintragen; das Ergebnis in Galerie/Dateimanager prüfen. Die Ausrichtung wird nie geschrieben (Pixel sind schon aufrecht): steht das Foto richtig?
5. PNG/WebP: Hinweis „nur JPEG“. ZIP-Export bleibt ohne Metadaten.

## ST4 Bildstudio, Drehen, Metadaten, ZIP, Freistellen (Strang AIUIheinz-Studio, 03.12.2026; nur simuliert getestet)
1. `git pull`, `bash start.sh`, Bildstudio. **Drehen/Spiegeln:** Werkzeug „Zuschneiden“: unter den Verhältnissen vier Knöpfe (links/rechts drehen, waagerecht/senkrecht spiegeln). Zuschnitt und Zeichnungen wandern mit, Text bleibt aufrecht; Rückgängig; nach Neuladen bleibt der Stand; Export hat die gedrehte Ausrichtung (auch mit Farbe).
2. **Metadaten:** Export-Blatt › „Metadaten und Farbprofil anzeigen“ mit einem echten Handyfoto (Pixel): Kamera, Aufnahmezeit, Belichtung, Ort (mit Warnung), Farbprofil (z. B. Display P3 oder sRGB). JSON und CSV laden. Stimmt der Ort? Bei HEIC/AVIF/TIFF wird nur das Profil gesucht, EXIF nur bei JPEG.
3. **ZIP:** Bibliothek › „Stapel mit KI“ › Fotos wählen › „Auswahl als ZIP exportieren“: Format, Qualität, Größe stammen aus dem Export-Blatt; Änderungen (Zuschnitt, Drehung, Farben, Zeichnungen) sind enthalten. Die ZIP-Datei öffnen: gleiche Namen werden durchnummeriert. Bei 20 Fotos mit 12 MP: Dauer und ob der Speicher reicht (bitte melden).
4. **Freistellen u. a.:** KI-Blatt › „Offenes Bild ändern“ › „Freistellen“ (Vorgabetext), „Objekt entfernen“, „Hintergrund ersetzen“: mit echtem Google-Schlüssel. Das Ergebnis kommt als normales Bild (Freistellen auf weißem Hintergrund, nicht transparent). Wie gut ist es?

## LiteRT-LM: Regler und Token-Grenze (03.12.2026, Phase 1 Stufe 1)
Nach `git pull` und `bash start.sh`: Dashboard, Engine LiteRT-LM, `gemma4-e2b`, Person Heinz, Temperatur 1,5 (Regler hoch), Top-K 40. Dieselbe Frage dreimal in neuen Unterhaltungen („Erfinde einen ungewöhnlichen Namen für ein Café“): die Antworten sollen **verschieden** sein. Dann Temperatur 0: die Antwort soll bei jeder Wiederholung gleich bleiben. Dann Schnellmodus an (Token-Grenze, Feld „Fast“): die Antwort soll nach der eingestellten Zahl von Token enden. Chat: Antwort darf bei gleicher Frage variieren (Standardton, Top-K 40).

## Hub „Modelle“: Löschen-Knopf (Entwickler, 04.12.2026, 15:43)
Am Handy bestätigt: Der Knopf „Modell löschen“ (Verwalten, Ollama) sieht jetzt wie ein Knopf aus und funktioniert (Commit fbe8e96).


## SW1 – Standardwechsel gemma4-e4b (04.12.2026)
1. `git pull`, `bash start.sh`: Ollama startet nur, wenn Modelle installiert sind (ohne Modelle keine Zeile „Starting Ollama“; LiteRT-LM startet wie bisher). Auf dem Handy ist Ollama ohne Modell: erwartet keine Zeile.
2. Chat öffnen (frisch: App-Daten löschen oder Browsertab): Person neutral, LiteRT-LM, `gemma4-e4b`, Ring blau.
3. Prüfung „Modell fehlt“: `gemma4-e4b` kurz aus LiteRT-LM entfernen oder `litert-lm serve` nur mit `gemma4-e2b` laufen lassen: unter der Kopfzeile erscheint der Hinweis, es wird nichts umgeschaltet. Danach das Modell wieder bereitstellen.
4. Dashboard mit Engine Ollama: Modellliste leer, solange Ollama nichts hat; kein Absturz. Nur simuliert getestet.

## Eigene Personen (Strang Personen, 05.12.2026, Commit siehe `git log -1`)
Vorbereitung: `git pull`, `bash start.sh`.
- [ ] Dashboard, Person Wilson, Prompt ändern (z. B. „You are Karen, a very polite neighbour.“), Menü, Konfigurationen: Namen „Karen“ eingeben, „Als eigene Person speichern“. Erwartung: Karen steht in der Liste darunter, Meldung „Person „Karen“ gespeichert“.
- [ ] Chat, Seitenleiste, Person: Karen steht zwischen Wilson und Nativ mit dem Buchstaben K. Wählen, eine Frage stellen: Karen antwortet im Ton des Prompts.
- [ ] Export einer Unterhaltung mit Karen: Antworten tragen den Namen „Karen“.
- [ ] Dashboard, Liste: „Laden“ setzt Prompt und Ton ins Dashboard; „Löschen“ (zweimal tippen) entfernt die Person; im Chat ist sie weg und die Wahl springt auf Neutral.

## Begrüßung und Eingabehinweis (05.12.2026)
- Chat: leeres Fenster zeigt eine Begrüßung, das Eingabefeld einen Hinweis. Person wechseln (Neutral, Heinz, Wilson, eigene): Texte passen zur Person. Neue Unterhaltung: neuer Text. EN/DE umschalten: Texte in der Sprache.
- Dashboard: Eingabehinweis folgt der Person (Heinz, Wilson, Audit, Code, Kreativ).
- Eigene Person: Hinweis „Frag {Name} …“.

## Zusatzpersonen im Chat (05.12.2026)
- Personenwahl im Chat: Neutral, Heinz, Wilson, Sokrates, Role Play, Lecture, eigene Personen, Nativ. Im Dashboard keine neuen Tasten.
- Eigene Personen „Sokrates“, „Role Play“, „Lecture“ vorher löschen (sonst doppelt in der Liste).
- Lecture: Text mit Fehlern senden (zum Beispiel „Ich hab gestern den ganzen tag am computer gesessen und dabei viel zuviel kaffe getrunken, das war nich gut.“): geänderte Wörter alt durchgestrichen, neu grün, darunter „N Änderungen“; Kopierknopf kopiert den reinen Text; fehlerfreier Text: „Keine Änderungen“.
- Role Play: „feedback“ beurteilt dich, nicht die Rolle des Gegenübers; Sokrates antwortet nur mit Fragen.
- Auf dem Gerät bestätigt (05.12.2026): Chat mit Cloud-Konfiguration (Gemini) und Person Heinz antwortet im Heinz-Ton („Digger, …“), Eingabehinweis „Na? …“ passt zur Person. Die Person wirkt also auch über Cloud-Konfigurationen. Übrige Zusatzpersonen noch offen.
## Sicherung (Strang AIUIheinz-Sicherung, 05.12.2026, nur simuliert getestet)
- SB1: Hub › Einrichten › Sicherung öffnen. Liste zeigt docHeinz, WikiHeinz, Studio, Filter (soweit benutzt) mit Datensatzzahl; „Letzte Sicherung“ steht noch auf „Noch keine …“.
- SB2: „Alles sichern“ tippen. Fortschritt, dann Meldung mit Dateiname `heinz-sicherung-<Datum>.heinzbak`; Datei liegt in Downloads; „Letzte Sicherung“ zeigt jetzt Datum und Uhrzeit. Dateigröße plausibel (eBooks eingerechnet).
- SB3: In Chrome nur zur Probe „Cookies und Websitedaten“ löschen (alle Zeiträume). Danach Hub › Einrichten › Sicherung › „Sicherungsdatei wählen“ › Datei › „Einspielen“ (zweimal tippen). Meldung „… eingespielt“. docHeinz zeigt die Bücher samt Leseposition, Mein Wiki die Seiten, Studio die Bilder, Einstellungen und Unterhaltungen sind da.
- SB4: Teilauswahl: nur einen Haken lassen, einspielen; nur dieser Bestandteil ist zurück.
- SB5: Eine auf die Hälfte gekürzte Datei (zum Beispiel per Terminal) wählen: Meldung „unvollständig“, nichts verändert.
- Nicht in der Datei (so gewollt): Wikipedia, Wörterbücher, Bedeutungssuche-Index, INCIheinz, API-Schlüssel (ohne Haken).
- MT1 (Modelle, MTP für E4B, nur wenn der Entwickler es testen will): In Termux `litert-lm serve --help` ausführen und prüfen, ob dort ein Schalter für Multi-Token-Prediction steht (Suche nach „speculative“). Ausgabe an den Strang Modelle schicken. Danach, falls vorhanden, Server mit dem Schalter starten und im Dashboard (CPU, gemma4-e4b) dieselbe Frage zweimal stellen (ohne und mit Schalter): T/s vergleichen. Erwartung laut Google bis etwa 1,5-fach auf der CPU.
## Picco (Strang AIUIheinz-Picco, 10.12.2026, nur simuliert getestet)
- Voraussetzung: Picco mit der Firmware aus dem Branch `heinz-dashboard` (CrossPoint-Fork, Menüpunkt „Dashboard“). Mit der normalen CrossPoint 2.0.0 findet Chrome kein Gerät.
- PC0 (ohne Picco): Update-Knopf, Hub › Werkzeuge › Picco. Reiter Einkaufsliste: „Milch, Brot, Käse“ eingeben, Enter: drei Einträge. Einen abhaken (durchgestrichen), App schließen und neu öffnen: Liste und Haken sind noch da. „Abgehakte entfernen“ und × gehen.
- PC1: Hub › Werkzeuge › Picco öffnen. Ohne Hinweisband (sonst: Chrome statt anderem Browser, Adresse `http://localhost:3000`).
- PC2: Am Picco „Dashboard“ öffnen. Am Handy „Verbinden“: Chrome zeigt die Geräteauswahl, „Picco-Heinz“ wählen. Zeile zeigt „Bluetooth: verbunden · bereit“.
- PC3a: Reiter Einkaufsliste, „An Picco senden“: Am Picco steht „Einkauf“, Uhrzeit, offene Einträge mit `[ ]`, abgehakte mit `[x]` darunter.
- PC3: Reiter Text, Titel „Test“, Text mit Umlauten und mehreren Zeilen (über 200 Zeichen, damit mehrere Rahmen gehen), „An Picco senden“. Am Picco erscheinen Titel, Uhrzeit und Text vollständig, Umlaute richtig.
- PC4: Picco-Dashboard schließen: Handy zeigt „nicht verbunden“; erneut öffnen und verbinden geht ohne neue Auswahl oder mit einer kurzen.
- PC5: Seite verlassen und zurück: Titel und Text sind noch da (Entwurf).
- PC6 (ab Picco-Firmware v0.2): Seite mit Titel senden, dann „Diese Seite am Picco löschen“ zweimal tippen (erster Tipp macht den Knopf rot). Am Picco verschwindet die Seite; Statuszeile „gelöscht · Akku …“.
- PC7 (ab Picco-Firmware v0.3): Liste senden, App trennen, am Picco zwei Artikel antippen (durchgestrichen). App wieder verbinden: Meldung „2 am Picco abgehakte Artikel übernommen“, die Artikel sind in der App abgehakt.
- PC8 (Notizen): Reiter Notizen, zwei Notizen anlegen (Titel ändern, Text schreiben), „‹ Alle Notizen“: beide mit erster Zeile in der Übersicht. Titel „Einkauf“ oder ein doppelter Titel: roter Hinweis, Senden gesperrt. App neu öffnen: Notizen sind noch da. Verbinden, „Alles senden“: am Picco erscheinen Einkaufsliste und beide Notizen als eigene Seiten.
- PC9 (Hub): Werkzeuge zeigen keine Kacheln Sheet und Einlesen mehr, 11 Kacheln in vier Reihen.
- PC11 (ab Picco-Firmware v0.5, Abgleich): Am Picco Dashboard öffnen, am Handy „Verbinden“. Ohne weiteren Tipp: Statuszeile kurz „Uhr gestellt“, danach „Abgeglichen um …: N Seite(n) gesendet, M gelöscht“; die Uhr am Picco stimmt mit dem Handy überein. Gleich nochmal trennen und verbinden: „Picco ist aktuell“, nichts wird gesendet. Eine Notiz ändern, am Picco auf die Zeile „Bluetooth: verbunden (tippen: abgleichen)“ tippen: nur diese Notiz kommt neu. Eine früher gesendete Notiz am Handy löschen (ohne Verbindung), dann verbinden: sie verschwindet auch am Picco. Mit Firmware v0.4 verbindet die App wie bisher ohne Abgleich.
- PC12 entfällt (11.12.2026): Die Kacheln der Picco-Startseite stehen ab Firmware v0.13 fest in der Firmware, der Knopf „Kacheln der Startseite“ ist entfernt.
- PC10 (Notiz löschen): Reiter Notizen, eine Notiz lange drücken: nur „„Titel“ löschen“ erscheint, kein Kopieren und kein Umbenennen. Antippen: Notiz weg; mit verbundenem Picco verschwindet sie auch dort. Kurz tippen öffnet die Notiz weiter zum Bearbeiten.
- PC13 (Kalender, 11.12.2026, nur simuliert getestet; Picco-Firmware ab v0.9 für die Kachel „Kalender“): In Google Kalender (am PC im Browser) › Einstellungen › den eigenen Kalender › „Geheime Adresse im iCal-Format“ kopieren. Hub › Einrichten: „Online erlauben“ einschalten. Picco-Seite › Reiter „Kalender“: Adresse einfügen (keine rote Zeile), „Jetzt abrufen“. Erwartet: „Abgerufen um …: N Termine in den nächsten 7 Tagen“; Vorschau unten zeigt „# Kalender“, „Heute, …“, ganztägige Termine zuerst, Zeiten in Ortszeit, keine Teilnehmer, keine Beschreibungen. Einen Termin mit Wiederholung (z. B. wöchentlich) und einen verschobenen Einzeltermin dieser Serie im Google Kalender anlegen, neu abrufen: beide stimmen. Zum Vergleich die Wochenansicht in Google Kalender daneben legen.
- PC14 (Kalender senden): Haken „Kalender an den Picco senden“, Picco › Dashboard öffnen, am Handy „Verbinden“. Erwartet: beim Abgleich wird der Kalender neu abgerufen und die Seite „Kalender“ gesendet; am Picco öffnet die Kachel „Kalender“ die Seite, Titel und Uhrzeit des Abrufs oben. Termin in Google Kalender hinzufügen, am Picco auf die Bluetooth-Zeile tippen (Abgleich): die Seite ist aktuell, es geht nur etwas hinaus, wenn sich der Inhalt änderte. Google liefert die geheime Adresse teils mit Verzögerung von Stunden: ein neuer Termin kann erst später erscheinen (bekannte Grenze).
- PC15 (Gleich): Termin in 30 Minuten anlegen (Google Kalender), Abruf und Senden wie PC14: am Picco erscheint die Seite „Gleich“ oben auf der Startseite (`! prio=1`). Nach dem Termin und dem nächsten Abgleich verschwindet sie wieder.
- PC16 (Kalender, Sicherheit): „Online erlauben“ ausschalten, „Jetzt abrufen“: Hinweis, nichts geht hinaus. Flugmodus ein, mit eingeschaltetem „Online erlauben“ abrufen und senden: Meldung „Kalender nicht aktualisiert“, die Seite am Picco bleibt, wie sie war. „Adresse entfernen“: Feld leer. Den Haken ausschalten und abgleichen: Seiten „Kalender“ und „Gleich“ verschwinden am Picco. Hub › Sicherung: Sicherungsdatei erzeugen und im Texteditor nach „private-“ suchen: die Adresse darf nicht darin stehen.

- PC17 (ab Picco-Firmware v0.14, Bücher per WLAN): Einmal am Picco unter „Übertragung“ den Handy-Hotspot (oder das Heim-WLAN) speichern. Hotspot einschalten. Picco-Seite verbinden, Reiter „Bücher“, ein EPUB wählen, „Buch an Picco senden“: am Picco steht kurz „WLAN: verbinde …“, dann „WLAN bereit: Bücher kommen“, am Handy läuft der Prozentwert hoch, danach „… ist auf dem Picco“. Das Buch steht in der Bibliothek. Die Statuszeile am Picco zeigt wieder Bluetooth. Gegenprobe: Hotspot aus und kein Heim-WLAN in Reichweite: nach etwa einer halben Minute die Meldung „kein gespeichertes WLAN erreicht“.
- PC18 (ab Picco-Firmware v0.14, Monatskalender): Kalender in der Picco-Seite eingeschaltet, Picco verbinden. Am Picco die Kachel „Kalender“ antippen: Monatsblatt des laufenden Monats, heute schwarz hinterlegt, Tage mit Terminen haben einen Punkt, darunter die Termine von heute. Einen anderen Tag antippen: seine Termine stehen darunter. Seitentasten oder Wischen blättern einen Monat weiter oder zurück; Termine sind etwa einen Monat zurück und drei Monate voraus da. Zurück führt zur Startseite. In der Seitenliste am Picco erscheint „_termine“ nicht.

- PC19 (ab Picco-Firmware v0.15, Buch mit einem Tipp): Am Picco nur das Dashboard offen, im Hub NICHT vorher verbinden. Picco-Seite, Reiter „Bücher“, EPUB wählen, „Buch an Picco senden“: der Hub verbindet selbst per Bluetooth, am Picco erscheint „Buch kommt“ mit dem Titel, dann „Wird übertragen“, am Ende „Buch ist da“. Antippen öffnet die Bibliothek, das Buch steht dort. Gegenprobe ohne erreichbares WLAN: am Picco „Nicht angekommen“, im Hub die Meldung.

- PC20 (Buch über den Heinz-Server, ab Picco-Firmware v0.15.3): Vorher im Hub „Aktualisieren“, damit `server.py` neu startet. Am Picco auf die Bluetooth-Zeile tippen, im Hub das EPUB senden. Lässt Chrome den direkten Weg ins Heimnetz nicht zu, steht kurz „Sende … über den Heinz-Server…“, danach „ist auf dem Picco“; am Picco „Buch ist da“. Bluetooth am Picco ist während der Übertragung kurz aus und kommt danach von selbst wieder.

- PC21 (Einkaufsliste „Alle auswählen“): Picco-Seite, Reiter Einkaufsliste mit einigen Einträgen. Über der Liste steht „Alle auswählen“. Antippen hakt alle ab, nochmal antippen nimmt alle Haken weg; sind nur einige abgehakt, zeigt das Kästchen einen Strich. Danach „Abgehakte entfernen“ leert die Liste. Bei leerer Liste ist das Kästchen weg.

## Szenenwerkstatt (Strang AIUIheinz-Szenenwerkstatt, 17.12.2026, nur simuliert getestet)
- SW1 (Figur anlegen): Im Hub „Werkzeuge“, nach unten wischen, „Szenenwerkstatt“, runder Knopf oben rechts („Neue Figur“), Karte „Kern“ antippen, Satz schreiben, „Speichern“. Erwartet: „Gespeichert ✓“ an der Karte; nach Zurück-Geste steht die Figur mit dem Satz in der Liste.
- SW2 (Regler): Reiter „Regler“, einen Regler ziehen. Erwartet: Stufe zählt mit, die Seite scrollt beim Wischen neben dem Regler normal.
- SW3 (Modell): Reiter „Modelle“, „Modellliste laden“, Standardmodell wählen. Erwartet: die Kennung steht in der Karte.
- SW4 (Figur als Text): Figur öffnen, unter „Figur als Text (JSON)“ „Anweisung kopieren“, in Claude oder Gemini einfügen, Figur erzählen, „fertig“, den JSON-Block kopieren, „Aus Zwischenablage einfügen“, „Übernehmen“ zweimal tippen. Erwartet: „Übernommen.“, Name, Karten und Regler sind gefüllt. „Person kopieren“ meldet „Kopiert, … Zeichen“.
- SW5 (Figurenfilter): Unter „Figuren“ oben ein Stück wählen. Erwartet: nur seine Besetzung; unter „Alle Stücke“ stehen die Stücknamen an der Figur.
- SW6 (Dialog): Reiter „Szenen“, „Neue Szene“, zwei Figuren und Ort wählen, „Dialog öffnen“, „1 Runde“, „Weiter“. Erwartet: erst links, dann rechts ein Beitrag, Text läuft mit; „Skript der Szene kopieren“ liefert „Name: Text“. Braucht Online, Schlüssel und Standardmodell.
- SW7 (Folgen): Im Dialog „Szene beenden“. Erwartet: „Was sich geändert hat“, je Figur „nimmt mit“, Wege A und B. „Diesen Weg spielen“, „Dialog öffnen“, „Dialog starten“: Die Figuren beziehen sich auf das Erlebte; in der Szenenliste steht die Fortsetzung eingerückt.
- SW8 (Stücke): Vorher Sicherung. Erwartet: Unter „Stücke“ dein Stück; darin Besetzung und beide Szenen, „Am Klostertor“ eingerückt, Dialoge und Folgen noch da. Im Dialog der Fortsetzung „Skript des Stücks bis hier kopieren“: beide Szenen nacheinander.
- SW9 (Fassung): Im Stück stehen die Kapitel 1 und 2 ohne Einrückung, an Kapitel 2 rechts A / B. Antippen wechselt die Szene. Eine geöffnete Szene bestimmt, welche Fassung das Stück danach zeigt. „?“ unter „Stücke“: Erklärseite mit zwei Grafiken.
- SW10 (Namen anonymisieren): Im Stück unter „Neue Szene“ den Haken setzen, je Figur „♂ Vorschlag“, mit „+ Name oder Ort“ einen Ort ergänzen. In einer Szene „Weiter“: Dialog zeigt nur die echten Namen.
- SW11 (Skript als Datei): In einer Szene ab Kapitel 2 unter „Skript als Datei“ nacheinander EPUB, Word, PDF. EPUB im Reader öffnen (Titel, Kapitel, Inhaltsverzeichnis), PDF: Druckdialog erscheint.
- SW12 (Gleisnetz, 29.12.2026, Zwei-Tipp-Weiche und Spur-Layout ergänzt, nur simuliert getestet): `git pull`, `bash start.sh`. Stück mit Verzweigung öffnen, unter „Szenen“ „Gleisnetz“ wählen. Prüfen: (1) Umschalter Liste/Gleisnetz, Wahl bleibt nach Neuladen; (2) aktive Linie glüht bernsteinfarben (heller im dunklen, satter im hellen Thema), gestrichelte Kästchen = ungespielt; (3) bei mehreren Zweigen wischt das Netz im Rahmen, die Seite scrollt nicht seitlich; (4) Zwei-Tipp-Weiche: 1. Tipp auf ein nicht leuchtendes gespieltes Kästchen wählt den Weg (kurzes Aufleuchten, kein Kästchen verschiebt sich, bei breitem Netz springt die Wischposition nicht zurück, Pfadleiste oben wechselt mit), 2. Tipp öffnet den Dialog (leere Szene: Vorbereitung), ein schon leuchtendes Kästchen öffnet sofort; (4b) bei einer Hauptkette mit ungespielten +B-Ästen reichen zwei Spalten ohne Seitwärtswischen; (5) gestricheltes Kästchen antippen legt den Zweig an (nur einmal, auch bei Doppeltipp) und öffnet die Vorbereitung; dort „Verwerfen & zurück“ (unverändert sofort, nach Änderung mit Rückfrage), danach wieder im Stück; (6) in der Liste: Hinweis „I / II“ nur bei Verzweigung, Weichen-Zeile nur mit der anderen Alternative.

### WS1 – WaveSpeed (Chat) (21.12.2026; Modellliste über die Weiterleitung am Handy bestätigt 14:16, 144 Modelle; Chat mit anthropic/claude-opus-4.7 antwortet, 14:17: bestätigt)
`git pull`, `bash start.sh`, Dashboard, Engine › „WaveSpeed (Chat)“ (Haken „Online erlauben“ an). Schlüssel: derselbe wie für Bilder, falls schon eingetragen, sonst unter wavespeed.ai/accesskey holen. Seit 21.12. läuft der Aufruf über die Weiterleitung `/relay/` des eigenen Servers (Handy: `git pull`, `bash start.sh` neu starten, damit `server.py` neu geladen wird; die Seite einmal neu laden, damit der neue Service Worker greift). Prüfen: (1) wird die Modellliste geladen oder erscheint ein Fehler (Fehlertext nennen: HTTP 404 = es gibt keine Liste unter diesem Endpunkt), (2) eine Nachricht an `anthropic/claude-opus-4.7` oder ein anderes Modell der Liste, (3) Fehlertext bei falschem Schlüssel. Ergebnis bitte nennen.

### WS2 – WaveSpeed Bilder: Modellliste, freie Modell-ID, LoRA, Zusatzparameter (21.12.2026, nur simuliert getestet)
`git pull`, `bash start.sh` (Weiterleitung nötig), Dashboard › Bilder, Engine WaveSpeed, Schlüssel und „Online erlauben“ an. Prüfen: (1) steht unter dem Modellfeld „WaveSpeed-Liste: N Bildmodelle (von M)“ — sonst bitte den Text nennen (zum Beispiel „Liste nicht lesbar (Felder: …)“ oder „nicht geladen (HTTP …)“), (2) ein Modell aus der Liste wählen und ein Bild ohne LoRA erzeugen, (3) ein LoRA-Link (ohne Token) mit Stärke 1 für `flux`, (4) ein Zusatzparameter wie `{"seed": 42}`, (5) Kostenzeile: bei Modellen außer `moss` „Preis unbekannt“, eigenen Preis kannst du eintragen.

### MK1 – Modellkompass (21.12.2026, nur simuliert getestet)
`git pull`, `bash start.sh`, im Browser `http://localhost:3000/tools/modellkompass/index.html` (Hub-Eintrag folgt). Prüfen: (1) Ohne „Online erlauben“: Hinweisfeld, Taste „↻ Listen aktualisieren“ gesperrt, lokale Ollama- und LiteRT-Modelle stehen in der Liste. (2) Zweck antippen: unter dem Filter erscheinen bis zu 5 Vorschläge (geprüft mit Quelle, sonst „Vorschläge nach Merkmalen“, höchstens 2 je Vermittler); die Listen sind zu, Vermittler antippen öffnet sie, nach 20 Modellen „Mehr anzeigen“. (3) Modell antippen: Eckdaten mit Herkunft, „Was du einstellen kannst“, Felder des Request-JSON; „Merken“ und Bewertung bleiben nach Neuladen. (4) Mit „Online erlauben“ und Schlüssel „Online-Listen laden“: Listen von Google, OpenRouter, Groq; Datum der Kopie erscheint; Flugmodus: Liste bleibt sichtbar. (5) Reiter „Werte erklärt“, EN und DE; die Felder des Request-JSON mit dem Dashboard vergleichen. (6) Optional: CORS-Probe `tools/models/cors-probe.*` für LMArena und OpenRouter-Daten (Stufe 2).

**MK1 Nachtrag (Fachgebiet, nur simuliert getestet):** Unter „Fachgebiet“ Medizin, Recht, Code oder Finanzen antippen. Erwartet: Hinweis zum Fachgebiet mit Quelle; passende installierte Modelle (etwa `qwen2.5-coder:7b` bei Code) stehen oben; darunter „Bekannte Fachmodelle, die in deinen Listen fehlen“. Ohne passendes Modell: der Satz, dass keines deiner Modelle ein bekanntes Fachmodell ist.

**MK1 Nachtrag (OLED-Umbau 22.12.2026, nur simuliert getestet):** Schwarzer Grund ohne graue Flächen in Kopf, Reitern, Karten und Eingabefeldern; aktiver Reiter und aktive Filter leuchten nur als Umriss. „Zweck“ und „Filter“ öffnen je eine Schublade (nur eine zur Zeit, kein seitliches Scrollen), „Filter“ trägt eine Zahl für aktive Filter. Statuszeile: „↻ Listen aktualisieren“ und „Stand: Datum · Fehler: n“; Antippen der Stand-Taste klappt die Einzelheiten auf. Vermittler: schwarze Karte mit grünem Punkt, Zähler und Pfeil.

### ST7 – Frei gesprochene Aufnahme (26.12.2026, Strang AIUIheinz-Sprache, nur simuliert getestet)
`git pull`, `bash start.sh`, Stimmen › neue Stimme: Haken „Frei sprechen“, im Dialekt aufnehmen, speichern, Hörprobe mit Dialekttext („I gang jetzt hoim“). Klingt es nach dir und nach Allgäu? Mit `[strong Allgäu accent]` vergleichen.

### ST4 – Eigene Stimme im Dashboard und in docHeinz (26.12.2026, Strang AIUIheinz-Sprache, nur simuliert getestet)
`git pull`, `bash start.sh`; „me“ unter Stimmen als Standardstimme. Prüfen: (1) Dashboard, lange Antwort, Vorlese-Knopf: Frage mit Kosten, Ton, „KI-Stimme“; hörbare Pausen zwischen den Abschnitten?; (2) derselbe Knopf hält an; (3) docHeinz, „Vorlesen“: Stimme, Seitenblättern, Pausen; Pause und Fortsetzen; (4) in docHeinz eine Gerätestimme wählen und zurück; (5) Heinz Chat: Lautsprecher unter der letzten Antwort, sonst wie (1) und (2); neue Nachricht während des Vorlesens hält an; (5a) Flugmodus: docHeinz meldet den Fehler und liest mit der Gerätestimme weiter; (6) Kosten bei OpenRouter ansehen.

### ST3 – KI-Stimme und Hörprobe (26.12.2026, Strang AIUIheinz-Sprache, nur simuliert getestet, nie mit Schlüssel)
`git pull`, `bash start.sh`, Hub › Einrichten › Stimmen; „Online erlauben“ an, OpenRouter-Schlüssel gesetzt. Prüfen: (1) „me“ als Standardstimme, kurzer Satz, „Sprechen“: Kostenhinweis, dann Ton; (2) noch einmal: sofort, ohne neue Kosten; (3) Hörprobe mit Fish S2.1 Pro, HeyGen, Seed: was klingt nach dir, gutes Deutsch? Fehlermeldungen abschreiben; (4) HeyGen: Tempo/Tonhöhe normal (PCM-Rate ist angenommen)? (5) Haken „ohne Datenspeicherung“: bleibt ein Modell? (6) „Online erlauben“ aus: gespeicherter Satz läuft, neuer Satz spricht die Browser-Stimme; (7) OpenRouter-Kosten mit der Schätzung vergleichen.

### ST2 – Aufnahmeassistent (26.12.2026, Strang AIUIheinz-Sprache, nur simuliert getestet)
`git pull`, `bash start.sh`, Hub › Einrichten › Stimmen › „Neue Stimme aufnehmen“. Prüfen: (1) fragt der Browser nach dem Mikrofon; (2) bewegt sich der Pegel beim Sprechen; (3) Aufnahme etwa 20 s nach Vorlage, „Anhören“: klar, richtige Lautstärke, Anfang und Ende vollständig; (4) stimmen die Hinweise (leiser Raum ohne „Störgeräusche“, lauter Raum mit); (5) einmal mit Rauschfilter vergleichen; (6) speichern, neu laden, „Anhören“, dann löschen; (7) während der Aufnahme App wechseln: Aufnahme endet; (8) Flugmodus: alles geht.

### ST1 – Stimmen, Browser-Stimmen (25.12.2026, Strang AIUIheinz-Sprache, nur simuliert getestet)
`git pull`, `bash start.sh`, Hub › Einrichten › Stimmen. Prüfen: (1) welche Stimmen erscheinen für Deutsch und Englisch, mit „auf diesem Gerät“ oder „Netzstimme“; (2) „Sprechen“ mit „Automatisch“ und mit einer gewählten Stimme; (3) Tempo ändern; (4) „Stopp“ bei einem langen Text; (5) Flugmodus: spricht die Offline-Stimme; (6) Standardstimme bleibt nach Neuladen.

## ST8 – Seite „Stimmen“ mit drei Tabs (AIUIheinz-Sprache, 26.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Stimmen öffnen: Tab „Vorlesen“ ist offen, „Sprechen“ geht.
2. „Meine Stimmen“: Lautsprecher spielt und hält an; Papierkorb fragt erst nach.
3. „Neue Stimme aufnehmen“: Liste verschwindet, Aufnehmen wird rot, Punkte und Laufzeit laufen mit; „Abbrechen“ führt zurück.
4. Bei einer Stimme mit einer Aufnahme „Verbessern“: Text 2 (Zischlaute) erscheint; aufnehmen, speichern, „2/3 Aufnahmen“. Danach klingt „Sprechen“ (mit Netz) mit beiden; in der Hörprobe gegen „nur erste Aufnahme“ vergleichen.
5. „KI & Hörprobe“: Testsatz ändern, er steht auch unter „Vorlesen“; Kostenhinweis erscheint beim Start sichtbar.

## BF1 – Buchfrage: ganzes Buch fragen (27.12.2026, Strang AIUIheinz-Buchfrage, nur simuliert getestet)
`git pull`, `bash start.sh`, Hub › Werkzeuge › Buchfrage. „Online erlauben“ an, OpenRouter-Schlüssel gesetzt. Prüfen, einzeln:
1. Ein Buch aus docHeinz wählen: erscheinen Abschnitte, Zeichen und Token?
2. Ein günstiges Modell mit großem Fenster wählen, Frage stellen: Kostenschätzung vor dem Senden, Kosten danach.
3. Antwort: „Zitate im Buch gefunden“ oder „NICHT BELEGT“? Antippen eines Zitats öffnet die Stelle mit Markierung.
4. Ein PDF importieren (Seitenzahlen), eine Nachfrage stellen (Cache-Anteil in der Kostenzeile).

## BF2 – Buchfrage: Fundstellen (27.12.2026) – am Handy bestätigt 27.12.2026, 15:26 (Entwickler: „funktioniert“)
`git pull`, Buchfrage neu laden. Einzeln prüfen: (1) „Fundstellen“, mehrere Bücher ankreuzen: erscheint „… Bücher bereit“? Wie lange dauert es? (2) Frage mit Wörtern aus dem Buch: passen die Stellen unter „Das bekommt die KI zu sehen“? (3) Kosten danach.

## ST9 – Testblatt für Laut-Hinweise (AIUIheinz-Sprache, 29.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Stimmen › „Testblatt“: passen die vier Tabs nebeneinander?
2. „Online erlauben“ an, eigene Stimme und Fish S2.1 Pro wählen, Lautsprecher bei „Lachen“: Kostenhinweis, dann Ton.
3. Bewerten, Seite neu laden: Wertung bleibt, „Bisher brauchbar“ und „Kopieren“ gehen.
4. Welche Schreibweise klappt je Geräusch? Bitte die Liste aus „Bisher brauchbar“ schicken. **Am Handy durchgeführt 29.12.2026** (Liste in `OLLAMA_UND_MODELLE.md`).

## XY1 – XY-Pad (AIUIheinz-Design, 29.12.2026, nur simuliert getestet, Maus statt Daumen)
`git pull`, `bash start.sh`. Einzeln prüfen:
1. Dashboard › Menü › Modell & Person › Ton: Pad oben. Mit dem Daumen ziehen: scrollt die Seite dabei mit (soll nicht)? Folgen Top-P (waagerecht) und T° (senkrecht) live, bleiben sie nach dem Loslassen stehen, leuchtet die LED am Reiter „Ton“?
2. Person wechseln (Wilson, Code): springt der Griff auf die Werte der Person? Reglerkarte von Hand verschieben: wandert der Griff mit?
3. Modell mit gesperrtem Parameter wählen (zum Beispiel Cloud-Modell ohne Top-P, falls vorhanden): ist die Achse am Pad gedimmt und eingefroren?
4. Szenenwerkstatt › Figur › Regler: Pad über den Reglerkarten, Griff rastet auf fünf Stufen (kurze Vibration beim Stufenwechsel?). Zahlen und Lesekarten darunter folgen; nach Neuladen steht der Griff wieder auf den Stufen.
5. Companion Admin › Verhalten › Wesen: dasselbe Pad für frech und eigensinnig; Stufensätze unter den Reglern folgen.
6. Hub › Werkzeuge › Design-Katalog: Baustein „XY-Pad“ in Dunkel und Hell, EN und DE, ohne seitliches Scrollen.

## ST10 – Hörspiel: geprüfte Signalwörter und Pausen (AIUIheinz-Sprache, 29.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hörspiel › Takes › Stift: die Gruppe „Mit deiner Stimme geprüft“ ist offen.
2. Mitten in einen Take „Pause 2 s“ setzen, speichern: der Take ist geteilt, dazwischen „Pause 2 s“. Beide Teile erzeugen, MP3 exportieren: ist die Stille zu hören?

## RB1 – Rezeptblock: erster Zettel – Rückmeldung 29.12.2026, 20:14: „funktioniert alles super“

### Prüfpunkte RB1 (AIUIheinz-Rezeptblock, 29.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hub › Werkzeuge: Rezeptblock ist da; „Hörspiel“ liegt auf Seite 2 (wischen und Punkte antippen).
2. „Zettel fotografieren“: öffnet die Kamera, das Foto steht richtig herum?
3. Cloud-Modell wählen (Online an): denselben Zettel mit zwei bis drei Modellen lesen. Je Modell notieren: Lesefehler (vor allem Zahlen), Dauer, Kosten.
4. Lokal: `gemma4-e2b` (LiteRT-LM, `litert-lm serve --cors-origin http://localhost:3000`) und, falls angeboten, `gemma4:e2b` in Ollama: liest es deine Handschrift?
5. Zwei Fotos zu einer Notiz, Ordner „Sonja Rezepte“, speichern, App neu laden: Notiz und Fotos noch da?
6. „Online erlauben“ aus mit Cloud-Modell: Einlesen ist gesperrt.

## RB2 – Rezeptblock: suchen, ordnen, exportieren (29.12.2026, nur simuliert getestet)

1. `git pull`, Rezeptblock neu laden: die bisherigen Notizen sind noch da.
2. Suche mit einem Wortteil (z. B. „wachs“), dazu Art und Schlagwort filtern.
3. Notiz antippen: Leseansicht mit Fotos; „Als Markdown speichern“ (wo landet die Datei?) und „Kopieren“.
4. „Ordner verwalten“: Ordner umbenennen, zwei Notizen verschieben.
5. Neue Notiz einlesen, ohne Speichern die App wechseln und die Seite neu laden: „Ungespeicherte Notiz weiterbearbeiten“ erscheint?

## RB3 – Rezeptblock: ganze Buchseite (29.12.2026, nur simuliert getestet)

Befund 21:10: bei einer zweispaltigen Kochbuchseite kam nur die linke Spalte (Zutaten) an; Titel, Einleitung, Anleitung und Kasten fehlten. Modell: Gemini 3.5 Flash (Entwickler 21:15), mit dem alten Leseauftrag.

1. `git pull`, Rezeptblock neu laden, die Notiz öffnen: „Bearbeiten“ › „Fotos neu einlesen“ › „Einlesen“.
2. Stehen Titel, Anleitung (alle Absätze als Schritte), beide Soßen und der Kasten da?
3. „Speichern“: es bleibt bei einer Notiz.
4. Bitte das Modell zum Lesen und zum Gliedern nennen.

## RB4 – Rezeptblock: neue Oberfläche, Einstellungen, JSON (29.12.2026, nur simuliert getestet)

1. `git pull`, Rezeptblock neu laden: eigene Kopfzeile, unter dem Zahnrad Sprache und Schlüssel.
2. Einstellungen: „Speichern und testen“ mit dem echten Gemini-Schlüssel.
3. Notiz bearbeiten: Menge tippen (Ziffernblock?), Einheit ganz lesbar, „⋯“ an Zeile und Modul, „→ Modul“ bei „Nicht zugeordnet“.
4. Bleibt die Speichern-Leiste sichtbar, auch mit offener Tastatur?
5. „Alles exportieren (JSON)“ und wieder importieren: „übersprungen“, keine Doppelten.

## RB5 – Rezeptblock: zwei Spalten und Umrechnen (30.12.2026, nur simuliert getestet)

1. `git pull`, Rezeptblock neu laden, einen Zettel mit zwei Mengenspalten einlesen (alte Notiz: „Fotos neu einlesen“).
2. Stehen beide Werte in der richtigen Zeile und Spalte? Bitte Modell nennen.
3. Notiz öffnen › „Mengen umrechnen“: Ergebnis an zwei Zutaten nachrechnen; Seite neu laden, bleiben die Werte?

## RB6 – Rezeptblock: Mengen speichern, zwei Rezepte teilen (30.12.2026, nur simuliert getestet)

1. Notiz umrechnen › „Neue Mengen ins Rezept speichern“: steht die Spalte „für …“ da? Noch einmal umrechnen: neue Notiz?
2. Kalenderseite (Reinigungsgel + Shampoo) neu einlesen: erscheint „In 2 Notizen teilen“? Modell nennen.
3. Alte Notiz: „Bearbeiten“ › am Modul „⋯“ › „In eigene Notiz speichern“.

## RB7 – Rezeptblock: Zurück, Plus/Minus, Ziehen (30.12.2026, nur simuliert getestet)

1. Notiz öffnen: Pfeil oben und Zurück-Geste führen zur Liste, erst dort aus dem Tool.
2. Bearbeiten: „−“/„+“ antippen und halten; Seite scrollen mit dem Finger auf einem Knopf darf nichts ändern.
3. Am „⠿“ eine Zutat ziehen, auch über den Bildschirmrand hinaus und in ein anderes Modul.

## RB8 – Rezeptblock: Ordner und Einheiten (30.12.2026, nur simuliert getestet)

1. Ebenen-Symbol: neuen Ordner anlegen, Notizen ankreuzen, Zielordner antippen; App neu laden, bleibt ein leerer Ordner stehen?
2. In der Liste „⋯“ › „In Ordner verschieben …“.
3. Bearbeiten: Einheit antippen, es erscheint die Auswahl ohne Tastatur.

## RB9 – Rezeptblock: Auswählen und Verschieben (30.12.2026, nur simuliert getestet)

1. „Auswählen“, mehrere Notizen, „Verschieben“, Ordner suchen; Zurück-Geste beendet die Auswahl.
2. Filter „Alle Ordner“: einen Ordner wählen; die Liste zeigt nur dessen Rezepte.

## RB10 – Rezeptblock: Text oder Link (30.12.2026, nur simuliert getestet)

1. Rezepttext kopieren, Dokument-Symbol, „Aus Zwischenablage“ (Chrome fragt einmal nach der Erlaubnis), „Gliedern“.
2. Adresse einer Rezeptseite einfügen, „Seite holen“, Überflüssiges löschen, „Gliedern“; in der Leseansicht steht die Quelle. `server.py` ist unverändert.

## RB11 – Rezeptblock: Schnellerfassung und Warteschlange (30.12.2026, nur simuliert getestet)

1. Einmal normal einlesen (Modell ist dann gemerkt), „Schnellerfassung“ einschalten, zwei Zettel nacheinander fotografieren: beide erscheinen als „ungeprüft“.
2. Flugmodus an, einen Zettel fotografieren, App neu laden: Eintrag bleibt. Flugmodus aus: wird gelesen.
3. Während des Lesens App wechseln: läuft es weiter, oder steht ein Fehler da („Jetzt lesen“)?

## MP1 – Mischpult (30.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hub › Werkzeuge: Kachel „Mischpult“ auf der zweiten Seite.
2. Mit Ollama mischen (Ziel Straffen, Kürzer 2): kommt nur der umgeschriebene Text, stimmt die Markierung? Modell und Dauer nennen. Dasselbe mit LiteRT-LM.
3. Skeptiker 2: hängen die Einwände sauber unter dem Text?
4. Punkt im Feld mit dem Daumen ziehen: folgen die Regler, scrollt die Seite dabei nicht?
5. Zu einer anderen App wechseln und zurück: Text und Ergebnis noch da?
6. „Ins Postfach“, dann WikiHeinz › Mein Wiki: erscheint die Rückfrage?

## TB1 – Tonband (30.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hub › Werkzeuge, zweite Seite: Kachel „Tonband“.
2. Aufnehmen (Mikrofon erlauben), beenden, abspielen. App neu öffnen: Aufnahme noch da? „Ton speichern“ liefert eine abspielbare Datei?
3. Während einer Aufnahme Bildschirm aus oder App wechseln: läuft sie weiter, stoppt sie, geht etwas verloren?
4. Mit dem Tastatur-Diktat im Flugmodus in „Transkript“ sprechen: geht das offline?
5. Echten Text „Bereinigen und gliedern“: stimmen die Kernaussagen? Einmal mit Modell nacharbeiten (Modell und Dauer nennen).
6. „Ins Postfach“ (WikiHeinz), dann Mein Wiki: erscheint die Rückfrage, auch beim markierten Zitat?

## SK1 – Satzkasten (30.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hub › Werkzeuge, zweite Seite: Kachel „Satzkasten“.
2. Titel und etwas Text eintragen: Vorschau oben zeigt beides.
3. Punkt im Feld mit dem Daumen ziehen: ändert sich das Blatt flüssig, scrollt die Seite dabei nicht?
4. „Buchcover“ und „1-Bit Floyd“ wählen, Punkt ziehen: ruckelt es? (größtes Format, rechnet am längsten)
5. „Bild hinzufügen“ mit einem Foto: erscheint es? App wechseln und zurück: Text und Bild noch da?
6. PNG, SVG, PDF speichern und öffnen: sehen sie aus wie die Vorschau? Ist unten etwas abgeschnitten oder verdeckt?
7. PNG auf das BOOX-Tablet bringen: welches Dithering ist dort am besten lesbar?

## LB1 – Feld-Logbuch (31.12.2026, nur simuliert getestet)

1. `git pull`, `bash start.sh`, Hub › Werkzeuge, zweite Seite: Kachel „Feld-Logbuch“.
2. „Kamera“: Foto aufnehmen. Ist danach noch alles Eingetippte da (Android kann die Seite beim Kameraaufruf entladen)?
3. Mehrere Fotos aus der Galerie, eine Tondatei (Rekorder-App) laden und abspielen.
4. Speichern, Seite neu öffnen, suchen, öffnen: alles noch da?
5. „.epub exportieren“ und in docHeinz oder einer Lese-App öffnen: Fotos und Absätze richtig?
6. „KI-Analyse“ mit einem Foto und lokalem Bildmodell (Modell und Dauer nennen).
7. „Ins Postfach“, dann WikiHeinz › Mein Wiki: erscheint die Rückfrage mit Herkunft „logbuch“?
