#!/usr/bin/env python3
# Applies the SECOND check's findings (design321/recheck/result.json) to mkdesign.py.
# Same pattern as patch1-3: every anchor must occur exactly once; nothing is written unless all of them match.
import shutil
S = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321'
p = S + '/mkdesign.py'
s = open(p).read()
shutil.copy(p, S + '/mkdesign.before-recheck.py')

def rep(old, new):
    global s
    n = s.count(old)
    assert n == 1, 'expected 1, found %d: %s' % (n, old[:90])
    s = s.replace(old, new)

def repline(prefix, new):
    """replace the one whole line that starts with prefix"""
    global s
    lines = s.split('\n')
    hits = [i for i, l in enumerate(lines) if l.startswith(prefix)]
    assert len(hits) == 1, 'expected 1 line, found %d: %s' % (len(hits), prefix[:90])
    lines[hits[0]] = new
    s = '\n'.join(lines)

def addto(old_tail, extra):
    """append text right after a unique piece of text"""
    rep(old_tail, old_tail + extra)

# ---------- header, anti-goal, version ----------
rep('Written 6 December 2026, checked and corrected 13 December 2026',
    'Written 6 December 2026; checked twice by independent readers and corrected, 13 December 2026')
rep('''Five lines are stop-gaps; each is called that here, in "What's new" and to the owner.''',
    '''Five lines are stop-gaps; each is called that here and to the owner. "What's new" says so for lines 1, 30 and 57 and states the limit for lines 5 and 13.''')
addto('''stored `ver` values are only printed through `verLabel`. (My call; checked in the code by the second reader.)''',
      ''' The rewritten `verLabel` must still print 30 as "3.0" and 29 as "2.9": the older list in `t9d_version.js` checks them.''')

# ---------- decisions 3, 5, 6, 8 ----------
addto('''and ending on the tender price. A client version of the Excel bill waits for 3.3.''',
      ''' The new rows show contingency, overheads and profit, which the file did not hold before (3.2 shows cost only), so the owner is told plainly that this file must not go to a client.''')
rep('''If keeping the typed box alive proves unreliable in the first trial, the fallback is the visible lock alone.''',
    '''This part is designed from the code and not yet tried; section 12, step 2 tries it first. If keeping the typed box alive proves unreliable in that trial, the fallback is the visible lock alone: nothing is lost, but on a weak signal every number is followed by a wait of up to 4 seconds and the next box must be tapped again. The owner is told which of the two was built.''')
addto('''the app deletes its offline *reading* copies, with a message, to keep the person's unsent entries.''',
      ''' Until that phone next loads with a signal it cannot show site data without one. If the phone is still full after that, a lasting message says the last changes are kept only while the page stays open.''')
addto('''With the Arabic-numerals switch on: ٢٧٣٬١٥٢٬٢٨٧ and ١٩٤٫٧.''',
      ''' Printed papers and Excel labels always carry Latin digits (1, 2, 3), also with that switch on: money on papers was never passed through the switch, and a phone set to Arabic printed Arabic-Indic digits on them by accident. The switch for papers is 3.3.''')

