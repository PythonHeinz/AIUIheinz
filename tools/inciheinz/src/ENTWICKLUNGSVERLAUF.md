# INCIheinz – Entwicklungsverlauf und Entscheidungen (Stand 05.11.2026, ergänzt um Rezeptbuch)

Zweck: Hintergrund für andere Chats, damit sie nicht nachfragen müssen, warum etwas so ist. Quelle: Chat „INCIheinz“ (Hauptentwicklung). Maßgeblich bleibt der Code im Repo.

## Rahmen
- Privates Rohstofflager für Naturkosmetik, rein Lager (kein Rezept, keine Wirk-/Gesundheitsversprechen; Rezeptbuch ist als eigenes späteres Modul geplant, ebenfalls ohne Wirkversprechen).
- Erste App einer geplanten „Heinz“-Familie; erste Nutzerin ist die Freundin des Entwicklers (trägt Katalogartikel ein, die sie besitzt, und gibt Mengen ein; realistisch nur wenige Artikel mit Menge 0).
- Daten nur auf dem Gerät. Tests auf Pixel 9 Pro über GitHub Pages. Neue Versionen kommen per Update-Hinweis oder beim zweiten App-Start.
- Sprachen: Quelle Deutsch, EN/ES per Übersetzungstabelle (nicht muttersprachlich geprüft).

## Store-Entscheidungen
- Google Play zuerst, Konto legt der Entwickler an (neue persönliche Konten: Closed Test mit 12 Testern über 14 Tage). Apple später (Cloud-Build ohne Mac möglich, aber bezahlte Mitgliedschaft und Testgerät nötig; vorhanden: iPhone SE, Firmen-iPhone, altes iPad Pro).
- Keine reine Web-Hülle: Es muss eine echte native App mit nativer Speicherung/Kamera sein.
- Vorerst keine Portierung, weiter Web-Version testen und ausbauen. Gefälschte Testberichte für die 12 Tester wurden abgelehnt.
- Details: PORTIERUNG.md, STORE_VORBEREITUNG.md.

## Entscheidungen je Seite
**Tabs/Seiten:** Lager, Eingabe (früher „Scannen“; Name gewählt: kurz, griffig), Neu, Einkauf, Mehr. Eingabe enthält „Code scannen“, „Produktseite lesen“, manuellen Code. Foto-Einträge zusammengefasst, „Neu“ legt mit Foto an.
**Mehr-Menü:** Arbeiten (Etiketten & Druck, Bestellliste, Statistik), Daten (Import, Export, Sicherung, Katalog aktualisieren), App (Einstellungen, Anleitung, Info). Import/Export/Sicherung getrennt; Import erklärt Formate und bietet Vorlage; Export nur Tabellen (xlsx/csv/pdf/txt); „Alle Daten löschen“ liegt versteckt unter Sicherung (Gefahrenbereich).
**Einkauf:** Hinzufügen zur Einkaufsliste nur aus Einkauf oder Artikelseite. Packungsgrößen als Auswahl-Chips. Kein „–“ bei leeren Werten.
**Lager-Liste:** feste Spaltenbreiten (kein Springen beim Sortieren), Artikelname fett, klar lesbar, nie kleiner, Zeilenumbruch erlaubt. Standardansicht Name + Menge. Bis zu drei Spalten, sortierte Spalte wird ergänzt. Leere Werte als leere Zelle. Suchfeld mit Hinweis erst beim Fokus (App soll ruhig sein, keine selbst wechselnden Texte). „Zurücksetzen“-Link unten (nur sichtbar, wenn etwas vom Standard abweicht): setzt Filter, Suche, Spalten, Sortierung zurück. Filter „Lücken finden“ mit kurzen Labels (Ohne Menge, INCI ungeprüft …).
**Statussymbole (Ampel) unter dem Namen, immer sichtbar:** INCI geprüft, Menge unter Minimum, nicht vorrätig, Haltbarkeit (Kalender/Wecker-Symbol). Farben grün/amber/rot/neutral; Tippen zeigt Text. Es gibt bewusst keine Statusspalte „INCI“ in der Liste. Das Haltbarkeitsdatum bleibt als Spalte (Sortierung „Nächstes Ablaufdatum“), der Haltbarkeitsfilter bleibt. Export enthält alle Spalten.
**Rückmeldung:** Routineänderungen als Toast oben (1,8 s). Undo-Leiste (6 s, mit ✕) nur bei zerstörenden Aktionen; Undo über Schnappschuss. Duplikate werden erkannt.
**Statistik:** Kacheln; Vollständigkeits-Ring wechselt die Farbe nach Prozent (rot <40, orange <65, gelbgrün <80, grün ab 80). Konfigurierbare Kachelbibliothek ist Idee für später (IDEEN_SPAETER.md).
**Eingabefenster/Tastatur:** Viewport `interactive-widget=resizes-content`, Fenster passen sich der sichtbaren Höhe an, Eingabefeld scrollt nach oben, damit Treffer sichtbar bleiben (auf dem Pixel noch zu bestätigen).
**Katalog:** 1006 Stoffe, 25 „geprüft“; Regeln in regeln.md (keine fremden Texte, keine Preise, Quelle intern, „geprüft“ nur mit Datenblatt/Etikett oder zwei unabhängigen Quellen). Pflege durch weitere Chats; Ziel: ausgelieferte Version mit vielen geprüften Metadaten.

## Designprinzipien des Entwicklers
- UX soll Tabellen-Eindruck ausblenden; Symbole statt Spalten, wo möglich.
- App ruhig halten; wenig „…“; Hilfetexte nur bei Bedarf.
- Zerstörende Aktionen nie prominent, immer mit Undo.
- Lesbarkeit vor Dichte.

## Technik (Kurzfassung, Details UEBERGABE.md)
Einzel-HTML-PWA, Vanilla-JS, IndexedDB. Build: tpl5_pre6.html → patch7.py (R-Patches, js7–js17, p7b.py) → patch6.py → patch4.py (i18n7.py) → build_netlify.py. Fallstricke siehe UEBERGABE.md.

## Offene Punkte
Design-Reviews je Seite (Lager, Eingabe, Neu, Einkauf, Mehr), Rezeptbuch (inkl. Zutaten-Querauswertung), Produktetiketten-Bereich, Fotos getrennt speichern, automatische Sicherung, Barrierefreiheit, EN/ES-Prüfung, Dichte in Statistik/Gefäßen, eigene Domain, Hinweis „vor Version 1.0“ entfernen, Migration der Netlify-Daten der Freundin, dunkles Design, Symbolsatz, INCI-Prüfung des Katalogs.

## Rezeptbuch (Entscheidungen, 05.11.2026)
- **Eigener Bereich, kein Menüeintrag:** Kopf mit Logo mittig und darunter Register „Lager | Rezeptbuch“, damit die Nutzerin immer sieht, wo sie ist. Rezeptbuch hat ein warmes Papier-Theme, bleibt aber dieselbe App (gleiche Bausteine, gleiche Bedienlogik). Kein Umschalter, der Verwechslung begünstigt; bei ungespeicherter Arbeit wird vor dem Wechsel gefragt.
- **Aufbau wie eine Bedienungsanleitung:** Pflicht sind nur Name und Zutaten. Alles weitere sind Module aus einer Auswahl (Phase A–D oder eigene, Arbeitsschritt, Hinweis, Abfüllung, Haltbarkeit, Notiz), je mit Titel und zwei, drei Sätzen. Die App liefert Titel für einen Standard-Ablauf, aber keine inhaltlichen Empfehlungen (keine Temperaturen, keine Haltbarkeitsschätzungen).
- **Versionen sind zwingend:** Jedes Speichern erzeugt eine neue Version mit Notiz „Was hast du geändert?“ und automatischer Differenz. Begründung: Wer gern mischt, dokumentiert nicht; mit minimalem Aufwand entsteht ein Verlauf, der später auch eine KI-Auswertung ermöglicht („warum zieht die Creme nicht ein“). Eine Version wird nie überschrieben.
- **Charge statt nur Rezept:** Beim Mischen entsteht eine Charge (Ist-Einwaage, Bewertung, Notiz), verknüpft mit genau einer Version. So ist belegt, welche Version wirklich gemischt wurde.
- **Rechner:** Jedes Mengenfeld ist ein Anker. Wer nur 27 g einer Zutat hat, trägt 27 dort ein; Gesamtmenge und alle anderen Zutaten rechnen sich neu. Zusätzlich: Gesamtmenge vorgeben, „reicht für bis zu X g“.
- **Mischbarkeit:** Ampel je Zutat; Rezept „mischbar“ oder „es fehlt: …“; Seite „Mischbar“ (jetzt / fast). Fehlendes lässt sich auf die Einkaufsliste setzen.
- **Lagerabzug nur nach Bestätigung:** Gemischt gilt als verbraucht, unabhängig vom Erfolg. Abzug mit Undo; Wahl „nur Charge speichern“ bleibt möglich.
- **INCI-Deklaration:** Entwurf aus den Rohstoffen, nach Anteil sortiert, mit Warnung bei ungeprüfter INCI. Verkaufsargument der App; Etikettendruck aus dem Rezept folgt.
- **Sicherheitshinweise der Rohstoffe:** nur im Druck (Rezeptkarte), nicht während des Mischens. Quelle sind eigene Formulierungen im Katalog (Feld `sh`), nie Fremdtexte.
- **Geschäftsmodell (Absicht des Entwicklers):** kein Abo-Zwang; kleiner Einmalbetrag für lebenslange Nutzung oder niedriger Monatspreis. Nutzer können Inhalte (Verwendung, Wirkung) selbst per Kamera oder eingefügtem Text mit dem Lager abgleichen und selbstbestimmt festhalten, weil Quellen sich unterscheiden. Das ist die Nische der App.

## Testdaten (Rezeptbuch) und Katalog 1.1.0 – 2026-11-05
- Katalog 1.1.0: +14 Rohstoffe (K1032–K1045; z. B. Joghurtpulver, Reismehl, Inulin, Maltodextrin, Calciumchlorid, Erythrit, Lactobionsäure, Magnesiumascorbylphosphat, Hydrolysiertes Erbsenprotein, Phytosphingosin, Wiesenschaumblumenöl, Crambeöl, Buritiöl, Kokoswasser), alle „ungeprüft“, INCI aus Fachwissen, nicht belegt. Quelle: Abgleich der Rohstoffe aus Buch (Käser) und humblebee-Enzyklopädie mit dem Katalog; er deckte fast alles schon ab. Aus den Quellen wurden nur Rohstoffnamen genutzt, keine Rezepte und Texte.
- Neuer Build-Schritt: build_netlify.py bettet die CAT-Liste jetzt aus src/katalog_master.json ein (vorher aus der alten index.html).
- Testdaten: 27 eigene Beispielrezepte (src/testdaten/gen.py → src/proto/testdaten.js, js20.js). Mehr › Einstellungen (nur Expertenmodus) › „Testdaten laden“ / „Testdaten entfernen“. Lädt Rezepte (Version 1, Hinweis „nicht geprüft, nicht zum Nachmischen“) und die nötigen Rohstoffe in üblichen Packungsgrößen (Markierung demo:true bei Rohstoff, demo:Schlüssel beim Rezept); vorhandene Rohstoffe bleiben, nur fehlende Dichte wird ergänzt. Rückgängig-Leiste vorhanden. Test: src/tests/t60.js (alle Rezepte mischbar, INCI vollständig, Entfernen, Rückgängig).
- Nie automatisch für normale Nutzer geladen.

## QA-Auswertung Rezeptbuch (06.11.2026)
Aus einem externen Bericht (Video-Auswertung) übernommen: Mischbar-Logik (Menge eingetragen = verfügbar, solange sie reicht; fehlende Dichte zählt nicht als „nicht vorhanden“, Hinweis mit Eintrag per Tipp in Rezeptansicht, Werkbank und Abschluss; Zustand „Menge offen“ nur wenn gar keine Menge eingetragen ist; Wasser frei), Filter-Chip „Mischbar“ entfernt (Tab bleibt), Ziffern mit tabular-nums, Hinweis-Modul startet mit „Achtung“ (Chips Achtung/Tipp/Sicherheit), Modulkarte mit Icon-Leiste ▲ ▼ 🗑 (44 px) und „+“ zum Einfügen an Ort und Stelle, Auto-Häkchen und Enter-Weiterschalten in der Werkbank, Lagerabzug standardmäßig aus wenn nichts abziehbar, Mehr-Menü im Rezeptbereich (Rezeptbuch drucken, Rezepte sichern), kompakte Versionsliste mit Aufklappen, Speichern-Dialog mit einklappbarer Notiz.
Verworfen: „In aktueller Version überschreiben“ (widerspricht der Versionierung: jedes Speichern = neue Version), Bottom-Bar auf 3 Tabs, Anker-Schloss (Anker-Rechner existiert, Mengenfelder nur sichtbarer gemacht). Die Charge-Notiz war entgegen dem Bericht schon editierbar; eingewogene Mengen bleiben bewusst gesperrt. Test: src/tests/t62.js.

## Mengenmodell (06.11.2026, Hauptchat)
- **Gesamtmenge (`total`) ist die einzige Wahrheit.** Gefäße beschreiben nur Verpackungsart, Nenninhalt und Lagerort; sie ändern die Menge nie. Anders als vorher gibt es keinen Füllstand je Gefäß und keine Doppelzählung (200 g beim Anlegen + später eine Dose = weiter 200 g).
- Beim Hinzufügen des ersten Gefäßes ist der Nenninhalt mit der vorhandenen Menge vorbelegt. Ist noch keine Menge eingetragen, setzt die App Anzahl × Nenninhalt.
- „Angebrochen“ wird abgeleitet: Menge kleiner als Summe der Nenninhalte. Die App bildet den physischen Zustand nicht ab (zwei Gefäße à 100 g, 160 g übrig: eines ist angebrochen, mehr nicht).
- Migration: keine nötig. `total` enthielt schon alles; das alte Feld `amount` je Gefäß bleibt in alten Daten, wird aber ignoriert. Bestehende Backups laden unverändert.
- Rezeptbuch: der Lagerabzug (`rzTake`) ändert nur `total`.
- Code: `src/proto/js21.js` (neue Gefäß-Fenster, `rzTake`), R-Patches am Ende von `p7b.py`. Test: `src/tests/t63.js`.
- Offene Folgen (noch nicht umgesetzt): Lagerort gehört heute an Gefäße; ein Lagerort am Artikel ohne Gefäß fehlt noch. Gesamtmengen-Anpassungen aus dem QA-Bericht (Basiseinheit, Schnellbuchung +1 Gebinde) stehen noch aus.

## Umsetzung QA-Bericht, Teil 1 (06.11.2026, Hauptchat, js22.js)
- Export über das Teilen-Fenster von Android (`navigator.share` mit Datei), Download als Rückfall; gilt nur für Exporte, nicht für die Sicherung.
- Regal-Check: „Alle übernehmen“ (für die angezeigte Auswahl, mit Bestätigung), Suche bleibt oben stehen, Zeilen mindestens 56 px.
- INCI: Eingefügter Text bleibt „ungeprüft“; Knopf „Als geprüft bestätigen“ zeigt den Text und setzt erst nach Bestätigung des Nutzers auf geprüft.
- Lagerort am Artikel (`i.ort`, Auswahl im Bearbeiten); Anzeige, Lücken-Filter und Vollständigkeit nutzen `ortOf(i)` (Artikel-Lagerort, sonst der des ersten Gefäßes).
- Speichern unten im Bearbeiten-Modus (feste Leiste, blendet die Tab-Leiste aus); Warnung beim Verlassen mit offenen Änderungen über `tab()` und `back()`.
- Produktseite lesen: bekannter Lieferant im Text wird vorgewählt. Test t66.js.
- Bewusst nicht geändert: Mengen werden schon intern in Basiseinheit (g, ml) gespeichert, die Anzeige wechselt nur ab 1000 zu kg/l. Kachel / Filter in der Lager-Übersicht müssen am Bildschirm geprüft werden. Zurückgestellt: +1 Gebinde auf der Karte, konfigurierbare Dashboard-Kacheln (nach Gefäß-Entscheidung jetzt möglich, eigener Schritt).

## Rezeptbuch-Korrekturrunde (06.11.2026, js18/js19/js23, css23)
- Zutaten werden einmal oben erfasst (Sammel-Phase `pool:true`, Name „Zutaten“) und den Phasen per „Zuordnen“ zugewiesen; nicht zugeordnete bleiben in „Weitere Zutaten“. Dadurch bleibt der Import aus Text/Foto einfach: Phasen sind optional.
- Zeitaufwand ist eine Zahl in Minuten (Suffix „min“). Mengen bleiben intern Gramm; `z.u:'ml'` ist nur eine Anzeigewahl und braucht Dichte (`rzDensZ`). Die Werkbank bleibt in Gramm.
- Umrechnen auf beliebige Gesamtmenge (nicht nur 100 g).
- Eingaben gehen nicht mehr verloren: Entwurf automatisch in localStorage (`inciheinz-draft`), Wiederherstellen beim Start. Zurückwischen (Android) geht über die History-API einen Schritt zurück, schließt Fenster zuerst.
- Tastatur: Speicherleiste und Tab-Leiste werden ausgeblendet, solange ein Textfeld Fokus hat (`html.kb`); Mengen müssen nicht gespeichert werden.
- Module und Phasen per Finger verschieben, nur am farbig abgesetzten Griff.
- Neues Rezept aus einer Version („Als neues Rezept speichern“), Link zu den Chargen des Rezepts; Menüpunkt „Chargenbuch“ entfernt (gleiche Seite wie Tab Chargen).
- Foto des fertigen Produkts pro Rezept (nicht pro Version), max. 1000 px.
- Menüs: „Mehr“ je Bereich getrennt, unten „Für die ganze App“ (gleich in beiden). Lagerorte/Lieferanten nur im Lager, Module/Standard-Ablauf/Rundung nur im Rezeptbuch.
- Rezept-Import (Text, Foto per OCR, .json) und Export als Publikationen (Karte, Rezeptbuch, Chargenprotokoll, Text, JSON) mit Auswahl und Kurzbeschreibung. Gestaltung der Publikationen folgt zuletzt.
- Tests: `src/tests/t67.js` (43 Prüfungen), `t68.js` sammelt unübersetzte Texte.

## Mehr-Menüs v2 und Import-Parser (06.11.2026)
- Gleiche Gliederung in beiden Bereichen: Arbeiten, Daten, Voreinstellungen (je Bereich), „Für die ganze App“ = ein Eintrag „Einstellungen“ (Sprache, Sicherung der ganzen App, Rückgängig, Anleitung, Info, Expertenmodus mit Einheiten und Testdaten).
- Lager: Etiketten & Druck, Bestellliste, Statistik | Import, Export, Katalog aktualisieren | Lagerorte & Lieferanten. Rezeptbuch: Rezeptbücher & Druck (Rezeptkarte, Rezeptbuch), Statistik (neu) | Import, Export (Text, Chargenprotokoll), Rezeptdaten sichern | Module & Rundung.
- Sicherung der ganzen App liegt nur global. Rundung bleibt rezeptspezifisch (wirkt nur im Rechner und in der Werkbank).
- Fehler behoben: `expertCard()` hatte ein überzähliges `</div>`; der Testdaten-Block landete außerhalb des Fensters und stand dauerhaft unten auf der Seite.
- Import-Parser (`rzPre`): Trenner „|“, Phasen mitten im Satz, Zutaten per Komma (Dezimalkomma bleibt), Sätze als Schritte, „nach Bedarf“ als Zutat ohne Menge mit Hinweis.
- Geplant, noch nicht gebaut: Werkbank-Zettel, Etikett pro Charge, Layouts des Rezeptbuchs, Einkaufszettel, Kostenblatt, Versionsvergleich (IDEEN_SPAETER.md).

