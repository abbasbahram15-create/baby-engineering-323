# -*- coding: utf-8 -*-
# patch7: works the third check's corrections (p7/dec.txt, p7/notes.txt, p7/sec.txt) into mkdesign.py.
# Run once, from anywhere:  python3 patch7.py
import io, shutil, os, sys

S = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
D = S + '/design321'
SRC = D + '/mkdesign.py'
BAK = D + '/mkdesign.before-patch7.py'

if os.path.exists(BAK):
    # always patch from the untouched copy, so the script can be run again after a correction
    s = io.open(BAK, encoding='utf-8').read()
else:
    shutil.copy(SRC, BAK)
    s = io.open(SRC, encoding='utf-8').read()
assert 'FIXNOTE3' not in s, 'the backup is already patched'

# ---------- the text blocks ----------
B = {}
for name in ('dec', 'notes', 'sec'):
    key = None
    for line in io.open(D + '/p7/%s.txt' % name, encoding='utf-8').read().split('\n'):
        if line.startswith('@@@ '):
            key = line[4:].strip()
            assert key not in B, key
            B[key] = []
        elif key is not None:
            B[key].append(line)

for k, v in B.items():
    t = '\n'.join(v)
    assert "'''" not in t, k
    assert '\\' not in t, k
    bad = t.replace('@@JOINWITH@@', '').replace('@@JOINAND@@', '').replace('@@JOINSIGNS@@', '')
    assert '@@' not in bad, k

def paras(k):
    return [x.strip() for x in B[k] if x.strip()]

def one(k):
    p = paras(k)
    assert len(p) == 1, (k, len(p))
    return p[0]

def multi(k):
    v = B[k][:]
    while v and not v[-1].strip():
        v.pop()
    while v and not v[0].strip():
        v.pop(0)
    return '\n'.join(v)

def dec(k):
    # a decision: first paragraph on the list line, the others as indented paragraphs of the same item
    p = paras(k)
    return p[0] + ''.join('\n\n    ' + x for x in p[1:])

lines = s.split('\n')

def idx(prefix, lo=0, hi=None):
    hits = [i for i, l in enumerate(lines) if l.startswith(prefix) and i >= lo and (hi is None or i < hi)]
    assert len(hits) == 1, (prefix, hits)
    return hits[0]

def setline(prefix, new):
    i = idx(prefix)
    lines[i] = new
    return i

def rep(old, new):
    global lines
    t = '\n'.join(lines)
    assert t.count(old) == 1, (old[:70], t.count(old))
    lines = t.replace(old, new).split('\n')

# ---------- header, status, section 10 intro ----------
rep('checked twice by independent readers and corrected, 13 December 2026 · Status:',
    'checked three times by independent readers and corrected, 13 December 2026 · Status:')
rep('''status = ANS.get('status', "checked twice by independent readers and corrected; waiting for the owner's answers to five questions and his approval")''',
    '''status = ANS.get('status', "checked three times by independent readers and corrected (the corrections after the third check are the designer's own and have not been read by an independent reader yet); waiting for the owner's answers to five questions and his approval")''')
rep('''that paragraph was added after two independent readers checked this document, and it overrides the reader's text below it.''',
    '''that paragraph was added after two independent readers checked this document, and it overrides the reader's text below it. A second paragraph, **"Designer's correction (third check)"**, was added after the third check (section 15); it overrides both the first correction and the reader's text. Where a correction names a decision, the decision in section 5 is the full text.''')

# ---------- section 2: non-goals ----------
i = idx('- New features of any kind.')
lines[i:i] = multi('ML_NONGOALS').split('\n')

# ---------- section 5: decisions ----------
DECS = [('D5', '5. **Typing while the app saves**'), ('D6', '6. **A full phone**'), ('D7', '7. **Home never shows'),
        ('D8', '8. **One way of writing numbers'), ('D9', '9. **Room types**'), ('D14', '14. **Damage 3.2 already did to plans**'),
        ('D17', '17. **Centre lines and plans that are not walls yet**'), ('D18', '18. **WhatsApp bill text**'),
        ('D21', '21. **A team project that cannot be read**'), ('D23', '23. **After an offline spell**'),
        ('D24', '24. **Tender paper against certificates**'), ('D27', '27. **The room-name rule after the second check**'),
        ('D28', "28. **Maid's room and guest room**")]
for k, prefix in DECS:
    p = paras(k)
    assert p[0].startswith(prefix.split('**')[0]), (k, p[0][:40])
    new = dec(k)
    if len(p) > 1:
        new += '\n'          # a blank line after an item that has several paragraphs
    setline(prefix, new)
# the new decisions 29-35, after 28
lines = '\n'.join(lines).split('\n')
i = idx("28. **Maid's room and guest room**")
j = idx('## 6. Scope: the 30 lines')
tail = []
for n in range(29, 36):
    p = paras('D%d' % n)
    assert p[0].startswith('%d. **' % n), n
    tail.append(dec('D%d' % n))
    tail.append('')
