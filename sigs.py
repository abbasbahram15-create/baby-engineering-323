# functions whose list of parameters changed between two pages, with the calls that read the same in both
import re,sys
def load(f): return open(f,encoding='utf8').read()
def params(src,i):   # text between the bracket at i and its end
    d=0; j=i
    while j<len(src):
        c=src[j]
        if c in '([{': d+=1
        elif c in ')]}':
            d-=1
            if d==0: return src[i+1:j]
        elif c in '"\'`':
            k=j+1
            while k<len(src) and src[k]!=c: k+=2 if src[k]=='\\' else 1
            j=k
        j+=1
    return ''
def decl(src):
    D={}
    for m in re.finditer(r'\bfunction\s+([A-Za-z_$][\w$]*)\s*\(',src): D.setdefault(m.group(1),set()).add(re.sub(r'\s+','',params(src,m.end()-1)))
    for m in re.finditer(r'\b(?:const|let|var|,)\s*([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(',src):
        p=params(src,m.end()-1); e=m.end()-1+len(p)+2
        if src[e:e+4].strip().startswith('=>'): D.setdefault(m.group(1),set()).add(re.sub(r'\s+','',p))
    for m in re.finditer(r'\b([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\s*\w*\(',src): D.setdefault(m.group(1),set()).add(re.sub(r'\s+','',params(src,m.end()-1)))
    for m in re.finditer(r'\b(?:const|let|var|,)\s*([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?([a-zA-Z_$][\w$]*)\s*=>',src): D.setdefault(m.group(1),set()).add(m.group(2))
    return D
def calls(src,n):
    L=[]
    for m in re.finditer(r'(?<![\w$.])'+re.escape(n)+r'\s*\(',src):
        b=src[max(0,m.start()-12):m.start()]
        if re.search(r'function\s*$',b): continue
        L.append((re.sub(r'\s+',' ',params(src,m.end()-1)),m.start()))
    return L
a,b=load(sys.argv[1]),load(sys.argv[2]); A,B=decl(a),decl(b)
for n in sorted(A):
    if n in B and len(n)>2 and A[n]!=B[n]:
        ca={c for c,_ in calls(a,n)}; cb=calls(b,n); same=[(c,p) for c,p in cb if c in ca]
        if not same: continue
        print('\n'+n,'\n   was',' | '.join(sorted(A[n])),'\n   now',' | '.join(sorted(B[n])))
        for c in sorted({c for c,_ in same}): print('      call unchanged:',c[:150])
