#!/bin/zsh
cd ${0:h}; print -l "man|ref-man.png|cut" "car|ref-car.png|cut" "pano||plate" "corner|ref-wall.png|cut" "review|ref-review.png|cut" "facade||plate" "palm1||cut" "fronds|ref-palm.png|cut" "cafe|ref-cafe.png|plate" "plaster||plate" "tiles||plate" "map|ref-map.png|cut" "scope|ref-map.png|cut" "lamp|ref-lamp.png|cut" "table|ref-cafe.png|cut" "plants|ref-cafe.png|cut" "flowers|ref-cafe.png|cut" "board|ref-board.png|cut" "stop||cut" "palm2||cut" "cloth||plate" | xargs -P 4 -I{} zsh -c 'IFS="|" read -r n r k <<< "{}"; ./run.sh "$n" "$r" "$k" >> run.log 2>&1'
echo done >> run.log