# everything between decision 28's first line and the heading of section 6 is decision 28's own text
body28 = lines[i:j]
while body28 and not body28[-1].strip():
    body28.pop()
lines[i:j] = body28 + [''] + tail
lines = '\n'.join(lines).split('\n')

# ---------- section 8 ----------
setline('1. **`loadProjects` (`features3.js:645-651`) is edited by lines 3, 8, 20 and 30.**', one('S8_1'))
setline('2. **`guard` (`actions.js:847`', one('S8_2'))
setline('9. **Plan: one repair function**', one('S8_9'))
setline('13. **If the owner picks a smaller batch**', one('S8_13'))
setline("15. **Line 5 uses line 6's reload**", one('S8_15'))
i = setline('17. **Existing tests that change with a fix**', one('S8_17'))
lines[i + 1:i + 1] = multi('ML_S8_NEW').split('\n')

# ---------- section 9 ----------
i = setline('| Room, door / window list entry |', one('ROW_ROOMFLAG'))
lines[i:i] = [one('ROW_TYPEOK')]
setline('| Device only |', one('ROW_DEVICE'))
setline('| Number and date wording |', one('ROW_NUM'))
setline('| Tender document |', one('ROW_TENDER'))
setline('| WhatsApp bill text |', one('ROW_WA'))
setline('| Company total in one currency |', one('ROW_COMPANY'))
setline('| Supplier balances |', one('ROW_SUP'))
setline('| Room types |', one('ROW_ROOMTYPES'))
setline('| Plans damaged by 3.2 |', one('ROW_PLANS'))
setline('| Restored copies made before 3.2.1 |', one('ROW_RESTORED'))
i = idx('| A floor that is not walls yet, in a centre-line project |')
lines[i + 1:i + 1] = [one('ROW_APT')]
setline('**What people must do once, by hand**', multi('ML_HAND'))
lines = '\n'.join(lines).split('\n')
rep('nobody opens a plan in Edit keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Only the wording of "From plan" lines changes (the rule\'s name and the metres of wall that close no room), and the papers print the bill differently (rows above).',
    'nobody opens a plan in Edit keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Opening a plan that has no damage in Edit writes nothing either (decision 14). Only the wording of "From plan" lines changes (the rule\'s name, the metres of wall that close no room and the number of apartments not counted), and the papers print the bill differently (rows above).')

# ---------- section 11 ----------
rep('with its 142-row table `design321/final/roomtable.js`', 'with its 262-row table `design321/final/roomtable.js`')
rep('(line 16; decisions 26 to 28; the word lists wait for the owner\'s reading). The reference is `design321/final/roomrule.js`',
    '(line 16; decisions 26 to 28; the word lists wait for the owner\'s reading). The reference is `design321/final/roomrule.js` (version 3, after the third check)')
i1 = idx('1. **Fold** the name and every listed word the same way')
i4 = idx('4. **The rows below, from the top; the first hit wins**')
assert i4 == i1 + 3, (i1, i4)
lines[i1:i4 + 1] = multi('ML_RULESTEPS').split('\n')
rep('The WhatsApp bill summary no longer shows the direct cost.',
    'The WhatsApp bill summary no longer shows the direct cost, and it lists the same trade amounts as the tender paper.')
rep('a dollar invoice paid in dinars is settled properly. Cash-book totals',
    'a dollar invoice paid in dinars is settled properly, and a wrong rate on a supplier payment can be corrected with "Change rate". Cash-book totals')
rep('7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish.',
    '7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish. Printed papers and Excel files always carry the digits 1, 2, 3.')
rep('this line reads: While the app is saving, the screen waits and shows "Saving…"; nothing you typed is lost.',
    'this line reads: While the app is saving or busy, the screen waits and shows "Saving…" or "Working…"; nothing you typed is lost.')
rep('Open Edit once on each plan changed in 3.2: the app repairs it and says what changed.',
    'Open Edit once on each plan changed in 3.2: the app repairs it and says what changed (Undo takes a repair back only while you stay in that project).')
i = idx('11. Schedule: work that is late is called "Late" everywhere')
lines[i + 1:i + 1] = ['12. Room types: "Detect from name" now reads Arabic, Kurdish and Turkish room names. A room that got its type from the old reading, or was left as "Other" because the old reading did not know its language, shows "Check type" when its name now reads differently: look at it, and change the type or keep it. The app never changes a room by itself.']
setline("**Text added by the designer's corrections**", multi('ML_TEXTADDED'))
setline('**Repair message** (decision 14).', one('REPAIRMSG'))
lines = '\n'.join(lines).split('\n')

