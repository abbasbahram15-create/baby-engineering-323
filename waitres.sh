#!/bin/bash
# waits until one more builder's result stands in the journals (or a workflow ends), then prints which one
P=/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows
R="${RUNS:-wf_a9e235b7-209 wf_ad0f3601-f7e wf_d21966ca-629 wf_fc32073f-f6a wf_533a1aee-ef4}"
count(){ local n=0; for r in $R; do n=$((n+$(grep -c '"type":"result"' $P/$r/journal.jsonl 2>/dev/null))); done; echo $n; }
n0=${1:-$(count)}
for i in $(seq 1 700); do n=$(count); [ "$n" -gt "$n0" ] && break; sleep 10; done
echo "results: $n0 -> $n at $(date -u +%H:%M)"
for r in $R; do python3 - "$P/$r/journal.jsonl" <<'P2'
import json,sys
lab={}
for l in open(sys.argv[1],encoding='utf8'):
    try: d=json.loads(l)
    except Exception: continue
    if d.get('type')=='started': lab[d['agentId']]=[d.get('label'),'running']
    elif d.get('type')=='result' and d.get('agentId') in lab: lab[d['agentId']][1]='DONE'
for a,(x,s) in lab.items(): print(' ',s,x,a)
P2
done
