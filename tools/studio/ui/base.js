/* tools/studio/ui/base.js – Brücke zum Fundament (nur lesen): Heinz (lib/core.js), HeinzStore und der gemeinsame Medienspeicher (nur Lesen, für „Aus Chat übernehmen“).
 * Kein Import aus anderen Werkzeugen. Nur diese Datei greift in lib/ hinein. */
import { HeinzStore } from '../../../lib/store.js';
import { HeinzMedien } from '../../../lib/shared/medien.js';
import { HeinzProviders, HeinzCaps } from '../../../lib/providers.js';
import { formatUsd } from '../../../lib/shared/kosten.js';
export const Heinz = window.Heinz;
export { HeinzStore, HeinzMedien, HeinzProviders, HeinzCaps, formatUsd };
export const $ = (id) => document.getElementById(id);
