#!/bin/bash
# Baut INCIheinz aus den Quellen. Aufruf aus dem Ordner src/ des Repos.
set -e
H="$(cd "$(dirname "$0")" && pwd)"
mkdir -p /mnt/user-data/uploads/lager-app /mnt/user-data/outputs/netlify /mnt/user-data/outputs/proto /home/claude/work/proto
[ -f /mnt/user-data/outputs/netlify/sw.js ] || cp "$H/../sw.js" /mnt/user-data/outputs/netlify/sw.js
cp -r "$H/symbole" /mnt/user-data/outputs/
mkdir -p /mnt/user-data/outputs/netlify/lib && cp "$H"/lib/*.js /mnt/user-data/outputs/netlify/lib/
cp "$H/katalog_master.json" /home/claude/work/
# Katalog: einzige Quelle ist src/katalog_master.json (oben nach work kopiert); build_netlify.py bricht ohne sie ab.
cp "$H"/proto/*.* /home/claude/work/proto/
D=/home/claude/work/werkzeug-deps   # npm-Pakete nur fuer den Build, ausserhalb des Repos
[ -d "$D/node_modules/acorn" ] || { mkdir -p "$D" && cp "$H/proto/werkzeuge/package.json" "$D/" && (cd "$D" && npm install --no-audit --no-fund >/dev/null); }
export INCI_NODE="$D/node_modules"
export INCI_SRC="$H"
cd /home/claude/work/proto
python3 patch7.py && python3 build_netlify.py
for f in /mnt/user-data/outputs/netlify/js/*.js; do cp "$f" /tmp/pruef.mjs; node --check /tmp/pruef.mjs || { echo "Syntaxfehler in $f"; exit 1; }; done
echo "Build OK -> /mnt/user-data/outputs/netlify/"

# Wissensdatei für den App-Guide: immer aus der Landkarte erzeugen
mkdir -p "$H/../wissen" && cp "$H/APP_LANDKARTE.md" "$H/../wissen/app-landkarte.md"

# Seit Phase 3c-2c: die lauffähige App liegt in der Repo-Wurzel (Tests und Veröffentlichung nehmen sie von dort).
# Immer als ganzer Satz kopieren (Service-Worker-Dateiliste und Dateien gehören zusammen).
R="$H/.."; N=/mnt/user-data/outputs/netlify
rm -rf "$R/js" "$R/css" "$R/lib"; mkdir -p "$R/lib"
cp -r "$N/js" "$N/css" "$R/"; cp "$N"/lib/*.js "$R/lib/"; cp "$N/index.html" "$N/sw.js" "$N/katalog.json" "$R/"
echo "App in der Repo-Wurzel aktualisiert (index.html, css/, js/, lib/, sw.js, katalog.json)"