# ---------- decision 14 (N1, N2, N3) ----------
repline('14. **Damage 3.2 already did to plans**',
'''14. **Damage 3.2 already did to plans** (lines 35, 39, 46). One function, `wlRepair(scope)`: (a) tidies overlapping walls when that gives every room its own space again (35); (b) puts doors and windows whose place lies beyond their wall back on the wall that holds their point (39); (c) rebuilds the rooms' door and window lists with the line-46 rule. One `wlWrite` and one message, the "Repair message" of section 11, which replaces the readers' separate messages for lines 35 and 39. **When it runs:** once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there: Edit pressed (`ACT.plEdit` wrapper, `features30.js:75`); another floor, apartment or room chosen while Edit is on (`ACT.select`, `actions.js:759`, does not leave Edit mode, and a room of another apartment changes the plan too, `features27.js:43-48`); the project opened again or reloaded while Edit was left on (`openProject`, `actions.js:63-77`, and `reloadKeep`, `features4.js:89-98`, clear neither `plOn` nor `plEdit`); a copy or a delete that selects another plan (`actions.js:163`, `:193`, `:203`). It is built as one check at the place where the plan panel is drawn in Edit mode (`renderPanel`, `features27.js:93`), for people who may edit the plan, not as separate call sites; the plan is noted as checked before the repair runs, so the redraw that follows the repair's own save does not start it again. The site app is not a path (`features27.js:311` sets Edit off). What it cannot repair is listed in section 9. Undo takes the repair back, but every later save of that plan's walls keeps openings on walls and rebuilds the rooms' lists again, so the message ends "Undo brings the plan back as it was until its walls are next changed." **The net,** for any save that reaches a plan without that moment. The rooms' lists are rebuilt in two places only: after every save that goes through the `wlWrite` wrapper (`features30.js:239`, which runs `wlSyncOpenings`), and at a Revit import (`features31.js:91`), which builds new lists and needs no net. The saves that write a plan directly (`wlConvert`, `features30.js:49-58`; the two dimension saves, `:139` and `:208`; the wall type, `:353-355`) do not rebuild them. In the wrapper, before and after the save, the app notes which of the plan's own doors and windows are in a room's list as that room's own: an entry carrying the opening's `wl` id and no side "other" (typed entries and the neighbour's copy of a shared door are not looked at; `features30.js:224-227`). n = the openings that were on the plan before the save, were in no room's list then, and are in one after it. When n is above 0 it shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." A door added to a wall between two rooms was not on the plan before the save, so an ordinary edit shows nothing; `wlRepair` takes the same count for its own message and silences the net for its own save. (This is the recommended answer to question 3 in section 16. If he chooses "mark and ask" or "leave them", (a) and (b) become a marked warning with a "Repair" button, or are left out; the net for (c) stays in both cases, because line 46's rule cannot be held back from later saves, and the question itself tells him so.)''')

# ---------- decision 17 (N6) ----------
addto('''On floors with apartments the two leaves of a wall between apartments stay measured where they face each other and are subtracted from the centre-line outside total, as the reader proposes.''',
      ''' **The scope of the bill line decides.** A floor-level or building-level line follows the floor's plan (`features29.js:21`): a floor that is not walls yet is measured between inside faces even where apartments on it are already walls, and its line says so. Pressing Edit on a floor turns the floor and all its apartments into walls (`features30.js:319-333`); the conversion message then gives the floor's total before and after. `plPlanLength` is `features29.js:20-26`; for these texts it also reports how many scopes went each way.''')

# ---------- decision 20 (O28) ----------
addto('''numbers only was not chosen. The spelling of the 19 words is question 4.''',
      ''' Two spellings are in doubt and are put to him by name: تەممووز (also written تەمووز) and کانوونی (also written کانونی).''')

# ---------- decision 21 (N9, O8) ----------
rep('''a failure that is clearly "no permission" is tried once more when the card is tapped;''',
    '''a failure that is clearly "no permission" (the error matches the word list `netErr` already uses, `features13.js:14`; the catch at `features3.js:648` throws the error away today, so it must first look at it) is tried once more when the card is tapped;''')
addto('''Every other failure is "No connection", with no Remove.''',
      ''' Remove is therefore offered in two cases only: the server answers that the project is gone (a read that succeeds and finds nothing, the reader's fix), or that access was taken away.''')

# ---------- decision 22 (N5) ----------
rep('''The "Saving…" sign is therefore driven by database writes in flight (counted in the outermost database wrapper) and shown after 0.4 s of them. A tap refused while writes are in flight gets "Still saving - try again in a moment."''',
    '''The "Saving…" sign is therefore driven by saving, not by `busy`. A save is in flight from the first database write of the running action until that action ends; the gaps between its writes count (reads are not wrapped, so a plain count of writes would fall to zero between two writes of one save). The sign shows when that has lasted 0.4 s. Writes are seen in `wrapDb` (`features4.js:79-88`: set, update and delete at `:82`, add at `:84`), the outermost database wrapper; the offline queue's own sending (`features13.js:46-51`) is not counted. A tap refused while a save is in flight gets "Still saving - try again in a moment."''')

# ---------- decision 23 (N7) ----------
addto('''with "The screen now shows what is saved.", so a refused value does not stay on the screen as if it were saved.''',
      ''' The reload waits until no action is running and no form window is open, so nothing being typed is lost (a flush is started by a timer or by the signal coming back, `features13.js:52`, not by a tap). An entry belongs to the open project when its path starts with that project's root. In the site app the reload is `openWorker` (`features3.js:565`), whose path the reader did not read to the end; it is read before line 6 is written (section 15).''')

