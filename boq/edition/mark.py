# Insert build markers around line ranges (1-based, inclusive), as they are in the file NOW.
# usage: python3 mark.py FILE START-END[:tag] ...   (tag full|boq, default full); ranges must not overlap
import sys
f = sys.argv[1]; L = open(f).read().split('\n')
rs = []
for a in sys.argv[2:]:
    r, _, tag = a.partition(':'); s, e = map(int, r.split('-')); rs.append((s, e, tag or 'full'))
rs.sort(reverse=True)
for s, e, tag in rs:
    pre = '<!--@{%s-->' % tag if f.endswith('.html') else '//@{%s' % tag
    post = '<!--@}-->' if f.endswith('.html') else '//@}'
    L[e:e] = [post]; L[s-1:s-1] = [pre]
open(f, 'w').write('\n'.join(L))
print(f, len(rs), 'blocks')
