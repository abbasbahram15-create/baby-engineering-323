#!/usr/bin/env python3
# python3 docs/guide323/names.py [DICT]  : names in italics (<i>Pending approval</i>) in the English guide that the app has as a text of its own:
# does the Arabic / Kurdish guide use the app's own word for them? Prints the ones it does not. (Button names in {UI..} come from the dictionary by themselves.)
import sys,re,json,glob,html,os
S=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))+'/'; D={}
for l in open(sys.argv[1] if len(sys.argv)>1 else S+'wt/3m/boq/dict.txt',encoding='utf8'):
    p=l.rstrip('\n').split('|')
    if len(p)>=3 and not l.startswith('=='): D[p[0]]=(p[1],p[2])
src=json.load(open(S+'guide323/tr_src.json',encoding='utf8')); b=src['blocks']
def load(pref):
    d={}
    for f in sorted(glob.glob(S+'guide323/'+pref+'*.py')):
        g={}; exec(open(f,encoding='utf8').read(),g)
        for k,v in g.items():
            if not k.startswith('_') and isinstance(v,dict): d.update(v)
    return d
A,C=load('tr_ar'),load('tr_ckb'); live=set()
for f in ('g_user5',):      # only blocks the guide of today really uses
    sys.path.insert(0,S+'guide323'); os.chdir(S+'guide323'); import g_user5; from tr_extract import blocks_of,encode
    h,_=g_user5.build({}); _,bl=blocks_of(h); live={encode(x,src['labels']) for x in bl}
n=0; plain=lambda s:re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>','',s))).strip()
for i,x in enumerate(b):
    if x not in live: continue
    for m in re.findall(r'<(?:i|b)>(.+?)</(?:i|b)>',x):
        k=plain(m); w=D.get(k) or D.get(k+'…')
        if not w or i not in A or len(k)<3: continue
        for lang,T,j in (('ar',A,0),('ckb',C,1)):
            t=plain(T.get(i,'')); 
            if plain(w[j]) not in t: n+=1; print('%s | block %d | %s | the app: %s | the guide: %s'%(lang,i,k,w[j],' / '.join(plain(q) for q in re.findall(r'<(?:i|b)>(.+?)</(?:i|b)>',T.get(i,'')))[:160]))
print(n,'names that differ')
