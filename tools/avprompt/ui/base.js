/* tools/avprompt/ui/base.js – Brücke zum Fundament (nur lesen): Heinz (lib/core.js) und HeinzStore. Kein Import aus anderen Werkzeugen. */
import { HeinzStore } from '../../../lib/store.js';
export const Heinz = window.Heinz;
export { HeinzStore };
export const $ = (id) => document.getElementById(id);
