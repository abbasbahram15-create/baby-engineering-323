#!/bin/bash
# v3.2 pass A (readable) or B (protected): every browser test, then the 17 older suites; outputs in reg_<tag>/, summary in reg_summary_<tag>.txt
# page.html (and page2.html, a copy) hold the build under test; served on 8765 (older suites) and 8767 (MR_URL)
cd "$(dirname "$0")"; TAG=${1:-r3_2}; mkdir -p reg_$TAG; : > reg_summary_$TAG.txt
cp page.html page2.html
node --test boq/tests/*.test.js > reg_$TAG/unit.out 2>&1; echo "$TAG unit $(grep -E '^# (pass|fail)' reg_$TAG/unit.out | tr '\n' ' ')" | tee -a reg_summary_$TAG.txt
for t in t1_data t2_request t3_buy t4_store t5_money t6_alerts t7_compat t9_review t9b_cancel t9c_bought t9d_version p1_view p4_bill p5_3d p7_oldapp p8_editguard w1_view w2_edit w3_openings w4_floor w5_3d w6_import w7_views w8_labels t8_crawl; do
  s=$(date +%s); MR_URL=http://127.0.0.1:8767/page.html timeout 3000 node tests_mr/$t.js > reg_$TAG/$t.out 2>&1; rc=$?
  echo "$TAG $t exit=$rc $(( $(date +%s) - s ))s pass=$(grep -cE '^PASS' reg_$TAG/$t.out) $(grep -m1 -E '^FAIL' reg_$TAG/$t.out | cut -c1-160)" | tee -a reg_summary_$TAG.txt
done
for t in test13 test24c test24c_v30 test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p; do
  s=$(date +%s); timeout 2400 node $t.js > reg_$TAG/$t.out 2>&1; rc=$?
  [ $t = test23 ] && cp t23_tender.html t23_cert.html t23_backup.json reg_$TAG/
  echo "$TAG $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary_$TAG.txt
done
echo ALLDONE >> reg_summary_$TAG.txt
