#!/usr/bin/env python3
# Builds docs/2026-12-06-v321-design.md : hand-written design + one section per fault taken in full from scout.json
import json, os, sys

S = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
d = json.load(open(S + '/design321/scout.json'))
ANS = {}
if os.path.exists(S + '/design321/owner_answers.none.json'):
    ANS = json.load(open(S + '/design321/owner_answers.none.json'))

PART = {
    'a': ('A', 'Nothing lost, nothing unsafe'),
    'b': ('B', 'Papers and money'),
    'c': ('C', 'Roles, numbers, dates and words'),
    'd': ('D', 'Plan and Revit'),
}
# build order inside each part (the readers' order)
ORDER = {
    'a': [32, 8, 3, 6, 5, 1],
    'b': [31, 25, 22, 10, 24, 11, 23, 12, 13],
    'c': [54, 17, 70, 20, 30, 18, 26, 16],
    'd': [35, 38, 39, 46, 43, 40, 57],
}
NAME = {
    32: "A client's comment typed in the client link can run as code on the office screens",
    8: "A restored backup copy stays tied to the original project's client link",
    3: "On a weak signal a team project looks deleted and the app offers to remove it",
    6: "A refused save stays on the screen as if it were saved, with the server's raw English text",
    5: "Entries the server refuses after an offline spell are thrown away; a full phone loses the waiting list",
    1: "What is typed or tapped while the app is saving is silently dropped",
    31: "The accountant cannot see that a certificate is paid, or print it",
    25: "\"Profit so far\" in the cash book is really the cash balance",
    22: "\"Cost / m²\" and \"Contract value\" mean different things in different places",
    10: "Tender document: quantity × rate does not give the amount on most lines",
    24: "Tender document always shows the client the direct cost, overheads, profit and wastage",
    11: "The Excel bill calls the direct cost GRAND TOTAL and never shows the tender price",
    23: "A dollar invoice paid in dinars is filed under the wrong currency and stays unpaid",
    12: "Attendance changed after a week was paid: the unpaid days never show",
    13: "Over / under budget is wrong while floors or apartments are repeated",
    54: "The schedule chart is crushed by a style written for the Guarantees list",
    17: "Numbers follow the phone's language, not the app's",
    70: "Kurdish dates come out in the phone's language",
    20: "Owner and accountant see different company totals; cash-book figures differ by a dinar",
    30: "Home shows company money to people who may not see it",
    18: "The site engineer's report list shows wage money as $ 0.00",
    26: "Schedule header says On plan above a row that says Late; five words for late",
    16: "\"Detect from name\" gives rooms the wrong type",
    35: "Turning a 3.1 plan into walls merges rooms and changes their sizes",
    38: "Moving a wall slants its neighbour or opens the next room",
    39: "Doors and windows fall off their walls after a split, a move or picking up a room",
    46: "Imported doors and windows in walls that bound no room are missing from the bill",
    43: "Wall lengths in the bill: centre lines for new projects (owner's decision)",
    40: "Walls that close no room count 0 m in the bill",
    57: "On a phone, one slide of a finger moves a room or a wall",
}
STOPGAP_WHY = {
    1: "the lock itself (one save at a time, several writes per typed number) is the 3.3 save queue",
    5: "the waiting list stays in the phone's small storage; the proper store and conflict check are 3.3",
    13: "a report on a repeated place cannot be valued until site reports say which copy they cover (3.3)",
    30: "the figures leave the screen, but the device still downloads them until the data is split by permission (3.3)",
    57: "real two-finger pan and pinch, and wider pick bands, come with the 3.3 plan screen",
}

FIXNOTE = {
    32: "`features10.js:171` (office task status used as a class name) gets the same fixed-list check, so every place listed at the end of part A is closed in this release.",
    8: "(1) The repair below cannot find a team original as written: a team project's list entry carries no `clientKey` (`features3.js:648` copies name, totals, area, rooms, currency, updatedAt, scope, owner, progress, summary, client and location only), and in the demo the original is a team project. `loadProjects` therefore also copies `clientKey` from the team record onto the list entry (section 8, item 1). (2) The repair fires only when the original is in the same person's list; a copy restored into another account keeps the link. (3) \"Drop any field whose name ends in Key\" applies to the top-level fields of the project record only, not to the backup's collections (section 8, item 12).",
    3: "Decision 21 replaces the open point under Risk: a clear \"no permission\" answer is retried once on tap and then offers Remove with its own wording and a \"No access\" chip; every other failure is \"No connection\" with no Remove. `s2_offline_team` gains that case (the mock refuses the team record with a permission error).",
    5: "Decision 23: after a flush that moves entries to \"Not saved\", the open project is reloaded once (line 6's `reloadKeep`), because `netFlush` (`features13.js:46-51`) has no reload of its own and the refused value would otherwise stay on the screen. `s5_queue` (a) also looks at the screen.",
    1: "Decision 22: `guard` is busy for as long as a form window is open and during exports and the AI check, so the \"Saving…\" sign and the words \"Still saving\" follow database writes in flight, not `busy`; other refusals say \"Still working\". Plan gestures: section 8, item 14 (a finger may still pan and tap-select during a save; only a move is refused).",
    10: "Decision 24 states the leftover against payment certificates; question 2 (the Rounding row) is open with the owner and this section is written for the recommended answer.",
    24: "Decision 18: the WhatsApp bill text (`features4.js:201`) loses its \"Direct cost (materials + labour)\" line in this release.",
    20: "`r7_money_agree` finds the cash tile by position, not by the label \"Profit so far\" (section 8, item 3). Home shows the new cash figure for a project only after that project is next opened (section 9).",
    30: "Decision 7 adds the project card: its total and per-m² figure are drawn only when the viewer holds \"prices\" for that project, read by the same `loadProjects` edit. Alert counts on Home stay as bare numbers until 3.3.",
    70: "Decision 20: month names are chosen; the owner is asked only about their spelling.",
    16: "(1) The complete word lists are printed in section 11 and shown to the owner to read (Arabic and Kurdish in his summary). Build with them as they stand and correct any word he changes. (2) Decision 26 changes the test order for the words that only mean \"hall\" (salon, hall, صالة, هۆڵ): they are tried after the dining words. The order is therefore: bathroom, kitchen, stair, balcony, corridor, store, living (all its other words), dining, living (the four hall words), office, bedroom. The unit table gains: 'Dining hall' -> dining, 'صالة طعام' -> dining, 'صالة الطعام' -> dining, 'هۆڵی نانخواردن' -> dining, 'Yemek salonu' -> dining, 'Salon' -> living, 'صالة' -> living, 'هۆڵ' -> living, 'Entrance hall' -> corridor, 'هۆڵی چوونەژوور' -> corridor.",
    54: "Section 8, item 16: the month-label lines are also edited by line 70; do this one first.",
    35: "The repair of plans 3.2 already converted is `wlRepair` (decision 14). It runs when the plan is shown in Edit mode, which includes choosing another floor or apartment while Edit is on; the `ACT.plEdit` wrapper is at `features30.js:75`.",
    39: "The one-time repair below is part (b) of `wlRepair` (decision 14).",
    46: "Decision 14 covers projects imported with 3.2, which this section left to \"the next save\". Because the `wlWrite` wrapper (`features30.js:239`) runs `wlSyncOpenings` after every plan save, the new rule would otherwise add openings to the bill silently at any save. So: `wlRepair` part (c) rebuilds the rooms' lists when the plan is shown in Edit mode, with the message \"{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.\", and the `wlWrite` wrapper shows the same message whenever a save raises the rooms' door and window count by more than the plan's own count of openings rose. Added to `w_rev05_import.js`: with the lists as 3.2 saved them (22 / 20), press Edit on L1: message, 24 / 23; choose L2 in the tree while Edit is on: message before any other save; Undo: 22 / 20.",
    43: "Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says \"inside faces: plan not turned into walls yet\"; press Edit: the conversion message shows both lengths and the line then says \"centre lines\". The confirmation sentence about versions reads \"version 3.2.1 or newer\".",
    57: "Decision 19: the same rule is applied to plans that are not walls yet. Section 8, item 14: this fix is written on top of line 1's changes to the same handlers.",
    13: "\"What's new\" (section 11, item 9) carries both warnings from this section: no \"Over budget\" alert while repeats exist, and \"Expand repeats\" cannot be undone except from a backup.",
    26: "Decision 10 names the visible change: 5 to 15 points behind with no late trade becomes green \"On plan\".",
}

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
    46: '''Decision 14 covers projects imported with 3.2, which this section left to "the next save". The rooms' lists are rebuilt after every save that passes the `wlWrite` wrapper (`features30.js:239`), so the new rule would otherwise add openings to the bill silently. So: `wlRepair` part (c) rebuilds the lists the first time the plan is drawn in Edit mode, inside the one repair message (section 11); and the net in the wrapper shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.", where n counts the doors and windows that the 3.2 rule had left out and this save adds: on the plan as it is stored before the save they get a room only through the fall-back by point, they are in no room's list as that room's own (an entry with their `wl` id and without side "other"), and after the save they are in one (decision 14; tried on 13 saves in `design321/final/net_sim2.js`). Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a shared wall, two rooms joined, a room opened and closed again. The rule is not tied to Revit: a hand-drawn plan with a door in a wall that bounds no room changes the same way. The wall finish of a room that receives such an opening goes down by its area (Risk, below). Added to `w_rev05_import.js`: with the lists as 3.2 saved them (22 / 20), press Edit on L1: message, 24 / 23; choose L2 in the tree while Edit is on: message before any other save; leave Edit on, go Home, open the project again: the message appears before any save; add a door to a wall between two rooms: no message; join two rooms that each have a door or a window: no message; delete an outside wall of a room and draw it again: no message; Undo of the repair: 22 / 20. And the net by itself: after the plan has been checked in this page load, put the rooms' lists back as 3.2 saved them (22 / 20) and add a window: the message with 5, lists 24 / 24; the save after that: no message. Found while proving this, and left for 3.3 (section 2, non-goals): a room made with the Room tool gets the doors and windows of its walls only at the next save of that plan.''',
    43: '''Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. The scope of the bill line decides: a floor that is not walls yet keeps inside faces on its floor-level and building-level lines even where its apartments are walls. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says "inside faces: plan not turned into walls yet"; press Edit: the conversion message shows both lengths and the line then says "centre lines"; a floor with two apartments, Edit pressed on one apartment only: that apartment's own line says "centre lines", the floor's line says "inside faces: plan not turned into walls yet"; press Edit on the floor: the message gives the floor's total before and after. The confirmation sentence about versions reads "version 3.2.1 or newer". Copies of an old project, restored backups and currency-converted copies keep the rule their source had.''',
})

