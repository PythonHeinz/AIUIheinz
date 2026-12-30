/* tools/satzkasten/ui/base.js – Brücke zum Fundament (nur lesend). */
import { HeinzStore } from '../../../lib/store.js';
import { baueXYPad } from '../../../lib/shared/xypad.js';
import { entwurfLesen, entwurfWaechter } from '../../../lib/shared/entwurf.js';

export const H = window.Heinz;
export const $ = (id) => document.getElementById(id);
export { HeinzStore, baueXYPad, entwurfLesen, entwurfWaechter };
