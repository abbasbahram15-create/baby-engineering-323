p='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/mkdesign.py'
t=open(p).read()
a='''Recommended: the app's tender price stands and the paper prints one small "Rounding" row above it. The other way: the tender price becomes the sum of the printed lines, which changes the price by a few dinars everywhere (Home, certificates, saved versions).'''
b='''Recommended (A): the app's tender price stands and the paper prints one small "Rounding" row above it, so the paper ends on the same price as Home and the certificates. Other ways: (B) no Rounding row, the paper ends on the sum of its own lines (273,152,331) while the app, Home and the certificates say 273,152,287: two tender prices for one project; (C) keep today's exact amounts and print a rounded rate with the note "rates are rounded": most lines are still a few dinars off on a calculator, so the fault is only made smaller. Making the tender price itself the sum of rounded lines everywhere is the 3.3 item "one rounded rate" (decision 24), because it would move issued certificates.'''
assert t.count(a)==1
t=t.replace(a,b)
open(p,'w').write(t)
print('patched 2')
