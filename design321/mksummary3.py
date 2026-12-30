#!/usr/bin/env python3
# Plain-words summary of the 3.2.1 design for the owner -> summary.html (printed to PDF by mksummary_pdf.js)
# Third version (13 Dec 2026): carries the third check's corrections (finalcheck/*.jsonl, finalcheck/RULINGS.md)
# and the room-name rule as it stands in design321/final/roomrule.js (version 3).
# The version before the third check is kept as mksummary.before-third.py.
# After the owner's five answers (13 Dec 2026): the rows and lists below are written for his answers
# (the version before them is mksummary.before-answers.py). The "Your answers" box, the hiding of the five
# questions and the two sentences about the last check come from owner_answers.json, written by ans4/paperkeys.py.
import json, os, html, re

S = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
ANS = {}
if os.path.exists(S + '/design321/owner_answers.json'):
    ANS = json.load(open(S + '/design321/owner_answers.json'))

E = html.escape
NB = ' '


def H(s):
    """Plain text is escaped; a string that already holds a tag is taken as HTML."""
    return s if ('<span' in s or '<div' in s or '<b>' in s) else E(s)


def ku(s):
    return '<span class="ku">%s</span>' % s


_AR = '؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿'
_ARRUN = re.compile('[%s]+(?:[  ‌]+[%s]+)*' % (_AR, _AR))


def bidi(s):
    """Escapes plain text and puts every run of Arabic-script words into its own right-to-left span."""
    return _ARRUN.sub(lambda m: ku(m.group(0)), E(s))


