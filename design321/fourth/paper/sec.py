import sys,re
D='docs/2026-12-06-v321-design.md'
L=open(D,encoding='utf-8').read().split('\n')
heads=[(i,l) for i,l in enumerate(L) if l.startswith('#### Line ')]
allh=[i for i,l in enumerate(L) if l.startswith('#')]
want=sys.argv[1].split(',')
keys=sys.argv[2].split('|') if len(sys.argv)>2 else ["**The owner's answer","**Designer's correction (third check)","**Designer's correction (after the check)","**Fix","**Old projects and stored data","**Risk","**Waits for 3.3"]
maxc=int(sys.argv[3]) if len(sys.argv)>3 else 100000
for n in want:
    for i,l in heads:
        m=re.match(r'#### Line (\d+)\b',l)
        if m and m.group(1)==n:
            end=min([j for j in allh if j>i]+[len(L)])
            print('\n######## [%d-%d] %s'%(i+1,end,l))
            for j in range(i+1,end):
                t=L[j]
                if any(t.startswith(k) for k in keys):
                    s=t if len(t)<=maxc else t[:maxc]+' ...[CUT %d chars]'%(len(t)-maxc)
                    print('[%d] %s\n'%(j+1,s))
