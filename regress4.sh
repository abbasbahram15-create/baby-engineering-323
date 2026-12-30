#!/bin/bash
# The two long 4-language crawls (they use page2.html on port 8766), on both builds
cd "$(dirname "$0")"
until grep -q ALLDONE2 reg_summary2.txt 2>/dev/null; do sleep 5; done
for label in readable scrambled; do
  if [ $label = readable ]; then src=boq/boq-takeoff.html; else src=boq/boq-takeoff.pub.html; fi
  python3 -c "
a=open('page.html.bak31',encoding='utf8').read()[:129]
open('page2.html','w',encoding='utf8').write(a+open('$src',encoding='utf8').read()+'\n</body></html>')"
  for t in test13b_p test13t_p; do
    s=$(date +%s); timeout 2400 node $t.js > reg_$label/$t.out 2>&1; rc=$?
    echo "$label $t exit=$rc $(( $(date +%s) - s ))s" | tee -a reg_summary3.txt
  done
done
echo ALLDONE3 >> reg_summary3.txt
