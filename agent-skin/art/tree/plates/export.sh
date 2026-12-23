# sh export.sh sum summer   writes back, branches and wood of one season
D=/Users/hd/code/repl-agent/agent-skin/src/themes/tree/plates
magick $1-back.png -filter Lanczos -resize 1920x1080! -attenuate 0.035 +noise Gaussian $1-tmp.png && mv $1-tmp.png $1-back2.png; cwebp -quiet -m 6 -q 93 -sharp_yuv $1-back2.png -o $D/$2-back.webp
for k in branches wood; do cwebp -quiet -m 6 -q ${Q:-86} -sharp_yuv -alpha_q 95 -exact $1-$k.png -o $D/$2-$k.webp & done; wait; ls -la $D/$2-* | awk '{print $5,$9}'
