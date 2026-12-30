#!/bin/bash
# The 17 older suites (test13 … test38) on the page of a work copy, in a folder of their own, so that S/page.html stays untouched.
#   ./old.sh NAME [test …]  -> old_NAME.txt, outputs in old_NAME/out ; compare with reg_summary_full0.txt (3.2.1: only test13, test24c, test23 fail) and reg_p3_21/ or reg_full0/
S="$(cd "$(dirname "$0")" && pwd)"; N=$1; shift; D="$S/wt/$N"; O="$S/old_$N"; SUM="$S/old_$N.txt"; rm -rf "$O"; mkdir -p "$O/out"; : > "$SUM"
L="$*"; [ -z "$L" ] && L="test13 test24c test24c_v30 test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p"
cd "$O" || exit 1
for f in "$S"/*; do b=$(basename "$f"); case $b in test*.js|out|old_*|reg_*|wt|boq|tests_mr|page*.html|par_*) continue;; esac; ln -s "$f" "$b" 2>/dev/null; done
ln -s "$D/boq" boq; ln -s "$D/tests_mr" tests_mr
for f in "$D"/test*.js; do sed "s#127\.0\.0\.1:876[567]/page[23]\{0,1\}\.html#127.0.0.1:8765/wt/$N/page.html#g" "$f" > "$(basename "$f")"; done
for t in $L; do s=$(date +%s); timeout 2400 node $t.js > out/$t.out 2>&1; rc=$?; echo "$t exit=$rc $(( $(date +%s) - s ))s $(grep -m1 -iE 'error|fail' out/$t.out | cut -c1-200)" >> "$SUM"; done
echo "ALLDONE $(date -u +%H:%M)" >> "$SUM"
