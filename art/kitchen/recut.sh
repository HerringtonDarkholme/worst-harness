#!/bin/sh
# recut.sh [assets folder]: cuts the paintings in originals/ into the pictures of the chef and the helpers again (figure.py, then limbs.py)
export PYTHONDONTWRITEBYTECODE=1; D=$(cd "$(dirname "$0")" && pwd); T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; cp -R "$D/originals" "$T/o"; O=$T/o; A=${1:-$D/../../assets/kitchen}; PY=$(ls /Applications/Blender.app/Contents/Resources/*/python/bin/python3.13 | tail -1); set -e; mkdir -p "$A/chef" "$A/helpers"
cut() { nice "$PY" "$D/figure.py" -- "$@"; }
C=$O/chef; BASE=$C/rest4/concept.png cut "$A/chef" rest="$C/rest4/concept.png" one="$C/one2/concept.png" three="$C/three3/concept.png" ask="$C/ask3/concept.png"; nice "$PY" "$D/limbs.py" -- "$A/chef" "$C/job.json"
mkdir "$T/hat"; BASE=$C/hat/concept.png cut "$T/hat" hat="$C/hat/concept.png"; cp "$T/hat/hat.webp" "$A/chef/"  # by itself: it is not laid over the chef
export FIT=.46,.165,.30,.105; for k in teal ochre pink blue red green; do H=$O/helpers/$k; INNER=1; [ $k = blue ] && INNER=2; export INNER
  BASE=$H/rest/concept.png cut "$A/helpers" $k-rest="$H/rest/concept.png" $k-busy="$H/busy/concept.png" $k-done="$H/done/concept.png" $k-error="$H/error/concept.png"; nice "$PY" "$D/limbs.py" -- "$A/helpers" "$H/job.json"; done
