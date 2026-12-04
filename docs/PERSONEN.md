# Personen: Geschichte, Rollen und Definition von Chat und Dashboard

Konzeptdokument des Strangs AIUIheinz-Personen (wieder aktiv seit 04.12.2026, Entwickler). **Nur Konzept, nichts davon ist gebaut.** Bedienung (Leiste, LEDs, Konfigurationen): `docs/BEDIENKONZEPT_DASHBOARD.md`. Begriffe: `docs/agent/BEGRIFFE.md`.

## 1 Die Geschichte (Entwickler, 04.12.2026)
- **Heinz und Wilson sind Jekyll und Hyde:** dasselbe Modell, zwei Gesichter. Das zeigt dem Nutzer ohne Erklärung, was eine **Person** ist (ein Text, der dem Modell mit der Anfrage mitgegeben wird) und was **Laufzeit** ist (Modell, Speicher, Kontext; bleibt gleich).
- **Heinz** (rot, „Teufelchen“): faktisch, analytisch, rau, ohne Emotionen, auch gegen Menschen („halt die Klappe, interessiert mich nicht“). Gewollt als neue Erfahrung. Startwörter „Dude,“ (EN) und „Digger,“ (DE).
- **Wilson** (grün, „Engelchen“): der imaginäre Freund, wie der Volleyball in „Cast Away“, wenn man auf einer einsamen Insel gestrandet ist. Man kann mit ihm über alles reden (Bauchschmerzen, Angst, Sorgen) und er kennt sich hervorragend mit Krisen aus: Feuer machen, Wasser finden, Verletzungen. Dahinter steht die Story der App: Autarkie, kein Netz, in der Krise denken. Hinweis: „Cast Away“ nicht in Store-Texten oder Werbung nennen (Rechte); intern als Vorbild in Ordnung.
- **Hintergrund Modelle:** Früher hatte jede Person ihr eigenes Modell (Heinz: abliteriertes Qwen 2.5 3B, Wilson und Kreativ: Gemma 2 2B, Audit und Code: Qwen 2.5 3B). Jetzt laufen alle auf Gemma 4; der Heinz-Prompt wurde für das abliterierte Qwen geschrieben.
- **Befund 04.12.2026 (Handy, E4B und E2B):** Wilson antwortet heute als harter Überlebenscoach („Hör auf mit dem Gerede, keine Zeit für Gefühle“, „Angst ist ein Luxus“). Das war nicht die Absicht und früher (Gemma 2 2B) anders. Ursache laut Prompt (`lib/personas.js`, Text aus dem früheren Modelfile `heinz-wilson`): „NEVER give … generic wellness questions“, „treat every situation as a serious, practical field emergency“. Ein stärkeres Modell nimmt den Text wörtlicher. **Wilson muss neu geschrieben werden** (Begleiter zuerst, Fachwissen für Krisen danach).
- **Startwort-Beobachtung:** Heinz antwortet auf Deutsch mal mit „Dude,“, mal mit „Digger,“. Gilt als gutes Kennzeichen dafür, worauf ein Modell anspringt; bleibt als Messpunkt in den Tests, wird nicht „repariert“.

## 2 Definition (Entwickler, 04.12.2026)
**Chat** (`chat.html`): ein sauberer Chat wie bei den großen Anbietern.
- Grundeinstellung: eine **neutrale, freundliche, beratende, kompetente Person**; sie erkennt die Absicht und passt sich ein wenig an.
- Wahlweise stehen **Heinz und Wilson** als Personen im Chat zur Verfügung („just for the fun of it“), als Wechsel zwischen Engelchen und Teufelchen.
- Der Name „Heinz“ entfällt aus dem Produktnamen des Chats: es gibt **Chat** und **Dashboard**. „Heinz“ bleibt Marke (Heinz UI) und Name der Person auf der Taste. **Die Person Heinz wird nicht umbenannt.**

**Dashboard:** die Werkbank.
- Der Nutzer erstellt **eigene Personen**: Heinz oder Wilson als Vorlage, Systemprompt ändern, neu speichern, im Chat verwenden. Damit legt er selbst fest, wie sich die Person im Chat verhält (anders als bei kommerziellen Anbietern).
- Hier lässt sich erfahren, worin sich Heinz, Wilson und die übrigen Personen unterscheiden.
- Die übrigen Personen (Audit, Code, Kreativ) dienen Tests und praktischen Aufgaben (Prosa: Kreativ, nicht Heinz oder Wilson).

**Prompt sichtbar machen:** Der Systemprompt des Chats ist heute nirgends lesbar (im Chat seit 13.11.2026 kein Feld, die Konfigurationsliste zeigt nur „kein Prompt“). Er muss zugänglich werden (lesen, im Dashboard ändern).

**Auslieferzustand:** Im Dashboard und im Chat gibt es immer den Weg zurück zum Auslieferzustand. Er besteht aus **Heinz, Wilson und der neutralen freundlichen Person** (das Dashboard hat die neutrale Person nicht, dafür Nativ, Audit, Code, Kreativ).