# (line, stop-gap?, today, after)
PARTS = [
 ('A', 'Nothing lost, nothing unsafe', [
  (32, 0, '''A comment typed in the client link can run as code on your office screens.''',
          '''The comment is shown as plain text and can run nothing. The same weakness in twelve other places is closed with it.'''),
  (8, 0, '''A restored backup copy stays tied to the original's client link; turning the link off in the copy deletes the original's client page.''',
         '''A restored copy starts with no client link, as the restore window promises. A copy restored earlier loses the borrowed link when a manager of the project opens it and the original is in the same list; the original keeps it. The message then asks you to open the original and press "Update now", so the client sees the right project again.'''),
  (3, 0, '''With a weak signal a team project looks deleted and the app offers to remove it.''',
         '''The project stays in your list with its name and last known size (no price while there is no connection) and a "No connection" mark. The app offers to remove it only when the server clearly answers that the project was deleted, or that your access was taken away.'''),
  (6, 0, '''When the server refuses a change it stays on the screen as if saved, under the server's own English text.''',
         '''The screen goes back to what is really saved, and the message says why in your language: no permission, too large, or no connection. The page jumps to the top when this happens; it waits until you have left the box you are typing in. If the signal is too weak to reload, only the message is shown.'''),
  (5, 1, '''Entries the server refuses after a time with no signal are thrown away. A full phone loses the waiting list.''',
         '''Refused entries are kept in a "Not saved" list (try again, copy, remove), and the screen goes back to what is really saved. On a full phone the app frees space to keep your unsent work, and says so. If the phone is still full, it warns that your last changes are kept only while the page stays open; closing it loses them.'''),
  (1, 1, '''A size typed, or a button tapped, while the app is saving is silently ignored.''',
         '''What you type is kept, and saved as soon as the running save ends. A tap during a save gets a visible "Still saving" and a "Saving…" sign, instead of silence.'''),
 ]),
 ('B', 'Papers and money', [
  (31, 0, '''The accountant cannot see that a certificate is paid, or print it.''',
          '''The accountant and the accounting manager see "Paid" with its date, or "Waiting for payment", and can print the certificate.'''),
  (25, 0, '''The cash book calls the cash balance "Profit so far".''',
          '''It is called "Cash balance", the same name as on Home.'''),
  (22, 0, '''"Cost / m²" and "Contract value" mean different things on different screens.''',
          '''Every per-m² figure says which price it divides, and Home says its Contract value is tender prices plus approved variations.'''),
  (10, 0, '''On the tender paper 28 of the demo's 48 lines do not multiply: quantity × rate is not the amount.''',
          '''Every line multiplies: measured quantity × one all-in rate = amount. A line priced in two currencies shows two rates and two amounts; each multiplies on its own. A quantity that holds a third decimal (12.345 t) is printed with all three.'''),
  (24, 0, '''The tender paper always shows the client your direct cost, overheads, profit and wastage.''',
          '''A small window asks what the client sees. It starts on "Final price only" every time. Dates on papers are written with the month as a word; on a Kurdish paper in numbers, day first (3/12/2026), by your answer. The WhatsApp bill message no longer carries your direct cost, and it lists the same trade amounts as the tender paper.'''),
  (11, 0, '''The Excel bill calls the direct cost GRAND TOTAL and never shows the tender price.''',
          '''It is marked as an internal cost bill, names the direct cost, and ends on the tender price. It now also shows your contingency, overheads and profit (today it shows cost only), so it must not go to a client.'''),
  (23, 0, '''A dollar invoice paid in dinars is filed under dinars; the dollar invoice stays unpaid.''',
          '''You enter the dinars paid and the rate agreed. The window shows "Settles $ 1,000.00" before saving, and the invoice is settled. A wrong rate can be corrected afterwards with a new "Change rate" button; the money paid stays as recorded.'''),
  (12, 0, '''Days added to the attendance after a week was paid never show as unpaid (the demo: IQD 120,000).''',
          '''The week shows "Not paid yet: 0.5 days · IQD 15,000" and a "Pay the difference" button. A week paid for more days than the attendance shows says that too.'''),
  (13, 1, '''Over / under budget is wrong while floors or apartments are repeated (the demo shows a false "Under budget").''',
          '''While repeats exist the figure is not shown, with the reason, and no "Over budget" alert is raised. "Expand repeats" brings both back, but that step cannot be undone except from a backup.'''),
 ]),
 ('C', 'Roles, numbers, dates and words', [
  (54, 0, '''The schedule chart is crushed: names squeezed into 34 pixels, rows 228 pixels tall.''',
          '''Names are readable and the bars sit under their months.'''),
  (17, 0, '''Numbers follow the phone's language: one person reads 273,152,287 and another 273.152.287.''',
          '''One way in every language and on every phone: 273,152,287 and 194.7. With Arabic numerals on: ٢٧٣٬١٥٢٬٢٨٧. Printed papers and Excel files always carry the digits 1, 2, 3, also with that switch on: until now the money on a paper was in 1, 2, 3 while its dates could come out in Arabic digits. Digits that someone typed in Arabic form, in a name or a note, also print as 1, 2, 3 on papers.'''),
  (70, 0, '''Kurdish dates come out in the phone's language (English, Arabic or Turkish).''',
          '''Your answer: Kurdish dates are written in numbers, day first, the same on every phone: 3/12/2026. With Arabic numerals on: ٣/١٢/٢٠٢٦. In the payroll week table the day columns read 28/11, without the day's name.'''),
  (20, 0, '''Owner and accountant read different company totals; cash-book figures differ by a dinar between screens.''',
          '''Everyone reads the same company total when it is shown in one of the project's own two currencies, because each project is converted at its own exchange rate. The cash figures agree to the dinar in the cash book, on Home and in Excel. Home shows the new figure after the project is next opened.'''),
  (30, 1, '''Home shows the company's money to people whose permissions do not include it (a buyer sees all seven tiles).''',
          '''Home shows each money tile only to people whose permissions include it. A buyer no longer sees contract value, money received, money spent, cash balance or unpaid certificates. Because the buyer's job includes the prices permission, he still sees each project's tender price on its card.'''),
  (18, 0, '''The site engineer's report list shows wage money as "$ 0.00".''',
          '''Workers and days, with no money after them.'''),
  (26, 0, '''The schedule header can say "On plan" above a trade that is late; five different words mean late.''',
          '''The heading says the same as the rows under it ("1 trade late"), and late work is called "Late" everywhere.'''),
  (16, 0, '''"Detect from name" gives Guest WC, Master bathroom and Building entrance the wrong room type, and knows only four Arabic words and no Kurdish or Turkish ones.''',
          '''It reads names in English, Arabic, Kurdish and Turkish (the words are at the end of this paper), and says which type it chose. A room that got its type from the old reading gets a "Check type" mark when its name now reads differently: you look, and change the type or keep it. Nothing priced is changed by itself.'''),
 ]),
 ('D', 'Plan and Revit', [
  (35, 0, '''Turning a 3.1 plan into walls can merge rooms and change their sizes, and so the bill.''',
          '''Every room keeps its size. If that is not possible nothing is changed and a message names the rooms. A floor and the apartments on it are turned into walls together, or not at all.'''),
  (38, 0, '''Moving a wall can slant the wall next to it or open the next room.''',
          '''The walls and rooms beside it stay straight and closed.'''),
  (39, 0, '''Doors and windows fall off their walls after a split, a move or picking up a room, and leave the bill.''',
          '''They stay on their walls and in the bill. If a change leaves a door or window with no wall under it, it is removed with a message, and Undo brings it back. A wall cannot be cut through a door or a window.'''),
  (46, 0, '''After a Revit import, doors and windows in walls that bound no room are missing from the bill (the sample house: 2 doors and 3 windows).''',
          '''They are counted in their rooms, and the result says if any are still not in the bill. In a project imported with 3.2 they are added, with a message, when the plan is opened in Edit, or at the next save of that plan. One that stands in a wall on the edge of its room is also taken off that room's wall finish; one that stands inside a room is counted only. In the sample house: 3 windows, about 3 m² less wall finish in one room, and 2 doors counted only.'''),
  (43, 0, '''Wall lengths taken from the plan are measured between inside faces, shorter than the walls really are.''',
          '''Your decision: new projects measure on centre lines; old projects keep today's rule until the manager switches them; the bill line says which rule. A copy of an old project, a restored backup and a currency-converted copy keep the old rule. In the demo apartment the switch turns 83.30 m into 88.75 m. Everyone working on a centre-line project must use 3.2.1 or newer.'''),
  (40, 0, '''A wall that closes no room (a garden wall) counts 0 m.''',
          '''Counted in centre-line projects. In old projects the bill line says how many metres are not counted.'''),
  (57, 1, '''On a phone, one slide of a finger moves a room or a wall.''',
          '''Tap to choose, then drag to move. One slide no longer moves something you have not chosen.'''),
 ]),
]