## Mehr-Menüs v3 (06.11.2026, nach Rückmeldung)
- Begriffe: Sicherung der ganzen App (global, Einstellungen) · „Rezepte sichern“ (nur Rezeptbuch; Lager hat bewusst kein Pendant, dort gilt Export als Liste plus Gesamtsicherung) · Export = Listen · Drucken & Gestalten = Auswahl, Vorlage, Druckmenü. „Publikation“ wird nicht mehr als Wort verwendet.
- Aufbau beider Menüs: Statistik (und im Lager Bestellliste) als Einzeleinträge oben, dann Drucken & Gestalten, Daten, Voreinstellungen, Für die ganze App (ein Eintrag Einstellungen).
- „Katalog aktualisieren“ und Testdaten sind Testbetrieb: nur unter Einstellungen im Expertenmodus. Im fertigen Betrieb aktualisiert sich der Katalog im Hintergrund, der Eintrag entfällt.
- Offen: Bestellliste im Menü ist dasselbe wie der Tab Einkauf (zu klären); Druckablauf (erst Rezepte wählen, dann Vorlage) ist noch umgekehrt umgesetzt.
- Menü-Test 06.11. (Stand v3.1): Überschrift „Arbeiten“ in beiden Menüs; „Letzte Änderung rückgängig“ immer sichtbar (ausgegraut ohne Änderung); Rezeptbuch-Statistik als eigene Seite mit Kacheln (Rezepte, Mischbar, Chargen, Einsatzzweck, häufigste Zutaten) wie im Lager. Rezeptkategorien offen (IDEEN_SPAETER.md).
- Menü v3.2: Statistik als eigener Eintrag (kein „Arbeiten“-Block), Bestellliste aus dem Lager-Menü entfernt (Einkauf-Tab ist die Stelle). „Rezepte sichern“ heißt „Rezepte teilen“. „Module & Ablauf“: feste Module mit Symbol, Standard-Ablauf per Griff umsortierbar. Genauigkeit der Mengen jetzt global unter Einstellungen, getrennt für Lager (ganze g/ml, 0,1, 0,01; wirkt auf `fmt`) und Rezeptbuch (`rezStep`). Test `t69.js`.
- Etiketten (Lager): mehrere Größen in einem Druck (Mehrfachauswahl, Stück je Rohstoff und Größe, je Größe ein eigener Bogen mit Seitenumbruch, Vorschau je Größe). Code am Ende von `js23.js`, Test `t70.js`. Noch offen: Etiketten für Gefäße/Kartons mit eigenem Inhalt (Menge, Datum), Etikettenvorlagen für Bogenpapier (Avery-Raster).
- Etiketten: Haken „Alle Größen platzsparend auf einem Bogen“ (Standard an, größte zuerst, zum Ausschneiden); ohne Haken je Größe ein Bogen. Optimale Platzierung für Raster-Etikettenpapier noch offen.
- Lager-Daten freigegeben (Import, Export). „Bestellliste“ heißt überall „Einkaufsliste“ (Menü Einkauf, Export, Texte). Einstellungsfenster bleiben nach einer Änderung offen (Genauigkeit, Sprache), beim Schließen steht die Ausgangsseite da. Sprachtest `t71.js` sucht deutsche Reste in EN/ES (leer).

## Rezept teilen als PDF, Zurück-Fix (06.11.2026)
- Zurück aus Export-Unterfenstern führt zur Liste, aus der man kam (Merker RZMODE: Drucken oder Daten).
- „Rezept teilen“ (Daten): ein Rezept wählen, Foto/Eckdaten/Ablauf/INCI-Entwurf an- oder abwählen, echte PDF-Datei (A4, eigener kleiner PDF-Schreiber in js24.js, Foto als Banner, Zutaten mit Anteilen, Zubereitung, Hinweise, Fußzeile mit Seitenzahl), Weitergabe über das Teilen-Menü des Geräts, sonst Download. Auch als Button auf der Rezeptseite. PDF-Beschriftungen folgen der App-Sprache.
- Rezeptdaten (.json) liegen jetzt im Export (Daten), Import liest sie weiterhin.
- Idee Redaktionssystem/Live-Vorschau in IDEEN_SPAETER.md notiert. Test: t72.js.

## Rückwege in allen Fenstern, Drucken/Export entflochten, PDF gehärtet (06.11.2026)
- js25.js: Alle Fenster, die aus einem anderen Fenster geöffnet werden, zeigen oben links einen Pfeil zurück (Mehr → Untermenü → Unterfenster). Der Pfeil führt in das vorherige Fenster, das X schließt alles. Einstellungen ändern (Sprache, Genauigkeit) lässt Fenster und Pfeil stehen. Die unteren „Zurück“-Buttons in Rezept teilen und im Export nutzen denselben Weg. Test: t73.js (läuft alle Menüeinträge zwei Ebenen tief durch).
- Drucken und Export getrennt: Chargenprotokoll (Drucken, nur PDF) und Chargentabelle (Export: Excel, CSV, Text). Rezeptkarte nur PDF, Text liegt im Export.
- Rezept teilen: Dateiname nur ASCII, Binär-Kommentar im PDF-Kopf, zusätzlich „Als Datei speichern“. PDF besteht qpdf, PyMuPDF und pypdf (strict).
- Offen: zweiter Platz der unteren Leiste im Rezeptbuch (Mischbar entfällt als Eintrag, wird Filter in der Rezeptliste).

## Rezeptbuch: Mischbar als Filter, Platz 2 Baustelle (06.11.2026)
- Mischbar ist kein Leisteneintrag mehr, sondern Filter „Alle / Mischbar“ (mit Zählern) oben in der Rezeptliste.
- Platz 2 der Leiste im Rezeptbuch („Bald“) zeigt vorerst „Hier ist eine Baustelle“, bis der Usability-Chat die Funktion festlegt. Test: t74.js.
- Menüs Mehr und Einstellungen in beiden Bereichen geprüft und abgeschlossen.

## Rezeptseite, Versionen, Dialoge (06.11.2026)
- Rezeptseite: Chargen (mit Zähler), Als Kopie und Foto als runde Symbole mit Beschriftung unter Mischen/Bearbeiten/Versionen, wie beim Artikel.
- Versionen: Aktionen als kompakte Symbolleiste (Ansehen, Bearbeiten, Als Kopie, Vergleichen, Markieren). „Unterschied zur aktuellen“ heißt jetzt „Vergleichen“ (mit aktueller Version).
- Neue Dialoge in der Bildschirmmitte (js26.js, openDlg): Versionsvergleich grafisch gruppiert (Zutaten, Ablauf und Hinweise, Eckdaten; + neu, ↔ geändert, − entfernt, Mengenänderung mit Delta, gleiche Einträge zusammengefasst) und Markieren mit genau zwei Kacheln (Favorit, nicht verwendbar; erneutes Tippen entfernt).
- Rezept teilen von der Rezeptseite fragt nicht mehr nach dem Rezept. Teilen ohne Titel-Parameter (Test gegen den Gmail-Anhangfehler). Tests: t75.js.
- „Werkbank“ ist nur ein interner Name im Code; in der App heißt es „Mischen“.

## Gesamte Zutatenliste, Mengen schreibgeschützt (06.11.2026)
- Editor: Die Liste „Zutaten“ bleibt vollständig. Zugeordnete Zutaten stehen weiter oben (in Reihenfolge der Phasen, mit Menge und Phasen-Marke, Tippen springt zur Phase), noch nicht zugeordnete sind darunter editierbar. Mengen bearbeitet man in der Phase bzw. in der Liste für Unzugeordnete.
- Veröffentlichungen (Rezeptkarte/Buch, PDF Rezept teilen, Text): bei mehreren Phasen zuerst die gesamte Zutatenliste mit Summe, dann „Phasen“ mit den Zutaten je Phase. Bei einer Gruppe (Küchenrezept-Stil) nur eine Liste. Text-Import ignoriert den Block „Zutaten gesamt“ (Test: kein Doppeln).
- Rezeptseite: Mengen der Zutaten nur noch Anzeige. Die Gesamtmenge bleibt als Umrechner editierbar (Änderung ist nicht gespeichert). Test: t76.js.

## Rechner auf Platz 2 im Rezeptbuch (06.11.2026)
- Platz 2 der Leiste heißt „Rechner“ (statt Baustelle): Hub mit Prozent und Gramm (zwei Werte rein, dritter rechnet sich), Dreisatz, Verdünnen (Ausgangs- und Zielstärke, nach Gewicht), Einheiten umrechnen (mg, g, kg, oz, lb, ml, l, fl oz, mit Dichte auch Gewicht/Volumen). Tensidrechner und Kaltverseifung stehen als „In Planung“. Datei js27.js, Test t77.js.

## Rechner-Menü vollständig angelegt (06.11.2026)
- Hub in vier Gruppen mit 14 Einträgen. Fertig: Prozent und Gramm, Dreisatz, Verdünnen, Einheiten umrechnen. In Planung (Seite mit Beschreibung und Rezeptbezug): Alkohol verdünnen, Tropfen und Gramm, Rezept umrechnen, Rezeptanalyse, Dosierung prüfen, Emulgatorrechner, Kalkulation, Tensidrechner (WAS), Kaltverseifung, Spreitwert-Check (später).
- Rückweg bei Rezeptbezug: „In Rezept übernehmen“ erzeugt einen vorbefüllten Entwurf im Editor, kein stilles Ändern.
- Reihenfolge zum Befüllen: Rezept umrechnen, Tensidrechner, Kaltverseifung, Emulgator, Dosierung, Analyse, Kalkulation, Alkohol, Tropfen.
- Quellen für Tensid und Seife: olionatura.de Tensidplanungsrechner und naturseife.com Seifenrechner, als Vorlagen vom Nutzer genannt. Lizenz vor dem Bau klären, die Umsetzung erfolgt mit eigenem Code und eigenen Daten (Verseifungszahlen aus neutralen Quellen).

