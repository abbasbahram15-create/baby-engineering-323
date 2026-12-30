#!/usr/bin/env python3
# python3 docs/guide323/page.py   -> guidepage_v323/ : the page with the guides for 3.2.3, made from the page of 3.2.2 (guidepage_v322/index.html).
# Page counts and sizes are read from the real files in guide323/ ; the "What changed" sheets come from docs/sheet323/. Run it last, after make.sh and build_sheet.py.
import os,shutil,re
from pypdf import PdfReader
S=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); O=S+'/guidepage_v323'; os.makedirs(O,exist_ok=True)
t=open(S+'/guidepage_v322/index.html',encoding='utf8').read()
def once(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
once('Version 3.2.2 · December 2026','Version 3.2.3 · December 2026')
G=[ # id, guide, words for "pages", the old bullet begins with, the new bullet, old button, new button
 ('user','BABY-Engineering-User-Guide.pdf',r'\d+ pages · PDF · [\d.]+ MB','%d pages · PDF · %s MB','New in 3.2.2:',
  "<b>New in 3.2.3:</b> repairs only, faster and safer: Excel sheets come in with the right amounts, a wrong purchase price can be corrected, machines keep the price of their day, messages above every page on the site phone, a rejected report can be sent again",
  'What changed in 3.2.2 (2 pages)','What changed in 3.2.3 (2 pages)','BABY-Engineering-What-Changed-3.2.%d.pdf'),
 ('ar','BABY-Engineering-User-Guide-Arabic.pdf',r'\d+ صفحة · PDF · [\d.]+ MB','%d صفحة · PDF · %s MB','جديد في 3.2.2:',
  "<b>جديد في 3.2.3:</b> إصلاحات فقط، أسرع وأكثر أماناً: ملفات Excel تُقرأ بالمبالغ الصحيحة، ويمكن تصحيح سعر شراء خاطئ، وتحتفظ الآليات بسعر يومها، والرسائل فوق كل صفحة على هاتف الموقع، ويمكن إرسال التقرير المرفوض من جديد",
  'ما الذي تغيّر في 3.2.2 (صفحتان)','ما الذي تغيّر في 3.2.3 (صفحتان)','BABY-Engineering-What-Changed-3.2.%d-Arabic.pdf'),
 ('ckb','BABY-Engineering-User-Guide-Kurdish.pdf',r'\d+ پەڕە · PDF · [\d.]+ MB','%d پەڕە · PDF · %s MB','نوێ لە 3.2.2:',
  "<b>نوێ لە 3.2.3:</b> تەنها چاککردنەوە، خێراتر و پارێزراوتر: فایلەکانی Excel بە بڕی دروستەوە دەخوێنرێنەوە، نرخی هەڵەی کڕین ڕاست دەکرێتەوە، ئامێرەکان نرخی ڕۆژی خۆیان دەهێڵنەوە، پەیامەکان لە سەرەوەی هەموو پەڕەیەکی مۆبایلی شوێنی کارن، و ڕاپۆرتی ڕەتکراوە دەتوانرێت دووبارە بنێردرێت",
  'چی گۆڕا لە 3.2.2 (2 لاپەڕە)','چی گۆڕا لە 3.2.3 (2 لاپەڕە)','BABY-Engineering-What-Changed-3.2.%d-Kurdish.pdf')]
for k,g,rx,new,at,li,b0,b1,sh in G:
    p=S+'/guide323/'+g; q=S+'/docs/sheet323/'+sh%3; n=len(PdfReader(p).pages); assert len(PdfReader(q).pages)==2,q
    m=re.findall(rx,t); assert len(m)==1,(k,m); t=t.replace(m[0],new%(n,('%.1f'%(os.path.getsize(p)/1e6))))
    m=re.findall(r'<li><b>'+re.escape(at)+r'</b>.*?</li>',t); assert len(m)==1,(k,len(m)); t=t.replace(m[0],'<li>'+li+'</li>')
    once(b0,b1); once('data-file="%s"'%(sh%2),'data-file="%s"'%(sh%3))
    for f in (p,q): shutil.copy(f,O)
assert '3.2.2' not in t, [t[m.start()-60:m.start()+30] for m in re.finditer(r'3\.2\.2',t)]
open(O+'/index.html','w',encoding='utf8').write(t); print('\n'.join('%s %d'%(f,os.path.getsize(O+'/'+f)) for f in sorted(os.listdir(O))))
print('publish_files to the guides artifact: index.html (WHOLE document: frame + this file + end) and the six PDFs; remove the three sheets of 3.2.2; user.jpg, ar.jpg, ckb.jpg stay')
