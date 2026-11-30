# AUFTRAG Handbuch (Strang AIUIheinz-Handbuch)

Angelegt 30.11.2026 im Root-Strang. Grundlage: Entwurf der Dokumentstruktur von Tertius (30.11.2026, liegt nur auf dem PC; die Kapitelliste steht unten im Anhang, damit dieser Strang sie ohne PC-Zugriff hat). Der Entwickler hat die Struktur bestätigt. Startsatz: „AIUIheinz-Handbuch: Gerüst und Phase 1 nach `docs/agent/AUFTRAG_Handbuch.md`.“

Dieser Strang **schreibt Dokumente**, er baut keine App. Nur neue Dateien in `docs/benutzer/` und `tests/`; dazu am Ende `STAND.md` und `ENTWICKLUNGSVERLAUF.md` (Routine). **Nicht anfassen:** `lib/`, `server.py`, Hub (`index.html`), `tools/setup/`, Dashboard, Heinz Chat. Berührt eine Aufgabe eines davon, meldet der Strang es dem Entwickler und baut nichts.

## Leitprinzipien (aus dem Entwurf)
1. Drei Themenarten (technische Redaktion): **Konzept** (verstehen), **Aufgabe** (Schritt für Schritt), **Referenz** (nachschlagen). Der Neuling startet bei Aufgaben, nicht bei Menülisten.
2. **Eine Quelle:** Markdown unter `docs/benutzer/`, je Thema eine Datei. Daraus später Hilfe in der App, EPUB-Buch, PDF.
3. **Nur beschreiben, was am Handy bestätigt ist** (Entwickler, `docs/HANDYTEST.md`, `STAND.md`). Nur simuliert geprüftes Verhalten: Status `beta` und Hinweis im Kapitel. Nichts erfinden; Befehle und Abläufe, die kein Strang am Gerät bestätigt hat, als „zu prüfen“ markieren.
4. Pfadschreibweise überall gleich: `Bereich › Ansicht › Element` (zum Beispiel `Hub › Einrichten › Konfigurationen`). Keine internen Dateinamen im Fließtext (die stehen in Teil D, Technik).
5. Nummerierte Schritte; jeder Schritt hat **eine Handlung und das erwartete Ergebnis** („Du siehst …“).
6. Zielgruppe: Neuling ohne Programmierkenntnisse, aber mit Android-Handy. Fachwörter beim ersten Auftreten erklären, Glossar (D9) verlinken.
7. Sprache: **zuerst nur Deutsch** (Beschluss des Entwicklers, siehe unten). Kopfdaten tragen schon `titel_en`, damit Englisch später ohne Umbau folgt.

## Phase 1 (jetzt)
1. **`docs/benutzer/` anlegen** mit `README.md` (Zweck, Themenarten, Schreibregeln, Statusbedeutung, Verweis auf diesen Auftrag) und `_vorlage.md` (leeres Kapitel mit Kopfdaten und Aufgabengerüst).
2. **Kopfdaten** (YAML-Block am Dateianfang, jede Datei): `id`, `typ` (`konzept` | `aufgabe` | `referenz`), `titel_de`, `titel_en`, `status` (`stabil` | `beta` | `in-arbeit`), `stand` (Datum, App-Version aus `VERSION.txt`), `pfad` (Ort in der App oder `außerhalb der App`), `voraussetzungen` (Liste von ids), `tags`. Namensschema der Dateien: `<id>-<kurzname>.md`, ids wie im Anhang (A1, B2, …).
3. **Aufgabenvorlage** (jedes Kapitel in B und C): Ziel (ein Satz) · Wozu / wann · Voraussetzungen · Schritte (nummeriert, mit Ergebnis) · Woran du erkennst, dass es geklappt hat · Wenn etwas nicht klappt (Symptom, Ursache, Lösung) · Siehe auch · Stand und Status.
4. **Teil A (Verstehen)**: A1 bis A7 nach Anhang. Quellen: `docs/KONZEPT.md` (Abschnitt 0 und der Stand), `docs/BEDIENKONZEPT_DASHBOARD.md`, `docs/agent/BEGRIFFE.md`, `docs/LOKALE_MODELLE.md`. Begriffe wie im Projekt („Heinz Chat“, „Heinz Dashboard“, „Unterhaltung“, „Chatmenü“; „Chat“ nie allein).
5. **Teil B nur außerhalb der App**: B1 bis B6 und B10 bis B12 (Termux, Ollama, `git clone`, `start.sh`, Akku und Wake-Lock, Aktualisieren, Fehlersuche). Quellen: `README`/`start.sh`, `docs/agent/UEBERGABE.md`, `docs/agent/TECHNIK.md`, `docs/OLLAMA_UND_MODELLE.md`, `docs/HANDYTEST.md`, Erfahrungen aus `ENTWICKLUNGSVERLAUF.md` (Termux, Ports 3000, 11434, 9379; App und Browsertab haben getrennten Speicher). **B7 bis B9** (Startbildschirm, Setup-Assistent, Prüfliste in der App) gehören zur Phase 2 und werden hier nur als leere Kapitel mit Status `in-arbeit` angelegt.
6. **Test** `tests/test_handbuch.py` (in `tests/run_all.sh` einhängen, Muster der vorhandenen Tests): jede `.md` unter `docs/benutzer/` außer README und Vorlage hat vollständige Kopfdaten (alle Felder, gültige Werte, `id` eindeutig und gleich dem Dateinamenpräfix, `voraussetzungen` verweisen auf vorhandene ids), Aufgabenkapitel (Teil B, C) enthalten alle Abschnitte der Vorlage, Pfade nutzen `›`, Status `stabil` nur, wenn `stand` gesetzt ist.
7. **Aufgabenindex** („Ich möchte … → Kapitel“) als `docs/benutzer/INDEX.md`, zunächst mit den Kapiteln von Phase 1; derselbe Text dient später dem Assistenten als Einstieg.
8. **Handytest-Liste** `docs/HANDYTEST.md`, neuer Block: Schritte aus Teil B, die nur am Gerät prüfbar sind (Befehle, Meldungen, Akku). Der Entwickler (oder die frische Probe) prüft sie; erst dann wird ein Kapitel `stabil`.

