#!/bin/bash
# Run the same regression suites on the readable build and on the scrambled build
cd "$(dirname "$0")"
TESTS="test13 test24c test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36"
for label in readable scrambled; do
  if [ $label = readable ]; then python3 mkpage.py boq/boq-takeoff.html; else python3 mkpage.py boq/boq-takeoff.pub.html; fi
  mkdir -p reg_$label
  for t in $TESTS; do
    s=$(date +%s)
    timeout 900 node $t.js > reg_$label/$t.out 2>&1; rc=$?
    echo "$label $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary.txt
  done
done
echo ALLDONE >> reg_summary.txt
