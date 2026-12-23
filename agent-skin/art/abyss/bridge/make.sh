#!/bin/zsh
# Bakes the bridge for the browser into assets/abyss/bridge.  make.sh [width] [samples]
W=${1:-3584}; N=${2:-128}; D=${0:a:h}; OUT=$D/../../../assets/abyss/bridge; T=/private/tmp/claude-501/s/856395707829/scratchpad/abyss/plate; mkdir -p $OUT $T; LOCK=/private/tmp/claude-501/s/856395707829/scratchpad/blender/lock
run() { lockf -k -t 1800 $LOCK nice -n 19 /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python "$@" 2>&1 | grep -E 'Error|line [0-9]|SHELL|SIZE|STATS' }
run $D/geo.py -- $T; for l in sea amber lit; do run $D/plate.py -- $T $W $N $l; done; run $D/plate.py -- $T 512 128 env
for l in sea amber lit env; do magick $T/$l.png -strip -quality 88 -define webp:method=6 $OUT/$l.webp; done; cp $T/bridge-shell.glb $OUT/shell.glb; cp $T/bridge-parts.glb $OUT/parts.glb; ls -la $OUT
