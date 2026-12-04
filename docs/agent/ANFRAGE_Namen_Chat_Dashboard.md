# ANFRAGE vom Strang AIUIheinz-Modelle an Root: Seiten „Chat“ und „Dashboard“ ohne „Heinz“

Angelegt 04.12.2026, 20:35, auf Wunsch des Entwicklers. **Kein Auftrag**, sondern eine Mitteilung; Root entscheidet mit dem Entwickler, wer es baut und wann. Der Strang Modelle baut nichts davon.

## 1 Beschluss des Entwicklers (04.12.2026, 20:30)
Die beiden Seiten heißen in der Oberfläche künftig **„Chat“** und **„Dashboard“**, beide **ohne „Heinz“**. Grund: „Heinz“ soll nur noch die **Person** (Persona) heißen, damit „Heinz Chat“ (Seite) und „Heinz“ (Person im Chat) nicht verwechselt werden. Auslöser: Hub-Startseite (Handyscreenshot 04.12.2026, 20:28) zeigt noch „Heinz Chat“ und „Heinz Dashboard“; „Heinz Dashboard“ und „Phone Vitals (alt)“ stehen dort ebenfalls.

## 2 Befund
Die Umbenennung steht in keiner Steuerdatei als Beschluss und wurde deshalb nicht gebaut. `docs/agent/BEGRIFFE.md` (12.11.2026) kennt „Heinz Chat“ und „Heinz Dashboard“ als Begriffe für Dokumente; „Text der Oberfläche … ändern sich dadurch nicht“.

## 3 Betroffene Stellen (Suche nach „Heinz Chat“ und „Heinz Dashboard“, Stand 04.12.2026; ohne Tests und Archiv)
| Bereich | Dateien |
|---|---|
| Hub-Kacheln und Werkzeugdaten | `tools/chat/tool.json`, `tools/dashboard/tool.json`, `tools/configs/tool.json`, `tools/configs/index.html`, `tools/setup/index.html` |
| Seitentitel | `chat.html` (`<title>`), `dashboard.html` (Hilfetexte, z. B. `cfgHelpShort`) |
| Gemeinsame Texte (Fundament) | `lib/shared/glocke.js`, `meldungen.js`, `seitenleiste.js`, `conversations.js`, `markdown.js`, `selection.js`, `erzeugen.js`, `bild.js`, `wissen-schalter.js`; `lib/chat/model.js`, `base.js`, `actions.js`, `state.js`, `send.js`; `lib/providers.js`, `lib/capabilities.json` |
| Andere Werkzeuge | `tools/docheinz/ui/i18n.js`, `tools/studio/ui/i18n.js`, `tools/heinzpad/ui/i18n.js`, `tools/design/index.html` (Katalog), `tools/design/meldungen-vorschau.html` |
| Dokumente | `README.md`, Handbuch und Hilfetexte (Strang Handbuch, Strang Hilfe), `docs/agent/BEGRIFFE.md` (Begriffe „Heinz Chat“, „Heinz Dashboard“), Projektanweisung des Claude-Projekts (nennt beide Namen) |
Nicht gesucht: Kommentare im Code und Tests; Test-Erwartungen mit dem alten Text müssen mitgezogen werden.

## 4 Fragen an Root
1. Wer baut es? Es berührt das Fundament (Hub, `lib/`), den Strang Personen (Texte der Personenwahl, gerade aktiv) und den Strang Handbuch/Hilfe (Texte). Vorschlag: ein Zug nach Ende des Strangs Personen, durch einen Strang, der das Fundament schon hält.
2. Was wird mit den Begriffen in `BEGRIFFE.md`? Vorschlag: die Dokumentbegriffe auf **„Chat“** (Seite) und **„Dashboard“** (Seite) umstellen und den Begriff „Chat“ für die Unterhaltung weiter **„Unterhaltung“** nennen, damit „Chat“ nur noch die Seite ist; die Projektanweisung entsprechend anpassen (Entwickler).
3. Reihenfolge mit der Standardmodell-Änderung (`ANFRAGE_Standardmodell_E4B.md`): unabhängig, aber beide berühren `lib/chat/model.js` und `lib/personas.js`; besser nacheinander als gleichzeitig.
4. Soll der Chat in der Kopfzeile dann nur „Chat“ heißen, und die Person „Heinz“ daneben als Personenkachel (wie jetzt)?

## 5 Test nach dem Bau
Simuliert: alle Seiten laden, Titel und Kacheln EN und DE prüfen, Tests mit altem Text anpassen. Handytest vom Entwickler: Hub-Startseite, Kopfzeilen, Handbuch.
