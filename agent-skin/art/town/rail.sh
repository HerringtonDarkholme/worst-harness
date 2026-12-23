#!/bin/sh
# ./rail.sh /dir /depth.png : after a change of the town, the tracks or a wagon: the data of the trains for the browser (src/themes/town/rail.js, rail.webp). depth.png comes from all.sh. With `wagons` as third word the reflections stay as they are
set -e; D=$1; H=$(cd "$(dirname "$0")" && pwd); "$H/render.sh" rail.py do=data out="$D"; [ "$3" = wagons ] || { sleep 4; "$H/render.sh" rail.py do=probe out="$D"; }
"$H/render.sh" railpack.py out="$D" depth="$2" rect=60,1060,3400,1860; echo DONE
