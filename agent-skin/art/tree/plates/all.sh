one(){ ./py season.py $1 $3 | grep -v shift; ./py matte.py $1-sharp.png back-$1/concept.png $2 $4 $5 $6; sh export.sh $2 $1; }
one autumn aut "au-3 au-4 au-1 au-2 au-5" & one spring spr "sp-3 sp-1 sp-2 sp-4" & wait
one winter win "wi-1 wi-2 wi-3 wi-4 wi-5 wi-6 wi-7" wood-winter/concept.png winter/concept.png .12
# summer: sh sum.sh (first, winter reads sum-wood.png); limb of the reply in three seasons: ./py limb.py, needs c-NAME.png (back, branches and wood of a season laid together)