# ---------- section 13, 15 ----------
rep('whether the published page blocks inline handlers (line 32), and anything else the mock database cannot show.',
    'whether the published page blocks inline handlers (line 32), whether the real server lets a member update, and not only add, a supplier payment (decision 33: if it refuses, line 6 shows the refusal and the rate stays as it was), and anything else the mock database cannot show.')
i = idx('**The second check** (13 December 2026')
lines[i + 1:i + 1] = [''] + multi('ML_THIRDCHECK').split('\n')

# ---------- the fix notes ----------
rep('"Clearly no permission" means the error matches the word list `netErr` already uses (`features13.js:14`); the catch',
    '"Clearly no permission" means the error\'s text holds one of the five access words of decision 21 (permission, denied, not_granted, forbidden, unauthori), not the whole word list `netErr` uses (`features13.js:14`); the catch')
rep("A newer rate in the viewer's own Price tracker no longer moves the one-currency total, so the owner's own figure can change too. The owner is told all three.",
    "A newer rate in the viewer's own Price tracker no longer moves the one-currency total when it is shown in one of the project's own two currencies, so the owner's own figure can change too. The owner is told all three.")
rep('The message "{n} doors or windows were put back on their walls. The bill counts them again." in the list below is replaced by the one repair message of section 11; the other two texts stay.',
    'The repair itself speaks through the one repair message of section 11. The text "{n} doors or windows were put back on their walls. The bill counts them again." in the list below stays in the app as the second message of the net (decision 14), and the other two texts stay.')
for n in (5, 16, 23, 46):
    i = idx("    %d: '''" % n)
    lines[i] = '    %d: %r,' % (n, one('F%d' % n))

NOTES = [32, 8, 3, 6, 5, 1, 31, 10, 24, 23, 20, 17, 30, 16, 35, 39, 46, 43, 57]
blk = ['', '# ---- third check (13 Dec 2026): a second paragraph, printed under the first; it overrides it ----', 'FIXNOTE3 = {']
for n in NOTES:
    blk.append('    %d: %r,' % (n, one('N%d' % n)))
blk.append('}')
i = idx('by = {}')
assert lines[i - 2].strip() == '})', lines[i - 2]
lines[i - 1:i - 1] = blk
i = idx('''        para("Designer's correction (after the check).", FIXNOTE.get(ln))''')
lines[i + 1:i + 1] = ['''        para("Designer's correction (third check).", FIXNOTE3.get(ln))''']

# ---------- part A's list of other places, and the shared-pieces correction ----------
rep("""        bullets('Other places in part A where a stored value reaches the page unescaped (all fixed with line 32)', d['a'].get('otherUnescaped'))""",
    """        _ou = list(d['a'].get('otherUnescaped') or [])
        _add = ["features17.js:37 - guarantee row: x.status raw in a class attribute (written by signed-in team members; allowed: active, released, called, done; added by the third check)",
                "features30.js:255 - plan drawing: the kind of a door or window (o.kind) raw in a class attribute (written by signed-in team members; allowed: door, window; added by the third check)"]
        _k = [n for n, x in enumerate(_ou) if str(x).strip().startswith('Checked and found escaped')]
        _at = _k[0] if _k else len(_ou)
        _ou[_at:_at] = _add
        bullets('Other places in part A where a stored value reaches the page unescaped (all fixed with line 32)', _ou)""")
rep("`oneOf` is also used at `features10.js:171`.", "`oneOf` is also used at `features10.js:171`, `features17.js:37` and `features30.js:255`.")

# ---------- section 16: the default open questions ----------
a = idx("    open_md = '''Five things only he can say.")
b = idx('He is also told plainly: that five of the 30 are stop-gaps until 3.3', lo=a)
assert lines[b].rstrip().endswith("'''"), lines[b][-40:]
lines[a:b + 1] = ['    open_md = %r' % multi('ML_OPEN')]

# ---------- the joining words of the room rule ----------
rep("joinw = ', '.join(RW['join'])",
    "_J = RW['join']\n"
    "def _sg(x):\n"
    "    return {',': 'a comma', '\\u060c': 'the Arabic comma', '(': 'an opening bracket'}.get(x, x)\n"
    "joinwith = ', '.join(_J['with'])\n"
    "joinand = ', '.join(_J['and'])\n"
    "joinsigns = ', '.join(_sg(x) for x in _J['signs'])")
rep(".replace('@@JOIN@@', joinw)",
    ".replace('@@JOINWITH@@', joinwith).replace('@@JOINAND@@', joinand).replace('@@JOINSIGNS@@', joinsigns)")

out = '\n'.join(lines)
compile(out, SRC, 'exec')            # the patched generator must at least be valid Python
io.open(SRC, 'w', encoding='utf-8').write(out)
print('patched', SRC, len(s), '->', len(out), 'bytes;', s.count('\n'), '->', out.count('\n'), 'lines')
longest = sorted(((len(l), n + 1) for n, l in enumerate(out.split('\n'))), reverse=True)[:8]
print('longest lines (chars, line):', longest)
