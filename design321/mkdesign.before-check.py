#!/usr/bin/env python3
# Builds docs/2026-12-06-v321-design.md : hand-written design + one section per fault taken in full from scout.json
import json, os, sys

S = '/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad'
d = json.load(open(S + '/design321/scout.json'))
ANS = {}
if os.path.exists(S + '/design321/owner_answers.json'):
    ANS = json.load(open(S + '/design321/owner_answers.json'))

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

Owner: Bawar Abbas · Written 6 December 2026 · Status: **@@STATUS@@**

Sources: the complete review list the owner holds (`audit33/BABY-3.3-review-findings-complete.pdf`, 105 lines; "line N" below is a line of that list), the reviewers' saved results (`audit33/merged/*.json`), and four code readers' reports on the 30 lines chosen for this release (`design321/scout.json`). All paths are under the work folder `SP = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad`; the app's source is `SP/boq/`.

## 1. Why

Eleven reviewers went over version 3.2 and found 242 things. Most are about the look and about the engine under it, and those wait for version 3.3. But some are dangerous **today**, in the published app: a size typed while the app is saving is silently dropped; entries made on site with no signal are thrown away when the server refuses them; a comment typed in the client link can run as code on the office screens; the tender paper has lines that do not multiply and always shows the client the profit; owner and accountant read different company totals; a buyer sees the company's money on Home; turning a plan into walls changes room sizes, and so the bill.

The owner decided (6 Dec 2026) to put those right **first, in today's look**, as version 3.2.1, before the new look is built on a safer engine (3.3) and the extra styles and client portal follow (3.4).

A line of the list is in 3.2.1 when it is both **dangerous** (a wrong number on a paper or in the bill, lost work, a security hole, a person seeing what they may not) and **small** (it can be cured, or at least made safe, without rebuilding the part it sits in).

## 2. Goals, non-goals, anti-goals

### Goals — what people get
1. **Nothing typed or entered is lost without a word** (lines 1, 5, 6, 3).
2. **The client link cannot be used against the office**, and a restored copy cannot touch the original's client page (lines 32, 8).
3. **Papers that leave the office are right** and show the client only what the manager chose (lines 10, 24, 11, 31).
4. **Money figures agree with each other and are named for what they are** (lines 12, 23, 25, 22, 20, 13).
5. **Each person sees only the money their permissions allow** (lines 30, 18).
6. **Numbers and dates look the same on every phone**, and Kurdish dates are written in Kurdish (lines 17, 70).
7. **The schedule screen is readable and its words agree; room types are detected right** (lines 54, 26, 16).
8. **The plan does not damage rooms**: turning rooms into walls and moving walls leave other rooms alone; doors and windows stay on their walls and in the bill; wall lengths follow the rule the owner chose; on a phone a slide of the finger cannot move a room (lines 35, 38, 39, 46, 43, 40, 57).

### Non-goals (they wait, see each fix's "Waits for 3.3")
- The new look (Model Space), the styles, the sheet-style papers, the hidden-line 3D style: 3.3 and 3.4.
- The engine work: a save queue, two people editing one project, named slots instead of searching the page text, retiring the 3.1 plan editor, splitting the data by permission on the server side.
- The Revit import rework (line 48 and the other Revit lines not listed here). The owner's real "IFC4 Reference View" file is **not** needed for 3.2.1.
- The other 75 lines of the list.
- New features of any kind.

### Anti-goals — these would make 3.2.1 a failure even if every test passes
- **A total that changes by itself.** No figure in an existing project may change unless the old figure was the fault itself, and then the app says so in a message at the moment it changes (section 9 lists every such case).
- **A bulk rewrite of stored data.** Nothing is migrated. Records only gain optional fields; old records without them behave as before.
- **Losing the protection against double taps.** Today "one save at a time" also stops two certificates or two floors being made by a double tap. That protection stays.
- **A stop-gap dressed as a cure.** Five lines are stop-gaps; each is called that here, in "What's new" and to the owner.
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
- **Version.** `APP_VER` (`features20.js:13`) becomes `32.1`; `verLabel` shows it as "3.2.1" and keeps showing 32 as "3.2" and 33 as "3.3"; the once-only "What's new" window (`babyVerSeen`) therefore opens once for 3.2.1. (My call.)

## 4. Approaches considered

**How to split the work into releases** (asked 6 Dec 2026; the owner picked the first):

