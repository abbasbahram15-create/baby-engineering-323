#!/bin/bash
# args: page outfile tests...
cd /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/wt/s
P=$1; O=$2; shift 2; : > $O
for t in "$@"; do if [[ $t == D:* ]]; then t=${t#D:}; MR_NOW=2026-12-02T10:30:00Z MR_URL=$P timeout 400 node -r ./tests_mr/shiftdate.js $t.js >$O.t 2>&1; else MR_URL=$P timeout 400 node $t.js >$O.t 2>&1; fi; rc=$?; tail -4 $O.t | cut -c1-500 >> $O; echo "== $t rc=$rc" >> $O; done; echo ALLDONE >> $O
