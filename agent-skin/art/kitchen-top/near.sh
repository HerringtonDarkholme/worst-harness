#!/bin/sh
# ./near.sh samples "shapes" ["things"]: every thing with the lamp near to it (near.py), and the sheets of them for the browser. In two halves, so that none of them takes long
cd "$(dirname "$0")"; O=${TMPDIR:-/tmp}/kitchen-top; n=${1:-64}
for s in ${2:-tall mid wide}; do w=4016; [ $s = wide ] && w=5096; for t in ${3:-hat,cloth,book,jar,bowls,board,h5,d7,back allow,deny,pot,pan0,pan1,knob,fast,stop,wait0,wait1}; do SHAPE=$s ./render.sh shoot.py parts="$O/$s" w=$w n=$n th=.02 what=near things=$t || exit 1; done; done; python3 near-sheet.py "$O"
