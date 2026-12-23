#!/bin/sh
# ./pack.sh /dir : plate.png -> src/themes/town/plate.webp
set -e; T=$(cd "$(dirname "$0")/../../src/themes/town" && pwd); cwebp -quiet -q 90 -m 6 -sharp_yuv "$1/plate.png" -o "$T/plate.webp"; ls -la "$T"/*.webp