### Vor dem ersten Schreiben: frische Probe (Entwickler)
Der Entwickler führt die Einrichtung an einem **leeren oder zweiten Gerät** durch und gibt das **Protokoll** mit (Wo ging es nicht weiter? Welche Meldung? Welcher Befehl fehlte?). Der Strang legt es als `docs/agent/PROBE_Erstinbetriebnahme.md` ab und schreibt Teil B **aus dem Protokoll**, nicht aus dem Kopf. Liegt es noch nicht vor, schreibt der Strang zuerst Teil A, die Vorlage und den Test und fragt dann nach dem Protokoll.

## Phase 2 (später, nach Probe und Auftrag Erstinbetriebnahme)
App-Teil von B (B7 bis B9) **zusammen mit dem Setup-Assistenten in der App**, danach Teil C (Anwendungsfälle C1 bis C25). Wichtig: **Teil B und der Assistent sind ein Auftrag „Erstinbetriebnahme“**, damit es nicht zwei auseinanderlaufende Anleitungen gibt (Handbuch und `tools/setup`). Diesen Auftrag schreibt der Root nach der Probe; er klärt auch, was aus dem Platzhalter `tools/setup` wird (Fundament-Strang nötig). Vor dem Schreiben von C jedes Kapitel **gegen den Ist-Stand am Gerät prüfen** (das Menü des Dashboards wurde am 27.11. umgebaut).

## Phase 3 (nur mit Freigabe des Entwicklers)
Hilfe in der App unter `Hub › Einrichten` (Baustein aus `lib/wissen/`, Quellen aus `docs/benutzer/`) und Buch als EPUB oder PDF (Werkzeug convert2 oder Export aus docHeinz, kein neuer Code zuerst). Berührt das Fundament: vorher fragen, eigener Auftrag.

## Befunde, die dieser Auftrag klärt
- **`tools/setup` ist ein Platzhalter** („Entwurf, nicht auf frischem Handy ausprobiert“), stand in `STAND.md` aber als „läuft“. **Korrigiert im selben Zug** (Root, 30.11.2026: Zeile Setup in der Modultabelle). Der Strang Handbuch fasst die Seite nicht an.
- **Teil B und Assistent = ein Auftrag** (siehe Phase 2).

## Beschlüsse des Entwicklers (30.11.2026, 17:32)
0. **Fokus der ersten Fassung (19:32):** Hub, Heinz Chat und Heinz Dashboard. Werkzeug-Kapitel (C14 bis C21) und Teil C jenseits von C1 bis C13 haben Vorrang nachrangig. Handytest-Stand: Bild, Zustand, Dashboard-Menü, Wissen-Schalter, Konfigurationen, Heller Modus und docHeinz sind bestätigt; Filter ist zurückgestellt (kein Kapitel C14 vorerst). Das Dashboard-Menü kann sich weiter ändern: Kapitel dazu vor dem Schreiben gegen den Ist-Stand prüfen.
1. **Sprache:** zuerst nur Deutsch; Kopfdaten tragen `titel_en`, Englisch folgt später ohne Umbau.
2. **Ort:** `docs/benutzer/` im Repo. Nichts Persönliches hinein (keine Pfade mit Benutzernamen, keine Schlüssel, keine Namen Dritter); vor dem Push prüfen.
3. **Hilfe in der App (Phase 3, nicht akut):** Sie sitzt im Hub unter **Einrichten**.
4. **Portierung einzelner Werkzeuge (nicht akut):** Wird ein Werkzeug als eigene App portiert, werden die passenden Kapitel aus dem modularen Handbuch in ein dann zu erstellendes **Einstellungen-Menü der App** übernommen; dort führt **Info und Hilfe** zum Handbuch. Folge für die Schreibweise jetzt: Kapitel sind **in sich abgeschlossen** (keine Sätze, die nur im Zusammenhang des ganzen Handbuchs verständlich sind), Verweise nur über ids und `voraussetzungen`, Werkzeug-Kapitel (C14 bis C21, D4) je Werkzeug getrennt und mit Tag `werkzeug:<id>`, damit sich je Werkzeug ein Auszug zusammenstellen lässt. Kein Bau dafür in Phase 1.

