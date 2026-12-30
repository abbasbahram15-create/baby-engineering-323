#!/bin/bash
# ./on.sh NAME PAGE TAG test1 test2 …   runs tests of work copy NAME on one of its pages (so a page can be built while other tests still run) -> on_TAG.txt
S="$(cd "$(dirname "$0")" && pwd)"; N=$1; PG=$2; TAG=$3; shift 3; cd "$S/wt/$N" || exit 1; OUT="$S/on_$TAG.txt"; : > "$OUT"
for t in "$@"; do f=tests_mr/$t.js; s=$(date +%s); pin=""; grep -q "shiftdate" $f && pin="-r ./tests_mr/shiftdate.js"; case $t in t6_alerts|t7_compat|t8_crawl) pin="-r ./tests_mr/shiftdate.js";; esac
  env MR_NOW=2026-12-02T10:30:00Z MR_URL=http://127.0.0.1:8765/wt/$N/$PG timeout ${LIMIT:-900} node $pin $f > "$S/.on_$TAG.out" 2>&1; rc=$?
  echo "$t exit=$rc $(( $(date +%s)-s ))s $(grep -m4 -E 'FAIL|Error' "$S/.on_$TAG.out" | cut -c1-300 | tr '\n' '|')" >> "$OUT"; done
echo "ALLDONE $(date -u +%H:%M)" >> "$OUT"
