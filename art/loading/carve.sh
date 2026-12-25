#!/bin/bash
# Words cut into bark: carve.sh words.png out.png    (words.png: any letters on nothing)
# The floor of the cut is fresh pale wood with its grain; its upper left wall lies in deep shadow, round the edge the bark is burnt dark, so that the thin lines hold against light bark as well.
set -e; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; 
magick "$1" -alpha extract -level 22%,70% -bordercolor black -border 14 -morphology dilate disk:1.6 $T/m.png; S=$(magick identify -format %wx%h $T/m.png)
magick -size $S xc:'#ecd09c' \( -size $S xc: +noise Random -colorspace Gray -motion-blur 0x9+84 -normalize -level -260%,108% \) -compose multiply -composite $T/wood.png
magick $T/m.png \( +clone -roll +2+3 -blur 0x1.6 -negate \) -compose multiply -composite $T/wall.png
magick $T/wood.png \( -size $S xc:'#1c0e03' $T/wall.png -alpha off -compose copy-opacity -composite \) -compose over -composite $T/m.png -alpha off -compose copy-opacity -composite $T/cut.png
magick -size $S xc:'#080401' \( $T/m.png -morphology dilate disk:4 -blur 0x2.6 -evaluate multiply .92 \) -alpha off -compose copy-opacity -composite $T/burnt.png
magick $T/burnt.png $T/cut.png -composite "$2"
