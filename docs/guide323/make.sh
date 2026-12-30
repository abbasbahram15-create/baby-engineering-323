#!/bin/bash
# docs/guide323/make.sh [DICT]   corrects the guide (apply.py), builds the three PDFs in S/guide323 and lists what changed -> guide323/log.txt ; pictures of the changed pages in guide323/look_*
S="$(cd "$(dirname "$0")/../.." && pwd)"; cd "$S" || exit 1
if [ -e "$S/.guide323.lock" ] && kill -0 "$(cat "$S/.guide323.lock")" 2>/dev/null; then echo "already running"; exit 1; fi; echo $$ > "$S/.guide323.lock"; trap 'rm -f "$S/.guide323.lock"' EXIT
python3 docs/guide323/apply.py "$@" > .guide323.apply 2>&1; rc=$?; cat .guide323.apply; [ $rc = 0 ] || exit 1; cp .guide323.apply guide323/log.txt; cd guide323
for x in "build_pdf.py user" "build_pdf.py admin" "build_ml.py ar" "build_ml.py ckb"; do nice -n 12 python3 -W ignore $x 2>&1 | grep -v "^PDF " >> log.txt; done; cd ..
for x in "BABY-Engineering-User-Guide en" "BABY-Engineering-Admin-Guide admin" "BABY-Engineering-User-Guide-Arabic ar" "BABY-Engineering-User-Guide-Kurdish ckb"; do set -- $x; nice -n 12 python3 docs/guide323/pages.py $1 guide323/look_$2 >> guide323/log.txt 2>&1; done; echo ALLDONE >> guide323/log.txt