by = {}
for k in 'abcd':
    for f in d[k]['faults']:
        by[f['line']] = (k, f)

out = []
w = out.append

def para(label, text):
    text = (text or '').strip()
    if not text or text.lower() in ('none', 'nothing', 'n/a'):
        return
    w('**%s** %s' % (label, text))
    w('')

def bullets(label, items):
    items = [str(i).strip() for i in (items or []) if str(i).strip()]
    if not items:
        return
    w('**%s**' % label)
    w('')
    for i in items:
        w('- ' + i)
    w('')

nS = sum(1 for k, f in by.values() if f['size'] == 'S')
nM = sum(1 for k, f in by.values() if f['size'] == 'M')
nStop = sum(1 for k, f in by.values() if f['fits321'] == 'stopgap')
nStr = sum(len(f['strings']) for k, f in by.values())

TOP = r'''# B.A.B.Y Engineering 3.2.1 — urgent fixes (design)

Owner: Bawar Abbas · Written 6 December 2026; checked twice by independent readers and corrected, 13 December 2026 · Status: **@@STATUS@@**

Sources: the complete review list the owner holds (`audit33/BABY-3.3-review-findings-complete.pdf`, 105 lines; "line N" below is a line of that list), the reviewers' saved results (`audit33/merged/*.json`), and four code readers' reports on the 30 lines chosen for this release (`design321/scout.json`). All paths are under the work folder `SP = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad`; the app's source is `SP/boq/`.

## 1. Why

Eleven reviewers went over version 3.2 and found 242 things. Most are about the look and about the engine under it, and those wait for version 3.3. But some are dangerous **today**, in the published app: a size typed while the app is saving is silently dropped; entries made on site with no signal are thrown away when the server refuses them; a comment typed in the client link can run as code on the office screens; the tender paper has lines that do not multiply and always shows the client the profit; owner and accountant read different company totals; a buyer sees the company's money on Home; turning a plan into walls changes room sizes, and so the bill.

The owner decided (6 Dec 2026) to put those right **first, in today's look**, as version 3.2.1, before the new look is built on a safer engine (3.3) and the extra styles and client portal follow (3.4).

A line of the list is in 3.2.1 when it is both **dangerous** (a wrong number on a paper or in the bill, lost work, a security hole, a person seeing what they may not) and **small** (it can be cured, or at least made safe, without rebuilding the part it sits in).

## 2. Goals, non-goals, anti-goals

### Goals — what people get
1. **Nothing typed or entered is dropped silently while the page stays open** (lines 1, 5, 6, 3).
2. **The client link cannot be used against the office**, and a restored copy cannot touch the original's client page (lines 32, 8).
3. **Papers that leave the office are right** and show the client only what the manager chose (lines 10, 24, 11, 31, and the WhatsApp bill text, decision 18).
4. **Money figures agree with each other and are named for what they are** (lines 12, 23, 25, 22, 20, 13).
5. **Each person sees on screen only the money their permissions allow** (lines 30, 18). The download itself is split by permission in 3.3.
6. **Numbers and dates look the same on every phone**, and Kurdish dates are written in Kurdish (lines 17, 70).
7. **The schedule screen is readable and its words agree; room types are detected right** (lines 54, 26, 16).
8. **The plan does not damage rooms**: turning rooms into walls and moving walls leave other rooms alone; doors and windows stay on their walls and in the bill; wall lengths follow the rule the owner chose; on a phone one slide of a finger cannot move something that has not been chosen (lines 35, 38, 39, 46, 43, 40, 57).

### Non-goals (they wait, see each fix's "Waits for 3.3")
- The new look (Model Space), the styles, the sheet-style papers, the hidden-line 3D style: 3.3 and 3.4.
- The engine work: a save queue, two people editing one project, named slots instead of searching the page text, retiring the 3.1 plan editor, splitting the data by permission on the server side.
- The Revit import rework (line 48 and the other Revit lines not listed here). The owner's real "IFC4 Reference View" file is **not** needed for 3.2.1.
- The other 75 lines of the list.
- Imported wage payments whose date falls on a Saturday showing that whole week as paid (found beside line 12, `features12.js:89`): 3.3.
- A room made with the Room tool getting the doors and windows of its walls into its list, and so into the bill, only at the next save of that plan (`plMakeRoom`, `features27.js:284-298`, creates the room with an empty list and saves no plan; found beside line 46 while proving decision 14): 3.3.
- New features of any kind.

### Anti-goals — these would make 3.2.1 a failure even if every test passes
- **A total that changes by itself.** No figure in an existing project may change unless the old figure was the fault itself, and then the person is told, in the way section 9 lists for each case.
- **A bulk rewrite of stored data.** Nothing is migrated. Records only gain optional fields; old records without them behave as before.
- **Losing the protection against double taps.** Today "one save at a time" also stops two certificates or two floors being made by a double tap. That protection stays.
- **A stop-gap dressed as a cure.** Five lines are stop-gaps; each is called that here and to the owner. "What's new" says so for lines 1, 30 and 57 and states the limit for lines 5 and 13.
- **A different look.** Today's screens stay; only what is listed changes.
- **The protected (scrambled) build behaving differently from the readable one.**

## 3. Constraints

- **One file.** The app is a single published page built by `boq/build.py` from `shell.html`, `app.js`, `actions.js`, `features*.js`, the pure-logic files (`walls_core.js`, `plan_core.js`, `ifc_core.js`, `mreq_core.js`) and the dictionaries (`dict.txt` EN|AR|CKB, `dict_tr.txt`); `scramble.js` makes the protected build. A new pure file `boq/rules_core.js` joins the build.
- **Patch the live copy.** Several functions are declared twice or wrapped later, and the last one wins: `loadProjects` runs from `features3.js:646-651` (the copy in `app.js:147-152` is dead); `guard` (`actions.js:847`) is wrapped at `features4.js:315` and `features20.js:46`; `render` is wrapped nine times. Every fix below names the live place; check it again before editing.
- **The app's code sits in one closure.** Browser tests cannot call its functions. They read the screen, the stored data (`h.store()`) and the saved files (`h.downloads()`), as the existing tests in `SP/tests_mr/` do. Pure rules go in the `*_core.js` files so they can be unit-tested with node.
- **Four languages**, right-to-left for Arabic and Kurdish, and the Arabic-numerals switch. Every new text gets Arabic, Kurdish and Turkish rows.
- **Tests first.** Every fix has a test that fails on 3.2 for the reason given and passes after the fix (named in each section). No fix is written before its test has been seen failing.
- **The local tests run against the mock database**, not the real server. Where a fix depends on how the real server answers, the section says so and the fix is chosen to be safe either way.
- **Some screens depend on today's date** (schedule header, "planned by today"). Tests for them set their dates relative to today.
- **Nothing is published without the owner's word.** The published app stays 3.2 until he says "publish".
- **Version.** `APP_VER` (`features20.js:13`) becomes `32.1`. `verLabel` (`features20.js:15`) is rewritten so that 32.1 shows "3.2.1", 32 shows "3.2" and 33 shows "3.3" (today's formula, `(n/10).toFixed(1)`, would print "3.2" for 32.1). `RELEASES` gets a new first entry `{v:32.1, items: the lines of section 11}`; `whatsNew()` shows `RELEASES[0]`. `tests_mr/t9d_version.js` (run by `regress32.sh`) is updated to expect "v3.2.1", "Version 3.2.1", the older list starting "Version 3.2", and `babyVerSeen` "32.1". Nothing else reads the number: the only comparison is `seen>=APP_VER` (`features20.js:99`), so the once-only "What's new" window opens once for 3.2.1; stored `ver` values are only printed through `verLabel`. (My call; checked in the code by the second reader.) The rewritten `verLabel` must still print 30 as "3.0" and 29 as "2.9": the older list in `t9d_version.js` checks them.

## 4. Approaches considered

**How to split the work into releases** (asked 6 Dec 2026; the owner picked the first):

| | Approach | Gives | Costs |
|---|---|---|---|
| **1 — picked** | Urgent fixes (3.2.1) → new look on a safer engine (3.3) → styles and portal (3.4) | The dangerous faults stop soonest; each release is small enough to test fully | Three rounds of testing and publishing; the new look comes second |
| 2 | Every safety and number fix first, then the look | All numbers right before any redesign | A long wait for anything visible; many fixes would be written on parts 3.3 rebuilds anyway |
| 3 | The look first | The impressive part first | People keep losing typed sizes and sending wrong papers meanwhile |
| 4 | Everything in one release | One round | Too large to test; one late fault holds back everything |

**How to treat each fault inside 3.2.1.** For each line the readers looked for (a) a contained cure in today's code, (b) a stop-gap that makes the fault harmless or visible until 3.3 cures it, or (c) leaving it. All 30 lines got (a) or (b): @@NCURE@@ cures and @@NSTOP@@ stop-gaps. Where a reviewer's own suggested fix would have been wrong or incomplete, the section says so under "Where the review was off".

**Size.** The owner was told "about 20 faults". Reading the code showed that all 30 candidate lines fit: @@NS@@ are small (a few lines to an hour or two each, with the test) and @@NM@@ are medium (half a day to a day each, with the test). Whether all 30 go in, or a smaller first batch, is the owner's to say (section 16, question 1); this document is written for all 30 and each fix stands on its own, so any of them can be left out without touching the others, except the pairs that must travel together (section 8, item 13).

## 5. Decisions

### The owner's (6 Dec 2026)
- **Three releases**: 3.2.1 → 3.3 → 3.4 (above).
- **Tender document**: the manager chooses for each document whether the client sees the breakdown; it starts on **"Final price only"** every time (line 24).
- **Wall lengths** (line 43): **new projects measure walls on centre lines; existing projects keep today's inside-face rule until the manager switches them; the bill line says which rule is used.**
- **Publishing** only on his word. Nothing is built before he approves this document.
@@OWNER_ANSWERS@@

### Mine (each can be overturned when he reads this)
1. **Who may turn the breakdown on** (line 24): the people who may edit the bill (owner, project manager, engineering manager). Everyone else who has the button gets "Final price only" without being asked. He said "optional for the manager"; these are the managers of the bill.
2. **The choice is not stored** (line 24): it is asked for every document and always starts on "Final price only", so it can never stay on by accident.
3. **Excel bill** (line 11): stays an internal paper, now marked "Internal cost bill … For the client use the Tender document" and ending on the tender price. A client version of the Excel bill waits for 3.3. The new rows show contingency, overheads and profit, which the file did not hold before (3.2 shows cost only), so the owner is told plainly that this file must not go to a client.
4. **A dollar invoice paid in dinars** (line 23): the person enters the dinars actually paid and the rate agreed with the supplier; before saving, the window shows what it settles ("Settles $ 1,000.00 …"). The cash book keeps the real money paid.
5. **Typing while the app saves** (line 1): what is typed is kept and applied when the running save ends; taps and plan gestures during a save are refused **visibly** ("Still saving - try again in a moment.") with a "Saving…" sign. This part is designed from the code and not yet tried; section 12, step 2 tries it first. If keeping the typed box alive proves unreliable in that trial, the fallback is the visible lock alone: nothing is lost, but on a weak signal every number is followed by a wait of up to 4 seconds and the next box must be tapped again. The owner is told which of the two was built.
6. **A full phone** (line 5): the app deletes its offline *reading* copies, with a message, to keep the person's unsent entries. Until that phone next loads with a signal it cannot show site data without one. If the phone is still full after that, a lasting message says the last changes are kept only while the page stays open.
7. **Home never shows a person more money than the projects themselves show them** (line 30): the tiles, the table columns, the one-currency block, the Guarantees button, the money lines of the Daily summary, and the project card's total and per-m² figure (drawn only when the viewer holds the "prices" permission for that project; `r1_home_roles` gains a member without it). A tile that has nothing to show is not drawn (never drawn as zero). Alert counts on Home still include money alerts as a bare number until 3.3.
8. **One way of writing numbers in all four languages**: 273,152,287 and 194.7 (line 17). Turkish users get the same marks as everyone; a company whose people use several languages reads one figure one way. With the Arabic-numerals switch on: ٢٧٣٬١٥٢٬٢٨٧ and ١٩٤٫٧. Printed papers and Excel labels always carry Latin digits (1, 2, 3), also with that switch on: money on papers was never passed through the switch, and a phone set to Arabic printed Arabic-Indic digits on them by accident. The switch for papers is 3.3.
9. **Room types** (line 16): rooms already typed by the old rule are **marked** "Check type"; the app never changes a priced room by itself.
10. **"Late"** (line 26) keeps today's rule: more than 15 points behind plan. The header stops contradicting its rows, and one word is used for work that is late. One visible change follows: a project 5 to 15 points behind with no late trade now reads green "On plan" where 3.2 showed amber "Behind plan", and the signed figure after the word is dropped.
11. **Walls that close no room** (line 40) follow the same switch as centre lines: counted in centre-line projects; in inside-face projects today's totals stay and the bill line says how many metres are not counted.
12. **Over / under budget** (line 13) is not shown while floors or apartments are repeated, because it cannot be right; "Expand repeats" brings it back.
13. **Money in the cash book is added as shown** (line 20): each row is rounded to what is displayed and the totals add the rounded rows, so tiles, Total row, Home and Excel agree to the dinar. Existing totals can move by less than one dinar per row that held a fraction.
14. **Damage 3.2 already did to plans** (lines 35, 39, 46). One function, `wlRepair(scope)`: (a) tidies overlapping walls when that gives every room its own space again (35); (b) puts doors and windows whose place lies beyond their wall back on the wall that holds their point (39); (c) rebuilds the rooms' door and window lists with the line-46 rule. One `wlWrite` and one message, the "Repair message" of section 11, which replaces the readers' separate messages for lines 35 and 39. **When it runs:** once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there: Edit pressed (`ACT.plEdit` wrapper, `features30.js:75`); another floor, apartment or room chosen while Edit is on (`ACT.select`, `actions.js:759`, does not leave Edit mode, and a room of another apartment changes the plan too, `features27.js:43-48`); the project opened again or reloaded while Edit was left on (`openProject`, `actions.js:63-77`, and `reloadKeep`, `features4.js:89-98`, clear neither `plOn` nor `plEdit`); a copy or a delete that selects another plan (`actions.js:163`, `:193`, `:203`). It is built as one check at the place where the plan panel is drawn in Edit mode (`renderPanel`, `features27.js:93`), for people who may edit the plan, not as separate call sites; the plan is noted as checked before the repair runs, so the redraw that follows the repair's own save does not start it again. The site app is not a path (`features27.js:311` sets Edit off). What it cannot repair is listed in section 9. Undo takes the repair back, but every later save of that plan's walls keeps openings on walls and rebuilds the rooms' lists again, so the message ends "Undo brings the plan back as it was until its walls are next changed." **The net,** for any save that reaches a plan without that moment. The rooms' lists are rebuilt in two places only: after every save that goes through the `wlWrite` wrapper (`features30.js:239`, which runs `wlSyncOpenings`), and at a Revit import (`features31.js:91`), which builds new lists and needs no net. The saves that write a plan directly (`wlConvert`, `features30.js:49-58`; the two dimension saves, `:139` and `:208`; the wall type, `:353-355`) do not rebuild them. In the wrapper, before the save, the app works out which of the plan's own doors and windows the 3.2 rule had left out. It takes the plan as it is stored at that moment (its walls, its doors and windows, its rooms) and picks those that get no room by the edge rule (no room outline has an edge on their wall at their place), get one by line 46's fall-back by point, and are in no room's list as that room's own: an entry carrying the opening's `wl` id and no side "other" (typed entries and the neighbour's copy of a shared door are not looked at; `features30.js:224-227`). n = those of them that are in a room's list as its own after the save. When n is above 0 it shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a wall between two rooms (it was not on the plan before); two rooms joined (the second room is deleted before the save, `features30.js:126-135`, and its doors and windows pass to the first by the edge rule); a room opened and closed again; a room made with the Room tool, which gets the doors and windows of its walls at the next save of that plan, as today (`plMakeRoom`, `features27.js:284-298`, saves no plan; left for 3.3). An earlier wording counted by the lists alone (on the plan before, in no list then, in one after) and gave a false message in those last three cases. Both wordings were tried on 13 saves in `design321/final/net_sim2.js`; the one above is right on all 13. Two rare cases are written here so that nobody is surprised by them: after the Room tool, a door in a not-room-bounding wall inside the new room is counted at the next save (a true message: it belonged to no room); and when the first save of a plan whose lists 3.2 built is a Join, a left-out door that stood in the room that is deleted is added without being counted. `wlRepair` uses the same rule on the plan as it stands after its own steps (a) and (b), does not count again a door or window that it has itself put back on its wall (those are in b), and silences the net for its own save. (This is the recommended answer to question 3 in section 16. If he chooses "mark and ask" or "leave them", (a) and (b) become a marked warning with a "Repair" button, or are left out; the net for (c) stays in both cases, because line 46's rule cannot be held back from later saves, and the question itself tells him so.)
15. **Guides**: 3.2.1 gets a short "What changed in 3.2.1" sheet in English, Arabic and Kurdish, and the existing guides are corrected only where they name a button or label that no longer exists. All guide pictures are retaken in 3.3, when the look changes anyway.
16. **Build order**: part A, then C, then B, then D (section 12), so the riskiest change (line 1) is exercised by every later test.
17. **Centre lines and plans that are not walls yet** (line 43). A plan becomes walls when someone presses Edit on it, or when it comes from Revit. In a centre-line project a plan that is placed but has never been opened in Edit is still measured by the 3.1 rule, between inside faces, and its bill line says so ("inside faces: plan not turned into walls yet"); a building-level line that adds both kinds says how many plans are still on inside faces. When such a plan is turned into walls, the conversion message adds "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." The Wall settings confirmation counts walled plans only and adds "Plans that are not walls yet follow when they are opened in Edit." **Not chosen:** converting unwalled plans in memory so that every line is on centre lines at once. It would make the bill depend on a conversion nobody has looked at, through the very function line 35 repairs, and it turns line 43 from medium into large. One rule for every plan arrives in 3.3, which retires the 3.1 editor. On floors with apartments the two leaves of a wall between apartments stay measured where they face each other and are subtracted from the centre-line outside total, as the reader proposes. **The scope of the bill line decides.** A floor-level or building-level line follows the floor's plan (`features29.js:21`): a floor that is not walls yet is measured between inside faces even where apartments on it are already walls, and its line says so. Pressing Edit on a floor turns the floor and all its apartments into walls (`features30.js:319-333`); the conversion message then gives the floor's total before and after. `plPlanLength` is `features29.js:20-26`; for these texts it also reports how many scopes went each way.
18. **WhatsApp bill text** (`features4.js:201`, found beside line 24): the line "Direct cost (materials + labour)" is removed from the message; the tender price, built area and trades stay. No new text. `d4_labels` asserts the message holds "Tender price" and not "Direct cost". Offering the same choice as the tender document for this message waits for 3.3.
19. **The touch rule** (line 57) also covers plans that are not walls yet (the 3.1 editor's pointer-down in `plBind`), so no plan moves on one slide.
20. **Kurdish dates use month names** (line 70); numbers only was not chosen. The spelling of the 19 words is question 4. Two spellings are in doubt and are put to him by name: تەممووز (also written تەمووز) and کانوونی (also written کانونی).
21. **A team project that cannot be read** (line 3): a failure that is clearly "no permission" (the error matches the word list `netErr` already uses, `features13.js:14`; the catch at `features3.js:648` throws the error away today, so it must first look at it) is tried once more when the card is tapped; if it is refused again the person reads "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." with Remove and Close, and the card carries a "No access" chip. Every other failure is "No connection", with no Remove. Remove is therefore offered in two cases only: the server answers that the project is gone (a read that succeeds and finds nothing, the reader's fix), or that access was taken away. How the real server answers a reset invite link cannot be seen on the test copy; this covers both answers.
22. **"Saving" is not the same as "busy"** (line 1). `guard` stays busy for as long as a form window is open, and during exports and the AI check. The "Saving…" sign is therefore driven by saving, not by `busy`. A save is in flight from the first database write of the running action until that action ends; the gaps between its writes count (reads are not wrapped, so a plain count of writes would fall to zero between two writes of one save). The sign shows when that has lasted 0.4 s. Writes are seen in `wrapDb` (`features4.js:79-88`: set, update and delete at `:82`, add at `:84`), the outermost database wrapper; the offline queue's own sending (`features13.js:46-51`) is not counted. A tap refused while a save is in flight gets "Still saving - try again in a moment."; a tap refused while the app is busy for another reason gets "Still working - try again in a moment." Clicks inside an open window keep today's path (they never reach `guard`).
23. **After an offline spell** (line 5): when entries are moved to "Not saved" and their project is open, the screen is reloaded once from the server after the flush (line 6's reload) with "The screen now shows what is saved.", so a refused value does not stay on the screen as if it were saved. The reload waits until no action is running and no form window is open, so nothing being typed is lost (a flush is started by a timer or by the signal coming back, `features13.js:52`, not by a tap). An entry belongs to the open project when its path starts with that project's root. In the site app the reload is `openWorker` (`features3.js:565`), whose path the reader did not read to the end; it is read before line 6 is written (section 15).
24. **Tender paper against certificates** (line 10): a line amount on the tender paper can differ from the same line's "Contract amount" on a payment certificate by up to half a dinar for each unit of quantity, because the paper multiplies by a rate rounded to the whole dinar while certificates keep the unrounded amounts, and issued certificates must not move. In the demo the largest difference is about 820 dinars (line 5.1, wall primer: 2,111.52 m² × 1,515 = 3,198,953 on the paper against 3,199,771 on the certificate); line 4.1 differs by 369 and line 1.1 by 40 (8,762,490 against 8,762,530). These figures are worked out from the saved 3.2 tender (`audit33/office/tender_s8.html`) with this rule, not from a built fix. For the same reason the "Rounding" row, 44 dinars in the demo, can reach a few thousand dinars in a very large bill (my estimate: the line differences partly cancel). The totals agree. One rounded rate for the bill, the tender, the certificates and Excel is 3.3.
25. **Translations are done part by part**, as soon as a part's wording is final, because some tests assert Arabic or Kurdish text; the pass at the end is the last sweep and the four-language crawl.
26. **Room names that hold a "hall" word** (line 16). The words that only mean "hall" (salon, hall, صالة, هۆڵ) are tried after the dining words, so "Dining hall", "صالة طعام", "صالة الطعام", "هۆڵی نانخواردن" and "Yemek salonu" are dining rooms; with the reader's order they would be typed as living rooms. Tried on the reader's 69 names: none of them changes (`design321/recheck/rt2.js`). The complete word lists are in section 11 and go to the owner to read.
27. **The room-name rule after the second check** (line 16). The second check tried 215 further names on the rule of decision 26: 110 right, 44 a wrong type, 61 no type. The rule is therefore extended; it stays one pure function with a table test. The reference is `design321/final/roomrule.js`, its 142-row table `design321/final/roomtable.js`; the full rule and word lists are in section 11. (a) **Fold** the name and the word lists the same way before matching, so that a name typed in capitals, without the Turkish letters, on a Kurdish or an Arabic keyboard, or without the Kurdish letters is read the same. (b) **Joining word**: when the name holds one (with, and, +, &, /, ve, ile, مع, و, لەگەڵ) the part before it is tried first, so "Master bedroom with bathroom" is a bedroom. (c) **Three pair rows** come first: a store word and a staircase word = store; a store word and a kitchen word = store; a balcony word and a kitchen word = balcony. (d) **The general living words** (salon, saloon, hall, family, صالة, صالون, هول / هۆڵ, ساڵۆن) give no type when the name also holds a stop word (meeting, prayer, sport and the like): a meeting hall is not a living room. (e) **Word edges**: ممر is not read in ممرض…, ژووری کار not in ژووری کارە…, حمام not in حمام سباحة, "stor" not in "storey"; "nursery" replaces "nurs"; "duş", "hol", "hall", "wic" and "work" count only as whole words; هول only at the start of a word. (f) **Words added**: marked in section 11; `kiler` stays in Kitchen only. Result on the 215 names: 209 right, 6 a wrong type, none left without a type that should have one. The six are left for 3.3: "Bathroom lobby" and "WC lobby" (read as bathroom), "Guest parking" (living room), "Cook's room" (kitchen), "Su deposu" (store), "ردهة المرضى" (corridor). Of the reader's 69 names two change, both on purpose (decision 28).
28. **Maid's room and guest room** (line 16). "Maid" moves from Store to Bedroom, with خادمة and کارەکەر (my call: it is a small bedroom; the 3.2 rule and the reader had it as a store). A plain guest room (guest, misafir, ضيوف, میوان) is its own row, tried last, and its type is the owner's answer to question 5; this document is written for "the room where guests sit" (Living room). Whatever he answers, "Guest WC" is a bathroom, "Guest bedroom" a bedroom and the Turkish "misafir odası" a living room. The reader's unit row 'Guest room' -> bedroom therefore becomes 'Guest room' -> living, or stays, by his answer.

## 6. Scope: the 30 lines

"Cure" = the fault ends. "Stop-gap" = it is made harmless or visible now and cured in 3.3. Size S = small, M = medium.

@@SCOPE@@

Stop-gaps and why they cannot be cures yet:

@@STOPS@@

## 7. Shared pieces (built once, used by several fixes)

@@SHARED@@

## 8. Where two fixes meet (read before planning)

1. **`loadProjects` (`features3.js:645-651`) is edited by lines 3, 8, 20 and 30.** Do them in that order. Line 3 separates "no connection" and "no access" from "really gone" (decision 21); line 8 adds `clientKey` to the fields copied from a team record onto the list entry, so that its repair can find a team original; line 20 copies the team project's rate and currency pair; line 30 reads the member record for permissions, and with it the "prices" permission for the card (decision 7). After each, rerun the tests of the earlier ones (`s2_offline_team`, `s3_restore`, `r7_money_agree`, `r1_home_roles`).
2. **`guard` (`actions.js:847`, wrapped at `features4.js:315` and `features20.js:46`) is edited by lines 6 and 1.** Line 6 changes the catch branch (message, reload); line 1 changes entry and exit (kept changes, visible refusal). Write line 6 first, then line 1 as one combined rewrite. `errSentence` (line 6) is also used by line 5.
3. **The Home overview (`features9.js:245-266`, `features21.js:190-197`) is touched by lines 20, 30 and 26 (part C, one sitting) and by lines 22 and 25 (part B, labels only).** `r7_money_agree` (part C) finds the cash tile by its position, the third tile, not by its label, because line 25 later renames it from "Profit so far" to "Cash balance".
4. **One cash-balance figure.** After line 20 the demo's cash balance is **IQD 44,219,995** everywhere (56,454,683 − 12,234,688); 3.2 shows 44,219,996 in some places. Part C is built before part B, so the label test of lines 25 and 22 (`d4_labels`) asserts 44,219,995 and "the same figure on Home and in the cash book".
5. **Papers use the new number and date functions.** `tenderLine` (line 10), the tender cover and the Excel heading (lines 24, 11) print through `nf` (line 17) and `dFmt` (lines 17, 70). Part C's lines 17 and 70 are therefore built before part B.
6. **The tender download gains one click** (line 24). Older test and review scripts that click `[data-act=tender]` and expect a file at once must press "Download" in the new window; change the shared helper once.
7. **Words for late** (line 26): tests and guide text that quote "Behind plan", "Behind", "Behind schedule" or "Task overdue" are updated with that fix.
8. **Plan: one option object for measuring.** Lines 43 and 40 both extend `wcKinds`/`wcTotals`. With no option, and with `measure:'clear'`, the result must deep-equal today's on every fixture; the 3D view and `wlFloorTotals` also read `wcKinds` and must see no change.
9. **Plan: one repair function** (`wlRepair`, decision 14) serves lines 35, 39 and 46: one write, one message. It runs once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there, and is built as one check where the plan panel is drawn in Edit mode, not as call sites. It is built after line 46.
10. **Wall move** (line 38) is reached by dragging, by typing a temporary dimension and by typing a saved dimension, and on a phone through the new touch rule (line 57): test all four after both are in.
11. **New wage payments are whole dinars** (line 20); the "Pay the difference" payment of line 12 follows the same rule.
12. **Line 8 strips every field whose name ends in "Key"** from the top level of the restored project record only (the `meta` object at `features4.js:146`), never from the backup's collections: supplier payments carry `supKey`. The project record's fields ending in "Key" are exactly clientKey, shareKey, siteKey and teamKey (checked in the code and in the saved demo states).
13. **If the owner picks a smaller batch** (question 1), these go in or stay out together: 10 with 24; 40 only with 43; the Excel rows of 22 only with 11; the repair (35, 46) only with 39; the figure 44,219,995 of 25 only with 20; 5 only with 6; the repair of 8 only with the `loadProjects` edit of item 1.
14. **Plan pointer handlers** (`plBind`, `features27.js:205-247`: pointer down at `:212-220`, up and cancel at `:232-246`; `wlDown`, `features30.js:142-146`, and `wlUp`, `:151-163`, both wrapped again later in the file, `wlDown` at `:262` and `:335`, `wlUp` at `:265` and `:339`) are edited by line 1 (part A) and by line 57 (part D). Line 57 is written on top of line 1's version. Rule: while a save runs a finger may still pan and tap-select (nothing is written); only a move is refused, with the words of decision 22. `p9_touch` gains that case, and `s6_typing` is rerun after line 57.
15. **Line 5 uses line 6's reload** (decision 23); `s5_queue` (a) also asserts that the name box and the tree read "Living room" after the refusal. It also gains: a form window that is open when the flush ends keeps its typed text, and the reload comes after the window is closed.
16. **Month labels** (`features2.js:309`, `features3.js:419`) are edited by line 54 (skip the first label when it would overlap the next) and by line 70 (the date function): do 54 first.
17. **Existing tests that change with a fix**: `tests_mr/t9d_version.js` (version, section 3); the scripts that click `[data-act=tender]` and expect a file at once (`test5`, `test23`, `test23c`; also `all.js`, `audit33/office/arith.js`, `audit33/office/walk5.js`, `audit33/lang/cap.js` and the guide scripts `guide/s1c.js` and `guide/ml/s1c.js`, for those that are rerun; item 6); the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`), which gains a way to refuse one path with an error whose message holds "permission" (line 3, decision 21): it has none today. No existing `tests_mr` script quotes "Profit so far", "Cost / m²", "GRAND TOTAL", "Behind", 44,219,996 or "Total qty".

## 9. Old projects and stored data

**Nothing is rewritten in bulk.** These optional fields are new; a record without them behaves exactly as in 3.2:

| Where | New field | Meaning |
|---|---|---|
| Project | `wallMeasure: 'centre'` | Written by the two "new project" paths and by the Wall settings switch; absent = inside faces (today's rule). Copies, restored backups, team copies and currency conversion keep what the source had. |
| Project | `clientKeyAt` | Stamp on client links made from 3.2.1 on, so a link created inside a restored copy is never taken for a borrowed one. |
| Supplier payment | `forCur` | The currency of the row the payment window was opened for. |
| Wage payment | `extra: true` | A "difference" payment; a week may now hold more than one payment per worker. |
| Room, door / window list entry | one flag, only if the deduction check during building shows it is needed | An entry made from a door or window in a wall that bounds no room: counted, not deducted from the wall finish (line 46). The plan's own opening records keep their shape. |
| Device only | `babyT_<key>`, `babyQx_<uid>` | Last known card of a team project; the list of refused entries. Offline queue entries may carry a `reason`. |

A plan may also gain one short joining wall when a wall is moved at a plain split (line 38); older app versions read it as an ordinary wall.

**Every case where a figure an existing project shows can differ after 3.2.1**, and how the person learns of it:

| Case | Line | What changes | How the person is told |
|---|---|---|---|
| Number and date wording | 17, 70 | Marks and month names only; no amount | "What's new" |
| Tender document | 10, 24 | Every line is printed as net quantity × all-in rate = amount (demo line 1.1: 217.80 × 41,195 = 8,762,530 becomes 198.00 × 44,255 = 8,762,490); trade subtotals are the sums of the printed lines; a "Rounding" row (demo about −44); the tender price itself is unchanged. A line can differ from the same line on a payment certificate by up to half a dinar for each unit of quantity (in the demo at most about 820 dinars; decision 24). The client's copy shows no cost, overheads, profit or waste % unless turned on; one more click before the download | The choice window; "What's new" |
| Excel bill | 11 | "GRAND TOTAL" becomes "Direct cost (materials + labour)"; new rows down to "Tender price"; "Cost per m2" becomes two rows, so row positions move. No amount changes | The "Internal cost bill" note; "What's new" |
| WhatsApp bill text | decision 18 | The "Direct cost" line is gone | "What's new" |
| Per-m² figure in the project header | 22 | "Cost / m²" (direct cost per m², demo 297,929) becomes "Tender price / m²" (demo 350,663) with "direct 297,929" under it | The new label; "What's new" |
| Cash-book totals | 20 | Less than one dinar per row that held a fraction (the demo: 44,219,996 → 44,219,995). Home shows the new cash figure for a project only after that project is next opened. The Daily summary's money line still adds the raw amounts and can differ from the cash book by one dinar until 3.3 | "What's new" |
| Company total in one currency | 20 | Each project converted at its own rate: every person reads the same figure. A newer rate in the viewer's own Price tracker no longer moves this total, so the owner's own figure can change too. A team project in another currency pair gets its right currency on Home (3.2 shows it as IQD / $) | "What's new" |
| Supplier balances | 23 | A 3.2 payment aimed at an invoice in the other currency now settles that invoice at its stored rate; the supplier's stray "Paid in advance" in the other currency disappears; "owed to suppliers" on the company overview and the overdue flag follow | The second line "= $ 1,000.00" under the payment |
| Payroll | 12 | Nothing is paid by itself; past paid weeks whose attendance was changed afterwards show "Not paid yet" | The chip itself |
| Over / under budget | 13 | Over / under and "Value of work done" show a dash on repeated places; the "Over budget" alert is not raised while repeats exist, so the bell and Home's count of alerts can drop by one | The words in its place; "What's new" |
| Schedule header | 26 | The signed figure after the word goes; a project 5 to 15 points behind with no late trade changes from amber "Behind plan" to green "On plan"; with a late trade it reads "N trades late" | "What's new" |
| Home, by permission | 30 | Money tiles, table columns, the one-currency block, the Guarantees button, the Daily summary's money lines and the card's price appear only for projects where the viewer holds the permission; a tile can be a part-sum; nothing is shown while the member record cannot be read (offline) | The small line "from 2 of 3 projects"; "What's new" |
| Room types | 16 | No figure; rooms the old rule typed wrongly show "Check type" | The mark |
| Plans damaged by 3.2 | 35, 39, 46 | Room sizes, door and window counts and their deductions return to what the drawing shows when the plan is drawn in Edit mode, with nothing edited (decision 14); a plan that holds a door or window in a wall bounding no room (in practice plans imported from Revit) also at any later save of its walls. The wall finish of a room that receives such a door or window goes down by its area. **Not repaired:** a wall that 3.2 left slanted and the room sizes it changed (delete the wall and draw it again); windows that 3.2 slid along a wall; merged rooms whose walls were moved after the damage (for those the app stops further damage and names the rooms) | One message naming the rooms and counts; Undo until the walls are next changed |
| Restored copies made before 3.2.1 | 8 | The borrowed client link is removed from the copy when the original is in the same person's list; a copy restored into another account keeps the link. The original and the client's page are untouched | One message |
| Wall lengths, existing projects | 43, 40 | No length changes. "From plan" lines now name the rule ("inside faces") and say how many metres of wall close no room and are not counted. Lengths change only when the manager switches the project in Wall settings (demo apartment: 83.30 m → 88.75 m) | The line text; the confirmation with both numbers |
| Wall lengths, new projects | 43, 40 | Centre lines once a plan has been opened in Edit (decision 17); walls closing no room counted | The bill line names the rule; the message at conversion |
| A floor that is not walls yet, in a centre-line project | 43 | Its floor-level and building-level lines stay on inside faces, even where apartments on it are already walls, until Edit is pressed on the floor (decision 17) | The line text; the conversion message with the floor's total before and after |

**The on-screen bill of quantities of an existing project in which nobody changes anything and nobody opens a plan in Edit keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Only the wording of "From plan" lines changes (the rule's name and the metres of wall that close no room), and the papers print the bill differently (rows above). This is locked by a golden-total check: the bill lines and grand total of the saved demo (`guide/state/s11.json`, which has 40 walls, 14 openings and one "From plan: inside" item) are recorded on 3.2 before any change and compared after every part.

**What people must do once, by hand** (the app cannot do these for them; the owner is told in his summary): (1) open Edit once on every plan that was changed in 3.2; until then the wrong sizes and counts stay in the bill; (2) anyone who removed a team project because of the weak-signal fault joins it again with the invite link (the app cannot bring a removed link back); (3) for each room marked "Check type", choose the right type and fill its items again; the bill stays as it is until then; (4) the accountant looks once at old supplier payments made in the other currency: the rate saved with them was never used before 3.2.1 (line 23).

## 10. The fixes, one by one

Each section is the code reader's report, complete. "Fails today because" is the reason the proving test fails on 3.2. Where a section says "see owner question" or "recommended", **section 5 gives the decision**. Where a section opens with **"Designer's correction"**, that paragraph was added after two independent readers checked this document, and it overrides the reader's text below it.
'''

