/* lib/dashboard/base.js – Brücke zu den Bibliotheken unter lib/ und kleine Helfer der Seite.
 * ES module (docs/MODULE.md). Imports only the libraries under lib/ (which import nothing). This is the only place of the dashboard that imports the libraries or reads window.Heinz (lib/core.js, the classic head script);
 * every other file imports from here. */

import { HeinzProviders as PV, HeinzCaps } from '../providers.js';
import { HeinzStore } from '../store.js';
import { halt, kiStimmeText, vorlesen } from '../shared/antwort_vorlesen.js';
export { halt, kiStimmeText, vorlesen };
import { HeinzSeries } from '../testreihe.js';
import { HeinzPersonas } from '../personas.js';
import { HeinzSprache } from '../sprache.js';
import { HeinzBegruessung } from '../begruessung.js';
import { HeinzDashboardData } from '../dashboarddata.js';
import { savedRow } from '../shared/conversations.js';
import { bindLongPress, openOrClose } from '../shared/selection.js';
import { HeinzMarkdown, onCodeCopy } from '../shared/markdown.js';
import { createUpdater, readVersion } from '../shared/update.js';
import { entwurfLesen, entwurfLoeschen, entwurfWaechter } from '../shared/entwurf.js';
import { HeinzWissen } from '../wissen/index.js';
import { baueAnhang, bildMarke, sichtVorladen, zeigeBilder } from '../shared/bild.js';
import { baueRequestJson } from '../shared/requestjson.js';
import { baueXYPad } from '../shared/xypad.js';
import { vorlageFehler } from '../shared/vorlage.js';
import { baueErzeugen, bildAuftrag, kiVerlauf, kiKosten, kiMarkdown, kiText, kontextMitBildNotiz } from '../shared/erzeugen.js';
import { HeinzMedien } from '../shared/medien.js';
import { neueMeldungen } from '../shared/meldungen.js';
import { baueGlocke } from '../shared/glocke.js';
import { baueSeitenleiste } from '../shared/seitenleiste.js';
import { baueSchalter, chipListe, frageFuerSuche, quellenKurz, setzeWissen, systemMit, wissenGespeichert, wissenZustand } from '../shared/wissen-schalter.js';
import { setzeVibration, tipp, vibrationAn } from '../shared/haptik.js';
import '../pixel.js';   // adds Heinz.Pixel (lib/core.js stays the classic head script: theme and language before the first paint)

export { vorlageFehler, baueXYPad, baueRequestJson, kiVerlauf, bildAuftrag, neueMeldungen, baueGlocke, baueAnhang, bildMarke, sichtVorladen, baueErzeugen, kiKosten, kiMarkdown, kiText, kontextMitBildNotiz, HeinzMedien, HeinzBegruessung, zeigeBilder, PV, HeinzCaps, HeinzStore, HeinzSeries, HeinzPersonas, HeinzSprache, HeinzDashboardData, HeinzWissen, baueSeitenleiste, baueSchalter, chipListe, frageFuerSuche, quellenKurz, setzeWissen, systemMit, wissenGespeichert, wissenZustand };
export const Heinz = window.Heinz;

// Markdown und Syntaxfärbung: lib/shared/markdown.js (gemeinsam mit dem Chat)
export const esc = HeinzMarkdown.esc;
export const parseOfflineMarkdown = HeinzMarkdown.parse;
export { setzeVibration, tipp, vibrationAn };
export { onCodeCopy, savedRow, bindLongPress, openOrClose, createUpdater, readVersion, entwurfLesen, entwurfLoeschen, entwurfWaechter };

export const $ = id => document.getElementById(id);
