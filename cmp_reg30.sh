#!/bin/bash
# Compare two regression folders suite by suite, dates normalised:  cmp_reg30.sh reg_v30 reg_pub30
cd "$(dirname "$0")"; A=${1:-reg_v30}; B=${2:-reg_pub30}
norm(){ sed -E 's/20[0-9]{2}-[0-9]{2}-[0-9]{2}/DATE/g; s/[A-Z][a-z]{2} [0-9]{1,2}, 20[0-9]{2}/DATE/g; s/[0-9]{1,2} [A-Z][a-z]{2} 20[0-9]{2}/DATE/g'; }
for f in $A/*.out; do t=$(basename $f .out); b=$B/$t.out; [ -f $b ] || { echo "== $t: missing in $B"; continue; }
  n=$(diff <(norm < $f) <(norm < $b) | grep -c '^[<>]'); echo "== $t: $n differing lines"; diff <(norm < $f) <(norm < $b) | grep '^[<>]' | cut -c1-240 | head -${MAXL:-12}; done