# ---------- decision 24 (O11) ----------
rep('''by a few dinars, at most a few hundred (demo line 1.1: 8,762,490 on the paper, 8,762,530 on IPC 1), because certificates keep the unrounded amounts and issued certificates must not move. The totals agree.''',
    '''by up to half a dinar for each unit of quantity, because the paper multiplies by a rate rounded to the whole dinar while certificates keep the unrounded amounts, and issued certificates must not move. In the demo the largest difference is about 820 dinars (line 5.1, wall primer: 2,111.52 m² × 1,515 = 3,198,953 on the paper against 3,199,771 on the certificate); line 4.1 differs by 369 and line 1.1 by 40 (8,762,490 against 8,762,530). These figures are worked out from the saved 3.2 tender (`audit33/office/tender_s8.html`) with this rule, not from a built fix. For the same reason the "Rounding" row, 44 dinars in the demo, can reach a few thousand dinars in a very large bill (my estimate: the line differences partly cancel). The totals agree.''')

# ---------- new decisions 27, 28 ----------
addto('''Tried on the reader's 69 names: none of them changes (`design321/recheck/rt2.js`). The complete word lists are in section 11 and go to the owner to read.''',
'''
27. **The room-name rule after the second check** (line 16). The second check tried 215 further names on the rule of decision 26: 110 right, 44 a wrong type, 61 no type. The rule is therefore extended; it stays one pure function with a table test. The reference is `design321/final/roomrule.js`, its 142-row table `design321/final/roomtable.js`; the full rule and word lists are in section 11. (a) **Fold** the name and the word lists the same way before matching, so that a name typed in capitals, without the Turkish letters, on a Kurdish or an Arabic keyboard, or without the Kurdish letters is read the same. (b) **Joining word**: when the name holds one (with, and, +, &, /, ve, ile, مع, و, لەگەڵ) the part before it is tried first, so "Master bedroom with bathroom" is a bedroom. (c) **Three pair rows** come first: a store word and a staircase word = store; a store word and a kitchen word = store; a balcony word and a kitchen word = balcony. (d) **The general living words** (salon, saloon, hall, family, صالة, صالون, هول / هۆڵ, ساڵۆن) give no type when the name also holds a stop word (meeting, prayer, sport and the like): a meeting hall is not a living room. (e) **Word edges**: ممر is not read in ممرض…, ژووری کار not in ژووری کارە…, حمام not in حمام سباحة, "stor" not in "storey"; "nursery" replaces "nurs"; "duş", "hol", "hall", "wic" and "work" count only as whole words; هول only at the start of a word. (f) **Words added**: marked in section 11; `kiler` stays in Kitchen only. Result on the 215 names: 209 right, 6 a wrong type, none left without a type that should have one. The six are left for 3.3: "Bathroom lobby" and "WC lobby" (read as bathroom), "Guest parking" (living room), "Cook's room" (kitchen), "Su deposu" (store), "ردهة المرضى" (corridor). Of the reader's 69 names two change, both on purpose (decision 28).
28. **Maid's room and guest room** (line 16). "Maid" moves from Store to Bedroom, with خادمة and کارەکەر (my call: it is a small bedroom; the 3.2 rule and the reader had it as a store). A plain guest room (guest, misafir, ضيوف, میوان) is its own row, tried last, and its type is the owner's answer to question 5; this document is written for "the room where guests sit" (Living room). Whatever he answers, "Guest WC" is a bathroom, "Guest bedroom" a bedroom and the Turkish "misafir odası" a living room. The reader's unit row 'Guest room' -> bedroom therefore becomes 'Guest room' -> living, or stays, by his answer.''')

# ---------- section 7 corrections paragraph (N11) ----------
addto('''`loadProjects` is edited four times (section 8, item 1).''',
      ''' The `ACT.plEdit` wrapper is at `features30.js:75` wherever these lists and the sections of lines 35 and 39 say 73.''')

