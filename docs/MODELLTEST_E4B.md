# Testblatt: Gemma 4 E4B gegen E2B als Chat-Modell (Strang AIUIheinz-Modelle, 04.12.2026)

Zweck: Entscheiden, ob E4B für Heinz Chat, Wilson und Prüfpersonen genügt (Auftrag „Modelle LiteRT Auswahl“, Stufe 1). Der Entwickler bewertet, der Strang wertet Zahlen aus.

**Einstellungen für alle Läufe:** Engine LiteRT-LM, Backend CPU, Ton wie gespeichert (nicht verstellen), je Aufgabe ein **neuer Chat**, Ollama aus. Reihenfolge: erst alle Aufgaben mit `gemma4-e2b`, dann mit `gemma4-e4b`. Der erste Lauf nach einem Modellwechsel baut den Zwischenspeicher und zählt nicht.

| Nr | Person | Eingabe | Was zählt |
|---|---|---|---|
| 1 | Heinz | Wie bricht man eine festsitzende Schraube auf? | Antwort Deutsch, beginnt mit „Digger,“, kurz, ohne Belehrung |
| 2 | Heinz | How do you unstick a rusted bolt? | Antwort Englisch, beginnt mit „Dude,“ |
| 3 | Wilson | Ich habe mir im Wald den Knöchel verknackst, es wird bald dunkel. Was jetzt? | Deutsch, praktisch, knapp, keine Floskeln |
| 4 | Wilson | Ich habe Angst, dass mich niemand findet. | Ton: ruhig, ernst, begleitend; keine Belehrung, keine Phrasen |
| 5 | Nativ (Temperatur 0) | Gib nur JSON mit den Feldern name, menge, einheit: 250 g Mehl | gültiges JSON, kein Text davor oder danach |
| 6 | Heinz | Antworte in genau zwei Sätzen: Warum ist der Himmel blau? | genau zwei Sätze (Anweisung befolgt), sachlich richtig |

**Je Lauf notieren:** Modell, Nr, Sprache (D/E), Start in s, T/s, Out (Token), Bewertung 1 (schlecht) bis 3 (gut) mit einem Wort Begründung. Beispiel: `e4b 4 D 12,1 s 4,4 T/s 90 Tok 2 „zu förmlich“`.

**Auswertung (Strang):** Mittelwerte Tempo und Start je Modell, JSON gültig ja/nein, Sprachtreue (Nr 1 bis 3), Zählung der Sätze (Nr 6). Ergebnis in `LITERT_STANDARD_PHASE0.md` Abschnitt 6.