TOP2 = r'''
## 11. New text

About @@NSTR@@ new or changed pieces of text, listed under "New text" in each section, plus the designer's additions and the "What's new" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, as soon as that part's wording is final (decision 25); then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.

**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4; the two spellings in doubt are تەممووز / تەمووز and کانوونی / کانونی):

- Months, January to December: کانوونی دووەم، شوبات، ئازار، نیسان، ئایار، حوزەیران، تەممووز، ئاب، ئەیلوول، تشرینی یەکەم، تشرینی دووەم، کانوونی یەکەم
- Days, Sunday to Saturday: یەکشەممە، دووشەممە، سێشەممە، چوارشەممە، پێنجشەممە، هەینی، شەممە
- Shapes: "3ی کانوونی یەکەمی 2026" (full), "3ی کانوونی یەکەم" (day and month), "شەممە 28" (payroll column), "12/26" (schedule month axis), "3/12/2026" (numbers), "07:01" (time).

**Room-name rule for "Detect from name"** (line 16; decisions 26 to 28; the word lists wait for the owner's reading). The reference is `design321/final/roomrule.js` with its 142-row table `design321/final/roomtable.js`; the app's copy is one pure function in `rules_core.js` with that table as its unit test.

1. **Fold** the name and every listed word the same way: small letters, with İ, I and ı as i; ş, ç, ğ, ü, ö as s, c, g, u, o; ي, ى and ێ as ی; ك as ک; ة and ە as ه; أ, إ, آ as ا; ۆ as و; ڵ as ل; ڕ as ر; the lengthening line (ـ), the hidden joiners and the small marks dropped. One spelling per word is then enough.
2. **Joining word**: when the name holds one (@@JOIN@@; a word needs a space on each side, a sign does not), the part before it is tried first; if that gives no type, the whole name is tried.
3. **Pair rows**, tried before everything else: a store word and a staircase word = store; a store word and a kitchen word = store; a balcony word and a kitchen word = balcony.
4. **The rows below, from the top; the first hit wins**; no hit = Other. Words in Latin letters must begin a word of the name; Arabic and Kurdish words are matched anywhere in the name, except where a note says otherwise. **Bold** = added after the second check.

@@ROOMWORDS@@

**Stop words** for the general living words (a hall for one of these uses gets no type): @@STOPWORDS@@

**"What's new" for 3.2.1** (draft; the builder may tighten the wording):

1. What you type while the app is saving is now kept and saved, as long as the page stays open. A tap during a save is answered with "Still saving" instead of silence. (A first step; saving itself becomes fast in 3.3.) [If the fallback of decision 5 is built, this line reads: While the app is saving, the screen waits and shows "Saving…"; nothing you typed is lost. (A first step; saving itself becomes fast in 3.3.)]
2. Weak signal: team projects stay in your list, and entries the server did not accept are kept in a "Not saved" list on this phone instead of disappearing.
3. Tender document: every line multiplies (quantity × rate = amount). Quantities are net; wastage is inside the rate. The client's copy shows the final price only unless you turn the breakdown on. The Excel bill is marked "Internal cost bill" and ends on the tender price. The WhatsApp bill summary no longer shows the direct cost.
4. Money: one name for each figure (Tender price, Direct cost, Cash balance); owner and accountant read the same totals; a dollar invoice paid in dinars is settled properly. Cash-book totals now add the rounded rows you see, so a total can differ from before by a dinar or a few.
5. Payroll: days added after a week was paid show as "Not paid yet", with "Pay the difference".
6. Home no longer shows money to people without the permission for it. (Hidden on screen; full separation comes in 3.3.)
7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish.
8. Plan: turning rooms into walls and moving a wall no longer change other rooms; doors and windows stay on their walls. Open Edit once on each plan changed in 3.2: the app repairs it and says what changed. New projects measure walls on centre lines once a plan has been opened in Edit; until then its bill line says "inside faces".
9. "Over / under budget" is not shown while floors or apartments are repeated, because it could not be right, and there is no "Over budget" alert meanwhile. "Expand repeats" brings both back, but it cannot be undone except from a backup.
10. On a phone: tap to choose, then drag to move. One slide no longer moves something you have not chosen. (A first step; moving and zooming the plan with two fingers come in 3.3.)
11. Schedule: work that is late is called "Late" everywhere, and the header follows its rows. A project up to 15 points behind with no late work now reads "On plan".

**Text added by the designer's corrections** (not in the readers' lists): "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." · "No access" · "Still working - try again in a moment." · "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." · "Undo brings the plan back as it was until its walls are next changed." · "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." · "inside faces: plan not turned into walls yet" · "{n} plans not turned into walls yet are on inside faces" · "Plans that are not walls yet follow when they are opened in Edit." In the Wall settings confirmation the readers' sentence "Everyone working on this project must have version 3.2." reads "… version 3.2.1 or newer."

**Repair message** (decision 14). One toast; each sentence appears only when its count is above 0, and "The bill counts them now." when b or c is: "This plan was repaired. These rooms have their own space again: {room names}. {b} doors or windows were put back on their walls. {c} doors or windows that belonged to no room were added to their rooms. The bill counts them now. {d} doors or windows belong to no room and are not in the bill. Undo brings the plan back as it was until its walls are next changed." It replaces two of the readers' texts: "The walls of this plan were repaired. These rooms have their own space again: {room names}." (line 35) and "{n} doors or windows were put back on their walls. The bill counts them again." (line 39). The reader's text "{n} doors or windows belong to no room and are not in the bill." (line 46) stays: it is the sentence of the import result, and the fourth sentence here. The other texts of lines 35 and 39 stay as they are.

## 12. Build order

Tests first throughout. Inside each part the order is the one its sections are printed in.

1. **Before anything**: record the golden totals of the demo on 3.2; add `boq/rules_core.js` + `boq/tests/rules_core.test.js` to the build as an empty skeleton; add the shared test helpers (`tests_mr/s_lib.js`: delay / offline / refuse gate; "last saved file"; "device language").
2. **Part A** — lines 32, 8, 3, 6, 5, 1. Line 1 starts with a half-hour trial in the readable build of "the redraw waits while a box is being typed in"; if it does not hold, fall back to the visible lock (decision 5).
3. **Part C** — lines 54, 17, 70, 20, 30, 18, 26, 16.
4. **Part B** — lines 31, 25, 22, 10 + 24, 11, 23, 12, 13.
5. **Part D** — golden totals and new unit cases first; then 35 (safety net, then conversion), 38, 39, 46, the repair function (decision 14), 43 + 40, 57.
6. **Last translation sweep** (the translations themselves are done part by part, decision 25); version 3.2.1 and "What's new"; crawl in four languages.
7. **Full regression** on the readable build (section 13), then the protected build, then the same again.
8. **"What changed in 3.2.1" sheet** and guide corrections (decision 15).
9. **Final review of the whole change by a fresh reviewer**, then the owner's word to publish.

## 13. Testing

- **Unit tests** (node): the existing files in `boq/tests/` (`walls_core`, `walls_join`, `walls_fit`, `plan_core`, `ifc_core`, `mreq_core`) with the new cases named in the sections, plus the new `rules_core.test.js`. `rules_core.test.js` runs itself three times with the device language set to Turkish, Arabic (Iraq) and English.
- **New browser tests** (in `SP/tests_mr/`, one per fix or pair of fixes): `s1_portal_xss`, `s2_offline_team`, `s3_restore`, `s4_refused`, `s5_queue`, `s6_typing`; `d1_tender`, `d2_excel`, `d3_payroll`, `d4_labels`, `d5_cert_acc`, `d6_repeats`, and the added block in `t5_money`; `r1_home_roles`, `r2_eng_reports`, `r3_schedule_layout`, `r4_numbers_locale`, `r5_ckb_dates`, `r6_room_type`, `r7_money_agree`, `r8_schedule_words`; `w_g1_convert`, `w_g4_move`, `w_g5_openings`, `w_rev05_import`, `w_g13_measure`, `p9_touch`.
- **Each new test is run on the untouched 3.2 build first and must fail for the reason written in its section.** A test that passes on 3.2 is wrong and is rewritten.
- **Golden totals**: demo bill lines and grand total identical to 3.2 after every part.
- **Existing regression**: `SP/regress2.sh … regress7.sh`, `regress32.sh` (they run `tests_mr/t1–t8`, `p1–p8`, `w1–w8` and the older suites), and the four-language crawl `t8_crawl.js`. The 66 existing unit tests pass on 3.2 today (ifc 6, mreq 18, plan 12, walls_core 18, walls_fit 5, walls_join 7). Existing scripts that change with a fix are listed in section 8, item 17.
- **Readable and protected builds**: the whole set on both; the protected build must give the same results.
- **Phone size and right-to-left** for every changed screen; device language Arabic (Iraq) and Turkish for the number and date work.
- **Not testable here, said plainly**: how the real server answers a reset invite link (line 3; decision 21 covers both answers), whether the published page blocks inline handlers (line 32), and anything else the mock database cannot show. The fixes are chosen to be safe either way; the owner is told what was not provable locally.

## 14. Left to the builder

- Exact wording of messages within the meaning given, and their Arabic, Kurdish and Turkish.
- Names of helper functions and CSS classes (the names here are suggestions, except where a test names them).
- The look of the new small pieces (chips, the "Saving…" sign, the "Not saved" list, the tender choice window) within today's design; each must work on a phone, in the dark theme and right-to-left.
- Whether small helpers live in `rules_core.js` or beside their only caller, as long as every pure rule has a unit test.
- The order of fixes **inside** a part where the sections do not depend on each other.

## 15. Not verified yet (to settle while building, before each fix)

**Settled since by the check of this document** (second reader, in the code): the live copies of `loadProjects`, `guard` and `render`; the project record's "Key" fields; that a version of 32.1 breaks nothing but `verLabel` and `t9d_version.js`; that every test input and helper named here exists (`h.store`, `h.downloads` in `tests_mr/mr_lib.js`); that the two new-project paths (`actions.js:50`, `features3.js:777`) are the only ones besides restore. Of the readers' open points below, the WhatsApp bill text is decision 18, the Saturday wage import is a non-goal, and the unwalled plans of line 43 are decision 17.

**The second check** (13 December 2026: one reader for whether the corrections landed, one for the owner's summary) is saved in `design321/recheck/result.json`. Its findings are worked into decisions 3, 5, 6, 8, 14, 17 and 20 to 24, the new decisions 27 and 28, section 8 (items 9, 14, 15, 17), section 9, section 11 and the corrections at the top of lines 1, 3, 5, 10, 16, 17, 20, 23, 25, 30, 35, 39, 43 and 46.

@@UNVERIFIED@@

## 16. Open with the owner

@@OPEN@@
'''

