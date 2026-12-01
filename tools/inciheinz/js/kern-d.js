import {NS} from './ns.js';
(async()=>{await NS.load();if(!NS.S.seeded){NS.seed();NS.save()}NS.startI18n();document.documentElement.lang=NS.LANG;NS.draw();NS.trWalk(NS.$('#app'))})();
