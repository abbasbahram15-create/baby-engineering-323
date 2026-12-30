#!/usr/bin/env python3
# Plain-text copy of the owner's summary, for the checkers (table cells joined with " | ").
import io,re,html
S='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/'
h=io.open(S+'summary.html',encoding='utf-8').read()
h=re.sub(r'(?s)<style.*?</style>','',h); h=re.sub(r'(?s)<head.*?</head>','',h)
h=re.sub(r'</t[dh]>\s*<t[dh][^>]*>',' | ',h)
h=re.sub(r'<(/p|/h1|/h2|/h3|/li|/tr|br|/div|/table|/ol|/ul)[^>]*>','\n',h)
h=re.sub(r'<li[^>]*>','- ',h)
h=re.sub(r'<[^>]+>','',h)
t=html.unescape(h).replace(' ',' ')
t=re.sub(r'[ \t]+',' ',t); t=re.sub(r'\n\s*\n+','\n',t).strip()
out=[]; 
for i,l in enumerate(t.split('\n'),1): out.append('%03d  %s'%(i,l.strip()))
io.open(S+'finalcheck/summary.txt','w',encoding='utf-8').write('\n'.join(out)+'\n')
print('summary.txt',len(out),'lines',len(t),'chars')
