/* lib/chat/base.js – Brücke zu den klassischen Bibliotheken (window.*) und kleine Helfer des Chat.
 * ES module (docs/MODULE.md). Imports only the libraries under lib/. The only place of the chat that reads window.* globals of the classic libraries
 * (lib/core.js, providers.js, store.js); every other file imports from here. When a library becomes a module
 * (docs/agent/AUFTRAG_Fundament.md step 4), only these lines change to imports. */

import { HeinzProviders as PV, HeinzCaps } from '../providers.js';
import { HeinzStore } from '../store.js';
import { halt, kiStimmeText, vorlesen } from '../shared/antwort_vorlesen.js';
export { halt, kiStimmeText, vorlesen };
import { HeinzPersonas } from '../personas.js';
import { HeinzSprache } from '../sprache.js';
import { HeinzBegruessung } from '../begruessung.js';
import { HeinzDiff } from '../diffwort.js';
import { savedRow } from '../shared/conversations.js';
import { bindLongPress, openOrClose } from '../shared/selection.js';
import { HeinzMarkdown, onCodeCopy } from '../shared/markdown.js';
import { HeinzWissen } from '../wissen/index.js';
import { baueAnhang } from '../shared/bild.js';
import { vorlageFehler } from '../shared/vorlage.js';
import { baueErzeugen, bildAuftrag, kiVerlauf, kiKosten, kiMarkdown, kiText, kontextMitBildNotiz } from '../shared/erzeugen.js';
import { baueSeitenleiste } from '../shared/seitenleiste.js';
import { neueMeldungen } from '../shared/meldungen.js';
import { baueGlocke } from '../shared/glocke.js';
import { entwurfLesen, entwurfLoeschen, entwurfWaechter } from '../shared/entwurf.js';
import { baueSchalter, chipListe, frageFuerSuche, quellenKurz, systemMit, wissenZustand } from '../shared/wissen-schalter.js';
import { haltWach, setzeVibration, tipp, vibrationAn } from '../shared/haptik.js';
import * as Teilen from '../shared/teilen.js';

export { vorlageFehler, kiVerlauf, bildAuftrag, neueMeldungen, baueGlocke, baueAnhang, baueErzeugen, kiKosten, kiMarkdown, kiText, kontextMitBildNotiz, PV, HeinzCaps, HeinzStore, HeinzPersonas, HeinzBegruessung, HeinzDiff, HeinzSprache, HeinzWissen, entwurfLesen, entwurfLoeschen, entwurfWaechter, baueSeitenleiste, baueSchalter, chipListe, frageFuerSuche, quellenKurz, systemMit, wissenZustand };
export { haltWach, setzeVibration, tipp, vibrationAn, Teilen };
export const Heinz = window.Heinz;   // lib/core.js: classic head script (theme and language before the first paint)

export const $ = function (id) { return document.getElementById(id); };
export const esc = Heinz.esc;

// Markdown wie im Dashboard (lib/shared/markdown.js)
export const md = HeinzMarkdown.parse;
export { onCodeCopy, savedRow, bindLongPress, openOrClose };
