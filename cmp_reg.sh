#!/bin/bash
# Compare reg_v30/ with reg_pub2/ suite by suite, dates normalised
cd "$(dirname "$0")"
norm(){ sed -E 's/20[0-9]{2}-[0-9]{2}-[0-9]{2}/DATE/g; s/[A-Z][a-z]{2} [0-9]{1,2}, 20[0-9]{2}/DATE/g; s/[0-9]{1,2} [A-Z][a-z]{2} 20[0-9]{2}/DATE/g'; }
for f in reg_v30/*.out; do t=$(basename $f .out); b=reg_pub2/$t.out; [ "$t" = test24c_v30 ] && b=reg_pub2/test24c.out
  n=$(diff <(norm < $b) <(norm < $f) | grep -c '^[<>]'); echo "== $t: $n differing lines"; diff <(norm < $b) <(norm < $f) | grep '^[<>]' | cut -c1-240 | head -${MAXL:-12}; done
