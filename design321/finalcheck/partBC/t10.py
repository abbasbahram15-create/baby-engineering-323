# Read-only: redo line 10 / decision 24 arithmetic from the saved 3.2 tender paper (own copy of the method).
import re,html
SP='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
s=open(SP+'/audit33/office/tender_s8.html',encoding='utf8').read()
i=s.find("<th>No.</th><th>Description</th>")
t=s[i:s.find('</table>',i)]
rows=re.findall(r"<tr>(.*?)</tr>",t)
num=lambda x: float(re.sub(r'[^0-9.\-]','',x))
out=[]
for r in rows:
    c=[html.unescape(re.sub(r'<[^>]+>','',x)) for x in re.findall(r"<td[^>]*>(.*?)</td>",r)]
    if len(c)!=7 or not re.match(r'^\d+\.\d+$',c[0]): continue
    no,desc,unit,gq,rate,waste,amt=c
    gqs=gq; gq=num(gq); w=num(waste); A=num(amt); R=num(rate)
    nq=round(gq/(1+w/100)+1e-9,2); nr=round(A/nq) if nq else 0; na=round(nq*nr)
    out.append(dict(no=no,desc=desc,unit=unit,gqs=gqs,gq=gq,w=w,nq=nq,R=R,A=A,nr=nr,na=na,d=na-A,raw=nq*nr))
print('lines',len(out))
print('printed qty text of 1.1 on the 3.2 paper:',[o['gqs'] for o in out if o['no']=='1.1'])
nz=[o for o in out if abs(o['d'])>=1]
print('option C (keep amounts, rounded rate): lines where net qty x rounded rate != printed amount:',len(nz),'of',len(out))
big=[o for o in nz if abs(o['d'])>=10]; print('  of them off by 10 dinars or more:',len(big),'; by 100 or more:',len([o for o in nz if abs(o['d'])>=100]),'; largest:',max(abs(o['d']) for o in out))
print('  sorted abs diffs:',sorted([int(abs(o['d'])) for o in nz],reverse=True))
half=[(o['no'],o['nq'],o['nr'],o['raw']) for o in out if abs((o['raw']%1)-0.5)<1e-6]
print('lines whose qty x rate ends in exactly .5:',half)
units={}
for o in out: units[o['unit']]=units.get(o['unit'],0)+1
print('units:',units)
print('lines with waste>0 and where qty x rate != amount today:',len([o for o in out if abs(o['gq']*o['R']-o['A'])>=0.5]))
m=re.search(r"Date[^<]*:</td><td>([^<]*)<",s); print('cover date on the saved 3.2 paper:',m.group(1) if m else None)
print('sum of printed trade headings today:', sum(num(x) for x in re.findall(r"<tr class='th'><td>\d+</td><td colspan='5'>[^<]*</td><td class='n'>([^<]*)</td>",t)))
m=re.findall(r"Tender price</td><td class='n'>([^<]*)<",s); print('tender price cells:',m[:3])
