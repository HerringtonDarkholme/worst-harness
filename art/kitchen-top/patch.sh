#!/bin/sh
# ./patch.sh shape "x0,y0,x1,y1+x0,y0,x1,y1" [samples]: renders only these places of rest.png and full.png anew (picture points) and lays them into the old pictures with a soft edge. Then sheet.py
cd "$(dirname "$0")"; s=$1; O=${TMPDIR:-/tmp}/kitchen-top/$s; W=4016; [ $s = wide ] && W=5096
SHAPE=$s ./render.sh shoot.py parts="$O" w=$W n=${3:-100} th=.012 what=patch patch="$2" || exit 1
i=0; for b in $(echo "$2" | tr + ' '); do set -- $(echo $b | tr , ' '); for k in rest full; do P="$O/$k-patch$i.png"; w=$(magick identify -format %w "$P"); h=$(magick identify -format %h "$P")
  magick "$O/$k.png" \( "$P" \( -size $((w-24))x$((h-24)) xc:white -bordercolor black -border 12 -blur 0x5 \) -alpha off -compose CopyOpacity -composite \) -compose Over -geometry +$(($1+280))+$(($2+150)) -composite "$O/$k.new.png" && mv "$O/$k.new.png" "$O/$k.png"; done; i=$((i+1)); done