## Rechner „Rezept umrechnen"
- Erster funktionierender Rezeptrechner: Rezept aus Liste wählen (Suche), dann Zielmenge oder Gefäße (Anzahl × Füllmenge, Verlustzuschlag Standard 10 %).
- Ergebnis: Ansatz, Faktor, Mengen je Phase (vorher/neu).
- Aktionen: Mit dieser Menge mischen · Als neues Rezept übernehmen · Als neue Version übernehmen (öffnet Entwurf im Editor, gespeichert wird nur über „Speichern").
- Test t78 (9 Checks), Regression t67–t77 grün.

## Rechner „Rezeptanalyse"
- Rezept aus Liste wählen (Suche), dann nur Anzeige: Kacheln (Wasser/Hydrolate, Öle/Butter/Wachs, Emulgator, Konservierung in %), Anteile je Phase, je Rohstoffart (Katalogkategorie aus Lager `kat` bzw. `CM[cid].k`, Freitext „Wasser/Aqua" erkannt, sonst „Ohne Zuordnung"), Zutaten nach Anteil.
- Keine Bewertung, keine Grenzwerte (Dosierung kommt als eigener Rechner). Test t79.

## Abstand am Listenende
- `main#main` unten 128 px (plus Safe-Area), mit Speicherleiste 136 px, in Lager und Rezeptbuch: der letzte Eintrag scrollt frei über den Neu-Knopf (vorher 100 px).

## Einsatzkonzentration und Rechner „Dosierung prüfen"
- Neues Rohstofffeld: `i.dmin` / `i.dmax` (Einsatz in % der Gesamtmenge, 0 = nicht gesetzt). Bearbeiten: Block „Einsatzkonzentration“ (von/bis) unter Verwendung/Wirkweise; Ansicht zeigt die Zeile. Nur eine Seite eingetragen → nur diese Seite wird geprüft. von > bis wird abgelehnt.
- Katalog-Vorbefüllung vorbereitet: `einsatzOf(i)` fällt auf `CM[cid].e0/e1` zurück, sobald der Katalog diese Felder bekommt (noch keine Daten, keine eigenen Grenzwerte in der App).
- Dosierung prüfen (`js28.js`): Rezept wählen → Anteil je Zutat an der Rezeptsumme gegen den Bereich: Prüfen (zu niedrig/zu hoch) · Im Bereich · Ohne Einsatzbereich. Tippen öffnet Dialog mit zwei Wegen: Rohstoff im Bearbeiten-Modus öffnen oder Rezept ansehen. Test t80.
- Offen: CSV-Export/-Import und Spalten der Lagerliste kennen das Feld noch nicht.

## Dosierung final, Katalogfelder Dichte/Einsatz vorbereitet
- Dosierung prüfen: Reihenfolge Prüfen (rot, mit Abstand in %-Punkten) → Im Bereich (grün) → Ohne Einsatzbereich. Katalogwerte werden als „Katalog-Richtwert“ gekennzeichnet.
- Katalog-Schema: optionale Felder `d` (Dichte g/ml), `e0`/`e1` (Einsatz %), `eq` (Herkunft). `catApply`/`sheetCatUpd` vergleichen und übernehmen sie jetzt (vorher nur n,i,k,h,a,u,s,q,p, neue Felder wären stumm ignoriert worden). Leere Nutzerdichte wird aus `d` gefüllt (beim Update, beim Start und bei neuen Rohstoffen via `mk`); eigene Werte bleiben. Einsatz: eigene `dmin/dmax` vor Katalog `e0/e1`.
- `regeln.md` Regel 8 angepasst (Ausnahme Richtwerte). Anleitung für den Katalog-Chat: `src/KATALOG_ERWEITERUNG.md` (Kopie auf dem PC in INCI-App-Projekt/). Tests t80, t81.

## Katalog 1.1.1: Spalten angelegt, Export/Import
- `katalog.json` und `src/katalog_master.json` (identisch): jeder der 1020 Einträge hat jetzt `d`, `e0`, `e1`, `eq` = `null`. Version 1.1.1. Die App ignoriert `null` (kein falsches „ergänzte Angaben“).
- Export: wählbare Spalten „Dichte (g/ml)“, „Einsatz von/bis (%)“; Import erkennt diese Überschriften und setzt Dichte/Einsatz am Rohstoff.
- CSV `src/katalog_naturkosmetik.csv` offiziell veraltet (UEBERGABE.md angepasst).

## Katalog 1.1.2: Vorschlagsfelder Form, Beschreibung/Funktion, Verwendung
- Neue Katalogfelder `f`, `b`, `v`, `bq` (alle `null`), zusammen mit `d`, `e0`, `e1`, `eq`. Version 1.1.2.
- Mechanismus (`js28.js`): `catFillOne/catFill` kopieren den Katalogwert in das leere Rohstofffeld (`beschr`, `verw`, `form`, `dens`) und merken ihn in `it.fc`. Solange das Feld unverändert dem kopierten Wert entspricht, folgt es Katalogänderungen; jede Änderung durch den Nutzer koppelt es ab (Vorrang). Läuft beim Start, bei neuen Rohstoffen (`mk`) und im Katalog-Update. Form nur aus der festen Liste.
- Anzeige: Label „Beschreibung / Funktion“ (Artikel, Export-Spalte), Hinweis „Vorschlag aus dem Katalog, ungeprüft“, solange unverändert. Einsatzbereich bleibt Live-Fallback (`einsatzOf`), Export übernimmt den wirksamen Wert.
- `regeln.md` Regeln 8 und 11 angepasst, `KATALOG_ERWEITERUNG.md` neu (Felder, Regeln, Ablauf mit Validierungsstufen). Test t82.

## Katalog 1.2.0 eingespielt (Pilot, 20 Einträge)
- Der Katalog-Chat hatte 175c8e4 lokal auf dem PC committet; sein Push war nicht möglich (keine GitHub-Anmeldung auf dem PC-Shell). Übernahme über ein git-Bundle, Hash erhalten, geprüft: nur die Felder f/b/v/d/e0/e1/eq/bq, nur leere Felder, 1020 IDs, Längen und Bereiche ok, beide Katalogdateien identisch.
- App neu gebaut (eingebetteter Katalog 1.2.0), Tests grün; t82 nutzt jetzt Katalogeinträge ohne echte Vorschlagswerte. Hinweis für spätere Katalog-Chats: Push von der Geräteshell geht nicht, Weg ist Bundle → App-Chat pusht.

## Katalog 1.2.17 eingespielt, 1.2.18 (Korrektur)
- Hauptlauf des Katalog-Chats (17 Commits, 1.2.1 bis 1.2.17, Hash erhalten) über ein Gesamt-Bundle vom PC übernommen und geprüft: 1034 Einträge (14 neu, K1046–K1059: Zitronensäure ×2, Natriumbenzoat ×2, Kokosbetain ×2, Natriumcocoylglutamat ×2, SCI ×3, Natriumlauroylglutamat, Olefinsulfonat, Natriumcocoylalaninat), keine ID entfernt oder geändert, nur leere Vorschlagsfelder gefüllt (520 Einträge), Längen und Bereiche ok, keine Dubletten, Duft-Kategorien unberührt.
- 1.2.18: K0760 Azelainsäure: Wirkaussage („Aufhellend/Anti-Akne“) aus `b` entfernt, neutral formuliert. Sonst keine Heil- oder Wirkaussagen gefunden („Heilton“ = Produktname).
- Test t83: Update von 1.1.x-Stand auf 1.2.x (14 neue Einträge, 506 ergänzte Angaben, Nutzertext bleibt).
- Offen aus dem Katalog-Chat: Tensidklasse/WAS als App-Felder, Schüttdichte vs. Dichte, K0194 (Dublette), K0538 (Umbenennung), K0474 (INCI prüfen), Spaltenagent für Verseifungszahl/Jodzahl/Schmelzpunkt.

## Katalog 1.3.0, Einstellungen, Fettkennzahlen, Rechtshinweis
- Mehr › Einstellungen hat immer den Abschnitt „Katalog“ mit „Katalog aktualisieren“ (Version, Anzahl); aus dem Expertenmodus entfernt. Test t84.
- Katalog 1.3.0 (1044 Einträge): K0194 Betain HT in K0222 Kokosbetain zusammengeführt (Alias „Betain HT“); die App leitet Lager- und Rezeptverweise `cid` K0194 → K0222 um (`CIDMAP`, `cidRemap` in js28, beim Laden); Testrezepte angepasst. K0538 heißt „Natriumbenzoat (auf der Haut verbleibend)“.
- 11 neue Artikel K1060–K1070 (PEG-120-Methylglucosedioleat Sirup/Flocken, SLS Pulver/Lösung, SLES-Paste, SLSA, Cocoylglycinat Pulver/Lösung, Cocoyl-/Lauroylsarcosinat-Lösung, Seifennudeln), meist nur Name, Form, Lieferform; alle ungeprüft.
- Neue Katalogspalten `sap_koh`, `sap_naoh`, `jodzahl`, `schmelzpunkt`, `sap_quelle` (87 Fette, Öle, Wachse, Stufe ≥ 2; Einzelquellen K0443, K0449, K0993 draußen) und `w` (Rechtlicher Hinweis, zunächst K0798 Cocamide DEA, Anhang III Nr. 60). Werte als Text (Spannen wie „185–200“). Das Update überträgt sie (Feldliste in js7).
- Anzeige am Artikel: Block „Fettkennzahlen“ mit Hinweis „ungeprüft“, roter Kasten „Rechtlicher Hinweis“. Tests t85 (Anzeige, Update 1.2.18 → 1.3.0, Umleitung), t83 angepasst.
- Offen: Tensidklasse/WAS und Schüttdichte als Felder, K0474 INCI, K0195 Dichte, Varianten Cocobetain/Kaliumcocoat, Fettwerte als Rechenfelder für Seifenrechner.

## Fettkennzahlen am Artikel editierbar (vor dem Seifenrechner)
- Am Rohstoff eigene Felder `sapk`, `sapn`, `iod`, `smp` (Text, Wert oder Spanne). Bearbeiten: Block „Fettkennzahlen“ für Pflanzenöl, Butter & Wachs, Ester & Emollient, Seifenrohstoff und überall, wo Werte vorhanden sind; Platzhalter zeigt den Katalogwert, leer = Katalog. Eigener Wert hat Vorrang (Live-Fallback wie bei `einsatzOf`).
- `fettOf(i)` liefert die wirksamen Werte mit Herkunft (`own`/`cat`/`calc`); NaOH wird aus eigener Verseifungszahl × 0,7130/1000 berechnet, wenn kein eigener NaOH-Wert steht. `fettNum(text)` liefert den Zahlenwert (Mitte einer Spanne). Der künftige Seifenrechner muss genau diese Funktionen nutzen, damit Artikelseite und Rechner dieselben Werte zeigen.
- Export um vier Spalten erweitert (wirksame Werte); Import liest sie noch nicht. Test t86.

## Rechner Kaltverseifung (sei), geführter Ablauf
- Aufbau in einklappbaren Abschnitten: 1 Menge und Einstellungen (Fettmenge oder Seifenmasse vorgeben, NaOH/KOH, Reinheit, Laugenunterschuss, Flüssigkeit, Duft), 2 Öle und Fette (Anteile in %, Summe wird auf 100 % umgerechnet), 3 Abwiegen (flüssig/fest nach `form`), 4 Lauge anrühren, 5 Zusätze, Laugentabelle 0–15 % (antippbar, farbige Bereiche), Inhaltsstoffe fürs Etikett (nach Menge sortiert, INCI), Notizen, „Als Rezept übernehmen“ (Fettphase, Lauge, Zusätze, Sicherheitshinweis; Speichern über den normalen Rezept-Dialog).
- Rechnet mit `fettOf`/`fettNum` (Werte der Artikelseite). Formel nach Neumann: Σ(Anteil × NaOH-Zahl) × (1 − Unterschuss) / Reinheit; KOH: Verseifungszahl/1000. Grundrezept 4 × 125 g, 10 % → 66,7 g NaOH. Seifenmasse vorgeben: Fett = Masse / (1 + Lauge + Flüssigkeit + Duft). Test t87 (16 Prüfungen).
- Regel des Nutzers (06.11.2026): Menüs wie Dichte oder Fettkennzahlen am Artikel sollen einklappbar sein und am Ende der langen Artikelseite stehen (kommt mit der Artikelseiten-Überarbeitung).
- Nächste Schritte in dieser Reihenfolge: Katalog 1.4 mit Fettsäureprofilen (Freigabe des Nutzers: Werte aus Neumann „Seifen sieden“ und Käser „Naturkosmetische Rohstoffe“ dürfen bei identifizierbarem Rohstoff als validiert eingetragen werden, Werte am Artikel editierbar), Artikelseiten überarbeiten, dann Teil B (Ziele weiß/rückfettend/reinigend, Vorschläge aus dem Bestand, Seifeneigenschaften).

## Katalog 1.4.0: Seifenwerte aus Neumann (Buchwerte als Stufe 2)
- Freigabe des Nutzers (06.11.2026): Werte aus Neumann „Seifen sieden“ und Käser „Naturkosmetische Rohstoffe“ gelten bei eindeutig identifizierbarem Rohstoff als validiert (Stufe 2, Buch).
- Fund: Neumann arbeitet selbst mit Härte-Zahl und Ranziditätsfaktor (RZF), je Öl mit Prozentanteil gewichtet (Summe = Wert der Mischung). Fettsäureprofile sind dafür nicht nötig; Teil B (Ziele, Eigenschaften, Vorschläge) rechnet mit diesen Buchwerten.
- Neue Katalogspalten: `rzf`, `haerte` (Zahl), `seifenfarbe`, `schaum`, `seifeneinsatz` (Text), `sq` (Herkunft der Seifenwerte). Alle bisher leer außer bei 13 Rohstoffen aus den Ölporträts (Kokosöl, Cupuaçu, Mangobutter, Sheabutter, Talg, Avocado-, Mandel-, Reiskeim-, Hanf-, Soja-, Traubenkern-, Jojobaöl, Sojawachs). Sojawachs K0443 ist damit nicht mehr Einzelquelle.
- Zusätzlich NaOH-Zahl (und wo klar lesbar Jodzahl/Schmelzpunkt) aus der Ölliste im Serviceteil für Aprikosenkern, Argan, Babassu, Baumwollsaat, Erdnuss, Haselnuss, Kakaobutter, Kürbiskern, Macadamia. Neumanns NaOH-Zahl überschreibt `sap_naoh`; die KOH-Spanne aus Datenblättern bleibt.
- Grenzen: Die OCR-Datei enthält nur 14 Ölporträts mit Seitenleiste und einen Teil der Tabelle (Härte/RZF-Spalten der Tabelle zu unleserlich, deshalb nicht übernommen). Fehlende Öle (Olive, Raps, Palm, Palmkern, Rizinus, Sonnenblume, Distel u. a.) brauchen besseren Text der Seiten 90–130 und 228–231. Nutzer um sauberen Scan oder Text bitten. Kokos/Olive/Palm/Raps-Werte sind für das Grundrezept wichtig.
- Update-Feldliste in js7 um die neuen Spalten erweitert. Anzeige am Artikel folgt mit der Überarbeitung der Artikelseiten (Menüs einklappbar, am Seitenende).

## Katalog 1.4.1: Werte aus dem Notebook „Seifen sieden“ (Neumann)
- Der Nutzer ließ ein Gemini-Notebook mit Neumann/Käser per Prompt abfragen (Rohstoffe 1–25, 51–75, 76–105 und Zusatzfrage). Block 26–50 fehlt noch: Kirschkernöl bis Rapsöl, darin Olivenöl, Palmöl, Palmkernöl, Rapsöl, Kürbiskernöl, Macadamia, Leinöl.
- Eingetragen (Buchwerte, Stufe 2): NaOH-Zahl, Jodzahl, Schmelzpunkt überschreiben Händlerwerte; RZF, Härte, Farbe, Schaum, Einsatz füllen nur leere Felder. KOH-Zahl nur wenn leer. Spaltenlesart der Ölliste (S. 228): NaOH, KOH, Schmelzpunkt, Jodzahl, RZF, Härte, Haltbarkeit, Herkunft (bestätigt durch Kokos, Argan, Aprikose).
- Betroffen: Aprikosenkern, Argan, Babassu, Baumwollsaat, Borretsch, Camelina (Leindotter), Kamelie/Teesaat, Distel (normal), Erdnuss, Hagebutten- und Wildrosenöl, Haselnuss, Kakaobutter, Lanolin, Palmitinsäure, Bienen-/Beerenwachs, Schmalz, Rizinus, Ringelblume, Sanddorn, Schwarzkümmel, Weizenkeim, Sonnenblume (normal), Kokos (KOH).
- Vier neue Artikel: Gänseschmalz, Straußenfett, Lorbeeröl (Fruchtöl), Jatrophaöl (K1071–K1074). Bei Konflikten blieb der vorhandene Wert aus dem Ölporträt (z. B. Avocado NaOH 0,1335 statt 0,133).
- Gruppenwerte ohne Einzelzahl (RZF „> 130“ bei Borretsch, Schwarzkümmel, Weizenkeim, Hagebutte) nicht als Zahl übernommen, Wildrosen-/Hagebuttenöl haben die Hagebuttenwerte (RZF 141,6).
- Nicht im Notebook: Amaranth, Baobab, Chia, Cranberry, Erdbeerkern, Hafer, Heidelbeer-, Himbeer-, Johannisbeerkern, Kalaharimelone, hydriertes Rizinusöl u. a.; Wachse wie Candelilla, Carnauba, Ceresin, Illipe, Kokum, Montan, Ozokerit, Salbutter ohne Seifenwerte.

## Katalog 1.4.2: Olivenöl, Palmöl, Rapsöl
- Aus dem Notebook (Neumann S. 94, 115, 135, 138): Olivenöl NaOH 0,135, Jod 78–98, RZF 30, Härte 87, Einsatz bis 100 %; Palmöl NaOH 0,142, RZF 19,7; Rapsöl NaOH 0,133, Jod 94–120, RZF 73,5, Härte 69, beige bis hellbraun, bis 25 %. Palmkernöl: keine Zahlen im Notebook.
- Widerspruch im Buch: Text nennt RZF 30 für Olivenöl, das Rechenbeispiel (Grundrezept) benutzt 27; übernommen 30. Rapsöl RZF 72 (S. 115) oder 73,5 (S. 94): 73,5.
- Das Notebook hat von den Rohstoffen 26–50 nur Olive, Palm, Palmkern und Raps beantwortet; die übrigen Öle dieses Blocks (Kürbiskern, Macadamia, Lein, Mais, Nachtkerze u. a.) stehen noch aus.

## Artikelseite: Dichte, Fettkennzahlen, Seifenwerte als einklappbare Menüs am Seitenende
- Drei eigene `details.acc`-Menüs, immer zugeklappt, nach „Bezugsquellen & Preise“ (in der Ansicht vor der Karte Artikelcode): Dichte (g/ml), Fettkennzahlen (Verseifung), Seifenwerte (Härte, RZF, Einsatz). Die losen Blöcke aus „Meine Angaben“ sind weg.
- Dichte ist jetzt auf der Bearbeitungsseite ein Feld (`f_dens`, speichert `i.dens`); der Dialog `rzDens` bleibt. Dichte und Schüttdichte bleiben ein Feld, die Unterscheidung nur in den internen Notizen.
- Seifenwerte als eigener korrigierbarer Wert je Artikel: `i.rzf`, `i.hae`, `i.sfar`, `i.sch`, `i.sein` vor Katalog (`rzf`, `haerte`, `seifenfarbe`, `schaum`, `seifeneinsatz`), Helfer `swOf(i)` (für Teil B). Leer = Katalogwert als Platzhalter. Ansicht zeigt „eigener Wert“ und die Quelle `sq`.
- Fettkennzahlen/Seifenwerte nur bei Fettkategorien oder wenn Werte vorhanden sind; Dichte immer.
- Test t88 (14 Prüfungen); t85/t86 lesen die Blöcke mit textContent (zugeklappt).

## Seifenrechner Teil B: Eigenschaften und Vorschlag aus dem Bestand
- Neuer Abschnitt „Eigenschaften der Seife“ (nach Abwiegen): Härte und Ranziditätsfaktor als nach Anteil gewichtete Summe der Werte je Öl (Methode Neumann), mit Einordnung (Härte 80–90 = Zielbereich für feste Seife, RZF ≤ 40 gut haltbar), Anteil stark reinigender Fette (Verseifungszahl ≥ 240, z. B. Kokos, Babassu), Hinweis auf farbige Fette. Fehlen Werte bei einzelnen Fetten, wird nur aus den Fetten mit Angaben gerechnet und das angezeigt (Abdeckung in %). Werte kommen aus `swOf` (eigener Wert vor Katalog).
- Button „Vorschlag aus meinem Bestand“ (Abschnitt Öle und Fette): Ziel Weiß / Rückfettend (milder) / Hohe Reinigungskraft. `seiSugCalc` durchsucht Kombinationen aus bis zu 4 Fetten des Bestands (5-%-Schritte, nur Fette mit Härte, RZF und Verseifungszahl, Jojoba o. ä. mit Verseifungszahl < 150 ausgeschlossen) und bewertet nach Zielbereich der Härte, RZF und Anteil reinigender Fette; höchstens 30 % je stark reinigendem Fett oder gemäß „bis N %“ im Seifeneinsatz. Ist eine Menge gesetzt, muss der Bestand reichen (g, bei ml nur mit Dichte). Die drei besten Vorschläge lassen sich übernehmen (setzt Ölliste und Laugenunterschuss: weiß 10, rückfettend 12, reinigend 8 %) und danach ändern.
- „Weiß“ ist nur eine Faustregel: ausgeschlossen werden Fette, deren Seifenfarbe gelb, grün, rot, braun oder dunkel genannt ist. „Rückfettend“ bedeutet milderer Härtebereich, höherer Laugenunterschuss, wenig reinigende Fette; keine Wirkaussagen.
- Grenzen: Nur 35 Katalogeinträge haben bisher Härte und RZF (Palmöl ohne Härte); je mehr Werte am Artikel oder im Katalog stehen, desto besser die Vorschläge.
- Test t89 (17 Prüfungen).

## Katalog 1.4.3: Notebook-Block 26–75 (+109–111)
- Aus der Liste für NotebookLM (111 Rohstoffe) kam Block 26–75 und der Schluss 109–111 zurück; 76–108 fehlen noch. Viele Antworten „nicht im Notebook“ oder nur „–“ (z. B. Haferöl, Heidelbeerkern, Himbeerkern, Illipe, Kirschkern, Kalahari, Montanwachs, Moringa, Mowrah, Neem, Papaya, Para, Pekan, Pistazie, Kaffeeöl, Kokum, Kukui, Mohn, Palmkern).
- Eingetragen (Buchwerte, Stufe 2): Kürbiskernöl (Schmelzpunkt, RZF 98, Härte 50, Seifenfarbe), Macadamia (Schmelzpunkt, RZF 3,7, Härte 95), Mangokernöl (NaOH 0,136, Jod 33–49, Schmelzpunkt, RZF 12, Härte 94, hellbeige, Schaum, Einsatz 10–25 % bis 40 %), Johannisbeerkernöl (Jod 160–175, Einsatz 5–10 %), Nachtkerzenöl (Jod 145–162, Einsatz 5–10 %), Pflaumenkernöl (KOH 188–199, Jod 90–108), Jasminwachs (Schmelzpunkt), Jojobabeads (Einsatz 5 %), Murumuru (Hinweis Einsatz).
- Regel diesmal: Käser-Spannen überschreiben vorhandene Händlerwerte nur, wenn sie enger sind oder der Händlerwert leer ist; sonst bleibt der vorhandene Wert (z. B. Japanwachs, Perilla, Pfirsichkern, MCT, Leinöl, Marula, Wiesenschaumblume).
- Gruppenwerte ohne Einzelzahl (RZF „> 130“, Härte „weich“ bei Johannisbeere/Nachtkerze) nicht übernommen. Auffällig: Macadamia und Kürbiskern haben im Notebook identische NaOH-/KOH-Zahlen (0,139 / 0,1946); bei Macadamia unverändert gelassen, bitte gelegentlich gegenprüfen.

## Katalog 1.4.4: Notebook-Block 76–108
- Damit ist die Liste von 111 Rohstoffen zurück. Eingetragen (Buchwerte, Stufe 2): Rizinusöl (KOH 176–187, Jod 82–90), Rosenwachs (NaOH 0,021, Jod 13, Schmelzpunkt 60 °C, RZF 0), Sacha-Inchi (Jod 192–199), Sanddorn Fruchtfleisch (Jod 60–70), Sanddornkern (KOH 185–200, Jod 160), Sesam (Jod 103–118), Sheaöl (KOH 180–200, Jod 65–90), Sojawachs (Schaum Rasierseife), Straußenfett (Schaum), Tamanu (Einsatz 10 %), Walnuss (Jod 141–155).
- Nicht übernommen: Sonnenblumenöl (Notebook nennt Werte nur für high oleic, der Katalogeintrag ist das normale Öl), Gruppenwerte (Schwarzkümmel, Weizenkeim RZF „> 130“, Härte „weich“/„hart“ als Text), „nicht im Notebook“ und „–“ (u. a. Hydriertes Rizinusöl, Rosenkernöl, Salbutter, Stearylalkohol, Tigernuss, Tomatenkern, Tsubaki, Ucuuba, Wassermelonenkern). Vorhandene Werte bleiben, wenn sie enger sind als die Käser-Spanne.

## Katalog 1.4.5: High-Oleic-Sorten als eigene Artikel
- Neu: K1075 Sonnenblumenöl (High Oleic) mit den Neumann-Werten aus dem Notebook (NaOH 0,1355, KOH 189,7, Jod 89–93, Schmelzpunkt -5 °C, RZF 22–30, Härte 85, weiß bis cremeweiß, bis 100 %) und K1076 Distelöl (High Oleic) ohne Zahlen (Werte stehen aus). Das bestehende Sonnenblumenöl und Distelöl bleiben die linolsäurereichen Sorten.
- Katalog 1050 Einträge. Tests t83/t85 auf 1050 bzw. 31 und 17 neue Einträge angepasst.
- Regel für weitere Sortenöle: ölsäure- und linolsäurereiche Sorten haben stark verschiedene Jodzahl, RZF und Härte und bekommen eigene Artikel (Kandidaten: Raps/Canola High Oleic, Erdnuss, Färberdistel).

## Rechner: alle Platzhalter mit Funktion (js29.js, noch nicht vom Nutzer getestet)
- Neu angelegt und funktionsfähig: Alkohol verdünnen (Vol.-%, Mengen in ml und g), Tropfen und Gramm (Tropfengröße und Dichte, auch Tropfen für Ziel-%), Emulgatorrechner (Wasserphase, Fettphase, Emulgator bezogen auf die Fettphase), Kalkulation (Rezept wählen, Rohstoffkosten über `rzCheck`/`rzCost`, Gefäß, Etikett, Aufschlag), Tensidrechner (WAS: Ziel-WAS, Tensidanteile, WAS-Gehalt je Tensid am Artikel als `i.was`), Spreitwert-Check (Spreitwert je Öl am Artikel als `i.spr`, Grenzen niedrig/mittel/hoch anpassbar, weil sie je Quelle verschieden sind).
- Zusätzlich neu: HLB-Mischung (zwei Emulgatoren auf Ziel-HLB), Preisvergleich (je 100 g und kg), Haltbarkeit berechnen (Herstelldatum plus Monate, Monatsende wird beachtet). Gruppe „Später“ heißt jetzt „Öle und Pflege“.
- Technik: kleines Gerüst `RCX[tool]` mit `def`, `f` (Felder), `pre`, `hint`, `r()`; `rzBau`, `rchOpen` und `rchRes` sind in js29 umhüllt. Die Felder `i.was` und `i.spr` stehen noch nicht auf der Artikelseite und im Export; Katalogfelder für WAS und Spreitwert fehlen weiterhin (Daten fehlen).
- Tests t90 (13 Prüfungen), t91 (Prüfung auf deutsche Reste in EN).
- Offen: Änderungswünsche für das Menü Einstellungen kamen als Audio (60 Minuten), die Datei ließ sich hier nicht transkribieren; Nutzer liefert den Inhalt als Text.

## Einstellungen schlank (js30.js) und WAS/Tensidklasse im Katalog 1.5.0
- Mehr › Einstellungen ist jetzt eine kurze Liste in der Reihenfolge Sprache (öffnet die Sprachauswahl), Sichern und zurücknehmen, Katalog, Mengeneinstellungen, Hilfe, Expertenmodus und, nur bei eingeschaltetem Expertenmodus, Testbetrieb (enthält das Laden und Entfernen der Testdaten). Jede Auswahl öffnet eine eigene Seite; der Pfeil oben links führt zurück zur Liste (Mechanik `SNAV` aus js25). Das Mehr-Menü selbst blieb unverändert. Änderungen in einer Unterseite (Genauigkeit, Expertenmodus) bleiben auf der Unterseite; die Liste dahinter wird bei Expertenmodus aufgefrischt (`setNavFix`).
- Wunsch kam als Sprachmemo; die Zuordnung „Testbetrieb“ und „Testdaten“ ist ein Eintrag Testbetrieb mit den Testdaten darin (Rückfrage beim Nutzer offen).
- Katalog 1.5.0: neue Felder `was` (WAS-Gehalt in %, 28 Tenside) und `tensidklasse` (61 Einträge) aus der Arbeitsliste des Katalog-Chats (`katalog_arbeit/*.json`). Vier Tenside mit mehreren Lieferformen im Text (Natriumcocoylglutamat, Natriumlauroylglutamat, Olefinsulfonat, Cocoylalaninat) werden vom Rechner nicht als Zahl genommen; die App fragt nach dem Wert der eigenen Ware. Katalogabgleich (`catApply`) kennt die Felder.
- Artikelseite: neues einklappbares Menü „Tensidwerte“ (WAS-Gehalt, Tensidklasse) am Seitenende, eigener Wert `i.was`/`i.tkl` vor Katalog, wie bei den Seifenwerten. Der Tensidrechner füllt den WAS-Gehalt aus dem Katalog vor (grau) und lässt Überschreiben zu.
- Tests t92 (22), t93 (Prüfung EN-Reste); t73, t84, t90 an die neue Struktur angepasst.

## Etikettendruck mit Suche, Warnhinweise, Werte-Spalten, Rezeptschritte (js30/js31, Katalog 1.5.1)
- Etikettendruck: Suchzeile über der Druckliste. Antippen eines Treffers setzt den Rohstoff auf die Druckliste (mit Entfernen-Knopf, Zähler, Vorschau). Die frühere Checkbox-Liste mit allen Rohstoffen ist ersetzt; Alle/Keine/Noch nicht gedruckt wirken weiter auf die Druckliste. Test t94.
- Katalog 1.5.1: Warnhinweise (`w`) für Wasserstoffperoxid (EU Anh. III Nr. 12), Kalium-/Natriumhydroxid, Cyclomethicon, Glykolsäure. Der rote Kasten „Warnhinweis“ auf der Artikelseite zeigt sie. Test t95. Wichtig: `build_netlify.py` liest den Katalog aus `/home/claude/work/katalog_master.json`, vor dem Bauen dorthin kopieren.
- Lager (Expertenmodus): neue Spalten und Sortierungen Dichte (auch aus dem Katalog), WAS, Tensidklasse, NaOH, KOH, Jodzahl, Schmelzpunkt, RZF, Härte, Einsatz in Seife, Spreitwert. Lücken finden › „Fehlende Werte …“ zeigt je Wert „n ohne, m mit“ und blendet die Spalte beim Filtern ein. Eigene Werte haben Vorrang vor dem Katalog. Test t96. Noch offen: Export-Spalten und Dashboard-Karten für diese Werte.
- Katalog-Abdeckung (1050 Artikel): Dichte 95, Verseifungszahl 95, WAS 28, Tensidklasse 61, Jodzahl 89, Schmelzpunkt 52, RZF 40, Härte 36, Warnhinweise 6.
- Rezepte: `splitMods` teilt Ablauf-Module mit „1. … 2. …“ in je ein Arbeitsschritt-Modul, Phase im Titel wenn eindeutig erkennbar (Text nennt „Phase X“ oder Phasenname passt). Gilt für Testrezepte (Daten und bereits geladene, einmalig über `S.migSteps`) und für jeden Rezeptimport (`rzParse`). Eigene Rezepte werden nicht umgebaut. Test t97.
- Lückenfinder mit Ausschlussregeln (`APPL` in js31.js): Seifen-/Fettwerte zählen nur bei Pflanzenöl, Butter & Wachs, Ester & Emollient, Seifenrohstoff; Spreitwert bei Pflanzenöl und Ester; WAS und Tensidklasse nur bei Tensid und Emulgator. Dichte gilt für alle. Testrezepte tragen weiter `r.demo`; eigene und aus Vorlagen erstellte Rezepte haben das Feld nicht.
- Artikelseite: Überschriften von Beschreibung/Funktion, Verwendung/Wirkweise und Notiz sind in Ansicht und Bearbeiten Versalien, fett und größer als der Text; der Hinweis „Vorschlag aus dem Katalog, ungeprüft“ steht immer in der zweiten Zeile. Notiz-Text ist halbfett (`fldHead` in js31.js). Test t98.
- Schlagwörter (js31.js): `i.tags` je Artikel, vorgegebene Liste `TAGS_BASE` (21 Begriffe) zum Antippen plus eigene (`S.tags`). Auf der Artikelseite beim Bearbeiten unter Notiz, in der Ansicht als Chips, die in die gefilterte Liste springen. Suche findet Schlagwörter; Lücken finden › „Schlagwort …“ und „Ohne Schlagwort“; Spalte und Sortierung „Schlagwörter“. Offen: Export-Spalte, mehrere Filter gleichzeitig. Test t99.
- Form: der Hinweis „Vorschlag aus dem Katalog, ungeprüft“ entfällt am Feld Form (Bestätigungsstatus wird nicht gepflegt); bei Beschreibung und Verwendung bleibt er.
- Schlagwörter beim Bearbeiten bleiben wie ursprünglich (Vorschläge zum Antippen, eigene hinzufügen); die Idee „Tags ins Notizfeld verschieben“ hat der Nutzer verworfen. Tags gibt es nur als Chips auf der Artikelseite, in Suche, Filter und Spalten.
- Spalten-Menü (Expertenmodus, `sheetColsX2` in js31.js): oben die gewählten Spalten mit ↑ ↓ ×, darunter einklappbare Gruppen Bestand und Preise, Artikeldaten, Seifen- und Fettwerte, Tensidwerte, Schlagwörter. Jedes Schlagwort ist eine eigene Spalte (Häkchen, sortierbar), Schlüssel `tag:Name` (`ensureTagCols`). Test t100.

## KI-Konzept und Landkarte der App (07.11.2026, nur Dokumente, kein App-Code)
- Neu: `src/KI_KONZEPT.md` (Konzept KI-Funktionen in Abschnitten 1 bis 10: Leitbild, Architektur, Funktionen A Erfassen, B App-Guide, C Auswerten, D Rezept-Chat, Testsatz, Rückfallstand, Reihenfolge und Risiken, Beschlussprotokoll) und `src/APP_LANDKARTE.md` (Struktur der App aus der laufenden Fassung ausgelesen; Lücken in deren Abschnitt 10). Beides ist Entwurf; gebaut wird erst nach dem finalen „Go“ des Entwicklers (Abschnitt 9.4 des Konzepts listet die offenen Entscheidungen).
- Entschieden/festgehalten: KI hängt sich in die vorhandene Import- und Bestätigungsstrecke; Regeln und Rechner bleiben Stufe R0 (Rechenstufen R0 bis R2, damit „Stufe“ nicht mit den Validierungsstufen des Katalogs kollidiert); KI schreibt nie still in `S`; API-Schlüssel nie in `S` und nie in der Sicherung; KI standardmäßig aus; KI-Testfassung soll mit eigenem Datenbanknamen laufen (Vorschlag), weil Pages main ausliefert und die PWAs sich selbst aktualisieren.
- Kommentar des Entwicklers zu Abschnitt 1 eingearbeitet (1.7: KI-Werte und KI-Rezepte werden nach Praxistest durch den Nutzer bestätigt; Benennung der Stufe offen).
- Rückfallstand: Branch `ohne-ki` auf Commit 788a9d5 (auf GitHub, nie weiterentwickeln). Der Tag `ohne-ki-2026-11-07` liegt nur lokal (Tag-Push 403). Weiterarbeit zunächst auf main; KI-Branch `ki` mit eigener Datenbank folgt, sobald KI-Code entsteht.
- Vertrauensstufen für KI-Werte beschlossen (Konzept 1.7): KI höchstens Stufe 1, Übernahme durch den Nutzer Stufe 2, Bestätigung Stufe 3; verifiziert erst nach Bestätigung.
- Beschlossen am 07.11.2026: Originalfoto beim KI-Import wird nicht gespeichert (gelöscht danach); Arbeitsregel „Landkarte im selben Commit pflegen“ steht jetzt in `UEBERGABE.md`.
- Offen: Entscheidungen 1 bis 3, 5, 6, 8 bis 10 im Konzept (Abschnitt 9.4), insbesondere ein optionales Bewertungsformular je Charge vor Start der echten Erfassung (Datenmodell Rezeptbuch, additiv).


## Bewertungsformular in der Charge (07.11.2026)
- Neu: src/proto/js32.js (Wrapper um rzChgs/rzChg aus js19.js), Eintrag in patch7.py, EN/ES in i18n7.py, Test src/tests/t101.js.
- Daten additiv und optional: c.k={kons,duft,aus,haut}, c.bew=[{id,date,stars,k,note}]. Erstbewertung c.stars/c.note unverändert; Export und Statistik (js23.js) unverändert.
- Tests: t101 ok, t83 bis t100 ohne Fehler.
- Offen: Filter "noch nicht nachbewertet" (nur Idee).


## KI Stufen 3 bis 5: Testsatz, Dienst-Schicht, App-Guide (07.11.2026)
- Neu: src/testdaten/gen_ki.py (erzeugt proto/testdaten_ki.js), proto/js33.js (kiCall, kiOn, Einstellungen KI-Funktionen, KI-Testsatz laden/entfernen), proto/js34.js (App-Guide, Mehr-Eintrag nur bei freigeschalteter KI), Zeile in js30.js (Einstellungsliste), patch7.py, i18n7.py, build.sh (erzeugt wissen/app-landkarte.md), Tests t102 (neu), t92 (erwartete Liste um KI-Funktionen ergänzt).
- Schlüssel und Modell liegen in eigenen localStorage-Einträgen (inciheinz-ki-key, inciheinz-ki-cfg), nicht in S, nicht in der Sicherung. Ohne Schlüssel kein Netzwerkaufruf (getestet: 0 Aufrufe).
- Offen: Modellname gemini-3.8-flash gegen die echte API prüfen (aus der Entwicklungsumgebung nicht erreichbar, beim ersten Prüfen mit deinem Schlüssel zeigt sich das). Nächste Stufe: C R0 Auffälligkeiten, danach A Erfassen.


## Stufe 6 Auffälligkeiten und Modellauswahl (07.11.2026)
- Neu: proto/js35.js (ausData, sheetAus, Kachel über Wrapper um stat()), Test t103 (prüft W1 bis W5 des Testsatzes, Toleranz, leere Daten, EN), Modell-Chips und Antwortzeit in js33.js, EN/ES in i18n7.py.
- Daten werden nur gelesen. S.ausTol (Toleranz) ist ein neues optionales Feld.
- Hinweis: In einer frischen App liegen Beispielrohstoffe mit Preisen; sie erzeugen eigene Hinweise (Lieferantenwechsel). Der Test leert deshalb vorher.
- Offen: nächste Stufe A Erfassen (A1/A2 Rezepte aus Text, dann Foto/Handschrift).


## KI A1 und A2: Rezept aus Text, Foto und Handschrift (07.11.2026)
- Neu: proto/js36.js (kiRezCheck als Prüfer, rzKiRun, rzKiPhotoRun), kiJson und Optionen json/image in js33.js, Test t104 mit simulierter KI-Antwort.
- Im Rezept-Import erscheinen "Mit KI genauer lesen", "Foto mit KI lesen", "Aus Galerie mit KI", nur bei freigeschalteter KI. Gesendet wird nur der Rezepttext bzw. das verkleinerte Foto (max. 1600 px), das Foto liegt nur im Arbeitsspeicher und wird danach verworfen.
- Zutaten ordnet die App lokal zu (rziMatch, wie bisher). Der Prüfer verwirft Aussagen mit Wirk- oder Gesundheitsversprechen, markiert unklare Einheiten (TL, EL, Teile), ml ohne Dichte, Prozent ohne Ausbeute und eine abweichende Summe. Ergebnis immer erst in der Vorschau, dann Editor, dann Speichern. Am Rezept steht der Hinweis "Aus Text mit KI erfasst" bzw. "Aus Foto/Handschrift erfasst".
- Offen: Qualität mit dem echten Modell prüfen (erst nach "Schlüssel prüfen").


## KI A3, A4 und EAN: Produktseite, Rechnungen (07.11.2026)
- Neu: proto/js37.js, Test t105 (simulierte KI-Antwort), EN/ES in i18n7.py.
- EAN aus Rohtext (ohne KI): eanOk (Prüfziffer, 8/12/13 Stellen), eanFind; parseProduct übernimmt eine eindeutige 13-stellige EAN auch ohne Stichwort. Die Vorfilterung behält Zeilen mit EAN.
- Lokale Vorfilterung kiFilter: entfernt Zeilen mit IBAN, Konto, Telefon, Mail, Web, Kundennummer, Adresse (PLZ Ort, Straße Nr.), Steuer- und Firmenangaben; bei Rechnungen bleiben nur Zeilen mit Ziffern oder Schlüsselwörtern und die ersten zwei Zeilen (Lieferantenname). Der Nutzer sieht den zu sendenden Text vor dem Senden und kann ihn ändern.
- A3: "Mit KI genauer lesen" in "Aus Produktseite übernehmen", Ergebnis läuft durch die vorhandene Vorschau (prodPrev/prodApply). INCI bleibt "ungeprüft".
- A4: Mehr › Rechnung einlesen (nur bei KI): Text einfügen, Textdatei oder Foto lokal per OCR. Preise werden mit dem Rechnungsdatum als Bezug eingetragen (Feld src "aus Rechnung ... vom ..."). Bestand wird nicht verändert (Option "Bestand buchen" ist bewusst noch nicht gebaut). Versand und Rabatt werden getrennt gezeigt. Doppelte Rechnungen (Lieferant, Nummer, Datum) werden erkannt (neues optionales Feld S.inv). Positionen ohne Lagerartikel oder mit nicht passender Einheit werden nicht vorausgewählt.
- Offen: Qualität mit dem echten Modell prüfen; PDF-Text direkt lesen (bisher Text kopieren oder Foto/Screenshot per OCR); "Bestand buchen" für aktuelle Lieferungen.


## KI C: Auffälligkeiten erklären (07.11.2026)
- Neu: proto/js38.js (ausKi, kiAusCheck), Test t106, Button "Mit KI erklären" unten in der Auffälligkeiten-Tabelle (nur bei KI).
- Gesendet wird nur die Tabelle aus ausData() mit Kennungen F1, F2 … (Rezeptnamen, Rohstoffnamen, Zahlen). Der Prüfer verwirft jede Aussage ohne gültigen Bezug auf eine Kennung, mit Ursachenbehauptung (verursacht, definitiv …) oder Wirk-/Gesundheitsaussage und zeigt die Zahl der verworfenen Aussagen. Ausgabe: Zusammenfassung, Rückfragen, mögliche Erklärungen mit Beleg und "Nachsehen". Immer als "Von der KI formuliert, nicht geprüft" gekennzeichnet.
- C2 Alternativen und Rückfragen mit Antwort-Speicherung sind noch nicht gebaut.

## KI D: Rezept-Chat und Meine Regeln (07.11.2026)
- Neu: proto/js39.js (Chat-Engine, Werkzeuge, Karten), proto/js40.js (Wissensanbindung kiWissen, Nutzerregeln), in patch7.py nach js38 eingetragen. Test t107. Zusätzlich kiFmt in js34.js (Fett/Kursiv/Backticks in Antworten sauber dargestellt).
- Mehr-Menü: Zeile "Rezept-Chat" (nur bei KI an). KI-Funktionen: Zeile "Meine Regeln".
- Ablauf: Je Nachricht geht Verlauf (nur Text) plus neue Nachricht an Gemini mit Werkzeugen (kiChatStep, bis 8 Runden, Antworten der Werkzeuge verbatim inkl. Thought-Signatures zurück). Werkzeuge lesen und rechnen nur, sie schreiben nichts: lager_suche, katalog_suche, artikel_details, rechne_seife (Port von seiCalc), summen_check, seife_als_rezept, vorschlag_rezept (über kiRezCheck), vorschlag_einkauf, wissen_suche.
- Karten im Chat: Seifenrechnung (feste Sicherheitstexte der App), Rezeptvorschlag "Als Entwurf öffnen" (Chat als Markdown an der Version in v.chat), Einkaufsliste "Auf die Einkaufsliste" (fehlende Katalogartikel werden mit Bestand 0 angelegt, Rückgängig möglich). Fiktive Planung mit Katalogartikeln ohne Bestand, "mischbar" richtet sich nach Bestand.
- Nutzerregeln S.kiRegeln [{id,text,date}]: 8 bis 200 Zeichen, höchstens 30, Prüfer lehnt Wirk-/Gesundheitsaussagen und Versuche ab, Master-Regeln zu ändern. Sie hängen im Systemprompt unter den Master-Regeln ("nachrangig"). "Als Regel merken" unter jeder KI-Antwort.
- Kontext: ab ca. 12000 Zeichen Verlauf wird per KI zusammengefasst (CH.summary).
- Wissensbasis: wissen/index.json ist noch leer/nicht vorhanden, der Chat sagt das offen. Dateien liefert Andreas später.
- Offen: Chat-Verlauf an der Version anzeigen; Wissensdateien; Google-Suche/Denkstufe mit echtem Schlüssel testen; C2 Alternativen.

## KI: Mehrfachbilder, Artikel per Screenshot, Korrekturen (07.11.2026)
- Neu: proto/js41.js (Artikel: "Foto mit KI lesen" und "Screenshots mit KI (bis 5)" im Blatt "Aus Produktseite übernehmen", Vorschau mit Haken wie beim Text; nav bekommt z-index 10, damit Listenzeilen nicht über dem Neu-Knopf laufen). Test t108 (t109 prüft die Ebene des Neu-Knopfs).
- kiRaw nimmt opts.images (Liste) zusätzlich zu opts.image; Summe der Bilddaten höchstens 18 MB.
- Rezept: bis zu 5 Fotos/Screenshots in einer KI-Anfrage (rzKiPhotoRun), Textgrenze für "Mit KI genauer lesen" von 8000 auf 40000 Zeichen, Prompt-Hinweis auf Webseiten-Beiwerk, Fehlermeldungen scrollen in Sicht (vorher stand sie über dem Button, daher "ging nichts").
- OCR (lokal) nimmt bei Rezept- und Rechnungsimport aus der Galerie bis zu 5 Bilder und fügt den Text zusammen (ocrStart/ocrRun in js13.js). Mehrbild-OCR nur per Syntaxcheck geprüft, Tesseract läuft in den Tests nicht.
- Rechnungen gehen weiter nur über lokale OCR plus Filter (Name, Konto, Adresse bleiben auf dem Gerät), nicht als Bild an die KI.

## KI: Datenblatt-Werte am Artikel (07.11.2026)
- "Aus Produktseite übernehmen" liest bei KI (Text, Fotos, Screenshots) zusätzlich Dichte, Verseifungszahl, NaOH-Bedarf, Jodzahl, Schmelzpunkt und "sonstige" Angaben (pH, Flammpunkt, Einsatz laut Hersteller, H-Sätze …). prodExt (js37.js) prüft: Zahlen und Spannen nur in plausiblen Bereichen, Dichte mit Einheit (kg/m³ wird umgerechnet), Wirkaussagen fallen raus. Vorschau mit Haken und "bisher" je Wert (js41.js: prodPrev/prodApply-Wrapper). Felder: dens, sapk, sapn, iod, smp; Rest als Block "Aus Datenblatt (Datum): …" angehängt an die Notiz, nie überschrieben.
- Nach Abbruch der Übernahme (zum Beispiel Lieferant fehlt) wird nichts geschrieben. Produktbilder werden mit 2000 px gesendet (kiShrink nimmt jetzt eine Größe). Tests t110, t111.

## KI-Import: Katalog-Zuordnung und Übersetzungsspeicher (07.11.2026)
- Anlass: Rezept von englischer Seite wurde mit englischen Zutaten, Phasen, Schritten übernommen (wörtlich aus dem Text, nicht aus dem Katalog).
- Neu: proto/js42.js. Nach der Extraktion (rzKiRun, rzKiPhotoRun) ruft rzKiLok eine zweite KI-Anfrage: Katalog als Liste id|Name (auch eigene Lager-Artikel ohne Katalogbezug) plus unzugeordnete Zutaten und Texte. Antwort: je Zutat eine Katalog-ID oder null, dazu Übersetzungen. Prüfer: ID muss in CM oder im Lager existieren (erfundene IDs fallen weg), Übersetzungen ohne < >, ohne neue Wirkaussagen, höchstens 700 Zeichen. Zugeordnete Zutaten zeigen den Katalognamen, der Originalname steht in z.on. Fehlschlag der zweiten Anfrage bricht den Import nicht ab (Hinweis in der Vorschau).
- KI_RZ_SYS liefert zusätzlich "sprache" (de/en/es/sonst); d.lang wird am Rezept gespeichert. Übersetzt wird nur, wenn die Originalsprache von der App-Sprache abweicht, und zwar in die beiden anderen App-Sprachen.
- Übersetzungsspeicher: S.tm {Originaltext:{src,de,en,es}}, wird beim Übernehmen in den Editor (rzImportOpen) geschrieben. Die Sprachschicht (patch4.py: tmGet, tmOn, trStr, trNode, trWalk, Observer) ersetzt beim Anzeigen Textknoten, die exakt einem Original entsprechen, auch bei Klasse nm und auch in Deutsch. Eingabefelder und Textareas zeigen weiter das Original. Beim Sprachwechsel erscheinen Rezeptname, Phasen, Zutaten, Schritte und Hinweise damit in der gewählten Sprache, das Original bleibt unverändert.
- kiRaw: opts.max erlaubt größere Eingaben (Katalogliste ca. 25000 Zeichen).
- Test t112 (Zuordnung, erfundene ID, Übersetzung, Sprachwechsel DE/EN/ES, Speichern, Fehlerfall). Regression t83 bis t111 ohne Fehler.
- Offen: Übersetzung bestehender Rezepte beim Sprachwechsel (Angebot "Rezepte übersetzen"), Chat-Vorschläge und Rezeptkarte/PDF-Druck in der Fremdsprache prüfen, Aufräumen alter S.tm-Einträge.

## Übersetzungsmanagement nach Redakteurskonzept (07.11.2026)
- Konzept von Andreas: Zielsprache = Muttersprache (Systemsprache), alles Fremde wird mit Priorität dorthin übersetzt; Originalsprache wird gekennzeichnet und ist die Quelle; andere Sprachen sind intern gepflegte Fremdsprachen; Lücken im Translation Memory bleiben möglich (selbst eintragen oder KI); Katalogbegriffe sind gesperrte Terminologie.
- Umgesetzt (proto/js42.js neu geschrieben, proto/js43.js neu): S.mut (Zielsprache, sonst navigator.language, nur de/en/es), mutL(), recSrc(d)=d.lang||Zielsprache. Import: KI erkennt die Sprache (ISO-Code), Schritt 1 Katalog-Zuordnung per ID (eigene Anfrage), Schritt 2 Übersetzung nur in die Zielsprache (Häkchen "Auch in alle anderen Sprachen übersetzen" im Importblatt). Ist die Quelle die Zielsprache, wird nicht übersetzt. d.lang wird gespeichert und in der Rezeptansicht als "Originalsprache" angezeigt.
- Translation Memory S.tm {Original:{src,de,en,es,st:{lang:'ki'|'hand'}}}: Einträge ohne st gelten als 'ki'. tmSet/tmMerge/tmSt. Anzeige über die Sprachschicht (tmGet in patch4.py), Lücken zeigen das Original.
- Blatt "Übersetzungen" am Rezept (vierter Knopf in der Aktionsleiste): Original (schreibgeschützt) und Zieltext je freiem Text, Sprachwahl, "Meine Sprache ändern", Speichern (von Hand = 'hand'), "Leere mit KI übersetzen" (nur Lücken, 'ki', Handeinträge bleiben).
- Sammelfunktion Mehr › Rezepte übersetzen (Rezeptbuch, KI an): Zielsprachen wählen, zählt Rezepte mit Lücken, eine KI-Anfrage je Rezept, Fortschritt, Abbruch, Stopp bei Limit.
- Terminologie: Zutaten mit Katalogtreffer werden nie von der KI übersetzt (kommen aus dem App-Wörterbuch); rzGlossar gibt sie als feste Begriffe an die KI. rzTexts sammelt nur freie Texte und lässt App-Texte (Wörterbuch) aus.
- Prüfer kiTrTexts/trOk: höchstens 900 Zeichen, ohne < >, ohne neue Wirkaussagen.
- Landkarte: App-Guide schnitt alles ab "## 9." weg, damit auch die Nachträge. Jetzt werden nur Abschnitt 9 und 10 entfernt (js34.js kiMap); neuer Abschnitt "4a. KI-Funktionen" mit allen Funktionen und Menüwegen.
- Test t112 (Zuordnung, erfundene ID, Zielsprache, Lücken, Handeintrag, KI-Füllung, Sammelfunktion, Limit, Quelle=Zielsprache). Regression t83 bis t111 ohne Fehler.
- Offen: Rezeptkarte/PDF/Teilen in der Fremdsprache, Übersetzung neuer Artikeldaten (Begriffe als deutsche Vorschläge), Zielsprache in den Einstellungen, Aufräumen alter S.tm-Einträge, Chat-Vorschläge.


## Dokumentsprache und Artikelbegriffe (07.11.2026)
- Neu: src/proto/js44.js. Druck (Karte, Rezeptbuch), Textexport und Teilen als PDF haben eine Wahl „Sprache des Dokuments“ (Standard: Sprache der App; Deutsch, English, Español). Mechanik: globales DOCL, withLang(l,fn) schaltet LANG zeitweise um. HTML-Druck wird per DOMParser und trWalk übersetzt (Übersetzungsspeicher zuerst, dann Wörterbuch), PDF über TT in T und pdfWrap, Text über eine Datenkopie des Rezepts (docData) plus Beschriftungen. Lücken zeigen den Originaltext. Rezeptdaten werden nie verändert (Test prüft das).
- Zielsprache jetzt global: Mehr › Einstellungen › „Meine Sprache (Zielsprache)“ (S.mut).
- Artikeldaten per KI (Produktseite, Foto, Screenshots, Datenblatt): kiProdSys() hängt die Ausgabesprache (Zielsprache) an; name und Freitexte in sonstige in der Zielsprache, name_original wörtlich. Beim Übernehmen steht der Originalname in der Notiz („Originalname: …“), sofern der Name übernommen wurde. INCI, Zahlen, CAS, H-Sätze bleiben unverändert.
- Fix: im Script darf kein Literal '</body>' stehen (beendet das Script), deshalb '</bo'+'dy>'.
- Tests: t113 (Dokumentsprache: ES/DE/Original, Daten unverändert, PDF, Auswahl im Blatt), t114 (Zielsprache-Einstellung, Ausgabesprache im Prompt, Originalname). Offen: Zahlen-/Datumsformat je Dokumentsprache, Rechnungspositionen, Vorlagen-Überarbeitung (kommt später).

## Fix Rechnung mit vielen Positionen (07.11.2026)
- Ursache: festes KI-Zeitlimit 40 s (kiRaw) reichte für eine Rechnung mit 48 Positionen nicht. Jetzt 45 s + 8 ms je Zeichen + 15 s je Bild, höchstens 170 s (opts.timeout überschreibt).
- Rechnungstext vor dem Senden: Strichcode-Reste (|, I, l-Folgen) und Zeilen ohne Buchstaben/Ziffern entfernt (js37 invStep).
- Offen: Texterkennung liest Fotos teils falsch („Weihrauchol“, „10m!“); Option „Bilder direkt an die KI“ würde auch Adresse mitsenden und braucht eine Einwilligung im Dialog.

## Zahlen und Datum je Dokumentsprache (07.11.2026)
- rzCardHtml und rzTextOf laufen bei gesetztem DOCL unter withLang, dadurch folgen Dezimal- und Tausendertrennzeichen und Datum (nf, dde, rzIv) der Dokumentsprache. patch4.py: dde nutzt jetzt LOC statt fest de-DE (wirkt auch in der App-Oberfläche je Sprache). Textexport übersetzt die Zeile „Version n · Datum“.

## Übersetzung als Arbeitstext übernehmen (07.11.2026)
- Übersetzungsblatt: Knopf „Als Arbeitstext übernehmen“ (trAdoptAsk/trAdoptGo in js43.js). Erzeugt eine neue Version, in der Name, Zweck, Phasennamen, freie Zutaten und Ablauftexte in der gewählten Sprache stehen (d.lang = diese Sprache, d.olang = bisherige Originalsprache). Die alte Version bleibt. Das Original wandert als Quelle in den Übersetzungsspeicher (Schlüssel = neuer Text, Eintrag in der Originalsprache, Status „von dir“), so erscheint es bei App-Sprache = Original. Texte ohne Übersetzung bleiben im Original. Rezeptansicht und Blatt zeigen „Originalsprache“ aus d.olang.
- Test t115. Offen: einzelne Übersetzungen als „geprüft“ bestätigen; Mischsprachen in KI-Feldern Name/Zweck prüfen.

## Rechnung: Positionen ohne Lagerartikel, Alle auswählen (07.11.2026)
- invPrev: Positionen ohne Lagerartikel mit Preis und Packungsgröße sind anhakbar („wird als neuer Rohstoff mit Bestand 0 angelegt“); Kontrollkästchen „Alle Positionen auswählen“ (invAll). invCommit legt per invNewItem fehlende Rohstoffe an (Name ohne Größenangabe, Katalogtreffer wenn möglich, Bestand 0, unk=true, Notiz „Aus Rechnung angelegt“) und trägt den Preis mit Rechnungsdatum in den Verlauf ein. Positionen ohne Größe oder Preis (Rabatt) bleiben gesperrt.
- Test t116. Offen: Zubehör (Gläser, Spender) wird wie Rohstoff angelegt, bis es eine Artikelart dafür gibt.

## Orientierung in Fenstern (07.11.2026)
- Zurück-Pfeil (.bk) steht auf Höhe des Titels, der Titel rückt ein (CSS in js44.js). Herunterziehen löst kein Neuladen mehr aus (overscroll-behavior). Tippen neben ein Fenster mit Eingaben (Textfelder mit Inhalt) schließt es nicht mehr, Hinweis „Zum Schließen nutze das X“. Texte in Rezeptimport (rzit), Rechnung (invt) und Produktseite (pt) werden als Entwurf bis eine Stunde im Gerät gehalten und beim nächsten Öffnen wiederhergestellt; Löschen bei X, Übernahme, Speichern. Test t117.
- Offen: einheitliche Fensterkopfzeile (Pfeil, Titel, X) für alle Blätter; Android-Zurück-Geste schließt weiterhin das Fenster.

## KI-Menü und Import-Zugänge (07.11.2026)
- Mehr › KI (Lager und Rezeptbuch): App-Guide, Rezept importieren, Rechnung importieren, Rezept-Chat (im Rezeptbuch zusätzlich Rezepte übersetzen). Lager › Import hat zusätzlich „Mit KI › Rechnung importieren“; Rezeptbuch › Import bleibt der Rezeptimport. Test t118.
- KI-Meldungen bei Zeitüberschreitung/Verbindungsabbruch raten zum Bleiben in der App (wechselt man die App, bricht der Browser die Anfrage ab); Schaltfläche zeigt „Die KI liest … (bis 30 s)“.

## Übersetzungsblatt mit allen Sprachen, feinere Gliederung beim KI-Rezeptimport (07.11.2026)
- Blatt „Übersetzungen“ (js43.js sheetRzTr): Reiter für alle Sprachen in TR3 (umbrechend, für viele Sprachen ausgelegt), markiert mit „Originalsprache“ (d.olang||d.lang) und „Zielsprache“ (S.mut). Der Reiter der Textsprache (recSrc) zeigt die Texte schreibgeschützt, ohne Speichern/KI-Knopf; alle anderen Reiter sind bearbeitbar.
- KI_RZ_SYS (js36.js): schritte jetzt {titel,text} mit kurzer Überschrift (kiRezCheck nimmt weiter auch reine Texte an, KI_WIRK-Filter auch für Titel); neue Hinweisarten „Anwendung“ und „Zubehör“ (als Notiz-Modul mit Titel, in KI_STD_T, deshalb nicht übersetzt sondern über das Wörterbuch); Aufforderung, Vorbereitung, Erhitzen, Mischen, Abkühlen, Abfüllen als eigene Schritte, Sicherheit/Achtung/Tipp/Haltbarkeit/Abfüllung getrennt zu halten.
- Offen: Schritte einer Phase zuordnen (Modul-Feld fehlt), Titel der Schritte bei Übersetzung prüfen.

## KI-Einstiege, Lieferant, Rechnungskorrektur (07.11.2026)
- js45.js (neu, letzte Datei): `rzNew()` (Plus im Rezeptbuch: bei aktiver KI Auswahl „Rezept mit KI erfassen“ / „Selbst schreiben“), Karte „Rezept mit KI erfassen“ oben auf der Rezepte-Seite (`#rzkib`), „Artikel mit KI erfassen“ im Neu-Blatt (`#artki`) und als erste Zeile auf der Lager-Eingabeseite. Ohne KI-Schlüssel unverändert.
- js37.js: `kiFilter` lässt in den ersten 10 Zeilen den Firmennamen vor Straße/PLZ durch (Lieferant); KI_INV_SYS fordert den Rechnungssteller. Neu: `invHead/invHeadGo` (Lieferant, Nr., Datum ändern), `invEdit/invEditGo` (Bezeichnung, Packungsgröße, Einheit, Anzahl, Preis je Position); Zeilenknöpfe „Rohstoff“ und „Werte“.
- Test t119. Offen: Praxistest mit echtem Key.

## Beta-Kandidat: Import-Menüs, Plus, Auslieferzustand, Anleitung (07.11.2026)
- js46.js (neu, letzte Datei): `sheetRzKi`/`RZKIMODE` (KI-Fenster zeigt nur KI; klassisches Fenster mit „Mit KI“-Zeile unten), Lager-Import um „Artikel mit KI erfassen“, `starterRez`/`freshData`/`freshAsk`/`freshGo`, `seed` überschrieben (leer; Test-Browser behält altes Lager), Hilfekapitel.
- js45.js: `rzNew` mit drei Wegen, Karte auf Rezepte-Seite (`#rzkibn`). js36/js42: KI-Zusätze nur bei `RZKIMODE`. js20: `demoLoad/demoRm` verknüpfen/lösen Beispielrezepte (`bsp`).
- Test t120. Hinweis: Die 27 Beispielrezepte sind eigene, ungeprüfte Testrezepte, keine Rezepte von Heike Käser.

## Editor-Hinweis zur Textsprache (07.11.2026)
- js46.js: `rzEd`-Wrapper zeigt im Editor einen Hinweis (`#rzedlang`), wenn die Rezepttexte nicht in der Zielsprache vorliegen, aber Übersetzungen existieren. „Übersetzung übernehmen“ (`rzEdAdoptAsk/Go`) nutzt `trAdoptGo` und öffnet den Editor neu. Test t121. Hinweistext ist nur Deutsch (dynamische Sprachnamen).
- Fehler behoben: js44 hatte `draftRestore` des Rezept-Editors (js23) überschrieben (Entwurf nach Neustart ging nicht). Eingabe-Entwürfe heißen jetzt `idraftRestore`. t67 wieder grün. Ältere Tests t55, t69, t75, t77, t82 melden abweichende Erwartungen (vermutlich überholte UI-Annahmen, nicht einzeln geprüft).

## Käser-Rezepte als Standardrezepte (07.11.2026, privater Betatest)
- Quelle: vom Nutzer angehängtes PDF „Naturkosmetik selber machen“ (Heike Käser, Freya). 33 Rezepte (Reinigung, Gesichtspflege, Lippen, Duschgele, Körper, Füße, Deo, Haar) in `src/proto/testdaten_kaeser.js` (`KAESER`, Schlüssel K01–K33), eingelesen über `starterRez` (js46.js, Feld `bsp`). Mengen aus den Prozentspalten abgeleitet (OCR-Zahlen unzuverlässig), Summen geprüft (31 mit 100 %, Passionsfrucht-Cremefluid 98,6 %, Kräuter-Fußbalsam 98 %). Herstellungsschritte sind gekürzt und in eigenen Worten, Quelle steht als Notiz je Rezept. Zutaten mit eindeutigem Katalognamen sind über `cid` verknüpft (155 von 332), Rest als freier Name.
- Nicht übernommen: Sonnenschutz, Baby, Zahnpflege, Masken, Badezusätze, dekorative Kosmetik, Rahmenrezepturen (Tabellen zu unsauber oder Sicherheitsthema). Vor einer Veröffentlichung (Play Store) entfernen oder durch eigene Rezepte ersetzen: Urheberrecht.
- Fix: `rzName` zeigt für Zutaten mit `cid` ohne Lagerartikel den Katalognamen (vorher leer in „Es fehlt:“).

## Import-Bestätigung und bearbeitbarer Zutatenkopf (07.11.2026, abends, vom Handy, ohne PC)
- Anlass: erster echter Praxistest (User Journey KI-Import): Funktionen liefen, aber der Nutzer konnte die erkannten Zutaten im Kopf nicht antippen, ersetzen, löschen oder als Rohstoff anlegen. Lehre: „funktioniert“ heißt für den Nutzer „fertig im Ablauf“; jede Funktion gegen den echten Prozess prüfen.
- Neu: `src/proto/js47.js` (angehängt in patch7.py nach js46). Statussymbole je Zutat (`rzZState`: l Lager, k Katalog, t nur Text), Kopfliste antippbar (`rzRefRows`, `rzZMenu` überschrieben): Bestätigen, Anderen Rohstoff wählen, Als neuen Rohstoff anlegen (`rzNewRaw`/`rzRawMake`, nur Name, `unk=true`, Notiz „Aus Rezept angelegt, Menge offen“), Verschieben, Reihenfolge, Entfernen. Auswahl: Vorbelegung mit dem Text bei unbekannten Zutaten, Zeile „als neuen Rohstoff anlegen“ (`rzSetZ('n')`).
- Import-Bestätigung: `rzImportOpen` markiert Zutaten, Phasen und Module mit `imp`; Darstellung grau (#8C7F6F) bis bestätigt, im Fokus schwarz; Hinweisband mit Zähler und „Alle bestätigen“; Häkchen je Zeile/Phase, „Bestätigen“ je Modul; `rzClean` entfernt die Marker, `rzSave` fragt bei grauen Resten einmal nach. Im Bearbeiten-Modus bestehender Rezepte gibt es keine grauen Marker, aber dieselben Menüs und Statussymbole.
- Test t123 (Import, Marker, Statussymbole, Neu anlegen, Ersetzen, Entfernen, Bestätigen, Speichern ohne Marker). Regression t83 bis t122 ohne Fehler, t67 ok 43/0.
- Offen (Nutzerwunsch, noch nicht gebaut): Zutaten-Kopfliste auch direkt Menge editierbar; Wirkung des Löschens/Ersetzens im Kopf auf Phasen ist gelöst, weil die Phasenzeile dieselbe Zutat ist; Schritte einer Phase zuordnen; Praxistest mit der Freundin.
- Hinweis für den PC-Abgleich: STAND.md, INDEX.md und die Kopie in Toolsbyclaude wurden NICHT aktualisiert (kein PC-Zugriff). Beim nächsten Chat mit PC: git pull im Offline-Repo, STAND.md (Modulstand Rezeptbuch, „Nächste Aufgaben“), ENTWICKLUNGSVERLAUF.md und UEBERGABE.md abgleichen.

## Rezept löschen, Zielsprache als Eintrag, antippbare Guide-Pfade (07.11.2026, spät, Handy)
- Rezept löschen gab es bisher nirgends: neu `rzDelAsk/rzDelDo` (src/proto/js48.js), roter Link am Ende der Rezeptseite, Rückfrage, Rückgängig-Leiste, Chargen bleiben („Gelöschtes Rezept“).
- Einstellungen: „Meine Sprache (Zielsprache)“ ist jetzt ein Listeneintrag (js30 `setMain`) mit eigener Seite `sheetMutLang` (js44); der frühere eingeblendete Block (`#mutset`) ist entfernt. t114 angepasst.
- App-Guide: Pfade in KI-Antworten (fett, mit ›) werden zu Knöpfen (`kiLinks` in kiAsk, `kiPathGo` klickt den Weg per Text durch Navigation und Zeilen); findet er einen Schritt nicht, kommt ein Toast. Die Landkarte kennt jetzt „Rezept löschen“.
- Entscheidungen aus dem Gespräch: Zutat tauschen wirkt nicht auf Phasen/Module (dieselbe Zeile); Module sind nicht an Zutaten gebunden, Phase löschen schickt die Zutaten zurück in die Kopfliste. Mengen im Kopf ändern ist Komfort und bleibt aus. „Fertig“ bestimmt der Nutzer bzw. seine Testgruppe, kein Abschlusskriterium in der Übergabe.
- Test t124 (Löschen, Rückgängig, Einstellungseintrag, Guide-Pfad). Regression t83 bis t123 ohne Fehler.
- Offen/Idee: Schritte einer Phase zuordnen wäre eine KI-Aufgabe im Importprompt (Feld je Schritt), mit Prüfregel dahinter; noch nicht gebaut.

## Bestand Sonja: Lagerreport bereinigt, Ölliste eingearbeitet, Importdatei (08.11.2026, Handy, nur Dateien)
- Quelle: `Vorlagen Lager Sonja/Lagerreport Sonja 071126.xlsx` (225 Zeilen, aus drei Tabellen, mit Redundanzen und Mengen/Preisen im Namen). Mengen, Preise und Zusätze aus dem Namen abgetrennt, Namen gegen `katalog.json` (1.5.1) abgeglichen (exakt, Schreibweise, Alias `a`, dann manuell). Ergebnis 180 Artikel (178 Katalog, 2 eigen). Gebinde je Artikel gesammelt (z. B. Vitamin E 10 ml; 50 ml, 8,90 €).
- Ölliste: zwei Fotos, Spalte 1 als Namen, durchgestrichene (14) ausgelassen, 53 Öle; alle Spalten in der Arbeitsdatei und als `oele_privat.json` (Schlüssel Katalog-ID). Wirkaussagen bleiben privat, nicht in Importdatei und nicht in die App.
- Importdatei im Format der App (`csvPlan`, js7.js: Spalten Name, INCI, Kategorie, Menge, Einheit, Preis, Quelle, EAN, Notiz). Wichtig: `csvPlan` erkennt Katalogartikel nur über den exakten Katalognamen `n` (nicht über Alias `a`), und die Einheit bestimmt die Art (g/ml) auch bei offener Menge; deshalb Einheit immer aus dem Katalog gesetzt. Menge bewusst leer (Gebinde ist nicht der Restbestand), Gebinde in der Notiz.
- Tests: `csvPlan(parseCSV(csv))` und `csvPlan(xlsxRows(xlsx))` gegen `repo/index.html` in Playwright: 180 neu, 0 schon vorhanden, 178 mit `cid`, 74 Volumen-/106 Gewichtsartikel, keine Seitenfehler. Kein App-Code, kein Katalog geändert.
- Offen: Zuordnungen „bitte prüfen“ (siehe STAND.md), Katalog-Tippfehler (Ravintsana, Diftöl Mango), Entscheidung, ob ein fester „Testbestand laden“-Knopf in die App soll, spätere private Ecke für die Ölinfos.

## Testbestand Sonja in der App (08.11.2026, Handy, Commit 867be6d)
- Neu `src/proto/js49.js`, angehängt in `patch7.py` nach js48: `TBS` (180 Zeilen im Importformat, Stand 07.11.2026), `tbsPlan` (ruft `csvPlan` auf, also dieselbe Erkennung wie beim Import), `tbsAsk/tbsLoad` (Einträge bekommen `i.tb='sonja'`, `adoptLief()`, Undo über `undoOffer`), `tbsRmAsk/tbsRm` (löscht nur `tb==='sonja'` mit `unk` und ohne Rezeptverwendung, entfernt danach das Kennzeichen), Umhüllung von `demoBlockHtml` (Überschrift „Testbestand Heinz“ statt „Testdaten“, darunter Block „Testbestand Sonja“). Nur im Expertenmodus sichtbar, kein Datenmodell geändert (`tb` ist ein freies Feld wie `demo`).
- EN/ES in `i18n7.py` (Überschriften, Sätze einzeln in eigenen Zeilen, damit die Regex-Übersetzung ohne optionale Teile auskommt).
- Test t125: Block sichtbar, 180 geladen, 178 mit Katalogbezug, alle offen, Einheiten 74 ml/106 g, zweites Laden meldet „Nichts Neues“, Entfernen behält Artikel mit Menge und mit Rezeptverwendung, Heinz-Testdaten unberührt. t92 an die Zeile „Meine Sprache (Zielsprache)“ angepasst (war schon vor dieser Änderung rot). Regression t83 bis t125 ohne Fehler.
- Ordner: `Vorlagen Lager Sonja/archive/` (für veraltete Reports) und `werkzeuge/` (build.py, files.py, gen_js49.py, oele.py mit privaten Ölinfos, README) angelegt. Offline-Repo `repo/` auf d118c0f; dafür wurden einmalig Löschrechte im Ordner erteilt (git pull, Lock-Datei eines abgebrochenen Pulls entfernt).
- Offen: Zuordnungen „bitte prüfen“ (siehe STAND.md), Katalog-Tippfehler Ravintsana/Diftöl Mango, private Ecke für Ölinfos, Abgleich mit weiteren Excel-Tabellen und Zetteln von Sonja.

## Katalog 1.5.2 und Testbestand Sonja nach Rückmeldung (08.11.2026, Handy, Commit 7511779)
- Katalog (auf Wunsch des Nutzers, ausnahmsweise in diesem Chat): K0167 „Ravintsara ätherisches Öl“, K0011 „Duftöl Mango“ (Tippfehler); neu K1077 Mandarine rot ätherisches Öl, K1078 Lavendelöl Österreich BIO, K1079 Bergamotte bergaptenfrei. Version 1.5.2, Datum 2026-11-08, 1053 Einträge, beide Katalogdateien identisch.
- `js49.js`: Datenteil neu aus `werkzeuge/gen_js49.py`, zehnte Spalte MHD (Tonka-Mazerat); `tbsPlan` mit Kopfzeile inkl. MHD. 180 Zeilen, 179 mit Katalogbezug, 1 eigene (Tonka Mazerat). Mandarine, Bergamotte und Lavendelöl Österreich sind jetzt Katalogartikel.
- Tests: t83 (34 statt 31 neue Einträge, Gesamt 1053), t85 (20 statt 17, Gesamt 1053/1054), t125 prüft zusätzlich Zuordnungen, MHD, Notiz, entfallene Namen. Regression t83 bis t125 ohne Fehler. Landkarte um Testbestand Sonja und 1053 ergänzt (`wissen/app-landkarte.md` neu erzeugt).
- Werkzeuge im Ordner angepasst (`build.py` Wörterbücher, `files.py`, `gen_js49.py`).

## 08.11.2026 – Testbestand Sonja korrigiert, Sonjas Notizen (Chat „INCIheinz“)
- Anlass: Sonja kannte Biokons Plus nicht. Ursache: Report enthielt Zeilen aus dem Blatt „olio natura“ (Wissensliste); Quelle `Rohstoffe Liste.xlsx` mit 8 Blättern.
- Bestand jetzt nur aus „Lager Jakobswiese“ plus Preiszettel-Zeilen: 142 Artikel (vorher 180), 60 Zeilen als „Nur Wissen“ entfernt.
- `src/proto/js49.js`: `TBS.sn` (Notizen/Alternativen je Artikelname), `tbsLoad` setzt `i.sn`/`i.alt`, neuer Block „Sonjas Notizen“ im Artikel (Wrapper um `artikel`), Tipp auf Beschreibung/Verwendung öffnet ihn. `i18n7.py`: EN/ES.
- Tests: `t126.js` neu, `t83.js` (kaputte Zeile aus dem letzten Commit repariert), Regression t83–t126 grün.
- Offen: 17 Report-Zeilen ohne Blatt prüfen lassen; Äth-Tausch-Tabelle (doTERRA) nur privat abgelegt; Mengen via Regal-Check.


## 08.11.2026 – Regal-Check abwählbar (Chat „INCIheinz“)
- Ursache: `toggleCat` sperrte das Abwählen, sobald Notiz oder Katalogtexte am Artikel standen; Artikel aus dem Testbestand Sonja tragen immer eine Gebinde-Notiz.
- Fix in `js49.js` (Wrapper): Abwählen erlaubt, solange nur Testdaten (Report-Notiz, Katalogtexte) dran hängen; Menge, Gebinde, Preise, eigene Texte sperren weiter. Test `t127.js`, Regression t83–t127 grün.
- Hinweis: Ravensara (K0384) und Ravintsara (K0167) sind zwei verschiedene Katalogeinträge, keine Dublette.

## 08.11.2026 – Regal-Check: Zuordnung sichtbar (Chat „INCIheinz“)
- Neu `src/proto/js50.js` (in patch7.py eingehängt): Karte „n Rohstoffe noch nicht dem Katalog zugeordnet“ bzw. „Alles zugeordnet“ auf der Regal-Check-Startseite, „n offen“ je Kategorie, offene Rohstoffe oben in der Kategorie, Zuordnen-Sheet (Katalogtreffer, „Bleibt eigener Rohstoff“ = `i.eig`, Rohstoff öffnen), „Öffnen“ an jedem Lagerartikel. EN/ES in `i18n7.py`. Test `t128.js`, Regression t83–t128 grün.
- Offen: Rückmeldung von Sonja, ob die Karte ausreicht; Rohstoffe aus „Neu › Als eigenen Rohstoff anlegen“ gelten zunächst als offen, bis bestätigt.
- Nachtrag: Testbestand-Einträge ohne Katalogtreffer (Tonka-Mazerat, Eigenkreation) werden beim Laden sofort als „eigener Rohstoff“ (`i.eig`) gesetzt und zählen im Regal-Check nicht als offen.

## 08.11.2026 – Lagerliste: Tags und Legende (Chat „INCIheinz“)
- Neu `src/proto/js51.js` (in patch7.py): Tag „ohne Katalog“/„eigen“ an Rohstoffen ohne Katalogverknüpfung (nur Listenansicht), Link „Symbole erklärt“ mit Legende. EN/ES in `i18n7.py`, Test `t129.js`, Regression t83–t129 grün.
- Klarstellung: Das gestrichelte Kreissymbol in der Liste heißt „leer“ (Bestand 0). Reine Text-Zutaten gibt es nur im Rezept („fehlt“), nicht im Lager.

## 08.11.2026 – Import-Entwurf orange, Kategorie im Zutatenkopf (Chat „INCIheinz“)
- `js47.js`: unbestätigte Einträge orange (#C2570C) statt grau, Banner „n Einträge noch nicht bestätigt“, `rzKatOf` zeigt die Kategorie im Zutatenkopf. `js42.js`: KI liefert bei Zutaten ohne Katalogtreffer optional `kat` (nur aus der Katalogliste, Anzeige „· Vorschlag“); nicht gegen die echte KI getestet. h2o in den Wassernamen-Regexen (js18/23/27/36/47). EN/ES, Test `t130.js`, Regression t83–t130 grün.
- Offen, nicht gebaut: „Alternativ ersetzen“ mit Vorschlags- und Freigabe-Ablauf, Schalter „Immer vorhanden“ (Wasser/Kochsalz), Kreuz in der Zutatenzeile, Alias Wasser/H2O für K0059 (Katalog-Chat).


## Phasen als Schritte im Ablauf (08.11.2026)
- Wunsch: Die von der KI erkannten Phasen (Dry/Wet phase) sollen auch in der Rezeptansicht und in Publikationen unter „Ablauf und Hinweise“ stehen. Ansicht, Rezeptkarte und Text-Export lesen `d.mod`, die Phasen lagen nur in `d.phasen`.
- Neu `src/proto/js52.js`: `rzPhMods(d)` legt je Phase mit Zutaten einen Schritt (Titel = Phasenname, Text „Zutaten: Name Menge, …“, Feld `ph` = Phasen-Id) an, nur wenn es noch keinen Schritt mit dieser Phase gibt. Läuft beim Übernehmen des Import-Entwurfs (vor dem Orange-Marker, Schritte gelten als „noch nicht bestätigt“). Im Editor Knopf „Phasen in den Ablauf übernehmen“ für bestehende Rezepte (`rzPhModsDo`). Es wird kein Arbeitstext erfunden, nur die Zutatenliste der Phase.
- i18n EN/ES ergänzt. Test t131 (Import, Knopf, Ansicht, Rezeptkarte). Regression t100, t127 bis t130 ohne Fehler.
- Offen: Schritte nachträglich mit geänderten Phasen abgleichen (Titel/Text bleiben stehen, wenn man die Phase umbenennt); Arbeitsschritte je Phase per KI zuordnen.

## Alternativen im Lager vorschlagen, nach Freigabe ersetzen (08.11.2026)
- Neu `src/proto/js53.js`. Fehlt eine Zutat im Lager (nicht Wasser), zeigt der Editor im Zutatenkopf, in der Phasenzeile und im Zutatenmenü orange „Alternativen im Lager: n“. Tipp öffnet die Vorschlagsliste (nur Rohstoffe mit Menge im Lager), Tipp auf einen Vorschlag fragt „Ersetzen?“, erst „Ersetzen“ ändert die Zeile (Name, Lagerartikel, Katalogbezug; Menge bleibt). Die Zeile zeigt dann „ersetzt: <alter Name> · Zurück“ (`z.sw`), Zurück stellt den alten Stand her. Kein automatischer Tausch.
- Quellen (`rzAlts`): 1 Regeln `RZALT_REGELN` (Liste von Namensgruppen, bisher Xanthan/Guarkernmehl und Zitronensäure/Milchsäure, FOLD-Namen ohne Umlaut-Auflösung, ä wird a), 2 Sonjas Tauschstoffe (`i.alt` bzw. `TBS.sn[name].a`, nur Texte, die einen Lagerartikel treffen; die Daten sind größtenteils Dosierungen und Infotexte, daher wenig Treffer), 3 gleiche Kategorie (höchstens 6, nicht bei KI-Vorschlag-Kategorie). Warnung, wenn das Lager weniger hat als das Rezept braucht.
- Offen: Regeltabelle fachlich ausbauen (durch Sonja prüfen lassen), Anzeige auch in der Rezeptansicht ohne Bearbeiten, Mengenanpassung beim Tausch, „alle fehlenden prüfen“ auf einmal.
- Test t132; Regression t100, t123, t127 bis t131 ohne Fehler. EN/ES ergänzt.

## Alternativen auch in der Rezeptansicht (08.11.2026)
- js53: `rzCalcRow` zeigt bei fehlenden Zutaten orange „Alternativen im Lager: n“ (gespeicherte Rezepte, ohne Bearbeiten). Vorschlagsliste und Rückfrage wie im Editor (`RZAV` = Ansicht). „Ersetzen“ öffnet das Rezept im Editor (`rzEdit`, Zutat über `z.id` wiedergefunden), der Tausch steht dort als „ersetzt: … · Zurück“, gespeichert wird erst als neue Version. Das gespeicherte Rezept bleibt bis dahin unverändert. Test t133.

## Eigene Alternativliste (08.11.2026)
- Wunsch: Alternativen kommen aus einer eigenen Liste, die Sonja pflegt und die mit ihren eindeutigen Notizen vorbefüllt ist; Mengen im Lager spielen keine Rolle; Kategorie nur als schwacher Vorschlag; Produktbeschreibungen in ihrer Spalte „Alternativen“ zählen nicht.
- Datenmodell: `S.alts = {schlüssel:{von:"Name|Alias", zu:["Name|Alias",…], tb:1 (Testbestand), ed:1 (vom Nutzer geändert)}}`. Namensvergleich über FOLD, Gleichheit oder Teiltreffer ab 5 Zeichen (`rzAltMatch`).
- `js53.js`: `rzAlts` neu, Reihenfolge eigene Liste (Beschriftung „Sonjas Liste“ bzw. „Eigene Liste“), feste Regeln `RZALT_REGELN`, zuletzt „Nur gleiche Kategorie“ (höchstens 3). Keine Mengenprüfung mehr (Menge unbekannt oder 0 zählt). Pflege: `rzAltEdit` (Liste mit Löschen, + Alternative hinzufügen über Lager/Katalog/eigenen Namen), erreichbar aus der Vorschlagsliste („Liste für diese Zutat bearbeiten“), aus dem Zutatenmenü („Alternativen festlegen“) und aus dem Artikel (Zeile „Alternativen“).
- `js54.js`: Seed `RZALT_SEED` (53 Öl-Einträge aus „Äth Tausch“ mit deutschen Namen/Aliasen, doTERRA-Mischungen ausgelassen, dazu Geogard 221→Cosgard, BTMS Pellets→BTMS 25), erzeugt mit `werkzeuge/gen_alts.py`. `tbsLoad` lädt ihn, `tbsRm` entfernt nicht geänderte Seed-Einträge. „Sonjas Notizen“ zeigt aus der Spalte „Alternativen“ nur noch kurze Namen als „Weitere Namen (Sonja)“.
- Nicht übernommen (Synonyme oder Handelsnamen, keine Tauschstoffe): Sodium lactate, Cocamidopropyl Betaine, Coco Glucoside, Nicotinamid, Perlastan SC 25, Lamesoft PO 65, Dermosoft/Dermofeel-Varianten, Cetylalkohol green MB, Kollagentensid, Rewoderm, Haarquat. Zahlen und Beschreibungen ignoriert. Für Emulgatoren hat Sonja keine Alternativen hinterlegt.
- Test t134; Regression t100, t123, t126 bis t133 ohne Fehler. EN/ES ergänzt.
- Offen: Gesamtübersicht der Alternativliste (alle Einträge), Gegenrichtung automatisch, Export der Liste in Sicherung/Export prüfen.

## Alternativliste in Sicherung und Export (08.11.2026)
- Sicherung: `doBackup` schreibt das ganze `S`, damit steht `S.alts` in der Sicherungsdatei, „Alles ersetzen“ stellt sie wieder her. „Nur neue Rohstoffe ergänzen“ übernimmt jetzt auch fehlende Alternativ-Einträge (js54, bestehende bleiben unverändert).
- Export der Bestandstabelle (`js8.js`): neue Spalte „Alternativen“ (`XCOLS.alt`, standardmäßig aus, zuschaltbar), Inhalt aus `rzAltTxt(i)` (Namen aus der Alternativliste, mit „; “ getrennt).
- Test t135 (Sicherung enthält 55 Einträge, Spalte, Ersetzen, Ergänzen, Speichern und Neuladen). Regression t100, t123, t126 bis t134 ohne Fehler.
- Offen: Rezeptdaten-Export (.json) enthält die Alternativliste nicht, nur die Gesamtsicherung.

## Alternativliste: falsche Treffer, Nachholen der Vorbefüllung (08.11.2026)
- Vorbefüllte Einträge gelten nur für ätherische Öle: `RZALT_NOT` (Aroma, Duft, Mazerat, Hydrolat, Wasser, Wildrose, Hagebutte, Rosenweihrauch, indicum, Extrakt, Butter) schließt solche Artikel auf beiden Seiten aus (`rzAltEntries`, `rzAlts`). Eigene oder geänderte Einträge sind davon nicht betroffen.
- Einmalig beim Laden (`load`-Wrapper in js54, Flag `S.altSeeded`): ist schon ein Testbestand Sonja geladen, wird die Vorbefüllung nachgeholt, ohne den Testbestand neu zu laden.
- Im Testbestand Sonja (142 Rohstoffe) haben danach 34 Artikel Alternativen (u. a. Teebaumöl, Lavendel, Bergamotte, Atlaszeder, Geogard 221, BTMS Pellets).

## Stränge (Chats) eingeführt (10.11.2026, Chat „INCIheinz“, nur Dokumente, kein App-Code)
- Vorbild ist AIUIheinz: Jeder Strang hat einen eigenen Chat, Chat-Name = Strangname. Register: Tabelle „Stränge (Chats)“ in `STAND.md`; je Strang `AUFTRAG_<STRANG>.md` im Ordner (Lager, Rezeptbuch, Katalog, KI, Bestand, Druck, Design, Idee). Neuer Startprompt `NAECHSTER_CHAT.md` (zugleich Projektanweisung): Wer nur den Strangnamen nennt, bekommt Rolle und Aufgaben aus Tabelle und Auftrag. Regeln: `UEBERGABE.md`, Abschnitt „Stränge“ (Grundgerüst nur Root, Katalogdateien nur Strang Katalog, Korrektur-Chats ohne Strukturänderung).
- Arbeitsorte klargestellt: Gearbeitet und gepusht wird im angehängten Repo, die PC-Kopie `repo/` ist nur lesbar und wird per `git pull` aktualisiert.
- Zuordnung der bisherigen Chat-Titel zu Strängen: Projektdokument `claude/chat-namen.md`.
- Dokumente zusammengeführt: Die Ordnerfassung dieser Datei enthielt die Abschnitte Bestand/Testbestand Sonja bis Import-Entwurf, das Repo die ausführlichen Alternativen-Abschnitte; beide sind jetzt in einer Fassung vereint (Sicherung der alten Ordnerfassung in `archiv/`).

## Knopf „Nach Update suchen“ im Mehr-Menü (30.11.2026, Chat „INCIheinz“ Root)
- Anlass: Der Auto-Update-Balken erscheint nur bei neuer Version; der Entwickler wollte per Tipp prüfen können, ob die App mit GitHub aktualisiert ist (Vorbild: Update-Pille im Heinz Dashboard, hier im INCIheinz-Design statt LED-Schrift).
- Neu `src/proto/js55.js` (in `patch7.py` nach js54): `upd55Row`, `upd55Go`, `upd55Ver`, `upd55Fmt`; umhüllt `sheetMehr` und hängt am Ende den Abschnitt „App“ mit grüner Pille und Statuszeile an (Lager und Rezeptbuch). Vergleich der Meta `inci-build` mit `index.html?u=…` (no-store), wie `chkUpd` in js14. Ergebnis: „Aktuell. Du hast die neueste Version vom …“, „Neue Version vom … gefunden“ (Knopf wird „Jetzt aktualisieren“, schreibt die neue Seite in den Cache und lädt neu), Fehlertext offline/Serverfehler, Hinweis in der Vorschau (file://). Stile `.upd55*` in `css18.css`, EN/ES in `i18n7.py` (N7 und drei P7-Regeln).
- Der Auto-Balken (`showUpd`/`chkUpd`) bleibt unverändert. Die angezeigte Zeit ist die Build-Zeit des Containers, nicht unbedingt die Ortszeit.
- Test `src/tests/t136.js` (lokaler http-Server): gleiche Version, simulierte neuere Version mit Neuladen, Serverfehler, Englisch, Rezeptbuch-Menü. Regression t83 bis t135 ohne Fehler. Landkarte ergänzt.

## App eingefroren, Strang „INCIheinz-Fundament“ angelegt (30.11.2026, Chat „INCIheinz“ Root, nur Dokumente, kein App-Code)
- Beschluss des Entwicklers: Die App wird für den Umbau auf eine modulare Struktur (Vorbild AIUIheinz: ES-Module ohne Build, kleine Dateien, gemeinsame KI-Schicht und Bildgenerierung) eingefroren; ab hier Designphase bis zum ersten Release v0.1.
- Eingefroren ist Commit `b000b0c`. Sicherungsbranch auf GitHub: `einfrieren/v0-2026-11-30`. Lauffähige, installierbare Kopie am PC: `INCI-App-Projekt/archiv/einfrieren-2026-11-30/` (index.html, sw.js, Manifest, Icons, katalog.json, wissen, ocr; `LIESMICH.md`, `START_Windows.bat`; Prüfsumme index.html b36648f7…). Aktivieren nur über http (nicht `file://`).
- Ausgangslage Bestandsaufnahme: eine `index.html` (1,8 MB) aus 49 `js*.js` und Patch-Skripten, gemeinsamer globaler Namensraum, Funktionen werden mehrfach umhüllt. Die Module-Umstellung ist bisher nirgends umgesetzt (bis 30.11. nur die Strang-Organisation hatte AIUIheinz zum Vorbild).
- Neuer Strang `INCIheinz-Fundament` (Auftrag `AUFTRAG_FUNDAMENT.md`, Register in `STAND.md`): Phase 1 Bestandsaufnahme ohne Codeänderung (`src/FUNDAMENT_INVENTUR.md`), Phase 2 Entscheidungen (Build ja/nein, Aufteilung Kern/Fachlogik, Pflege des gemeinsamen KI-Kerns), Phase 3 Umbau, Phase 4 KI-Schicht und Bildgenerierung. Gearbeitet wird auf einem Arbeitsbranch, `main` und GitHub Pages bleiben bis zur Freigabe unverändert.
- Eigene Domain bleibt in der Planung (kein Beschluss).


## Fundament Phase 1: Bestandsaufnahme (30.11.2026, Chat „INCIheinz-Fundament“, nur Dokument, kein App-Code)
- Neu `src/FUNDAMENT_INVENTUR.md` auf dem Arbeitsbranch `fundament/phase1` (`main` und GitHub Pages unverändert). Inhalt: Build-Kette (Stufen, tote Patchskripte `patch.py` bis `patch5.py`), 75 mehrfach deklarierte oder umhüllte Funktionen mit Ketten, globaler Zustand (`S`, `Q`, `R` u. a.), Service Worker, Update-Wege, Katalog, OCR, Vergleich `kiCall` mit `lib/providers.js` aus AIUIheinz samt Schnittstellenentwurf, Risiken und Fragen für Phase 2.
- Befunde mit Folgen: Bildgenerierung ist in AIUIheinz nur als Daten in `capabilities.json` beschrieben, kein Aufrufcode gefunden; 245 Handlernamen stehen als `onclick`-Text im erzeugten HTML; 81 Testdateien rufen globale Funktionen direkt über `page.evaluate` auf; der Service Worker hat einen festen Cache-Namen (Mischstand bei mehreren Dateien möglich).
- Zahlen stammen aus Textsuch-Skripten (Heuristik, siehe Dokument). Regression nicht gelaufen, weil kein App-Code geändert wurde.

## Fundament: Konzept-Entwurf (30.11.2026, Chat „INCIheinz-Fundament“, nur Dokument, kein App-Code)
- Neu `src/KONZEPT_FUNDAMENT.md` (Entwurf zur Freigabe) auf `fundament/phase1`. Richtung des Entwicklers: Werkzeugkasten aus gemeinsamen Modulen, Labor im Hub und installierbare, vom Hub unabhängige INCIheinz als zwei Hüllen derselben Module (kein Klon); Scanner als Datensatz (Eingabe, Prompt, Schema, Prüfung, Zuordnung); KI-Kern mit der App ausgeliefert, Apps sprechen nur mit dem Kern, Direktanbindung nur für Tests; Datenmodell zuerst unabhängig vom Speicher, Speicherschicht mit austauschbarem Backend (IndexedDB heute, SQLite offen), Medien getrennt.
- Befund: AIUIheinz hat den Medienspeicher nur reserviert (leerer Objektspeicher `media`), die Bildverwaltung ist dort noch nicht gebaut.
- Nichts gebaut, keine Entscheidung ohne Freigabe; Fragen in Abschnitt 11 des Konzepts.

## Fundament: Konzept freigegeben, Beschlüsse (30.11.2026, Chat „INCIheinz-Fundament“, nur Dokument, kein App-Code)
- `src/KONZEPT_FUNDAMENT.md` freigegeben, Abschnitt 11 hält die zehn Beschlüsse fest: ohne Build, Brücke für Handler, Katalog als Datei, Schlüssel mit Termdatenbank als eigener Schritt nach dem Umbau, gemeinsames Kern-Repo als Untermodul (Ausbau und Test-Adapter im Kern durch diesen Strang), Medien mit Original optional, relationales Datenmodell auf IndexedDB, v0.1 ohne Scanner und Labor, neuer Branch `fundament/module` für Phase 3.
- Noch nichts gebaut. Offen: Name und Ort des Kern-Repos, Detailgröße der Fotos.

## Fundament Phase 3a: Prüfskripte und Ausgangsmessung (30.11.2026, Chat „INCIheinz-Fundament“, Branch `fundament/module`, kein App-Code)
- Neu `src/proto/werkzeuge/`: `inventur.py` (Ketten, Globale, Handler, Testnamen), `regression.py` (Tests t83 bis t136 parallel, Vergleich mit Ausgangsausgaben), `basis_2026-11-30.json`, `golden_2026-11-30/` (54 Ausgaben), `README.md`.
- Ausgangswerte (Skript, zählt auch Namen aus der Vorlage): 108 Namen mit Kette, 18 mehrfach deklariert, 93 umhüllt, 156 Umhüllungen; längste `artikel` (12), `sheetMehr` (8); 133 globale `let`/`var`, 48 von mehreren Dateien beschrieben; 271 Handlernamen; 82 Testdateien mit `evaluate`, 41 verschiedene Funktionsnamen. Die Zahlen aus `FUNDAMENT_INVENTUR.md` waren Untergrenzen.
- Regression im Chat-Container: 54 Tests, keine Auffälligkeit; 9 Tests geben `ok N bad 0` aus (118 Einzelprüfungen), die anderen nur Werte, deshalb der Vergleich mit den gespeicherten Ausgaben. Zwei Tests (t89, t90) haben Zufalls-Ids, werden maskiert. Der Build ist bis auf den Zeitstempel identisch mit `index.html` im Repo.
- Nicht am Gerät geprüft, nur Playwright im Container.

## 2026-11-30 – INCIheinz-Fundament, Phase 3b-1 (Datenmodell)
- Neu: `src/proto/werkzeuge/datenmodell_messen.js` (zählt Sammlungen/Felder/Verweise/Fotos im geladenen Zustand), `src/DATENMODELL.md` (Ist-Zustand + relationale Sicht + offene Punkte). Kein App-Code geändert, keine Daten migriert.
- Befund: Zutat→Rohstoff per Id sauber (192/192 gültig); Orte und Lieferanten nur per Name; Fotos als Base64 im Zustand (Testbestand ohne Fotos).

## 2026-11-30 – INCIheinz-Fundament, Phase 3b-2 (Entwurf Speicherschicht)
- Neu: `src/SPEICHERSCHICHT.md` (API, Stores, Verweise, Migration, Tests, Reihenfolge). Freigabe: Orte/Lieferanten auf Ids. Kein Code.

## 2026-11-30 – INCIheinz-Fundament, Phase 3b-2a (Speicherschicht neben der App)
- Neu: `src/lib/speicher.js` (ES-Modul, IndexedDB `inciheinz-v2`, 17 Speicher, Medien in zwei Speichern, `importAlt/exportAlt/migrieren/pruefen`, `kennzahlen`, `kanonisch`), Test `src/tests/t137.js` (+ Golden). Die App benutzt die Schicht noch nicht; `index.html` unverändert.
- Getestet (Chat-Container, Playwright): Rundlauf S → Speicher → S identisch (Testbestand Heinz+Sonja, 197 Rohstoffe/27 Rezepte), mit 50 Fotos, idempotent, Orte/Lieferanten mit Ids und Umbenennen wirkt, Abbruch bei kaputtem Bestand (Speicher leer, Sicherung bleibt), Medien-Rückfall der Größen. Regression t83–t137: 55 Tests ohne Befund.
- Offen: Medien-Größen 480/1600 erzeugen (3b-2b), Anbindung der App (3b-3), echte Fotos messen.

## 2026-11-30 – INCIheinz-Fundament, Phase 3b-2b (Medienverwaltung)
- Neu: `src/lib/medien.js` (speichern mit Größen liste 480 / detail 1600 / Original optional, kein Hochskalieren, url, bereinigen, info, originalEntfernen), Test `src/tests/t138.js` (+ Golden). App unverändert.
- Plan: `medien.js` (und der Mediaanteil von `speicher.js`) ist allgemein und zieht in Phase 4 ins Kern-Repo heinz-kern um; bis dahin liegt es hier.

## 2026-12-01 – INCIheinz-Fundament, Phase 3b-3a (Schattenmodus neuer Speicher)
- Neu: `src/proto/js56.js` (an patch7-Reihenfolge nach js55 angehängt): `save()` wird umhüllt (`const o=save; save=function…`), nach 2 s Ruhe wird `S` per `lib/speicher.js` in IndexedDB `inciheinz-v2` gespiegelt (leeren + importAlt) und mit `S` verglichen (`pruefen`). Status im Mehr-Menü „Neuer Speicher (Test)“: aus / noch nicht geprüft / wird geprüft / in Ordnung / Abweichung / Fehler. Gelesen wird weiter aus `inciheinz-proto`; der alte Speicher wird nicht verändert.
- Nur unter http(s) aktiv (`import('./lib/speicher.js')`); unter file:// und in der Artefakt-Vorschau „aus“.
- Build: `src/build.sh` kopiert `src/lib/*.js` nach `netlify/lib/`. Der Service Worker cached die Dateien zur Laufzeit (cache-first mit Nachladen), keine Änderung am SW. Für die Veröffentlichung muss `lib/` in die Repo-Wurzel (neben `index.html`) kopiert werden, sonst bleibt der Status „Fehler“.
- i18n: sechs neue Texte (EN/ES) in `i18n7.py`. Tests: `t139` (+ Golden). `regression.py` maskiert Datum/Build-Kennung bei t110 und t136.
- Prüfung: Regression t83–t139 ohne Befund (57). Inventur: +1 umhüllter Name (save), +1 Umhüllung (sheetMehr).
- Fallstrick: neuer Test fürs Mehr-Menü muss auf `SP56.st==='ok'` warten (Hintergrundlauf).

## 2026-12-01 – INCIheinz-Fundament, Phase 3b-3b (Start liest aus neuem Speicher, mit Rückfall)
- `js56.js`: `sp56Pick(v)` wird über eine Textersetzung in `load()` eingehängt (`if(v)S=v` → `if(v)S=await sp56Pick(v)`, patch7.py). Stimmt der Fingerabdruck des alten Datensatzes mit dem beim letzten erfolgreichen Spiegeln gespeicherten überein und liefert `exportAlt()` denselben Fingerabdruck, wird `S` aus dem neuen Speicher gelesen, sonst aus dem alten (Status im Mehr-Menü: „Beim Start aus dem neuen/alten Speicher gelesen“). Der alte Datensatz wird weiter bei jedem Speichern geschrieben (Rückweg).
- `lib/speicher.js`: `fingerabdruck()`; `exportAlt` überspringt alle Einstellungen mit führendem `_` (Fund beim Test: `_fp` landete sonst in `S`).
- Test `t140` (Neustart: neu / Änderung vor Spiegelung: alt / danach neu / Fingerabdruck fehlt: alt). `regression.py`: Maske für Zufalls-Ids robuster (t89 war sporadisch auffällig).
- Prüfung: Regression t83–t140 ohne Befund (58, dreimal wiederholt).
- Offen vor Veröffentlichung: Handy-Test (Backup vorher); `lib/` und `index.html` in die Repo-Wurzel; Fotos bleiben vorerst in `S` (3b-3c).

## 2026-12-01 – INCIheinz-Fundament, Kern-Absprache mit AIUIheinz
- Auf Wunsch des Entwicklers die Steuerdateien von AIUIheinz (`docs/agent/PROJEKTANWEISUNG.md`, `STAND.md`, `NEUES_WERKZEUG.md`, `MODULE.md`) gelesen. Befund: AIUIheinz hat Anbieter-, Bild-, Medien- und Kostenmodule bereits; Beschluss 6b ändert sich (Kern wird herausgelöst statt neu gebaut). Siehe `src/KERN_ANBINDUNG.md`.
- Im Repo AIUIheinz (main, Commit d55d01d): `docs/agent/ANFRAGE_INCIheinz_Fundament.md` (Mitteilung Kern-Repo, Befund, sieben Fragen, Ablaufvorschlag), Zeile „AIUIheinz-Kern (vorgeschlagen, nicht beauftragt)“ in der Strangtabelle von `STAND.md`. Kein Code dort geändert.

## 2026-12-01 – INCIheinz-Fundament: Antwort des Root-Strangs AIUIheinz angenommen
- Entscheidung des Entwicklers (Root, 01.12.2026, 01:17): **kein Kern-Repo, keine Untermodule**; die Plattform AIUIheinz ist der Kern; INCIheinz wird Werkzeug (`tools/inciheinz/`) und wird über einen Portierungsweg als eigenständige App ausgeliefert (Strang `AIUIheinz-Portierung`, Trockenlauf zuerst). Beschlüsse 6a/6b/6c entfallen, 9 und Phase 4 umgedeutet (`KONZEPT_FUNDAMENT.md`).
- Neu: `src/KI_SCHNITTSTELLE.md` (Fehlercodes, Zeitgrenze, Aufrufstellen, Testfälle aus js33.js), `src/KERN_ANBINDUNG.md` neu gefasst. Reihenfolge bleibt: 3c, 3d, dann Umzug in die Plattform nach grüner Regression.

## 2026-12-01 – INCIheinz-Fundament, Phase 3c-1 (Quelle gleich Wahrheit)
- Die 118 Textersetzungen aus `patch7.py` (31) und `p7b.py` (87) sind in die Quelldateien eingearbeitet (Werkzeug `src/proto/werkzeuge/quelle_festschreiben.py`: patch7 mit Markierungen um jede Datei laufen lassen, Ergebnis an den Markierungen wieder zerlegen). Neue Quellen: `tpl7_quelle.html` (Vorlage mit Platzhaltern für QR, JS, CSS), `js_reihenfolge.txt` (53 Dateien), `css_zusatz.css`, `qr.js` (jetzt in `src/proto`), geänderte `js*.js`. `patch7.py` setzt nur noch zusammen. Gelöscht: `p7b.py`, `tpl5_pre6.html`, `src/uploads_lager-app/qr.js`.
- Nachweis: erzeugtes `tpl5_pre7.html` **byte-gleich** zum alten Ergebnis; fertiges `index.html` gleich bis auf die Build-Kennung; Regression t83–t140 ohne Befund (58). `UEBERGABE.md` (Pipeline) angepasst; `inventur.py` liest die neue Dateiliste (neue Basis `basis_2026-12-01_nach-3c1.json`), `regression.py` maskiert Datum und Build-Kennung (Tests, die das heutige Datum ausgeben, fielen mit dem Tageswechsel auf).
- Fallstrick: Änderungen am Code jetzt direkt in den Quelldateien, nie mehr als `R(alt,neu)` im Build. Der Build braucht keine Dateien mehr unter `/mnt/user-data/uploads`.

## 2026-12-01 – INCIheinz-Fundament, Phase 3c-2a (Build ohne Nachbearbeitung)
- Die Textersetzungen aus `patch6.py` (Symbole, ca. 10 Änderungen) und `patch4.py` (Sprache, Start) sind in die Quelldateien eingearbeitet (`werkzeuge/quelle_festschreiben2.py`). `patch6.py` und `patch4.py` sind gelöscht; `patch7.py` setzt zusammen und erzeugt nur noch die Daten: Symboltabelle `SY` (aus `src/symbole`) und Sprachtabellen `LANGS` (aus `i18n_es.py`/`i18n7.py`) und schreibt `textbausteine.csv`. `build_netlify.py` ruft keine Unterprozesse mehr auf; `build.sh`: `patch7.py && build_netlify.py`.
- Nachweis: `tpl6.html` **byte-gleich** zum Ergebnis der alten Kette (1.181.523 Byte); fertiges `index.html` gleich bis auf die Build-Kennung; Regression t83–t140 ohne Befund (58); `inventur.py` zeigt +4 Globale (SY, LANGS u. a., vorher in den Patches versteckt), neue Basis `basis_2026-12-01_nach-3c2a.json`.
- Verhalten und Aussehen unverändert; nichts veröffentlicht. Als Nächstes 3c-2b (Aufteilen in Einzeldateien, Service Worker mit Dateiliste) – das betrifft später das Handy.

## 2026-12-01 – INCIheinz-Fundament, Phase 3c-2b (Einzeldateien und Service Worker)
- Die Auslieferung besteht jetzt aus Einzeldateien: `index.html` (Kopf, Skript-Liste), `css/app.css`, `js/<teil>.js` (61 klassische Skripte in der alten Reihenfolge: Katalogdaten, Sprachtabelle, Symbole, QR, js7…js56, drei Kernstücke der Vorlage), `sw.js`, `katalog.json`, `lib/`. `patch7.py` markiert die Teile (`/*@@TEIL name@@*/`) und schreibt `teile.json`; `tpl6.html` (Einzeldatei für Vorschau und `node --check`) bleibt byte-gleich zu vorher, plus die Änderungen unten.
- Service Worker neu: Dateiliste (69 Einträge) und Cache-Name `inciheinz-v1.0-<Build>` werden bei jedem Build erzeugt; `install` lädt alles in den neuen Cache (alles oder nichts), `activate` löscht die alten; Dateien kommen nur aus dem Cache ihrer Version. Grund: Der bisherige Aktualisieren-Knopf legte nur eine neue `index.html` in den Cache, das hätte mit mehreren Dateien einen Mischstand ergeben. Neu `updApply()` (js14, auch im Mehr-Menü js55): Service Worker aktualisieren, Aktivierung abwarten, dann neu laden.
- Weitere Änderung: `import('./lib/speicher.js')` (js56) → `new URL('lib/speicher.js',document.baseURI)`, weil relative Importe in klassischen Skripten gegen die Skriptdatei laufen.
- Prüfung: Regression t83–t141 ohne Befund (59), neuer Test t141 über HTTP (Cache enthält alle 69 Dateien, Start ohne Netz, Update tauscht den ganzen Satz, alter Cache weg); Inventur unverändert (138 Globale, 277 Handlernamen).
- Nicht getestet: Handy, echte Installation, Update von der alten Einzeldatei-Version auf die neue (Übergang: alter Knopf legt die neue `index.html` in den alten Cache, die Skripte kommen dann online nach; danach übernimmt der neue Service Worker). Vor dem Veröffentlichen gemeinsam testen, Backup vorher.

## 2026-12-01 – INCIheinz-Fundament, Phase 3c-2c (App im Repo, Tests gegen Repo-Dateien)
- `src/build.sh` legt nach dem Bauen den ganzen Satz (`index.html`, `css/`, `js/`, `lib/`, `sw.js`, `katalog.json`) in die Repo-Wurzel; auf diesem Zweig ist die Wurzel damit die lauffähige, aufgeteilte App (die Wurzel von `main` bleibt unberührt). Der Ordner `/mnt/user-data/outputs/netlify` ist nur noch Zwischenstation des Builds.
- Alle 86 Tests lesen Pfad und Adresse aus `src/tests/app.js` (`APP`, `BASE`; Umgebung `INCI_APP`, `INCI_BASIS_URL`), nichts mehr aus dem Build-Ordner. `regression.py --http` startet einen statischen Server über die Repo-Wurzel (Port 8799) und lässt alle Tests darüber laufen (Wunsch des Root-Strangs: Tests gegen die Modul-Dateien über HTTP, ohne Build-Ausgabe).
- Prüfung: Regression t83–t141 ohne Befund, sowohl über file:// als auch über HTTP (je 59 Tests). t141 in die Datums-/Build-Maske aufgenommen (Build-Kennung steckt in der Ausgabe).
- Offen für Phase 3c: Auflösen der Umhüllungsketten (3c-3), ES-Module je Bereich (3c-4), Inline-Handler → `data-click` (3c-5).

## 2026-12-01 – INCIheinz-Fundament, Korrektur zu 3c-2b (doppelte Deklarationen)
- Befund beim Vorbereiten von 3c-3: Mit getrennten Skripten (3c-2b) gilt das Hochziehen doppelt deklarierter Funktionen nicht mehr über Dateigrenzen. Im Einzelskript hatte von Anfang an die **letzte** Deklaration gegolten; jetzt galt beim Laden einer früheren Datei noch die ältere. Folge: 18 Funktionen wurden anders umhüllt als vorher (u. a. `undoWrap`/`undoOffer`/`showUndo`: das Rückgängig-Angebot nach Speichern, Löschen usw. kam mit der alten, einfacheren Beschriftung ohne Rohstoffnamen und ohne Toast; `saveVessel`, `doDel`, `saveNeu`, `impGo`, `restoreAll`, … betroffen). Die Regression hatte das nicht bemerkt (keine Seitenfehler, Ausgaben gleich). Nur Fundament-Zweig, nichts veröffentlicht, nichts auf dem Handy.
- Behoben: Bei 16 doppelt deklarierten Funktionen steht der Text der letzten Deklaration jetzt an der Stelle der ersten, die übrigen entfallen (Werkzeug `werkzeuge/ketten_aufloesen.js --nur-duplikate`). Nachweis: `werkzeuge/funktionsvergleich.js` vergleicht den Quelltext aller 717 globalen Funktionen von Einzeldatei- und aufgeteilter App: gleich bis auf `sheetInfo` (Versionstext des Builds). Neuer Test t142 (Rückgängig-Beschriftung mit Rohstoffname). Regression t83–t142 ohne Befund.
- Lehre für `UEBERGABE.md`: Nach jedem Umbau der Auslieferung zusätzlich `funktionsvergleich.js` laufen lassen; gleiche Seitenfehlerfreiheit und gleiche Ausgaben reichen nicht, wenn nur Umhüllungen betroffen sind.

## 2026-12-01 – INCIheinz-Fundament, Phase 3c-3 (Umhüllungsketten aufgelöst)
- Alle 158 Umhüllungen (`const o=NAME; NAME=function(){…o.apply(this,arguments)…}`, 95 Namen, einschließlich der dynamischen über `window[n]`, `undoWrap` und der `forEach`-Listen) sind jetzt explizite Schichten: Grundfunktion `NAME_L1`, jede Erweiterung `NAME_L2…`, dazu je Name genau **eine** Deklaration `function NAME(){return NAME_Lk.apply(this,arguments)}`. Gleiche Rümpfe, gleiche Reihenfolge, nur der Verweis auf die vorige Schicht ist ein fester Name. Werkzeug: `werkzeuge/ketten_aufloesen.js` (acorn-Syntaxbaum; Aufruf in der Datei beschrieben; acorn nur als Entwicklungswerkzeug per `npm i acorn`), Bestandsaufnahme `werkzeuge/umhuellungen.js`.
- Vorarbeit von Hand (mit Test): `undoWrap` ist jetzt eine Fabrik `undoWrap(f,n,label)` (22 Aufrufe als Einzelanweisungen), die `window[n]`-Schleifen in js16/js23/js44 sind Einzelanweisungen, `viewCols` (let-Pfeilfunktion) ist `viewCols_L1`/`_L2`. Zwischenschichten, die eine Datei festhält (`closeSheetRaw`, `openSheetRaw` in js25), zeigen auf die jeweilige Schicht.
- Weg dorthin (ehrlich): Der erste Lauf des Werkzeugs lief in die Endlosschleife (Capture-Zeilen auf oberster Ebene nicht erkannt); der zweite ließ die alten Umhüllungen stehen (Markierung an einer Kopie), das zeigten t88 u. a. durch doppelte Abschnitte. Beides wurde von der Regression bemerkt, nichts davon wurde eingecheckt.
- Nachweis: Regression t83–t142 ohne Befund (60); **Ansichtsvergleich** (neu, `werkzeuge/ansichtsvergleich.js`): 30 gerenderte Ansichten (Lager, Artikel mit Bearbeiten, Einstellungen, Export, Sicherung, Etiketten, Rezepte, Import, KI, EN/ES) der Einzeldatei von vor dem Umbau und der neuen App sind identisch; `funktionsvergleich.js` lässt sich nach der Umformung nicht mehr 1:1 lesen (Funktionsnamen sind Schichten). Inventur: mehrfach deklariert 16 → 0, umhüllte Namen 95 → 1, Umhüllungen 159 → 1. Drei Handlernamen (`rzGoPh`, `saveFill`, `showExport`) kamen nur in früheren, toten Doppel-Deklarationen vor und sind weg.
- Offen aus 3c-3: `js41.js` ersetzt `closeSheet` zur Laufzeit kurz (Ansichtstausch während `prodApply`) und stellt es wieder her; das lösen wir in 3c-4 mit einem Merker statt einer Neuzuweisung.

## 2026-12-01 – INCIheinz-Fundament, Bestandsaufnahme 3b-3c / 3d (keine Codeänderung)
- 3b-3c (Fotos aus `S`): `foto`/`photo` werden an 27 Stellen synchron gelesen (Listen, Detail, Rezept-Editor, Druckkarten, PDF, JSON-Export, Entwurf, KI-Import, `stampAll`-Prüfsumme). Dazu kommen Backup und Rückweg über den alten Datensatz, der die Fotos weiter enthalten muss. Nicht begonnen: Der Gewinn (kleinerer Arbeitszustand) steht in keinem Verhältnis zum Risiko, solange 3b-3b noch nicht auf dem Handy bestätigt ist. Fotos liegen bereits im Medienspeicher (Spiegelung); entfernt werden sie aus `S` erst nach dem gemeinsamen Test, dann mit synchronem Auflöser (`fotoUrl(ref)` aus vorgeladenem Zwischenspeicher) statt asynchroner Anzeige.
- 3d (Katalog als eigene Datei): technisch schon erfüllt. Der Katalog liegt seit 3c-1 als `js/katalog-daten.js` (640 kB) getrennt und versionsgebunden im Service-Worker-Cache; `katalog.json` bleibt für „Katalog aktualisieren“. Offen wäre nur, den Katalogstand aus IndexedDB statt aus dem Skript zu laden – ändert den Start, deshalb erst nach dem Handy-Test.

## 2026-12-01 – INCIheinz-Fundament, Antwort AIUIheinz zur Regelfrage
- Entscheidung Weg A: `tools/inciheinz/` kommt als Legacy-Seite (`"legacy": true`) in den Hub, Weg B (Einstiegsmodul lädt klassische Skripte) ist abgelehnt. Das Fundament baut weder ES-Module noch `data-click`, bis der Folgeauftrag nach Erstumzug (Handytest, Freigabe nach `main`) kommt. 3c-4/3c-5 sind damit zurückgestellt, nicht offen.
- Nächster Schritt liegt bei `AIUIheinz-Portierung` (Auftrag, Trockenlauf, Paket in `release/inciheinz-<Datum>`); der Handytest findet erst danach statt.

## 2026-12-01 – Phase 3d: Katalog hat eine Quelle, Build aus frischem Klon (Chat „INCIheinz“ Root, Auftrag des Entwicklers, Branch `fundament/module`)
- Befund: Der Build aus einem frischen Klon schlug seit 3c-2 fehl (`build_netlify.py` suchte den Katalog in einer alten Vorschaudatei, die im Klon fehlt). Der Katalog stand an drei Stellen: `src/katalog_master.json` (Pflegequelle), eingebettet in `js/katalog-daten.js`, Update-Datei `katalog.json` in der Wurzel; der Build fiel ohne Master auf den eingebetteten Altstand zurück.
- Jetzt: einzige Quelle `src/katalog_master.json`. `build_netlify.py` liest nur sie und bricht ohne sie ab (kein Rückgriff mehr); `js/katalog-daten.js` (Grundkatalog der App, offline sofort da) und `katalog.json` (Quelle für „Katalog aktualisieren“) werden daraus erzeugt und sind inhaltsgleich (1053 Einträge, Version 1.5.2, Inhalt unverändert). `build.sh`: überholte Zeilen zur Artefakt-Vorschau entfernt.
- Service Worker: Version im Cachenamen mit Build-Stempel (aus 3c-2b) bleibt; `katalog.json` bleibt bewusst außerhalb des Caches (Update-Prüfung geht immer ins Netz), der Grundkatalog liegt als `js/katalog-daten.js` in der Dateiliste. Der Katalog wird zur Laufzeit nicht nachgeladen (kein asynchroner Start, Offline-Start unverändert).
- Test `t143` (Quelle = eingebettet = Update-Datei, SW-Stempel = Seitenstempel, jede Datei der Liste vorhanden, „Katalog aktualisieren“ über HTTP meldet „aktuell“). Golden `t143.txt` ergänzt. Regression: 61 Tests ohne Auffälligkeit (file://, `--vergleich`, `--http`).
- Bleibt zurückgestellt: 3b-3c, 3c-4 (ES-Module), 3c-5 (data-click). Nicht getestet auf dem Handy.

## 2026-12-01 – Fix Speicherschicht: eigenes Feld k überschrieb den Schlüssel (Chat „INCIheinz“ Root, Branch `fundament/module`)
- Meldung des Entwicklers aus der installierten App (Schattenmodus, `js56`, echte Daten): „Failed to execute 'put' on 'IDBObjectStore': … not a valid key“. Ursache bestätigt: In `importAlt` standen die Strukturfelder vor dem Spread der Nutzerdaten (`{k,_pos,...rest}`). Hat ein Datensatz ein eigenes Feld `k` (Text, Zahl, `null`, Objekt, Liste, Wahrheitswert), überschreibt es den Schlüssel; bei einem Typ, der kein gültiger IndexedDB-Schlüssel ist, wirft `put`. Bei Textwerten (zum Beispiel eine Kategorie) kollidieren stattdessen Datensätze, und die Prüfung meldet eine Abweichung.
- Behoben in `src/lib/speicher.js` (Quelle; `lib/` in der Wurzel entsteht durch den Build): Hilfsfunktion `mitK(daten,fest)` setzt `k` und alle Strukturfelder (`_pos`, `item_id`, `rezept_id`, `version_id`, `phase_pos`, …) NACH den Nutzerdaten und rettet ein eigenes `k` nach `_k`. `exportAlt` stellt es über `sauber()` wieder her (Rückweg verlustfrei). Betrifft Rohstoffe, Gefäße, Bezug, Rezepte, Versionen, Zutaten, Einkauf, Chargen, Inventur, Alternativen, Übersetzungsspeicher, Lieferanten.
- Fehlermeldung: `viele()` nennt jetzt den Speicherbereich, die laufende Nummer im Schreibauftrag, die Position (`_pos`) und den Typ des Schlüsselfeldes, bricht die Transaktion ab und schreibt nichts. Erscheint im Schattenmodus unter „Fehler beim Prüfen“ (`SP56.info`).
- Test `t144`: Datensätze mit eigenem `k` in allen genannten Arten (Text, Zahl, `null`, Objekt, Liste, Wahrheitswert, leer); Rundlauf gleich, alle Anzahlen stimmen, Schlüssel bleiben Text, Fehlertext enthält Speicherbereich und Position, nichts wird teilweise geschrieben. Mit dem alten Code scheitert t144 mit genau der gemeldeten Meldung. Golden `t144.txt`. Regression 62 Tests ohne Auffälligkeit (file://, Vergleich, http).
- Nicht abgedeckt: ein eigenes Feld `_k` in den Nutzerdaten (würde beim Rückweg als `k` gelesen; die Prüfung würde es als Abweichung melden). Eigene Felder mit dem Namen anderer Strukturfelder (zum Beispiel `_pos`) gehen verloren, statt den Schlüssel zu stören; auch das zeigt die Prüfung als Abweichung. Auf dem Handy mit den echten Daten noch nicht geprüft.


## 2026-12-01 – Umzug Schritt 1 (Auftrag `docs/agent/AUFTRAG_INCIheinz_Umzug.md`, Branch `umbau/module`)
Ziel: INCIheinz in die Form der Plattform bringen (Aktionstabelle statt Inline-Handler, ES-Module mit einem Einstieg, Rückweg zum Hub). Verhalten unverändert.

**1a – Handler → Aktionstabelle.** Alle `onclick/oninput/onchange/onpointerdown/ontoggle/onkeydown/onfocus="…"` in den Vorlagen sind `data-click="schluessel"` (bzw. `data-input`, `data-change`, …) plus `data-<ereignis>-a0, -a1 …` für Werte aus der Vorlage. Die Funktionen stehen als Tabelle `ACTIONS` am Ende der Datei, in der der Handler zuerst vorkam (`Object.assign(ACTIONS,{"schluessel":function(event,a){…}})`); `this` ist das Element, `event` das Ereignis. Neue Datei `src/proto/aktionen.js` (Tabelle, `V()` liest Zahlen/JSON zurück, `CA(x)` baut das Attribut für Daten, `ARUN`, ein Zuhörer je Ereignisart am `document`; `return false` → preventDefault, `stopPropagation` beendet das Aufsteigen). Fehlt ein Schlüssel, wirft der Verteiler „Aktion fehlt“ (die Tests melden das als Seitenfehler).
- Handler, die als Text in Daten standen (`rowH([…,"sheetBackup()"])`, `rzRow`, `rzAb`, `pills`, `trMutBtn`, `kiSendStep`, Wahl-Zeilen): die Textstellen sind jetzt Schlüssel (`"sheetBackup"`) oder `["schluessel",arg0,…]`; die Vorlagen setzen sie mit `${CA(x)}` ein. `bewDots` bekam `(n,fn,args)`, `docLangHtml` ruft `rzxLang`/`rzsLang` über Schlüssel, `rzDens(id,after)` nimmt eine Funktion statt Text (`new Function` ist weg), `sheetFotoMenu` nutzt `closeSheet_run` + `ARUN`.
- Orte, die Handler-Attribute im DOM lasen (`[onclick*=…]`, `getAttribute('onclick')`), lesen jetzt `data-click` und die Argumente (js16, js26, js32, js46, js48, js50, js51); Tests t73, t116, t124 entsprechend.
- Gefunden, nicht geändert: `setImp(0)`/`setImp(1)` (Einheitenwahl im Einstellungsblatt) rufen eine Funktion auf, die es nirgends gibt – war schon vorher ein Fehler.
- Umgesetzt mit `tools`-Skripten (nur einmalig, nicht im Repo): jede Vorlage per Syntaxbaum zerlegt, Löcher `${…}` in Zeichenketten → `a[i]`, im Code → `V(a[i])`.
- Nachweis: `werkzeuge/handlervergleich.js` (alt gegen neu, 30 Ansichten, 1262 Handler: 0 Abweichungen nach Rückrechnung), `ansichtsvergleich.js` mit `OHNE_HANDLER=1` (0 Abweichungen), t145 (keine Inline-Handler mehr, jeder feste Schlüssel hat einen Eintrag, Verteiler: input/stopPropagation), Messhilfe `werkzeuge/aktionen_pruefung.js` (alle Aktionen, die die 64 Tests je im DOM sahen, haben einen Eintrag: 337 von 507 wurden berührt; der Rest ist nur durch Lesen geprüft).

**1b – ES-Module.** Jede Quelle (`jsN.js`, `kern-a…d`, `kern-q`, `aktionen`, `testdaten*`) ist ein Modul mit `import {NS} from './ns.js';`; `qr.js` (Bibliothek, setzt `window.QR`) bleibt unverändert. Einziger Einstieg `js/main.js` (erzeugt vom Build): importiert alle Module in der Reihenfolge der früheren Skripte, setzt die Fensteranbindung (siehe unten) und meldet den Service Worker an. `index.html` hat nur noch `<script type="module" src="js/main.js">`; kein Inline-Skript (der Netlify-Kopfblock `nlb` ist weg, die App liegt nicht mehr dort).
- Zwischenstufe mit Namensraum `NS` (Datei `js/ns.js`): Funktionen/Konstanten/Klassen bleiben lokale Deklarationen und werden oben bzw. nach der Deklaration als `NS.name` veröffentlicht; Verweise aus anderen Dateien lauten `NS.name`. ALLE Top-Level-`let`/`var` (95) leben nur in `NS` (kein `export let`, Schreibzugriffe über Dateigrenzen sind so möglich). Namen, die zur Laufzeit ersetzt werden (Tests tauschen `dlFile`, `mk`, `scan`; die App schreibt auf `closeSheet`, `sheetClear`), gehen auch innerhalb der eigenen Datei über `NS`.
- Warum nicht echte Einzelimporte: Die Verweise zwischen den Dateien bilden ein einziges Knäuel (50 von 54 Dateien in einer Zyklengruppe); Importe pro Name würden einen riesigen Import-Zyklus ergeben. Die echte Auflösung (Haken nach oben, ein Modul nach dem anderen) ist ein eigener, größerer Schritt.
- Die Umhüllungsketten (`NAME_L<n>`, 284 Funktionen) bleiben als benannte Funktionen bestehen und werden jetzt über `NS` aufgerufen; sie wurden nicht zu einer Funktion zusammengeführt (das wäre eine Verhaltensänderung mit eigenem Beweis).
- Fensteranbindung: `main.js` macht jeden Namen aus `NS` als `window.<Name>` les- und schreibbar. Sie ist für Tests und Konsole da; die App selbst benutzt `NS`.
- Nebenwirkung: Module laden nicht über `file://`. Die App startet nur noch über http/https. `regression.py` nutzt jetzt standardmäßig den Server (`--file` für die alte Art), t139 erwartet für file:// „App startet nicht“.
- Strikter Modus: `KI_PHOTO` (js36) wurde bisher ohne Deklaration beschrieben und lebt jetzt in `NS`. `this`-Verwendung in Funktionen: nur Weiterreichen in den Umhüllungsketten, unkritisch.
- Build: `patch7.py` setzt nur noch die Datenmodule zusammen (`katalog-daten.js`, `sprache.js`, `symbole.js` als `NS.CAT=…`/`NS.LANGS=…`/`NS.SY=…`), `build_netlify.py` schreibt Module, `ns.js`, `main.js`, `index.html`, `sw.js` (73 Dateien in der Liste); Syntaxprüfung je Datei als Modul.

**1c – Rückweg zum Hub.** Läuft die Seite unter `/tools/inciheinz/`, steht unter Mehr ganz oben „Heinz UI / Zurück zur Startseite“ (EN „Back to the start page“, ES „Volver a la página de inicio“) und führt nach `/`. Als eigenständige App fehlt der Eintrag. Quelle: `hubRueckweg()` in `kern-q.js` (umhüllt `sheetMehr`), Test t146 (beide Fälle, DE/EN/ES, Klick).

## 2026-12-01 – Umzug Schritt 2 und 3 (Quelle in der Plattform)
- Quelle, Build, Tests und Golden liegen jetzt in `PythonHeinz/AIUIheinz`: App und Quelle `tools/inciheinz/` (`src/` mit Build `src/build.sh`, Katalog-Master, Werkzeuge), Regression t83 bis t146 in `tests/inciheinz/`, Dokumente `docs/inciheinz/`. Branch `umzug/inciheinz-quelle`, Commit dde746c.
- `LEGACY_TOOL_PAGES` und sein Test sind aus `tests/test_rules.py` entfernt; Regeltests laufen für INCIheinz wie für die anderen Werkzeuge. `tool.json` trägt weiter `legacy: true` (Test in `test_portierung`; Entscheidung bei Schritt 4).
- Plattform-Lauf: alle Testdateien grün; einmal fiel `test_pages` (Konfigurationsliste) unter Last, einzeln grün; `test_rules` fiel wegen `__pycache__` aus parallelen Tests, nach Aufräumen grün.
- Offen: Schritt 4 (Strang Portierung: `paket.py` ohne `src/`, Auslieferung nach Handytest). Maßgebliche Quelle ab jetzt die Plattform; `INCIheinz-app` bekommt nur das Paket.

## 2026-12-02 – Entflechtung Stufe 2: Module mit echten Importen
- Neu: `src/proto/werkzeuge/umverteilen.js` (acorn, eslint-scope) setzt die Zwischenstufe mit Namensraum `NS` in Module mit echten Importen um, Konfiguration `src/module.json`; `build_netlify.py` ruft es auf. Ergebnis: 15 Dateien in `js/` statt 65 (`katalog`, `sprache`, `symbole`, `basis`, `fach`, `io`, `test`, `rez`, `ui`, `ki`, `lager`, `kern`, `zustand`, `haken`, `main`); Importgraph ohne Zyklus (`docs/MODULE.md`, Test in `tests/test_rules.py`), Dienst-Zwischenspeicher mit 23 statt 73 Dateien.
- Nachweis: Regression t83 bis t146 ohne Abweichung (t141: Dateizahl der Service-Worker-Liste 73 → 23, t143 liest `js/katalog.js`), `ansichtsvergleich.js` 30 Ansichten 0 Abweichungen, `funktionsvergleich.js` NORM=1 1208 Funktionen 0 Abweichungen, Aktionstabelle 508 Einträge gleich.
- Befund beim Vergleich: `sheetClear` wird in der Zwischenstufe von js46 (`freshAsk`) überschrieben; das Werkzeug lässt bei mehrfach definierten Zustandsnamen nur die letzte Zuweisung gelten. Haken: `draw` → `rzView`, `rzVerl`, `rzMisch`, `rzChg`.
- Offen: die Gruppen in `module.json` folgen noch den alten Dateien (z. B. `basis` 1,2 MB mit Katalogdaten getrennt, `fach` und `io` groß); feinere Aufteilung und Abbau der 307 Umhüllungsketten sind die nächsten Stufen (`docs/inciheinz/ENTFLECHTUNG_INVENTUR.md`).

