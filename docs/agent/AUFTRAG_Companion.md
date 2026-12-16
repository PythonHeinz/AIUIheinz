# AUFTRAG Companion (Strang AIUIheinz-Companion)

Angelegt 14.12.2026 im Root-Strang nach Wunsch des Entwicklers (19:21). Startsatz: „AIUIheinz-Companion: nach `docs/agent/AUFTRAG_Companion.md`.“

**Die inhaltliche Übergabe des Entwicklers liegt bewusst nicht in diesem öffentlichen Repo, sondern als Projekt-Dokument `claude/companion-uebergabe.md` im Claude-Projekt „AIUIheinz“.** Lies sie vor dem Start (Werkzeug `Projects`, `project_read`). Sie enthält Persönlichkeitsfelder, Reglerlisten und Pläne für private Daten. Daraus **nichts** in dieses Repo übernehmen (weder Texte noch Beispiele, auch nicht in Tests, Doku oder Commit-Nachrichten); hier stehen nur Technik und neutrale Feldnamen.

## Ziel
Eine eigene Seite **Companion** (Chat mit frei einstellbaren Gesprächspartnern) neben dem Dashboard, dazu ein **Admin-Board** zum Pflegen. Zuerst nur das technische **Gerüst mit leeren Feldern**; Inhalte (Personentexte, Wissen, Stimme) folgen später und kommen vom Entwickler, nicht aus dem Repo.

## Abgrenzung
- **Dashboard** (Werkbank für Engines und Modelle) und **Chat** (Alltags-Chat) bleiben unverändert.
- Der Companion nutzt **nur Cloud-Modelle** (Anbieter OpenRouter, in `lib/providers.js` schon vorhanden), keine lokalen. Kosten nur über den API-Schlüssel des Entwicklers.
- Die Seite ist **privat**: Daten bleiben auf dem Gerät (`data/`, steht in `.gitignore`), nie im Repo, nie in Sicherungen oder Exporten, die ins Repo gelangen könnten.

## Einbindung (Entscheidung des Entwicklers, 14.12.2026, 19:45)
Kachel **Companions** unter Tools und Eintrag **Companion Admin-Board** unter Set up. Das Admin-Board hat zunächst **keinen Passwortschutz**. Code in `tools/companion/` (`tools/companionadmin/` enthält nur den Hub-Eintrag). Im öffentlichen Repo weiterhin nur Technik und neutrale Feldnamen.

## Module in Baureihenfolge (je Modul: bauen, testen, pushen, Rückmeldung abwarten)
1. **Chatseite:** Auswahl des Gesprächspartners, Modellwahl, zentraler API-Schlüssel (derselbe wie im Dashboard: `HeinzProviders.getKey/setKey`, Schlüssel `heinz_keys` im Browser).
2. **Admin-Board** (eigene Seite): übersichtlich, logisch, leicht zu pflegen; keine Programmiererfelder, kein rohes JSON. Liste der Gesprächspartner, je einer mit Reitern (Persönlichkeit, Leben und Handlungsbögen, Wissen, Gedächtnis, Verhalten, Modell und Stimme); deutsche Beschriftungen mit kurzer Erklärung; große Textfelder, Schalter, Regler; Gedächtniseinträge als lesbare Karten (ändern, löschen, freigeben); gut bedienbar auf dem Smartphone. Die Reglerliste steht im Projekt-Dokument. Umsetzung der Regler: je 5 Stufen, jede Stufe ein bearbeitbarer Beschreibungssatz, der in den Prompt wandert; dazu Felder für Wünsche und Tabus und ein Stoppwort.
3. **Speichern über den lokalen Server** (siehe Technik).
4. **Prompt-Bauer:** Persona + aktuelle Notizen + Fakten + Zusammenfassung + passende Album-Einträge (Stichwort) + Uhrzeit/Zustand + letzte ca. 20 Nachrichten. Zählen und Rechnen (Zeit, Pausen, Anzahl) macht der Code, nicht das Modell.
5. **Gedächtnis-Lauf:** etwa alle 20 Nachrichten mit einem billigen Modell; Einträge ansehen, ändern, löschen; bei Gesprächspartnern mit „keine Erfindungen“ erst nach Freigabe übernehmen.
6. **Nachhol-Meldungen:** beim Öffnen die Pause berechnen, Anzahl per Code (unter 6 h: 0, 1 Tag: 1, 3 Tage: bis 5, etwas Zufall, nachts Ruhe), ein API-Aufruf, mit Zeitstempeln speichern.
7. **Stimme:** Sprachausgabe über OpenRouter testen (nur auf Wunsch, nach Prüfung der Anbieterdoku).
8. **Ausbaustufe 2, Bilder:** der Gesprächspartner schickt Bilder. Das Sprachmodell liefert Nachricht plus Bildbeschreibung, ein Bildmodell erzeugt das Bild mit Referenzbildern (nur erfundene Personen und Orte). Tageslimit und Kosten anzeigen. Eigene Bildmodelle (LoRA) erst später. Beim Hochladen eigener Fotos Aufnahmeort und Metadaten entfernen. Im Gerüst Bildfelder und Bildanzeige im Chat vorsehen (noch nicht gebaut).
9. Später: Mitteilungen.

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
- **Bilder der Companions (Entwickler 16.12.2026, nicht jetzt):** Bilder bleiben in keiner Sicherung (Dateisicherung, Serverkopie); der Benutzer lädt gute Bilder von Hand herunter. Möglich später: ein bewusster Export „Bilder dieser Person“ als einzelnes Archiv (kein Teil der Sicherung); Bilder beim Speichern verkleinern und als JPEG/WebP ablegen, falls der Platz knapp wird (heute unverkleinert, etwa 0,3 MB je WaveSpeed-Bild, 1 bis 2 MB je FLUX-Bild).

