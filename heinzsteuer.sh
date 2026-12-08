#!/data/data/com.termux/files/usr/bin/bash
# Steuerung der Heinz UI ohne Tippen: wird von den Kurzbefehlen und den Termux:Widget-Knöpfen aufgerufen (Einrichtung: bash kurzbefehle.sh pixel|tablet).
#   bash heinzsteuer.sh start        Pixel: neueste Fassung holen, nur lokal starten (wie "heinz")
#   bash heinzsteuer.sh freunde      Pixel: starten, fürs Heimnetz geöffnet, Modelle für andere Geräte geteilt
#   bash heinzsteuer.sh stop         Pixel: Server, LiteRT-LM und Ollama beenden
#   bash heinzsteuer.sh status       Pixel: was läuft, ob das Tablet angeschlossen ist
#   bash heinzsteuer.sh tabletan     Pixel: Modelle für andere Geräte freigeben (ohne Neustart)
#   bash heinzsteuer.sh tabletaus    Pixel: Modelle für andere Geräte sperren (ohne Neustart)
#   bash heinzsteuer.sh tablet       Tablet: Durchreicher starten (holt die neueste Fassung, beendet eine alte Kopie)
#   bash heinzsteuer.sh tabletstop   Tablet: Durchreicher beenden
# Zusatz --warten: am Ende auf Enter warten (für Widget-Knöpfe, damit die Ausgabe lesbar bleibt).
cd "$(dirname "$0")" || exit 1
BASE="${HEINZ_URL:-http://127.0.0.1:3000}"
CMD=""; WAIT=0
for a in "$@"; do
  case "$a" in --warten) WAIT=1 ;; *) [ -z "$CMD" ] && CMD="$a" ;; esac
done

warten() { if [ "$WAIT" = 1 ]; then echo; read -r -p "Enter zum Schließen " _; fi; }

laeuft() { curl -s -m 2 -o /dev/null "$1" 2>/dev/null; }

status() {
  J=$(curl -s -m 3 "$BASE/api/share" 2>/dev/null)
  if [ -z "$J" ]; then
    echo "Heinz-Server:   aus"
  else
    python3 - "$J" <<'PY'
import json, socket, sys
j = json.loads(sys.argv[1])
ip = ""
try:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); s.connect(("8.8.8.8", 80)); ip = s.getsockname()[0]; s.close()
except OSError:
    pass
print("Heinz-Server:   läuft, " + ("fürs Heimnetz geöffnet (%s)" % ip if j.get("open") else "nur lokal"))
print("Modelle teilen: " + ("AN" if j.get("on") else "aus"))
cl = j.get("clients") or []
if not cl:
    print("Andere Geräte:  keine")
for c in cl:
    print("  %s: %s" % (c.get("ip"), "nutzt gerade die KI" if c.get("active") else "zuletzt vor %d s" % c.get("idle", 0)))
if j.get("on") and not j.get("open"):
    print("Hinweis: Der Server ist nur lokal gestartet. Mit Heinz-Freunde starten, sonst kommt das Tablet nicht heran.")
PY
  fi
  laeuft "http://127.0.0.1:9379/v1/models" && echo "LiteRT-LM:      läuft" || echo "LiteRT-LM:      aus"
  laeuft "http://127.0.0.1:11434/api/tags" && echo "Ollama:         läuft" || echo "Ollama:         aus"
}

teilen() {   # $1 = true | false
  R=$(curl -s -m 5 -X POST -H "X-Heinz: 1" -H "Content-Type: application/json" -d "{\"on\": $1}" "$BASE/api/share" 2>/dev/null)
  if [ -z "$R" ]; then echo "Der Heinz-Server läuft nicht. Erst Heinz-Freunde starten."; return 1; fi
  case "$R" in *'"error"'*) echo "Das ging nicht: $R"; return 1 ;; esac
  [ "$1" = true ] && echo "Das Tablet darf die Modelle nutzen." || echo "Das Tablet ist abgeklemmt (Seiten ja, Modelle nein)."
  echo; status
}

case "$CMD" in
  start)
    git pull
    exec bash start.sh ;;
  freunde)
    git pull
    exec bash start.sh --host 0.0.0.0 --share-engines ;;
  stop)
    pkill -f server.py; pkill -f "litert-lm serve"; pkill -f "ollama serve"
    command -v termux-wake-unlock >/dev/null && termux-wake-unlock
    command -v termux-notification-remove >/dev/null && termux-notification-remove heinz-share
    sleep 1
    echo "Beendet."; echo; status; warten ;;
  status)
    status; warten ;;
  tabletan)
    teilen true; warten ;;
  tabletaus)
    teilen false; warten ;;
  tablet)
    git pull
    pkill -f phoneproxy.py; pkill -f server.py; sleep 1
    exec python phoneproxy.py ;;
  tabletstop)
    pkill -f phoneproxy.py && echo "Durchreicher beendet." || echo "Der Durchreicher lief nicht."
    warten ;;
  *)
    echo "Unbekannter Befehl. Möglich: start, freunde, stop, status, tabletan, tabletaus, tablet, tabletstop"; exit 1 ;;
esac