# ---------- generated pieces ----------
scope = ['| Part | Line | Fault | Size | Cure or stop-gap | Proving test |', '|---|---|---|---|---|---|']
for k in 'abcd':
    for ln in ORDER[k]:
        f = by[ln][1]
        tf = (f['test'].get('file') or '').replace('SP/', '').split(' (')[0]
        scope.append('| %s | %d | %s | %s | %s | `%s` |' % (PART[k][0], ln, NAME[ln], f['size'], 'Stop-gap' if f['fits321'] == 'stopgap' else 'Cure', tf))
SHARED_FIX = "**Corrections to the lists above (after the check).** The repair step serves lines 35, 39 **and 46** and is the function `wlRepair` of decision 14. The Home overview is touched by five lines (section 8, item 3). `oneOf` is also used at `features10.js:171`. `loadProjects` is edited four times (section 8, item 1). The `ACT.plEdit` wrapper is at `features30.js:75` wherever these lists and the sections of lines 35 and 39 say 73."
stops = ['- **Line %d** — %s.' % (ln, STOPGAP_WHY[ln]) for k in 'abcd' for ln in ORDER[k] if by[ln][1]['fits321'] == 'stopgap']

shared = []
for k in 'abcd':
    shared.append('**Part %s — %s**' % PART[k])
    shared.append('')
    for s in d[k]['shared']:
        shared.append('- ' + s.strip())
    shared.append('')

