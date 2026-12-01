(async()=>{await load();if(!S.seeded){seed();save()}startI18n();document.documentElement.lang=LANG;draw();trWalk($('#app'))})();