## 3 Heute gebaut (Code geprüft 04.12.2026, nicht am Gerät)
- Personen liegen an **zwei Stellen**: Heinz und Wilson in `lib/personas.js` (nur ein englischer Text für beide Sprachen, Ursprung: frühere Ollama-Modelfiles), Audit, Code und Kreativ in `lib/data/modes.json` (EN und DE). Das ist Geschichte, kein Entwurf.
- Der Chat antwortet nie „nativ“: ohne zugewiesene Konfiguration sendet er den Prompt der eingebauten Chat-Konfiguration, einen freundlichen Assistenten (`DEFAULT_CHAT_SYSTEM` in `lib/providers.js`, Ton 0,6/0,9/40). Er ist **keine Person** in der Leiste und nirgends lesbar. „Nativ“ (kein Prompt) ist etwas anderes.
- Eine **Konfiguration** ist eine Kopie von Prompt, Ton, Laufzeit und Modell zum Zeitpunkt des Speicherns. Ändert sich eine Person, bleiben gespeicherte Konfigurationen unverändert.
- Das Dashboard hängt beim Senden „Antworte auf Deutsch.“ an den Systemprompt. Eine gespeicherte Konfiguration enthält diesen Satz nicht, der Chat sendet ihn nicht.
- Der Chat liest genau eine Konfiguration (zugewiesene oder eingebaute) und nichts aus dem Dashboard.
- Der graue Hinweistext im Eingabefeld des Dashboards lautet „Frag Heinz …“ (`queryPh`), auch bei gewählter Person Wilson; es antwortet trotzdem die gewählte Person. Soll neutral werden.

## 4 Folgerungen für das Konzept (Vorschlag, nichts beschlossen)
1. **Eine Datenquelle für alle Personen** (inklusive der neutralen), mit EN und DE, statt zwei Stellen. Berührt das Fundament; erst nach Freigabe.
2. **Eigene Personen** als eigenes, speicherbares Objekt (Name, Prompt, Ton, Farbe), getrennt von der Konfiguration (die zusätzlich Modell und Laufzeit enthält). Die Personenwahl im Chat liest diese Liste.
3. **Personenwahl im Chat** ändert nur Prompt und Ton; das Modell bleibt das der Chat-Konfiguration. Das vermeidet die Kollision vom 13.11.2026 (ein Modell nimmt Person oder Ton nicht an), weil das Modell dasselbe bleibt. Ein freies Prompt-Feld im Chat bleibt weg.
4. **Begriffe:** „Heinz Chat“ wird zu „Chat“, „Heinz Dashboard“ zu „Dashboard“ (Hub, Handbuch, Tests, `BEGRIFFE.md`, Projektanweisung). Eigener Auftrag, berührt viele Texte.
5. **Radikalität (Entscheidung Entwickler 04.12.2026):** Heinz Ui ist seine private Spielwiese, ob es je an andere ausgeliefert wird, ist offen. Deshalb keine Grenzlinie und keine Verweise auf Beratungsstellen in den Personen; er will prüfen, wie radikal sich eine Person fahren lässt. Abmildern und Sicherheitshinweise erst, falls ein Store-Eintrag kommt.
6. **KI-Integrationen der Werkzeuge** (Frag Heinz, Filter, Studio und andere) sind neutral und auf die Aufgabe zugeschnitten (Entwickler 04.12.2026). Code geprüft: Die Personen (`HeinzPersonas`) werden nur im Dashboard verwendet; die Hilfe (`lib/hilfe/antwort.js`) hat einen eigenen Aufgabentext. Muss so bleiben.
7. **Neutrale Person nur im Chat** (Entwickler 04.12.2026): Es gibt sie im Dashboard nicht. Eine neue Person, noch zu schreiben.
8. **Eigene Personen** (z. B. „Karen“, „Betty“) neben Heinz und Wilson: Einschätzung Claude. Stark, weil Prompt als Charakter das ist, was die App von kommerziellen Anbietern unterscheidet, und weil man dabei lernt, was ein Systemprompt bewirkt. Aufwand gering (Name, Prompt, Ton, Farbe), Austausch per Datei möglich wie bei Konfigurationen. Risiko: kleine Modelle halten Rollen nur wackelig (Dude/Digger), deshalb braucht eine Person Beispieldialoge im Prompt und im Editor einen Probelauf („Testfrage senden“). Lange Prompts kosten Zeit am Handy.

## 5 Nächste Schritte (alle ohne Umbau)
1. Entwickler entscheidet die Vorschläge in Abschnitt 4.
2. Datenblatt je Person (Zweck, Ton, Grenzen, Beispiele DE und EN, Modell) und Neufassung von Wilson (Prompt nur als Vorschlag, am Gerät mit E4B und E2B erproben).
3. Testbatterie je Person (Sachfrage, Smalltalk, Gefühlssatz, Sprachwechsel, Formatvorgabe, Provokation), Nativ als Kontrolle, Bewertung durch den Entwickler.
4. Danach erst Aufträge für Fundamentänderungen.