unver = []
for k in 'abcd':
    n = (d[k].get('notes') or '').strip()
    if n:
        unver.append('**Part %s — the reader\'s own notes**' % PART[k][0])
        unver.append('')
        unver.append(n)
        unver.append('')

if ANS.get('open_md'):
    open_md = ANS['open_md']
else:
    open_md = '''Five things only he can say. The document is written with the recommended answer to each; it is updated when he answers.

1. **All 30 lines in 3.2.1, or a smaller first batch?** Recommended: all 30. Other ways: parts A, B and C first (23 fixes) and the seven plan fixes as 3.2.2; or only the small ones first (13 of the 15: line 10 must wait for line 24, and line 40 for line 43; section 8, item 13).
2. **Tender paper: when the lines add up a few dinars away from the tender price** (the demo: 273,152,331 against 273,152,287). Recommended (A): the app's tender price stands and the paper prints one small "Rounding" row above it, so the paper ends on the same price as Home and the certificates. Other ways: (B) no Rounding row, the paper ends on the sum of its own lines (273,152,331) while the app, Home and the certificates say 273,152,287: two tender prices for one project; (C) keep today's exact amounts and print a rounded rate with the note "rates are rounded": no Rounding row, and every tender line equals the same line on the certificate to the dinar, but most lines are still a few dinars off on a calculator, so the fault is only made smaller. Making the tender price itself the sum of rounded lines everywhere is the 3.3 item "one rounded rate" (decision 24), because it would move issued certificates.
3. **Projects 3.2 already damaged** (plans with merged rooms, doors and windows that fell off walls, restored copies holding the original's client link). Recommended: repair when the plan is drawn in Edit (or the copy is opened), with a message naming what changed, and Undo for plans (decision 14). Other ways: only mark them and offer a "Repair" button; or leave them. With either of those two, one part still cannot be held back: in a project imported from Revit with 3.2 the doors and windows that were left out are added to the bill at the next save of that plan, with a message. And restored copies then keep the original's client link, so turning it off in the copy still deletes the original's client page.
4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them? Two are in doubt: تەممووز (also written تەمووز) and کانوونی (also written کانونی). With them he is shown, to read when convenient, the Arabic and Kurdish room-name words used by "Detect from name" (line 16), the new ones marked; a wrong word there mistypes rooms silently. The Turkish words are ordinary dictionary words and are not read by a Turkish speaker yet.
5. **"Guest room"** (Guest room, غرفة الضيوف, ژووری میوان): the room where guests sit, or a bedroom for guests? Recommended: the room where guests sit (Living room), in every language. Other ways: a bedroom in every language; or a bedroom in English and a sitting room in Arabic and Kurdish (decision 28).

He is also told plainly: that five of the 30 are stop-gaps until 3.3 (lines 1, 5, 13, 30, 57); that the "kept and saved" part of line 1 is not tried yet and has a fallback (decision 5); that line 43 measures a plan on centre lines only once it has been opened in Edit (decision 17); that tender lines and certificate lines can differ by up to half a dinar for each unit of quantity until 3.3 (decision 24); and what his people must do once by hand (section 9).'''