# ---------- section 8 items 9, 14, 15, 17 ----------
repline('9. **Plan: one repair function**',
'''9. **Plan: one repair function** (`wlRepair`, decision 14) serves lines 35, 39 and 46: one write, one message. It runs once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there, and is built as one check where the plan panel is drawn in Edit mode, not as call sites. It is built after line 46.''')
repline('14. **Plan pointer handlers**',
'''14. **Plan pointer handlers** (`plBind`, `features27.js:205-247`: pointer down at `:212-220`, up and cancel at `:232-246`; `wlDown`, `features30.js:142-146`, and `wlUp`, `:151-163`, both wrapped again later in the file, `wlDown` at `:262` and `:335`, `wlUp` at `:265` and `:339`) are edited by line 1 (part A) and by line 57 (part D). Line 57 is written on top of line 1's version. Rule: while a save runs a finger may still pan and tap-select (nothing is written); only a move is refused, with the words of decision 22. `p9_touch` gains that case, and `s6_typing` is rerun after line 57.''')
addto('''`s5_queue` (a) also asserts that the name box and the tree read "Living room" after the refusal.''',
      ''' It also gains: a form window that is open when the flush ends keeps its typed text, and the reload comes after the window is closed.''')
rep('''the scripts that click `[data-act=tender]` and expect a file at once (`test5`, `test23`, `test23c`; item 6). No existing''',
    '''the scripts that click `[data-act=tender]` and expect a file at once (`test5`, `test23`, `test23c`; also `all.js`, `audit33/office/arith.js`, `audit33/office/walk5.js`, `audit33/lang/cap.js` and the guide scripts `guide/s1c.js` and `guide/ml/s1c.js`, for those that are rerun; item 6); the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`), which gains a way to refuse one path with an error whose message holds "permission" (line 3, decision 21): it has none today. No existing''')

# ---------- section 9 ----------
rep('''A line can differ from the same line on a payment certificate by a few dinars, at most a few hundred (decision 24).''',
    '''A line can differ from the same line on a payment certificate by up to half a dinar for each unit of quantity (in the demo at most about 820 dinars; decision 24).''')
rep('''Home shows the new cash figure for a project only after that project is next opened | "What's new" |''',
    '''Home shows the new cash figure for a project only after that project is next opened. The Daily summary's money line still adds the raw amounts and can differ from the cash book by one dinar until 3.3 | "What's new" |''')
rep('''Each project converted at its own rate: the accountant's figure becomes the owner's.''',
    '''Each project converted at its own rate: every person reads the same figure. A newer rate in the viewer's own Price tracker no longer moves this total, so the owner's own figure can change too.''')
repline('| Plans damaged by 3.2 | 35, 39, 46 |',
'''| Plans damaged by 3.2 | 35, 39, 46 | Room sizes, door and window counts and their deductions return to what the drawing shows when the plan is drawn in Edit mode, with nothing edited (decision 14); a plan that holds a door or window in a wall bounding no room (in practice plans imported from Revit) also at any later save of its walls. The wall finish of a room that receives such a door or window goes down by its area. **Not repaired:** a wall that 3.2 left slanted and the room sizes it changed (delete the wall and draw it again); windows that 3.2 slid along a wall; merged rooms whose walls were moved after the damage (for those the app stops further damage and names the rooms) | One message naming the rooms and counts; Undo until the walls are next changed |''')
repline('| Wall lengths, new projects | 43, 40 |',
'''| Wall lengths, new projects | 43, 40 | Centre lines once a plan has been opened in Edit (decision 17); walls closing no room counted | The bill line names the rule; the message at conversion |
| A floor that is not walls yet, in a centre-line project | 43 | Its floor-level and building-level lines stay on inside faces, even where apartments on it are already walls, until Edit is pressed on the floor (decision 17) | The line text; the conversion message with the floor's total before and after |''')
rep('''**The on-screen bill of quantities of an existing project that nobody edits keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Only the wording of "From plan" lines gains the rule's name, and the papers print the bill differently (rows above).''',
    '''**The on-screen bill of quantities of an existing project in which nobody changes anything and nobody opens a plan in Edit keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Only the wording of "From plan" lines changes (the rule's name and the metres of wall that close no room), and the papers print the bill differently (rows above).''')
addto('''are recorded on 3.2 before any change and compared after every part.''',
'''

**What people must do once, by hand** (the app cannot do these for them; the owner is told in his summary): (1) open Edit once on every plan that was changed in 3.2; until then the wrong sizes and counts stay in the bill; (2) anyone who removed a team project because of the weak-signal fault joins it again with the invite link (the app cannot bring a removed link back); (3) for each room marked "Check type", choose the right type and fill its items again; the bill stays as it is until then; (4) the accountant looks once at old supplier payments made in the other currency: the rate saved with them was never used before 3.2.1 (line 23).''')

