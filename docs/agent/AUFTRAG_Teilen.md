# AUFTRAG Teilen (Strang AIUIheinz-Teilen)

Angelegt 21.12.2026 im Root-Strang, Wunsch und Freigabe des Entwicklers vom selben Tag. Startsatz: „AIUIheinz-Teilen: nach `docs/agent/AUFTRAG_Teilen.md`.“ Lies zuerst `docs/agent/TECHNIK.md` (Server, Durchreicher, Tablet-Sperre, Mauer „Online erlauben“), `docs/PERSONEN.md`, `docs/LOKALE_MODELLE.md`, `docs/agent/AUFTRAG_Austausch.md` (Nachbar am Fundament).

**Fundament-Strang:** berührt `manifest.webmanifest`, `sw.js`, `server.py`, `lib/personas.js`, `chat.html` mit `lib/chat/`. Läuft allein am Fundament. **Start erst, wenn der Strang AIUIheinz-Austausch (berührt `server.py`, `phoneproxy.py`, `lib/shared/`) fertig und gepusht ist** oder der Entwickler ausdrücklich freigibt. Vor Beginn „Aktive Arbeit“ lesen, eigene Zeile eintragen, pushen.

## Ziel (Entwickler 21.12.2026)
Beim Lesen einer Zeitungsseite im Browser auf **Teilen › Heinz UI** tippen und im Heinz Chat die **komprimierte Zusammenfassung** des Artikels bekommen, ohne Werbung und Menütext; bei Fremdsprachen direkt auf Deutsch. Heute legt der Entwickler das im Dashboard von Hand an (Modus Audit, Text mit Markieren und Kopieren einfügen).
**Der Chat bekommt keine neuen Knöpfe** (ausdrücklicher Wunsch). Es gibt nur eine neue Person und den Teilen-Eintrag von außen.

## Beschlüsse
1. **Teilen löst immer dieselbe Aufgabe aus:** geteilter Inhalt geht an die Person „Leser“. Keine Erkennung durch das Modell. Welche Person das ist, ist einstellbar (Standard „Leser“). Mehrere Aufgaben mit Auswahlschirm beim Teilen sind **später**, nicht Teil dieses Auftrags.
2. **Der Code erkennt, nicht das Modell:** ist es eine Adresse oder ein Text, welche Sprache der Text hat (einfache Wortlisten-Heuristik, Deutsch ja/nein), wie lang er ist. Ist der Text deutsch, entfällt die Übersetzung im Prompt.
3. **Zählen, Kürzen und Prüfen macht der Code.** Ist der Text länger als das Kontextfenster des Modells, kürzt der Code **sichtbar** (Anfang und Ende, mit Hinweis „gekürzt“), das Modell fasst nie stillschweigend nur einen Teil zusammen.
4. **Mauer „Online erlauben“ gilt:** Geht die Zusammenfassung an eine Cloud-Engine, zeigt der Chat den gewohnten Hinweis, dass der Text das Gerät verlässt; ohne „Online erlauben“ wird nicht gesendet, der Text bleibt als Entwurf in der Eingabe. Lokale Engine: Start sofort.
5. **Keine Umgehung von Bezahlschranken oder Sperren** beim Holen einer Seite. Scheitert es, gibt es eine klare Meldung mit Grund; Weg bleibt Markieren, Kopieren, Teilen des Textes.

## Schritte (nach jedem Schritt Zwischenstand an den Entwickler)
### Schritt 0: Prüfen und vorlegen
- Wie ist die Heinz UI am Handy installiert (Chrome „App installieren“)? Android bietet den Teilen-Eintrag nur für **installierte** Web-Apps (Rückfrage an den Entwickler, nicht raten). Das Tablet ist nur Durchreicher und bleibt außen vor.
- Inventur: Wo liegen die Personen (`lib/personas.js`, Zusatzpersonen `extras()`, Personenleiste im Dashboard mit „Audit“), wie kommt Text in die Eingabe des Chats, wie funktioniert der Entwurf (`lib/chat/entwurf.js`). Zuschnitt dem Entwickler **vorlegen, bevor gebaut wird**.

### Schritt 1: Person „Leser“
- Zusatzperson in `lib/personas.js` (nur im Chat, wie die anderen Zusatzpersonen), Name EN „Reader“ / DE „Leser“, niedrige Temperatur, Prompt auf Englisch nach dem Muster der anderen Personen: Werbung, Menüs, Cookie-Hinweise, „Mehr zum Thema“, Newsletter-Kästen, Kommentare und Bildunterschriften ignorieren; den Artikel in wenigen Punkten (5 bis 8) zusammenfassen; Zahlen, Namen und Zitate exakt übernehmen, nichts erfinden; ist nur Beiwerk oder eine Bezahlschranke zu sehen, das sagen; Ausgabe auf Deutsch, wenn der Text nicht deutsch ist (Zeile dazu setzt der Code).
- Prompt gegen echte Beispiele am Handy prüfen lassen (Beispieltext liefert der Entwickler, **nichts Fremdes ins Repo kopieren**; Tests nehmen erfundene Texte). Modell frei wählbar, lokal und Cloud.
- Tests: Prompt-Bausteine, Sprachprüfung, Kürzung mit Hinweis.

