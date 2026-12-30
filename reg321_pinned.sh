#!/bin/bash
# The three date-sensitive suites on the 3.2.1 protected build with the date pinned to the day of the 3.2 baseline run (2 Dec 2026, 10:30 UTC)
cd "$(dirname "$0")"; OUT=reg_follow321; mkdir -p $OUT; : > reg_summary_pinned321.txt
for t in t6_alerts t7_compat t8_crawl; do
  s=$(date +%s); MR_NOW=2026-12-02T10:30:00Z MR_URL=http://127.0.0.1:8767/page.html timeout 3000 node -r ./tests_mr/shiftdate.js tests_mr/$t.js > $OUT/$t.pinned321.out 2>&1; rc=$?
  echo "pinned321 $t exit=$rc $(( $(date +%s) - s ))s pass=$(grep -cE '^PASS' $OUT/$t.pinned321.out) $(grep -m1 -E '^FAIL' $OUT/$t.pinned321.out | cut -c1-200)" | tee -a reg_summary_pinned321.txt
done
echo ALLDONE >> reg_summary_pinned321.txt
