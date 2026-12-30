# Read-only: redo decision 24's arithmetic from the saved 3.2 tender paper.
import re,html,sys
SP='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
s=open(SP+'/audit33/office/tender_s8.html',encoding='utf8').read()
i=s.find("<th>No.</th><th>Description</th>")
t=s[i:s.find('</table>',i)]
rows=re.findall(r"<tr>(.*?)</tr>",t)
num=lambda x: float(re.sub(r'[^0-9.\-]','',x))
out=[];tot_new=0;tot_old=0
for r in rows:
    c=[html.unescape(re.sub(r'<[^>]+>','',x)) for x in re.findall(r"<td[^>]*>(.*?)</td>",r)]
    if len(c)!=7: continue
    no,desc,unit,gq,rate,waste,amt=c
    if not re.match(r'^\d+\.\d+$',no): continue
    gq=num(gq); w=num(waste); A=num(amt); R=num(rate)
    nq=round(gq/(1+w/100)+1e-9,2)
    newrate=round(A/nq) if nq else 0
    newamt=round(nq*newrate)
    out.append((no,desc,unit,gq,w,nq,R,A,newrate,newamt,newamt-A))
    tot_new+=newamt; tot_old+=A
print('lines',len(out),'sum old amounts',int(tot_old),'sum new amounts',int(tot_new),'new-old',int(tot_new-tot_old))
out2=sorted(out,key=lambda x:-abs(x[10]))
for o in out2[:12]:
    print('%-5s %-48s nq=%10.2f newrate=%9d new=%12d cert=%12d diff=%6d  bound(0.5*nq)=%8.1f'%(o[0],o[1][:48],o[5],o[8],o[9],o[7],o[10],0.5*o[5]))
print('violations of the half-dinar bound:',[o[0] for o in out if abs(o[10])>0.5*o[5]+1])
for k in ('1.1','4.1','5.1'):
    o=[x for x in out if x[0]==k][0]; print(k,o)
# today's fault: qty with waste x printed rate
bad=[o for o in out if abs(o[3]*o[6]-o[7])>=0.5]
print('today: lines where qty x rate != amount:',len(bad),'of',len(out),' sum qty x rate =',round(sum(o[3]*o[6] for o in out)))
m=re.search(r"Tender price</td><td class='n'>IQD ([0-9,]+)",s); print('tender price on paper',m.group(1))
