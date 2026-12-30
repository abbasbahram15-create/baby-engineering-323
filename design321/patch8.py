#!/usr/bin/env python3
# patch8.py — works the owner's five answers of 13 December 2026 into the design generator (mkdesign.py).
#
# It first re-runs patch7.py, so it always starts from the state after the third check, then:
#   (1) replaces line 70's fields for "Kurdish dates in numbers only" (his answer 4) and adds a paragraph
#       "The owner's answer (13 December 2026)." at the top of the lines his answers reach;
#   (2) makes mkdesign.py apply a list of exact, one-time text replacements to the finished document
#       (decisions, sections 2, 5, 7, 8, 9, 11, also in lines that come from scout.json);
#   (3) writes owner_answers.json (status, owner_md, open_md) for mkdesign.py; other keys in that file are kept.
# The texts are in ans4/text.txt (blocks "@@@ KEY"); optional later blocks in ans4/text2.txt are read too.
#
# Run:  cd design321 && python3 patch8.py && python3 mkdesign.py
import json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = HERE + '/mkdesign.py'


def blocks(path):
    out = {}
    if not os.path.exists(path):
        return out
    key = None
    for line in open(path, encoding='utf-8').read().split('\n'):
        if line.startswith('@@@ '):
            key = line[4:].strip()
            assert key not in out, 'block twice: ' + key
            out[key] = []
        elif key is not None:
            out[key].append(line)
    return {k: '\n'.join(v).strip('\n') for k, v in out.items()}


subprocess.run([sys.executable, HERE + '/patch7.py'], check=True, cwd=HERE)

B = blocks(HERE + '/ans4/text.txt')
B2 = blocks(HERE + '/ans4/text2.txt')
for k in B2:
    assert k not in B or k in ('STATUS',), 'block in both files: ' + k
B.update(B2)

need = ['FIX70', 'ALT70', 'ASSERTS70', 'GUIDE70', 'RISK70', 'WHY70', 'OFF70', 'WAITS70', 'WHERE70', 'OWNER_MD', 'OPEN_MD', 'STATUS']
for k in need:
    assert B.get(k), 'missing block ' + k


def pairs(letter):
    ns = sorted({int(m.group(1)) for k in B for m in [re.match(r'^%s(\d+)_OLD$' % letter, k)] if m})
    res = []
    for n in ns:
        old, new = B['%s%d_OLD' % (letter, n)], B.get('%s%d_NEW' % (letter, n))
        assert new is not None, 'no NEW for %s%d' % (letter, n)
        res.append([old, new])
    return res


data = {
    'f70': {'fix': B['FIX70'], 'alternative': B['ALT70'], 'asserts': B['ASSERTS70'], 'guide': B['GUIDE70'], 'risk': B['RISK70'],
            'why': B['WHY70'], 'reviewersWrong': B['OFF70'], 'leftFor33': B['WAITS70'], 'where': B['WHERE70']},
    'ownernote': {k[1:]: v for k, v in B.items() if re.match(r'^N\d+$', k)},
    'checknote': {k[2:]: v for k, v in B.items() if re.match(r'^C4\d+$', k)},
    'sub': pairs('S'),
    'line': pairs('L'),
}
json.dump(data, open(HERE + '/ans4/answers_text.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

ANSP = HERE + '/owner_answers.json'
ans = json.load(open(ANSP, encoding='utf-8')) if os.path.exists(ANSP) else {}
ans.update({'status': B['STATUS'], 'owner_md': B['OWNER_MD'], 'open_md': B['OPEN_MD']})
json.dump(ans, open(ANSP, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

src = open(SRC, encoding='utf-8').read()


def rep(old, new):
    global src
    assert src.count(old) == 1, ('anchor in mkdesign.py', src.count(old), old[:70])
    src = src.replace(old, new)


# (1) line 70's fields and the owner's-answer notes, before anything is counted or rendered
rep("out = []\nw = out.append\n", '''# --- the owner's answers of 13 December 2026 (patch8.py) ---
_A8 = json.load(open(S + '/design321/ans4/answers_text.json', encoding='utf-8'))
_f70 = by[70][1]
_n70 = [x for x in _f70['where'] if 'ckbDate(date, options) with the 12 month and 7 day names' in x]
assert len(_n70) == 1, 'line 70: the ckbDate line of "Where" was not found'
_f70['where'] = [_A8['f70']['where'] if x is _n70[0] else x for x in _f70['where']]
for _k in ('fix', 'alternative', 'guide', 'risk', 'why', 'reviewersWrong', 'leftFor33'):
    _f70[_k] = _A8['f70'][_k]
_f70['test']['asserts'] = _A8['f70']['asserts']
_f70['strings'] = []
FIXNOTE.pop(70, None)
OWNERNOTE = _A8['ownernote']
CHECKNOTE = _A8.get('checknote') or {}

out = []
w = out.append
''')

rep('''        para("Designer's correction (after the check).", FIXNOTE.get(ln))''',
    '''        para("The owner's answer (13 December 2026).", OWNERNOTE.get(str(ln)))
        para("Designer's correction (fourth check).", CHECKNOTE.get(str(ln)))
        para("Designer's correction (after the check).", FIXNOTE.get(ln))''')

# (2) exact one-time replacements on the finished text
rep("open(path, 'w').write('\\n'.join(out) + '\\n')", '''_txt = '\\n'.join(out) + '\\n'
for _old, _new in _A8['sub']:
    assert _txt.count(_old) == 1, ('patch8 text', _txt.count(_old), _old[:70])
    _txt = _txt.replace(_old, _new)
_lines = _txt.split('\\n')
for _old, _new in _A8['line']:
    _hit = [i for i, x in enumerate(_lines) if x.startswith(_old)]
    assert len(_hit) == 1, ('patch8 line', len(_hit), _old[:70])
    if _new.strip() == '(remove)':
        del _lines[_hit[0]]
    else:
        _lines[_hit[0]] = _new
_txt = '\\n'.join(_lines)
while '\\n\\n\\n\\n' in _txt:
    _txt = _txt.replace('\\n\\n\\n\\n', '\\n\\n\\n')
open(path, 'w').write(_txt)''')

compile(src, SRC, 'exec')
open(SRC, 'w', encoding='utf-8').write(src)
print("patch8: mkdesign.py patched for the owner's answers;", len(data['sub']), 'text replacements,', len(data['line']), 'line replacements,',
      len(data['ownernote']), 'owner notes,', len(data['checknote']), 'fourth-check notes')