| | Approach | Gives | Costs |
|---|---|---|---|
| **1 — picked** | Urgent fixes (3.2.1) → new look on a safer engine (3.3) → styles and portal (3.4) | The dangerous faults stop soonest; each release is small enough to test fully | Three rounds of testing and publishing; the new look comes second |
| 2 | Every safety and number fix first, then the look | All numbers right before any redesign | A long wait for anything visible; many fixes would be written on parts 3.3 rebuilds anyway |
| 3 | The look first | The impressive part first | People keep losing typed sizes and sending wrong papers meanwhile |
| 4 | Everything in one release | One round | Too large to test; one late fault holds back everything |

**How to treat each fault inside 3.2.1.** For each line the readers looked for (a) a contained cure in today's code, (b) a stop-gap that makes the fault harmless or visible until 3.3 cures it, or (c) leaving it. All 30 lines got (a) or (b): @@NCURE@@ cures and @@NSTOP@@ stop-gaps. Where a reviewer's own suggested fix would have been wrong or incomplete, the section says so under "Where the review was off".

**Size.** The owner was told "about 20 faults". Reading the code showed that all 30 candidate lines fit: @@NS@@ are small (a few lines to an hour or two each, with the test) and @@NM@@ are medium (half a day to a day each, with the test). Whether all 30 go in, or a smaller first batch, is the owner's to say (section 16, question 1); this document is written for all 30 and each fix stands on its own, so any of them can be left out without touching the others except where section 8 says two lines share a piece.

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
3. **Excel bill** (line 11): stays an internal paper, now marked "Internal cost bill … For the client use the Tender document" and ending on the tender price. A client version of the Excel bill waits for 3.3.
4. **A dollar invoice paid in dinars** (line 23): the person enters the dinars actually paid and the rate agreed with the supplier; before saving, the window shows what it settles ("Settles $ 1,000.00 …"). The cash book keeps the real money paid.
5. **Typing while the app saves** (line 1): what is typed is kept and applied when the running save ends; taps and plan gestures during a save are refused **visibly** ("Still saving - try again in a moment.") with a "Saving…" sign. If keeping the typed box alive proves unreliable in the first trial, the fallback is the visible lock alone.
6. **A full phone** (line 5): the app deletes its offline *reading* copies, with a message, to keep the person's unsent entries.
7. **Home never shows a person more money than the projects themselves show them** (line 30); a tile that has nothing to show is not drawn (never drawn as zero).
8. **One way of writing numbers in all four languages**: 273,152,287 and 194.7 (line 17). Turkish users get the same marks as everyone; a company whose people use several languages reads one figure one way. With the Arabic-numerals switch on: ٢٧٣٬١٥٢٬٢٨٧ and ١٩٤٫٧.
9. **Room types** (line 16): rooms already typed by the old rule are **marked** "Check type"; the app never changes a priced room by itself.
10. **"Late"** (line 26) keeps today's rule: more than 15 points behind plan. Only the header stops contradicting its rows, and one word is used for work that is late.
11. **Walls that close no room** (line 40) follow the same switch as centre lines: counted in centre-line projects; in inside-face projects today's totals stay and the bill line says how many metres are not counted.
12. **Over / under budget** (line 13) is not shown while floors or apartments are repeated, because it cannot be right; "Expand repeats" brings it back.
13. **Money in the cash book is added as shown** (line 20): each row is rounded to what is displayed and the totals add the rounded rows, so tiles, Total row, Home and Excel agree to the dinar. Existing totals can move by less than one dinar per row that held a fraction.
14. **One repair step when Edit is pressed on a plan** covers three kinds of 3.2 damage (lines 35, 39, 46): overlapping walls are tidied when that gives every room its own space again; doors and windows that fell off are put back on their walls; imported doors and windows that belong to no room are given to their rooms. One save, one message naming what changed, and Undo takes it back. (This is the recommended answer to question 3 in section 16; if he answers differently this item changes.)
15. **Guides**: 3.2.1 gets a short "What changed in 3.2.1" sheet in English, Arabic and Kurdish, and the existing guides are corrected only where they name a button or label that no longer exists. All guide pictures are retaken in 3.3, when the look changes anyway.
16. **Build order**: part A, then C, then B, then D (section 12), so the riskiest change (line 1) is exercised by every later test.

## 6. Scope: the 30 lines

"Cure" = the fault ends. "Stop-gap" = it is made harmless or visible now and cured in 3.3. Size S = small, M = medium.

@@SCOPE@@

Stop-gaps and why they cannot be cures yet:

@@STOPS@@

## 7. Shared pieces (built once, used by several fixes)

@@SHARED@@

