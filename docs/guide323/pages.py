# python3 docs/guide323/pages.py STEM OUTDIR   which pages of the new guide carry text that no page of the old guide has; draws them
import sys, re, os, subprocess, difflib
stem, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
def pages(f):
    t = subprocess.run(['pdftotext', '-layout', f, '-'], capture_output=True, text=True).stdout.split('\f')
    def c(p):
        p = re.sub('[\u202a-\u202e\u2066-\u2069\u200e\u200f\xa0]', ' ', p); p = re.sub(r'\s+', ' ', p)   # direction marks away, then the page foot (its numbers change on every page)
        p = re.sub(r'(Page \d+ of \d+|(الصفحة|پەڕەی|لاپەڕەی) ?\d+ ?(من|لە) ?\d+)', '', p); return re.sub(r'3\.2(\.[23])?', '3.2', p).strip()
    return [c(p) for p in t if p.strip()]
a, b = pages('guide322/%s.pdf' % stem), pages('guide323/%s.pdf' % stem); old = set(a)
print(stem, 'pages', len(a), '->', len(b)); ch = [i for i, p in enumerate(b) if p not in old]; print('pages with other text', [i + 1 for i in ch])
words = lambda L: re.findall(r'\S+', ' '.join(L))
sm = difflib.SequenceMatcher(None, words(a), words(b), autojunk=False)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op != 'equal' and not re.fullmatch(r'[\d ]*', ' '.join(words(a)[i1:i2] + words(b)[j1:j2])): print(op, '|', ' '.join(words(a)[i1:i2])[:160], '=>', ' '.join(words(b)[j1:j2])[:260])
for i in ch: subprocess.run(['pdftoppm', '-r', '60', '-png', '-f', str(i + 1), '-l', str(i + 1), 'guide323/%s.pdf' % stem, '%s/n' % out], check=True)
