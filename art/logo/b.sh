#!/bin/sh
cd "$(dirname "$0")" && NODE_PATH=../../node_modules ../../node_modules/.bin/esbuild scene.js --bundle --format=iife --outfile=scene.bundle.js --log-level=warning
