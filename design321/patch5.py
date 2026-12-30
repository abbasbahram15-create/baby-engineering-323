#!/usr/bin/env python3
# Small wording corrections after re-reading the rebuilt design (13 Dec 2026).
import io
P='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/mkdesign.py'
s=io.open(P,encoding='utf-8').read()
def rep(old,new):
    global s
    assert s.count(old)==1,(s.count(old),old[:60])
    s=s.replace(old,new)
# O17: several fractional rows can move a total by more than one dinar
rep("Cash-book totals now add the rounded rows you see, so a total can differ by one dinar from before.",
    "Cash-book totals now add the rounded rows you see, so a total can differ from before by a dinar or a few.")
# decision 10: late = more than 15 points behind, so 15 itself is not late
rep('A project less than 15 points behind with no late work now reads "On plan".',
    'A project up to 15 points behind with no late work now reads "On plan".')
io.open(P,'w',encoding='utf-8').write(s)
print('patched',len(s),'chars')
