# AUFTRAG Fix Zustand (Strang AIUIheinz-Fix-Zustand)

Korrektur-Strang, angelegt 30.11.2026 im Root-Strang nach Meldung des Entwicklers. Startsatz: „AIUIheinz-Fix-Zustand: nach `docs/agent/AUFTRAG_Fix_Zustand.md`.“ Korrektur-Stränge beheben nur das gemeldete Problem und ändern keine Struktur. **Berührt das Fundament** (`lib/store.js`, `lib/dashboard/`, `lib/chat`, `chat.html`, `dashboard.html`): läuft allein, Zeile unter „Aktive Arbeit“, vorher dort nachsehen und beim Entwickler nachfragen, wenn eine fremde Zeile jünger als 24 Stunden ist.

## Meldung (Entwickler, 30.11.2026, Pixel 9 Pro)
Im Dashboard Person Audit gewählt, Quelltext hineinkopiert, Prompt formuliert. Dann zu einer **anderen App** gewechselt (um mehr Text zu kopieren) und zurück: Die Person steht wieder auf **Heinz**, der **kopierte Text und der Prompt sind weg**. Dasselbe beim Wechsel zwischen Heinz-Werkzeugen und dem Dashboard/Chat. Muss gehen: Heinz UI in den Hintergrund legen, aus einer anderen App etwas kopieren, zurückkehren und weiterarbeiten, ohne Verlust.

## Befund des Roots (Code geprüft, nicht am Gerät)
- Eingaben (Prompt, Quelltextfeld) liegen nur im Seitenelement; es gibt keine Entwurfsspeicherung und keine Behandlung von `visibilitychange` oder `pagehide` (`grep` in `lib/dashboard`, `lib/chat`, `chat.html`, `dashboard.html`: nichts).
- Android entlädt Browser-Seiten im Hintergrund, auch installierte Web-Apps. Beim Zurückkehren wird die Seite neu geladen; Start gilt nach dem Bedienkonzept als „Start mit Heinz“ (`settings.mode` Standard `heinz`) und leerem Eingabefeld. Das ist die Ursache für „Person springt zurück, Text weg“.
- Heinz UI besteht aus **getrennten Seiten** (Hub, Dashboard, Heinz Chat, je Werkzeug eine Seite). Wechsel zwischen ihnen lädt die Seite neu; die Eingabe der verlassenen Seite geht verloren. Gleicher Mechanismus wie oben, nur ohne Entladen durch Android.

## Aufgaben
1. **Entwurf sichern und wiederherstellen (Dashboard und Heinz Chat zuerst).**
   - Zu sichern (je Seite ein Eintrag, Schlüssel `heinz_entwurf_<seite>` über `HeinzStore`, **nicht** in Sicherungen mit API-Schlüsseln, nicht exportiert): Eingabefeld, Quelltextfeld, Person (Dashboard), Scrollposition der Unterhaltung, geöffnete Unterhaltung (Id), Zeitstempel.
   - **Wann:** bei `input` (entprellt, ca. 400 ms), bei `visibilitychange` (hidden) und `pagehide`, ohne die Eingabe zu stören; nicht bei jedem Tastendruck in IndexedDB schreiben.
   - **Wiederherstellen** beim Laden, wenn der Entwurf **jünger als 12 Stunden** ist und nicht abgeschickt wurde (Absenden löscht ihn); Person aus dem Entwurf hat Vorrang vor „Start mit Heinz“ **nur dann**, sonst bleibt Start mit Heinz (Beschluss 13.11.) unverändert. Ein dezenter Hinweis „Entwurf wiederhergestellt“ mit Knopf „Verwerfen“ (EN und DE).
   - Vorsicht: Der Entwurf darf **nie** `ctx` oder `threads` ändern (Person-Wechsel ändert sie nie); die Person wird über die bestehende Funktion gesetzt, nicht durch Schreiben in Einstellungen.
2. **Zwischen Werkzeug und Chat wechseln, ohne die Eingabe zu verlieren.** Selber Mechanismus: Jede Seite sichert beim Verlassen ihren Entwurf und stellt ihn beim Betreten wieder her. Erst Dashboard und Heinz Chat; Werkzeuge (docHeinz, WikiHeinz, Filter, Convert2) melden dem Entwickler, was dort an Eingabe sinnvoll zu sichern ist (z. B. Suchfeld, Frage, eingefügter Text); Umsetzung dort nur als kleine Ergänzung nach Rücksprache, nicht als Umbau.
3. **Tests:** Entwurf wird gesichert und beim Neuladen wiederhergestellt (Playwright mit `page.reload()` und simuliertem `visibilitychange`), älter als 12 Stunden verworfen, Absenden löscht, Person und Eingabe kommen zurück, `ctx`/`threads` unverändert; Heinz Chat dasselbe; `bash tests/run_all.sh` grün.
4. **Handytest** in `docs/HANDYTEST.md`: Audit, Quelltext einfügen, Prompt tippen, in eine andere App wechseln, dort etwas kopieren, zurück (auch nach mehreren Minuten und nach Beenden durch Android): Person, Quelltext und Prompt sind da; neuer Quelltext einfügen funktioniert; Hub → Werkzeug → zurück ins Dashboard: Eingabe da. **Nichts als am Gerät geprüft melden, was nur simuliert lief.**

## Ausdrücklich nicht in diesem Auftrag (Entscheidung des Entwicklers nötig)
Ein **Wechsel ohne jedes Neuladen** (Werkzeuge in einer Schale über der laufenden Seite, z. B. als Ebene im selben Dokument) wäre ein Umbau der Seitenstruktur, würde den Speicher am Handy belasten und Android kann die Seite trotzdem entladen. Der Entwurf löst den Nutzen („nichts geht verloren“) ohne diesen Umbau. Wenn der Entwickler das Ergebnis am Handy nicht ausreichend findet, entscheidet er neu; dann eigener Strang mit eigenem Auftrag.

## Grenzen
Nur das gemeldete Problem; keine Änderung am Konfigurationsformat, an `lib/providers.js`, `server.py`, `sw.js`; keine neue Bibliothek; Datenschutz: Entwürfe bleiben auf dem Gerät und liegen nicht in Exporten. Am Ende `STAND.md` (Zeile entfernen), `ENTWICKLUNGSVERLAUF.md`, Fallstrick in `TECHNIK.md` („Browser entlädt Seiten im Hintergrund“).
