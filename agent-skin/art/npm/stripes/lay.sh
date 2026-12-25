#!/bin/bash
# lay2.sh   file x y h: which piece of the 3200x2000 picture each stripe shows
W=250; LEAN=70; GAP=8; H=760; PW=320; SS=2
magick -size $((PW*SS))x$((H*SS)) xc:black -fill white -draw "polygon $((LEAN*SS)),0 $((PW*SS)),0 $((W*SS)),$((H*SS)) 0,$((H*SS))" mask.png
i=0; while read -r f x y h; do w=$(( h*PW/H )); ( magick "$f" -crop ${w}x$h+$x+$y +repage -resize $((PW*SS))x$((H*SS))! mask.png -alpha off -compose CopyOpacity -composite t$i.png ) & i=$((i+1)); done < pieces.txt; wait
args=(); for ((k=0;k<i;k++)); do args+=(t$k.png -geometry +$((k*(W+GAP)*SS))+0 -compose over -composite); done
magick -size $(( (i*W+(i-1)*GAP+LEAN)*SS ))x$((H*SS)) xc:none "${args[@]}" -resize 50% -depth 8 stripes.png; magick stripes.png -background '#0d1117' -flatten -quality 92 stripes-dark.jpg; magick stripes.png -quality 88 stripes.webp; magick identify stripes.png; ls -la stripes.webp