# ---------- section 11: room rule block ----------
rep('''**Room-name words for "Detect from name"** (line 16; pending the owner's reading). A name is tried against the types in this order and the first hit wins: bathroom, kitchen, staircase, balcony, corridor, store, living room (all its words except the four hall words), dining room, living room (the hall words: salon, hall, صالة, هۆڵ; decision 26), office, bedroom; no hit = Other. Words in Latin letters (English and Turkish) must begin a word of the name; Arabic and Kurdish words are matched anywhere in the name.

@@ROOMWORDS@@''',
'''**Room-name rule for "Detect from name"** (line 16; decisions 26 to 28; the word lists wait for the owner's reading). The reference is `design321/final/roomrule.js` with its 142-row table `design321/final/roomtable.js`; the app's copy is one pure function in `rules_core.js` with that table as its unit test.

1. **Fold** the name and every listed word the same way: small letters, with İ, I and ı as i; ş, ç, ğ, ü, ö as s, c, g, u, o; ي, ى and ێ as ی; ك as ک; ة and ە as ه; أ, إ, آ as ا; ۆ as و; ڵ as ل; ڕ as ر; the lengthening line (ـ), the hidden joiners and the small marks dropped. One spelling per word is then enough.
2. **Joining word**: when the name holds one (@@JOIN@@; a word needs a space on each side, a sign does not), the part before it is tried first; if that gives no type, the whole name is tried.
3. **Pair rows**, tried before everything else: a store word and a staircase word = store; a store word and a kitchen word = store; a balcony word and a kitchen word = balcony.
4. **The rows below, from the top; the first hit wins**; no hit = Other. Words in Latin letters must begin a word of the name; Arabic and Kurdish words are matched anywhere in the name, except where a note says otherwise. **Bold** = added after the second check.

@@ROOMWORDS@@

**Stop words** for the general living words (a hall for one of these uses gets no type): @@STOPWORDS@@''')

# ---------- section 11: What's new ----------
rep('''1. What you type while the app is saving is now kept and saved. A tap during a save is answered with "Still saving" instead of silence. (A first step; saving itself becomes fast in 3.3.)''',
    '''1. What you type while the app is saving is now kept and saved, as long as the page stays open. A tap during a save is answered with "Still saving" instead of silence. (A first step; saving itself becomes fast in 3.3.) [If the fallback of decision 5 is built, this line reads: While the app is saving, the screen waits and shows "Saving…"; nothing you typed is lost. (A first step; saving itself becomes fast in 3.3.)]''')
addto('''The Excel bill is marked "Internal cost bill" and ends on the tender price.''',
      ''' The WhatsApp bill summary no longer shows the direct cost.''')
rep('''New projects measure walls on centre lines.''',
    '''New projects measure walls on centre lines once a plan has been opened in Edit; until then its bill line says "inside faces".''')
addto('''10. On a phone: tap to choose, then drag to move. One slide no longer moves something you have not chosen.''',
      ''' (A first step; moving and zooming the plan with two fingers come in 3.3.)''')
addto('''11. Schedule: work that is late is called "Late" everywhere, and the header follows its rows.''',
      ''' A project less than 15 points behind with no late work now reads "On plan".''')

# ---------- section 11: repair message (N3) ----------
addto('''reads "… version 3.2.1 or newer."''',
'''

**Repair message** (decision 14). One toast; each sentence appears only when its count is above 0, and "The bill counts them now." when b or c is: "This plan was repaired. These rooms have their own space again: {room names}. {b} doors or windows were put back on their walls. {c} doors or windows that belonged to no room were added to their rooms. The bill counts them now. {d} doors or windows belong to no room and are not in the bill. Undo brings the plan back as it was until its walls are next changed." It replaces two of the readers' texts: "The walls of this plan were repaired. These rooms have their own space again: {room names}." (line 35) and "{n} doors or windows were put back on their walls. The bill counts them again." (line 39). The reader's text "{n} doors or windows belong to no room and are not in the bill." (line 46) stays: it is the sentence of the import result, and the fourth sentence here. The other texts of lines 35 and 39 stay as they are.''')

# ---------- section 15 ----------
addto('''and the unwalled plans of line 43 are decision 17.''',
'''

**The second check** (13 December 2026: one reader for whether the corrections landed, one for the owner's summary) is saved in `design321/recheck/result.json`. Its findings are worked into decisions 3, 5, 6, 8, 14, 17 and 20 to 24, the new decisions 27 and 28, section 8 (items 9, 14, 15, 17), section 9, section 11 and the corrections at the top of lines 1, 3, 5, 10, 16, 17, 20, 23, 25, 30, 35, 39, 43 and 46.''')