## Zu klären (Entwickler fragen, nicht raten)
1. **Wer prüft die Texte am Gerät?** Vorschlag: die fremde Person der Probe führt B und C1 mit dem Handbuch aus; jede Stelle, an der sie stockt, wird überarbeitet.
2. Gestaltung des Eintrags unter `Hub › Einrichten` und des späteren Einstellungen-Menüs: Sache des Designers, erst in Phase 3.

## Grenzen
Keine Änderung an App, Server, Hub, Setup, Dashboard, Heinz Chat. Keine Behauptung „am Handy getestet“ ohne Bestätigung. Keine Pfade mit Benutzernamen. Am Ende: `git pull --rebase`, `ENTWICKLUNGSVERLAUF.md` und `STAND.md` ergänzen (Zeile unter „Aktive Arbeit“ entfernen), `bash tests/run_all.sh` grün, pushen; dem Entwickler sagen, was er am Handy prüfen soll.

## Anhang: Kapitelliste (nach Tertius, 30.11.2026)
**Teil A Verstehen:** A1 Was ist Heinz UI, für wen, was braucht man · A2 So hängt alles zusammen (Termux, Browser/App, Hub, Heinz Chat, Dashboard, Werkzeuge; Schaubild) · A3 Offline und Datenschutz (was bleibt auf dem Gerät, was bewirkt „Online erlauben“, was wird gesendet) · A4 Die Begriffe (Engine, Modell, Person, Prompt, Ton, Laufzeit, Kontext, Threads, Token, Konfiguration) · A5 Rundgang in 5 Minuten (Kopfzeile, Zurück, Sprache, Hell/Dunkel, Statusring, LED, Menüzellen) · A6 Heinz Chat und Dashboard: wer steuert was, Rangfolge der Einstellungen · A7 Was ein kleines Modell kann und nicht kann („Modell klassifiziert, Programm rechnet“).
**Teil B Inbetriebnahme:** B1 Voraussetzungen prüfen · B2 Termux erklären und installieren · B3 Termux für Dauerbetrieb (Wake-Lock, Benachrichtigung, Akku-Optimierung) · B4 Heinz UI holen (`git clone`) und starten (`start.sh`) · B5 Ollama installieren, erstes Modell · B6 Optional LiteRT-LM, mit CORS starten · B7 Als App auf den Startbildschirm, App und Browsertab *(Phase 2)* · B8 Einrichtungsassistent *(Phase 2)* · B9 Erster Test, Prüfliste „Alles grün?“ *(Phase 2)* · B10 Alltag: starten, beenden, nach Neustart, Ports · B11 Aktualisieren, Version prüfen · B12 Fehlersuche nach Symptom.
**Teil C Anwendungsfälle (Phase 2):** C1 Erstes Gespräch im Heinz Chat · C2 Unterhaltungen verwalten · C3 Konfiguration anlegen · C4 Konfiguration dem Heinz Chat zuweisen · C5 Bearbeiten, umbenennen, löschen, Auslieferzustand · C6 Exportieren, importieren, als Modelfile · C7 Im Dashboard ein Modell einstellen (Person, Prompt, Ton, Laufzeit, LEDs, „Letzter Stand“) · C8 Engine oder Modell wechseln · C9 Online-Modelle (optional) · C10 Tempo messen · C11 Testreihen · C12 Handy überwachen (Vitals) · C13 Das richtige Modell finden · C14 Filter · C15 Sheet · C16 Scan · C17 convert2 · C18 docHeinz · C19 WikiHeinz · C20 Nachrichtenartikel archivieren · C21 Bilder (beta, erst nach dem Bild-Strang) · C22 Sichern und Umziehen · C23 Einstellungen zwischen App und Browsertab · C24 Alles zurücksetzen · C25 Privatsphäre prüfen (Flugmodus-Test).
**Teil D Nachschlagen (zuletzt):** D1 Hub-Kacheln · D2 Heinz Chat · D3 Dashboard · D4 Werkzeuge · D5 Parameter · D6 Modelle · D7 Anzeigen und Symbole · D8 Technische Daten (Ports, Ordner, Formate) · D9 Glossar.
**Teil E Hintergrund (nach Bedarf):** E1 Arbeitsprinzip · E2 Grenzen und bekannte Einschränkungen · E3 FAQ · E4 Mitmachen, Fehler melden, Lizenz.
**Reihenfolge:** B und A zuerst, dann C1 bis C13, dann C14 bis C21 (Status je Werkzeug übernehmen), D zuletzt.
