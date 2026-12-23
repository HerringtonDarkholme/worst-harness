#!/bin/zsh
cd /private/tmp/claude-501/s/856395707829/scratchpad/falling; export NODE_PATH=/Users/hd/code/repl-agent/agent-skin/node_modules; for x in main:bundle play:live.bundle; do /Users/hd/code/repl-agent/agent-skin/node_modules/.bin/esbuild ${x%%:*}.js --bundle --format=iife --outfile=${x##*:}.js --log-level=warning; done