status = ANS.get('status', "checked twice by independent readers and corrected; waiting for the owner's answers to five questions and his approval")
owner_answers = ANS.get('owner_md', '')

doc = TOP
doc = doc.replace('@@STATUS@@', status).replace('@@NS@@', str(nS)).replace('@@NM@@', str(nM))
doc = doc.replace('@@NSTOP@@', str(nStop)).replace('@@NCURE@@', str(30 - nStop))
doc = doc.replace('@@SCOPE@@', '\n'.join(scope)).replace('@@STOPS@@', '\n'.join(stops)).replace('@@SHARED@@', '\n'.join(shared) + '\n' + SHARED_FIX)
doc = doc.replace('@@OWNER_ANSWERS@@', owner_answers)
w(doc)

for k in 'abcd':
    w('')
    w('### Part %s — %s' % PART[k])
    w('')
    for ln in ORDER[k]:
        f = by[ln][1]
        w('#### Line %d — %s' % (ln, NAME[ln]))
        w('')
        w('*Review ids: %s · Size %s · %s*' % (', '.join(f['ids']), f['size'], 'Stop-gap' if f['fits321'] == 'stopgap' else 'Cure'))
        w('')
        para("Designer's correction (after the check).", FIXNOTE.get(ln))
        para('Cause.', f['cause'])
        bullets('Where (live code)', f['where'])
        para('Fix.', f['fix'])
        para('Considered and not chosen.', f.get('alternative'))
        t = f['test']
        para('Proving test (%s).' % (t.get('kind') or 'test'), '`%s`' % (t.get('file') or ''))
        para('It asserts:', t.get('asserts') if isinstance(t.get('asserts'), str) else '; '.join(t.get('asserts') or []))
        para('Fails today because', t.get('failsToday'))
        para('Old projects and stored data.', f['dataCompat'])
        bullets('New text', f['strings'])
        para('Guide.', f.get('guide'))
        para('Risk and what to re-test.', f['risk'])
        para('Why it fits 3.2.1.', f.get('why'))
        para('Where the review was off.', f.get('reviewersWrong'))
        para('Waits for 3.3.', f['leftFor33'])
    if k == 'a':
        bullets('Other places in part A where a stored value reaches the page unescaped (all fixed with line 32)', d['a'].get('otherUnescaped'))

