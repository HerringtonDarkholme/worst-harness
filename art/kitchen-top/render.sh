#!/bin/sh
# ./render.sh script.py [options]: one Blender at a time on this Mac, for all agents, on the processor (10 threads, lowest priority), to save memory
D=$(cd "$(dirname "$0")" && pwd); S=$1; shift; export PYTHONDONTWRITEBYTECODE=1
[ -n "$RELIEF" ] && export RELIEF; [ -n "$SHAPE" ] && export SHAPE; exec lockf -k -t 2400 /private/tmp/claude-501/s/856395707829/scratchpad/town/blender.lock nice -n 19 /Applications/Blender.app/Contents/MacOS/Blender -b -t ${THREADS:-10} --python-exit-code 1 --python "$D/$S" -- "$@" 2>&1 | grep -E "Error|error|  File|line [0-9]|SHOT|INFO"
