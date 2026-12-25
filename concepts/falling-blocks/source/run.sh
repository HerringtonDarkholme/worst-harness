#!/bin/zsh
cd /private/tmp/claude-501/s/856395707829/scratchpad/falling; echo > log.txt; (./go.sh "$@" > log.txt 2>&1; echo finished >> log.txt) &!
