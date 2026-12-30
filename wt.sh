#!/bin/bash
# Separate work copies for builders (git worktrees), all served by the one test server on 8765.
#   ./wt.sh new NAME [BASE]   makes wt/NAME on branch r322-NAME, cut from repair322 (or from BASE)
#   ./wt.sh build NAME   builds the full app there and its test page: http://127.0.0.1:8765/wt/NAME/page.html
S="$(cd "$(dirname "$0")" && pwd)"; cd "$S"; N=$2; W="$S/wt/$N"
case $1 in
new) mkdir -p wt; git worktree add -q -b r322-$N "$W" "${3:-repair322}" || exit 1
     for f in page.html.bak31 xlsx.full.min.js vendor ifc_sample_in pdfjs page_321x.html page_life.html page_r30.html page_r31.html vendor_test; do ln -s "$S/$f" "$W/$f"; done
     ln -s "$S/boq/node_modules" "$W/boq/node_modules"; echo "$W on branch r322-$N";;
build) cd "$W/boq" && python3 build.py ${3:-} && cd .. && python3 mkpage.py boq/${4:-boq-takeoff.html} ${5:-page.html} open;;
*) echo "usage: wt.sh new|build NAME";;
esac
