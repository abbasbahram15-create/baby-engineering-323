# builds the owner's page for step 2A: python3 -B build.py  ->  out.html
import re,base64,io,os
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(D,'..','design2','pics')
r=lambda n: open(os.path.join(D,n),encoding='utf-8').read()
sk=r('sketch.html'); part=lambda n: re.search('<!--%s-->(.*?)<!--/%s-->'%(n,n),sk,re.S).group(1)
def pic(n,box,w,q=80):
    i=Image.open(os.path.join(O,n)).convert('RGB'); i=i.crop(box) if box else i; i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); b=io.BytesIO(); i.save(b,'JPEG',quality=q,optimize=True); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
t=r('page.html'); css=re.sub(r'\n','',r('sketch.css'))
for k,v in {'css':css,'phones':part('phones'),'pc':part('pc'),'ver':part('ver'),'tried':r('tried.html'),'offline':pic(os.path.join(D,'pics','android_offline.png'),None,500,80),'zero':pic('room_zero.png',(32,1092,752,1648),720,82)}.items(): t=t.replace('{{'+k+'}}',v)
assert '{{' not in t, re.findall(r'\{\{.*?\}\}',t)
open(os.path.join(D,'out.html'),'w',encoding='utf-8').write(t); print(len(t.encode()))
