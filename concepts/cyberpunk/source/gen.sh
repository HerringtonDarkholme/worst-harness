#!/bin/zsh
# gen.sh dir: one codex picture, one at a time
D=/private/tmp/claude-501/s/856395707829/scratchpad/cyberpunk; cd $D/$1
timeout 900 codex exec --skip-git-repo-check --ephemeral -s workspace-write -C $D/$1 -i reference.png - < prompt.txt > log.txt 2>&1; tail -3 log.txt
