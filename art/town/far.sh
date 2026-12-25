#!/bin/sh
# blur.sh plate.png depth.png out.png: the far edge of the table gets a little out of focus; the board and all in front stay as they are
D=$(mktemp -d); W=$(magick identify -format %w "$1"); H=$(magick identify -format %h "$1"); S=$(echo "$W" | awk '{print $1*3.0/4752}')
magick "$2" -background black -alpha remove -alpha off -colorspace Gray -resize ${W}x${H}! -level 44%,78% "$D/m.png"; magick "$D/m.png" -threshold 4% "$D/t.png"
magick "$1" -alpha off "$D/t.png" -alpha off -compose CopyAlpha -composite -channel RGBA -blur 0x$S +channel -alpha off "$D/c.png"
magick "$D/c.png" "$D/m.png" -compose CopyAlpha -composite "$D/d.png"; magick "$1" -alpha off "$D/d.png" -compose over -composite -alpha off "$3"; rm -r "$D"
