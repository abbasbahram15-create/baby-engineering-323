import json, re, sys
# Two apps from one source (docs/2026-12-15-boq-edition-plan.md):
#   python3 build.py      -> boq-takeoff.html  (B.A.B.Y Engineering, the full app)
#   python3 build.py boq  -> baby-boq.html     (B.A.B.Y BOQ: estimating only; hidden parts are left out, not switched off)
#   python3 build.py boq-web -> baby-boq-web.html (B.A.B.Y BOQ with accounts and storage in Supabase: the boq build plus the
#                               //@{web blocks and the files web_store.js, web_gate.js, web_late.js, vendor_web/supabase-js)
MODE = sys.argv[1] if len(sys.argv) > 1 else 'full'
if MODE not in ('full', 'boq', 'boq-web'): sys.exit('usage: build.py [boq|boq-web]')
OUT = {'full': 'boq-takeoff.html', 'boq': 'baby-boq.html', 'boq-web': 'baby-boq-web.html'}[MODE]
def wanted(tag):   # boq-web = the boq app plus the web blocks
    return tag == MODE or (MODE == 'boq-web' and tag in ('boq', 'web'))
# whole files that belong only to parts the BOQ app does not have
BOQ_DROP = {'features9.js','features10.js','features12.js','features14.js','features15.js','features19.js','features22.js','features23.js','features24.js','features25.js','features26.js','mreq_core.js'}
# line markers, each alone on its line: //@{full ... //@}  and  //@{boq ... //@}  (also /*@{full*/, <!--@{full-->, <!--@}-->)
# //@{web ... //@} : only in the boq-web build
MARK = re.compile(r'^[ \t]*(?://|/\*|<!--)[ \t]*@(\{full|\{boq|\{web|\})[ \t]*(?:\*/|-->)?[ \t]*$')
def cut(text, name):
    out, inside = [], None
    for n, line in enumerate(text.split('\n'), 1):
        m = MARK.match(line)
        if m:
            t = m.group(1)
            if t == '}':
                if inside is None: sys.exit('%s:%d: @} without a block' % (name, n))
                inside = None
            else:
                if inside is not None: sys.exit('%s:%d: blocks do not nest' % (name, n))
                inside = t[1:]
            continue
        if inside is None or wanted(inside): out.append(line)
    if inside is not None: sys.exit('%s: block not closed' % name)
    return '\n'.join(out)
def src(f):
    if MODE in ('boq', 'boq-web') and f in BOQ_DROP: return ''
    return cut(open(f).read(), f)
d=cut(open('dict.txt').read(),'dict.txt')   # dict.txt may hold //@{web rows (sign-in, admin)
_tr={}
for _l in open('dict_tr.txt',encoding='utf8').read().split('\n'):
    if '|' in _l:
        _k,_t=_l.split('|',1); _tr[_k.strip()]=_t
_lines=[]
for _l in d.split('\n'):
    _p=_l.split('|')
    if len(_p)>=3: _l='|'.join(_p[:3])+'|'+_tr.get(_p[0].strip(),'')
    _lines.append(_l)
d='\n'.join(_lines)
open('i18n.built.js','w').write(cut(open('i18n.js').read(),'i18n.js').replace('%%DICT%%', json.dumps(d, ensure_ascii=False).replace('<','\\u003c')))
s=cut(open('shell.html').read(),'shell.html')
for k,f in [('/*CATALOG*/','i18n.built.js'),('/*CATALOG2*/','catalog.js'),('/*CATALOG3*/','catalog_more.js'),('/*RULESCORE*/','rules_core.js'),('/*CERTCORE*/','cert_core.js'),('/*MONEYCORE*/','money_core.js'),('/*OQCORE*/','oq_core.js'),('/*APP*/','app.js'),('/*FEATURES*/','features.js'),('/*ACTIONS*/','actions.js'),('/*FEATURES2*/','features2.js'),('/*FEATURES3*/','features3.js'),('/*QRLIB*/','qrlib.js'),('/*FEATURES4*/','features4.js'),('/*FEATURES5*/','features5.js'),('/*FEATURES6*/','features6.js'),('/*FEATURES7*/','features7.js'),('/*FEATURES8*/','features8.js'),('/*FEATURES9*/','features9.js'),('/*FEATURES10*/','features10.js'),('/*FEATURES11*/','features11.js'),('/*FEATURES12*/','features12.js'),('/*FEATURES13*/','features13.js'),('/*FEATURES14*/','features14.js'),('/*FEATURES15*/','features15.js'),('/*FEATURES16*/','features16.js'),('/*FEATURES17*/','features17.js'),('/*FEATURES18*/','features18.js'),('/*FEATURES19*/','features19.js'),('/*FEATURES20*/','features20.js'),('/*FEATURES21*/','features21.js'),('/*MREQCORE*/','mreq_core.js'),('/*FEATURES22*/','features22.js'),('/*FEATURES23*/','features23.js'),('/*FEATURES24*/','features24.js'),('/*FEATURES25*/','features25.js'),('/*FEATURES26*/','features26.js'),('/*PLANCORE*/','plan_core.js'),('/*WALLSCORE*/','walls_core.js'),('/*IFCCORE*/','ifc_core.js'),('/*IFCCORE_SRC*/','ifc_core.js'),('/*FEATURES27*/','features27.js'),('/*FEATURES28*/','features28.js'),('/*FEATURES29*/','features29.js'),('/*FEATURES30*/','features30.js'),('/*FEATURES31*/','features31.js')]:
    s=s.replace(k,src(f))
# web build only: these placeholders sit inside <!--@{web--> / //@{web blocks of shell.html
for k,f in [('/*WEBSTORE*/','web_store.js'),('/*WEBGATE*/','web_gate.js'),('/*WEBLATE*/','web_late.js')]:
    if k in s: s=s.replace(k,src(f))
if '/*SUPABASEJS*/' in s:   # pinned supabase-js, inlined as published (no script fetched at run time)
    v=open('vendor_web/supabase-js-2.119.2.umd.js',encoding='utf8').read()
    if '</script' in v.lower() or '<!--' in v: sys.exit('supabase-js bundle cannot be inlined as is')
    s=s.replace('/*SUPABASEJS*/',v)
if MODE=='boq-web':   # last step: the content rule, whose marks are made from the finished scripts (csp.py)
    import csp; s=csp.apply(s)
open(OUT,'w').write(s)
print(MODE, len(s.encode()), 'bytes')
