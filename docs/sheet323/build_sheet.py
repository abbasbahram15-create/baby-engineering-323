# python3 build_sheet.py en|ar|ckb   -> BABY-Engineering-What-Changed-3.2.3[-Arabic|-Kurdish].pdf (two A4 pages)
# Names in [[...]] are taken from the app's own dictionary, so the sheet always says what the screen says; an unknown name stops the build.
import sys, re, html, subprocess, importlib, os
HERE=os.path.dirname(os.path.abspath(__file__)); S=os.path.abspath(os.path.join(HERE,'..','..')); sys.path.insert(0,HERE)
lang=(sys.argv[1:] or ['en'])[0]; DICT=os.environ.get('DICT') or os.path.join(S,'boq','dict.txt')
t=importlib.import_module('text_'+lang); rtl=lang!='en'; col={'ar':1,'ckb':2}.get(lang)
# the translated sheets must say the same as the English one: as many lines for each person, and the same names of the app in each line
if col:
    e=importlib.import_module('text_en'); nm=lambda s:sorted(re.findall(r'\[\[(.+?)\]\]',s)); flat=lambda m:[x[1] for x in m.ONCE]+[y[0] for _,li in m.JOBS for y in li]
    assert len(e.ONCE)==len(t.ONCE) and [len(li) for _,li in e.JOBS]==[len(li) for _,li in t.JOBS],'another number of lines than in English'
    for a,b in zip(flat(e),flat(t)): assert nm(a)==nm(b),('other names than in English',a[:60],nm(a),nm(b))
words={}
for l in open(DICT,encoding='utf8'):
    p=l.rstrip('\n').split('|')
    if len(p)>=3: words[p[0].strip()]=p   # of two equal rows the app uses the last one
src=open(os.path.join(S,'boq','app.js'),encoding='utf8').read()
missing=[]
def name(m):
    en=html.unescape(m.group(1))
    if en not in words: missing.append(en)
    return "<b class='ui'>%s</b>"%html.escape((words[en][col].strip() if en in words else en) if col else en)
