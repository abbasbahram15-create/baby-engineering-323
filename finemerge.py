# finemerge.py FILE...: solves conflicts inside long lines. The app's lines are long; two parts often changed different places of one line, which git calls a conflict.
# Needs conflict marks with the base in between (git -c merge.conflictStyle=diff3). Each conflict is merged again in small pieces: first cut after ; { } and line ends, then after every word.
# What still touches the same piece stays marked. Prints for every solved place both changes, to be read by a person. -q: only the counts
import re,sys,subprocess,tempfile,os
def cut(t,fine): return [x for x in (re.split(r'(?<=[;{}\n])',t) if not fine else re.findall(r'\n|[A-Za-z_$][\w$]*|\d+(?:\.\d+)?|[ \t]+|[^\w\s$]',t)) if x!='']
def m3(o,b,t,fine):
    d=tempfile.mkdtemp(); P=[]
    for n,x in (('o',o),('b',b),('t',t)):
        p=os.path.join(d,n); open(p,'w',encoding='utf-8').write(''.join(y.replace('\\','\\\\').replace('\n','\\n')+'\n' for y in cut(x,fine))); P.append(p)
    r=subprocess.run(['git','merge-file','-p','--diff3']+P,capture_output=True,text=True,encoding='utf-8'); subprocess.run(['rm','-rf',d])
    if r.returncode!=0: return None
    out=[]; s=r.stdout
    for y in s.split('\n')[:-1]: out.append(re.sub(r'\\(.)',lambda m:'\n' if m.group(1)=='n' else m.group(1),y))
    return ''.join(out)
def spots(b,x):   # what one side changed, in words
    import difflib
    A,B=cut(b,True),cut(x,True); out=[]
    for tag,i,j,k,l in difflib.SequenceMatcher(None,A,B,autojunk=False).get_opcodes():
        if tag!='equal': out.append('-['+''.join(A[i:j])[:160]+'] +['+''.join(B[k:l])[:220]+']')
    return out
quiet='-q' in sys.argv; left=0
for p in [a for a in sys.argv[1:] if a!='-q']:
    t=open(p,encoding='utf-8').read(); n=[0,0,0]
    def f(m):
        global left
        o,b,th=m.group(1),m.group(2),m.group(3)
        if len(o)+len(b)+len(th)>400000: n[2]+=1; left+=1; return m.group(0)
        for fine in (False,True):
            r=m3(o,b,th,fine)
            if r is not None:
                n[int(fine)]+=1
                if not quiet:
                    print('== '+p+(' (word by word)' if fine else '')); [print('  A '+x.replace('\n','⏎')) for x in spots(b,o)[:12]]; [print('  B '+x.replace('\n','⏎')) for x in spots(b,th)[:12]]
                return r
        n[2]+=1; left+=1; return m.group(0)
    t2=re.sub(r'<<<<<<< [^\n]*\n(.*?)\|\|\|\|\|\|\| [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',f,t,flags=re.S)
    open(p,'w',encoding='utf-8').write(t2); print(p+':',n[0],'solved by statement,',n[1],'word by word,',n[2],'left')
sys.exit(1 if left else 0)
