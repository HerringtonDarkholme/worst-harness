#!/bin/zsh
# plate.sh <folder> [width] [samples]   the brass plate as a real thing, photographed by Blender. The folder holds wood.png and font.woff2 (both lie here too) and gets plate.png.
#   Then: magick plate.png -resize 1100x -channel RGB -fx "u>0.5?0.5+(u-0.5)*0.84:u" -level 1.8%,100% +channel -define webp:alpha-quality=95 -quality 92 src/themes/encore/pictures/brass.webp
# One Blender at a time (BLENDER_LOCK), 4 threads, lowest priority; it does not start when memory is short. About 9 minutes for 1700 pixels and 200 samples.
free=$(memory_pressure | awk '/free percentage/ {print $5+0}'); [[ $free -lt 25 ]] && { echo "too little memory free: $free%"; exit 1; }
export PYTHONDONTWRITEBYTECODE=1; L=${BLENDER_LOCK:-${TMPDIR:-/tmp}/blender.lock}
exec lockf -k -t 1800 $L nice -n 19 ${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender} -b -t 4 --python-exit-code 1 --python ${0:A:h}/plate.py -- "$@" 2>&1 | command grep -E "Error|error|File|line [0-9]|SHOT|INFO"
