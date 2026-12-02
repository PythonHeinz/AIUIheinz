# pdf.js (PDF-Leser für die Einbettung)

- Projekt: pdf.js (Mozilla), Paket `pdfjs-dist`, Version **6.5.438**, Lizenz **Apache-2.0** (`LICENSE` in diesem Ordner).
- Dateien: `pdf.min.mjs`, `pdf.worker.min.mjs` unverändert aus `build/` des Pakets (nicht neu gebaut, kein Build im Projekt).
- Verwendung: nur `lib/embed/pdf.js`, erst beim ersten Lesen einer PDF-Datei. Läuft lokal, ohne Netz.
- Nicht enthalten: Zeichentabellen (`cmaps`), Standardschriften, `wasm`. Reicht für normale Textbücher; Seiten ohne Text (Scans) meldet `liesPdf()` als `ohneText`, sie kommen später über das Foto-Lesen.
- Aktualisieren: neues Paket laden (`npm pack pdfjs-dist`), die zwei Dateien und `LICENSE` ersetzen, Version oben ändern, `bash tests/run_all.sh`.
