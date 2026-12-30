# python3 trynotes.py RUN   prints the testers' answers of a last-check run that are in so far
import json,sys,os
B='/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows/'+sys.argv[1]+'/journal.jsonl'
full=len(sys.argv)>2
for l in open(B,encoding='utf8'):
    d=json.loads(l)
    if d.get('type')!='result': continue
    r=d.get('result') or d.get('value') or {}
    if isinstance(r,str):
        try: r=json.loads(r)
        except Exception: print(r[:3000]); continue
    print('==========',d.get('agentId') or d.get('key','')[:20],[k for k in r])
    for x in r.get('repairs',[]): print('·',x['id'],'| seen before:',x['faultSeenBefore'],'| gone now:',x['goneNow'],'|',x['how'][:1200 if full else 500],'|',x['script'])
    for f in r.get('findings',[]): print('\n!!',f['severity'],'|',f['item'],'|',f['where'],'\n   PROBLEM:',f['problem'],'\n   EVIDENCE:',f['evidence'],'\n   FIX:',f['fix'])
    if full: print('HELD:'); [print('  -',h[:400]) for h in r.get('held',[])]
