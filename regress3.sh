#!/bin/bash
# Second batch: exported documents (test23) and the long 4-language crawls, on both builds
cd "$(dirname "$0")"
until grep -q ALLDONE reg_summary.txt 2>/dev/null; do sleep 5; done
for label in readable scrambled; do
  if [ $label = readable ]; then python3 mkpage.py boq/boq-takeoff.html; else python3 mkpage.py boq/boq-takeoff.pub.html; fi
  for t in test23 test13b_p test13t_p; do
    s=$(date +%s); timeout 1500 node $t.js > reg_$label/$t.out 2>&1; rc=$?
    [ $t = test23 ] && cp t23_tender.html reg_$label/ && cp t23_cert.html reg_$label/ && cp t23_backup.json reg_$label/
    echo "$label $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary2.txt
  done
done
echo ALLDONE2 >> reg_summary2.txt
