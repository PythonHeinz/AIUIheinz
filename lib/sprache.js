/* lib/sprache.js – Sprachzeile und Laune-Zeile pro Nachricht (docs/PERSONEN.md, Heinz v4.2). Blatt: importiert nichts.
 *
 * Der Systemprompt einer Person bleibt fest; was pro Nachricht wechselt, hängt der Code als letzte Zeile an (so getestet am Handy, E4B):
 *   - Sprachzeile: erkennt die Sprache der letzten Nachricht (de oder en) und wählt die Zeile der Person samt Startwort (Heinz: „Digger,“ / „Dude,“).
 *     Ohne eindeutiges Ergebnis (kurzer Text, gleich viele Treffer) gilt die Sprache der Oberfläche.
 *   - Laune-Zeile: die Ausnahme (Heinz ist einmal weich), per Zufall, nie zweimal hintereinander (Mindestabstand), Zähler in heinz_laune.
 * Das Modell entscheidet nichts davon; es setzt nur die Zeile um.
 *
 *   HeinzSprache.erkenne(text, rueck)      -> 'de' | 'en'
 *   HeinzSprache.zeile(person, lang)       -> Sprachzeile der Person oder ''
 *   HeinzSprache.laune(person)             -> Laune-Zeile (würfelt, zählt) oder ''
 *   HeinzSprache.anhang(person, text, rueck) -> Sprachzeile plus ggf. Laune-Zeile (Zeilen durch Leerzeichen getrennt) oder ''
 *   HeinzSprache.zufall                    -> Zufallsquelle (Tests ersetzen sie)
 * `person` ist, was HeinzPersonas.get liefert (Feld `lines`); ohne `lines` bleibt alles leer. */
export const HeinzSprache = (function (global) {
    'use strict';
    var KEY = 'heinz_laune';
    // Eindeutige Funktionswörter je Sprache (Wörter, die in beiden Sprachen vorkommen, fehlen mit Absicht)
    var DE = 'der die das den dem des und ich du er sie ihr wir ist sind bin bist war hat hast haben habe kann kannst nicht kein keine ein eine einen einem mit von zu zum zur auf für über um bei nach aus wie was wer wo wann warum wieso welche ob oder aber auch noch schon nur mal bitte mein meine mir mich dir dich uns euch es im am wird wenn dann dass weil als so sehr viel mehr gibt gib nenn schreib erzähl mach viele hallo guten morgen abend danke ja nein gut tag'.split(' ');
    var EN = 'the a an and you your i me my we are is am was were have has had can could would should will do does did not no with from to for of about on at by what how why who where when which whether or but also still just please this that these those it its in as if then than because so very much more there here tell give write make hello good morning evening thanks thank yes'.split(' ');
    var SDE = {}, SEN = {};
    DE.forEach(function (w) { SDE[w] = 1; });
    EN.forEach(function (w) { SEN[w] = 1; });
    Object.keys(SDE).forEach(function (w) { if (SEN[w]) { delete SDE[w]; delete SEN[w]; } });   // in beiden Listen: zählt für keine Sprache
    function erkenne(text, rueck) {
        var fb = rueck === 'de' ? 'de' : 'en';
        var s = String(text || '').toLowerCase();
        var tok = s.match(/[a-zäöüß']+/g) || [], de = 0, en = 0;
        for (var i = 0; i < tok.length; i++) {
            var w = tok[i];
            if (SDE[w]) de++;
            if (SEN[w]) en++;
        }
        var um = s.match(/[äöüß]/g); if (um) de += 2 * um.length;
        if (de > en) return 'de';
        if (en > de) return 'en';
        return fb;
    }
    function zeile(person, lang) { var L = person && person.lines; return L && L[lang] ? L[lang] : ''; }
    function lesen() { try { var v = JSON.parse(global.localStorage.getItem(KEY) || 'null'); return v && typeof v.seit === 'number' ? v : { seit: 0 }; } catch (e) { return { seit: 0 }; } }
    function schreiben(v) { try { global.localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ohne Ablage zählt der Zähler nicht weiter */ } }
    function laune(person) {
        var L = person && person.lines; if (!L || !L.laune) return '';
        var chance = typeof L.launeChance === 'number' ? L.launeChance : 0.04, abstand = typeof L.launeAbstand === 'number' ? L.launeAbstand : 10;
        var seit = lesen().seit + 1, treffer = seit > abstand && api.zufall() < chance;
        schreiben({ seit: treffer ? 0 : seit });
        return treffer ? L.laune : '';
    }
    function anhang(person, text, rueck) {
        if (!person || !person.lines) return '';
        return [zeile(person, erkenne(text, rueck)), laune(person)].filter(Boolean).join(' ');
    }
    var api = { erkenne: erkenne, zeile: zeile, laune: laune, anhang: anhang, zufall: function () { return Math.random(); } };
    return global.HeinzSprache = api;
})(typeof window !== 'undefined' ? window : globalThis);
