# Test page for running the stage A suites (mock Claude storage) on the web build's app code:
#   python3 tests_mr/web_testpage.py  ->  webpage/page_boq.html (+ the older apps' pages the suites compare with)
# Only two lines of boq/baby-boq-web.html change (and with them the marks of the content rule): the gate does not install its own window.claude (the suites' mock
# stays) and does not open (so nothing is held back). Everything else — supabase-js, the adapter, the late changes
# to the app's screens — is in the page as built. Real Supabase storage is covered by web2_rules.js and web3_flow.js.
import os, shutil, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'boq'))
import csp
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
s = open(os.path.join(SP, 'boq', 'baby-boq-web.html'), encoding='utf8').read()
A = 'window.claude={use:function(name){ return capsReady.then(function(c){ return c.use(name); }); }};'
B = 'if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start); else setTimeout(start,0);'
for x in (A, B):
    if s.count(x) != 1: sys.exit('web_testpage: line not found once: ' + x[:60])
s = s.replace(A, '/* test page: the suites\' window.claude mock is kept */').replace(B, 'G.open=false; G.mode="app"; G.who=function(){ return null; };   /* test page: no gate, and nobody asks who is signed in */')
s = csp.apply(s)   # the content rule names the scripts by their text, so its marks are made again
os.makedirs(os.path.join(SP, 'webpage'), exist_ok=True)
open(os.path.join(SP, 'webpage', 'page_boq.html'), 'w', encoding='utf8').write(s)
for f in ('page_r31.html', 'page_r30.html'):
    shutil.copyfile(os.path.join(SP, f), os.path.join(SP, 'webpage', f))
print('webpage/page_boq.html', len(s.encode()), 'bytes')
