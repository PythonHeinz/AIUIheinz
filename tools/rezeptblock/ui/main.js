/* tools/rezeptblock/ui/main.js – Seite Rezeptblock (Auftrag docs/agent/AUFTRAG_Rezeptblock.md, Schritt 1: Foto, Einlesen, Prüfen, Speichern; Schritt 2: Suche, Leseansicht, Ordner, Export).
 * Nichts geht ohne „Online erlauben“ und ohne Tipp auf „Einlesen“ nach außen; nichts wird ohne „Speichern“ abgelegt. */
import { HeinzProviders as P, HeinzCaps } from '../../../lib/providers.js';
import { HeinzStore } from '../../../lib/store.js';
import { verkleinern } from '../../../lib/shared/bild.js';
import { preisFuer, schaetzeLesen, kostenNachher, formatUsd } from '../../../lib/shared/kosten.js';
import * as DB from '../mod/db.js';
import * as L from '../mod/lesen.js';
import * as SU from '../mod/suche.js';
import * as A from '../mod/austausch.js';
import * as M from '../mod/menge.js';
import * as T from '../mod/teilen.js';

const H = window.Heinz;
const D = {
    en: {
        teilen: 'Split into {n} notes', geteilt: '{n} notes saved.', eigene: 'Save as its own note', ausgelagert: '“{n}” is now its own note.', gemerkt: 'Not saved yet: kept as draft.', griff: 'Drag to move', weniger: 'Less', mehrMenge: 'More', hNeuerOrdner: 'New folder', anlegen: 'Create', unterordner: 'Subfolder with “/”, e.g. Sonja/Soaps.', hOrdner: 'Your folders', keineOrdner: 'No folders yet.', zielTipp: 'Tick notes, then tap the target folder:', inOrdner: 'Move to folder …', neuerOrdner: 'New folder …', angelegt: 'Folder “{n}” created.', aufloesen: 'Dissolve folder', aufgeloest: 'Folder dissolved, notes kept.', keineEinheit: 'No unit', andereEinheit: 'Other unit', schnell: 'Quick capture', schnellTipp: 'Each photo goes to the provider at once and is saved as “unchecked”.', jetzt: 'Read now', inSchlange: '{n} waiting', liest: '{n} waiting · reading …', keinNetz: 'No network. Reading starts when you are online.', keinModell: 'No model chosen yet: ⋯ › “Read by hand” once.', wartetBild: 'Photo from {d}', wartetText: 'Text from {d}', vonHand: 'Read by hand', fertigUngeprueft: '“{n}” saved (unchecked).', ungeprueft: 'unchecked', nurUngeprueft: 'Unchecked ({n})', alleZeigen: 'Show all', alsGeprueft: 'Mark as checked', wartetLokal: 'The local model is busy with the queue. Try again in a moment.', anbieterText: 'Provider', textLink: 'Text or link', hText: 'Text or link', einfuegen: 'Paste clipboard', holen: 'Fetch page', textTipp: 'Paste text or a web address. A fetched page appears here first; delete what does not belong.', gliedern: 'Sort', textGeht: 'The text goes to the provider.', holt: 'Fetching page …', geholt: 'Page fetched. Shorten if needed, then “Sort”.', holFehler: 'Page not fetched: {m}', holLeer: 'No text found on this page (login, paywall or menus only). Copy the text and paste it here.', ablage: 'No access to the clipboard. Long-press the field and choose Paste.', ablageLeer: 'The clipboard holds no text.', gekuerzt: 'Text shortened to {n} characters.', quelle: 'Source', alleOrdner: 'All folders', waehlen: 'Select', alle: 'All', schieben: 'Move ({n})', ordnerSuchen: 'Search or new folder', neuMit: 'Create “{n}” and move', wegN: 'Delete {n} notes', verschiebenTipp: 'To move notes: “Select” above the list.', umrechnen: 'Convert amounts', fuerSpalte: 'for {n}', uebernehmen: 'Save new amounts in the recipe', alsNeu: 'Save as new note', uebernommen: 'New amounts saved.', keineMengen: 'No amounts found in the ingredient lines. Use Edit and put each value into the amount field (or read the photos again).', von: 'Recipe is for', auf: 'I want', spalte: 'From column', spalteN: 'Column {n}', zettel: 'Note', neu: 'New', zweite: 'Add second amount', menge2: 'Amount 2', einheit2: 'Unit 2', rechenHinweis: 'Same unit in both fields, e.g. grams or servings. % counts as share of “I want” in grams.', suchkurz: 'Search', app: 'Recipe pad', einstellungen: 'Settings', mehr: 'More', zeile: 'Line actions', modulMenue: 'Module actions', notizDazu: 'Add note', alsZutaten: 'Note → one ingredient per line', alsSchritte: 'Note → one step per line', nachModul: 'Move to “{n}”', neuModul: 'To a new module', ziel1: '→ Module', ohneName: 'Module {n}', ordnerHinweis: 'Folder', worteHinweis: 'Keywords, comma separated', titelHinweis: 'Title',
        hSchluessel: 'Google AI Studio (Gemini)', onlineErlauben: '“Allow online” (whole app)', testen: 'Save and test', kweg: 'Delete key', khinweis: 'Stored only on this device, for the whole app. Get a key:', kfehlt: 'No key stored.', kda: 'A key is stored on this device.', ktest: 'Testing …', kok: 'Connection works: {n} models.', kfehler: 'Test failed: {e}', konline: 'Switch on “Allow online” first.',
        hDaten: 'Move notes to another device', jsonaus: 'Export all (JSON)', jsonein: 'Import (JSON)', datenhinweis: 'The file contains all notes with photos, but no key. On import a newer version replaces an older one.', importiert: '{n} imported, {u} skipped (already newer here).', keineDatei: 'Not a recipe pad file.',
        sub: 'notes and book pages', foto: 'Photograph note or page', neulesen: 'Read the photos again', abgeschnitten: 'The model’s answer was cut off: the end of the page is missing. Read again with another model, or photograph the page in two parts.', galerie: 'From gallery', weiteresFoto: 'Another photo', hFotos: 'Photos of this note', hModell: 'Model', leser: 'Provider (reads the handwriting)', modell: 'Model', modellWahl: 'Choose a model …',
        anbieter2: 'Provider for sorting', gleich: 'Same as reading', modell2: 'Model for sorting', regler: 'Settings', temp: 'Temperature', kante: 'Image size (longest side, px)', zdr: 'Zero data retention (OpenRouter)',
        lesen: 'Read in', stopp: 'Stop', verwerfen: 'Discard', sicher: 'Tap again to discard', roh: 'Text as read', neugliedern: 'Sort again from this text', titel: 'Title', ordner: 'Folder (sub-folder with /)', ordnerKurz: 'Folder', worteKurz: 'Keywords', art: 'Kind', worte: 'Keywords (comma separated)',
        kosmetik: 'Cosmetics', koch: 'Cooking', anleitung: 'Instructions', sonst: 'Other', modul: 'Module', modulName: 'Module name', rueck: 'Undo', speichern: 'Save', loeschen: 'Delete note', loeschSicher: 'Tap again to delete for good', zuruecktext: 'Back without saving',
        zutat: 'Ingredient', schritt: 'Step', notiz: 'Note', menge: 'Amount', einheit: 'Unit', name: 'Name', merge: 'Join with module above', hoch: 'Up', runter: 'Down', weg: 'Remove', rest: 'Not assigned', alles: 'Note',
        suche: 'Search notes …', alleArten: 'All kinds', alleWorte: 'All keywords', treffer: '{n} found', nichts: 'Nothing found.', ordnen: 'Organise folders', altOrdner: 'Rename folder', neuOrdner: 'New path (empty: dissolve folder)', umbenennen: 'Rename', hVerschieben: 'Move notes', ziel: 'Into folder (empty: without folder)', verschieben: 'Move selected', umbenannt: '{n} note(s) moved.', nichtsGewaehlt: 'Nothing selected.',
        zurListe: 'Back to list', bearbeiten: 'Edit', export: 'Save as Markdown', kopieren: 'Copy', kopiert: 'Copied.', kopierFehler: 'Copying is not possible here.', ohneFotos: 'Markdown contains the text, not the photos.', weiter: 'Continue unsaved note: {n}', ersetzt: 'There is an unsaved note. A new one replaces it.',
        leer: 'No notes yet.', ohneOrdner: 'Without folder', ohneTitel: 'Untitled', gespeichert: 'Saved.', geloescht: 'Deleted.', speicher: 'Not saved: {e}', bildFehler: 'This picture cannot be read.', maxFotos: 'At most {n} photos per note.',
        online: '“Allow online” is off. Switch it on in the settings, or choose a model on the device.', key: 'No API key for this provider. Enter it in the settings (Gemini) or the Heinz Dashboard.', listeFehler: 'Model list not loaded: {e}', keinModell: 'No model that reads images found here.', ungewiss: 'image reading not confirmed',
        geht: 'Leaves the device: {n} photo(s). Handwriting can contain personal things.', geht2: 'Sorting also sends the text that was read.', lokal: 'Stays on the device. Whether this model can read your handwriting has not been tested yet.',
        kosten: 'Estimate: about {k}', kostenLokal: 'No cost.', danach: 'Cost: {k}', warte1: 'Reading the handwriting …', warte2: 'Sorting into modules …', abbruch: 'Stopped.', leerText: 'The model read no text.',
        fehler: 'Not read: {e}', novision: 'This model cannot read images. Choose another one.', gliederFehler: 'Sorting failed ({e}). The text is here as one section; you can sort again.', pruefen: 'Check against the photo, especially numbers and “?”.', ersetzen: 'Tap again: your changes to the modules are replaced',
    },
    de: {
        teilen: 'In {n} Notizen teilen', geteilt: '{n} Notizen gespeichert.', eigene: 'In eigene Notiz speichern', ausgelagert: '„{n}“ ist jetzt eine eigene Notiz.', gemerkt: 'Noch nicht gespeichert: als Entwurf gemerkt.', griff: 'Ziehen zum Verschieben', weniger: 'Weniger', mehrMenge: 'Mehr', hNeuerOrdner: 'Neuer Ordner', anlegen: 'Anlegen', unterordner: 'Unterordner mit „/“, z. B. Sonja/Seifen.', hOrdner: 'Deine Ordner', keineOrdner: 'Noch keine Ordner.', zielTipp: 'Notizen ankreuzen, dann auf den Zielordner tippen:', inOrdner: 'In Ordner verschieben …', neuerOrdner: 'Neuer Ordner …', angelegt: 'Ordner „{n}“ angelegt.', aufloesen: 'Ordner auflösen', aufgeloest: 'Ordner aufgelöst, Notizen bleiben.', keineEinheit: 'Keine Einheit', andereEinheit: 'Andere Einheit', schnell: 'Schnellerfassung', schnellTipp: 'Jedes Foto geht sofort an den Anbieter und wird als „ungeprüft“ gespeichert.', jetzt: 'Jetzt lesen', inSchlange: '{n} in der Warteschlange', liest: '{n} in der Warteschlange · wird gelesen …', keinNetz: 'Kein Netz. Gelesen wird, sobald du online bist.', keinModell: 'Noch kein Modell gewählt: einmal ⋯ › „Von Hand einlesen“.', wartetBild: 'Foto von {d}', wartetText: 'Text von {d}', vonHand: 'Von Hand einlesen', fertigUngeprueft: '„{n}“ gespeichert (ungeprüft).', ungeprueft: 'ungeprüft', nurUngeprueft: 'Ungeprüft ({n})', alleZeigen: 'Alle zeigen', alsGeprueft: 'Als geprüft markieren', wartetLokal: 'Das lokale Modell liest gerade die Warteschlange. Gleich noch einmal versuchen.', anbieterText: 'Anbieter', textLink: 'Text oder Link', hText: 'Text oder Link', einfuegen: 'Aus Zwischenablage', holen: 'Seite holen', textTipp: 'Text oder Web-Adresse einfügen. Eine geholte Seite steht erst hier; Überflüssiges kannst du löschen.', gliedern: 'Gliedern', textGeht: 'Der Text geht an den Anbieter.', holt: 'Seite wird geholt …', geholt: 'Seite geholt. Bei Bedarf kürzen, dann „Gliedern“.', holFehler: 'Seite nicht geholt: {m}', holLeer: 'Auf der Seite wurde kein Text gefunden (Anmeldung, Bezahlschranke oder nur Menüs). Kopiere den Text und füge ihn hier ein.', ablage: 'Kein Zugriff auf die Zwischenablage. Lange ins Feld drücken und „Einfügen“ wählen.', ablageLeer: 'In der Zwischenablage ist kein Text.', gekuerzt: 'Text auf {n} Zeichen gekürzt.', quelle: 'Quelle', alleOrdner: 'Alle Ordner', waehlen: 'Auswählen', alle: 'Alle', schieben: 'Verschieben ({n})', ordnerSuchen: 'Ordner suchen oder neu', neuMit: '„{n}“ anlegen und verschieben', wegN: '{n} Notizen löschen', verschiebenTipp: 'Notizen verschieben: über der Liste auf „Auswählen“.', umrechnen: 'Mengen umrechnen', fuerSpalte: 'für {n}', uebernehmen: 'Neue Mengen ins Rezept speichern', alsNeu: 'Als neue Notiz speichern', uebernommen: 'Neue Mengen gespeichert.', keineMengen: 'In den Zutatenzeilen ist keine Menge erkannt. Trage sie unter „Bearbeiten“ ins Mengenfeld ein (oder lies die Fotos neu ein).', von: 'Rezept ist für', auf: 'Ich will', spalte: 'Aus Spalte', spalteN: 'Spalte {n}', zettel: 'Zettel', neu: 'Neu', zweite: 'Zweite Menge dazu', menge2: 'Menge 2', einheit2: 'Einheit 2', rechenHinweis: 'Beide Felder in derselben Einheit, z. B. Gramm oder Portionen. % gilt als Anteil von „Ich will“ in Gramm.', suchkurz: 'Suchen', app: 'Rezeptblock', einstellungen: 'Einstellungen', mehr: 'Mehr', zeile: 'Zeile', modulMenue: 'Modul', notizDazu: 'Notiz hinzufügen', alsZutaten: 'Notiz → eine Zutat je Zeile', alsSchritte: 'Notiz → ein Schritt je Zeile', nachModul: 'Nach „{n}“', neuModul: 'In ein neues Modul', ziel1: '→ Modul', ohneName: 'Modul {n}', ordnerHinweis: 'Ordner', worteHinweis: 'Schlagwörter, mit Komma', titelHinweis: 'Titel',
        hSchluessel: 'Google AI Studio (Gemini)', onlineErlauben: '„Online erlauben“ (ganze App)', testen: 'Speichern und testen', kweg: 'Schlüssel löschen', khinweis: 'Liegt nur auf diesem Gerät und gilt für die ganze App. Schlüssel holen:', kfehlt: 'Kein Schlüssel hinterlegt.', kda: 'Auf diesem Gerät ist ein Schlüssel hinterlegt.', ktest: 'Prüfe …', kok: 'Verbindung steht: {n} Modelle.', kfehler: 'Test misslungen: {e}', konline: 'Erst „Online erlauben“ einschalten.',
        hDaten: 'Notizen auf ein anderes Gerät mitnehmen', jsonaus: 'Alles exportieren (JSON)', jsonein: 'Importieren (JSON)', datenhinweis: 'Die Datei enthält alle Notizen samt Fotos, keinen Schlüssel. Beim Import ersetzt nur die neuere Fassung die ältere.', importiert: '{n} importiert, {u} übersprungen (hier schon neuer).', keineDatei: 'Keine Rezeptblock-Datei.',
        sub: 'Zettel und Buchseiten', foto: 'Zettel oder Seite fotografieren', neulesen: 'Fotos neu einlesen', abgeschnitten: 'Die Antwort des Modells wurde abgeschnitten: Das Ende der Seite fehlt. Mit einem anderen Modell neu einlesen oder die Seite in zwei Teilen fotografieren.', galerie: 'Aus der Galerie', weiteresFoto: 'Weiteres Foto', hFotos: 'Fotos dieser Notiz', hModell: 'Modell', leser: 'Anbieter (liest die Handschrift)', modell: 'Modell', modellWahl: 'Modell wählen …',
        anbieter2: 'Anbieter fürs Gliedern', gleich: 'Wie beim Lesen', modell2: 'Modell fürs Gliedern', regler: 'Regler', temp: 'Temperatur', kante: 'Bildgröße (längste Seite, px)', zdr: 'Zero Data Retention (OpenRouter)',
        lesen: 'Einlesen', stopp: 'Stopp', verwerfen: 'Verwerfen', sicher: 'Zum Verwerfen nochmal tippen', roh: 'Gelesener Text', neugliedern: 'Aus diesem Text neu gliedern', titel: 'Titel', ordner: 'Ordner (Unterordner mit /)', ordnerKurz: 'Ordner', worteKurz: 'Schlagwörter', art: 'Art', worte: 'Schlagwörter (mit Komma)',
        kosmetik: 'Naturkosmetik', koch: 'Kochen', anleitung: 'Anleitung', sonst: 'Sonstiges', modul: 'Modul', modulName: 'Modulname', rueck: 'Rückgängig', speichern: 'Speichern', loeschen: 'Notiz löschen', loeschSicher: 'Nochmal tippen: endgültig löschen', zuruecktext: 'Zurück ohne Speichern',
        zutat: 'Zutat', schritt: 'Schritt', notiz: 'Notiz', menge: 'Menge', einheit: 'Einheit', name: 'Name', merge: 'Mit Modul darüber zusammenführen', hoch: 'Nach oben', runter: 'Nach unten', weg: 'Entfernen', rest: 'Nicht zugeordnet', alles: 'Notiz',
        suche: 'Notizen durchsuchen …', alleArten: 'Alle Arten', alleWorte: 'Alle Schlagwörter', treffer: '{n} gefunden', nichts: 'Nichts gefunden.', ordnen: 'Ordner verwalten', altOrdner: 'Ordner umbenennen', neuOrdner: 'Neuer Pfad (leer: Ordner auflösen)', umbenennen: 'Umbenennen', hVerschieben: 'Notizen verschieben', ziel: 'In Ordner (leer: ohne Ordner)', verschieben: 'Ausgewählte verschieben', umbenannt: '{n} Notiz(en) verschoben.', nichtsGewaehlt: 'Nichts ausgewählt.',
        zurListe: 'Zur Liste', bearbeiten: 'Bearbeiten', export: 'Als Markdown speichern', kopieren: 'Kopieren', kopiert: 'Kopiert.', kopierFehler: 'Kopieren geht hier nicht.', ohneFotos: 'Markdown enthält den Text, nicht die Fotos.', weiter: 'Ungespeicherte Notiz weiterbearbeiten: {n}', ersetzt: 'Es gibt eine ungespeicherte Notiz. Eine neue ersetzt sie.',
        leer: 'Noch keine Notizen.', ohneOrdner: 'Ohne Ordner', ohneTitel: 'Ohne Titel', gespeichert: 'Gespeichert.', geloescht: 'Gelöscht.', speicher: 'Nicht gespeichert: {e}', bildFehler: 'Dieses Bild ist nicht lesbar.', maxFotos: 'Höchstens {n} Fotos je Notiz.',
        online: '„Online erlauben“ ist aus. Schalte es in den Einstellungen ein oder wähle ein Modell auf dem Gerät.', key: 'Für diesen Anbieter fehlt der API-Schlüssel. Trage ihn in den Einstellungen (Gemini) oder im Heinz Dashboard ein.', listeFehler: 'Modellliste nicht geladen: {e}', keinModell: 'Hier gibt es kein Modell, das Bilder liest.', ungewiss: 'Bilderlesen nicht bestätigt',
        geht: 'Verlässt das Gerät: {n} Foto(s). Handschrift kann Persönliches enthalten.', geht2: 'Zum Gliedern geht auch der gelesene Text raus.', lokal: 'Bleibt auf dem Gerät. Ob dieses Modell deine Handschrift lesen kann, ist noch nicht geprüft.',
        kosten: 'Schätzung: etwa {k}', kostenLokal: 'Keine Kosten.', danach: 'Kosten: {k}', warte1: 'Lese die Handschrift …', warte2: 'Gliedere in Module …', abbruch: 'Gestoppt.', leerText: 'Das Modell hat keinen Text gelesen.',
        fehler: 'Nicht eingelesen: {e}', novision: 'Dieses Modell liest keine Bilder. Wähle ein anderes.', gliederFehler: 'Gliedern misslungen ({e}). Der Text steht als ein Abschnitt da; du kannst neu gliedern.', pruefen: 'Mit dem Foto vergleichen, besonders Zahlen und „?“.', ersetzen: 'Nochmal tippen: deine Änderungen an den Modulen werden ersetzt',
    },
};
const t = (k, v) => H.t(D, k, v);
const $ = (id) => document.getElementById(id);
const el = (tag, props, ...kinder) => { const e = Object.assign(document.createElement(tag), props); e.append(...kinder); return e; };
const SET = 'heinz_rezeptblock_einstellungen', MAX_FOTOS = 6;

