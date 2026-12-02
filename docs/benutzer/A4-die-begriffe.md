---
id: A4
typ: referenz
titel_de: Die Begriffe
titel_en: The terms
stand: 2026-11-30 (Version 1.0)
status: beta
pfad: Heinz Dashboard › Chatmenü
voraussetzungen: [A2]
tags: [begriffe, glossar]
---

# Die Begriffe

Die Wörter, die du in der App und im Handbuch triffst. Das vollständige Glossar folgt als D9.

## Seiten und Orte

| Begriff | Bedeutung |
|---|---|
| **Hub** | Startseite der App mit den Reitern Chat, Werkzeuge und Einrichten. |
| **Heinz Chat** | Die ruhige Seite zum Chatten. |
| **Heinz Dashboard** | Die Werkbank zum Einstellen und Ausprobieren. |
| **Chatmenü** | Das Menü des Dashboards (Blatt mit Unterseiten). |
| **Unterhaltung** | Ein gespeicherter Gesprächsverlauf in der App. |

## Modell und Engine

| Begriff | Bedeutung |
|---|---|
| **Engine** | Das Programm, das das Modell rechnet: Ollama, LiteRT-LM oder eine Online-Engine. |
| **Modell** | Die Datei, die eine Engine lädt, zum Beispiel `qwen2.5:3b`. |
| **Token** | Ein Textstück, mit dem das Modell rechnet: grob ein kurzes Wort oder eine Silbe. „Token pro Sekunde“ misst, wie schnell geantwortet wird. |

## Was du einstellst

| Begriff | Bedeutung |
|---|---|
| **Person** | Eine Voreinstellung für Prompt und Ton: Nativ, Heinz, Wilson, Audit, Code, Kreativ. **Nativ** heißt: keine Person, es gelten die Werte des Modells. Start ist immer Heinz. |
| **Prompt** | Der Systemtext, der dem Modell sagt, wie es sich verhalten soll. Im Dashboard im Reiter „Prompt“ bearbeitbar. |
| **Ton** | Temperatur, Top-P und Top-K: wie vorhersehbar oder frei das Modell formuliert. Im Reiter „Ton“. |
| **Laufzeit** | Kontextfenster und Threads. Gilt für jede Person; ein Personenwechsel ändert sie nie. |
| **Kontextfenster** | Wie viel Text das Modell auf einmal behält. |
| **Threads** | Wie viele Rechenkerne des Handys die Engine nutzt. Am Pixel 9 Pro sind meist 2 am besten; der Tempo-Test ermittelt den Wert je Modell. |
| **Quelltext** | Das Zusatzfeld über dem Eingabefeld, in das du Text legst, auf den sich die Frage bezieht (die Person „Audit“ braucht ihn). |

## Speichern und Zuweisen

| Begriff | Bedeutung |
|---|---|
| **Konfiguration** | Ein benannter, gespeicherter Satz aus Engine, Modell, Person, Prompt, Ton und Laufzeit. |
| **Zuordnung** | Verbindet ein **Modell** mit einer Konfiguration: Das Modell lädt dann immer damit. |
| **Zuweisung** | Legt fest, welche Konfiguration der **Heinz Chat** benutzt („Im Heinz Chat verwenden“). |
| **Standardkonfiguration** | Die fest eingebaute Konfiguration des Heinz Chat, wenn keine zugewiesen ist. Nicht löschbar. |
| **Letzter Stand** | Der zuletzt geänderte Prompt und Ton einer Person für ein Modell. Die App legt ihn selbst ab; „Letzten Stand laden“ holt ihn zurück. |
| **LED** | Orange Punkt: Dieser Wert weicht von der Vorgabe ab. |
| **Jetzt parametrieren** | Knopf an einer Konfiguration im Hub: öffnet das Dashboard mit genau dieser Konfiguration. |

## Auch gesucht als

Glossar, Wörterbuch, Fachwörter, Strang, Unterhaltung, Engine, Modell

## Typische Fragen

- Was ist eine Unterhaltung?
- Was ist der Unterschied zwischen Engine und Modell?
- Was ist das Heinz Dashboard?
- Was bedeutet Konfiguration in Heinz UI?

## Stand und Status

Begriffe aus der Begriffsliste des Projekts (Stand 13.11.2026). Die Bedeutung der Knöpfe stimmt mit dem Bedienkonzept überein; die Namen im Dashboard-Menü ändern sich gelegentlich und sind vor Veröffentlichung gegen die App abzugleichen (zu prüfen).