# ---------- FIXNOTE: second-check block (replaces or adds notes) ----------
rep('''
by = {}
''', r"""
# ---- second check (13 Dec 2026): these replace the notes above for the same line, or add one ----
FIXNOTE.update({
    3: '''Decision 21 replaces the open point under Risk. Remove is offered in two cases only: a read that succeeds and finds nothing (the project really is gone, as the fix below says), and a clear "no permission" answer, which is tried once more on tap and then offers Remove with its own wording and a "No access" chip. Every other failure is "No connection" with no Remove. "Clearly no permission" means the error matches the word list `netErr` already uses (`features13.js:14`); the catch at `features3.js:648` throws the error away today and must first look at it. `s2_offline_team` gains that case; for it the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`) first gains a way to refuse one path with an error whose message holds "permission": it has none today (section 8, item 17).''',
    5: '''Decision 23: after a flush that moves entries to "Not saved", the open project is reloaded once (line 6's `reloadKeep`), because `netFlush` (`features13.js:46-51`) has no reload of its own and the refused value would otherwise stay on the screen. The reload waits until no action is running and no form window is open; an entry belongs to the open project when its path starts with that project's root. `s5_queue` (a) also looks at the screen, and gains: a form window open when the flush ends keeps its typed text. Said to the owner as limits of this stop-gap: the "Not saved" list is kept on that phone only; "Try again" sends the old entry over whatever is saved now (the list shows its time); and when the phone is still full after the reading copies are deleted, the last changes are kept only while the page stays open.''',
    1: '''Decision 22: `guard` is busy for as long as a form window is open and during exports and the AI check, so the "Saving…" sign and the words "Still saving" follow a save in flight, not `busy`: from the first database write of the running action (seen in `wrapDb`, `features4.js:79-88`) until that action ends, the gaps between its writes included. Other refusals say "Still working". `s6_typing` therefore expects the sign 0.4 s after the first write of a save, and "Still saving" for a tap anywhere inside that save, also between two of its writes. Plan gestures: section 8, item 14 (a finger may still pan and tap-select during a save; only a move is refused). Decision 5: the "kept and applied" part is designed, not tried; the trial in section 12, step 2 decides between it and the visible lock, and the owner is told which of the two he gets.''',
    10: '''Decision 24 states the leftover against payment certificates: up to half a dinar for each unit of quantity, in the demo at most about 820 dinars (line 5.1), not "a few dinars". Question 2 (the Rounding row) is open with the owner and this section is written for the recommended answer. A line priced in two currencies prints two rates and two amounts, and each must multiply on its own.''',
    16: '''(1) Decisions 26 to 28 and section 11 replace the test order and the word lists given below: the name is folded; a joining word is honoured; three pair rows come first; the general living words come after the dining words and are stopped by a stop word; "guest room" is its own last row (the owner's answer to question 5; written here for Living room). The reference is `design321/final/roomrule.js`. (2) The unit test is the 142-row table in `design321/final/roomtable.js`. It holds the table below with two rows changed on purpose: 'Guest room' -> living (by his answer) and 'Maid room' -> bedroom. Tried on the second check's 215 further names: 209 right, where the rule below with decision 26 alone gave 110. Known misses, left for 3.3: 'Bathroom lobby' and 'WC lobby' (read as bathroom), 'Guest parking' (living), "Cook's room" (kitchen), 'Su deposu' (store), 'ردهة المرضى' (corridor). (3) The word lists are printed in section 11 and shown to the owner to read (Arabic and Kurdish in his summary, the new words marked). Build with them as they stand and correct any word he changes. (4) Today's rule knows four Arabic words (غرفة نوم, مطبخ, حمام, درج; `catalog.js:535-551`) and no Kurdish or Turkish ones. (5) The app says which type it chose when a room is added, but nobody is told when a word is missing: the room simply gets no type.''',
    17: '''Decision 8, from point (2) of the Risk paragraph below: printed papers and Excel labels always carry Latin digits, also with the Arabic-numerals switch on. The owner is told; the switch for papers is 3.3.''',
    20: '''`r7_money_agree` finds the cash tile by position, not by the label "Profit so far" (section 8, item 3). Home shows the new cash figure for a project only after that project is next opened (section 9). The Daily summary's money line still adds raw amounts and can differ from the cash book by one dinar until 3.3. A newer rate in the viewer's own Price tracker no longer moves the one-currency total, so the owner's own figure can change too. The owner is told all three.''',
    23: '''(1) "Delete and enter again", offered below for an old dinar payment made without choosing an invoice, is not possible: a supplier payment can only be added (`features25.js:83`; its table has no edit or delete, `:69`); editing and deleting are 3.3. Such a payment stays as "Paid in advance" until then. (2) For the same reason the "Settles" line must be read before saving: a wrong rate cannot be corrected afterwards in 3.2.1. (3) The rate saved with old payments was never used before this fix, so some may hold a careless figure; the accountant should look at them once (section 9). The owner is told all three.''',
    25: '''Line 20 is built before this line and changes the figure by one dinar: read 44,219,995 wherever this section says 44,219,996 (section 8, item 4).''',
    30: '''Decision 7 adds the project card: its total and per-m² figure are drawn only when the viewer holds "prices" for that project, read by the same `loadProjects` edit. Alert counts on Home stay as bare numbers until 3.3. The Buyer job holds "prices" (`features10.js`, `JOBS.buyer`), so a buyer keeps the tender price on each card; the owner is told.''',
    35: '''The repair of plans 3.2 already converted is `wlRepair` (decision 14). It runs the first time the plan is drawn in Edit mode, whatever led there. The `ACT.plEdit` wrapper is at `features30.js:75` where this section says 73. The message "The walls of this plan were repaired. …" in the list below is replaced by the one repair message of section 11. Not repaired, and said to the owner: a wall 3.2 left slanted, and merged rooms whose walls were moved after the damage. One small leftover stays for 3.3 (point 2 under Risk): where rooms stand 10 or 15 cm apart a room can come out up to 0.025 m² (0.4 %) different, without a warning.''',
    39: '''The one-time repair below is part (b) of `wlRepair` (decision 14); the `ACT.plEdit` wrapper is at `features30.js:75`, not 73. The message "{n} doors or windows were put back on their walls. The bill counts them again." in the list below is replaced by the one repair message of section 11; the other two texts stay.''',
    46: '''Decision 14 covers projects imported with 3.2, which this section left to "the next save". The rooms' lists are rebuilt after every save that passes the `wlWrite` wrapper (`features30.js:239`), so the new rule would otherwise add openings to the bill silently. So: `wlRepair` part (c) rebuilds the lists the first time the plan is drawn in Edit mode, inside the one repair message (section 11); and the net in the wrapper shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.", where n counts the openings that were on the plan before the save, were in no room's list as that room's own (an entry with their `wl` id and without side "other") and are in one after it. A door added to a shared wall is not counted, because it was not on the plan before; ordinary edits show nothing. The rule is not tied to Revit: a hand-drawn plan with a door in a wall that bounds no room changes the same way. The wall finish of a room that receives such an opening goes down by its area (Risk, below). Added to `w_rev05_import.js`: with the lists as 3.2 saved them (22 / 20), press Edit on L1: message, 24 / 23; choose L2 in the tree while Edit is on: message before any other save; leave Edit on, go Home, open the project again: the message appears before any save; add a door to a wall between two rooms: no message; Undo of the repair: 22 / 20.''',
    43: '''Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. The scope of the bill line decides: a floor that is not walls yet keeps inside faces on its floor-level and building-level lines even where its apartments are walls. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says "inside faces: plan not turned into walls yet"; press Edit: the conversion message shows both lengths and the line then says "centre lines"; a floor with two apartments, Edit pressed on one apartment only: that apartment's own line says "centre lines", the floor's line says "inside faces: plan not turned into walls yet"; press Edit on the floor: the message gives the floor's total before and after. The confirmation sentence about versions reads "version 3.2.1 or newer". Copies of an old project, restored backups and currency-converted copies keep the rule their source had.''',
})

by = {}
""")

