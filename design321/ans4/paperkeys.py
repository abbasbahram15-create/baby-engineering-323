#!/usr/bin/env python3
# Writes the keys the owner's paper (mksummary3.py) reads from owner_answers.json:
#   summary_html   - the "Your answers" box
#   hide_questions - the five questions are answered, so their box is not printed again
#   need_html      - what is asked of the owner now (only his approval)
#   fourth_html    - the sentences about the last check; an optional file ans4/fourth.html replaces the text below
#                    (it is written once the narrow fourth check is back)
# Other keys of owner_answers.json (status, owner_md, open_md, written by patch8.py) are kept.
import json, os

D = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321'
P = D + '/owner_answers.json'
a = json.load(open(P, encoding='utf-8')) if os.path.exists(P) else {}

a['date'] = '13 December 2026'
a['hide_questions'] = True
a['summary_html'] = '''<p>You answered the five questions on 13 December 2026. The design and this paper are now written for your answers.</p>
<ol>
<li><b>Size:</b> all 30 fixes together, in one release.</li>
<li><b>Tender paper:</b> one small "Rounding" row above the tender price, so the paper ends on exactly the price the app, Home and the certificates show. In the demo the row is about −44 dinars; in a very large bill it can reach a few thousand dinars (my estimate).</li>
<li><b>Plans that 3.2 already damaged:</b> repaired when the plan is opened in Edit, with a message naming what changed. That project's bill changes at that moment, to the right numbers, without asking first. Undo takes the repair back only while you stay in that project, so the repair cannot be refused for one project, for example one whose tender is already signed.</li>
<li><b>Kurdish dates:</b> numbers only, day first: 3/12/2026. This was not the answer I had recommended, so I rewrote that part of the design. <b>Two things follow from it.</b> In the Kurdish payroll week table the day columns read 28/11, 29/11 and so on, without the day's name. And a Kurdish paper (tender paper, Excel bill, WhatsApp bill message, subcontractor statement) carries 3/12/2026 where the English, Arabic and Turkish papers write the month as a word. As I said with the question, someone used to month-first dates can read 3/12 as 12 March; the app writes day first everywhere. The Kurdish month and day names I had prepared are kept, in case you want them later.</li>
<li><b>"Guest room":</b> the room where guests sit: a Living room, in every language. Existing rooms named "Guest room" and typed Bedroom get the "Check type" mark; the person keeps the type or changes it. "Guest WC" stays a bathroom and "Guest bedroom" a bedroom.</li>
</ol>'''
a['need_html'] = ('your approval of this design. Nothing is built before you approve, '
                  'and nothing is published until you say "publish".')
F = D + '/ans4/fourth.html'
if os.path.exists(F):
    a['fourth_html'] = open(F, encoding='utf-8').read().strip()
else:
    a['fourth_html'] = ('Two things about that last check you should know: one of its five readers (money and papers) was stopped by the usage limit '
                        'before the end of its list; and my corrections after it had not been read by an independent reader. '
                        'After your answers, the text I changed (those corrections, and the part rewritten for Kurdish dates) '
                        'is being read once more by independent readers.')

json.dump(a, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('paperkeys: owner_answers.json now holds', ', '.join(sorted(a.keys())))