# what each line still leaves open, said in the row itself: (label, text)
NOTES = {
  8: [('Not covered', '''two cases the app cannot settle: a copy that was restored into another person's account (the app cannot see the original from there), and two copies of one project that were both restored (the app cannot tell which is the original). Such a copy can still change or switch off the original's client page. Do not edit it; delete it, or tell me. Deleting a copy does not touch the client's page.''')],
  5: [('Not yet', '''the "Not saved" list is kept on that phone only, and "Try again" sends the old entry over whatever is saved now (the list shows its time). The proper waiting list comes with 3.3.''')],
  1: [('Not tried yet', '''this part is designed from the code. If the first trial fails you get the simpler way instead: the screen is locked and shows "Saving…" until the app is free again. Nothing is lost, but on a weak signal every number is followed by a wait of up to 4 seconds and the next box must be tapped again, and on the plan every wall is followed by the same wait. I will tell you which of the two you get.'''),
      ('Not yet', '''saving itself becomes fast in 3.3. Until then a tap, or a move on the plan, made during a save must be repeated. A typed value that is still waiting is lost if the page is closed or reloaded, or if you go to another project or tab, in those seconds.''')],
  31: [('Not yet', '''a "Mark as paid" button on the certificate for the accounting manager comes in 3.3. Until then he marks a certificate paid as today, by entering the client's payment against it in the cash book.''')],
  10: [('Not yet', '''a line on a payment certificate can still differ from the same tender line by a small amount: up to half a dinar for each unit of quantity. In the demo the largest is about 820 dinars (2,111 m² of wall primer); line 1.1 differs by 40. For the same reason a trade's subtotal on the paper can differ from that trade's amount on other screens, in the demo by up to about 1,000 dinars. The totals agree. One rate for every paper is 3.3.''')],
  23: [('Not yet', '''the money of a supplier payment cannot be changed or deleted until 3.3; only its rate can.''')],
  13: [('Not yet', '''true figures need site reports that say which copy they cover (3.3).''')],
  17: [('Not yet', '''the Arabic-numerals switch for printed papers comes in 3.3. Old lines of the activity log keep the way they were written.''')],
  20: [('Not yet', '''shown in a third currency, the company total still uses each person's own Price tracker, as today. The Daily summary can still differ from the cash book by one dinar until 3.3.''')],
  30: [('Not yet', '''the phone still downloads those figures until 3.3, so someone with technical skill could still read them. The count of alerts still includes money alerts, as a number only.''')],
  16: [('Not yet', '''a few rare names are still read wrongly (for example "Bathroom lobby" as a bathroom); they are listed at the end of this paper and wait for 3.3.''')],
  35: [('Not yet', '''one small leftover for 3.3: where rooms stand 10 or 15 cm apart, a room can come out up to 0.025 m² (0.4 %) different, without a warning.''')],
  43: [('Not yet', '''in a new project a plan that was never opened in Edit is still measured between inside faces, and its bill line says so. Pressing Edit switches it, with a message showing both lengths. The same holds for a floor: its lines stay on inside faces until Edit is pressed on the floor itself. And an apartment added to a floor that is already walls is not counted on the floor's line until Edit is pressed on that floor: that is so today, and the line now says how many such apartments there are.''')],
  57: [('Not yet', '''two-finger zoom and bigger touch targets come with the 3.3 plan screen.''')],
}

RW = json.load(open(S + '/design321/roomwords.json', encoding='utf-8'))
ROWLABEL = {'hall': 'Living room: the general words for a hall, tried after the dining words',
            'guest': 'Guest room: a living room, by your answer; tried last'}
# names of the rows in the "Small rules" list (two rows give Living room, so the hall row says which it is)
SRLABEL = {'hall': 'Living room, the general hall words', 'guest': 'Guest room'}


def words(lst, sep):
    out = []
    for w0 in lst:
        new = w0.startswith('+')
        out.append('<span class="w1%s">%s</span>' % (' nw' if new else '', E(w0.lstrip('+'))))
    return sep.join(out)


MONTHS = ['کانوونی' + NB + 'دووەم', 'شوبات', 'ئازار', 'نیسان', 'ئایار', 'حوزەیران', 'تەممووز', 'ئاب', 'ئەیلوول',
          'تشرینی' + NB + 'یەکەم', 'تشرینی' + NB + 'دووەم', 'کانوونی' + NB + 'یەکەم']
DAYS = ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە']

