#!/bin/bash
# v30 regression on the readable build: the same suites as reg_pub2 (page.html and page2.html both hold the v30 build);
# test24c_v30 = test24c with the v30 receive step after the purchase
cd "$(dirname "$0")"; mkdir -p reg_v30; : > reg_summary_v30.txt
for t in test13 test24c test24c_v30 test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p; do
  s=$(date +%s); timeout 2400 node $t.js > reg_v30/$t.out 2>&1; rc=$?
  [ $t = test23 ] && cp t23_tender.html t23_cert.html t23_backup.json reg_v30/
  echo "v30 $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary_v30.txt
done
echo ALLDONE_V30 >> reg_summary_v30.txt
