# minors.py : the small findings of the reviewers (the correctors get only the important ones) -> design322/MINORS.md ; MORE="wf_x wf_y" adds later workflows
import json,os
S='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'; B='/root/.claude/projects/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/subagents/workflows/'
W=['wf_a9e235b7-209','wf_ad0f3601-f7e','wf_d21966ca-629','wf_fc32073f-f6a','wf_533a1aee-ef4']+os.environ.get('MORE','').split()
# state of the points, per reviewer: a letter for each of his small points in order. d = done, h = done by harmony.py at the end, l = later, o = open
STATE={'ab231b':'ddddddd','acaf8d':'ddd','a52102':'d','aa82b3':'ddddd','a8067c':'ddldd','a24732':'dddddd','a82804':'dhhd'}; WORD={'d':'DONE','h':'DONE AT THE END (harmony.py)','l':'LATER','o':'OPEN'}; seen={}
out=['# Small findings of the reviewers (made by minors.py; done ones stand in DONE at the end of this file\'s script output)\n']; n=0; cnt={}
for w in W:
    p=B+w+'/journal.jsonl'
    if not os.path.exists(p): continue
    for l in open(p,encoding='utf-8'):
        j=json.loads(l); r=j.get('result')
        if not isinstance(r,dict): continue
        for f in r.get('findings',[]) or []:
            if f.get('severity')!='minor': continue
            n+=1; ag=(j.get('agentId') or '')[:6]; i=seen.get(ag,0); seen[ag]=i+1; st=WORD[(STATE.get(ag,'')+'o'*99)[i]]; cnt[st]=cnt.get(st,0)+1
            out.append('## %d '%n+st+' [%s %s] line %s — %s\n%s\n- seen: %s\n- repair: %s\n'%(w[3:11],(j.get('agentId') or '')[:6],f.get('line') or f.get('item'),f.get('where',''),f.get('problem',''),f.get('evidence',''),f.get('fix','')))
open(S+'/design322/MINORS.md','w',encoding='utf-8').write('\n'.join(out)); print(n,'small findings',cnt)
