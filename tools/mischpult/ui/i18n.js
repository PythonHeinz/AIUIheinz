/* tools/mischpult/ui/i18n.js – Texte EN und DE. */
import { H } from './base.js';

export const D = {
    en: {
        sub: 'mixing desk', textPh: 'Paste or type your text …', ziel: 'Goal', z_straffen: 'Tighten', z_schaerfen: 'Sharpen', z_neutralisieren: 'Neutralise', z_laien: 'For lay readers',
        hFader: 'Faders', f_skeptiker: 'Sceptic', f_kuerzer: 'Shorter', f_stilist: 'Stylist', f_fakten: 'Facts', f_praezise: 'Precise',
        hFeld: 'Field', fein: 'Fine tuning', achseX: 'Focus ↔ spread', achseY: 'Factual ↔ pointed', xyL: 'Focus', xyR: 'Spread', xyT: 'Pointed', xyB: 'Factual', xyAria: 'Focus to spread, factual to pointed',
        sperreX: 'Focus ↔ spread is fixed: this model or configuration does not take Top-P.', sperreY: 'Factual ↔ pointed is fixed: this model does not take a temperature.',
        hModell: 'Model', anbieter: 'Engine or configuration', modell: 'Model', konfig: 'Configuration: {n}', online: '“Allow online” (whole app)',
        offline: '“Allow online” is off. Switch it on or choose an engine on the device.', keinKey: 'No API key for this engine. Enter it in the Heinz Dashboard.', liste: 'Model list not loaded: {e}', keineModelle: 'No model found for this engine.', geht: 'Your text goes to the engine online.',
        los: 'Mix', stopp: 'Stop', leer: 'Enter a text first.', waehlen: 'Choose a model first.', laeuft: 'The model is writing …', abbruch: 'Stopped.', fehler: 'Not done: {e}', nichts: 'The model returned no text.',
        zaehler: '{n} changes', zaehler1: '1 change', ohneDiff: 'Result (too long to compare)', ergebnisH: 'Result', diffan: 'Show changes', kopieren: 'Copy', kopiert: 'Copied.', kopierFehler: 'Copying is not possible here.', export: 'Save .md', postfach: 'To mailbox',
        gelegt: 'In the mailbox. WikiHeinz asks before it takes it over.', voll: 'The mailbox is full. Empty it in WikiHeinz first.', zulang: 'Too long for the mailbox.', postFehler: 'Not put into the mailbox.', titel: 'Mixing desk: {z}',
        hPresets: 'Presets', presetName: 'Name of the preset', speichern: 'Save', keinPreset: 'No presets yet.', loeschen: 'Delete', hVerlauf: 'History', keinVerlauf: 'Nothing mixed yet.',
    },
    de: {
        sub: 'Mischpult', textPh: 'Text einfügen oder tippen …', ziel: 'Ziel', z_straffen: 'Straffen', z_schaerfen: 'Schärfen', z_neutralisieren: 'Neutralisieren', z_laien: 'Für Laien',
        hFader: 'Fader', f_skeptiker: 'Skeptiker', f_kuerzer: 'Kürzer', f_stilist: 'Stilist', f_fakten: 'Fakten', f_praezise: 'Präzise',
        hFeld: 'Feld', fein: 'Feinjustierung', achseX: 'Fokus ↔ Streuung', achseY: 'Sachlich ↔ pointiert', xyL: 'Fokus', xyR: 'Streuung', xyT: 'Pointiert', xyB: 'Sachlich', xyAria: 'Fokus bis Streuung, sachlich bis pointiert',
        sperreX: 'Fokus ↔ Streuung steht fest: dieses Modell oder diese Konfiguration nimmt kein Top-P an.', sperreY: 'Sachlich ↔ pointiert steht fest: dieses Modell nimmt keine Temperatur an.',
        hModell: 'Modell', anbieter: 'Engine oder Konfiguration', modell: 'Modell', konfig: 'Konfiguration: {n}', online: '„Online erlauben“ (ganze App)',
        offline: '„Online erlauben“ ist aus. Schalte es ein oder wähle eine Engine auf dem Gerät.', keinKey: 'Für diese Engine fehlt der API-Schlüssel. Trage ihn im Heinz Dashboard ein.', liste: 'Modellliste nicht geladen: {e}', keineModelle: 'Kein Modell bei dieser Engine gefunden.', geht: 'Dein Text geht an die Engine im Netz.',
        los: 'Mischen', stopp: 'Stopp', leer: 'Erst einen Text eingeben.', waehlen: 'Erst ein Modell wählen.', laeuft: 'Das Modell schreibt …', abbruch: 'Gestoppt.', fehler: 'Nicht erledigt: {e}', nichts: 'Das Modell hat keinen Text geliefert.',
        zaehler: '{n} Änderungen', zaehler1: '1 Änderung', ohneDiff: 'Ergebnis (zu lang zum Vergleichen)', ergebnisH: 'Ergebnis', diffan: 'Änderungen zeigen', kopieren: 'Kopieren', kopiert: 'Kopiert.', kopierFehler: 'Kopieren geht hier nicht.', export: '.md speichern', postfach: 'Ins Postfach',
        gelegt: 'Liegt im Postfach. WikiHeinz fragt, bevor es den Text übernimmt.', voll: 'Das Postfach ist voll. Erst in WikiHeinz leeren.', zulang: 'Zu lang fürs Postfach.', postFehler: 'Nicht ins Postfach gelegt.', titel: 'Mischpult: {z}',
        hPresets: 'Voreinstellungen', presetName: 'Name der Voreinstellung', speichern: 'Speichern', keinPreset: 'Noch keine Voreinstellungen.', loeschen: 'Löschen', hVerlauf: 'Verlauf', keinVerlauf: 'Noch nichts gemischt.',
    },
};
export const t = (k, v) => H.t(D, k, v);
