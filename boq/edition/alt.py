# Give one source line a BOQ variant: the line becomes //@{full <line> //@} //@{boq <changed line> //@}
# usage: python3 alt.py FILE 'unique text on the line' 'old' 'new' ['old2' 'new2' ...]
#        new may be '' ; if all of a line is dropped in BOQ use mark.py instead
import sys
f, key = sys.argv[1], sys.argv[2]; subs = sys.argv[3:]
L = open(f).read().split('\n'); idx = [i for i, l in enumerate(L) if key in l]
if len(idx) != 1: sys.exit('%s: %d lines contain the key' % (f, len(idx)))
i = idx[0]; line = L[i]; new = line
for a, b in zip(subs[0::2], subs[1::2]):
    if new.count(a) != 1: sys.exit('%s:%d: %r found %d times' % (f, i+1, a, new.count(a)))
    new = new.replace(a, b)
M = ('<!--@{full-->', '<!--@{boq-->', '<!--@}-->') if f.endswith('.html') else ('//@{full', '//@{boq', '//@}')
L[i:i+1] = [M[0], line, M[2], M[1], new, M[2]]
open(f, 'w').write('\n'.join(L)); print('%s:%d alt' % (f, i+1))
