#!/bin/bash
# joins the finished parts into the work copy j: ./join.sh p f c d a b s m   (git remembers solved conflicts: rerere)
S="$(cd "$(dirname "$0")" && pwd)"; cd "$S/wt/j" || exit 1
export GIT_AUTHOR_NAME="B.A.B.Y Engineering" GIT_AUTHOR_EMAIL="noreply@users.noreply.github.com" GIT_COMMITTER_NAME="B.A.B.Y Engineering" GIT_COMMITTER_EMAIL="noreply@users.noreply.github.com"
for b in "$@"; do out=$(git merge -m "Join r322-$b" r322-$b 2>&1); if git diff --name-only --diff-filter=U | grep -q .; then
    # the shared rules file only grows at its end: both blocks stay
    grep -qE '^(<<<<<<<|>>>>>>>)' boq/rules_core.js && python3 "$S/keepboth.py" boq/rules_core.js && node -e "require('./boq/rules_core.js')"
    # conflicts that rerere has solved already have no marks left
    left=$(for f in $(git diff --name-only --diff-filter=U); do grep -lE '^(<<<<<<<|>>>>>>>)' "$f"; done); if [ -z "$left" ]; then git add -A; git commit -q --no-edit; echo "$b: joined (earlier solutions used)"; else echo "$b: CONFLICT in $left"; exit 1; fi
  else echo "$b: $(echo "$out" | tail -1 | cut -c1-100)"; fi; done
git log --oneline | head -1
