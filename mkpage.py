# Wrap a built app HTML into the local test page (same wrapper the tests always used)
#   python3 mkpage.py [built file] [page file] [open]
#   open: TEST PAGES ONLY. Adds window.__ev(text), which lets a test read the app's own functions and data. Never put into a published file.
import sys
src = sys.argv[1] if len(sys.argv) > 1 else 'boq/boq-takeoff.html'
a = open('page.html.bak31', encoding='utf8').read()
out = sys.argv[2] if len(sys.argv) > 2 else 'page.html'   # optional: another page file (e.g. page_boq.html for the BOQ build)
s = open(src, encoding='utf8').read()
if len(sys.argv) > 3 and sys.argv[3] == 'open':
    i = s.rindex('\n})();\n</script>'); s = s[:i] + '\nwindow.__ev=function(__s){ return eval(__s); };' + s[i:]
open(out, 'w', encoding='utf8').write(a[:129] + s + '\n</body></html>')
print(out, '<-', src)
