# AUFTRAG Companion (Strang AIUIheinz-Companion)

Angelegt 14.12.2026 im Root-Strang nach Wunsch des Entwicklers (19:21). Startsatz: „AIUIheinz-Companion: nach `docs/agent/AUFTRAG_Companion.md`.“

**Die inhaltliche Übergabe des Entwicklers liegt bewusst nicht in diesem öffentlichen Repo, sondern als Projekt-Dokument `claude/companion-uebergabe.md` im Claude-Projekt „AIUIheinz“.** Lies sie vor dem Start (Werkzeug `Projects`, `project_read`). Sie enthält Persönlichkeitsfelder, Reglerlisten und Pläne für private Daten. Daraus **nichts** in dieses Repo übernehmen (weder Texte noch Beispiele, auch nicht in Tests, Doku oder Commit-Nachrichten); hier stehen nur Technik und neutrale Feldnamen.

## Ziel
Eine eigene Seite **Companion** (Chat mit frei einstellbaren Gesprächspartnern) neben dem Dashboard, dazu ein **Admin-Board** zum Pflegen. Zuerst nur das technische **Gerüst mit leeren Feldern**; Inhalte (Personentexte, Wissen, Stimme) folgen später und kommen vom Entwickler, nicht aus dem Repo.

## Abgrenzung
- **Dashboard** (Werkbank für Engines und Modelle) und **Chat** (Alltags-Chat) bleiben unverändert.
- Der Companion nutzt **nur Cloud-Modelle** (Anbieter OpenRouter, in `lib/providers.js` schon vorhanden), keine lokalen. Kosten nur über den API-Schlüssel des Entwicklers.
- Die Seite ist **privat**: Daten bleiben auf dem Gerät (`data/`, steht in `.gitignore`), nie im Repo, nie in Sicherungen oder Exporten, die ins Repo gelangen könnten.

## Entscheidung offen (Entwickler fragen, bevor die Kachel entsteht)
Die Seite passt thematisch nicht zum Kern der Heinz UI (lokal, offline, Texte und eigene Daten) und nicht zur freundlichen Darstellung im öffentlichen Repo. Vorgabe bis zur Entscheidung: **keine Kachel im Hub** (`AREAS` in `index.html` nicht ändern), die Seite ist nur per Adresse erreichbar (zum Beispiel `/tools/companion/`), alles in einem eigenen Ordner `tools/companion/`, **selbstenthalten und jederzeit entfernbar**, so wie die Musik-Apps vorher. Im README und in der Werkzeugliste des Repos erscheint sie nicht. Später kann sie in ein eigenes (privates) Repo ziehen.

## Module in Baureihenfolge (je Modul: bauen, testen, pushen, Rückmeldung abwarten)
1. **Chatseite:** Auswahl des Gesprächspartners, Modellwahl, zentraler API-Schlüssel (derselbe wie im Dashboard: `HeinzProviders.getKey/setKey`, Schlüssel `heinz_keys` im Browser).
2. **Admin-Board** (eigene Seite): übersichtlich, logisch, leicht zu pflegen; keine Programmiererfelder, kein rohes JSON. Liste der Gesprächspartner, je einer mit Reitern (Persönlichkeit, Leben und Handlungsbögen, Wissen, Gedächtnis, Verhalten, Modell und Stimme); deutsche Beschriftungen mit kurzer Erklärung; große Textfelder, Schalter, Regler; Gedächtniseinträge als lesbare Karten (ändern, löschen, freigeben); gut bedienbar auf dem Smartphone. Die Reglerliste steht im Projekt-Dokument. Umsetzung der Regler: je 5 Stufen, jede Stufe ein bearbeitbarer Beschreibungssatz, der in den Prompt wandert; dazu Felder für Wünsche und Tabus und ein Stoppwort.
3. **Speichern über den lokalen Server** (siehe Technik).
4. **Prompt-Bauer:** Persona + aktuelle Notizen + Fakten + Zusammenfassung + passende Album-Einträge (Stichwort) + Uhrzeit/Zustand + letzte ca. 20 Nachrichten. Zählen und Rechnen (Zeit, Pausen, Anzahl) macht der Code, nicht das Modell.
5. **Gedächtnis-Lauf:** etwa alle 20 Nachrichten mit einem billigen Modell; Einträge ansehen, ändern, löschen; bei Gesprächspartnern mit „keine Erfindungen“ erst nach Freigabe übernehmen.
6. **Nachhol-Meldungen:** beim Öffnen die Pause berechnen, Anzahl per Code (unter 6 h: 0, 1 Tag: 1, 3 Tage: bis 5, etwas Zufall, nachts Ruhe), ein API-Aufruf, mit Zeitstempeln speichern.
7. **Stimme:** Sprachausgabe über OpenRouter testen (nur auf Wunsch, nach Prüfung der Anbieterdoku).
8. Später: Bilder, Mitteilungen.

