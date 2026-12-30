#!/bin/bash
# $1 = message, rest files
cd /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/wt/s; m=$1; shift; git add -u boq tests_mr guide; git add "$@" && git -c user.name="B.A.B.Y Engineering" -c user.email="noreply@users.noreply.github.com" commit -q -m "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01AKRMtSrNY12c6qQovRuDfF" && git log --oneline -1
