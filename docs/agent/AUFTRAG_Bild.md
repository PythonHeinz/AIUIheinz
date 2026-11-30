# AUFTRAG Bild (Strang AIUIheinz-Bild)

Angelegt 30.11.2026 im Root-Strang, Entscheidungen des Entwicklers vom selben Tag. Startsatz: „AIUIheinz-Bild: nach `docs/agent/AUFTRAG_Bild.md`.“ Grundlage: `docs/KONZEPT.md` Abschnitt 20 (Beschlüsse dort gelten, Abschnittsnummern nie ändern), `docs/SCHNITTSTELLEN.md` (Bildschnittstellen der Anbieter, Recherche des Strangs Modelle), `lib/capabilities.json` (Funktionsplätze `vision.read`, `image.make`).

**Fundament-Strang:** berührt `lib/providers.js`, `lib/store.js`, Dashboard, Heinz Chat, Fähigkeitendaten. Läuft allein. **Start erst, wenn `AIUIheinz-Fix-Zustand` fertig ist** (Zeile unter „Aktive Arbeit“ prüfen; Fix-Zustand ändert dieselben Seiten). Vor Beginn Zeile eintragen und pushen.

## Beschlüsse des Entwicklers (30.11.2026)
1. **Anbieter:** nicht nur Google. Auch OpenRouter und weitere; die App soll für andere Nutzer kompatibel sein, nicht nur für den Entwickler. Also je Anbieter ein Adapter hinter derselben Funktion, kein Sonderweg nur für Google.
2. **Zwei getrennte Funktionen**, jede für sich nutzbar: **Bild anhängen und auswerten** (`vision.read`) und **Bild erzeugen oder bearbeiten** (`image.make`). Das Anhängen funktioniert ohne dass irgendeine Bilderzeugung eingerichtet ist, und umgekehrt.
3. **Kostenhinweis ist Pflicht und gehört zur Haltung der App** („niemandem das Geld aus der Tasche ziehen“): **vor** jedem Cloud-Aufruf mit Bild (Erzeugen und Auswerten) eine Schätzung, **danach** die tatsächlichen Kosten, soweit der Anbieter sie liefert. Kein Aufruf ohne „Online erlauben“ und Schlüssel (Mauer aus `lib/providers.js` gilt auch für Medien).

## Schritte (Reihenfolge 20.8 des Konzepts, nach jedem Schritt Zwischenstand an den Entwickler)

### Schritt 1: Daten
- `lib/capabilities.json`: Ein- und Ausgabearten (`in`, `out`: Text, Bild, Audio) und Aufrufart je Modell, soweit nicht schon vorhanden (Nachtrag in `AUFTRAG_Modelle.md` prüfen, nichts doppelt bauen).
- Preisdaten je Modell: Preis je Bild oder je Token (Ein/Aus) mit Stand-Datum und Quelle, **nur aus Anbieterangaben**; fehlt der Preis, zeigt die App „Preis unbekannt“ statt zu raten. OpenRouter liefert Preise in der Modellliste: übernehmen statt pflegen.
- Anbieter, die Bilder erzeugen können, im Konzept- und Datenstand benennen: Google (`generateContent`, Gemini-Bildmodelle; Imagen nur als Zusatz, Abkündigung beachten, Empfehlung in `SCHNITTSTELLEN.md`), OpenRouter (Bildausgabe über Chat-Schnittstelle, je Modell prüfen), OpenAI-kompatible `images/generations` (frei einstellbare Engine, auch lokale Bildserver und der spätere Heimserver). Die Schnittstellenbeschreibungen vor dem Bau gegen die aktuellen Anbieterseiten prüfen (Stand merken), nicht aus dem Gedächtnis.

### Schritt 2: Bild anhängen und auswerten (`vision.read`)
- Anhang-Knopf an der Eingabe im Dashboard und im Heinz Chat (Foto aufnehmen oder Datei). Baustein in `lib/shared/` nach den Regeln des Fundaments (EN und DE, Designregeln).
- Vor dem Senden: **verkleinern** (Neuzeichnen, Größe begrenzen) und **Metadaten entfernen** (EXIF, Ort); Hinweis „Das Bild verlässt das Gerät“ mit Schalter „nicht mehr fragen je Engine“; Kostenschätzung.
- Bilder im Medienspeicher (`HeinzStore`, Store `media`), Unterhaltungen verweisen nur auf Medien-IDs; Export mit Größenanzeige, Aufräumen.
- Engine sendet Bilder nur, wenn das Modell sie kann; hängt ein Bild an, bleiben nur Modelle wählbar, die Bilder können (Konzept 20.3). Lokal zuerst (Gemma über LiteRT-LM, wenn das Modell Bilder kann), Cloud nur mit „Online erlauben“.
- Heute sendet nur die native Google-Route Bilder (`lib/providers.js`, Kommentar im Kopf). Für OpenRouter und OpenAI-kompatible Engines (`image_url` im Nachrichteninhalt) und Ollama (`images`) ergänzen, jeweils nur wenn das Modell es kann.

