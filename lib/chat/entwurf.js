/* lib/chat/entwurf.js – Entwurf des Heinz Chat: die angefangene Nachricht und die Scrollposition überleben App-Wechsel und Seitenwechsel
 * (Strang AIUIheinz-Fix-Zustand, docs/agent/AUFTRAG_Fix_Zustand.md; Speicher und Wächter: lib/shared/entwurf.js, Schlüssel `heinz_entwurf_chat`).
 * ES module (docs/MODULE.md). main.js ruft `entwurfStart` nach dem ersten Zeichnen. Die offene Unterhaltung selbst liegt schon in `heinz_slim_chats` und kommt von allein zurück;
 * der Entwurf trägt nur, was dort fehlt: den Text im Eingabefeld und die Stelle in der Unterhaltung. Ein Entwurf entsteht nur bei Text im Eingabefeld: Absenden leert ihn.
 * Der Heinz Chat hat keine eigenen Einstellungen (Konfiguration kommt von außen), also gibt es hier nichts zu überschreiben. */

import { $, entwurfLesen, entwurfLoeschen, entwurfWaechter } from './base.js';
import { autosize } from './send.js';
import { t } from './i18n.js';
import { state } from './state.js';

const SEITE = 'chat';
let waechter = null, aktiv = false;

export function entwurfSammeln() {
    const eingabe = $('q').value;
    if (!eingabe.trim()) return null;
    const log = $('log');
    return { v: 1, eingabe: eingabe, chatId: state.S ? (state.S.chat || 0) : 0, scroll: { top: Math.round(log.scrollTop), unten: log.scrollHeight - log.scrollTop - log.clientHeight < 60 } };
}
export function entwurfHinweis() {
    $('draft-t').textContent = t('draftRestored'); $('draft-no').textContent = t('draftDiscard');
    $('draft-note').hidden = !aktiv;
}
export function entwurfStart() {
    const d = entwurfLesen(SEITE);
    if (d && d.v === 1 && typeof d.eingabe === 'string' && d.eingabe.trim()) {
        $('q').value = d.eingabe; autosize();
        if (d.scroll && !d.scroll.unten && (d.chatId || 0) === (state.S.chat || 0) && state.msgs.length) $('log').scrollTop = d.scroll.top;
        aktiv = true; entwurfHinweis();
        $('draft-no').onclick = function () {
            aktiv = false; $('draft-note').hidden = true;
            $('q').value = ''; autosize();
            waechter.jetzt();   // leeres Eingabefeld: der Entwurf wird gelöscht
        };
    }
    waechter = entwurfWaechter({ seite: SEITE, sammle: entwurfSammeln });
}
