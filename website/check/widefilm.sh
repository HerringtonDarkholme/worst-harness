#!/bin/zsh
# FROM=<folder of widefilm.mjs> ./widefilm.sh <folder for the films>   wide.mp4 (sharp, 1920 points, level 4.0: what telephones have played for ten years), wide-small.mp4 for slow lines and for one that cannot play the other (1280 points, Main profile, level 3.1: that much every Android phone has to decode, Compatibility Definition 5.3.4) and the first picture
set -e; to=${1:a}; cd ${0:h}/..; from=${FROM:-check/tmp-wide}; long=33.291667 # as long as its sound, wide.m4a
colour=(-color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709)
write() { nice ffmpeg -y -v error -threads 5 -f concat -safe 0 -i $from/list.txt -an -t $long -vf "fps=24,scale=$2:-2:flags=lanczos:out_range=tv:out_color_matrix=bt709$3,format=yuv420p" $colour -c:v libx264 -preset slower -refs 4 -bf 3 -aq-mode 3 -g 96 -movflags +faststart ${@:4} $to/$1.mp4; }
write wide 1920 "" -profile:v high -level:v 4.0 -crf ${CRF:-28.5} -maxrate 6000k -bufsize 9000k &
write wide-small 1280 ",hqdn3d=1.5:1.5:4:4" -profile:v main -level:v 3.1 -tune animation -crf 32 -maxrate 4000k -bufsize 6000k & wait
nice ffmpeg -y -v error -i $to/wide.mp4 -frames:v 1 -vf scale=1280:-2 -q:v 4 -update 1 $to/wide.jpg
for f in wide wide-small; do ls -la $to/$f.mp4; ffprobe -v error -show_entries stream=width,height,duration,bit_rate -of csv=p=0 $to/$f.mp4; done
