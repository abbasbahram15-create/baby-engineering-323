#!/bin/bash
# ./pub.sh NAME   makes the three protected files of a work copy (full, BOQ, online BOQ) with low priority -> wt/NAME/boq/*.pub.html, log pub_NAME.txt
S="$(cd "$(dirname "$0")" && pwd)"; cd "$S/wt/$1/boq" || exit 1; L="$S/pub_$1.txt"; : > "$L"
python3 build.py >/dev/null && python3 build.py boq >/dev/null && python3 build.py boq-web >/dev/null || { echo "build failed" >> "$L"; exit 1; }
for x in "scramble.js boq-takeoff.html boq-takeoff.pub.html" "scramble.js baby-boq.html baby-boq.pub.html" "scramble_web.js baby-boq-web.html baby-boq-web.pub.html"; do s=$(date +%s); nice -n 15 node --max-old-space-size=6000 $x >> "$L" 2>&1; echo "exit=$? $(( $(date +%s)-s ))s  $x" >> "$L"; done
ls -la *.pub.html | awk '{print $5,$9}' >> "$L"; echo ALLDONE >> "$L"
