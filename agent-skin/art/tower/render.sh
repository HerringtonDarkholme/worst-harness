#!/bin/sh
# ./render.sh /abs/out.png [samples] [options of scene.py]: one Blender at a time on this Mac
exec lockf -k -t 900 /private/tmp/claude-501/s/856395707829/scratchpad/blender/lock nice -n 19 /Applications/Blender.app/Contents/MacOS/Blender -b -t 4 --python "$(dirname "$0")/scene.py" -- "$@" 2>&1 | grep -E "Error|error|  File|TRIANG|Saved|Time: 0.*Saving" 