const S = { ansicht: 'liste', notizen: [], fotos: [], entwurf: null, stapel: [], lauf: null, listen: {}, urls: [], notiz: null, rest: null, ersetzt: null, eigen: false, schlange: [], arbeitet: null, vonHand: '', nurUngeprueft: false };   // eigen = der gespeicherte Entwurf gehört zur offenen Notiz
let set = {};

function meldung(text, art = '') { const m = $('msg'); m.className = 'notice' + (art ? ' ' + art : ''); m.textContent = text; m.hidden = !text; if (text) m.scrollIntoView({ block: 'nearest' }); }
const url = (blob) => { const u = URL.createObjectURL(blob); S.urls.push(u); return u; };
function zeige(ansicht) {
    S.ansicht = ansicht;
    for (const a of ['liste', 'lesen', 'neu', 'pruefen']) $('v-' + a).hidden = a !== ansicht;
    window.scrollTo(0, 0);
    if (ansicht !== 'liste') wache();
}
/* Eine Seite zurück, oben und mit der Android-Geste: ein Eintrag im Verlauf hält die Geste im Werkzeug. */
function wache() { if (!(history.state && history.state.rb)) history.pushState({ rb: 1 }, ''); }
const offen = () => !$('voll').hidden || document.querySelector('.sheet.open');
async function zurueckSchritt() {
    if (!$('voll').hidden) { $('voll').hidden = true; return; }
    if (document.querySelector('.sheet.open')) { blattZu(); return; }
    if (S.wahl && S.ansicht === 'liste') return endeWahl();
    if (S.ansicht === 'lesen') return ende();
    if (S.ansicht === 'neu') {
        if (S.lauf) S.lauf.abort();
        const alt = S.ersetzt && S.notizen.find((n) => n.id === S.ersetzt.id);
        return ende('', alt);
    }
    if (S.ansicht === 'pruefen') {   // nichts geht verloren: Ungespeichertes bleibt als Entwurf liegen
        const id = S.entwurf.id, gemerkt = !id || S.geaendert;
        await schreibeEntwurf();
        ende(gemerkt ? t('gemerkt') : '', id ? S.notizen.find((n) => n.id === id) : null);
    }
}
function merke() {
    set = { anbieter: $('anbieter').value, modell: $('modell').value || set.modell || '', anbieter2: $('anbieter2').value, modell2: $('modell2').value || set.modell2 || '', temp: $('temp').value, kante: $('kante').value, zdr: $('zdr').checked, einstGesehen: set.einstGesehen, ordner: set.ordner, schnell: set.schnell };
    HeinzStore.set(SET, set);
}

