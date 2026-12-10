# AIUIheinz (Heinz UI)

**Your offline language model. Private, and like a Swiss army knife. / Dein Offline-Sprachmodell. Privat und wie ein Schweizer Taschenmesser.**

[English](#english) · [Deutsch](#deutsch) · [License / Lizenz](#license--lizenz)

---

## English

Hello, and thanks for stopping by.

AIUIheinz is a web app for small language models that run **on your own phone**, with no account, no subscription and no internet needed. It started on a Pixel 9 Pro (Termux) and grows into a small toolbox around the model: chat, organising your own lists and stock, converting text and tables, reading photos and PDFs, a local Wikipedia, and more.

**The idea:** most everyday questions do not need a cloud service, and most private lists do not belong in someone else's Docs or Sheets. Your data stays on the device. If you switch it on yourself ("Allow online", off by default), only small snippets go to a cloud model of your choice, never your whole database or all your chats.

### What is in here (early stage, one person, many parts still in progress)

- **Hub and Heinz Chat:** quiet chat with a local model; several personas (tone and rules per persona); English and German interface.
- **Heinz Dashboard:** all model parameters adjustable by hand, speed test, test series, saved configurations.
- **Tools** (some further along than others): Convert2 (text, tables, EPUB), docHeinz (e-book reader), WikiHeinz (local reference), Picco (send to-dos and notes over Bluetooth to a BOOX Picco e-ink reader), INCIheinz (stock keeping), image studio, backup, and more. The model only translates or classifies; the code counts and calculates.
- **Engines:** LiteRT-LM with Gemma 4 is the default; Ollama is optional. Online providers are optional and off by default.

Everything is plain HTML and JavaScript without a build step; a small Python server (standard library only) serves the pages on `localhost:3000`.

### Honest status

This is work in progress. Most checks so far run in simulated tests (Playwright with a fake model server); real models were tried only on one phone. Expect rough edges. Feedback, ideas and bug reports are welcome: please open an issue or a discussion.

### Try it (Termux on Android)

    pkg install -y git python
    git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz
    cd ~/AIUIheinz && bash start.sh      # then open http://localhost:3000

You need a model engine such as LiteRT-LM (`litert-lm`, model `gemma4-e4b`) or Ollama. The setup assistant under `tools/setup/` walks through it step by step with copyable commands. Update with `git pull`. Install as an app via the browser menu "Add to home screen".

### Tests

    pip install playwright && playwright install chromium
    bash tests/run_all.sh

### Documentation

German, in `docs/`: `docs/KONZEPT.md` (target picture and decisions), `docs/DESIGN.md`, `docs/OLLAMA_UND_MODELLE.md`, `docs/LOKALE_MODELLE.md`, `docs/SCHNITTSTELLEN.md`. Working files of the development process: `docs/agent/` (start with `STAND.md`).

### Built by

PythonHeinz, with Claude (Anthropic) as coding assistant.

---

## Deutsch

Hallo und danke fürs Vorbeischauen.

AIUIheinz ist eine Web-App für kleine Sprachmodelle, die **auf deinem eigenen Handy** laufen: ohne Konto, ohne Abo, ohne Internet. Angefangen hat es auf dem Pixel 9 Pro (Termux). Daraus wird ein kleiner Werkzeugkasten rund um das Modell: Chat, eigene Listen und Bestände ordnen, Text und Tabellen umwandeln, Fotos und PDFs einlesen, eine lokale Wikipedia und mehr.

**Die Idee:** Die meisten Alltagsfragen brauchen keinen Cloud-Dienst, und die meisten privaten Listen gehören nicht in fremde Docs und Sheets. Deine Daten bleiben auf dem Gerät. Wenn du es selbst einschaltest („Online erlauben“, Standard aus), gehen nur kleine Datenpakete an ein Cloud-Modell deiner Wahl, nie die ganze Datenbank und nie alle Unterhaltungen.

### Was drin ist (früher Stand, eine Person, vieles noch in Arbeit)

- **Hub und Heinz Chat:** ruhiger Chat mit einem lokalen Modell; mehrere Personen (Ton und Regeln je Person); Oberfläche Englisch, Deutsch per Umschalter.
- **Heinz Dashboard:** alle Modellparameter von Hand einstellbar, Tempo-Test, Testreihen, gespeicherte Konfigurationen.
- **Werkzeuge** (unterschiedlich weit): Convert2 (Text, Tabellen, EPUB), docHeinz (E-Book-Leser), WikiHeinz (lokales Nachschlagewerk), Picco (To-dos und Notizen per Bluetooth an einen BOOX Picco E-Ink-Reader senden), INCIheinz (Bestandsverwaltung), Bildstudio, Sicherung und mehr. Das Modell übersetzt oder klassifiziert nur; Zählen und Rechnen macht der Code.
- **Engines:** LiteRT-LM mit Gemma 4 ist der Standard, Ollama ist optional. Online-Anbieter sind optional und standardmäßig aus.

Alles ist reines HTML und JavaScript ohne Build-Schritt; ein kleiner Python-Server (nur Standardbibliothek) liefert die Seiten unter `localhost:3000` aus.

### Ehrlicher Stand

Das Projekt ist in Arbeit. Die meisten Prüfungen laufen bisher in simulierten Tests (Playwright mit einem Schein-Modellserver); echte Modelle wurden nur auf einem Handy ausprobiert. Es gibt noch Ecken und Kanten. Rückmeldungen, Ideen und Fehlerberichte sind willkommen: bitte ein Issue oder eine Discussion eröffnen.

### Ausprobieren (Termux auf Android)

    pkg install -y git python
    git clone https://github.com/PythonHeinz/AIUIheinz.git ~/AIUIheinz
    cd ~/AIUIheinz && bash start.sh      # dann http://localhost:3000 öffnen

Dazu brauchst du eine Modell-Engine, zum Beispiel LiteRT-LM (`litert-lm`, Modell `gemma4-e4b`) oder Ollama. Der Einrichtungsassistent unter `tools/setup/` führt Schritt für Schritt mit kopierbaren Befehlen. Aktualisieren mit `git pull`. Als App installieren über das Browsermenü „Zum Startbildschirm hinzufügen“.

### Tests

    pip install playwright && playwright install chromium
    bash tests/run_all.sh

### Dokumentation

In `docs/`: `docs/KONZEPT.md` (Zielbild und Beschlüsse), `docs/DESIGN.md`, `docs/OLLAMA_UND_MODELLE.md`, `docs/LOKALE_MODELLE.md`, `docs/SCHNITTSTELLEN.md`. Arbeitsdateien des Entwicklungsprozesses: `docs/agent/` (Einstieg: `STAND.md`). Anleitungen für Nutzer: `docs/benutzer/`.

### Gebaut von

PythonHeinz, mit Claude (Anthropic) als Programmierassistent.

---

## License / Lizenz

**English:** Source-available under the [PolyForm Noncommercial License 1.0.0](LICENSE). You may read, try, change and share the code for any noncommercial purpose (private use, learning, research, hobby projects, charities). Commercial use, for example publishing it as an app in a store, needs my written permission. This is not an OSI "open source" license. Names and icons are not licensed; third-party parts keep their own licenses, see [NOTICE](NOTICE).

**Deutsch:** Quelltext einsehbar unter der [PolyForm Noncommercial License 1.0.0](LICENSE). Du darfst den Code für jeden nichtkommerziellen Zweck lesen, ausprobieren, ändern und weitergeben (privat, zum Lernen, für Forschung, Hobbyprojekte, gemeinnützige Zwecke). Kommerzielle Nutzung, etwa als App im Store, braucht meine schriftliche Erlaubnis. Das ist keine „Open Source“-Lizenz im Sinne der OSI. Namen und Icons sind nicht lizenziert; Fremdteile behalten ihre eigenen Lizenzen, siehe [NOTICE](NOTICE).

Copyright 2026 PythonHeinz
