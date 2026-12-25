#!/bin/bash
# view/leaves.webp: four leaves of 256x512. The fourth was cut off straight at both edges of its quarter: its lobes get a round end. Every leaf gets
# a margin of 12 points, so that no neighbour shows in the smaller copies; twigs.js makes the card wider by the same measure (256 / 232).
# leaf-margin.sh IN.webp OUT.webp   (IN: the sheet of commit dbd5a8e)
set -e; in=$1; out=$2; t=$(mktemp -d)
# how far a lobe stays away from the edge, in points: 0 in its middle, more to its ends. lobe MIDDLE HALF_HEIGHT UPPER LOWER, both of them: slope, corner
lobe() { echo "(abs(j-$1)<1.45*$2?min(22,(j<$1?$3*pow((j-$1)/$2,2)+$4*pow((j-$1)/$2,6):$5*pow((j-$1)/$2,2)+$6*pow((j-$1)/$2,6))+1.2*sin(j*.21)):-9)"; }
left=(-9 -9 -9 "$(lobe 222 38 5 0 7 7)"); right=(-9 -9 -9 "(j<212?$(lobe 142 31 6 6 7 7):$(lobe 308 54 6 0 8 9))")
for k in 0 1 2 3; do
  magick "$in" -crop 256x512+$((k*256))+0 +repage $t/a.png
  magick -size 256x512 xc:black -colorspace gray -depth 16 -fx "min(1,max(0,min(i-(${left[k]}),255-i-(${right[k]}))/1.6))" $t/mask.png
  magick $t/a.png -alpha extract $t/mask.png -compose multiply -composite -virtual-pixel black -distort SRT '128,256 .90625,1 0' $t/alpha.png
  magick $t/a.png -alpha off -virtual-pixel edge -distort SRT '128,256 .90625,1 0' $t/rgb.png
  magick $t/rgb.png $t/alpha.png -alpha off -compose CopyOpacity -composite $t/$k.png
done
magick $t/0.png $t/1.png $t/2.png $t/3.png +append -define webp:exact=true -define webp:alpha-quality=100 -define webp:method=6 -quality 90 "$out"; rm -r "$t"
