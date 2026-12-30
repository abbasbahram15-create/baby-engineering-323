import re
D=open('docs/2026-12-06-v321-design.md',encoding='utf-8').read().split('\n')
S=open('design321/finalcheck/summary.txt',encoding='utf-8').read().split('\n')
def cells(l): return [c.strip() for c in l.split('|')]
def words(c):
    c=c.replace('**','')
    return [w.strip() for w in re.split(r'[،,]',c) if w.strip()]
drows=[cells(D[i]) for i in range(1750,1762)]   # lines 1751..1762
prows=[cells(re.sub(r'^\d+\s+','',S[i])) for i in range(131,143)] # paper lines 132..143
for d,p in zip(drows,prows):
    d=[x for x in d if x!='']
    name_d=d[0]; name_p=p[0]
    out=[]
    for k,(dc,pc) in enumerate(zip(d[1:4],p[1:4])):
        dw=words(dc); pw=words(pc)
        if dw!=pw:
            out.append('col%d: only design=%s only paper=%s order_same=%s'%(k+1,[w for w in dw if w not in pw],[w for w in pw if w not in dw],sorted(dw)==sorted(pw)))
    print(('DIFF ' if out or name_d!=name_p else 'same ')+name_p+' || '+name_d, out)
# notes column vs "Small rules"
notes={cells(D[i])[1]:cells(D[i])[5] for i in range(1750,1762)}
small=[re.sub(r'^\d+\s+','',S[i]) for i in range(144,156)]
for (k,v),s in zip(notes.items(),small):
    s2=s[2:] if s.startswith('- ') else s
    body=s2.split(': ',1)[1] if ': ' in s2 else s2
    print('NOTE same' if body.strip()==v.strip() else 'NOTE DIFF', '|', k[:30], '\n   D:',v[:400],'\n   P:',body[:400]) if body.strip()!=v.strip() else print('NOTE same |',k[:30])
# stop words
dl=D[1763]; 
kd=[l for l in D[1764:1766] if l.strip()]
pstop=' '.join(re.sub(r'^\d+\s+','',S[i]) for i in range(156,159))
def sw(t):
    t=t.replace('**','')
    t=re.sub(r'^.*?:','',t,count=1)
    return [w.strip(' .;') for w in re.split(r'[،,;]',t) if w.strip(' .;')]
dfull=dl+' '+' '.join(kd)
print('design stop tail:',dl[-400:]); print('next lines:',[x[:300] for x in kd])