## Fundament-Regel
Berührt: nur bei Speicherweg (`server.py`), Pseudonymisierung über den Server und gemeinsamen Schlüsseln. Vorher `STAND.md` „Aktive Arbeit“ lesen, eigene Zeile eintragen, bei Fundament-Berührung den Entwickler fragen. Tests laufen mit `bash tests/run_all.sh` (nach der Testaufteilung: Kern plus `tool companion`).

## Stand (14.12.2026)
Modul 1 und 2 stehen als Gerüst; Speichern auf dem Gerät (`heinz_companion`) ist aus Modul 3 vorgezogen. Als Nächstes: Senden mit Prompt-Bauer (Modul 4), davor die Datenschutz-Vorgaben oben (Pseudonymisierung mindestens im Browser, Zero Data Retention).

**ZDR (Entwickler 14.12.2026, 20:00):** abschaltbarer Schalter je Companion (Standard an), je Anfrage gesetzt (`provider.zdr`, `mod/daten.js` `anfrage`), sichtbare Anzeige von Modell, Anbieter und ZDR-Status auf der Chatseite. **Kein stiller Wechsel:** keine Ersatzmodelle, kein erneutes Senden ohne ZDR. Beim Senden den antwortenden Unteranbieter anzeigen (Feld der Antwort an der Anbieterdoku prüfen; `HeinzProviders.chat` kann den Zusatzparameter eventuell noch nicht, Änderung dort ist Fundament).

Gibt es mit ZDR keinen Anbieter, **fragt die Seite nach** (nie still ohne ZDR senden). Im OpenRouter-Konto ZDR nicht global erzwingen, sonst wirkt das Abschalten je Gesprächspartner nicht.

**Rückmeldung 14.12.2026, 20:23:** siehe `ENTWICKLUNGSVERLAUF.md`. Vorschlag des Strangs für das Senden (noch nicht bestätigt): je Gesprächspartner **eine fortlaufende Unterhaltung** ohne Chatliste; alles bleibt auf dem Gerät, ans Modell gehen nur Gedächtnis und die letzten rund 20 Nachrichten. Jeder Gesprächspartner behält seinen eigenen Verlauf beim Umschalten.


## Später, vor einer Weitergabe oder Portierung (Entwickler 14.12.2026)
- Angaben zum Bediener („Über dich“): beim ersten Start Anrede, Geschlecht, Alter; jederzeit änderbar, nur auf dem Gerät; gehen beim Senden an jeden Companion mit.
- Companions, die auch intim werden können, nur für Volljährige; ein Altersfeld allein prüft das nicht (für eine Store-App vorher klären).
- Mitgelieferte Companions sprechen den Bediener neutral an und haben je Person eine eigene Orientierung.
- Nichts Privates ausliefern: keine eigenen Personen und Unterhaltungen; andere starten leer oder mit neutralen Beispielen.