CSS = '''
  @page { size: A4; margin: 13mm 14mm 14mm; }
  * { box-sizing: border-box; }
  body { font: 9.6pt/1.38 "Helvetica Neue", Arial, "Noto Sans Arabic", sans-serif; color: #17202b; margin: 0; }
  h1 { font-size: 18pt; margin: 0 0 2pt; letter-spacing: -.01em; }
  .sub { color: #56626f; margin: 0 0 8pt; font-size: 9.6pt; }
  .box { border: 1px solid #cfd6de; border-radius: 6px; padding: 6pt 10pt; margin: 0 0 7pt; background: #f6f8fa; font-size: 9.4pt; }
  .box b { color: #0a3f86; }
  .box.warn { background: #fff7e6; border-color: #e9cf96; } .box.warn b { color: #7a4d00; }
  .box.good { background: #eef8f0; border-color: #bfe0c7; } .box.good b { color: #0d6b2c; }
  .box p { margin: 0 0 4pt; } .box p:last-child { margin: 0; }
  .box ul, .box ol { margin: 2pt 0 0; padding-left: 14pt; } .box li { margin: 0 0 1.5pt; break-inside: avoid; }
  .box li ul { margin: 1pt 0 2pt; } .box li ul li { color: #2c3947; }
  .box ol.q > li { margin: 0 0 5pt; break-inside: auto; }
  .box .also { margin: 2pt 0 0; color: #2c3947; break-inside: avoid; }
  h2 { font-size: 11.6pt; margin: 9pt 0 3pt; padding: 2.5pt 0 2.5pt 8pt; border-left: 4px solid #0a62c9; break-after: avoid; }
  h2 small { font-weight: 400; color: #56626f; font-size: 9pt; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 8pt; text-transform: uppercase; letter-spacing: .04em; color: #56626f; font-weight: 600; padding: 0 5pt 2pt 0; border-bottom: 1.2px solid #b9c2cc; }
  td { vertical-align: top; padding: 2.8pt 6pt 2.8pt 0; border-bottom: 1px solid #e6eaef; }
  tr { break-inside: avoid; }
  thead { display: table-header-group; }
  .keep { break-inside: avoid; }
  table.pt { table-layout: fixed; }
  td.n { width: 24pt; color: #8591a0; text-align: right; font-variant-numeric: tabular-nums; }
  td.a { width: 36%; color: #56626f; }
  td.b b { font-weight: 600; }
  .sg { font-size: 7.3pt; font-weight: 700; letter-spacing: .03em; text-transform: uppercase; border-radius: 3px; padding: .5pt 3.5pt; background: #fff; color: #8a5a00; border: 1px solid #d9b25c; margin-right: 3pt; vertical-align: 1pt; }
  .sgn { color: #7a4d00; } .sgn b { font-weight: 600; }
  .rec { font-size: 7.3pt; font-weight: 700; letter-spacing: .03em; text-transform: uppercase; border-radius: 3px; padding: .5pt 3.5pt; background: #fff; color: #0d6b2c; border: 1px solid #9fd0ab; margin-left: 3pt; vertical-align: 1pt; }
  .ku { font-family: "Noto Sans Arabic", sans-serif; direction: rtl; unicode-bidi: isolate; white-space: nowrap; }
  .kud { font-family: "Noto Sans Arabic", sans-serif; direction: rtl; unicode-bidi: isolate; white-space: nowrap; text-align: left; font-size: 10.5pt; line-height: 1.6; margin: 1pt 0 0; }
  .kub { font-family: "Noto Sans Arabic", sans-serif; direction: rtl; text-align: right; font-size: 10.5pt; line-height: 1.7; margin: 2pt 0; }
  .w1 { white-space: nowrap; }
  .nw { background: #ffe9a8; border-radius: 2px; padding: 0 2pt; }
  table.rm td { padding: 2.2pt 6pt 2.2pt 0; }
  table.rm td.t { width: 17%; color: #56626f; }
  table.rm td.l { width: 27%; font-size: 8.6pt; line-height: 1.5; }
  table.rm td.w { font-family: "Noto Sans Arabic", sans-serif; direction: rtl; text-align: right; font-size: 10pt; line-height: 1.7; width: 28%; }
  ul.sr { margin: 2pt 0 4pt; padding-left: 14pt; font-size: 9pt; } ul.sr li { margin: 0 0 1.5pt; }
  .foot { margin-top: 7pt; color: #56626f; font-size: 8.8pt; }
'''

COLS = '<colgroup><col style="width:24pt"><col style="width:36%"><col></colgroup>'

# the two sentences of the first box that change once the owner has answered (owner_answers.json)
LASTCHECK = ANS.get('fourth_html') or ('Two things about that last check you should know: one of its five readers (money and papers) was stopped by the usage limit '
                                       'before the end of its list; and my last corrections have not been read by an independent reader yet. '
                                       'I will have the changed text read once more after your answers, before I ask for your approval.')
NEED = ANS.get('need_html') or ('your answers to the five questions below, and then your approval. Nothing is built before you approve, '
                                'and nothing is published until you say "publish".')

o = []
w = o.append
w('<!doctype html><html lang="en"><head><meta charset="utf-8"><title>B.A.B.Y 3.2.1 design</title><style>' + CSS + '</style></head><body>')
w('<h1>Version 3.2.1: what will be fixed</h1>')
w('<p class="sub">B.A.B.Y Engineering &middot; design for your approval &middot; %s &middot; nothing has been built or published; the app you use is still 3.2</p>' % E(ANS.get('date', '13 December 2026')))

w('''<div class="box"><p><b>What this is.</b> The first of the three releases you chose: the dangerous faults from the review list, fixed in today's look.
The numbers on the left of the tables are the line numbers of the complete list you have.
I told you "about 20 faults". After four readers went through the code for each one, <b>30 fit</b>: 15 small (up to two hours each) and 15 medium (half a day to a day each), tests included.
25 are real cures. <b>5 are stop-gaps</b>, marked in the tables: they make the fault harmless or visible now, and the real cure comes with the new engine in 3.3.</p>
<p><b>How it was checked.</b> The written design was checked three times by independent readers. The first check found 17 mistakes and gaps.
The second, on my corrections and on this paper, found about 70 further points, three of them serious.
The third, by five readers, found <b>no serious fault</b> and 70 smaller points (for example: a repair that Undo cannot really hold back, a rate that could not be corrected, and a mark on rooms that could never be removed). All are corrected in the design and in this paper.
''' + LASTCHECK + '''
Every fix has a test that must first fail on today's 3.2 and then pass. After that the whole app is tested again, in four languages, on the readable and the protected copy.</p>
<p><b>What I need from you:</b> ''' + NEED + '''</p></div>''')

if ANS.get('summary_html'):
    w('<h2>Your answers</h2>')
    w('<div class="box good">' + ANS['summary_html'] + '</div>')

