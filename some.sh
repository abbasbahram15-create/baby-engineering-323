#!/bin/bash
# ./some.sh NAME test1 test2 …   runs these tests on a work copy, one after another -> some_NAME.txt
S="$(cd "$(dirname "$0")" && pwd)"; N=$1; shift; cd "$S/wt/$N" || exit 1; OUT="$S/some_$N.txt"; : > "$OUT"
for t in "$@"; do f=tests_mr/$t.js; s=$(date +%s); pin=""; grep -q "shiftdate" $f && pin="-r ./tests_mr/shiftdate.js"; case $t in t6_alerts|t7_compat|t8_crawl) pin="-r ./tests_mr/shiftdate.js";; esac; W=""; grep -q "web_mock" $f && W="WEB_URL=http://127.0.0.1:8765/wt/$N/page_web.html"
  case $t in b[0-9]_*) PG=page_boq.html;; *) PG=page.html;; esac
  env $W MR_NOW=2026-12-02T10:30:00Z MR_URL=http://127.0.0.1:8765/wt/$N/$PG timeout 900 node $pin $f > $S/wt/$N/.some.out 2>&1; rc=$?
  echo "$t exit=$rc $(( $(date +%s)-s ))s $(grep -m3 -E 'FAIL|Error' $S/wt/$N/.some.out | cut -c1-260 | tr '\n' '|')" >> "$OUT"; done
echo ALLDONE >> "$OUT"
