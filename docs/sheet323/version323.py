# puts version 3.2.3 and its What's new list into a work copy; may be run again after a change of whatsnew.py:  python3 version323.py WORKCOPY
import sys,re,json,os
W=sys.argv[1]; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import whatsnew
D=W+'/boq/dict.txt'; DT=W+'/boq/dict_tr.txt'; T,miss=whatsnew.texts(D,DT); assert not miss,miss; assert not [1 for i in whatsnew.ITEMS if i[0].startswith('OPEN')]
def rd(p): return open(p,encoding='utf-8').read()
def wr(p,s): open(p,'w',encoding='utf-8').write(s)
p=W+'/boq/features20.js'; s=rd(p); s=re.sub(r'const APP_VER=32\.\d;','const APP_VER=32.3;',s,1); s=re.sub(r'  \{v:32\.3,items:\[.*?\]\},\n','',s,flags=re.S)
a='const RELEASES=[\n'; assert s.count(a)==1; s=s.replace(a,a+'  {v:32.3,items:'+json.dumps([r['en'] for r in T],ensure_ascii=False)+'},\n'); wr(p,s)
for f,cols in ((D,('en','ar','ckb')),(DT,('en','tr'))):
    s=rd(f); i=s.index('== 323w\n')+len('== 323w\n'); j=s.find('\n== ',i); tail=s[j+1:] if j>=0 else ''
    s=s[:i]+''.join('|'.join(r[c] for c in cols)+'\n' for r in T)+tail; wr(f,s)
p=W+'/boq/web_gate.js'; s=rd(p); n=s.count('version:"3.2.2"')+s.count('version:"3.2.3"'); assert n==1; wr(p,s.replace('version:"3.2.2"','version:"3.2.3"'))
p=W+'/tests_mr/t9d_version.js'; s=rd(p)
if '3.2.3' not in s:
    s=s.replace(r'/^v3\.2\.2 /',r'/^v3\.2\.3 /').replace("footer shows v3.2.2","footer shows v3.2.3").replace(r'/· Version 3\.2\.2$/',r'/· Version 3\.2\.3$/').replace("account menu shows Version 3.2.2","account menu shows Version 3.2.3").replace("'Version 3.2.2','What\\'s new: this version'","'Version 3.2.3','What\\'s new: this version'").replace("'Version 3.2.1 | Version 3.2 |","'Version 3.2.2 | Version 3.2.1 | Version 3.2 |").replace("'32.2','the version remembered as seen is 32.2 inside'","'32.3','the version remembered as seen is 32.3 inside'"); wr(p,s)
print(len(T),'lines, version 3.2.3 in',W)
