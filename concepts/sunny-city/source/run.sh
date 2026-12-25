#!/bin/zsh
# run.sh name refs-or-"" kind(cut|plate)  : prompt from name.txt
cd ${0:h}; n=$1; [[ $3 == cut ]] && k=cut.txt || k=/dev/null
mkdir -p w/$n; r=(); for f in ${=2}; do cp $f w/$n/; r+=(-i $f); done
(cd w/$n; { cat ../../head.txt ../../$k; echo "FILE NAME: $n.png"; cat ../../$n.txt; } > p.txt; codex exec --skip-git-repo-check --ephemeral -s workspace-write -C "$PWD" $r - < p.txt > log.txt 2>&1); ls -la w/$n/$n.png
