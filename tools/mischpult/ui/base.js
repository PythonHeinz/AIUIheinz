/* tools/mischpult/ui/base.js – Brücke zum Fundament (nur lesend). */
import { HeinzProviders, HeinzCaps } from '../../../lib/providers.js';
import { HeinzStore } from '../../../lib/store.js';
import { HeinzPostfach } from '../../../lib/shared/postfach.js';
import { baueXYPad } from '../../../lib/shared/xypad.js';
import { entwurfLesen, entwurfWaechter } from '../../../lib/shared/entwurf.js';

export const H = window.Heinz;
export const $ = (id) => document.getElementById(id);
export { HeinzProviders, HeinzCaps, HeinzStore, HeinzPostfach, baueXYPad, entwurfLesen, entwurfWaechter };
