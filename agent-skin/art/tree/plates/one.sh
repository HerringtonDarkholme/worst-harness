# one picture: directory with s.txt, optional in.png and h.txt (name of the common head)
cd "$1" || exit 1; [ -s concept.png ] && exit 0; cat "../$(cat h.txt 2>/dev/null || echo head.txt)" s.txt > prompt.txt
if [ -f in.png ]; then nice codex exec --skip-git-repo-check --ephemeral -s workspace-write -i "$PWD/in.png" -C "$PWD" - < prompt.txt > log.txt 2>&1; else nice codex exec --skip-git-repo-check --ephemeral -s workspace-write -C "$PWD" - < prompt.txt > log.txt 2>&1; fi
[ -s concept.png ] && echo "$1 done" || echo "$1 FAILED $(tail -c 200 log.txt)"