### Schritt 3: Bild erzeugen (`image.make`) in der Unterhaltung
- Prompt an ein Bildmodell, Antwort enthält Bild(er) in der Unterhaltung (Dashboard und Heinz Chat), im Medienspeicher abgelegt. Parameter manuell regelbar: Anzahl, Seitenverhältnis, soweit der Anbieter es kennt.
- **Kennzeichnung „KI-erzeugt“** in der Oberfläche, im Export und in der Datei, soweit zulässig (Konzept 20.7, Pflicht laut Entwickler); Wasserzeichen oder Metadaten des Anbieters nicht entfernen. Quelle zur Pflicht und Form steht im Nachtrag von `AUFTRAG_Modelle.md`, dort nachlesen.
- Kostenschätzung vorher, Kosten nachher, Summe der Sitzung sichtbar. Ohne Schlüssel oder ohne „Online erlauben“: Platz grau mit Grund (Konzept 20.2).
- Bilder bearbeiten (Bild plus Anweisung) nur, wenn der Anbieter es über dieselbe Schnittstelle erlaubt; sonst später.

### Schritt 3b: Bild bearbeiten (`P.edit`, Fundament, für das Bildstudio)
Bild plus Anweisung als Funktion in `lib/providers.js` (`P.edit`) für Google (`generateContent` mit Bild und Text, Bildausgabe), OpenRouter und OpenAI-kompatible Engines (`images/edits`, wo vorhanden; Schnittstelle gegen die Anbieterseite prüfen), mit denselben Regeln wie `P.generate` (Mauer, Kosten vorher und nachher, Kennzeichnung `ki: true`, `art: 'bearbeitet'`, Herkunft, Verweis auf das Original; `mediaCan(…, 'image_edit')` oder gleichwertig). Im Dashboard und Heinz Chat genügt zunächst: Bildmodus mit angehängtem Bild bearbeitet statt neu zu erzeugen. Das Bildstudio (`AUFTRAG_Studio.md`, Phase 3) baut darauf.

### Schritt 4: Funktionsplätze (Konzept 20.1, 20.2)
Zuordnung je Funktion mit Wunschliste und Ersatzregel, Auflösung bei jedem Start gegen die aktuelle Modellliste, Meldung bei Ersatz („Bildmodell ersetzt: A durch B“). Erst wenn Schritt 2 und 3 am Handy bestätigt sind.

### Nicht in diesem Auftrag
Bildstudio im Hub (Serien, Galerie), Einlesen-Tool, Heimserver-Engine, Sprache, Modellvergleich, Videoerzeugung (ausgeschlossen), Gesichtserkennung oder Personenbezug (nur mit ausdrücklichem Beschluss, Konzept 20.7). Reihenfolge laut 20.8.

## Zu klären (Entwickler fragen, nicht raten)
- Wo die Kostenanzeige steht (Zeile unter der Eingabe, Dashboard-Band?) und ob es eine Obergrenze je Sitzung geben soll, die den Aufruf blockiert.
- Welche Anbieter über Google und OpenRouter hinaus zuerst (Nutzerwunsch, Datenschutzstufe aus `docs/MODELLQUELLEN.md`).
- Ob bei Fotos mit erkennbaren Personen ein Warnhinweis vor dem Senden kommt (Konzept 20.7).

## Tests und Abnahme
Playwright mit simulierten Anbieterantworten (Route je Engine); Tests: Anhang verkleinert und ohne EXIF, Mauer Offline blockiert Bildaufruf, Kostenschätzung und fehlender Preis, Kennzeichnung im Export, Medien-IDs in der Unterhaltung, Modellauswahl bei angehängtem Bild; `bash tests/run_all.sh` grün. Handytest in `docs/HANDYTEST.md` (Foto anhängen und auswerten lokal und Cloud, Bild erzeugen mit Google und OpenRouter, Kostenanzeige, Export). **Echte Anbieter und echte Kosten nur am Handy mit Schlüssel des Entwicklers; nichts als am Gerät geprüft melden, was nur simuliert lief.** Am Ende `STAND.md`, `ENTWICKLUNGSVERLAUF.md`, bei neuen Fallstricken `TECHNIK.md`.
