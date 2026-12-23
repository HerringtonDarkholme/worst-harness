#!/bin/zsh
# lane.sh small|large|time <log> <command…>: takes its turn in the shared queue without blocking anything else
F=/private/tmp/claude-501/s/856395707829/scratchpad/falling; L=$1; O=$F/$2; shift 2; echo > $O; cd $F
(python3 /private/tmp/claude-501/s/856395707829/scratchpad/abyss/lane.py $L nice "$@" >> $O 2>&1; echo finished >> $O) &!
