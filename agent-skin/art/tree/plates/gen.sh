# sh gen.sh IMAGE name name name   (three at a time at most)
img=$1; shift; H=${HEAD_FILE:-head.txt}
for k in "$@"; do (cd $k; cat ../$H s.txt > prompt.txt; I=""; [ "$img" = none ] || I="-i $img"; nice codex exec --skip-git-repo-check --ephemeral -s workspace-write $I -C "$PWD" - < prompt.txt > log.txt 2>&1; ls -la concept.png 2>&1 | awk -v k=$k '{print k,$5}') & done; wait
