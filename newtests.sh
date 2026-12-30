#!/bin/bash
# all tests written for 3.2.2 (not in the 3.2.1 regression list), on one work copy: ./newtests.sh NAME [page]  -> new_NAME.txt
S="$(cd "$(dirname "$0")" && pwd)"; N=$1; PG=${2:-page.html}; cd "$S/wt/$N" || exit 1; OUT="$S/new_$N.txt"; : > "$OUT"
# the other editions, for the tests that need them (BOQ app, online BOQ app, and the online page a test can look into)
(cd boq && python3 build.py boq && python3 build.py boq-web) > .nt.build 2>&1; python3 mkpage.py boq/baby-boq.html page_boq.html open >> .nt.build 2>&1; [ -f tests_mr/web_open.py ] && python3 tests_mr/web_open.py page_web.html >> .nt.build 2>&1
OLD=" $(cd "$S" && git ls-tree --name-only 63560d0 tests_mr/ | sed 's#tests_mr/##; s#\.js$##' | tr '\n' ' ') "
for f in tests_mr/*.js; do t=$(basename $f .js); case "$OLD" in *" $t "*) continue;; esac
  case $t in mr_lib|s_lib|libs|web_mock|web_*|shiftdate) continue;; esac
  s=$(date +%s); pin=""; grep -q "shiftdate" $f && pin="-r ./tests_mr/shiftdate.js"; case $t in t6_alerts|t7_compat|t8_crawl) pin="-r ./tests_mr/shiftdate.js";; esac
  W=""; grep -q "web_mock" $f && W="WEB_URL=http://127.0.0.1:8765/wt/$N/page_web.html"
  env $W MR_NOW=2026-12-02T10:30:00Z MR_URL=http://127.0.0.1:8765/wt/$N/$PG timeout 900 node $pin $f > $S/wt/$N/.nt.out 2>&1; rc=$?
  echo "$t exit=$rc $(( $(date +%s)-s ))s $(grep -m2 -E '^FAIL' $S/wt/$N/.nt.out | cut -c1-220 | tr '\n' '|')" >> "$OUT"; done
echo ALLDONE >> "$OUT"
