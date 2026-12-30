#!/bin/bash
# Serve the scratchpad on 127.0.0.1:8765 (and :8766) while one command runs, then stop.
cd "$(dirname "$0")/.." || exit 1
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & S1=$!
python3 -m http.server 8766 --bind 127.0.0.1 >/dev/null 2>&1 & S2=$!
for i in $(seq 1 20); do curl -s -o /dev/null http://127.0.0.1:8765/ && break; sleep 0.2; done
"$@"; rc=$?
kill $S1 $S2 2>/dev/null; wait $S1 $S2 2>/dev/null
exit $rc
