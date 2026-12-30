#!/bin/bash
# Use a server already on 8765 if there is one; otherwise run2.sh starts one for this command only.
cd "$(dirname "$0")/.." || exit 1
if curl -s -o /dev/null http://127.0.0.1:8765/; then "$@"; exit $?; fi
exec bash tests_mr/run2.sh "$@"
######################################################################################################################################
kill $S1 $S2 2>/dev/null; wait $S1 $S2 2>/dev/null
exit $rc