## 8. Where two fixes meet (read before planning)

1. **`loadProjects` (`features3.js:646-651`) is edited by lines 3, 20 and 30.** Do them in that order. Line 3 separates "no connection" from "really gone"; line 20 copies the team project's rate and currency pair onto the Home list; line 30 reads the member record for permissions. After each, rerun the tests of the earlier ones (`s2_offline_team`, `r7_money_agree`, `r1_home_roles`).
2. **`guard` (`actions.js:847`, wrapped at `features4.js:315` and `features20.js:46`) is edited by lines 6 and 1.** Line 6 changes the catch branch (message, reload); line 1 changes entry and exit (kept changes, visible refusal). Write line 6 first, then line 1 as one combined rewrite. `errSentence` (line 6) is also used by line 5.
3. **The Home overview (`features9.js:245-266`, `features21.js:190-197`) is touched by lines 20, 30, 22 and 25.** Lines 20 and 30 go in one sitting (part C); the label changes of 22 and 25 follow in part B on the already-changed code.
4. **One cash-balance figure.** After line 20 the demo's cash balance is **IQD 44,219,995** everywhere (56,454,683 − 12,234,688); 3.2 shows 44,219,996 in some places. Part C is built before part B, so the label test of lines 25 and 22 (`d4_labels`) asserts 44,219,995 and "the same figure on Home and in the cash book".
5. **Papers use the new number and date functions.** `tenderLine` (line 10), the tender cover and the Excel heading (lines 24, 11) print through `nf` (line 17) and `dFmt` (lines 17, 70). Part C's lines 17 and 70 are therefore built before part B.
6. **The tender download gains one click** (line 24). Older test and review scripts that click `[data-act=tender]` and expect a file at once must press "Download" in the new window; change the shared helper once.
7. **Words for late** (line 26): tests and guide text that quote "Behind plan", "Behind", "Behind schedule" or "Task overdue" are updated with that fix.
8. **Plan: one option object for measuring.** Lines 43 and 40 both extend `wcKinds`/`wcTotals`. With no option, and with `measure:'clear'`, the result must deep-equal today's on every fixture; the 3D view and `wlFloorTotals` also read `wcKinds` and must see no change.
9. **Plan: one repair step on Edit** (`ACT.plEdit` wrapper, `features30.js:73`) serves lines 35, 39 and 46 (decision 14): one write, one message.
10. **Wall move** (line 38) is reached by dragging, by typing a temporary dimension and by typing a saved dimension, and on a phone through the new touch rule (line 57): test all four after both are in.
11. **New wage payments are whole dinars** (line 20); the "Pay the difference" payment of line 12 follows the same rule.
12. **Line 8 strips every field whose name ends in "Key"** from a restored copy. Before building, list the project record's fields that end in "Key" and confirm they are only the four links (clientKey, shareKey, siteKey, teamKey).

## 9. Old projects and stored data

**Nothing is rewritten in bulk.** These optional fields are new; a record without them behaves exactly as in 3.2:

| Where | New field | Meaning |
|---|---|---|
| Project | `wallMeasure: 'centre'` | Written only by the two "new project" paths; absent = inside faces (today's rule). Copies, restored backups, team copies and currency conversion keep what the source had. |
| Project | `clientKeyAt` | Stamp on client links made from 3.2.1 on, so a link created inside a restored copy is never taken for a borrowed one. |
| Supplier payment | `forCur` | The currency of the row the payment window was opened for. |
| Wage payment | `extra: true` | A "difference" payment; a week may now hold more than one payment per worker. |
| Plan opening | one flag | A door or window in a wall that bounds no room: counted in the room, not deducted from its wall finish (line 46). |
| Device only | `babyT_<key>`, `babyQx_<uid>` | Last known card of a team project; the list of refused entries. Offline queue entries may carry a `reason`. |

A plan may also gain one short joining wall when a wall is moved at a plain split (line 38); older app versions read it as an ordinary wall.

**Every case where a figure an existing project shows can differ after 3.2.1**, and how the person learns of it:

| Case | Line | What changes | How the person is told |
|---|---|---|---|
| Number and date wording | 17, 70 | Marks and month names only; no amount | "What's new" |
| Cash-book totals | 20 | Less than one dinar per row that held a fraction (the demo: 44,219,996 → 44,219,995) | "What's new" |
| Company total in one currency | 20 | Each project converted at its own rate: the accountant's figure becomes the owner's | "What's new" |
| Supplier balances | 23 | A 3.2 payment aimed at an invoice in the other currency now settles that invoice at its stored rate | The second line "= $ 1,000.00" under the payment |
| Payroll | 12 | Nothing is paid by itself; past paid weeks whose attendance was changed afterwards show "Not paid yet" | The chip itself |
| Over / under budget | 13 | Not shown while repeats exist | The words in its place, and "What's new" |
| Plans damaged by 3.2 | 35, 39, 46 | Room sizes, door and window counts and their deductions return to what the drawing shows, when Edit is pressed | One message naming the rooms and counts; Undo |
| Restored copies made before 3.2.1 | 8 | The borrowed client link is removed from the copy; the original and the client's page are untouched | One message |
| New projects only | 43, 40 | Walls measured on centre lines; walls closing no room counted | The bill line names the rule |

**The bill of quantities of an existing project that nobody edits gives exactly the same lines and grand total as in 3.2.** This is locked by a golden-total check: the bill lines and grand total of the saved demo (`guide/state/s11.json`) are recorded on 3.2 before any change and compared after every part.

## 10. The fixes, one by one

Each section is the code reader's report, complete. "Fails today because" is the reason the proving test fails on 3.2. Where a section says "see owner question" or "recommended", **section 5 gives the decision**.
'''

TOP2 = r'''
## 11. New text

About @@NSTR@@ new or changed pieces of text, listed under "New text" in each section, plus the "What's new" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, after that part's wording is final; then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.

**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4):

