#!/bin/zsh
cd /private/tmp/claude-501/s/856395707829/scratchpad/falling && NODE_PATH=/Users/hd/code/repl-agent/agent-skin/node_modules /Users/hd/code/repl-agent/agent-skin/node_modules/.bin/esbuild main.js --bundle --format=iife --outfile=bundle.js --log-level=warning && cd ../shot && lockf -k -t 600 ../abyss/browser.lock node ../falling/shot.mjs "$@"
