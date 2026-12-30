#!/usr/bin/env python3
# The owner's page of 3.2.3.  python3 build.py  -> owner323.html ; every figure comes from numbers.json, so nothing old is quoted by mistake
import json,os
D=os.path.dirname(os.path.abspath(__file__)); N=json.load(open(D+'/numbers.json',encoding='utf-8')); t=open(D+'/page.html',encoding='utf-8').read()
for k,v in N.items(): t=t.replace('{{'+k+'}}',v if isinstance(v,str) else json.dumps(v,ensure_ascii=False))
import re
left=sorted(set(re.findall(r'\{\{(\w+)\}\}',t))); open(D+'/owner323.html','w',encoding='utf-8').write(t); print('left open:',left or 'nothing',len(t))
