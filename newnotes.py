# newnotes.py RUN AGENT…   prints the testers' answers of a run, leaving out the agents named
import json,sys
J='/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows/%s/journal.jsonl'%sys.argv[1]; seen=sys.argv[2:]
for l in open(J,encoding='utf8'):
    d=json.loads(l)
    if d.get('type')!='result' or any(d.get('agentId','').startswith(s) for s in seen): continue
    r=d.get('result')
    if isinstance(r,str):
        try: r=json.loads(r)
        except Exception: print(r[:6000]); continue
    print('=====',d.get('agentId'))
    for x in r.get('repairs',[]): print('·',x.get('id'),'| seen before',x.get('faultSeenBefore'),'| gone',x.get('goneNow'),'|',x.get('how','')[:650])
    for x in r.get('findings',[]): print('\n!!',x.get('severity'),'|',x.get('item'),'|',x.get('where')); [print('  ',k.upper()+':',x.get(k)) for k in ('problem','evidence','fix')]
    print('\nheld:',json.dumps(r.get('held'),ensure_ascii=False)[:3000])
