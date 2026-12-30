# buttons and boxes whose handler starts something that saves or reads but does not hand its promise back: a failure would be silent
import re,sys
src=open(sys.argv[1],encoding='utf8').read()
A=set(re.findall(r'\basync\s+function\s+([A-Za-z_$][\w$]*)',src))|set(re.findall(r'([A-Za-z_$][\w$]*)\s*=\s*async\b',src))
def body(i):
    d=0;j=i
    while j<len(src):
        c=src[j]
        if c=='{': d+=1
        elif c=='}':
            d-=1
            if d==0: return src[i+1:j]
        elif c in '"\'`':
            k=j+1
            while k<len(src) and src[k]!=c: k+=2 if src[k]=='\\' else 1
            j=k
        j+=1
    return ''
seen=0
for m in re.finditer(r'(?:^|[\s,{])([A-Za-z][\w]*):\s*(async\s+)?(?:\([^()]*\)|[a-z]\w*)\s*=>\s*\{',src):
    if m.group(2): continue
    b=body(m.end()-1); seen+=1
    for c in re.finditer(r'(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(',b):
        n=c.group(1)
        if n not in A: continue
        pre=b[:c.start()]; t=pre[-60:]
        if re.search(r'(return|await|void)\s*$',t) or re.search(r'return[^;]*$',pre): continue
        rest=b[c.start():c.start()+200]
        if '.catch(' in rest.split(';')[0]: continue
        # inside guard(()=>...) or then(...)
        if re.search(r'guard\((async\s*)?\(\)\s*=>\s*\{?[^;]*$',pre): continue
        print(m.group(1),'->',n,'::',(pre[-50:]+b[c.start():c.start()+60]).replace('\n',' '))
print(seen,'handlers looked at')