if not ANS.get('hide_questions'):
    w('<h2>Five questions for you <small>the fixes themselves are listed after them</small></h2>')
    w('''<div class="box good"><ol class="q">
<li><b>All 30 in 3.2.1, or a smaller first batch?</b><ul>
<li>All 30 together <span class="rec">Recommended</span>. One round of testing and one publish. It is the largest piece of work, so it reaches you later than a smaller batch would.</li>
<li>Everything except the plan first (parts A, B and C: 23 fixes), then the 7 plan fixes as 3.2.2. Until then the plan can still merge rooms and drop doors and windows, one slide of a finger still moves a room on a phone, and new projects are not yet on centre lines; two rounds of testing and publishing.</li>
<li>Only the small ones first, the rest as 3.2.2. That is 13 of the 15 small ones: the tender lines (line 10) must wait for line 24, and garden walls (line 40) for line 43. The biggest dangers are medium (typed sizes dropped, entries thrown away, the tender showing profit, plan damage), so they would come second.</li></ul></li>
<li><b>Tender paper.</b> Once every line multiplies, the lines add up a few dinars away from the tender price (the demo: 273,152,331 against 273,152,287).<ul>
<li>One small "Rounding" row <span class="rec">Recommended</span>. The paper ends on exactly the tender price the app, Home and the certificates show. The client sees an unusual small row: about −44 dinars in the demo; in a very large bill it can reach a few thousand dinars (my estimate).</li>
<li>No Rounding row; the paper ends on the sum of its own lines. One project then has two tender prices: 273,152,331 on the paper, 273,152,287 in the app and on certificates.</li>
<li>Keep today's amounts and print a rounded rate with the note "rates are rounded". Its good side: no Rounding row, and every tender line equals the same line on the certificate to the dinar. Its bad side: on a calculator 22 of the demo's 48 lines are still off, by up to about 820 dinars (line 1.1 by 40), so the fault is only made smaller.</li></ul></li>
<li><b>Plans that 3.2 already damaged</b> (rooms merged, doors or windows that fell off their walls or were left out of the bill). A plan with no damage is never touched.<ul>
<li>Repair with a message <span class="rec">Recommended</span>. When the plan is opened in Edit, rooms get their own space and true sizes back and lost doors and windows return (what cannot be repaired is listed under "What you will notice"). That project's bill changes at that moment, to the right numbers, without asking first. Undo takes the repair back only while you stay in that project; the next time the app is loaded and that plan is opened in Edit, the repair is made again. So with this answer the repair cannot be refused for one project, for example one whose tender is already signed.</li>
<li>Mark and ask: the app only marks the plan and shows a "Repair" button. Wrong sizes stay in the bill until someone presses it; more to build and translate.</li>
<li>Leave them: only new damage is stopped. Wrong sizes already saved stay until someone redraws or retypes them.</li></ul>
<div class="also">With "Mark and ask" and with "Leave them", two parts still cannot be held back. At the next change of a wall of such a plan, doors and windows that had fallen off a wall return to it. And in a plan that has a door or window in a wall on no room's edge (in practice plans imported from Revit), the ones that were left out are added to the bill. Each comes with a message that counts them.</div></li>
<li><b>Kurdish month and day names</b>: are these spelled as you want them? I am least sure of two words: ''' + ku('تەممووز') + ' (some write ' + ku('تەمووز') + ') and ' + ku('کانوونی') + ' (some write ' + ku('کانونی') + '''). The other way is numbers only for Kurdish dates (3/12/2026).
<div class="kub">''' + '، '.join(MONTHS[:6]) + '''،</div>
<div class="kub">''' + '، '.join(MONTHS[6:]) + '''</div>
<div class="kub">''' + '، '.join(DAYS) + '''</div></li>
<li><b>"Guest room"</b> (Guest room, ''' + ku('غرفة الضيوف') + ', ' + ku('ژووری میوان') + '''): which room is it in your projects? "Detect from name" gives it that type.<ul>
<li>The room where guests sit <span class="rec">Recommended</span>: a Living room, in every language. Where an English plan means a bedroom for guests, that room gets living-room items until the person changes its type. In the projects you already have, every room named "Guest room" and typed Bedroom today gets a "Check type" mark; the person keeps the type or changes it.</li>
<li>A bedroom for guests: a Bedroom, in every language. Where an Arabic or Kurdish plan means the guests' sitting room, that room gets bedroom items until the person changes its type. No existing "Guest room" typed Bedroom is marked.</li>
<li>A bedroom in English, a sitting room in Arabic and Kurdish. The same room then gets a different type by the language its name is written in. No existing "Guest room" typed Bedroom is marked.</li></ul>
<div class="also">Whatever you answer: "Guest WC" is a bathroom, "Guest bedroom" a bedroom, and the Turkish "misafir odası" a living room. The app says which type it chose, and the person can change it.</div></li>
</ol></div>''')


def tr(row):
    ln, sg, today, after = row
    tail = ''.join(' <span class="sgn"><b>%s:</b> %s</span>' % (E(lab), E(txt)) for lab, txt in NOTES.get(ln, []))
    return '<tr><td class="n">%d</td><td class="a">%s</td><td class="b">%s%s%s</td></tr>' % (
        ln, E(today), '<span class="sg">Stop-gap</span>' if sg else '', H(after), tail)


for letter, title, rows in PARTS:
    # the heading, the column heads and the first row stay on one page
    w('<div class="keep"><h2>Part %s &middot; %s <small>%d fixes</small></h2>' % (letter, E(title), len(rows)))
    w('<table class="pt">' + COLS + '<tr><th></th><th>Today</th><th>After 3.2.1</th></tr>' + tr(rows[0]) + '</table></div>')
    w('<table class="pt">' + COLS)
    for row in rows[1:]:
        w(tr(row))
    w('</table>')