# ---------- room table rendering (new roomwords.json format) ----------
rep('''rw = ['| Type | English and Turkish | Arabic | Kurdish |', '|---|---|---|---|']
for r in RW:
    rw.append('| %s | %s | %s | %s |' % (r['label'], ', '.join(r['latin']), '، '.join(r['arabic']), '، '.join(r['kurdish'])))
t2 = TOP2.replace('@@ROOMWORDS@@', '\\n'.join(rw))''',
'''def _wd(x):
    return '**%s**' % x[1:] if x.startswith('+') else x
rw = ['| Row | English and Turkish | Arabic | Kurdish | Notes |', '|---|---|---|---|---|']
for r in RW['rows']:
    rw.append('| %s | %s | %s | %s | %s |' % (r['label'], ', '.join(_wd(x) for x in r['latin']), '، '.join(_wd(x) for x in r['arabic']), '، '.join(_wd(x) for x in r['kurdish']), r.get('note', '')))
stopw = ', '.join(RW['stop']['latin']) + '; ' + '، '.join(RW['stop']['arabic']) + '; ' + '، '.join(RW['stop']['kurdish']) + '.'
joinw = ', '.join(RW['join'])
t2 = TOP2.replace('@@ROOMWORDS@@', '\\n'.join(rw)).replace('@@STOPWORDS@@', stopw).replace('@@JOIN@@', joinw)''')

