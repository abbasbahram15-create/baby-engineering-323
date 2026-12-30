# builds the design page: python3 -B build.py  ->  out.html
import re,base64,io,os,sys
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); import choices; O=os.path.join(D,'pics')
r=lambda n: open(os.path.join(D,n),encoding='utf-8').read()
sk=r('sketch.html'); part=lambda n: re.search('<!--%s-->(.*?)<!--/%s-->'%(n,n),sk,re.S).group(1)
def pic(n,box,w,q=80):
    i=Image.open(os.path.join(O,n)).convert('RGB').crop(box); i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); b=io.BytesIO(); i.save(b,'JPEG',quality=q,optimize=True); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
t=r('page.html'); css=re.sub(r'\n','',r('sketch.css'))
for k,v in {'css':css,'choices':choices.page(),'phones':part('phones'),'pc':part('pc'),'receipt':part('receipt'),'zero':pic('room_zero.png',(32,1092,752,1648),720,82),'wait':pic('waiting.png',(0,205,780,1235),500)}.items(): t=t.replace('{{'+k+'}}',v)
assert '{{' not in t, re.findall(r'\{\{.*?\}\}',t)
open(os.path.join(D,'out.html'),'w',encoding='utf-8').write(t); print(len(t.encode()))
