/* tools/tonband/ui/base.js – Brücke zum Fundament (nur lesend). */
import { HeinzProviders } from '../../../lib/providers.js';
import { HeinzStore } from '../../../lib/store.js';
import { HeinzPostfach, GRENZEN } from '../../../lib/shared/postfach.js';
import { entwurfLesen, entwurfWaechter } from '../../../lib/shared/entwurf.js';

export const H = window.Heinz;
export const $ = (id) => document.getElementById(id);
export { HeinzProviders, HeinzStore, HeinzPostfach, GRENZEN, entwurfLesen, entwurfWaechter };
