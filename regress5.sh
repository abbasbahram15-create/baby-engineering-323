#!/bin/bash
# Retest the FINAL scrambled build: same suites as before (page.html / page2.html already point at it)
cd "$(dirname "$0")"; mkdir -p reg_final
for t in test13 test24c test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p; do
  s=$(date +%s); timeout 2400 node $t.js > reg_final/$t.out 2>&1; rc=$?
  [ $t = test23 ] && cp t23_tender.html t23_cert.html t23_backup.json reg_final/
  echo "final $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary_final.txt
done
echo ALLDONE_FINAL >> reg_summary_final.txt
