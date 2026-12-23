#!/bin/zsh
# Rebuilds every vehicle, or the ones named: art/vehicles/build.sh gt truck
cd "$(dirname "$0")"; B=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
nice -n 19 "$B" -b -t 4 --python-exit-code 1 --python export.py -- "$@"
