#!/bin/bash
# ./par.sh NAME JOBS [test …]   runs tests of a work copy side by side (JOBS at a time) -> par_NAME.txt, outputs in par_NAME/ (with EXT=_pub: par_NAME_pub.txt) ; without a list: every test of tests_mr
# Editions (page_boq.html, page_web.html) must be built before (wt.sh build, web_open.py). Longest first, so that no long one stands alone at the end.
# web2_rules, web3_flow and web4_langs use the REAL online project with test accounts: never part of this run. web5_pub and web6_download need their own addresses.
# Tests that measure time (w6_import, w_rev05_import) and those that write the same file (t7_compat, b4_backup, s3_restore) run one after the other at the end.
S="$(cd "$(dirname "$0")" && pwd)"; N=$1; J=${2:-3}; shift 2; D="$S/wt/$N"; O="$S/par_$N${EXT:-}"; SUM="$S/par_$N${EXT:-}.txt"; mkdir -p "$O"; : > "$SUM"
export S N D O SUM MR_NOW=${MR_NOW:-2026-12-02T10:30:00Z} EXT=${EXT:-} 
SKIP=" web2_rules web4_langs web5_pub web6_download mr_lib mr_setup s_lib c_lib pay_lib libs web_mock shiftdate web3_flow dbg_switch dbg_t3 p_shot p_shot2 p_shot3 shots_t4 shots_t5 shots_t6 p2_edit p3_hall p6_views $NOT "
LONG="t8_crawl b2_crawl n1_pdf si1_concrete f_found m3_left d3_payroll c1_contract w_g4_move w_g5_openings w_g13_measure s5_queue"; LAST="t7_compat b4_backup s3_restore w6_import w_rev05_import"
L="$*"; [ -z "$L" ] && L=$(cd "$D/tests_mr" && ls *.js | sed 's/\.js$//' | tr '\n' ' ')
one(){ t=$1; f=tests_mr/$t.js; cd "$D" || exit 1; pin=""; grep -q shiftdate $f && pin="-r ./tests_mr/shiftdate.js"; case $t in t6_alerts|t7_compat|t8_crawl) pin="-r ./tests_mr/shiftdate.js";; esac
  B=http://127.0.0.1:8765/wt/$N; PG=page$EXT.html; case $t in b[0-9]_*) PG=page_boq$EXT.html;; esac; W=""; grep -q web_mock $f && W="WEB_URL=$B/page_web$EXT.html"
  case $t in n1_pdf) W="WEB_URL=$B/boq/baby-boq-web$([ -n "$EXT" ] && echo .pub).html";; esac   # the real file, not the one opened up for the tests
  s=$(date +%s); env $W FULL_URL=$B/page$EXT.html MR_URL=$B/$PG timeout ${LIMIT:-1800} node $pin $f > "$O/$t.out" 2>&1; rc=$?
  echo "$t exit=$rc $(( $(date +%s)-s ))s pass=$(grep -cE '^PASS' "$O/$t.out") $(grep -m2 -E '^FAIL|Error' "$O/$t.out" | cut -c1-240 | tr '\n' '|')" >> "$SUM"; }
export -f one
has(){ case " $2 " in *" $1 "*) return 0;; esac; return 1; }
A=""; Z=""; for t in $LONG; do has $t "$L" && ! has $t "$SKIP" && A="$A $t"; done; for t in $L; do has $t "$SKIP" && continue; has $t "$LONG" && continue; if has $t "$LAST"; then Z="$Z $t"; else A="$A $t"; fi; done
printf '%s\n' $A | xargs -P "$J" -I{} bash -c 'one {}'
for t in $Z; do one $t; done
echo "ALLDONE $(date -u +%H:%M) failed: $(grep -vc 'exit=0 ' "$SUM")" >> "$SUM"