/* ---- Liste ---- */
async function ladeNotizen() {
    try {
        const alle = await DB.alle();
        S.rest = alle.find((n) => n.id === DB.ENTWURF) || null;
        S.notizen = alle.filter((n) => !n.id.startsWith('_'));
        S.schlange = alle.filter((n) => n.id.startsWith('_q')).sort((a, b) => a.ts - b.ts);
    } catch (e) { S.notizen = []; meldung(t('speicher', { e: e.message }), 'err'); }
    zeichneListe();
}
// auch leere Ordner: angelegte stehen in den Einstellungen des Werkzeugs
const ordnerNamen = () => SU.ordnerBaum([...S.notizen, ...(set.ordner || []).map((ordner) => ({ ordner }))]);
function merkeOrdner(liste) { set.ordner = [...new Set(liste)].filter(Boolean); HeinzStore.set(SET, set); }
const pfadText = (o) => o.split('/').join(' › ');
const datum = (ts) => new Date(ts).toLocaleDateString(H.lang === 'de' ? 'de-DE' : 'en-GB');
function knopfNotiz(n, mitOrdner) {
    const b = el('button', { type: 'button', className: 'rb-notiz' }, el('b', { textContent: n.titel || t('ohneTitel') }),
        el('small', { textContent: [n.ungeprueft ? t('ungeprueft') : '', mitOrdner && n.ordner ? pfadText(n.ordner) : t(n.art), datum(n.ts)].filter(Boolean).join(' · ') }));
    if (S.wahl) {
        const an = S.wahl.has(n.id);
        b.classList.toggle('an', an); b.setAttribute('aria-pressed', an);
        b.onclick = () => { if (!S.wahl.delete(n.id)) S.wahl.add(n.id); zeichneTreffer(); };
        return el('div', { className: 'rb-reihe' }, el('span', { className: 'rb-haken', textContent: an ? '✓' : '' }), b);
    }
    b.onclick = () => zeigeNotiz(n);
    const m = el('button', { type: 'button', className: 'rb-akt', textContent: '⋯', title: t('mehr') });
    m.setAttribute('aria-label', t('mehr') + ': ' + (n.titel || t('ohneTitel')));
    m.onclick = () => menue(n.titel || t('ohneTitel'), [
        { text: t('bearbeiten'), tun: () => { zeigeNotiz(n); bearbeite(n); } },
        { text: t('inOrdner'), tun: () => ordnerWahl([n.id]) },
        { text: t('waehlen'), tun: () => beginneWahl([n.id]) },
        { text: t('loeschen'), gefahr: true, sicher: 'loeschSicher', tun: () => loescheAusListe(n) }]);
    return el('div', { className: 'rb-reihe' }, b, m);
}
function fuelleWahl(select, werte, leer) {
    const vorher = select.value;
    select.replaceChildren(el('option', { value: '', textContent: leer }), ...werte.map(([value, textContent]) => el('option', { value, textContent })));
    select.value = werte.some(([w]) => w === vorher) ? vorher : '';
}
function zeichneListe() {
    const ordner = ordnerNamen();
    $('ordnerliste').replaceChildren(...ordner.map((o) => el('option', { value: o })));
    $('weiter').hidden = !S.rest;
    if (S.rest) $('weitertext').textContent = t('weiter', { n: S.rest.titel || t('ohneTitel') });
    $('suchbox').hidden = !S.notizen.length && !(set.ordner || []).length;
    $('suche').placeholder = t('suchkurz'); $('suche').setAttribute('aria-label', t('suche'));
    fuelleWahl($('ford'), [['-', t('ohneOrdner')], ...ordner.map((o) => ['o:' + o, pfadText(o)])], t('alleOrdner'));
    fuelleWahl($('fart'), L.ARTEN.map((a) => [a, t(a)]), t('alleArten'));
    fuelleWahl($('fwort'), SU.schlagworte(S.notizen).map((s) => [s, s]), t('alleWorte'));
    zeichneOrdnerBlatt(ordner);
    zeichneSchlange();
    zeichneTreffer();
}
/** Was gerade angezeigt wird: Suche, Ordner, Art, Schlagwort. Ordnerfilter: '' alle, '-' ohne Ordner, sonst 'o:Pfad' samt Unterordnern. */
function gefiltert() {
    const frage = $('suche').value.trim(), art = $('fart').value, wort = $('fwort').value, f = $('ford').value;
    const l = frage || art || wort ? SU.finde(S.notizen, frage, art, wort) : S.notizen;
    const o = f.slice(2);
    return { aktiv: !!(frage || art || wort || f), l: !f ? l : l.filter((n) => (f === '-' ? !n.ordner : n.ordner === o || (n.ordner || '').startsWith(o + '/'))) };
}
function zeichneTreffer() {
    zeichneLeiste();
    const box = $('notizen');
    $('treffer').textContent = '';
    if (!S.notizen.length) { box.replaceChildren(el('div', { className: 'help', textContent: t('leer') })); return; }
    const offene = S.notizen.filter((n) => n.ungeprueft).length;
    if (!offene) S.nurUngeprueft = false;
    $('ungepr').hidden = !offene || !!S.wahl;
    $('ungepr').textContent = S.nurUngeprueft ? t('alleZeigen') : t('nurUngeprueft', { n: offene });
    const g = gefiltert(), aktiv = g.aktiv, l = S.nurUngeprueft ? g.l.filter((n) => n.ungeprueft) : g.l;
    if (aktiv) $('treffer').textContent = l.length ? t('treffer', { n: l.length }) : t('nichts');
    box.replaceChildren(...l.map((n) => knopfNotiz(n, true)));
}

/* ---- Auswählen: mehrere Notizen verschieben oder löschen ---- */
function beginneWahl(ids = []) { S.wahl = new Set(ids); wache(); zeichneTreffer(); }
function endeWahl() { S.wahl = null; zeichneTreffer(); }
function zeichneLeiste() {
    const an = !!S.wahl, k = an ? S.wahl.size : 0;
    $('wahlleiste').hidden = !an; $('waehlen').hidden = an || !S.notizen.length;
    $('waehlen').textContent = t('waehlen');
    $('wahlschieben').textContent = t('schieben', { n: k });
    $('wahlschieben').disabled = $('wahlweg').disabled = !k;
}
/** „Alle“ meint, was gerade gefunden ist (Suche, Filter), sonst alle Notizen; ein zweiter Tipp hebt auf. */
function waehleAlle() {
    const l = gefiltert().l.filter((n) => !S.nurUngeprueft || n.ungeprueft).map((n) => n.id);
    const schon = l.every((id) => S.wahl.has(id));
    for (const id of l) if (schon) S.wahl.delete(id); else S.wahl.add(id);
    zeichneTreffer();
}
/** Ordner aus einer durchsuchbaren Liste wählen; ein neuer Name legt ihn an. */
function ordnerWahl(ids) {
    const menge = new Set(ids), liste = el('div');
    const nimm = async (o) => {
        blattZu();
        if (o) merkeOrdner([...ordnerNamen(), o]);
        S.wahl = null;
        const n = await legeUm((x) => (menge.has(x.id) ? o : x.ordner), true);
        zeichneListe(); if (n) meldung(t('umbenannt', { n }));
    };
    const eintrag = (text, o) => { const b = el('button', { type: 'button', textContent: text }); b.dataset.ziel = o; b.onclick = () => nimm(o); return b; };
    const feld = el('input', { className: 'inp rb-voll-breit', type: 'search', autocomplete: 'off', placeholder: t('ordnerSuchen') });
    feld.setAttribute('aria-label', t('ordnerSuchen'));
    const zeige = () => {
        const q = L.ordnerPfad(feld.value), k = q.toLowerCase(), alle = ordnerNamen();
        liste.replaceChildren(...(q && !alle.some((o) => o.toLowerCase() === k) ? [eintrag('+ ' + t('neuMit', { n: q }), q)] : []),
            ...(q ? [] : [eintrag(t('ohneOrdner'), '')]), ...alle.filter((o) => o.toLowerCase().includes(k)).map((o) => eintrag(pfadText(o), o)));
    };
    feld.oninput = zeige; zeige();
    $('menuetitel').textContent = t('inOrdner');
    $('menueliste').replaceChildren(feld, liste);
    blattAuf('menue');
}

/** Ordner mehrerer Notizen ändern. `neu(notiz)` liefert den neuen Pfad. Geleerte Ordner bleiben stehen. */
async function legeUm(neu, leise) {
    merkeOrdner(ordnerNamen());
    let n = 0;
    try {
        for (const x of S.notizen) {
            const o = neu(x);
            if (o === x.ordner) continue;
            await DB.lege({ ...x, ordner: o, geaendert: Date.now() }); n++;
        }
    } catch (e) { meldung(t('speicher', { e: e.message }), 'err'); }
    await ladeNotizen();
    return n;
}
/** Rückmeldung im Blatt und in der Seite (hinter dem Blatt verdeckt). */
function ordnerStand(text) { $('ordnerstand').textContent = text; meldung(text); }
function legeAn() {
    const o = L.ordnerPfad($('neuordner').value);
    if (!o) { $('neuordner').focus(); return; }
    merkeOrdner([...ordnerNamen(), o]); $('neuordner').value = '';
    zeichneListe(); ordnerStand(t('angelegt', { n: pfadText(o) }));
}
async function benenneUm(alt, neu) {
    merkeOrdner(ordnerNamen().map((o) => SU.umbenannt(o, alt, neu)));
    const baum = set.ordner;
    const n = await legeUm((x) => SU.umbenannt(x.ordner, alt, neu), true);
    merkeOrdner(baum); zeichneListe();
    ordnerStand(neu ? t('umbenannt', { n }) : t('aufgeloest'));
}
function zeichneOrdnerBlatt(ordner) {
    $('ordnerzeilen').replaceChildren(...(ordner.length ? ordner.map((o) => {
        const feld = el('input', { className: 'inp', type: 'text', value: o, autocomplete: 'off' });
        feld.setAttribute('aria-label', pfadText(o));
        const ok = el('button', { type: 'button', className: 'pill rb-um', textContent: '✓', disabled: true, title: t('umbenennen') });
        ok.setAttribute('aria-label', t('umbenennen'));
        feld.oninput = () => { ok.disabled = !L.ordnerPfad(feld.value) || L.ordnerPfad(feld.value) === o; };
        ok.onclick = () => benenneUm(o, L.ordnerPfad(feld.value));
        const weg = el('button', { type: 'button', className: 'pill rb-weg', textContent: '×', title: t('aufloesen') });
        weg.setAttribute('aria-label', t('aufloesen'));
        let bis = 0;
        weg.onclick = () => { if (Date.now() > bis) { bis = Date.now() + 4000; weg.textContent = t('sicher'); return; } benenneUm(o, ''); };
        return el('div', { className: 'rb-ordnerzeile' }, feld, ok, weg);
    }) : [el('div', { className: 'help', textContent: t('keineOrdner') })]));
}
function oeffneOrdnen() { $('ordnerstand').textContent = ''; blattAuf('ordnen'); }

