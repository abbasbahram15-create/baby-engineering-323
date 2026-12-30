# python3 harmony.py DICT [write]   brings the words of the NEW Arabic and Kurdish (dict.txt) or Turkish (dict_tr.txt) rows, those not in the 3.2.1 dictionary, to the ones the app already uses most (FOUND 19)
import sys,subprocess,os,re
S=os.path.dirname(os.path.abspath(__file__)); f=sys.argv[1]; wr=len(sys.argv)>2; name=os.path.basename(f); TR=name=='dict_tr.txt'; C=1 if TR else 2
old=set(subprocess.run(['git','show','294057b:boq/'+name],capture_output=True,text=True,cwd=S).stdout.split('\n'))
PAIRS=[('Yevmiye listesinden','Bordrodan'),('yevmiye listesinde','bordroda'),('Müşteri(?=nin|ye|yi)','İşveren'),('müşteri(?=nin|ye|yi)','işveren'),('şverennin','şverenin'),('şverenye','şverene'),('şverenyi','şvereni'),('Müşteri','İşveren'),('müşteri','işveren')] if TR else [('پڕۆژە','پرۆژە'),('تەلەفۆن','مۆبایل'),('لیستی کرێ(?!کار)','لیستی مووچە'),('زانیاریی سایت','زانیاریی شوێنی کار'),('نووسینگە','ئۆفیس'),('بەرنامەکە','ئەپەکە')]
# in every row, old ones too: both words stood side by side for the same thing
ALL=[] if TR else [('کۆنکرێت','کۆنکریت'),('IPC \\{0\\}','بڕوانامە {0}')]
AR=[('الشهادة IPC \\{0\\}','الذرعة {0}'),('IPC \\{0\\}','الذرعة {0}'),('أوامر التغيير المعتمدة','الأوامر التغييرية الموافق عليها'),('أوامر التغيير(?!ي)','الأوامر التغييرية'),('أوامر تغيير(?!ي)','أوامر تغييرية'),('(استخدم|أضف) أمر تغيير(?!ي)','\\1 أمراً تغييرياً')]
out=[];n=0
for l in open(f,encoding='utf8').read().split('\n'):
    p=l.split('|')
    if len(p)>C and not l.startswith(('#','==')):
        for c,L in [(C,(PAIRS if l not in old else [])+ALL)]+([] if TR else [(1,AR)]):
            k=p[c]
            for a,b in L: k=re.sub(a,b,k)
            if k!=p[c]: n+=1; print('-',p[0][:70],'\n   ',p[c][:160],'\n   ',k[:160]); p[c]=k
        l='|'.join(p)
    out.append(l)
print('texts changed:',n)
if wr: open(f,'w',encoding='utf8').write('\n'.join(out))
