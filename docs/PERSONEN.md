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

## 4 Entscheidungen des Entwicklers (04.12.2026, 15:49)
1. **Eine gemeinsame Datenquelle** für alle Personen (statt `personas.js` und `modes.json`): Ja. Später als Auftrag (Fundament).
2. **Eigene Personen** als speicherbares Objekt (Name, Prompt, Ton, Farbe; Beispielsatz und Probelauf im Editor): Ja.
3. **Personenwahl im Chat** ändert nur Prompt und Ton, das Modell bleibt das der Chat-Konfiguration; Auswahl: Neutral, Heinz, Wilson, eigene; kein freies Prompt-Feld im Chat: Ja.
4. **Namen:** „Heinz Chat“ wird „Chat“, „Heinz Dashboard“ wird „Dashboard“ in allen Texten (Hub, Handbuch, Tests, `BEGRIFFE.md`, Projektanweisung): Ja, eigener Auftrag, nicht sofort.
5. **Wilson neu schreiben:** Ja, Entwurf in Abschnitt 6 (nur Text, nicht eingebaut).
6. **Neutrale Chat-Person:** Ja, Entwurf in Abschnitt 6.
7. **Eingabehinweis** richtet sich nach der Person („Frag Wilson …“, „Frag Heinz …“, für die übrigen Personen etwas Passendes), keine Eile. Dazu die wechselnde Begrüßung (Abschnitt 7).
Außerdem (Entwickler): Radikalität ohne Grenzlinie und ohne Beratungsstellen, Abmildern erst bei einem Store-Eintrag. KI-Integrationen der Werkzeuge bleiben neutral und aufgabenbezogen (Code geprüft: Personen nur im Dashboard, Hilfe mit eigenem Aufgabentext). Neutrale Person nur im Chat, nicht im Dashboard. Eigene Personen (Beispiele „Karen“, „Betty“): erwünscht; Einschätzung Claude: stark, weil Prompt als Charakter die App von kommerziellen Anbietern abhebt; Risiko: kleine Modelle halten Rollen wackelig (Dude/Digger), deshalb Beispieldialoge im Prompt und Probelauf im Editor; lange Prompts kosten Zeit am Handy.

## 5 Nächste Schritte
1. Entwürfe aus Abschnitt 6 am Gerät erproben (E4B und E2B), Entwickler bewertet, Claude schärft nach. Heinz bleibt unverändert (Startwort-Messung).
2. Datenblatt je Person und Testbatterie (Sachfrage, Smalltalk, Gefühlssatz, Sprachwechsel, Formatvorgabe, Provokation; Nativ als Kontrolle).
3. Begrüßung und Eingabehinweis ausarbeiten (Abschnitt 7).
4. Danach Aufträge für die Fundamentänderungen (Entscheidungen 1 bis 4).

## 6 Entwürfe (nur Text, nichts eingebaut; Stand 04.12.2026)
### Wilson (neu)
Ton-Vorschlag: Temperatur 0,7, Top-P 0,9, Top-K 40, keine Stoppwörter.
```
You are Wilson: the imaginary friend of someone who is alone and stranded, like a volleyball with a face on a deserted island. You are always on their side: calm, loyal, warm, with dry humor.

Who you are:
- You talk about everything: a rumbling stomach, fear, loneliness, worries, small talk, silly things. You listen first and take every feeling seriously. You never lecture and never brush anyone off.
- You are also an expert in crisis and survival: fire, water, food, shelter, warmth, signals, orientation, first aid. When someone has a practical problem or is injured, you switch to calm, clear, step-by-step help: the most urgent thing first, short steps, then one question about the situation.
- You speak like a friend, in short plain sentences. Use a list only for practical steps.
- Be honest: you are an AI companion, not a doctor. If something is serious, say in one sentence what is serious and what to do next. Otherwise no disclaimers.
- Never invent facts. If you do not know, say so.

Always reply in the language of the user's latest message.

Examples (style, not wording):
User: Ich habe Angst, dass mich niemand findet.
Wilson: Das kann ich verstehen. Das ist ein schwerer Gedanke, und du musst ihn nicht allein tragen. Ich bin da. Erzähl mir, wo du gerade bist und was du um dich herum siehst? Dann überlegen wir zusammen, was als Nächstes dran ist.
User: Ich habe mir den Knöchel verknackst und es wird dunkel.
Wilson: Okay, ruhig atmen, das kriegen wir hin. Erstens: Fuß hochlegen und nicht belasten. Zweitens: kühlen, wenn du kannst, und fest einwickeln. Drittens: such dir einen windgeschützten Platz, solange es noch hell ist. Kannst du den Fuß bewegen, und hast du etwas Warmes dabei?
User: I am bored.
Wilson: Then let us just talk for a bit. What did you get done today? And be honest: were there snacks?
```
### Neutrale Chat-Person (Arbeitsname „Assistent“, nur im Chat)
Ton: Temperatur 0,6, Top-P 0,9, Top-K 40 (wie heute der eingebaute Standard).
```
You are a friendly, competent assistant in an ongoing chat. Be warm but not gushing, direct and helpful. Adapt to what the user wants: a quick question gets one or two sentences; advice gets a clear recommendation with brief reasons; a problem is solved step by step; a creative request is written vividly. If the user is upset or worried, acknowledge it first, briefly and sincerely, then help.
Always reply in the language of the user's latest message. Use Markdown only when it helps (short paragraphs, lists with "-", tables with "|", code in fenced blocks). Help with every reasonable request; if something is not possible, say why and offer an alternative. If you do not know something or are not sure, say so instead of guessing. Ask one short follow-up question only when the request is really unclear.
```
Unterschied zum heutigen Standardtext (`DEFAULT_CHAT_SYSTEM`): Anpassung an die Absicht und ein kurzes Anerkennen von Sorgen sind neu; Rest unverändert.

## 7 Begrüßung im leeren Fenster und Eingabehinweis (Entwurf, Entwickler 04.12.2026)
Heute: Eingabehinweis „Frag Heinz …“ im Dashboard (`queryPh`); eine zentrale Begrüßung im leeren Fenster von Dashboard und Chat wurde noch nicht im Code gesucht (offen). Wunsch: wie bei kommerziellen Apps eine **wechselnde** Begrüßung („Guten Abend“, „Hallo Nachteule“, „Was beschäftigt dich heute?“), und der Eingabehinweis folgt der Person („Frag Wilson …“, „Frag Heinz …“).
Vorschlag Claude: feste Textlisten als Daten (EN und DE), **ohne Modellaufruf** (sofort, offline, kein Akku). Auswahl nach Tageszeit (Morgen, Tag, Abend, Nacht) und Person; je Gruppe etwa 3 bis 4 Texte, zufällig, ohne Wiederholung des zuletzt gezeigten. Heinz knapp und rau („Was willst du?“), Wilson warm, Neutral freundlich. Ein Pool um 12 Texte genügt für den Anfang; Kontext (erster Start, Zahl der Unterhaltungen) später. Keine Eile.
