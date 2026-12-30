#!/usr/bin/env python3
# Makes the guide of 3.2.3: copies S/guide322 (the released guide of 3.2.2, never changed) to S/guide323, puts the corrected sentences (edits.py) into the English source,
# adds the new blocks and button names to tr_src.json / tr_labels.json and the translations as tr_ar8.py / tr_ckb8.py.
#   python3 docs/guide323/apply.py [DICT]      DICT = the app's dictionary, default wt/3m/boq/dict.txt
# Then in S/guide323: python3 build_pdf.py … ; python3 build_ml.py ar ; python3 build_ml.py ckb
import os, re, sys, json, shutil, importlib
S = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); HERE = os.path.dirname(os.path.abspath(__file__))
DICT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else S + '/wt/3m/boq/dict.txt'
OLD, NEW = S + '/guide322', S + '/guide323'
sys.path.insert(0, HERE); from edits import E, NAMES
bad = []
d = {}
for l in open(DICT, encoding='utf8'):
    p = l.rstrip('\n').split('|')
    if len(p) >= 3 and not l.startswith('=='): d[p[0]] = {'ar': p[1], 'ckb': p[2]}      # the last of two equal rows wins, as in the app
if os.path.exists(NEW): shutil.rmtree(NEW)
shutil.copytree(OLD, NEW, ignore=shutil.ignore_patterns('*.pdf', 'look_*', 'log.txt', '__pycache__', '*_body.html', '*_cover.html', '*_feet.html'))
ready = [e for e in E if e['when'] == 'ready']
for e in ready:
    f = NEW + '/' + e['file']; t = open(f, encoding='utf8').read(); n = t.count(e['old'])
    if n != 1: bad.append('%s: the old sentence stands %d times in %s' % (e['id'], n, e['file'])); continue
    open(f, 'w', encoding='utf8').write(t.replace(e['old'], e['new']))
# version words
for f, a, b in [('build_pdf.py', 'Version 3.2.2</span>', 'Version 3.2.3</span>'), ('build_pdf.py', ", version 3.2.2'", ", version 3.2.3'"), ('build_ml.py', 'الإصدار 3.2.2', 'الإصدار 3.2.3'), ('build_ml.py', 'وەشانی 3.2.2', 'وەشانی 3.2.3'),
                ('build_ml.py', '<b>Version 3.2.2</b>', '<b>Version 3.2.3</b>'), ('build_ml.py', '" — 3.2.2"', '" — 3.2.3"')]:
    t = open(NEW + '/' + f, encoding='utf8').read()
    if a not in t: bad.append('version word not found in %s: %s' % (f, a))
    open(NEW + '/' + f, 'w', encoding='utf8').write(t.replace(a, b))
for f in sorted(os.listdir(NEW)):
    if f.startswith('g_') and f.endswith('.py'):
        t = open(NEW + '/' + f, encoding='utf8').read(); t2 = t.replace('<b>Version 3.2.2</b>', '<b>Version 3.2.3</b>')
        if t2 != t: open(NEW + '/' + f, 'w', encoding='utf8').write(t2)
t = open(NEW + '/build_ml.py', encoding='utf8').read(); a = "'tr_%s7' % lang)"
if a not in t: bad.append('build_ml.py: module list not found')
open(NEW + '/build_ml.py', 'w', encoding='utf8').write(t.replace(a, "'tr_%s7' % lang, 'tr_%s8' % lang)"))
if bad: print('\n'.join(bad)); sys.exit(1)
# new blocks of the English text
os.chdir(NEW); sys.path.insert(0, NEW)
import g_user5
from tr_extract import blocks_of, encode
src = json.load(open('tr_src.json')); blocks, labels = src['blocks'], src['labels']; LT = json.load(open('tr_labels.json')); nl = len(labels)
html, _ = g_user5.build({}); _, bl = blocks_of(html); seen = set(blocks); new = []
for x in bl:
    e = encode(x, labels)
    if e and e not in seen and re.search('[A-Za-z]', re.sub(r'\{[A-Z]+[\d.]*\}', '', e)): seen.add(e); blocks.append(e); new.append(len(blocks) - 1)
T = {'ar': {}, 'ckb': {}}; used = set()
def ui(txt, lang):
    def f(m):
        k = m.group(1)
        if k not in labels: labels.append(k)
        n = labels.index(k); t = d.get(k, {}).get(lang)
        if not t: bad.append('no word in the dictionary for the button: ' + k)
        else: LT[lang][str(n)] = t
        return '{UI%d}' % n
    return re.sub(r'\[\[(.+?)\]\]', f, txt)
ph = lambda s: sorted(re.findall(r'\{(?:UI\d+|M\d+|SN[\d.]+|Y|N)\}', s)); tags = lambda s: sorted(re.findall(r'<(/?\w+)', s))
for e in ready:
    for frag, ar, ckb in e['tr']:
        hit = [i for i in new if frag in blocks[i]]
        if len(hit) != 1: bad.append('%s: "%s" is found in %d new blocks' % (e['id'], frag, len(hit))); continue
        i = hit[0]; used.add(i)
        for lang, txt in (('ar', ar), ('ckb', ckb)):
            t = ui(txt, lang); T[lang][i] = t
            if ph(t) != ph(blocks[i]): bad.append('%s %s: buttons or numbers differ: %s / %s' % (e['id'], lang, ph(blocks[i]), ph(t)))
            if tags(t) != tags(blocks[i]): bad.append('%s %s: bold or italic differ: %s / %s' % (e['id'], lang, tags(blocks[i]), tags(t)))
for i in new:
    if i not in used: bad.append('new English text without a translation: ' + blocks[i][:120])
# names the older translation quoted differently from the app
for lang in T:
    base = {}
    for k in range(1, 8): base.update(importlib.import_module('tr_%s%d' % (lang, k)).T)
    for lg, frag, a, b in NAMES:
        if lg != lang: continue
        hit = [i for i in range(len(blocks)) if frag in blocks[i] and (i in T[lang] or i in base) and a in (T[lang].get(i) or base[i])]
        if not hit: bad.append('%s: the words to correct were not found: %s' % (lang, a)); continue
        for i in hit: T[lang][i] = (T[lang].get(i) or base[i]).replace(a, b)
json.dump({'blocks': blocks, 'labels': labels}, open('tr_src.json', 'w'), ensure_ascii=False, indent=0); json.dump(LT, open('tr_labels.json', 'w'), ensure_ascii=False, indent=0)
for lang in T: open('tr_%s8.py' % lang, 'w', encoding='utf8').write('T = ' + json.dumps(T[lang], ensure_ascii=False, indent=1).replace('\n "', '\n ').replace('": "', ': "', len(T[lang])) + '\n')
for lang in T:                                                       # the file must give back the same numbers and texts
    m = importlib.import_module('tr_%s8' % lang)
    if m.T != T[lang]: bad.append('tr_%s8.py does not give back its texts' % lang)
later = [e['id'] for e in E if e['when'] != 'ready']
print('\n'.join(bad) if bad else 'fine'); print(len(ready), 'corrections,', len(new), 'new blocks,', len(labels) - nl, 'new button names,', len(NAMES), 'names of the app; still waiting:', later or 'none entered')
sys.exit(1 if bad else 0)