- Months, January to December: کانوونی دووەم، شوبات، ئازار، نیسان، ئایار، حوزەیران، تەممووز، ئاب، ئەیلوول، تشرینی یەکەم، تشرینی دووەم، کانوونی یەکەم
- Days, Sunday to Saturday: یەکشەممە، دووشەممە، سێشەممە، چوارشەممە، پێنجشەممە، هەینی، شەممە
- Shapes: "3ی کانوونی یەکەمی 2026" (full), "3ی کانوونی یەکەم" (day and month), "شەممە 28" (payroll column), "12/26" (schedule month axis), "3/12/2026" (numbers), "07:01" (time).

**"What's new" for 3.2.1** (draft; the builder may tighten the wording):

1. What you type while the app is saving is no longer lost. A "Saving…" sign shows when to wait.
2. Weak signal: team projects stay in your list, and entries the server did not accept are kept in a "Not saved" list instead of disappearing.
3. Tender document: every line multiplies (quantity × rate = amount), and the client's copy shows the final price only unless you turn the breakdown on.
4. Money: one name for each figure (Tender price, Direct cost, Cash balance); owner and accountant read the same totals; a dollar invoice paid in dinars is settled properly.
5. Payroll: days added after a week was paid show as "Not paid yet", with "Pay the difference".
6. Home shows money only to people who are allowed to see it.
7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish.
8. Plan: turning rooms into walls and moving a wall no longer change other rooms; doors and windows stay on their walls. New projects measure walls on centre lines.
9. "Over / under budget" is not shown while floors or apartments are repeated, because it could not be right. Press "Expand repeats" to see it.
10. On a phone: tap to choose, then drag to move. A slide of the finger no longer moves a room.

## 12. Build order

Tests first throughout. Inside each part the order is the one its sections are printed in.

1. **Before anything**: record the golden totals of the demo on 3.2; add `boq/rules_core.js` + `boq/tests/rules_core.test.js` to the build as an empty skeleton; add the shared test helpers (`tests_mr/s_lib.js`: delay / offline / refuse gate; "last saved file"; "device language").
2. **Part A** — lines 32, 8, 3, 6, 5, 1. Line 1 starts with a half-hour trial in the readable build of "the redraw waits while a box is being typed in"; if it does not hold, fall back to the visible lock (decision 5).
3. **Part C** — lines 54, 17, 70, 20, 30, 18, 26, 16.
4. **Part B** — lines 31, 25, 22, 10 + 24, 11, 23, 12, 13.
5. **Part D** — golden totals and new unit cases first; then 35 (safety net, then conversion), 38, 39, the repair on Edit, 46, 43 + 40, 57.
6. **Translations** of all new text (Arabic, Kurdish, Turkish); version 3.2.1 and "What's new"; crawl in four languages.
7. **Full regression** on the readable build (section 13), then the protected build, then the same again.
8. **"What changed in 3.2.1" sheet** and guide corrections (decision 15).
9. **Final review of the whole change by a fresh reviewer**, then the owner's word to publish.

## 13. Testing

