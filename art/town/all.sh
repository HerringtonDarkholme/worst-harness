#!/bin/sh
# ./all.sh /dir samples : the plate for the browser
D=$1; H=$(cd "$(dirname "$0")" && pwd); "$H/finish.sh" "$D" "$2" .58 w=4752 wide=1 hide=sign.,pins,pointer,signalhead.sig,engine,tender,coach,steam,smoke,Explore,Review,Tests; sleep 8; "$H/render.sh" shoot.py out="$D/depth" w=4752 wide=1 n=8 layer=depth hide=sign.,pins,pointer,engine,tender,coach,steam,smoke,Explore,Review,Tests; mv "$D/plate.png" "$D/sharp.png"; "$H/far.sh" "$D/sharp.png" "$D/depth.png" "$D/plate.png"; "$H/pack.sh" "$D"; echo DONE
