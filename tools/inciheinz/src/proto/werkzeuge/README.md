# Werkzeuge des Strangs INCIheinz-Fundament

Nur Messen und Vergleichen, ändern nichts an der App. Aufruf immer aus dem Repo-Stamm, mit `python3 -I`.

| Datei | Zweck |
|---|---|
| `inventur.py` | Misst Funktionsketten (mehrfach deklariert/umhüllt), globale `let`/`var` und ihre Schreiber, Handlernamen im HTML, Funktionsnamen der Tests. `--json datei` speichert, `--vergleich basis.json` zeigt die Änderung gegen eine Basis. |
| `basis_2026-11-30.json` | Messwerte des eingefrorenen Stands (vor dem Umbau). |
| `regression.py` | Führt `src/tests/t83…` parallel aus (nach `src/build.sh`), meldet Exit-Code, `bad`, `FEHLER`, Seitenfehler. Mit `--vergleich golden_2026-11-30` zusätzlich jede Abweichung der Ausgabe vom Ausgangsstand. |
| `golden_2026-11-30/` | Ausgaben aller 54 Tests des Ausgangsstands (Zufalls-Ids in t89 und t90 werden beim Vergleich maskiert). |

**Grenzen:** Beides sind Heuristiken (Textsuche). Von 54 Tests geben nur 9 `ok N bad M` aus, die übrigen drucken Werte; für sie ist der Vergleich mit `golden_` die eigentliche Prüfung. Eine Abweichung ist nicht automatisch ein Fehler (neue Funktion, geänderter Wert), muss aber erklärt werden. Die Messzahlen der Inventur (`FUNDAMENT_INVENTUR.md`) sind niedriger als die des Skripts, weil das Skript auch Namen aus der Vorlage `tpl5_pre6.html` mitzählt (Skript: 108 Namen, 18 mehrfach deklariert, 93 umhüllt, 156 Umhüllungen).

**Ablauf je Umbauschritt:** `bash src/build.sh` → `python3 -I src/proto/werkzeuge/regression.py --vergleich src/proto/werkzeuge/golden_2026-11-30` → `python3 -I src/proto/werkzeuge/inventur.py --vergleich src/proto/werkzeuge/basis_2026-11-30.json`. Danach `git checkout wissen/app-landkarte.md`, falls der Build sie verändert hat.


**Nach 3c-1 (01.12.2026):** `inventur.py` liest die Dateiliste aus `js_reihenfolge.txt` und die Vorlage `tpl7_quelle.html`; die Quellen enthalten jetzt die früheren 118 Textersetzungen, deshalb weichen die Zahlen leicht von `basis_2026-11-30.json` ab. Neue Basis: `basis_2026-12-01_nach-3c1.json`. `regression.py` maskiert Datum/Build-Kennung (t110, t113, t122, t136). `quelle_festschreiben.py` ist das historische Einmalwerkzeug.
| `importgraph.py`, `namensgraph.js` | Importgraph auf Datei- und Namensebene (Entflechtung Schritt 1); Ergebnis in `docs/inciheinz/ENTFLECHTUNG_INVENTUR.md` |
