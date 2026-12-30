# report.py AGENTID   prints what a builder handed in (from the journals)
import json,sys,glob
i=sys.argv[1]
for f in glob.glob('/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows/*/journal.jsonl'):
    for l in open(f,encoding='utf8'):
        d=json.loads(l)
        if d.get('type')=='result' and (d.get('agentId')==i or i in json.dumps(d)[:400]):
            r=d.get('result'); r=r if isinstance(r,(dict,list)) else str(r)
            if isinstance(r,dict):
                for k,v in r.items():
                    print('##',k); print(v if isinstance(v,str) else json.dumps(v,ensure_ascii=False,indent=1))
            else: print(r)