w('<h2>What you will notice in the projects you already have</h2>')
w('''<div class="box warn"><p><b>The rule I built this on:</b> no figure in an existing project changes by itself. A figure changes only where the old one was the fault, and then you are told.
On screen, the bill of quantities of a project in which nobody changes anything, and nobody opens a plan in Edit, keeps exactly the same quantities, rates, amounts and total as today; a check on the demo project proves this after every part of the work.
These are the places where something you already have will look different:</p><ul>
<li><b>Numbers and dates</b> are written one way for everyone. No amount changes. Printed papers and Excel files always carry the digits 1, 2, 3 (line 17). Old lines of the activity log keep the way they were written. By your answer, Kurdish dates change to numbers, day first (3/12/2026), on screen and on Kurdish papers.</li>
<li><b>Tender paper</b>: the lines are printed as net quantity × all-in rate. In the demo, line 1.1 prints 217.80, 41,195 and 8,762,530 today, which do not multiply (217.80 × 41,195 is 8,972,271); it will print 198.00 × 44,255 = 8,762,490. Trade subtotals are the sums of the printed lines, so a subtotal can differ from that trade's amount on other screens (in the demo by up to about 1,000 dinars). By your answer, one small "Rounding" row stands above the tender price (about −44 dinars in the demo). The tender price itself does not change. There is one more click before the download, and the breakdown is off unless you turn it on.</li>
<li><b>Excel bill</b>: the row "GRAND TOTAL" is renamed "Direct cost (materials + labour)" and new rows (contingency, overheads, profit) run down to "Tender price", so rows move. No amount changes.</li>
<li><b>WhatsApp bill message</b>: it no longer includes the direct cost line. Its trade amounts become those of the tender paper, so the two agree (in the demo 14 of the 19 trades move, by up to about 1,000 dinars). Its tender price does not change.</li>
<li><b>Project header</b>: the per-m² figure becomes "Tender price / m²" (the demo: 350,663, with "direct 297,929" under it). Today it shows 297,929 as "Cost / m²".</li>
<li><b>Cash book</b>: totals add the rounded rows, so a total can move by a few dinars: less than one dinar for each row that held a fraction (the demo: 44,219,996 becomes 44,219,995). Home shows the new figure for a project after that project is next opened.</li>
<li><b>Company total in one currency</b>: every person reads the same figure when it is shown in one of the project's own two currencies, because each project is converted at its own exchange rate. There a newer rate in your own Price tracker no longer changes this total, so your own figure can change too. A team project in lira or euro now shows its right currency on Home.</li>
<li><b>Suppliers</b>: a payment already made in dinars against a dollar invoice now settles that invoice at the rate saved with it. That saved rate was never used before, so have the accountant look at such payments once and correct a wrong rate with "Change rate"; until he does, such an invoice can show a small amount still owed or paid in advance. A payment in the other currency that was made without choosing an invoice stays as "Paid in advance" until 3.3.</li>
<li><b>Payroll</b>: past paid weeks whose attendance was changed afterwards show "Not paid yet". Nothing is paid by itself.</li>
<li><b>Over / under budget</b>, "Value of work done" on the repeated places, and the "Over budget" alert disappear while floors or apartments are repeated. The count of alerts on the bell and on Home can drop by one.</li>
<li><b>Schedule header</b>: a project 5 to 15 % behind plan (for example 30 % done where 42 % was planned is 12 behind), with no late trade, changes from orange "Behind plan" to green "On plan", and the number after the word is dropped. With a late trade it reads "1 trade late". The rule for "late" stays: more than 15 behind.</li>
<li><b>Home</b>: people without the permission stop seeing the money tiles. The same holds for the table columns, the one-currency box, the Guarantees button, the money lines of the Daily summary and the price on a project card. A tile can show part of the company ("from 2 of 3 projects"). With no signal, people who do have the permission also see no money on Home until the next load.</li>
<li><b>Room types</b>: "Check type" appears on a room that got its type from the old reading when its name now reads differently. That is two kinds of room: rooms typed by a wrong word ("Guest WC" as a bedroom), and rooms with Arabic, Kurdish or Turkish names that the old reading did not know and left as "Other". You look at each, and change the type or keep it; a kept type loses the mark. No figure changes. By your answer, existing rooms named "Guest room" and typed Bedroom are among them.</li>
<li><b>Plans that 3.2 damaged</b> (rooms merged, doors or windows lost): put right when the plan is opened in Edit, with one message naming what changed. Undo takes the repair back only while you stay in that project; the repair is made again the next time the app is loaded and that plan is opened in Edit. A room that gets back a window in a wall on its edge has that window taken off its wall finish (line 46).
<b>Not repaired:</b> a wall that 3.2 left slanted and the room sizes it changed (delete the wall and draw it again), windows that 3.2 slid along a wall, and merged rooms whose walls were moved after the damage. For those the app stops further damage and names the rooms. This is the way you chose.</li>
<li><b>Copies restored before 3.2.1</b>: a copy that still holds the original's client link loses it, with a message, when a manager of the project opens it and the original is in the same list. No figure changes. If the copy was edited, the client's page may show the copy's data until someone opens the original and presses "Update now".</li>
<li><b>Wall lengths</b>: none changes in an existing project unless the manager switches it. The "From plan" line now names its rule, and says how many metres of wall close no room, and how many apartments are not yet turned into walls, and so are not counted.</li></ul></div>''')