### Schritt 2: Teilen mit Text (`share_target`)
- `manifest.webmanifest`: `share_target` mit Methode GET, `action` auf den Chat, Felder `title`, `text`, `url` (zuerst GET; ist der geteilte Text zu lang für die Adresse, auf POST über `sw.js` umstellen und den Grund in `TECHNIK.md` festhalten).
- Der Chat liest die Parameter beim Laden, **entfernt sie aus der Adresse** (`history.replaceState`), wählt die Person „Leser“ (oder die eingestellte), legt den Text als Nachricht an und sendet nach Beschluss 4. Der Text überlebt einen Neustart der Seite über den bestehenden Entwurf.
- Android legt oft die Adresse in das Feld `text`: Adresse und Text auseinanderhalten (Code, Regel dokumentieren). Nur eine Adresse geteilt: weiter mit Schritt 3, bis dahin Hinweis „Adresse erkannt, Seite holen folgt“.
- Einstellung „Teilen geht an: Person“ (ein Auswahlfeld in Einrichten, kein neuer Knopf im Chat).

### Schritt 3: Seite zur Adresse holen
- Neuer Endpunkt im Server **per POST** (damit der Durchreicher am Tablet ihn automatisch sperrt, siehe `TECHNIK.md`), nur mit `X-Heinz: 1` und passender Herkunft. Er holt die Seite, zieht den Artikeltext heraus und liefert `{ title, text, chars, lang }`.
- **Schutz:** nur `http` und `https`; Ziel-Adresse **nach der Namensauflösung** prüfen und Loopback, private Netze, Link-Local und Metadaten-Adressen ablehnen (auch nach jeder Weiterleitung, höchstens 3); Größenlimit (2 MB), Zeitlimit (10 s), nur Textinhalte (HTML, Text), keine Cookies, schlichte Kennung als Browser-Anfrage, keine Zugangsdaten weitergeben.
- **Textgewinnung nur mit der Standardbibliothek** (`html.parser`): Skripte, Stile, Navigation, Kopf, Fuß, Seitenleisten, Formulare entfernen; `article` und `main` bevorzugen, sonst die Absätze mit dem meisten Text; kurze Zeilen (Menüpunkte) verwerfen. Wenn nichts Brauchbares herauskommt, Meldung statt Müll.
- **Mauer:** Der Endpunkt wird nur aufgerufen, wenn „Online erlauben“ an ist (Browser prüft über `HeinzProviders`; der Server verlangt dazu den Header `X-Heinz-Online: 1` als Absichtserklärung). Der Chat zeigt, welche Adresse geholt wird.
- Tests mit einem **simulierten Server** im Container (Seiten mit Menü, Werbung, Artikel; Weiterleitung auf eine private Adresse muss abgelehnt werden; zu große Seite; Zeitüberschreitung). Echte Zeitungsseiten prüft nur der Entwickler am Gerät; Paywalls und Sperren sind erwartbar.

## Nicht in diesem Auftrag
Auswahlschirm für mehrere Aufgaben beim Teilen; andere Personen oder Aufgaben (Übersetzen allein, Fakten prüfen); Tablet (Durchreicher); PDF oder Bilder teilen; Verlauf gelesener Artikel; Erweiterung für den Desktop-Browser; Umgehen von Bezahlschranken.

## Abschluss
Tests grün (`bash tests/run_all.sh`), `ENTWICKLUNGSVERLAUF.md`, `STAND.md` und `TECHNIK.md` (Teilen-Eintrag, Endpunkt, Schutzregeln) ergänzen, Zeile unter „Aktive Arbeit“ entfernen. Sag dem Entwickler, was am Handy zu prüfen ist (App installiert, Teilen aus dem Browser mit Text, mit Adresse, ohne „Online erlauben“, Cloud und lokal, Seite mit Bezahlschranke) und dass bis dahin alles nur simuliert getestet ist.

## Stand
21.12.2026: Schritt 1 bis 3 gebaut, nur simuliert getestet. Abweichung: Schritt 2 mit POST im Server statt GET oder `sw.js` (Grund in `TECHNIK.md`, Abschnitt „Teilen › Heinz UI“). Handytest steht aus.