## Daten je Gesprächspartner (ein Ordner, nur auf dem Gerät)
`persona.md`, `wissen/` (mit `aktuell.md`, wird immer mitgeschickt), `gedaechtnis.json` (Fakten, Zusammenfassung, Album mit Typ, Datum, Inhalt, Stichwörtern, Gewicht), `chat.json` (Nachrichten mit Zeitstempel), `zustand.json` (zuletzt aktiv, Stimmung, Nähe-Stufe).

## Technik (aus dem Repo, Stand 14.12.2026)
- **Der Server kann Dateien schreiben:** `GET/PUT/DELETE /api/speicher/<key>` in `server.py` (Datei `data/speicher/<key>.json`, atomar, 7 Tage Rückfall). Schlüssel nur `^heinz[a-z0-9_]{1,80}$`; gesperrt: `heinz_keys`, `heinz_postfach`, `heinz_idb_migration`, `heinz_sicherung`, `heinz_entwurf_*`. Ein Ordner mit mehreren Dateien (`wissen/`) ist dort nicht vorgesehen: entweder Schlüssel wie `heinz_companion_<name>_<teil>` (bevorzugt, kein Eingriff in `server.py`) oder ein eigener, ebenso begrenzter Endpunkt (**Fundament, vorher fragen**).
- **API-Schlüssel:** `HeinzProviders.getKey/setKey`, Ablage `heinz_keys` im Browser, nie auf dem Server (steht auf der Sperrliste). Die Seite am selben Ursprung nutzt ihn mit.
- **„Online erlauben“** (`heinz_online`, Standard aus) gilt auch hier: ohne den Schalter geht keine Anfrage hinaus. Die Seite erklärt das in einem Satz (EN und DE) und bietet den Schalter an, statt still zu scheitern.
- Oberfläche EN und DE, Viewport Pixel 9 Pro (426 × 803), Designregeln `docs/DESIGN.md`. Neue Texte in `lib/…`-Wörterbuch oder im eigenen Ordner, ohne die gemeinsamen Schlüssel zu ändern.

## Datenschutz (Pflicht)
- OpenRouter: **Zero Data Retention** einschalten (Einstellung beim Anbieter, dem Entwickler ansagen; im Code anfragen mit dem passenden Anbieterparameter, soweit dokumentiert).
- **Pseudonymisierung:** Namen, Nummern und Adressen vor dem Senden durch Platzhalter ersetzen (auch Getipptes), in der Antwort zurücktauschen; Zuordnungstabelle nur auf dem Gerät. Der Weg über den Server (Ersetzen im Server, Cloud-Anfragen durch `server.py`) ist **neu und berührt das Fundament** (`server.py`, Anbieterschicht): erst Konzept vorlegen, nach Freigabe bauen. Als Zwischenstufe geht das Ersetzen im Browser vor dem Senden.
- Kontonummern, Passwörter, PINs, Türcodes, Zugangsdaten nie senden und nie speichern (Filter vor dem Senden).
- Chatverläufe, Zuordnungstabelle und alle Gesprächspartner-Daten **nie ins Repo** (`data/`, `.gitignore`, Test dafür); keine echten Personendaten in Tests (nur erfundene Platzhalter).
- Die Regler wirken nur im Rahmen der Regeln des Modells und des Anbieters; keine Umgehungen einbauen.

## Später (nicht Teil dieses Auftrags)
Auswertung bestehender Nachrichtenverläufe des Entwicklers zu Stilprofil und Wissen: eigener Auftrag, **neu von null**, nur am PC mit dem Ordner des Entwicklers, mit Schaltern je Kategorie; Ergebnisse nie ins Repo.

## Fundament-Regel
Berührt: nur bei Speicherweg (`server.py`), Pseudonymisierung über den Server und gemeinsamen Schlüsseln. Vorher `STAND.md` „Aktive Arbeit“ lesen, eigene Zeile eintragen, bei Fundament-Berührung den Entwickler fragen. Tests laufen mit `bash tests/run_all.sh` (nach der Testaufteilung: Kern plus `tool companion`).

## Zuerst im Chat fragen
„Welchen Modul-Schritt (1 bis 8) soll ich bauen, und gilt die Vorgabe ‚keine Kachel im Hub‘ noch?“ Nennt der Entwickler nichts, beginne mit Modul 1 und 2 als leere Gerüste (Felder ohne Inhalt).
