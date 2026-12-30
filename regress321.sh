#!/bin/bash
# v3.2 pass A (readable) or B (protected): every browser test, then the 17 older suites; outputs in reg_<tag>/, summary in reg_summary_<tag>.txt
# page.html (and page2.html, a copy) hold the build under test; served on 8765 (older suites) and 8767 (MR_URL)
cd "$(dirname "$0")"; TAG=${1:-p3_21}; mkdir -p reg_$TAG; : > reg_summary_$TAG.txt
cp page.html page2.html
# the three test servers must answer (13 Dec: 8766 was not running and two suites failed for that reason alone)
for p in 8765 8766 8767; do curl -s -o /dev/null --max-time 3 http://127.0.0.1:$p/page.html || { (setsid nohup python3 -m http.server $p --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 1; echo "started server $p"; }; done
node --test boq/tests/*.test.js > reg_$TAG/unit.out 2>&1; echo "$TAG unit $(grep -E '^# (pass|fail)' reg_$TAG/unit.out | tr '\n' ' ')" | tee -a reg_summary_$TAG.txt
for t in s1_portal_xss t1_data t2_request t3_buy t4_store t5_money t6_alerts t7_compat t9_review t9b_cancel t9c_bought t9d_version p1_view p4_bill p5_3d p7_oldapp p8_editguard w1_view w2_edit w3_openings w4_floor w5_3d w6_import w7_views w8_labels t8_crawl; do
  # these three read the demo's fixed dates against today's date: run them on the day of the 3.2 baseline (tests_mr/shiftdate.js)
  pin=""; case $t in t6_alerts|t7_compat|t8_crawl) pin="-r ./tests_mr/shiftdate.js";; esac
  s=$(date +%s); MR_NOW=${MR_NOW:-2026-12-02T10:30:00Z} MR_URL=http://127.0.0.1:8767/page.html timeout 3000 node $pin tests_mr/$t.js > reg_$TAG/$t.out 2>&1; rc=$?
  echo "$TAG $t exit=$rc $(( $(date +%s) - s ))s pass=$(grep -cE '^PASS' reg_$TAG/$t.out) $(grep -m1 -E '^FAIL' reg_$TAG/$t.out | cut -c1-160)" | tee -a reg_summary_$TAG.txt
done
for t in test13 test24c test24c_v30 test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p; do
  s=$(date +%s); timeout 2400 node $t.js > reg_$TAG/$t.out 2>&1; rc=$?
  [ $t = test23 ] && cp t23_tender.html t23_cert.html t23_backup.json reg_$TAG/
  echo "$TAG $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary_$TAG.txt
done
echo ALLDONE >> reg_summary_$TAG.txt
