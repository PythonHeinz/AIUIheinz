/* tools/studio/ui/base.js – Brücke zum Fundament (nur lesen): Heinz (lib/core.js), HeinzStore und der gemeinsame Medienspeicher (nur Lesen, für „Aus Chat übernehmen“).
 * Kein Import aus anderen Werkzeugen. Nur diese Datei greift in lib/ hinein. */
import { HeinzStore } from '../../../lib/store.js';
import { HeinzMedien } from '../../../lib/shared/medien.js';
export const Heinz = window.Heinz;
export { HeinzStore, HeinzMedien };
export const $ = (id) => document.getElementById(id);
