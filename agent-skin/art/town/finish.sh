#!/bin/sh
# ./finish.sh /dir samples ev [w=4752 wide=1 hide=...]: both layers, the room softened (far things are out of focus), a little glow around what is bright -> /dir/plate.png
set -e; D=$1; N=$2; EV=$3; shift 3; H=$(cd "$(dirname "$0")" && pwd)
"$H/render.sh" shoot.py out="$D/room" w=3456 n="$N" ev="$EV" layer=room grass=0 "$@"; sleep 8; "$H/render.sh" shoot.py out="$D/fore" w=3456 n="$N" ev="$EV" layer=fore "$@"
magick "$D/room.png" -blur 0x11 "$D/fore.png" -compose over -composite \( +clone -level 62%,100% -blur 0x26 -evaluate multiply .16 \) -compose screen -composite -depth 8 -alpha off "$D/plate.png"
