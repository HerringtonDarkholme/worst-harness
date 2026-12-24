#!/bin/zsh
# ./tallfilm.sh name [crf] [width]   the pictures of tallfilm.mjs as loops/name.mp4 and its first picture
cd ${0:h}/..; mkdir -p loops; n=$1; nice ffmpeg -y -v error -threads 4 -f concat -safe 0 -i tmp-tall/list.txt -an -vf fps=24,scale=${3:-720}:-2:flags=lanczos,format=yuv420p -c:v libx264 -preset veryslow -profile:v high -crf ${2:-29} -g 48 -movflags +faststart loops/$n.mp4 && nice ffmpeg -y -v error -i loops/$n.mp4 -frames:v 1 -q:v 5 -update 1 loops/$n.jpg; ls -la loops/$n.*; ffprobe -v error -show_entries stream=width,height,duration -of csv=p=0 loops/$n.mp4
