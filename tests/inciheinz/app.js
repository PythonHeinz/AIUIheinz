/* Gemeinsame Basis der Tests (seit 3c-2c): APP = Ordner der lauffähigen App (Repo-Wurzel, von src/build.sh befüllt),
   BASE = Adresse davon (file://… oder, mit INCI_BASIS_URL, ein statischer HTTP-Server – siehe regression.py --http). */
const path=require('path');
const APP=process.env.INCI_APP||path.resolve(__dirname,'..','..','tools','inciheinz');
const BASE=process.env.INCI_BASIS_URL||('file://'+APP);
module.exports={APP,BASE};
