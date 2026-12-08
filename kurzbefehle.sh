#!/data/data/com.termux/files/usr/bin/bash
# Richtet die Kurzbefehle und die Termux:Widget-Knöpfe ein (einmal je Gerät, danach beliebig oft wiederholbar):
#   bash kurzbefehle.sh pixel     am Handy
#   bash kurzbefehle.sh tablet    am Tablet
# Alle Befehle rufen heinzsteuer.sh auf. `heinz` (Handy, nur lokal) bleibt unverändert, siehe README.
cd "$(dirname "$0")" || exit 1
DIR="$(pwd)"
ROLE="$1"
case "$ROLE" in pixel|tablet) ;; *) echo "Wie benutzt: bash kurzbefehle.sh pixel   (am Handy)  oder  bash kurzbefehle.sh tablet   (am Tablet)"; exit 1 ;; esac

touch "$HOME/.bashrc"; mkdir -p "$HOME/.shortcuts"
drop_alias() { grep -v "^alias $1=" "$HOME/.bashrc" > "$HOME/.bashrc.new"; mv "$HOME/.bashrc.new" "$HOME/.bashrc"; }
add() {      # alias name, Befehl, Knopf (leer = keiner), Knopf wartet am Ende (0/1)
  drop_alias "$1"
  printf "alias %s='bash %s/heinzsteuer.sh %s'\n" "$1" "$DIR" "$2" >> "$HOME/.bashrc"
  if [ -n "$3" ]; then
    printf '#!/data/data/com.termux/files/usr/bin/bash\nbash %s/heinzsteuer.sh %s%s\n' "$DIR" "$2" "$([ "$4" = 1 ] && echo ' --warten')" > "$HOME/.shortcuts/$3"
    chmod +x "$HOME/.shortcuts/$3"
  fi
}
if [ "$ROLE" = pixel ]; then
  add heinzfreunde freunde Heinz-Freunde 0
  add heinzstop stop Heinz-Stopp 1
  add heinzstatus status Heinz-Status 1
  add tabletan tabletan Tablet-An 1
  add tabletaus tabletaus Tablet-Aus 1
  add heinzstart start Heinz-Start 0
  for n in heinztablet heinztabletstop; do drop_alias "$n"; done
  rm -f "$HOME/.shortcuts/Heinz-Tablet" "$HOME/.shortcuts/Heinz-Tablet-Stopp"
else
  add heinztablet tablet Heinz-Tablet 0
  add heinztabletstop tabletstop Heinz-Tablet-Stopp 1
  for n in heinzfreunde heinzstop heinzstatus tabletan tabletaus heinzstart; do drop_alias "$n"; done
  rm -f "$HOME/.shortcuts/Heinz-Freunde" "$HOME/.shortcuts/Heinz-Stopp" "$HOME/.shortcuts/Heinz-Status" "$HOME/.shortcuts/Tablet-An" "$HOME/.shortcuts/Tablet-Aus" "$HOME/.shortcuts/Heinz-Start"
fi
echo "Fertig ($ROLE). Termux schließen und neu öffnen. Die Knöpfe im Widget (App Termux:Widget): Liste mit dem Aktualisieren-Symbol neu laden."
