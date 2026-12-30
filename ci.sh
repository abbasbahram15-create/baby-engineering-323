#!/bin/bash
# ./ci.sh DIR "message"   commits everything in DIR with the project's name and the two closing lines
cd "$1" || exit 1; git add -A; printf '%s\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>\nClaude-Session: https://claude.ai/code/session_01AKRMtSrNY12c6qQovRuDfF\n' "$2" | git -c user.name="B.A.B.Y Engineering" -c user.email="noreply@users.noreply.github.com" commit -q -F - && git log --oneline | head -1
