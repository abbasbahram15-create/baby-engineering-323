import sys,os; from PIL import Image,ImageChops
a,b=sys.argv[1:3]; bad=0; n=0
for f in sorted(os.listdir(a)):
    if not os.path.exists(b+'/'+f): print('missing',f); bad+=1; continue
    x=Image.open(a+'/'+f).convert('RGB'); y=Image.open(b+'/'+f).convert('RGB'); n+=1
    if x.size!=y.size: print('size',f,x.size,y.size); bad+=1; continue
    d=ImageChops.difference(x,y).convert('L').point(lambda v:255 if v>24 else 0); box=d.getbbox()
    if box: print('differs',f,box,sum(1 for v in d.getdata() if v)); bad+=1
print('pictures',n,'different',bad)
