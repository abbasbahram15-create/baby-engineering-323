# Test page of the online version that a test can look into (window.__ev, as mkpage.py ... open does for the other two apps):
#   (cd boq && python3 build.py boq-web) && python3 tests_mr/web_open.py [out, default page_web.html]
# The content rule refuses eval and any changed script, so this page gets new marks and, only here, 'unsafe-eval'. NEVER publish it.
import os, sys
SP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); sys.path.insert(0, os.path.join(SP, 'boq'))
import csp
s = open(os.path.join(SP, 'boq', 'baby-boq-web.html'), encoding='utf8').read()
i = s.rindex('\n})();\n</script>'); s = s[:i] + '\nwindow.__ev=function(__s){ return eval(__s); };' + s[i:]
s = csp.apply(s).replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'", 1)
out = sys.argv[1] if len(sys.argv) > 1 else 'page_web.html'
open(os.path.join(SP, out), 'w', encoding='utf8').write(s); print(out)
