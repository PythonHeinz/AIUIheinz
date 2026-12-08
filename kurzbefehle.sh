#!/data/data/com.termux/files/usr/bin/bash
# Sets up the short commands (once per device, safe to run again) and, for Termux:Widget, one button each on the home screen.
#   heinzfreunde  phone: start Heinz UI for the other devices in the home network (opens the server, shares the models)
#   heinztablet   tablet: window on the phone (finds the phone itself); stops an old copy of itself first
# `heinz` (phone, only local) stays as it is; see README.
cd "$(dirname "$0")" || exit 1
DIR="$(pwd)"
add() {
  touch "$HOME/.bashrc"
  grep -v "^alias $1=" "$HOME/.bashrc" > "$HOME/.bashrc.new"; mv "$HOME/.bashrc.new" "$HOME/.bashrc"      # replace an older version of the same command
  printf "alias %s='%s'\n" "$1" "$2" >> "$HOME/.bashrc"
}
TABLET="cd $DIR && git pull && { pkill -f phoneproxy.py; pkill -f server.py; sleep 1; python phoneproxy.py; }"
add heinzfreunde "cd $DIR && git pull && bash start.sh --host 0.0.0.0 --share-engines"
add heinztablet "$TABLET"
mkdir -p "$HOME/.shortcuts"
button() {
  printf '#!/data/data/com.termux/files/usr/bin/bash\n%s\n' "$2" > "$HOME/.shortcuts/$1"
  chmod +x "$HOME/.shortcuts/$1"
}
button Heinz-Freunde "cd $DIR && git pull && bash start.sh --host 0.0.0.0 --share-engines"
button Heinz-Tablet "$TABLET"
echo "Done. Open a new Termux session (or type: source ~/.bashrc), then use heinzfreunde (phone) or heinztablet (tablet)."
echo "Buttons for the home screen (app Termux:Widget): Heinz-Freunde and Heinz-Tablet."
