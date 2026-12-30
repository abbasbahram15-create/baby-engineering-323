import re,sys
def count(path):
    L=open(path,encoding='utf-8').read().split('\n')
    out={}; sec=None; i=0
    while i<len(L):
        m=re.match(r'#### Line (\d+)',L[i])
        if m: sec=m.group(1)
        if L[i].startswith('**New text**') and sec:
            rest=L[i][len('**New text**'):].strip()
            j=i+1; n=0; items=[]
            while j<len(L) and (L[j].strip()=='' or L[j].startswith('- ')):
                if L[j].startswith('- '): n+=1; items.append(L[j][:70])
                elif n>0 and j+1<len(L) and not L[j+1].startswith('- '): break
                j+=1
            out[sec]=(n,rest[:60],items)
        i+=1
    return out
a=count(sys.argv[1]); b=count(sys.argv[2])
print('third check: sections with New text =',len(a),' bullets =',sum(v[0] for v in a.values()))
print('now        : sections with New text =',len(b),' bullets =',sum(v[0] for v in b.values()))
for k in sorted(set(a)|set(b),key=int):
    x=a.get(k,(0,'',[]))[0]; y=b.get(k,(0,'',[]))[0]
    if x!=y: print(' line',k,': third',x,'-> now',y, '| inline:',a.get(k,(0,'',[]))[1],'|',b.get(k,(0,'',[]))[1])
print('per section now:',{k:v[0] for k,v in sorted(b.items(),key=lambda kv:int(kv[0]))})
