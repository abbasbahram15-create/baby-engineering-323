#!/usr/bin/env python3
# python3 lastdo.py AGENTID [n] : what a builder did last (his last n texts and tool calls)
import sys,glob,json
a=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 6
f=glob.glob('/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows/*/agent-'+a+'.jsonl')[0]
out=[]
for l in open(f,encoding='utf8'):
    try: d=json.loads(l)
    except Exception: continue
    m=d.get('message',{}); c=m.get('content'); t=d.get('timestamp','')[11:16]
    if isinstance(c,list):
        for x in c:
            if x.get('type')=='text' and m.get('role')=='assistant': out.append(t+' SAYS '+x['text'][:500].replace('\n',' '))
            if x.get('type')=='tool_use': out.append(t+' DOES '+json.dumps(x.get('input'),ensure_ascii=False)[:420])
print('\n'.join(out[-n:]))