def tx(s): return re.sub(r'\[\[(.+?)\]\]',name,html.escape(s,quote=False))
once=''.join("<li><span class='box'></span><span class='who'>%s</span><span class='tx'>%s</span></li>"%(html.escape(w),tx(x)) for w,x,*_ in t.ONCE)
jobs=''.join("<section class='job'><h3>%s</h3><ul>%s</ul></section>"%(html.escape(j),''.join('<li>%s</li>'%tx(x) for x,*_ in li)) for j,li in t.JOBS)
CSS="""
@page{size:A4;margin:0} *{box-sizing:border-box} html,body{margin:0}
:root{--accent:#0B5CAD;--mark:#F2A900;--orange:#E8590C;--ink:#14202C;--muted:#5A6878;--line:#D8DEE5;--soft:#F5F7F9}
body{font-family:Inter,"Noto Sans Arabic",sans-serif;font-size:10pt;line-height:1.5;color:var(--ink);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:210mm;height:297mm;position:relative;overflow:hidden;break-after:page;padding:0 17mm 20mm} .pg:last-child{break-after:auto}
.hd{margin:0 -17mm;padding:13mm 17mm 11mm;color:#fff;background-color:var(--accent);background-image:linear-gradient(rgba(255,255,255,.09) .25mm,transparent .25mm),linear-gradient(90deg,rgba(255,255,255,.09) .25mm,transparent .25mm);background-size:8mm 8mm}
.hd .lk{display:flex;align-items:center;gap:2.6mm;font-weight:650;font-size:10.5pt;letter-spacing:.01em} .hd svg{width:7mm;height:7mm;display:block}
.hd h1{font-family:"Inter Display",Inter,"Noto Sans Arabic",sans-serif;font-size:31pt;line-height:1.12;font-weight:750;letter-spacing:-.01em;margin:9mm 0 0;display:flex;align-items:baseline;gap:4mm;flex-wrap:wrap} .hd h1 span{font-weight:500;font-size:19pt;opacity:.86}
.hd p{margin:3.4mm 0 0;max-width:150mm;font-size:11pt;line-height:1.5;color:#EAF2FB}
h2{font-family:"Inter Display",Inter,"Noto Sans Arabic",sans-serif;font-size:17pt;line-height:1.2;font-weight:700;margin:9mm 0 3mm}
ol,ul{list-style:none;margin:0;padding:0}
.once li{display:grid;grid-template-columns:5mm 31mm 1fr;gap:3.4mm;padding:2.5mm 0;border-top:.3mm solid var(--line);align-items:baseline} .once li:last-child{border-bottom:.3mm solid var(--line)}
.once .box{width:4.2mm;height:4.2mm;border:.45mm solid var(--accent);border-radius:.9mm;transform:translateY(.7mm)} .once .who{font-weight:650;color:#33424F} .once .tx{color:var(--ink)}
.ui{font-weight:650;color:#0B3F78;white-space:nowrap}
.jobs{columns:2;column-gap:9mm} .job{break-inside:avoid;padding:0 0 5.4mm} .job h3{font-size:11.5pt;line-height:1.3;font-weight:700;color:var(--accent);margin:0 0 1.6mm;padding-bottom:1.4mm;border-bottom:.45mm solid var(--accent)}
.job li{padding:1.5mm 0;font-size:9.6pt;line-height:1.47;border-bottom:.25mm solid var(--line)} .job li:last-child{border-bottom:0}
.p2{padding-top:7mm} .p2 h2{margin-top:6mm;margin-bottom:5mm}
.ft{position:absolute;left:17mm;right:17mm;bottom:8mm;display:flex;justify-content:space-between;font-size:7.8pt;color:var(--muted);border-top:.3mm solid var(--line);padding-top:1.8mm} .ft b{color:var(--accent)}
[dir=rtl] body{line-height:1.66} [dir=rtl] .hd h1{letter-spacing:0;font-weight:700;line-height:1.3} [dir=rtl] .job li{line-height:1.62} [dir=rtl] .hd .lk{direction:ltr;justify-content:flex-end}
[lang=ckb] .hd{padding:11mm 17mm 9mm} [lang=ckb] .hd h1{margin-top:7mm} [lang=ckb] h2{margin:7mm 0 2.4mm} [lang=ckb] .once li{padding:1.35mm 0} [lang=ckb] body{font-size:10pt;line-height:1.62}
[lang=en] .once li{padding:1.75mm 0;line-height:1.45} [lang=en] .hd+h2{margin-top:7mm} [lang=en] .job li{line-height:1.38;padding:1mm 0} [lang=en] .p2 h2{margin:4.5mm 0 4mm} [lang=ckb] .p2{padding-top:4mm} [lang=ckb] .p2 h2{margin:5mm 0 4mm} [lang=ckb] .job{padding-bottom:3.6mm} [lang=ckb] .job li{font-size:9.6pt;line-height:1.55;padding:1mm 0}
"""
LOGO="<svg viewBox='0 0 28 28'><rect width='28' height='28' rx='6' fill='#fff'/><path d='M8 7h6v14H8zM16 7h5v7h-5z' fill='#0B5CAD'/></svg>"
ft=lambda n:"<div class='ft'><span><b>B.A.B.Y Engineering</b> &nbsp;·&nbsp; %s %s</span><span>%s</span></div>"%(html.escape(t.TITLE),t.VER,html.escape(getattr(t,'PAGE','Page {0} of 2')).replace('{0}',str(n)))
ver=getattr(t,'VERSION','Version {0}').replace('{0}',t.VER)
doc="""<!doctype html><html lang='%s' dir='%s'><head><meta charset='utf-8'><title>%s %s</title><style>%s</style></head><body>
<div class='pg'><div class='hd'><div class='lk'>%s<span>B.A.B.Y Engineering</span></div><h1>%s <span>%s</span></h1><p>%s</p></div><h2>%s</h2><ol class='once'>%s</ol>%s</div>
<div class='pg p2'><h2>%s</h2><div class='jobs'>%s</div>%s</div></body></html>"""%(lang,'rtl' if rtl else 'ltr',html.escape(t.TITLE),t.VER,CSS,LOGO,html.escape(t.TITLE),html.escape(ver),tx(t.LEAD),html.escape(t.ONCE_HEAD),once,ft(1),html.escape(t.JOBS_HEAD),jobs,ft(2))
stem='BABY-Engineering-What-Changed-'+t.VER+{'en':'','ar':'-Arabic','ckb':'-Kurdish'}[lang]
open(os.path.join(HERE,stem+'.html'),'w',encoding='utf8').write(doc)
print(subprocess.run(['node',os.path.join(S,'guide','render.js'),os.path.join(HERE,stem+'.html'),os.path.join(HERE,stem+'.pdf')],capture_output=True,text=True).stdout.strip())
from pypdf import PdfReader
fit=subprocess.run(['node',os.path.join(HERE,'fit.js'),os.path.join(HERE,stem+'.html')],capture_output=True,text=True)
n=len(PdfReader(os.path.join(HERE,stem+'.pdf')).pages); print('pages',n,'| names not in the dictionary:',missing,'|',fit.stdout.strip())
if fit.returncode or n!=2 or missing: sys.exit(1)
