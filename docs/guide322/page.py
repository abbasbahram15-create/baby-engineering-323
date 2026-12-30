#!/usr/bin/env python3
# python3 docs/guide322/page.py   -> guidepage_v322/ : the page with the guides for 3.2.2, made from the 3.2 page (guidepage_v32/index.html).
# Page counts and sizes are read from the real files in guide322/ ; the "What changed" sheets come from docs/sheet322/. Run it last, after make.sh and build_sheet.py.
import os,shutil,re
from pypdf import PdfReader
S=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); O=S+'/guidepage_v322'; os.makedirs(O,exist_ok=True)
t=open(S+'/guidepage_v32/index.html',encoding='utf8').read()
def once(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
once('Version 3.2 · December 2026','Version 3.2.2 · December 2026')
once('button:hover { filter','button.second { background: transparent; color: var(--accent); border: 1.5px solid var(--accent); }\nbutton:hover { filter')
G=[ # id, guide, sheet, words for "pages", new bullet, its place, button of the sheet
 ('user','BABY-Engineering-User-Guide.pdf','BABY-Engineering-What-Changed-3.2.2.pdf','81 pages · PDF · 14.4 MB','%d pages · PDF · %s MB','<li><b>New in 3.2:</b>',
  "<li><b>New in 3.2.2:</b> repairs only, no new screens: work without signal is kept and sent in order, the first payment certificate fixes the contract, part payments, debts paid in the other currency, workers who left, concrete chosen for each job</li>",
  'What changed in 3.2.2 (2 pages)'),
 ('ar','BABY-Engineering-User-Guide-Arabic.pdf','BABY-Engineering-What-Changed-3.2.2-Arabic.pdf','80 صفحة · PDF · 14.2 MB','%d صفحة · PDF · %s MB','<li><b>جديد في 3.2:</b>',
  "<li><b>جديد في 3.2.2:</b> إصلاحات فقط بلا شاشات جديدة: العمل دون إشارة يُحفظ ويُرسل بالترتيب، وشهادة الدفع الأولى تثبّت العقد، والدفعات الجزئية، والديون المدفوعة بالعملة الأخرى، والعمال الذين تركوا العمل، والخرسانة تُختار لكل عمل</li>",
  'ما الذي تغيّر في 3.2.2 (صفحتان)'),
 ('ckb','BABY-Engineering-User-Guide-Kurdish.pdf','BABY-Engineering-What-Changed-3.2.2-Kurdish.pdf','82 پەڕە · PDF · 14.7 MB','%d پەڕە · PDF · %s MB','<li><b>نوێ لە 3.2:</b>',
  "<li><b>نوێ لە 3.2.2:</b> تەنها چاککردنەوە، بێ شاشەی نوێ: کاری بەبێ هێڵ دەپارێزرێت و بە ڕیزبەندی دەنێردرێت، یەکەم بڕوانامەی پارەدان گرێبەستەکە جێگیر دەکات، پارەدانی بەشی، قەرزی دراو بە دراوی تر، ئەو کرێکارانەی ڕۆیشتوون، و هەڵبژاردنی کۆنکریت بۆ هەر کارێک</li>",
  'چی گۆڕا لە 3.2.2 (2 لاپەڕە)')]
for k,g,sh,old,new,at,li,bt in G:
    p=S+'/guide322/'+g; q=S+'/docs/sheet322/'+sh; n=len(PdfReader(p).pages); assert len(PdfReader(q).pages)==2,q
    once(old,new%(n,('%.1f'%(os.path.getsize(p)/1e6)))); once(at,li+'\n          '+at)
    st='<div class="status" id="st-%s" role="status"></div>'%k
    once(st,st+'\n        <button class="second" id="dl-%s-new" data-file="%s">%s</button>\n        <div class="status" id="st-%s-new" role="status"></div>'%(k,sh,bt,k))
    for f in (p,q): shutil.copy(f,O)
once('["dl-ckb", "st-ckb"]]','["dl-ckb", "st-ckb"], ["dl-user-new", "st-user-new"], ["dl-ar-new", "st-ar-new"], ["dl-ckb-new", "st-ckb-new"]]')
open(O+'/index.html','w',encoding='utf8').write(t); print('\n'.join('%s %d'%(f,os.path.getsize(O+'/'+f)) for f in sorted(os.listdir(O))))
print('publish to the guides artifact: file_path guidepage_v322/index.html, files = the six PDFs under their own names; the pictures user.jpg, ar.jpg, ckb.jpg stay')