w('<h2>What your people must do once, by hand <small>the app cannot do these for them</small></h2>')
w('''<div class="box warn"><ol>
<li>Open Edit once on every plan that was changed in 3.2. Until then the wrong sizes and counts stay in the bill.</li>
<li>Anyone who removed a team project because of the weak-signal fault must join it again with the invite link. The app cannot bring a removed link back.</li>
<li>For each room marked "Check type": look at it. Choose the right type and fill its items again, or keep the type. The bill stays as it is until then.</li>
<li>The accountant looks once at old supplier payments that were made in the other currency (the rate saved with them was never used before 3.2.1) and corrects a wrong rate with "Change rate".</li>
<li>After the app has taken a borrowed client link off a restored copy: open the original and press "Update now". If the copy is the project you really use, make a new client link in it and send that to the client.</li>
<li>The two cases the app cannot settle (a copy restored into another person's account; two copies of one project that were both restored): do not edit such a copy and do not press "Turn off" in it. Delete it, which does not touch the client's page, and press "Update now" in the project you really use. Or tell me.</li>
<li>A wall that 3.2 left slanted: delete it and draw it again. A window that 3.2 slid along its wall: drag it back. Merged rooms whose walls were moved after the damage: put a wall between them, or join them.</li>
<li>Before a project is switched to centre lines, everyone who works on it must have 3.2.1 or newer.</li>
</ol></div>''')

w('<h2>Choices I made for you <small>tell me if any is wrong</small></h2>')
w('''<div class="box"><ol>
<li><b>Who may show the client the breakdown</b>: the people who may edit the bill (owner, project manager, engineering manager). It is asked for every document and is never remembered.</li>
<li><b>The Excel bill</b> stays an internal paper, clearly marked. It now also shows your contingency, overheads and profit (today it shows cost only), so it must not go to a client. A client version comes in 3.3.</li>
<li><b>The WhatsApp bill message</b> loses its direct cost line, because that message can go to a client, and takes its trade amounts from the tender paper, so the two texts a client can receive agree.</li>
<li><b>One way of writing numbers</b> in all four languages (273,152,287), Turkish included. Printed papers always carry the digits 1, 2, 3: money, dates, and also digits that someone typed in Arabic form.</li>
<li><b>Typing while the app saves</b> (line 1): I chose "keep what is typed and save it when the running save ends" over "lock the screen until the app is free", because with the lock every number, and every wall on the plan, is followed by a wait and a second tap. The first way is not tried yet. The lock is the fallback, and I will tell you which of the two you get.</li>
<li><b>Home never shows a person more money than the projects themselves show them.</b> A tile with nothing to show is not drawn. A project that cannot be read for lack of signal shows no price on its card, for anyone.</li>
<li><b>"Late"</b> keeps today's rule: more than 15 % behind plan.</li>
<li><b>Room types</b>: rooms are only marked, and a type you keep loses its mark. The app never changes a priced room by itself. A maid's room is read as a bedroom (the old rule made it a store), so your existing maid's rooms typed Store get the mark.</li>
<li><b>A full phone</b>: the app deletes the copies of site data the phone keeps for reading without a signal, with a message, to keep unsent entries. Until that phone next loads with a signal, it cannot show site data without one.</li>
<li><b>A team project you can no longer open</b>: the app offers to remove it only when the server clearly answers that the project was deleted, or that your access was taken away. In every other case it says "No connection" and keeps the project.</li>
<li><b>Certificates already issued are not moved.</b> That is why a tender line and the same line on a certificate can differ a little until 3.3 (line 10).</li>
<li><b>New projects, plans never opened in Edit</b>: they stay on inside faces and say so, until Edit is pressed (see line 43). I did not let the app convert them silently, because the bill would then rest on a conversion nobody has looked at.</li>
<li><b>Garden walls</b> (walls that close no room) are counted only where walls are measured on centre lines. In old projects the line only says how many metres are left out. The other way would raise the lengths in projects you already have.</li>
<li><b>Restored copies</b>: a copy made before 3.2.1 loses the client link it borrowed from the original (line 8). This changes no figure, so I no longer ask it as a question. If you would rather have the app only mark such a copy and ask, tell me.</li>
<li><b>Revit doors and windows that were left out</b> (line 46): one in a wall on the edge of its room is taken off that room's wall finish; one that stands inside a room is counted only.</li>
<li><b>A supplier payment's rate can be corrected</b> ("Change rate") by the people who may pay suppliers, and the change is written in the activity log. The money itself cannot be changed until 3.3.</li>
<li><b>Kurdish dates in numbers</b> (your answer): the payroll week table then shows its day columns as 28/11, 29/11 and so on, without the day's name, and a Kurdish paper carries 3/12/2026 where English, Arabic and Turkish papers write the month as a word. If you want the day's name back in that one table, tell me.</li>
<li><b>Guides</b>: a short "What changed in 3.2.1" sheet in English, Arabic and Kurdish, and corrections where a guide names a button that no longer exists. All guide pictures are retaken in 3.3, when the look changes anyway.</li>
</ol></div>''')