# ---------- questions (five) and status ----------
a = s.index("    open_md = '''Four things only he can say.")
b = s.index("status = ANS.get('status'")
s = s[:a] + """    open_md = '''Five things only he can say. The document is written with the recommended answer to each; it is updated when he answers.

1. **All 30 lines in 3.2.1, or a smaller first batch?** Recommended: all 30. Other ways: parts A, B and C first (23 fixes) and the seven plan fixes as 3.2.2; or only the small ones first (13 of the 15: line 10 must wait for line 24, and line 40 for line 43; section 8, item 13).
2. **Tender paper: when the lines add up a few dinars away from the tender price** (the demo: 273,152,331 against 273,152,287). Recommended (A): the app's tender price stands and the paper prints one small "Rounding" row above it, so the paper ends on the same price as Home and the certificates. Other ways: (B) no Rounding row, the paper ends on the sum of its own lines (273,152,331) while the app, Home and the certificates say 273,152,287: two tender prices for one project; (C) keep today's exact amounts and print a rounded rate with the note "rates are rounded": no Rounding row, and every tender line equals the same line on the certificate to the dinar, but most lines are still a few dinars off on a calculator, so the fault is only made smaller. Making the tender price itself the sum of rounded lines everywhere is the 3.3 item "one rounded rate" (decision 24), because it would move issued certificates.
3. **Projects 3.2 already damaged** (plans with merged rooms, doors and windows that fell off walls, restored copies holding the original's client link). Recommended: repair when the plan is drawn in Edit (or the copy is opened), with a message naming what changed, and Undo for plans (decision 14). Other ways: only mark them and offer a "Repair" button; or leave them. With either of those two, one part still cannot be held back: in a project imported from Revit with 3.2 the doors and windows that were left out are added to the bill at the next save of that plan, with a message. And restored copies then keep the original's client link, so turning it off in the copy still deletes the original's client page.
4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them? Two are in doubt: تەممووز (also written تەمووز) and کانوونی (also written کانونی). With them he is shown, to read when convenient, the Arabic and Kurdish room-name words used by "Detect from name" (line 16), the new ones marked; a wrong word there mistypes rooms silently. The Turkish words are ordinary dictionary words and are not read by a Turkish speaker yet.
5. **"Guest room"** (Guest room, غرفة الضيوف, ژووری میوان): the room where guests sit, or a bedroom for guests? Recommended: the room where guests sit (Living room), in every language. Other ways: a bedroom in every language; or a bedroom in English and a sitting room in Arabic and Kurdish (decision 28).

He is also told plainly: that five of the 30 are stop-gaps until 3.3 (lines 1, 5, 13, 30, 57); that the "kept and saved" part of line 1 is not tried yet and has a fallback (decision 5); that line 43 measures a plan on centre lines only once it has been opened in Edit (decision 17); that tender lines and certificate lines can differ by up to half a dinar for each unit of quantity until 3.3 (decision 24); and what his people must do once by hand (section 9).'''

""" + s[b:]
rep('''"checked by two independent readers and corrected; waiting for the owner's answers to four questions and his approval"''',
    '''"checked twice by independent readers and corrected; waiting for the owner's answers to five questions and his approval"''')
rep('''**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4):''',
    '''**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4; the two spellings in doubt are تەممووز / تەمووز and کانوونی / کانونی):''')

open(p, 'w').write(s)
print('patched', len(s), 'chars')