- **Unit tests** (node): the existing files in `boq/tests/` (`walls_core`, `walls_join`, `walls_fit`, `plan_core`, `ifc_core`, `mreq_core`) with the new cases named in the sections, plus the new `rules_core.test.js`. `rules_core.test.js` runs itself three times with the device language set to Turkish, Arabic (Iraq) and English.
- **New browser tests** (in `SP/tests_mr/`, one per fix or pair of fixes): `s1_portal_xss`, `s2_offline_team`, `s3_restore`, `s4_refused`, `s5_queue`, `s6_typing`; `d1_tender`, `d2_excel`, `d3_payroll`, `d4_labels`, `d5_cert_acc`, `d6_repeats`, and the added block in `t5_money`; `r1_home_roles`, `r2_eng_reports`, `r3_schedule_layout`, `r4_numbers_locale`, `r5_ckb_dates`, `r6_room_type`, `r7_money_agree`, `r8_schedule_words`; `w_g1_convert`, `w_g4_move`, `w_g5_openings`, `w_rev05_import`, `w_g13_measure`, `p9_touch`.
- **Each new test is run on the untouched 3.2 build first and must fail for the reason written in its section.** A test that passes on 3.2 is wrong and is rewritten.
- **Golden totals**: demo bill lines and grand total identical to 3.2 after every part.
- **Existing regression**: `SP/regress2.sh … regress7.sh`, `regress32.sh` (they run `tests_mr/t1–t8`, `p1–p8`, `w1–w8` and the older suites), and the four-language crawl `t8_crawl.js`.
- **Readable and protected builds**: the whole set on both; the protected build must give the same results.
- **Phone size and right-to-left** for every changed screen; device language Arabic (Iraq) and Turkish for the number and date work.
- **Not testable here, said plainly**: how the real server answers a reset invite link (line 3), whether the published page blocks inline handlers (line 32), and anything else the mock database cannot show. The fixes are chosen to be safe either way; the owner is told what was not provable locally.

## 14. Left to the builder

- Exact wording of messages within the meaning given, and their Arabic, Kurdish and Turkish.
- Names of helper functions and CSS classes (the names here are suggestions, except where a test names them).
- The look of the new small pieces (chips, the "Saving…" sign, the "Not saved" list, the tender choice window) within today's design; each must work on a phone, in the dark theme and right-to-left.
- Whether small helpers live in `rules_core.js` or beside their only caller, as long as every pure rule has a unit test.
- The order of fixes **inside** a part where the sections do not depend on each other.

## 15. Not verified yet (to settle while building, before each fix)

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
    open_md = '''Four things only he can say. The document is written with the recommended answer to each; it is updated when he answers.

1. **All 30 lines in 3.2.1, or a smaller first batch?** Recommended: all 30.
2. **Tender paper: when the lines add up a few dinars away from the tender price** (the demo: 273,152,331 against 273,152,287). Recommended: the app's tender price stands and the paper prints one small "Rounding" row above it. The other way: the tender price becomes the sum of the printed lines, which changes the price by a few dinars everywhere (Home, certificates, saved versions).
3. **Projects 3.2 already damaged** (plans with merged rooms, doors and windows that fell off walls, restored copies holding the original's client link). Recommended: repair when the plan's Edit is pressed (or the copy is opened), with a message naming what changed, and Undo for plans (decision 14). Other ways: only mark them and offer a "Repair" button; or leave them.
4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them?'''

status = ANS.get('status', "written; a fresh reader is checking it before it goes to the owner")
owner_answers = ANS.get('owner_md', '')

doc = TOP
doc = doc.replace('@@STATUS@@', status).replace('@@NS@@', str(nS)).replace('@@NM@@', str(nM))
doc = doc.replace('@@NSTOP@@', str(nStop)).replace('@@NCURE@@', str(30 - nStop))
doc = doc.replace('@@SCOPE@@', '\n'.join(scope)).replace('@@STOPS@@', '\n'.join(stops)).replace('@@SHARED@@', '\n'.join(shared))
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

t2 = TOP2.replace('@@NSTR@@', str(nStr)).replace('@@UNVERIFIED@@', '\n'.join(unver)).replace('@@OPEN@@', open_md)
w(t2)

path = S + '/docs/2026-12-06-v321-design.md'
open(path, 'w').write('\n'.join(out) + '\n')
txt = open(path).read()
print('written', path, len(txt), 'chars,', txt.count('\n'), 'lines; S', nS, 'M', nM, 'stopgaps', nStop, 'strings', nStr)
left = [m for m in ('@@',) if m in txt]
print('placeholders left:', left)
