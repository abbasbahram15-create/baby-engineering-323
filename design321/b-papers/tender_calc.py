import re,sys,html
s=open('audit33/office/tender_s8.html',encoding='utf8').read()
sec=s.split("<h2>Bill of quantities</h2>")[1]
rows=re.findall(r"<tr><td>(\d+\.\d+)</td><td>(.*?)</td><td>(.*?)</td><td class='n'>(.*?)</td><td class='n'>(.*?)</td><td class='n'>(.*?)%</td><td class='n'>(.*?)</td></tr>",sec)
def n(x): 
    x=html.unescape(x).replace('\xa0',' ')
    m=re.findall(r"[-\d,\.]+",x); return [float(v.replace(',','')) for v in m if re.search(r'\d',v)]
tot=0;bad=0;maxA=0;sumB=0;sumB_net=0;mix=0
for no,d,u,q,r,w,a in rows:
    Q=n(q)[0]; R=n(r); A=n(a); W=float(w)
    if len(A)>1 or len(R)>1: mix+=1; continue
    A=A[0]; R=R[0]; tot+=A
    if abs(Q*R-A)>1: bad+=1
    ra=round(A/Q) if Q else 0
    maxA=max(maxA,abs(Q*ra-A))
    sumB+=round(Q*ra)
    net=round(Q/(1+W/100),2); rn=round(A/net) if net else 0; sumB_net+=round(net*rn)
    if no in('1.1','1.2','2.1'): print(no,d[:40],u,'gq',Q,'rate',R,'w',W,'amt',A,'| optA rate',ra,'chk',Q*ra,'| net',net,'rate_net',rn,'chk',net*rn)
print('lines',len(rows),'mixed',mix,'bad today',bad,'sum amounts',tot)
print('optA max |qty*rate-amount|',maxA)
print('optB sum of round(q*rate) gross',sumB,'diff',sumB-tot,' net',sumB_net,'diff',sumB_net-tot)
