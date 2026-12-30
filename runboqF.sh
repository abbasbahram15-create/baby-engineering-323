#!/bin/bash
# Run the estimating suites and the BOQ tests against the BOQ page: ./runboqF.sh TAG [page]
cd "$(dirname "$0")"; TAG=$1; PG=${2:-page_boq.html}; mkdir -p reg_$TAG; : > reg_$TAG/summary.txt
for t in b1_cut b3_shape b4_backup b5_signup p1_view p4_bill p5_3d p7_oldapp p8_editguard w1_view w2_edit w3_openings w4_floor w5_3d w6_import w7_views w8_labels; do
  s=$(date +%s); MR_URL=http://127.0.0.1:8767/$PG timeout 1500 node tests_mr/$t.js > reg_$TAG/$t.out 2>&1; rc=$?
  echo "$t exit=$rc $(( $(date +%s) - s ))s pass=$(grep -cE '^PASS' reg_$TAG/$t.out) $(grep -m1 -E '^FAIL' reg_$TAG/$t.out | cut -c1-140)" >> reg_$TAG/summary.txt
done; echo ALLDONE >> reg_$TAG/summary.txt