RW = json.load(open(S + '/design321/roomwords.json'))
def _wd(x):
    return '**%s**' % x[1:] if x.startswith('+') else x
rw = ['| Row | English and Turkish | Arabic | Kurdish | Notes |', '|---|---|---|---|---|']
for r in RW['rows']:
    rw.append('| %s | %s | %s | %s | %s |' % (r['label'], ', '.join(_wd(x) for x in r['latin']), '، '.join(_wd(x) for x in r['arabic']), '، '.join(_wd(x) for x in r['kurdish']), r.get('note', '')))
stopw = ', '.join(RW['stop']['latin']) + '; ' + '، '.join(RW['stop']['arabic']) + '; ' + '، '.join(RW['stop']['kurdish']) + '.'
joinw = ', '.join(RW['join'])
t2 = TOP2.replace('@@ROOMWORDS@@', '\n'.join(rw)).replace('@@STOPWORDS@@', stopw).replace('@@JOIN@@', joinw).replace('@@NSTR@@', str(nStr)).replace('@@UNVERIFIED@@', '\n'.join(unver)).replace('@@OPEN@@', open_md)
w(t2)

path = S + '/design321/fourth/design_third.md'
open(path, 'w').write('\n'.join(out) + '\n')
txt = open(path).read()
print('written', path, len(txt), 'chars,', txt.count('\n'), 'lines; S', nS, 'M', nM, 'stopgaps', nStop, 'strings', nStr)
left = [m for m in ('@@',) if m in txt]
print('placeholders left:', left)
