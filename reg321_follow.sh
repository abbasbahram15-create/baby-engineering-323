#!/bin/bash
# Follow-up to the 3.2.1 protected regression (13 Dec):
# (1) test13b_p / test13t_p could not reach port 8766 (no server) -> run again now that it is served, on the 3.2.1 protected build (page2.html)
# (2) t6_alerts / t7_compat / t8_crawl use today's date -> run them on the exact published 3.2 page today, to tell the date from the change
cd "$(dirname "$0")"; OUT=reg_follow321; mkdir -p $OUT; : > reg_summary_follow321.txt
for t in test13b_p test13t_p; do
  s=$(date +%s); timeout 2400 node $t.js > reg_p3_21/$t.out 2>&1; rc=$?
  echo "p3_21 $t exit=$rc $(( $(date +%s) - s ))s lines=$(wc -l < reg_p3_21/$t.out)" | tee -a reg_summary_follow321.txt
done
for t in t6_alerts t7_compat t8_crawl; do
  s=$(date +%s); MR_URL=http://127.0.0.1:8767/page.v32pub.html timeout 3000 node tests_mr/$t.js > $OUT/$t.v32.out 2>&1; rc=$?
  echo "v32today $t exit=$rc $(( $(date +%s) - s ))s pass=$(grep -cE '^PASS' $OUT/$t.v32.out) $(grep -m1 -E '^FAIL' $OUT/$t.v32.out | cut -c1-160)" | tee -a reg_summary_follow321.txt
done
echo ALLDONE >> reg_summary_follow321.txt
