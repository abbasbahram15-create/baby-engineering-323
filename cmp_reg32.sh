#!/bin/bash
# Compare two regression output folders suite by suite (the 17 older suites), dates normalised:  ./cmp_reg32.sh reg_r3_1 reg_r3_2
cd "$(dirname "$0")"; A=$1; B=$2
norm(){ sed -E 's/20[0-9]{2}-[0-9]{2}-[0-9]{2}/DATE/g; s/[A-Z][a-z]{2} [0-9]{1,2}, 20[0-9]{2}/DATE/g; s/[0-9]{1,2} [A-Z][a-z]{2} 20[0-9]{2}/DATE/g'; }
for t in test13 test24c test24c_v30 test28c test29 test31 test33 test37 test38 test6 test17 test32 test34 test36 test23 test13b_p test13t_p; do
  [ -f $A/$t.out ] && [ -f $B/$t.out ] || { echo "== $t: missing"; continue; }
  n=$(diff <(norm < $A/$t.out) <(norm < $B/$t.out) | grep -c '^[<>]'); echo "== $t: $n differing lines"; diff <(norm < $A/$t.out) <(norm < $B/$t.out) | grep '^[<>]' | cut -c1-220 | head -${MAXL:-8}; done
