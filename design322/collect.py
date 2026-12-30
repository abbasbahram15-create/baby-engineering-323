# Collects from the builders' journals: the "What's new" sentences, guide corrections, open points and rulings -> design322/COLLECTED.md
import json, glob, os
D='/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows'
RUNS=['wf_a9e235b7-209','wf_ad0f3601-f7e','wf_d21966ca-629','wf_fc32073f-f6a','wf_533a1aee-ef4']+[x for x in os.environ.get('MORE','').split() if x]
new,guide,openp,rul,tests,fixed=[],[],[],[],[],[]
for r in RUNS:
    p=os.path.join(D,r,'journal.jsonl')
    if not os.path.exists(p): continue
    for l in open(p,encoding='utf-8'):
        try: j=json.loads(l)
        except: continue
        x=j.get('result')
        if not isinstance(x,dict): continue
        w=r[3:11]
        for it in x.get('items',x.get('lines',[])) or []:
            if isinstance(it,dict): new.append('- **%s**: %s'%(it.get('item') or it.get('line'), it.get('whatsNew','')))
        for a,b in (('guideCorrections',guide),('notDone',openp),('openPoints',openp),('rulings',rul),('existingTestsChanged',tests)):
            for y in x.get(a) or []: b.append('- [%s] %s'%(w,y))
        for y in x.get('results') or []: fixed.append('- [%s] %s: %s. %s'%(w,y.get('outcome'),y.get('finding'),y.get('how')))
        for y in x.get('findings') or []:
            if y.get('severity')=='minor': openp.append('- [%s] MINOR %s (%s): %s. Fix: %s'%(w,y.get('item'),y.get('where'),y.get('problem'),y.get('fix')))
out='# Collected from the builders (made by collect.py)\n'
for t,L in (("What's new, one sentence per repair",new),('Guide corrections',guide),('Open points',openp),('Rulings of the builders',rul),('Older tests changed',tests),('Findings of the reviewers and what was done',fixed)): out+='\n## %s (%d)\n'%(t,len(L))+'\n'.join(L)+'\n'
open('design322/COLLECTED.md','w',encoding='utf-8').write(out); print({'new':len(new),'guide':len(guide),'open':len(openp),'rulings':len(rul),'tests':len(tests),'fixed':len(fixed)})