w('<h2>What is not in 3.2.1</h2>')
w('''<div class="box"><p>The new look (Model Space) and the styles; the engine work (fast saving, two people in one project, data split by permission); the Revit import rework; the other 75 lines of the list. These are 3.3 and 3.4.
<b>Your Revit file is not needed for 3.2.1</b>; I will remind you when the 3.3 Revit work is designed.
Three small faults found while checking also wait for 3.3: an imported wage payment dated on a Saturday shows that whole week as paid; a room made with the Room tool gets the doors and windows of its walls into the bill only at the next save of that plan; and, rarely, a plan that 3.2 turned into walls with a room's typed doors and windows only partly placed counts the placed ones twice at its first wall save.
Also 3.3: a "Mark as paid" button for the accounting manager, and changing or deleting the money of a supplier payment.</p>
<p><b>What I cannot prove yet.</b> On my test copy, because it depends on the real server: how the server answers when a team invite link has been reset (line 3), whether the published page already blocks one kind of attack (line 32), and whether the server lets a team member change the rate of a supplier payment (line 23). The fixes are chosen to be safe either way; if the server refuses the rate change, the app says so and the rate stays.
Not tried at all yet: keeping a typed box alive during a save (line 1; it has a fallback).
Worked out from the saved demo tender, not from a built fix: the figures of line 10 and of the tender paper (820, 40, 1,000, and the Rounding row of about −44).</p></div>''')

w('<h2>Room names to read when you have a moment <small>not urgent, for line 16</small></h2>')
w('''<div class="box"><p><b>How the app will read a room's name.</b> "Detect from name" looks for the words below inside the name and chooses the type.
Only these words are read: a misspelling or a plural is read when it is in the table (several are), not otherwise.
It tries the types from the top of this table downwards and takes the first word it finds, so a name with two words gets the upper type: "Master bathroom" is a bathroom, not a bedroom.
Two pairs are settled before that: a store word with a kitchen or staircase word is a store ("Kitchen store"), and a balcony word with a kitchen word is a balcony.</p>
<p>A name with a joining word is read by its first part: "Master bedroom with bathroom" is a bedroom.
After a "with" word (with, w/, ile, ''' + ku('مع') + ', ' + ku('لەگەڵ') + ', ' + ku('بە') + ''') the rest is never read, so "Room with bathroom" stays a plain room.
After an "and" word or a sign (and, ve, ''' + ku('و') + ''', +, &amp;, /, a comma, a bracket, a dash with spaces) the rest is read only when the first part names no room of its own.
A Turkish word that ends in -li or -lu and is built on a room word is skipped: "Banyolu yatak odası" is a bedroom.
The general words for a hall (''' + ku('صالة') + ', ' + ku('هۆڵ') + ', salon) are tried after the dining words, so ' + ku('صالة طعام') + ''' is a dining room; together with a word like meeting, prayer or sport they give no type, because such a hall is not a living room.
Letters that look alike are treated as the same (''' + ku('ي ى ێ ی') + ' &middot; ' + ku('ك ک') + ' &middot; ' + ku('ة ە ه ھ') + ' &middot; ' + ku('أ إ آ ا') + ' &middot; ' + ku('ۆ ؤ و') + ' &middot; ' + ku('ڵ ل') + ' &middot; ' + ku('ڕ ر') + '''; two ''' + ku('و') + ''' in a row as one),
so a name typed on an Arabic keyboard, or without the Kurdish letters, is read the same.</p>
<p><b>What I ask of you.</b> The app says which type it chose when a room is added, but nobody is told when a word is missing: the room simply gets no type, or the wrong one.
So please tell me any word that is wrong, and any word your people use that is missing. Words marked <span class="nw">like this</span> were added after the second or the third check and nobody has confirmed them yet; they need your eye the most.
English and Turkish words are matched from the beginning of a word, so "kitch" also reads "Kitchen" and "Kitchenette".
The Turkish words are ordinary dictionary words and have not been read by a Turkish speaker; if someone on your team reads Turkish, I will send them the list.</p>
<table class="rm"><thead><tr><th>Type</th><th>English and Turkish</th><th style="text-align:right">Arabic</th><th style="text-align:right">Kurdish</th></tr></thead><tbody>''')
for r in RW['rows']:
    w('<tr><td class="t">%s</td><td class="l">%s</td><td class="w">%s</td><td class="w">%s</td></tr>' % (
        E(ROWLABEL.get(r['key'], r['label'])), words(r['latin'], ', '), words(r['arabic'], '، '), words(r['kurdish'], '، ')))
w('</tbody></table>')
w('<p style="margin-top:5pt"><b>Small rules, row by row.</b></p><ul class="sr">')
for r in RW['rows']:
    if r.get('note'):
        w('<li><b>%s:</b> %s</li>' % (E(SRLABEL.get(r['key'], r['label'])), bidi(r['note'])))
w('</ul>')
w('<p><b>Words that stop a hall from being a living room:</b> ' + ', '.join(E(x) for x in RW['stop']['latin']) + '; and in Arabic and Kurdish:</p>'
  '<div class="kub">' + '، '.join(E(x) for x in RW['stop']['arabic']) + '</div>'
  '<div class="kub">' + '، '.join(E(x) for x in RW['stop']['kurdish']) + '</div>')
w('''<p><b>How well it reads, said honestly.</b> The second and the third check each tried 215 new names. The rule now reads 213 of each 215 right; but words were added for those very names after they were tried, so on a fresh list it would score lower.
<b>Names still read wrongly</b>, which wait for 3.3: "Bathroom lobby" and "WC lobby" (read as a bathroom), "Retail store" (a store), "Terrace kitchen" (a balcony), "Study hall" (a living room) and "BR-2" (no type).</p></div>''')

w('<p class="foot">The full design, with the cause, the exact fix, the proving test and the risk of each of the 30, is a separate technical document (about 1,900 lines). Ask and I will send it.</p>')
w('</body></html>')

open(S + '/design321/summary.html', 'w', encoding='utf-8').write('\n'.join(o))
print('summary.html written', sum(len(r) for _, _, r in PARTS), 'rows;', sum(len(v) for v in NOTES.values()), 'notes;', len(RW['rows']), 'room rows')
