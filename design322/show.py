#!/usr/bin/env python3
# Prints only what a builder needs from the older design (docs/2026-12-06-v321-design.md, written as "3.2.1", built as 3.2.2):
#   python3 design322/show.py 17 70 54        sections of lines 17, 70, 54 + every decision, section 8/9/11 row and ruling that names them
#   python3 design322/show.py dec 8 20        decisions 8 and 20
import re,sys,os
S=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D=open(S+'/docs/2026-12-06-v321-design.md',encoding='utf-8').read().replace('/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/','')
L=D.split('\n')
def sect(a,b):  # lines from heading a up to heading b
    i=next(k for k,x in enumerate(L) if x.startswith(a)); j=next((k for k in range(i+1,len(L)) if L[k].startswith(b)),len(L)); return L[i:j]
def numbered(block):
    out={}; cur=None
    for x in block:
        m=re.match(r'^(\d+)\. \*\*',x)
        if m: cur=int(m.group(1)); out[cur]=[x]
        elif cur is not None: out[cur].append(x)
    return {k:'\n'.join(v).rstrip() for k,v in out.items()}
dec=numbered(sect('### Mine','## 6')); s8=numbered(sect('## 8','## 9'))
args=sys.argv[1:]
if args and args[0]=='dec':
    for n in args[1:]: print('=== DECISION',n); print(dec.get(int(n),'(none)')); print()
    sys.exit()
nums=[int(a) for a in args]
def names(t,n): return re.search(r'\b[Ll]ines?\b[^.;:]{0,60}\b%d\b'%n,t) is not None
text=[]
for n in nums:
    i=next(k for k,x in enumerate(L) if x.startswith('#### Line %d '%n)); j=next((k for k in range(i+1,len(L)) if re.match(r'^#{2,4} ',L[k])),len(L)); text.append('\n'.join(L[i:j]))
sec='\n\n'.join(text); print(sec)
want=set(int(x) for x in re.findall(r'[Dd]ecisions? (\d+)',sec))
for m in re.findall(r'[Dd]ecisions? ([\d, and]+)',sec): want|=set(int(x) for x in re.findall(r'\d+',m))
want|={k for k,v in dec.items() if any(names(v[:400],n) for n in nums)}
print('\n\n########## DECISIONS that belong to these lines')
for k in sorted(want):
    if k in dec: print(dec[k]); print()
print('\n########## SECTION 8: where two fixes meet')
for k,v in s8.items():
    if any(names(v,n) for n in nums): print(v); print()
for a,b,t in (('## 9','## 10','SECTION 9: old projects'),('## 11','## 12','SECTION 11: texts')):
    print('\n##########',t)
    for x in sect(a,b):
        if any(re.search(r'\b%d\b'%n,x[:60]) or names(x,n) for n in nums): print(x)
print('\n########## RULINGS after the design was written (they win over the text above): design321/fourth/RULINGS4.md')
print(open(S+'/design321/fourth/RULINGS4.md',encoding='utf-8').read())
