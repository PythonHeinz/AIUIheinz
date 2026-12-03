# Bildstudio: gesammelte Wünsche und Stand (Strang AIUIheinz-Studio, 03.12.2026)

Zusammengestellt aus `AUFTRAG_Studio.md` (Root-Strang, 30.11.2026), den Beschlüssen vom 03.12.2026 und den Wünschen im Strang Studio. Status: gebaut (nur simuliert getestet, außer wo „am Pixel bestätigt“), offen, gestrichen.

| Wunsch | Stand |
|---|---|
| Fotos aus der Galerie öffnen, bearbeiten, exportieren (Ablauf A) | gebaut, am Pixel bestätigt (03.12.) |
| Bild gleich mit KI erzeugen und weiterbearbeiten (Ablauf B) | gebaut 03.12. (Blatt „KI“), nur simuliert getestet, Handytest ST2 offen |
| Aussehen wie Heinz Chat/Dashboard, viel Schwarz, großes Bild mit Beschneidungsrahmen, unten Werkzeuge | gebaut, bestätigt |
| Zuschneiden mit Seitenverhältnissen | gebaut, bestätigt |
| Vektorformen (Rechteck, Ellipse, Linie, Pfeil), Text, Stift, Markierstift | gebaut, bestätigt |
| Einen Schritt zurück (Rückgängig/Wiederholen), Elementliste | gebaut, bestätigt |
| Farbe: Helligkeit, Kontrast, Sättigung, Wärme (Weißabgleich) | gebaut 03.12. (Werkzeug „Anpassen“), Handytest offen |
| Drehen, Spiegeln | gebaut 03.12. (im Zuschneiden-Werkzeug), Handytest ST4 offen; Skalieren steckt im Export (Größe) |
| Export: Format, Qualität, Größe (Original, lange Seite, Prozent), Dateiname, Ergebnis in die Bibliothek | gebaut, bestätigt |
| Farbprofil (sRGB, Display P3) nur anzeigen und beim Export benennen | Anzeige gebaut 03.12. (Export-Blatt); beim Export benennen offen |
| Stapel-Export als ZIP (eigene Kopie des Zip-Schreibers in `tools/studio/mod/`) | gebaut 03.12. (Auswahl mit allen Änderungen), Handytest ST4 offen |
| Metadaten (EXIF/IPTC/XMP) lesen, Ortsdaten markieren, entfernen, einzelne Felder ändern, Export JSON/CSV | lesen, Ortsdaten markieren, Export JSON/CSV gebaut 03.12. (nur EXIF aus JPEG, Profil aus JPEG/PNG/WebP); Felder ändern/behalten beim JPEG-Export gebaut 03.12. (EXIF: Texte, Zeit, Ort auf Wunsch); IPTC/XMP und ZIP-Metadaten offen |
| Formate HEIC, TIFF, RAW (DNG …) über lokale Dekoder | offen, erst nach der Formatprobe am Pixel |
| Eigene Datenbank `heinz_studio`; Bilder aus dem Chat nur als Kopie | gebaut |
| KI über Stapel eigener Fotos: beschreiben, Schlagwörter, klassifizieren, Text lesen, zählen; Ergebnis als Tabelle (CSV/JSON/Markdown); lokal zuerst, Cloud zuschaltbar; Kostenvorschau; Abbrechen und Fortsetzen | gebaut 03.12. (beschreiben, Schlagwörter, einordnen, Text lesen, zählen; lokal und Cloud, Pause/Fortsetzen, CSV/JSON/Markdown), nur simuliert getestet, Handytest ST3 offen |
| Metadaten mit KI (Titel, Schlagwörter, nach Ort und Datum gruppieren; Zählen und Gruppieren macht der Code) | offen |
| Erzeugen und Bearbeiten mit KI (Bild plus Anweisung, nur Google; Format und Auflösung, Varianten, Wiederholen, Referenzbild, Vergleich, Verlauf, Galerie) | Erzeugen, Ändern (nur Google), Format, Auflösung, Anzahl gebaut 03.12.; Referenzbild, Vergleich, Verlauf offen |
| Kosten je Lauf und Projekt sichtbar; Grenze je Lauf Standard 5 USD, blockierend, einstellbar | gebaut 03.12. (Grenze blockiert; Summe je Projekt offen) |
| Freistellen („alle Autos freigestellt“): zuerst Cloud, später Forschung zu lokalen Bildmodellen | Vorgabe im KI-Blatt gebaut 03.12. (Google, weißer Hintergrund); über einen Stapel und lokale Modelle offen |
| Beschreibung der KI als Prompt für die KI (Objekte ersetzen, entfernen, freistellen) | offen, als einzelne KI-Funktion statt Rezept |
| Rezepte (Workflows auf einen Knopf) | gestrichen (Entwickler 03.12.) |
| Kennzeichnung „KI-erzeugt · Modell“, Anbieter-Metadaten bleiben; Originale unverändert | gilt für die KI-Etappe |
| Keine Personenerkennung; Ablehnungen von Anbietern werden gemeldet, nicht umgangen; Gesichtstausch war nur ein Beispiel, kein Auftrag | gilt |
