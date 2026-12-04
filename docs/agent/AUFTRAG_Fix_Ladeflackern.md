# AUFTRAG Fix Ladeflackern (Strang AIUIheinz-Fix-Ladeflackern)

Korrektur-Strang, vorgemerkt am 04.12.2026 im Root-Strang. **Nicht dringlich: der Entwickler will heute nichts daran tun** (Wirkung: wirkt auf Nutzer unprofessionell, Funktion nicht betroffen). Starten, wenn das Fundament frei ist oder der Entwickler es freigibt. Regel für Korrektur-Stränge: nur das gemeldete Problem beheben, Eintrag in `ENTWICKLUNGSVERLAUF.md`, keine Struktur ändern.

Erster Satz im Chat: „AIUIheinz-Fix-Ladeflackern: nach `docs/agent/AUFTRAG_Fix_Ladeflackern.md`.“

## Befund
- **Beobachtung (Entwickler, Handy, 04.12.2026, 02:35, Bild liegt nur im Chat):** Beim Neustart von Heinz UI und beim Öffnen der installierten App erscheint für eine halbe Sekunde oder kürzer der **Heinz Chat in einem unfertigen Zustand**: Kopfzeile mit Bedienfeld noch ungeordnet, darüber **eine große dunkle, abgerundete Fläche** (vermutlich ein Menü oder Panel, das sichtbar ist, bis das Skript es versteckt), Eingabezeile und Zähler (In, Out, T/s, Start) schon da. Danach baut sich die Seite normal auf.
- **Vermutung (Root, Code nicht angesehen, nicht belegt):** Die Seite wird gezeichnet, bevor das Skript den Anfangszustand gesetzt hat. Mögliche Ursachen: (a) Panels oder Menüs sind im HTML sichtbar und werden erst per JavaScript versteckt; (b) Stylesheet oder Module laden nach dem ersten Zeichnen; (c) Sprache, Kopfzeile oder Zustand werden erst nach dem Laden eingesetzt; (d) ein Hinweis aus früheren Funden: `display` überstimmt das Attribut `hidden` (siehe `AUFTRAG_Fix_Chat.md`, Problem 1, `.notice[hidden]`); gleiche Art von Fehler bei anderen Elementen prüfen.

## Aufgaben
1. **Reproduzieren** mit Playwright (Viewport Pixel 9 Pro, rund 426 × 803 px): Seite laden, **vor** dem Ende des Skripts (frühe Bildschirmfotos, Netz und CPU gedrosselt) prüfen, welche Elemente sichtbar sind, die später versteckt werden. Gilt es nur im Heinz Chat oder auch im Dashboard, Hub und den Werkzeugen? Auch den Start aus der installierten App (Service Worker, Zwischenspeicher) prüfen.
2. **Beheben**, kleinste Lösung: Panels, Menüs und Hinweisbänder im HTML von Anfang an versteckt ausliefern (Attribut `hidden` plus CSS-Regel `[hidden] { display: none; }` im Fundament); wo nötig die Seite bis zum fertigen Aufbau unsichtbar halten (zum Beispiel `html:not(.bereit) body { visibility: hidden }`, Klasse `bereit` setzt die Seite, sobald Kopfzeile, Sprache und Zustand stehen); Stylesheet im `<head>`, nicht nachgeladen. Darauf achten, dass die Seite ohne JavaScript oder bei einem Fehler im Skript nicht dauerhaft leer bleibt (Rückfall nach kurzer Zeit).
3. **Test (neu):** Nach dem frühen Zeitpunkt des Ladens (vor dem Skript) ist auf jeder Seite kein Element mit gesetztem `hidden` sichtbar und kein Bedienfeld in Zwischenstellung; Mutation (Regel entfernen) macht den Test rot.
4. **Handytest** (Entwickler): App öffnen und `bash start.sh` neu starten; Heinz Chat, Dashboard und Hub auf Flackern beobachten.

## Berührt Fundament
Wahrscheinlich ja (`lib/core.css`, gemeinsame Kopfzeile, Seitenaufbau in `lib/`): Das Fundament ändert nur ein Strang zur Zeit. Vorher „Aktive Arbeit“ in `STAND.md` lesen, Zeile eintragen und pushen; bei Zeile eines anderen Strangs unter 24 Stunden erst den Entwickler fragen.
