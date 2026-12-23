#!/bin/zsh
# Bakes the Tower for the browser into assets/tower.  make.sh [width] [samples] [steps: stage,light,geo,pack]
# On the CPU by default, so that the Mac stays usable: hours at full size. TOWER_GPU=1 makes it minutes, but the screen stutters meanwhile.
# The light comes in short runs with a pause between them, and a picture that is already there is kept: delete <work>/raw to start again.
W=${1:-4096}; N=${2:-64}; DO=${3:-stage,light,geo,pack}; D=${0:a:h}; OUT=$D/../../../assets/tower; T=${TOWER_TMP:-/private/tmp/claude-501/s/856395707829/scratchpad/tower/bake}; mkdir -p $OUT $T/raw; LOCK=/private/tmp/claude-501/s/856395707829/scratchpad/blender/lock
run() { setopt localoptions pipefail; lockf -k -t 1800 $LOCK nice -n 19 /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python-exit-code 1 "$@" 2>&1 | { grep -E 'Error|line [0-9]|SHOT|SIZE|LIGHT|VALLEY|LAYOUT|ROOM|CUT|TRIANGLES|WORLD|ROUNDS|MISSING' || true; }; } # fails when Blender does
has() { [[ ,$DO, == *,$1,* ]] }
has stage && run --python $D/stage.py -- $T
if has light; then
  for l in cold candle hearth flames brazier gem mana tint; do for w in back cut; do [[ -e $T/raw/$w-$l.$W ]] || { run $T/tower.blend --python $D/plate.py -- $T $W $N $w:$l && touch $T/raw/$w-$l.$W; sleep ${TOWER_REST:-5}; }; done; done
  for l in haze moon fire depth; do for w in valley beast; do [[ -e $T/raw/$w-$l.$W ]] || { run $T/tower.blend --python $D/plate.py -- $T $W $N $w:$l && touch $T/raw/$w-$l.$W; sleep ${TOWER_REST:-5}; }; done; done
  [[ -e $T/raw/env.done ]] || { run $T/tower.blend --python $D/plate.py -- $T $W 128 env && touch $T/raw/env.done; }
fi
has geo && { run $T/tower.blend --python $D/geo.py -- $T; run $T/tower.blend --python $D/lut.py -- $T; }
has pack && run --python $D/pack.py -- $T
for f in cold candle hearth flames brazier gem mana tint env lut valley-haze valley-moon valley-fire valley-form; do [[ -e $T/$f.webp ]] && cp $T/$f.webp $OUT/; done; cp $T/{shell,parts}.glb $T/{plates,world}.json $OUT/; du -sh $OUT; ls -la $OUT
