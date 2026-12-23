#!/bin/sh
# ./all.sh samples "shapes" [what]: the pictures of the worktop for the browser, one after the other, and the map with them. what: rest,full (all shapes), pot,knob (tall only: they serve all shapes)
cd "$(dirname "$0")"; T=../../src/themes/kitchen-top; O=${TMPDIR:-/tmp}/kitchen-top; n=${1:-100}
for s in ${2:-tall mid wide}; do w=4016; [ $s = wide ] && w=5096; W=${3:-rest,full}; [ $s = tall ] && [ -z "$3" ] && W=rest,full,pot,knob
  SHAPE=$s RELIEF="$O/$s-relief.png" ./render.sh shoot.py parts="$O/$s" w=$w n=$n th=.012 what=$W && cwebp -quiet -q 91 -m 6 -sharp_yuv "$O/$s/rest.png" -o $T/$s.webp && cwebp -quiet -lossless -z 9 "$O/$s-relief.png" -o $T/$s-relief.webp; done; python3 sheet.py "$O"; ls -la $T
