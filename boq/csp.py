# The content rule of the online version: what the page may run, fetch and show. Everything else is refused by the browser.
# Used by build.py (boq-web) and by tests_mr/web_testpage.py. scramble_web.js keeps the rule and only makes the marks again.
import re, hashlib, base64
PROJECT = 'https://ypsxbtwmnovpvrgfwmkm.supabase.co'
# every program file the page may fetch, with its exact address
SCRIPTS = ['https://cdn.jsdelivr.net/npm/@e965/xlsx@0.20.3/dist/xlsx.full.min.js',
           'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs',
           'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs',
           'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
           'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
           'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js']
INLINE = re.compile(r'<script>([\s\S]*?)</script>')
META = re.compile(r'\n<meta http-equiv="Content-Security-Policy" content="[^"]*">')
HEAD = '<meta charset="utf-8">'
def rule(marks):
    # wasm-unsafe-eval: WebAssembly only (scanned PDF pages); new Function and eval stay refused.
    # connect-src blob: data: the Android program reads a finished file again to save it (wrappers/android/.../inject.js)
    return ("default-src 'none'; script-src " + ' '.join(marks + ["'wasm-unsafe-eval'"] + SCRIPTS) +
            "; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com" +
            "; img-src 'self' data: blob: " + PROJECT + "; connect-src " + PROJECT + " blob: data:" +
            "; worker-src blob:; base-uri 'none'; form-action 'none'; object-src 'none'")
def apply(s):
    """the page with the rule, its marks made from the page's own inline scripts; an older rule is replaced"""
    s = META.sub('', s)
    code = INLINE.findall(s)
    if len(code) != 3: raise SystemExit('content rule: expected 3 inline scripts, found %d' % len(code))
    if '\r' in s: raise SystemExit('content rule: a carriage return in the page would change the marks')
    if s.count(HEAD) != 1: raise SystemExit('content rule: the head of the page was not found')
    # code[0] is supabase-js, which is inlined and fetches no program
    found = set(re.findall(r'https://[^"\'`\s<>\\]+\.m?js\b', s.replace(code[0], '')))
    if found != set(SCRIPTS): raise SystemExit('content rule: the program files of the page and the list in csp.py differ: %s' % sorted(found ^ set(SCRIPTS)))
    if PROJECT not in code[1]: raise SystemExit('content rule: the project address changed')
    marks = ["'sha256-" + base64.b64encode(hashlib.sha256(c.encode('utf8')).digest()).decode() + "'" for c in code]
    return s.replace(HEAD, HEAD + '\n<meta http-equiv="Content-Security-Policy" content="' + rule(marks) + '">')