/* ---- Lesen ---- */
function zeigeNotiz(n) {
    for (const u of S.urls.splice(0)) URL.revokeObjectURL(u);
    S.notiz = n; meldung(''); zeichneBlatt(); zeige('lesen');
}
const hatZwei = (module) => module.some((m) => m.zutaten.some((z) => z.menge2 !== undefined));
function zeichneBlatt() {
    const n = S.notiz;
    const kopf = el('div', {}, el('h2', { textContent: n.titel || t('ohneTitel') }),
        el('small', { textContent: [t(n.art), datum(n.ts), n.ordner ? pfadText(n.ordner) : '', n.schlagworte.join(', ')].filter(Boolean).join(' · ') }),
        el('div', { className: 'rb-bilder' }, ...n.fotos.map(vorschau)));
    if (/^https?:\/\//i.test(n.quelle || '')) kopf.append(el('a', { className: 'rb-quelle', href: n.quelle, target: '_blank', rel: 'noopener noreferrer', textContent: t('quelle') + ': ' + n.quelle }));
    if (n.ungeprueft) {
        const ok = el('button', { type: 'button', className: 'pill', id: 'geprueft', textContent: '✓ ' + t('alsGeprueft') });
        ok.onclick = async () => { delete n.ungeprueft; n.geaendert = Date.now(); try { await DB.lege(n); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; } zeichneBlatt(); };
        kopf.append(ok);
    }
    const inhalt = el('div');
    const zwei = hatZwei(n.module), rechenbar = n.module.some((m) => m.zutaten.some((z) => M.lies(z.menge) || M.lies(z.menge2)));
    const mengen = { auf: '', spalte: 1, ...n.mengen };
    const vorgabe = () => (n.spalten && n.spalten[mengen.spalte - 1]) || M.vorschlag(n.module, mengen.spalte, n.rohtext);
    const kopfSpalte = (x) => (n.spalten && n.spalten[x - 1] ? t('fuerSpalte', { n: n.spalten[x - 1] }) : t('spalteN', { n: x }));
    mengen.von = mengen.von || vorgabe();
    const menge = (m, e) => [m, e].filter(Boolean).join(' ');
    const zutaten = (m) => {
        const neu = !!mengen.auf;
        if (!zwei && !neu) return el('ul', {}, ...m.zutaten.map((z) => el('li', { textContent: SU.zutatText(z) })));
        const zeile = (tag, werte) => el('tr', {}, ...werte.map(([text, cls]) => el(tag, { textContent: text, className: cls || '' })));
        return el('table', { className: 'rb-tab' },
            zeile('th', [[t('zutat')], [zwei ? kopfSpalte(1) : t('zettel'), 'rb-z-r'], ...(zwei ? [[kopfSpalte(2), 'rb-z-r']] : []), ...(neu ? [[t('neu'), 'rb-z-r rb-neu']] : [])]),
            ...m.zutaten.map((z) => zeile('td', [[z.name], [menge(z.menge, z.einheit), 'rb-z-r'], ...(zwei ? [[menge(z.menge2, z.einheit2), 'rb-z-r']] : []), ...(neu ? [[M.rechne(z, mengen, H.lang === 'de') || '–', 'rb-z-r rb-neu']] : [])])));
    };
    const modul = (m) => el('div', { className: 'rb-blatt' },
        ...(m.name ? [el('h3', { textContent: m.name })] : []),
        ...(m.zutaten.length ? [zutaten(m)] : []),
        ...(m.schritte.length ? [el('ol', {}, ...m.schritte.map((s) => el('li', { textContent: s })))] : []),
        ...(m.notiz ? [el('p', { textContent: m.notiz })] : []));
    const fest = el('button', { type: 'button', id: 'r-fest', className: 'pill acc' });
    fest.onclick = () => speichereMengen(n, mengen);
    const zeichneInhalt = () => {
        inhalt.replaceChildren(...n.module.map(modul));
        fest.hidden = !n.module.some((m) => m.zutaten.some((z) => M.neueMenge(z, mengen)));
        fest.textContent = t(M.zweiteFrei(n.module) ? 'uebernehmen' : 'alsNeu');
    };
    zeichneInhalt();
    const merke = () => { n.mengen = { ...mengen }; n.geaendert = Date.now(); DB.lege(n).catch((x) => meldung(t('speicher', { e: x.message }), 'err')); zeichneInhalt(); };
    const eingabe = (id, key) => {
        const e = el('input', { id, className: 'inp', value: mengen[key], inputMode: 'decimal', autocomplete: 'off' });
        e.oninput = () => { mengen[key] = e.value; merke(); };
        e.setAttribute('aria-label', t(key));
        return el('div', { className: 'rb-ziel-feld' }, el('span', { textContent: t(key) }), stepper(e, () => '', 'ziel', () => {}, (v) => { mengen[key] = v; merke(); }));
    };
    const rechner = [];
    if (n.module.length) {   // immer zeigen: ohne erkannte Mengen sagt der Block, was fehlt
        const felder = el('div', { className: 'rb-paar rb-ziele' }, eingabe('r-von', 'von'), eingabe('r-auf', 'auf'));
        if (zwei) {
            const w = el('select', { id: 'r-spalte', className: 'rb-sel' }, ...[1, 2].map((x) => el('option', { value: x, textContent: t('spalteN', { n: x }) })));
            w.value = mengen.spalte;
            w.onchange = () => { mengen.spalte = Number(w.value); mengen.von = vorgabe(); $('r-von').value = mengen.von; merke(); };
            felder.append(el('label', { className: 'rb-ziel-feld' }, el('span', { textContent: t('spalte') }), w));
        }
        rechner.push(el('details', { className: 'rb-rechner', open: !!mengen.auf }, el('summary', { textContent: t('umrechnen') }), felder, el('div', { className: 'help', textContent: t(rechenbar ? 'rechenHinweis' : 'keineMengen') }), fest));
    }
    const roh = el('details', { className: 'rb-roh' }, el('summary', { textContent: t('roh') }), el('p', { className: 'rb-rohtext', textContent: n.rohtext }));
    $('blatt').replaceChildren(kopf, ...rechner, inhalt, roh);
}
/** Neue Mengen festschreiben: in die freie zweite Spalte, sonst als neue Notiz (die alte bleibt, wie sie ist). */
async function speichereMengen(n, mengen) {
    const jetzt = Date.now(), frei = M.zweiteFrei(n.module);
    const neu = { ...n, module: M.festschreiben(n.module, mengen, H.lang === 'de'), spalten: [mengen.von, mengen.auf], geaendert: jetzt };
    delete neu.mengen;
    if (!frei) Object.assign(neu, { id: 'n' + jetzt.toString(36) + Math.floor(Math.random() * 1296).toString(36), ts: jetzt, titel: (n.titel || t('ohneTitel')) + ' (' + mengen.auf + ')' });
    try { await DB.lege(neu); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    await ladeNotizen();
    zeigeNotiz(neu); meldung(t('uebernommen'));
}
const alsMarkdown = (n) => SU.markdown(n, { ohneTitel: t('ohneTitel'), art: t('art'), artName: t(n.art), ordner: t('ordnerKurz'), worte: t('worteKurz'), roh: t('roh') });
const exportiere = (n) => lade(alsMarkdown(n), 'text/markdown', SU.dateiName(n.titel));
async function kopiere(n) {
    try { await navigator.clipboard.writeText(alsMarkdown(n)); meldung(t('kopiert')); }
    catch { meldung(t('kopierFehler'), 'warn'); }
}

/* ---- Entwurf: eine ungespeicherte Notiz übersteht das Schließen der Seite ---- */
let entwurfUhr = 0;
async function schreibeEntwurf() {
    clearTimeout(entwurfUhr); entwurfUhr = 0;
    const e = S.entwurf;
    if (!e || S.ansicht !== 'pruefen' || (e.id && !S.geaendert)) return;
    liesKopf();
    const rest = { ...e, id: DB.ENTWURF, notizId: e.id, ts: e.ts || Date.now() };
    S.rest = rest; S.eigen = true;
    try { await DB.lege(rest); } catch { /* voller Speicher meldet sich beim Speichern */ }
}
function merkeEntwurf() { clearTimeout(entwurfUhr); entwurfUhr = setTimeout(schreibeEntwurf, 500); }
async function vergissEntwurf() {
    clearTimeout(entwurfUhr); entwurfUhr = 0; S.rest = null; S.eigen = false;
    try { await DB.loesche(DB.ENTWURF); } catch { /* bleibt liegen */ }
}
function setzeFort() {
    const { notizId, ...rest } = S.rest;
    S.entwurf = { ...rest, id: notizId, ts: notizId ? rest.ts : 0 }; S.stapel = []; S.eigen = true;
    meldung(''); zeichnePruefen(); S.geaendert = true; zeige('pruefen');
}

/* ---- Fotos ---- */
async function nimmDateien(dateien) {
    if (!dateien.length) return;
    meldung('');
    const kante = Math.max(600, Math.min(2400, +$('kante').value || 1600));
    if (set.schnell && S.ansicht === 'liste') {   // jedes Foto wird eine eigene Notiz
        for (const d of dateien) {
            try { await stelleAn({ fotos: [await verkleinern(d, { max: kante })] }); }
            catch { meldung(t('bildFehler'), 'err'); }
        }
        return arbeite();
    }
    for (const d of dateien) {
        if (S.fotos.length >= MAX_FOTOS) { meldung(t('maxFotos', { n: MAX_FOTOS }), 'warn'); break; }
        try { S.fotos.push(await verkleinern(d, { max: kante })); }
        catch { meldung(t('bildFehler'), 'err'); }
    }
    if (!S.fotos.length) return;
    textModus(false); zeige('neu'); zeichneFotos(); zeichneModellwahl();
    if (S.rest) meldung(t('ersetzt'), 'warn');
}
const tausche = (a, i, j) => { if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; };
function mini(zeichen, titel, tun, aus) {
    const b = el('button', { type: 'button', className: 'rb-akt', textContent: zeichen, title: titel, disabled: !!aus });
    b.setAttribute('aria-label', titel);
    b.onclick = tun;
    return b;
}
function zeichneFotos() {
    $('fotos').replaceChildren(...S.fotos.map((f, i) => el('div', { className: 'rb-foto' }, vorschau(f), el('span', { textContent: (i + 1) + ' / ' + S.fotos.length }),
        mini('↑', t('hoch'), () => { tausche(S.fotos, i, i - 1); zeichneFotos(); }, i === 0),
        mini('↓', t('runter'), () => { tausche(S.fotos, i, i + 1); zeichneFotos(); }, i === S.fotos.length - 1),
        mini('×', t('weg'), () => { S.fotos.splice(i, 1); zeichneFotos(); zeichneKosten(); }))));
}
function vorschau(f) {
    const img = el('img', { src: url(f.blob), alt: '' });
    img.onclick = () => { $('vollbild').src = img.src; $('voll').hidden = false; };
    return img;
}
const base64 = (blob) => new Promise((ok, nein) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => nein(r.error); r.readAsDataURL(blob); });

/* ---- Text und Link ---- */
const MAX_TEXT = 30000;
/** Die Adresse im Feld: das ganze Feld oder, bei geteiltem „Titel + Adresse“, das letzte Wort. Sonst ''. */
function adresseIm(text) {
    const s = text.trim(), m = /(?:^|\s)(https?:\/\/\S+)$/i.exec(s);
    return m && (s.length < 300 || m[1] === s) ? m[1] : '';
}
function textModus(an) {
    S.textmodus = an; S.quelle = null;
    if (S.holt) S.holt.abort();
    $('textein').value = '';
    $('textpanel').hidden = !an; $('fotopanel').hidden = an;
    beschrifteModus();
}
function beschrifteModus() {
    $('lesen').querySelector('span').textContent = t(S.textmodus ? 'gliedern' : 'lesen');
    document.querySelector('[data-i="leser"]').textContent = t(S.textmodus ? 'anbieterText' : 'leser');
}
function textOeffnen() {
    textModus(true); S.fotos = []; S.ersetzt = null;
    meldung(S.rest ? t('ersetzt') : '', 'warn'); zeige('neu'); zeichneModellwahl(); zeichneText();
}
function zeichneText() {
    const a = adresseIm($('textein').value);
    $('holen').hidden = !a; $('holen').disabled = !!S.holt;
    zeichneKosten();
}
function setzeText(text) {
    const lang = text.length > MAX_TEXT;
    $('textein').value = text.slice(0, MAX_TEXT);
    zeichneText();
    return lang;
}
async function ausAblage() {
    let text;
    try { text = await navigator.clipboard.readText(); } catch { meldung(t('ablage'), 'warn'); return; }
    if (!text.trim()) { meldung(t('ablageLeer'), 'warn'); return; }
    S.quelle = null;
    meldung(setzeText(text) ? t('gekuerzt', { n: MAX_TEXT }) : '', 'warn');
}
/** Seite über den Server holen (POST /api/seite, Schutz in seitenabruf.py); nur mit „Online erlauben“. */
async function holeSeite() {
    const adresse = adresseIm($('textein').value);
    if (!adresse || S.holt) return;
    if (!P.onlineAllowed()) { meldung(t('online'), 'warn'); return; }
    const ac = new AbortController();
    S.holt = ac; zeichneText(); meldung(t('holt'));
    try {
        const res = await fetch('/api/seite', { method: 'POST', signal: ac.signal, headers: { 'X-Heinz': '1', 'X-Heinz-Online': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ url: adresse }) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok || typeof j.text !== 'string') { meldung(j.kind === 'leer' ? t('holLeer') : t('holFehler', { m: j.error || res.status }), 'err'); return; }
        S.quelle = { adresse, titel: String(j.title || '').slice(0, 200) };
        const lang = setzeText(j.text);
        meldung(lang ? t('gekuerzt', { n: MAX_TEXT }) : t('geholt'), lang ? 'warn' : '');
    } catch (e) {
        if (!ac.signal.aborted) meldung(t('holFehler', { m: (e && e.message) || e }), 'err');
    } finally {
        if (S.holt === ac) S.holt = null;
        if (S.textmodus) zeichneText();
    }
}
async function gliedereText() {
    if (S.lauf) return;
    const l = L.zeilen($('textein').value.slice(0, MAX_TEXT));
    if (!l.length) return;
    if (set.schnell && !S.vonHand) {
        await stelleAn({ roh: l.join('\n'), fotos: [], quelle: S.quelle });
        ende(); arbeite(); return;
    }
    if (lokalBelegt()) { meldung(t('wartetLokal'), 'warn'); return; }
    const ac = new AbortController(), roh = l.join('\n'), q = S.quelle;
    S.lauf = ac; zeichneKosten(); meldung(t('warte2'));
    merke();
    try {
        let erg = null, usd = 0, warum = '';
        try { const g = await gliedere(roh, ac.signal); erg = g.erg; usd = g.usd; if (!erg) warum = 'JSON'; }
        catch (e) { if (ac.signal.aborted) throw e; warum = fehlertext(e); usd = null; }
        const n = erg || L.rueckfall(l, t('alles'));
        S.entwurf = { id: null, ordner: '', ...n, titel: n.titel || (q && q.titel) || '', rohtext: roh, fotos: [], modelle: { gliedern: id2() + ' · ' + modell2() }, usd, ...(q ? { quelle: q.adresse } : {}) };
        S.stapel = []; S.eigen = false;
        meldung(warum ? t('gliederFehler', { e: warum }) : t('pruefen'), warum ? 'warn' : '');
        zeichnePruefen(); zeige('pruefen'); S.geaendert = false; await schreibeEntwurf();
    } catch (e) {
        meldung(ac.signal.aborted ? t('abbruch') : t('fehler', { e: fehlertext(e) }), ac.signal.aborted ? 'warn' : 'err');
    } finally {
        S.lauf = null; zeichneKosten();
    }
}

/* ---- Warteschlange (Schnellerfassung) ---- */
const braucht = (e) => (e.roh ? [id2()] : [$('anbieter').value, id2()]);
const lokalBelegt = () => !!S.arbeitet && S.arbeitet.lokal;
async function stelleAn(teile) {
    const ts = Date.now() + S.schlange.length / 1000;
    const e = { id: '_q' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), ts, ...teile };
    try { await DB.lege(e); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    DB.dauerhaft();
    S.schlange.push(e); zeichneSchlange();
}
/** Warum gerade nicht gelesen wird; '' = es kann losgehen. */
function hindernis(e) {
    for (const id of braucht(e)) {
        const p = P.get(id);
        if (!p) return t('keinModell');
        if (!p.local && !P.onlineAllowed()) return t('online');
        if (p.needsKey && !P.getKey(id)) return t('key');
        if (!p.local && navigator.onLine === false) return t('keinNetz');
    }
    if (!modell2() || (!e.roh && !$('modell').value)) return t('keinModell');
    return '';
}
/** Einen Eintrag lesen und als „ungeprüft“ speichern. */
async function leseEintrag(e, signal) {
    let roh = e.roh, usd = 0, lesen;
    if (!roh) {
        const id = $('anbieter').value, model = $('modell').value;
        const images = await Promise.all(e.fotos.map(async (f) => ({ mime: 'image/jpeg', data: await base64(f.blob) })));
        const r = await frage(id, model, [{ role: 'system', content: L.LESE_SYSTEM }, { role: 'user', content: L.leseAuftrag(images.length), images }], {}, signal);
        const l = L.zeilen(r.text);
        if (!l.length) throw new Error(t('leerText'));
        roh = l.join('\n'); usd = r.usd; lesen = id + ' · ' + model;
    }
    const l = L.zeilen(roh), gliedern = id2() + ' · ' + modell2();
    let erg = null;
    try { const g = await gliedere(roh, signal); erg = g.erg; usd = summe(usd, g.usd); }
    catch (x) { if (signal.aborted || e.roh) throw x; usd = null; }   // schon gelesenen Text nicht wegwerfen
    const n = erg || L.rueckfall(l, t('alles')), q = e.quelle, jetzt = Date.now();
    return { ordner: '', ...n, id: 'n' + jetzt.toString(36) + Math.floor(Math.random() * 1296).toString(36), ts: jetzt, geaendert: jetzt, titel: n.titel || (q && q.titel) || '',
        rohtext: roh, fotos: e.fotos, modelle: { ...(lesen ? { lesen } : {}), gliedern }, usd, ungeprueft: true, ...(q ? { quelle: q.adresse } : {}) };
}
async function arbeite() {
    if (S.arbeitet) return;
    const marke = S.arbeitet = { id: '', lokal: false, ac: null };
    try {
        for (;;) {
            const e = S.schlange.find((x) => !x.fehler && x.id !== S.vonHand);
            if (!e) break;
            if (!$('modell').value || !$('anbieter').value) await zeichneModellwahl();
            if (hindernis(e)) break;
            marke.lokal = braucht(e).some((id) => P.get(id).local);
            if (marke.lokal && S.lauf) break;
            marke.id = e.id; marke.ac = new AbortController(); zeichneSchlange();
            try {
                const n = await leseEintrag(e, marke.ac.signal);
                if (!S.schlange.includes(e)) continue;   // inzwischen gelöscht
                await DB.lege(n); await DB.loesche(e.id);
                await ladeNotizen();
                if (S.ansicht === 'liste') meldung(t('fertigUngeprueft', { n: n.titel || t('ohneTitel') }));
            } catch (x) {
                if (!S.schlange.includes(e)) continue;
                e.fehler = fehlertext(x);
                try { await DB.lege(e); } catch { /* bleibt ohne Vermerk */ }
                break;   // nicht alle nacheinander in denselben Fehler laufen lassen
            }
        }
    } finally { S.arbeitet = null; zeichneSchlange(); }
}
/** Neuer Versuch, auch für die mit Fehler. */
function nochmal() { for (const e of S.schlange) delete e.fehler; arbeite(); }
function zeichneSchlange() {
    const l = S.schlange, n = l.length;
    $('schlange').hidden = !n;
    $('schnell').checked = !!set.schnell; $('schnelltipp').hidden = !set.schnell;
    if (!n) return;
    const laeuft = S.arbeitet && S.arbeitet.id && l.some((e) => e.id === S.arbeitet.id), naechster = l.find((e) => !e.fehler) || l[0];
    const grund = laeuft ? '' : $('anbieter').value ? hindernis(naechster) : '';
    $('schlangestand').textContent = laeuft ? t('liest', { n }) : t('inSchlange', { n }) + (grund ? ' · ' + grund : '');
    $('jetzt').hidden = !!laeuft;
    $('schlangeliste').replaceChildren(...l.map((e) => {
        const name = t(e.roh ? 'wartetText' : 'wartetBild', { d: datum(e.ts) });
        const m = el('button', { type: 'button', className: 'rb-akt', textContent: '⋯', title: t('mehr') });
        m.setAttribute('aria-label', t('mehr') + ': ' + name);
        m.onclick = () => menue(name, [
            { text: t('vonHand'), tun: () => vonHand(e) },
            { text: t('loeschen'), gefahr: true, sicher: 'loeschSicher', tun: () => streiche(e.id) }]);
        return el('div', { className: 'rb-wartet' }, ...(e.fotos[0] ? [el('img', { src: url(e.fotos[0].blob), alt: '' })] : []), el('span', { textContent: name + (e.fehler ? ' · ' + e.fehler : '') }), m);
    }));
}
async function streiche(id) {
    if (S.arbeitet && S.arbeitet.id === id && S.arbeitet.ac) S.arbeitet.ac.abort();
    S.schlange = S.schlange.filter((e) => e.id !== id);
    try { await DB.loesche(id); } catch { /* kommt beim nächsten Laden wieder */ }
    zeichneSchlange();
}
/** Im gewohnten Ablauf einlesen; aus der Warteschlange verschwindet der Eintrag erst beim Speichern. */
function vonHand(e) {
    if (S.arbeitet && S.arbeitet.id === e.id) return;
    if (e.roh) { textOeffnen(); setzeText(e.roh); S.quelle = e.quelle || null; }
    else { S.fotos = e.fotos.slice(); S.ersetzt = null; textModus(false); meldung(S.rest ? t('ersetzt') : '', 'warn'); zeige('neu'); zeichneFotos(); zeichneModellwahl(); }
    S.vonHand = e.id;
}

/* ---- Modelle ---- */
const nutzbar = (p) => p && p.baseUrl && (p.local || (P.onlineAllowed() && (!p.needsKey || P.getKey(p.id))));
const anbieterListe = () => P.list().filter((p) => p.baseUrl);
const id2 = () => $('anbieter2').value || $('anbieter').value;
const modell2 = () => ($('anbieter2').value ? $('modell2').value : $('modell').value);
/** Modellliste eines Anbieters; bilder = nur Modelle, die Bilder lesen (lokal: nur bestätigte). */
async function liste(id, bilder) {
    const key = id + (bilder ? '|b' : '');
    if (S.listen[key]) return S.listen[key];
    const p = P.get(id);
    if (!nutzbar(p)) return [];
    let l = (await P.models(id)).map((m) => ({ id: m, sieht: '' }));
    if (bilder) {
        for (const m of l) m.sieht = p.local ? await P.vision(id, m.id) : P.mediaCan(id, m.id, 'image_in');
        l = l.filter((m) => (p.local ? m.sieht === 'yes' : m.sieht !== 'no'));
    }
    return (S.listen[key] = l.sort((a, b) => a.id.localeCompare(b.id)));
}
async function fuelle(select, id, bilder, wunsch) {
    let l = [], fehler = '';
    const nr = (select.dataset.nr = String(+(select.dataset.nr || 0) + 1));   // nur der jüngste Aufruf füllt die Liste
    select.replaceChildren(el('option', { value: '', textContent: t('modellWahl') }));
    try { l = await liste(id, bilder); } catch (e) { fehler = t('listeFehler', { e: e.message }); }
    if (select.dataset.nr !== nr) return fehler;
    for (const m of l) select.append(el('option', { value: m.id, textContent: m.id.replace(/^models\//, '') + (m.sieht === 'unknown' ? ' · ' + t('ungewiss') : '') }));
    select.value = l.some((m) => m.id === wunsch) ? wunsch : '';
    if (!fehler && bilder && !l.length && nutzbar(P.get(id))) fehler = t('keinModell');
    return fehler;
}
async function zeichneModellwahl() {
    const a = $('anbieter'), b = $('anbieter2');
    const aktiv = P.activeModel(), wunschA = a.value || set.anbieter || (aktiv && aktiv.provider) || (P.getKey('google') ? 'google' : 'ollama'), wunschB = b.options.length ? b.value : set.anbieter2 || '';
    const optionen = () => anbieterListe().map((p) => el('option', { value: p.id, textContent: p.name }));
    a.replaceChildren(...optionen()); a.value = anbieterListe().some((p) => p.id === wunschA) ? wunschA : anbieterListe()[0].id;
    b.replaceChildren(el('option', { value: '', textContent: t('gleich') }), ...optionen()); b.value = anbieterListe().some((p) => p.id === wunschB) ? wunschB : '';
    $('m2feld').hidden = !b.value;
    zeichneKosten();
    S.listeFehler = await fuelle($('modell'), a.value, true, $('modell').value || set.modell);
    if (b.value) await fuelle($('modell2'), b.value, false, $('modell2').value || set.modell2);
    zeichneKosten();
}
function zeichneTextKosten() {
    const p = P.get(id2()), grund = sperre(), text = $('textein').value.trim();
    const bereit = !grund && modell2() && text && adresseIm(text) !== text;
    const h = grund || S.listeFehler || '';
    $('hinweis').textContent = h; $('hinweis').hidden = !h;
    $('zdrzeile').hidden = id2() !== 'openrouter';
    let zeile = p.local ? t('lokal') : t('textGeht');
    if (modell2()) {
        const usd = p.local ? 0 : schaetzeLesen(preis(id2(), modell2()), { zeichen: L.GLIEDER_SYSTEM.length + text.length, ausgabeToken: 600 + Math.round(text.length / 3) }).usd;
        zeile += '\n' + (p.local ? t('kostenLokal') : t('kosten', { k: formatUsd(usd, H.lang) }));
    }
    $('kosten').textContent = zeile;
    $('lesen').disabled = !bereit || !!S.lauf;
    $('stopp').hidden = !S.lauf;
}
const preis = (anbieter, modell) => preisFuer(HeinzCaps.data && HeinzCaps.data(), anbieter, modell, P.modelRecord(anbieter, modell));
function schaetzung() {
    const id = $('anbieter').value, m = $('modell').value, p = P.get(id), p2 = P.get(id2());
    let usd = 0;
    if (!p.local) { const x = schaetzeLesen(preis(id, m), { bilder: S.fotos, zeichen: L.LESE_SYSTEM.length + 100, ausgabeToken: 1500 * S.fotos.length }).usd; if (x === null) return null; usd += x; }
    if (!p2.local) { const x = schaetzeLesen(preis(id2(), modell2()), { zeichen: L.GLIEDER_SYSTEM.length + 4000 * S.fotos.length, ausgabeToken: 600 }).usd; if (x === null) return null; usd += x; }
    return usd;
}
function sperre() {
    for (const id of S.textmodus ? [id2()] : [$('anbieter').value, id2()]) {
        const p = P.get(id);
        if (!p.local && !P.onlineAllowed()) return t('online');
        if (p.needsKey && !P.getKey(id)) return t('key');
    }
    return '';
}
function zeichneKosten() {
    if (!$('anbieter').value) return;
    if (S.textmodus) return zeichneTextKosten();
    const p = P.get($('anbieter').value), p2 = P.get(id2()), grund = sperre(), bereit = !grund && $('modell').value && modell2() && S.fotos.length;
    const h = grund || S.listeFehler || '';
    $('hinweis').textContent = h; $('hinweis').hidden = !h;
    $('zdrzeile').hidden = $('anbieter').value !== 'openrouter' && id2() !== 'openrouter';
    let text = p.local ? t('lokal') : t('geht', { n: S.fotos.length });
    if (!p2.local && p.local) text = t('geht2'); else if (!p2.local) text += ' ' + t('geht2');
    if ($('modell').value && modell2()) text += '\n' + (p.local && p2.local ? t('kostenLokal') : t('kosten', { k: formatUsd(schaetzung(), H.lang) }));
    $('kosten').textContent = text;
    $('lesen').disabled = !bereit || !!S.lauf;
    $('stopp').hidden = !S.lauf;
}

/* ---- Einlesen ---- */
async function frage(id, model, messages, extraReq, signal) {
    const p = P.get(id), temp = $('temp').value === '' ? 0.1 : +$('temp').value;
    const req = { model, messages, stream: true, signal, options: { temperature: temp }, ...extraReq };
    if (p.local) {   // Regeln docs/LOKALE_MODELLE.md: gemeinsame Laufzeit, nur ein Modell im Speicher
        const rt = P.runtime(id, model);
        await P.prepare(id, model);
        P.setActiveModel(id, model);
        req.options = { ...rt.options, ...req.options };
        req.keepAlive = rt.keepAlive;
    }
    if (id === 'openrouter' && $('zdr').checked) req.extra = { provider: { zdr: true } };
    P.lastExchange = null;
    const res = await P.chat(id, req);
    const nutzung = (P.lastExchange && P.lastExchange.usage) || {};
    const usd = p.local ? 0 : kostenNachher(preis(id, model), res.stats, nutzung).usd;
    return { text: res.text || '', usd, abgeschnitten: !!(res.stats && res.stats.finishReason === 'length') };
}
const summe = (a, b) => (a === null || b === null ? null : a + b);
async function gliedere(roh, signal) {
    const l = L.zeilen(roh);
    const r = await frage(id2(), modell2(), [{ role: 'system', content: L.GLIEDER_SYSTEM }, { role: 'user', content: '<note>\n' + L.nummeriert(l) + '\n</note>' }], { schema: L.SCHEMA }, signal);
    let o = null;
    try { o = P.parseJson(r.text); } catch { /* unten als unbrauchbar */ }
    return { erg: L.baue(o, l, t('rest')), usd: r.usd };   // eine abgeschnittene Antwort ist kein gültiges JSON
}
const fehlertext = (e) => (e && e.code === 'NO_VISION' ? t('novision') : (e && e.message) || String(e));
async function einlesen() {
    if (S.lauf) return;
    if (lokalBelegt()) { meldung(t('wartetLokal'), 'warn'); return; }
    const ac = new AbortController();
    S.lauf = ac; zeichneKosten(); meldung(t('warte1'));
    merke();
    try {
        const id = $('anbieter').value, model = $('modell').value;
        const images = await Promise.all(S.fotos.map(async (f) => ({ mime: 'image/jpeg', data: await base64(f.blob) })));
        const r = await frage(id, model, [{ role: 'system', content: L.LESE_SYSTEM }, { role: 'user', content: L.leseAuftrag(images.length), images }], {}, ac.signal);
        const l = L.zeilen(r.text);
        if (!l.length) throw new Error(t('leerText'));
        const roh = l.join('\n');
        meldung(t('warte2'));
        let erg = null, usd = r.usd, warum = '';
        try { const g = await gliedere(roh, ac.signal); erg = g.erg; usd = summe(usd, g.usd); if (!erg) warum = 'JSON'; }
        catch (e) { if (ac.signal.aborted) throw e; warum = fehlertext(e); usd = null; }
        const alt = S.ersetzt;   // „Neu einlesen“: dieselbe Notiz, erst „Speichern“ ersetzt sie
        S.entwurf = { id: null, ordner: '', ...(erg || L.rueckfall(l, t('alles'))), rohtext: roh, fotos: S.fotos, modelle: { lesen: id + ' · ' + model, gliedern: id2() + ' · ' + modell2() }, usd, ...(alt ? { id: alt.id, ts: alt.ts, ordner: alt.ordner } : {}) };
        S.stapel = []; S.eigen = false;
        meldung(r.abgeschnitten ? t('abgeschnitten') : warum ? t('gliederFehler', { e: warum }) : t('pruefen'), r.abgeschnitten || warum ? 'warn' : '');
        zeichnePruefen(); zeige('pruefen'); S.geaendert = !!alt; await schreibeEntwurf();
    } catch (e) {
        meldung(ac.signal.aborted ? t('abbruch') : t('fehler', { e: fehlertext(e) }), ac.signal.aborted ? 'warn' : 'err');
    } finally {
        S.lauf = null; zeichneKosten();
    }
}

/* ---- Blätter ---- */
function blattAuf(id) { blattZu(); $(id).classList.add('open'); $('scrim').classList.add('open'); }
function blattZu() { for (const b of document.querySelectorAll('.sheet.open')) b.classList.remove('open'); $('scrim').classList.remove('open'); }
/** Aktionsmenü. eintraege: { text, tun, id, gefahr, sicher: Schlüssel für „nochmal tippen“, aus } */
function menue(titel, eintraege) {
    $('menuetitel').textContent = titel;
    $('menueliste').replaceChildren(...eintraege.filter(Boolean).map((e) => {
        const b = el('button', { type: 'button', textContent: e.text, className: e.gefahr ? 'gefahr' : '', disabled: !!e.aus });
        if (e.id) b.id = e.id;
        let scharf = !e.sicher;
        b.onclick = () => { if (!scharf) { scharf = true; b.textContent = t(e.sicher); return; } blattZu(); e.tun(); };
        return b;
    }));
    blattAuf('menue');
}

/* ---- Prüfen ---- */
function sichere() { S.stapel.push(JSON.stringify(S.entwurf.module)); if (S.stapel.length > 30) S.stapel.shift(); $('zurueck').disabled = false; S.geaendert = true; merkeEntwurf(); }
function aendere(f) { sichere(); f(); zeichneModule(); }
function feld(tag, cls, wert, hinweis, setze) {
    const e = el(tag, { className: cls, value: wert, placeholder: hinweis });
    e.setAttribute('aria-label', hinweis);
    if (tag === 'textarea') e.rows = 1;
    e.onfocus = () => { e.dataset.vorher = e.value; };
    e.oninput = () => { if (e.dataset.vorher !== undefined) { sichere(); delete e.dataset.vorher; } setze(e.value); S.geaendert = true; };
    return e;
}
/** „−“ Feld „+“ ohne Tastatur; gedrückt halten zählt weiter. Tippen ins Feld öffnet die Tastatur wie bisher.
 * Geändert wird erst beim Klick, damit Scrollen, das auf einem Knopf beginnt, nichts verstellt. */
function stepper(eingabe, einheit, art, vorher, setze) {
    const knopf = (richtung, zeichen, titel) => {
        const b = el('button', { type: 'button', className: 'rb-pm', textContent: zeichen });
        b.setAttribute('aria-label', titel);
        let uhr = 0, takt = 0, gehalten = false;
        const tu = () => { const neu = M.stufe(eingabe.value, richtung, einheit(), art); if (neu !== null) { eingabe.value = neu; setze(neu); } };
        const stopp = () => { clearTimeout(uhr); clearInterval(takt); };
        b.addEventListener('pointerdown', () => { stopp(); gehalten = false; uhr = setTimeout(() => { gehalten = true; vorher(); tu(); takt = setInterval(tu, 110); }, 450); });
        for (const e of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(e, stopp);
        b.addEventListener('contextmenu', (e) => e.preventDefault());
        b.onclick = () => { if (gehalten) { gehalten = false; return; } vorher(); tu(); };
        return b;
    };
    return el('div', { className: 'rb-step' }, knopf(-1, '−', t('weniger')), eingabe, knopf(1, '+', t('mehrMenge')));
}

/* ---- Ziehen am Griff: Zutaten und Schritte, auch in ein anderes Modul ---- */
function griff(art, i, j) {
    const g = el('button', { type: 'button', className: 'rb-griff', textContent: '⠿' });
    g.setAttribute('aria-label', t('griff'));
    g.addEventListener('contextmenu', (e) => e.preventDefault());
    g.addEventListener('pointerdown', (start) => {
        start.preventDefault();
        const reihe = g.closest('.rb-z');
        let ziel = null, y = start.clientY;
        const loeschen = () => { for (const e of document.querySelectorAll('.rb-davor, .rb-danach')) e.classList.remove('rb-davor', 'rb-danach'); };
        const suche = () => {
            loeschen(); ziel = null;
            let nah = Infinity;
            for (const e of $('module').querySelectorAll('[data-art="' + art + '"], .rb-plus[data-m]')) {
                const r = e.getBoundingClientRect(), mitte = r.top + r.height / 2, d = Math.abs(y - mitte);
                if (d < nah) { nah = d; ziel = { e, m: Number(e.dataset.m), j: e.dataset.j === undefined ? null : Number(e.dataset.j), nach: e.dataset.j !== undefined && y > mitte }; }
            }
            if (ziel) ziel.e.classList.add(ziel.nach ? 'rb-danach' : 'rb-davor');
        };
        const rollen = setInterval(() => { const d = y < 110 ? -12 : y > window.innerHeight - 130 ? 12 : 0; if (d) { window.scrollBy(0, d); suche(); } }, 30);
        const zieh = (e) => { y = e.clientY; suche(); };
        const fertig = (e) => {
            clearInterval(rollen); loeschen(); reihe.classList.remove('rb-zieht');
            g.removeEventListener('pointermove', zieh); g.removeEventListener('pointerup', fertig); g.removeEventListener('pointercancel', fertig);
            if (e.type !== 'pointerup' || !ziel) return;
            const von = S.entwurf.module[i][art], nach = S.entwurf.module[ziel.m][art];
            let k = ziel.j === null ? nach.length : ziel.j + (ziel.nach ? 1 : 0);
            if (von === nach && k > j) k--;
            if (von === nach && k === j) return;
            aendere(() => { const [x] = von.splice(j, 1); nach.splice(k, 0, x); });
        };
        reihe.classList.add('rb-zieht');
        g.setPointerCapture(start.pointerId);
        g.addEventListener('pointermove', zieh); g.addEventListener('pointerup', fertig); g.addEventListener('pointercancel', fertig);
    });
    return g;
}
const reihe = (cls, art, i, j, ...kinder) => { const r = el('div', { className: cls }, griff(art, i, j), ...kinder); Object.assign(r.dataset, { art, m: i, j }); return r; };
/** Einheit antippen statt tippen. Freitext nur unten im Blatt, die Tastatur kommt erst dort. */
function einheitKnopf(wert, hinweis, setze) {
    const b = el('button', { type: 'button', className: 'rb-einheit', textContent: wert || '–' });
    b.setAttribute('aria-label', hinweis + ': ' + (wert || t('keineEinheit')));
    b.onclick = () => {
        const nimm = (v) => { blattZu(); if (v !== wert) aendere(() => setze(v)); };
        const benutzt = [S.entwurf, ...S.notizen].flatMap((n) => n.module.flatMap((m) => m.zutaten.flatMap((z) => [z.einheit, z.einheit2])));
        const chip = (text, v) => { const c = el('button', { type: 'button', className: 'pill' + (v === wert ? ' acc' : ''), textContent: text }); c.onclick = () => nimm(v); return c; };
        const eigen = el('input', { className: 'inp', type: 'text', autocomplete: 'off', placeholder: t('andereEinheit') });
        eigen.setAttribute('aria-label', t('andereEinheit'));
        const ok = el('button', { type: 'button', className: 'pill rb-ok', textContent: '✓' });
        ok.onclick = () => { if (eigen.value.trim()) nimm(eigen.value.trim()); };
        eigen.onkeydown = (e) => { if (e.key === 'Enter') ok.onclick(); };
        $('menuetitel').textContent = hinweis;
        $('menueliste').replaceChildren(el('div', { className: 'rb-einheiten' }, ...[...new Set([...EINHEITEN, ...benutzt])].filter(Boolean).map((v) => chip(v, v)), chip(t('keineEinheit'), '')),
            el('div', { className: 'rb-ordnerzeile' }, eigen, ok));
        blattAuf('menue');
    };
    return b;
}
const akt = (zeichen, titel, tun) => { const b = el('button', { type: 'button', className: 'rb-akt', textContent: zeichen, title: titel }); b.setAttribute('aria-label', titel); b.onclick = tun; return b; };
const modulName = (m, i) => m.name || t('ohneName', { n: i + 1 });
const istRest = (m) => m.rest || m.name === D.en.rest || m.name === D.de.rest;
const leeresModul = (name) => ({ name, zutaten: [], schritte: [], notiz: '' });
/** Eine Zeile in ein anderes Modul: aus einer Zutat bleibt eine Zutat, aus einem Schritt ein Schritt. */
function zielEintraege(i, nimm) {
    const alle = S.entwurf.module;
    return [...alle.map((n, k) => (k === i || istRest(n) ? null : { text: t('nachModul', { n: modulName(n, k) }), tun: () => aendere(() => nimm(n)) })),
        { text: t('neuModul'), tun: () => aendere(() => { const n = leeresModul(''); alle.push(n); nimm(n); }) }];
}
/** ⋯ einer Zutat oder eines Schritts: verschieben, in ein anderes Modul, entfernen. */
function zeilenMenue(i, art, j) {
    const a = S.entwurf.module[i][art];
    menue(t('zeile'), [
        { text: t('hoch'), aus: j === 0, tun: () => aendere(() => tausche(a, j, j - 1)) },
        { text: t('runter'), aus: j === a.length - 1, tun: () => aendere(() => tausche(a, j, j + 1)) },
        art === 'zutaten' && !hatZwei(S.entwurf.module) ? { text: t('zweite'), tun: () => aendere(() => { a[j].menge2 = ''; a[j].einheit2 = ''; }) } : null,
        ...zielEintraege(i, (n) => n[art].push(...a.splice(j, 1))),
        { text: t('weg'), gefahr: true, tun: () => aendere(() => a.splice(j, 1)) }]);
}
/** Mehrzeiliges Einfügen wird zu mehreren Zeilen. */
function teilePaste(feldchen, liste, j, baue, setze) {
    feldchen.addEventListener('paste', (e) => {
        const l = L.zeilen(e.clipboardData && e.clipboardData.getData('text'));
        if (l.length < 2) return;
        e.preventDefault();
        aendere(() => { const leer = !feldchen.value.trim(); if (leer) setze(baue(l.shift())); liste.splice(j + 1, 0, ...l.map(baue)); });
    });
}
function zeileZutat(m, i, z, j) {
    const menge = feld('input', 'rb-menge', z.menge, t('menge'), (v) => { z.menge = v; });
    // Ziffernblock nur, solange die Menge eine einfache Zahl ist („1/2“ oder „2-3“ brauchen die Tastatur)
    const mengeFeld = (feldchen, einheitFn, setze) => stepper(feldchen, einheitFn, 'menge', () => sichere(), (v) => { delete feldchen.dataset.vorher; setze(v); });
    menge.placeholder = '–';
    menge.inputMode = /^\d*(?:[.,]\d*)?$/.test(z.menge) ? 'decimal' : 'text';
    const einheit = einheitKnopf(z.einheit, t('einheit'), (v) => { z.einheit = v; });
    const zweite = [];
    if (hatZwei(S.entwurf.module)) {
        const m2 = feld('input', 'rb-menge', z.menge2 || '', t('menge2'), (v) => { z.menge2 = v; });
        m2.placeholder = '–';
        const e2 = einheitKnopf(z.einheit2 || '', t('einheit2'), (v) => { z.einheit2 = v; });
        zweite.push(mengeFeld(m2, () => z.einheit2 || '', (v) => { z.menge2 = v; }), e2);
    }
    const name = feld('textarea', 'rb-name', z.name, t('name'), (v) => { z.name = v; });
    teilePaste(name, m.zutaten, j, L.zutat, (neu) => Object.assign(z, neu));
    return reihe('rb-z rb-zutat' + (zweite.length ? ' rb-2sp' : ''), 'zutaten', i, j, mengeFeld(menge, () => z.einheit, (v) => { z.menge = v; }), einheit, ...zweite, name, akt('⋯', t('zeile'), () => zeilenMenue(i, 'zutaten', j)));
}
function zeileSchritt(m, i, s, j) {
    const f = feld('textarea', 'rb-text', s, t('schritt'), (v) => { m.schritte[j] = v; });
    teilePaste(f, m.schritte, j, (x) => x, (neu) => { m.schritte[j] = neu; });
    return reihe('rb-z rb-schritt', 'schritte', i, j, el('span', { className: 'rb-nr', textContent: (j + 1) + '.' }), f, akt('⋯', t('zeile'), () => zeilenMenue(i, 'schritte', j)));
}
function modulMenue(m, i) {
    const alle = S.entwurf.module, zeilen = L.zeilen(m.notiz);
    menue(modulName(m, i), [
        { text: t('hoch'), aus: i === 0, tun: () => aendere(() => tausche(alle, i, i - 1)) },
        { text: t('runter'), aus: i === alle.length - 1, tun: () => aendere(() => tausche(alle, i, i + 1)) },
        m.notiz || m.notizOffen ? null : { text: t('notizDazu'), tun: () => { m.notizOffen = true; zeichneModule(); } },
        zeilen.length ? { text: t('alsZutaten'), tun: () => aendere(() => { m.zutaten.push(...zeilen.map(L.zutat)); m.notiz = ''; }) } : null,
        zeilen.length ? { text: t('alsSchritte'), tun: () => aendere(() => { m.schritte.push(...zeilen); m.notiz = ''; }) } : null,
        alle.filter((x) => !istRest(x)).length > 1 && !istRest(m) ? { text: t('eigene'), tun: () => lagereAus(i) } : null,
        { text: t('weg'), gefahr: true, tun: () => aendere(() => alle.splice(i, 1)) }]);
}
/** „Nicht zugeordnet“: jede Restzeile wandert mit einem Ziel-Tipp in ein Modul. */
function zeichneRest(m, i) {
    const zeilen = L.zeilen(m.notiz);
    const raus = (k) => { zeilen.splice(k, 1); m.notiz = zeilen.join('\n'); if (!m.notiz && !m.zutaten.length && !m.schritte.length) S.entwurf.module.splice(S.entwurf.module.indexOf(m), 1); };
    const reihen = zeilen.map((z, k) => {
        const b = el('button', { type: 'button', className: 'rb-ziel', textContent: t('ziel1') });
        b.onclick = () => menue(z, zielEintraege(i, (n) => { const x = L.zutat(z); if (x.menge) n.zutaten.push(x); else n.schritte.push(z); raus(k); }));
        const f = feld('textarea', 'rb-restzeile', z, t('notiz'), (v) => { zeilen[k] = v.replace(/\n/g, ' '); m.notiz = zeilen.join('\n'); });
        return el('div', { className: 'rb-z' }, f, b, akt('×', t('weg'), () => aendere(() => raus(k))));
    });
    return el('div', { className: 'rb-modul rb-rest' }, el('div', { className: 'rb-kopf' }, el('span', { className: 'rb-mname', textContent: m.name }), akt('⋯', t('modulMenue'), () => modulMenue(m, i))),
        ...m.zutaten.map((z, j) => zeileZutat(m, i, z, j)), ...m.schritte.map((s, j) => zeileSchritt(m, i, s, j)), ...reihen);
}
function plusReihe(i, ...knoepfe) { const r = el('div', { className: 'rb-plus' }, ...knoepfe); r.dataset.m = i; return r; }
function zeichneModul(m, i) {
    if (istRest(m)) return zeichneRest(m, i);
    const alle = S.entwurf.module;
    const kopf = el('div', { className: 'rb-kopf' }, feld('input', 'rb-mname', m.name, t('modulName'), (v) => { m.name = v; }));
    if (i > 0) kopf.append(akt('⤒', t('merge'), () => aendere(() => { const o = alle[i - 1]; o.zutaten.push(...m.zutaten); o.schritte.push(...m.schritte); o.notiz = [o.notiz, m.notiz].filter(Boolean).join('\n'); alle.splice(i, 1); })));
    kopf.append(akt('⋯', t('modulMenue'), () => modulMenue(m, i)));
    const plus = (name, tun) => { const b = el('button', { type: 'button', textContent: '+ ' + name }); b.onclick = () => aendere(tun); return b; };
    return el('div', { className: 'rb-modul' }, kopf,
        ...m.zutaten.map((z, j) => zeileZutat(m, i, z, j)), ...m.schritte.map((s, j) => zeileSchritt(m, i, s, j)),
        ...(m.notiz || m.notizOffen ? [feld('textarea', 'rb-notizfeld', m.notiz, t('notiz'), (v) => { m.notiz = v; })] : []),
        plusReihe(i, plus(t('zutat'), () => m.zutaten.push({ menge: '', einheit: '', name: '' })), plus(t('schritt'), () => m.schritte.push(''))));
}
function zeichneModule() {
    const g = T.gruppen(S.entwurf.module);
    $('teilen').hidden = !g.length;
    $('teilentext').textContent = g.length ? t('teilen', { n: g.length }) : '';
    $('module').replaceChildren(...S.entwurf.module.map(zeichneModul));
}
const neueId = (i = 0) => 'n' + (Date.now() + i).toString(36) + Math.floor(Math.random() * 1296).toString(36);
/** Ein Modul als eigene Notiz sofort speichern und aus der offenen nehmen. */
async function lagereAus(i) {
    liesKopf();
    const m = S.entwurf.module[i], jetzt = Date.now();
    const [n] = T.teile({ ...S.entwurf, fotos: S.entwurf.fotos }, [[{ ...m, name: m.name || S.entwurf.titel }]]);
    try { await DB.lege({ ...n, id: neueId(), ts: jetzt, geaendert: jetzt, usd: 0 }); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    await ladeNotizen();
    aendere(() => S.entwurf.module.splice(i, 1));
    meldung(t('ausgelagert', { n: n.titel }));
}
/** Alle erkannten Rezepte als eigene Notizen speichern; die erste behält die Kennung der offenen. */
async function teileAlle() {
    liesKopf();
    const e = S.entwurf, jetzt = Date.now(), l = T.teile(e, T.gruppen(e.module));
    clearTimeout(entwurfUhr);
    try {
        for (const [i, n] of l.entries()) await DB.lege({ ...n, id: (i === 0 && e.id) || neueId(i), ts: (i === 0 && e.ts) || jetzt + i, geaendert: jetzt });
    } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    DB.dauerhaft();
    if (S.eigen) await vergissEntwurf();
    if (S.vonHand) await streiche(S.vonHand);
    await ladeNotizen();
    ende(t('geteilt', { n: l.length }));
}
const EINHEITEN = ['g', 'ml', 'Tropfen', '%', 'EL', 'TL', 'Stk.', 'Prise', 'Msp.', 'kg', 'l', 'Tasse'];
const optionen = (id, werte) => $(id).replaceChildren(...[...new Set(werte)].filter(Boolean).map((value) => el('option', { value })));
/** Vorschläge für das Wort hinter dem letzten Komma. */
function zeichneWortliste() {
    const v = $('worte').value, k = v.lastIndexOf(','), vorn = k < 0 ? '' : v.slice(0, k + 1) + ' ';
    optionen('wortliste', SU.schlagworte(S.notizen).map((s) => vorn + s));
}
function zeichnePruefen() {
    const e = S.entwurf;
    S.geaendert = false;
    $('bilder').replaceChildren(...e.fotos.map(vorschau));
    $('neulesen').hidden = !e.fotos.length;
    $('roh').value = e.rohtext; $('titel').value = e.titel; $('ordner').value = e.ordner; $('worte').value = e.schlagworte.join(', ');
    $('titel').placeholder = t('titelHinweis'); $('ordner').placeholder = t('ordnerHinweis'); $('worte').placeholder = t('worteHinweis');
    for (const [id, k] of [['titel', 'titel'], ['ordner', 'ordner'], ['worte', 'worte'], ['art', 'art']]) $(id).setAttribute('aria-label', t(k));
    $('art').replaceChildren(...L.ARTEN.map((a) => el('option', { value: a, textContent: t(a) }))); $('art').value = e.art;
    optionen('titelliste', S.notizen.map((n) => n.titel));
    zeichneWortliste();
    $('danach').textContent = e.usd === 0 || e.usd === undefined ? '' : t('danach', { k: formatUsd(e.usd, H.lang) });
    $('zurueck').disabled = !S.stapel.length;
    zeichneModule();
}
function liesKopf() {
    const e = S.entwurf;
    e.titel = $('titel').value.trim(); e.ordner = L.ordnerPfad($('ordner').value); e.art = $('art').value; e.rohtext = $('roh').value;
    e.schlagworte = $('worte').value.split(',').map((s) => s.trim()).filter(Boolean);
}
function bearbeite(n) {
    S.entwurf = JSON.parse(JSON.stringify({ ...n, fotos: [] }));
    S.entwurf.fotos = n.fotos; S.stapel = []; S.eigen = false;
    meldung(S.rest ? t('ersetzt') : '', 'warn'); zeichnePruefen(); zeige('pruefen');
}
/** Die Fotos der offenen Notiz noch einmal lesen lassen, zum Beispiel mit einem anderen Modell. */
function neuEinlesen() {
    liesKopf();
    const e = S.entwurf;
    S.ersetzt = e.id ? { id: e.id, ts: e.ts, ordner: e.ordner } : null;
    S.fotos = e.fotos.slice();
    textModus(false); meldung(''); zeige('neu'); zeichneFotos(); zeichneModellwahl();
}
/** Arbeit am Entwurf beenden: zur Leseansicht von `notiz`, sonst zur Liste. */
function ende(text, notiz) {
    clearTimeout(entwurfUhr); entwurfUhr = 0; S.ersetzt = null;
    S.entwurf = null; S.vonHand = ''; textModus(false); S.fotos = []; S.stapel = []; S.geaendert = false; S.eigen = false;
    for (const u of S.urls.splice(0)) URL.revokeObjectURL(u);
    zeichneListe();
    if (notiz) zeigeNotiz(notiz); else { S.notiz = null; zeige('liste'); }
    meldung(text || '');
}
/** Verwerfen oder ohne Änderung zurück: eine gespeicherte Notiz bleibt, wie sie war. */
async function verlasse() {
    const e = S.entwurf;
    if (S.eigen) await vergissEntwurf();
    ende('', e && e.id ? S.notizen.find((n) => n.id === e.id) : null);
}
async function speichern() {
    liesKopf();
    const e = S.entwurf, jetzt = Date.now(), neu = !e.id;
    const n = { ...e, id: e.id || 'n' + jetzt.toString(36) + Math.floor(Math.random() * 1296).toString(36), ts: e.ts || jetzt, geaendert: jetzt };
    delete n.ungeprueft;
    clearTimeout(entwurfUhr);
    try { await DB.lege(n); } catch (x) { meldung(t('speicher', { e: (x && x.message) || x }), 'err'); return; }
    DB.dauerhaft();
    if (S.eigen) await vergissEntwurf();
    await ladeNotizen();
    ende(t('gespeichert'), neu ? null : n);
}
/** Zweimal tippen für alles, was nicht zurückzuholen ist. */
function zweimal(knopf, schrift, frageKey, tun) {
    let bis = 0;
    knopf.onclick = () => {
        if (Date.now() > bis) { bis = Date.now() + 4000; const alt = schrift.textContent; schrift.textContent = t(frageKey); setTimeout(() => { if (schrift.textContent === t(frageKey)) schrift.textContent = alt; }, 4000); return; }
        bis = 0; tun();
    };
}
async function loesche() {
    const id = S.entwurf.id;
    try { await DB.loesche(id); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    if (S.eigen || (S.rest && S.rest.notizId === id)) await vergissEntwurf();
    await ladeNotizen(); ende(t('geloescht'));
}
async function loescheAusListe(n) {
    try { await DB.loesche(n.id); } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    if (S.rest && S.rest.notizId === n.id) await vergissEntwurf();
    await ladeNotizen(); meldung(t('geloescht'));
}
/** Was gerade im Editor steht, als Notiz (für Export und Kopieren). */
function stand() { liesKopf(); return { ...S.entwurf, ts: S.entwurf.ts || Date.now() }; }
function editorMenue() {
    const e = S.entwurf, ohneFrage = e.id && !S.geaendert;
    menue(t('mehr'), [
        { id: 'export', text: t('export'), tun: () => exportiere(stand()) },
        { id: 'kopieren', text: t('kopieren'), tun: () => kopiere(stand()) },
        { id: 'verwerfen', text: t(e.id ? 'zuruecktext' : 'verwerfen'), sicher: ohneFrage ? '' : 'sicher', tun: verlasse },
        e.id ? { id: 'loeschen', text: t('loeschen'), gefahr: true, sicher: 'loeschSicher', tun: loesche } : null]);
}
function leseMenue() {
    menue(t('mehr'), [
        { id: 'export', text: t('export'), tun: () => exportiere(S.notiz) },
        { id: 'kopieren', text: t('kopieren'), tun: () => kopiere(S.notiz) },
        { id: 'jsoneine', text: 'JSON', tun: () => exportiereJson([S.notiz]) }]);
}

function lade(inhalt, typ, name) {
    const a = el('a', { href: URL.createObjectURL(new Blob([inhalt], { type: typ })), download: name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function exportiereJson(notizen) {
    const mitFotos = await Promise.all(notizen.map(async (n) => ({ ...n, fotos: await Promise.all(n.fotos.map(async (f) => ({ data: await base64(f.blob), w: f.w, h: f.h }))) })));
    lade(JSON.stringify(A.packe(mitFotos)), 'application/json', notizen.length === 1 ? SU.dateiName(notizen[0].titel).replace(/md$/, 'json') : 'rezeptblock.json');
}
async function importiere(datei) {
    let l = null;
    try { l = A.entpacke(JSON.parse(await datei.text())); } catch { /* unten */ }
    blattZu();
    if (!l) { meldung(t('keineDatei'), 'err'); return; }
    let neu = 0;
    try {
        for (const n of l) {
            if (!A.uebernehmen(n, S.notizen.find((x) => x.id === n.id))) continue;
            const fotos = n.fotos.map((f) => ({ w: f.w, h: f.h, blob: new Blob([Uint8Array.from(atob(f.data), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }) }));
            await DB.lege({ ...n, fotos }); neu++;
        }
    } catch (x) { meldung(t('speicher', { e: x.message }), 'err'); return; }
    await ladeNotizen();
    meldung(t('importiert', { n: neu, u: l.length - neu }));
}

/* ---- Einstellungen: Sprache, Online, Gemini-Schlüssel (nur auf diesem Gerät, HeinzProviders/heinz_keys) ---- */
function zeichneEinst() {
    $('online').checked = P.onlineAllowed();
    $('kstand').textContent = t(P.getKey('google') ? 'kda' : 'kfehlt');
    $('kweg').hidden = !P.getKey('google');
    $('schluessel').value = ''; $('schluessel').placeholder = P.getKey('google') ? '••••••••' : 'API-Key';
    $('schluessel').setAttribute('aria-label', 'API-Key');
    for (const b of document.querySelectorAll('[data-sprache]')) b.classList.toggle('acc', b.dataset.sprache === H.lang);
}
function nachSchluessel() { S.listen = {}; if (S.ansicht === 'neu') zeichneModellwahl(); }
async function teste() {
    const neu = $('schluessel').value.trim();
    if (neu) P.setKey('google', neu);
    zeichneEinst(); nachSchluessel();
    if (!P.getKey('google')) return;
    if (!P.onlineAllowed()) { $('kstand').textContent = t('konline'); return; }
    $('kstand').textContent = t('ktest');
    try { const l = await P.models('google'); $('kstand').textContent = t('kok', { n: l.length }); }
    catch (x) { $('kstand').textContent = t('kfehler', { e: fehlertext(x) }); }
}

let ersetzenBis = 0;
async function neuGliedern() {
    if (S.lauf) return;
    if (S.geaendert && Date.now() > ersetzenBis) { ersetzenBis = Date.now() + 4000; meldung(t('ersetzen'), 'warn'); return; }
    ersetzenBis = 0;
    const grund = sperre();
    if (grund || !modell2()) { meldung(grund || t('modellWahl'), 'warn'); return; }
    liesKopf();
    const ac = new AbortController(), e = S.entwurf;
    S.lauf = ac; $('neugliedern').disabled = true; meldung(t('warte2'));
    try {
        const g = await gliedere(e.rohtext, ac.signal);
        if (S.entwurf !== e) return;
        if (!g.erg) { meldung(t('gliederFehler', { e: 'JSON' }), 'warn'); return; }
        sichere();
        Object.assign(e, { module: g.erg.module, art: g.erg.art, schlagworte: g.erg.schlagworte, titel: e.titel || g.erg.titel, usd: summe(e.usd === undefined ? 0 : e.usd, g.usd) });
        const stapel = S.stapel.slice();
        zeichnePruefen(); S.stapel = stapel; $('zurueck').disabled = false; S.geaendert = true; merkeEntwurf(); meldung(t('pruefen'));
    } catch (x) { meldung(t('fehler', { e: fehlertext(x) }), 'err'); }
    finally { S.lauf = null; $('neugliedern').disabled = false; }
}

/* ---- Start ---- */
function sprache() {
    for (const e of document.querySelectorAll('[data-i]')) e.textContent = t(e.dataset.i);
    beschrifteModus();
    for (const [id, k] of [['zahnrad', 'einstellungen'], ['galerie', 'galerie'], ['ordnenauf', 'ordnen'], ['textquelle', 'textLink'], ['mehr', 'mehr'], ['mehrblatt', 'mehr'], ['zurueck', 'rueck']]) { $(id).title = t(k); $(id).setAttribute('aria-label', t(k)); }
    zeichneEinst();
    zeichneListe();
    if (S.ansicht === 'lesen') zeichneBlatt();
    if (S.ansicht === 'neu') zeichneModellwahl();
    if (S.ansicht === 'pruefen') { liesKopf(); const g = S.geaendert; zeichnePruefen(); S.geaendert = g; }
}
async function start() {
    await HeinzStore.open();
    set = HeinzStore.get(SET, {}) || {};
    try { await HeinzCaps.load(); } catch { /* ohne Daten: Preis unbekannt */ }
    $('temp').value = set.temp !== undefined && set.temp !== '' ? set.temp : 0.1;
    $('kante').value = set.kante || 1600;
    $('zdr').checked = set.zdr !== false;
    sprache();
    H.onLang(sprache);
    H.enhanceSelects();

    const kamera = () => $('ein-kamera').click(), galerie = () => $('ein-galerie').click();
    $('foto').onclick = kamera; $('mehrfoto').onclick = kamera; $('galerie').onclick = galerie; $('mehrgalerie').onclick = galerie;
    for (const id of ['ein-kamera', 'ein-galerie']) $(id).onchange = () => { const f = [...$(id).files]; $(id).value = ''; nimmDateien(f); };
    $('anbieter').onchange = () => { $('modell').value = ''; set.modell = ''; zeichneModellwahl().then(merke); };
    $('anbieter2').onchange = () => { $('modell2').value = ''; set.modell2 = ''; zeichneModellwahl().then(merke); };
    for (const id of ['modell', 'modell2', 'zdr', 'temp', 'kante']) $(id).onchange = () => { merke(); zeichneKosten(); };
    $('lesen').onclick = () => (S.textmodus ? gliedereText() : einlesen());
    $('textquelle').onclick = textOeffnen;
    $('schnell').onchange = () => { set.schnell = $('schnell').checked; HeinzStore.set(SET, set); zeichneSchlange(); if (set.schnell) nochmal(); };
    $('jetzt').onclick = nochmal;
    $('ungepr').onclick = () => { S.nurUngeprueft = !S.nurUngeprueft; zeichneTreffer(); };
    window.addEventListener('online', nochmal);
    window.addEventListener('offline', zeichneSchlange);
    $('textein').oninput = () => { if (!$('textein').value.trim()) S.quelle = null; zeichneText(); };
    $('einfuegen').onclick = ausAblage;
    $('holen').onclick = holeSeite;
    $('stopp').onclick = () => S.lauf && S.lauf.abort();
    zweimal($('abbrechen'), $('abbrechen').querySelector('span'), 'sicher', () => { if (S.lauf) S.lauf.abort(); ende(); });
    for (const id of ['titel', 'ordner', 'worte', 'roh', 'art']) $(id).addEventListener('input', () => { S.geaendert = true; });
    $('worte').addEventListener('input', zeichneWortliste);
    $('v-pruefen').addEventListener('input', () => { S.geaendert = true; merkeEntwurf(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && entwurfUhr) schreibeEntwurf(); });
    $('suche').oninput = zeichneTreffer; $('ford').onchange = zeichneTreffer; $('fart').onchange = zeichneTreffer; $('fwort').onchange = zeichneTreffer;
    $('ordnenauf').onclick = oeffneOrdnen;
    $('waehlen').onclick = () => beginneWahl();
    $('wahlende').onclick = endeWahl;
    $('wahlalle').onclick = waehleAlle;
    $('wahlschieben').onclick = () => ordnerWahl([...S.wahl]);
    $('wahlweg').onclick = () => menue(t('wegN', { n: S.wahl.size }), [{ text: t('loeschen'), gefahr: true, sicher: 'loeschSicher', tun: async () => {
        const ids = [...S.wahl]; S.wahl = null;
        for (const n of S.notizen.filter((x) => ids.includes(x.id))) await loescheAusListe(n);
    } }]);
    $('anlegen').onclick = legeAn;
    $('neuordner').addEventListener('keydown', (e) => { if (e.key === 'Enter') legeAn(); });
    $('scrim').onclick = blattZu;
    for (const b of document.querySelectorAll('[data-zu]')) b.onclick = blattZu;
    document.querySelector('#app-header a').addEventListener('click', (e) => { if (S.ansicht !== 'liste' || offen() || S.wahl) { e.preventDefault(); zurueckSchritt(); } });
    window.addEventListener('popstate', async () => {
        if (S.ansicht === 'liste' && !offen() && !S.wahl) { history.back(); return; }
        await zurueckSchritt();
        if (S.ansicht !== 'liste' || S.wahl) wache();
    });
    $('zahnrad').onclick = () => { zeichneEinst(); blattAuf('einst'); };
    for (const b of document.querySelectorAll('[data-sprache]')) b.onclick = () => { if (b.dataset.sprache !== H.lang) H.toggleLang(); };
    $('online').onchange = () => { P.setOnlineAllowed($('online').checked); nachSchluessel(); zeichneKosten(); nochmal(); };
    $('testen').onclick = teste;
    $('kweg').onclick = () => { P.setKey('google', ''); zeichneEinst(); nachSchluessel(); };
    $('jsonaus').onclick = () => exportiereJson(S.notizen);
    $('jsonein').onclick = () => $('ein-json').click();
    $('ein-json').onchange = () => { const f = $('ein-json').files[0]; $('ein-json').value = ''; if (f) importiere(f); };
    $('zurliste').onclick = () => ende();
    $('bearbeiten').onclick = () => bearbeite(S.notiz);
    $('mehrblatt').onclick = leseMenue;
    $('mehr').onclick = editorMenue;
    $('teilen').onclick = teileAlle;
    $('weiter').onclick = setzeFort;
    $('neumodul').onclick = () => aendere(() => S.entwurf.module.push({ name: '', zutaten: [], schritte: [], notiz: '' }));
    $('zurueck').onclick = () => { if (!S.stapel.length) return; S.entwurf.module = JSON.parse(S.stapel.pop()); $('zurueck').disabled = !S.stapel.length; zeichneModule(); merkeEntwurf(); };
    $('neugliedern').onclick = neuGliedern;
    $('neulesen').onclick = neuEinlesen;
    $('speichern').onclick = speichern;
    $('voll').onclick = () => { $('voll').hidden = true; };
    window.addEventListener('beforeunload', (e) => { if (S.entwurf && (!S.entwurf.id || S.geaendert)) { schreibeEntwurf(); e.preventDefault(); } });

    await ladeNotizen();
    if (!P.getKey('google') && !P.getKey('openrouter') && !set.einstGesehen) {   // Erststart ohne Schlüssel: Einstellungen zeigen
        set.einstGesehen = true; HeinzStore.set(SET, set); zeichneEinst(); blattAuf('einst');
    }
    document.documentElement.dataset.rezeptblock = 'ready';
    if (S.schlange.length) nochmal();
}
start();
