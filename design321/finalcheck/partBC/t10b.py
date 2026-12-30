# Read-only: per-trade effect of "trade headings = sum of the printed line amounts" (line 10 fix) on the saved 3.2 tender.
import re,html
SP='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
s=open(SP+'/audit33/office/tender_s8.html',encoding='utf8').read()
i=s.find("<th>No.</th><th>Description</th>")
t=s[i:s.find('</table>',i)]
num=lambda x: float(re.sub(r'[^0-9.\-]','',x))
heads={}; names={}
for m in re.finditer(r"<tr class='th'><td>(\d+)</td><td colspan='5'>([^<]*)</td><td class='n'>([^<]*)</td>",t):
    heads[m.group(1)]=num(m.group(3)); names[m.group(1)]=html.unescape(m.group(2))
new={}
for r in re.findall(r"<tr>(.*?)</tr>",t):
    c=[html.unescape(re.sub(r'<[^>]+>','',x)) for x in re.findall(r"<td[^>]*>(.*?)</td>",r)]
    if len(c)!=7 or not re.match(r'^\d+\.\d+$',c[0]): continue
    gq=num(c[3]); w=num(c[5]); A=num(c[6]); nq=round(gq/(1+w/100)+1e-9,2); nr=round(A/nq) if nq else 0
    k=c[0].split('.')[0]; new[k]=new.get(k,0)+round(nq*nr)
print('trade | heading printed by 3.2 (= amount in the WhatsApp text, features4.js:203) | sum of the new printed lines | difference')
tot=0
for k in sorted(heads,key=int):
    d=new.get(k,0)-heads[k]; tot+=d
    print('%2s %-28s %14d %14d %6d'%(k,names[k][:28],heads[k],new.get(k,0),d))
print('trades that change:',len([k for k in heads if abs(new.get(k,0)-heads[k])>=1]),'of',len(heads),'; sum of differences',int(tot))
