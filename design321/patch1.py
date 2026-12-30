p='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/mkdesign.py'
t=open(p).read()
def rep(a,b,count=1):
    global t
    n=t.count(a)
    assert n==count, ('expected %d, found %d: %s'%(count,n,a[:70]))
    t=t.replace(a,b)

# ---- goals / anti-goals / non-goals
rep("1. **Nothing typed or entered is lost without a word** (lines 1, 5, 6, 3).",
    "1. **Nothing typed or entered is dropped silently while the page stays open** (lines 1, 5, 6, 3).")
rep("3. **Papers that leave the office are right** and show the client only what the manager chose (lines 10, 24, 11, 31).",
    "3. **Papers that leave the office are right** and show the client only what the manager chose (lines 10, 24, 11, 31, and the WhatsApp bill text, decision 18).")
rep("5. **Each person sees only the money their permissions allow** (lines 30, 18).",
    "5. **Each person sees on screen only the money their permissions allow** (lines 30, 18). The download itself is split by permission in 3.3.")
rep("on a phone a slide of the finger cannot move a room (lines 35, 38, 39, 46, 43, 40, 57).",
    "on a phone one slide of a finger cannot move something that has not been chosen (lines 35, 38, 39, 46, 43, 40, 57).")
rep("unless the old figure was the fault itself, and then the app says so in a message at the moment it changes (section 9 lists every such case).",
    "unless the old figure was the fault itself, and then the person is told, in the way section 9 lists for each case.")
rep("- The other 75 lines of the list.\n",
    "- The other 75 lines of the list.\n- Imported wage payments whose date falls on a Saturday showing that whole week as paid (found beside line 12, `features12.js:89`): 3.3.\n")

# ---- version
rep('''- **Version.** `APP_VER` (`features20.js:13`) becomes `32.1`; `verLabel` shows it as "3.2.1" and keeps showing 32 as "3.2" and 33 as "3.3"; the once-only "What's new" window (`babyVerSeen`) therefore opens once for 3.2.1. (My call.)''',
    '''- **Version.** `APP_VER` (`features20.js:13`) becomes `32.1`. `verLabel` (`features20.js:15`) is rewritten so that 32.1 shows "3.2.1", 32 shows "3.2" and 33 shows "3.3" (today's formula, `(n/10).toFixed(1)`, would print "3.2" for 32.1). `RELEASES` gets a new first entry `{v:32.1, items: the lines of section 11}`; `whatsNew()` shows `RELEASES[0]`. `tests_mr/t9d_version.js` (run by `regress32.sh`) is updated to expect "v3.2.1", "Version 3.2.1", the older list starting "Version 3.2", and `babyVerSeen` "32.1". Nothing else reads the number: the only comparison is `seen>=APP_VER` (`features20.js:99`), so the once-only "What's new" window opens once for 3.2.1; stored `ver` values are only printed through `verLabel`. (My call; checked in the code by the second reader.)''')

# ---- size sentence
rep("so any of them can be left out without touching the others except where section 8 says two lines share a piece.",
    "so any of them can be left out without touching the others, except the pairs that must travel together (section 8, item 13).")

# ---- decisions
rep('''7. **Home never shows a person more money than the projects themselves show them** (line 30); a tile that has nothing to show is not drawn (never drawn as zero).''',
    '''7. **Home never shows a person more money than the projects themselves show them** (line 30): the tiles, the table columns, the one-currency block, the Guarantees button, the money lines of the Daily summary, and the project card's total and per-m² figure (drawn only when the viewer holds the "prices" permission for that project; `r1_home_roles` gains a member without it). A tile that has nothing to show is not drawn (never drawn as zero). Alert counts on Home still include money alerts as a bare number until 3.3.''')
rep('''10. **"Late"** (line 26) keeps today's rule: more than 15 points behind plan. Only the header stops contradicting its rows, and one word is used for work that is late.''',
    '''10. **"Late"** (line 26) keeps today's rule: more than 15 points behind plan. The header stops contradicting its rows, and one word is used for work that is late. One visible change follows: a project 5 to 15 points behind with no late trade now reads green "On plan" where 3.2 showed amber "Behind plan", and the signed figure after the word is dropped.''')
rep('''14. **One repair step when Edit is pressed on a plan** covers three kinds of 3.2 damage (lines 35, 39, 46): overlapping walls are tidied when that gives every room its own space again; doors and windows that fell off are put back on their walls; imported doors and windows that belong to no room are given to their rooms. One save, one message naming what changed, and Undo takes it back. (This is the recommended answer to question 3 in section 16; if he answers differently this item changes.)''',
    '''14. **Damage 3.2 already did to plans** (lines 35, 39, 46). One function, `wlRepair(scope)`: (a) tidies overlapping walls when that gives every room its own space again (35); (b) puts doors and windows whose place lies beyond their wall back on the wall that holds their point (39); (c) rebuilds the rooms' door and window lists with the line-46 rule. One `wlWrite`, one message naming the rooms and the counts. It runs once per plan per session, at the moment that plan is shown in Edit mode: when Edit is pressed (`ACT.plEdit` wrapper, `features30.js:75`) **and** when another floor or apartment is chosen in the tree while Edit is already on (`ACT.select`, `actions.js:759`, does not leave Edit mode). Undo takes the repair back, but every later save of that plan's walls keeps openings on walls and rebuilds the rooms' lists again, so the message ends "Undo brings the plan back as it was until its walls are next changed." As a net for any path that saves a plan without that moment, the `wlWrite` wrapper (`features30.js:239`, which runs `wlSyncOpenings` after every plan save) compares the number of doors and windows in the rooms' lists before and after; when it rises by more than the plan's own count of openings rose, it shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." (This is the recommended answer to question 3 in section 16. If he chooses "mark and ask" or "leave them", (a) and (b) become a marked warning with a "Repair" button, or are left out; the net for (c) stays, because line 46's rule cannot be held back from later saves.)''')
rep('''16. **Build order**: part A, then C, then B, then D (section 12), so the riskiest change (line 1) is exercised by every later test.''',
    '''16. **Build order**: part A, then C, then B, then D (section 12), so the riskiest change (line 1) is exercised by every later test.
17. **Centre lines and plans that are not walls yet** (line 43). A plan becomes walls when someone presses Edit on it, or when it comes from Revit. In a centre-line project a plan that is placed but has never been opened in Edit is still measured by the 3.1 rule, between inside faces, and its bill line says so ("inside faces: plan not turned into walls yet"); a building-level line that adds both kinds says how many plans are still on inside faces. When such a plan is turned into walls, the conversion message adds "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." The Wall settings confirmation counts walled plans only and adds "Plans that are not walls yet follow when they are opened in Edit." **Not chosen:** converting unwalled plans in memory so that every line is on centre lines at once. It would make the bill depend on a conversion nobody has looked at, through the very function line 35 repairs, and it turns line 43 from medium into large. One rule for every plan arrives in 3.3, which retires the 3.1 editor. On floors with apartments the two leaves of a wall between apartments stay measured where they face each other and are subtracted from the centre-line outside total, as the reader proposes.
18. **WhatsApp bill text** (`features4.js:201`, found beside line 24): the line "Direct cost (materials + labour)" is removed from the message; the tender price, built area and trades stay. No new text. `d4_labels` asserts the message holds "Tender price" and not "Direct cost". Offering the same choice as the tender document for this message waits for 3.3.
19. **The touch rule** (line 57) also covers plans that are not walls yet (the 3.1 editor's pointer-down in `plBind`), so no plan moves on one slide.
20. **Kurdish dates use month names** (line 70); numbers only was not chosen. The spelling of the 19 words is question 4.
21. **A team project that cannot be read** (line 3): a failure that is clearly "no permission" is tried once more when the card is tapped; if it is refused again the person reads "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." with Remove and Close, and the card carries a "No access" chip. Every other failure is "No connection", with no Remove. How the real server answers a reset invite link cannot be seen on the test copy; this covers both answers.
22. **"Saving" is not the same as "busy"** (line 1). `guard` stays busy for as long as a form window is open, and during exports and the AI check. The "Saving…" sign is therefore driven by database writes in flight (counted in the outermost database wrapper) and shown after 0.4 s of them. A tap refused while writes are in flight gets "Still saving - try again in a moment."; a tap refused while the app is busy for another reason gets "Still working - try again in a moment." Clicks inside an open window keep today's path (they never reach `guard`).
23. **After an offline spell** (line 5): when entries are moved to "Not saved" and their project is open, the screen is reloaded once from the server after the flush (line 6's reload) with "The screen now shows what is saved.", so a refused value does not stay on the screen as if it were saved.
24. **Tender paper against certificates** (line 10): a line amount on the tender paper can differ from the same line's "Contract amount" on a payment certificate by a few dinars, at most a few hundred (demo line 1.1: 8,762,490 on the paper, 8,762,530 on IPC 1), because certificates keep the unrounded amounts and issued certificates must not move. The totals agree. One rounded rate for the bill, the tender, the certificates and Excel is 3.3.
25. **Translations are done part by part**, as soon as a part's wording is final, because some tests assert Arabic or Kurdish text; the pass at the end is the last sweep and the four-language crawl.''')

# ---- section 8
rep('''1. **`loadProjects` (`features3.js:646-651`) is edited by lines 3, 20 and 30.** Do them in that order. Line 3 separates "no connection" from "really gone"; line 20 copies the team project's rate and currency pair onto the Home list; line 30 reads the member record for permissions. After each, rerun the tests of the earlier ones (`s2_offline_team`, `r7_money_agree`, `r1_home_roles`).''',
    '''1. **`loadProjects` (`features3.js:645-651`) is edited by lines 3, 8, 20 and 30.** Do them in that order. Line 3 separates "no connection" and "no access" from "really gone" (decision 21); line 8 adds `clientKey` to the fields copied from a team record onto the list entry, so that its repair can find a team original; line 20 copies the team project's rate and currency pair; line 30 reads the member record for permissions, and with it the "prices" permission for the card (decision 7). After each, rerun the tests of the earlier ones (`s2_offline_team`, `s3_restore`, `r7_money_agree`, `r1_home_roles`).''')
rep('''3. **The Home overview (`features9.js:245-266`, `features21.js:190-197`) is touched by lines 20, 30, 22 and 25.** Lines 20 and 30 go in one sitting (part C); the label changes of 22 and 25 follow in part B on the already-changed code.''',
    '''3. **The Home overview (`features9.js:245-266`, `features21.js:190-197`) is touched by lines 20, 30 and 26 (part C, one sitting) and by lines 22 and 25 (part B, labels only).** `r7_money_agree` (part C) finds the cash tile by its position, the third tile, not by its label, because line 25 later renames it from "Profit so far" to "Cash balance".''')
rep('''9. **Plan: one repair step on Edit** (`ACT.plEdit` wrapper, `features30.js:73`) serves lines 35, 39 and 46 (decision 14): one write, one message.''',
    '''9. **Plan: one repair function** (`wlRepair`, decision 14; called from the `ACT.plEdit` wrapper at `features30.js:75` and when another plan is chosen while Edit is on) serves lines 35, 39 and 46: one write, one message. It is built after line 46.''')
rep('''12. **Line 8 strips every field whose name ends in "Key"** from a restored copy. Before building, list the project record's fields that end in "Key" and confirm they are only the four links (clientKey, shareKey, siteKey, teamKey).''',
    '''12. **Line 8 strips every field whose name ends in "Key"** from the top level of the restored project record only (the `meta` object at `features4.js:146`), never from the backup's collections: supplier payments carry `supKey`. The project record's fields ending in "Key" are exactly clientKey, shareKey, siteKey and teamKey (checked in the code and in the saved demo states).
13. **If the owner picks a smaller batch** (question 1), these go in or stay out together: 10 with 24; 40 only with 43; the Excel rows of 22 only with 11; the repair (35, 46) only with 39; the figure 44,219,995 of 25 only with 20; 5 only with 6; the repair of 8 only with the `loadProjects` edit of item 1.
14. **Plan pointer handlers** (`plBind` down / up / cancel, `features27.js:213-246`; `wlDown` / `wlUp`, `features30.js:142-163`) are edited by line 1 (part A) and by line 57 (part D). Line 57 is written on top of line 1's version. Rule: while a save runs a finger may still pan and tap-select (nothing is written); only a move is refused, with "Still saving". `p9_touch` gains that case, and `s6_typing` is rerun after line 57.
15. **Line 5 uses line 6's reload** (decision 23); `s5_queue` (a) also asserts that the name box and the tree read "Living room" after the refusal.
16. **Month labels** (`features2.js:309`, `features3.js:419`) are edited by line 54 (skip the first label when it would overlap the next) and by line 70 (the date function): do 54 first.
17. **Existing tests that change with a fix**: `tests_mr/t9d_version.js` (version, section 3); the scripts that click `[data-act=tender]` and expect a file at once (`test5`, `test23`, `test23c`; item 6). No existing `tests_mr` script quotes "Profit so far", "Cost / m²", "GRAND TOTAL", "Behind", 44,219,996 or "Total qty".''')

# ---- section 9 tables
a0=t.index("| Where | New field | Meaning |")
a1=t.index("A plan may also gain one short joining wall")
t=t[:a0]+'''| Where | New field | Meaning |
|---|---|---|
| Project | `wallMeasure: 'centre'` | Written by the two "new project" paths and by the Wall settings switch; absent = inside faces (today's rule). Copies, restored backups, team copies and currency conversion keep what the source had. |
| Project | `clientKeyAt` | Stamp on client links made from 3.2.1 on, so a link created inside a restored copy is never taken for a borrowed one. |
| Supplier payment | `forCur` | The currency of the row the payment window was opened for. |
| Wage payment | `extra: true` | A "difference" payment; a week may now hold more than one payment per worker. |
| Room, door / window list entry | one flag, only if the deduction check during building shows it is needed | An entry made from a door or window in a wall that bounds no room: counted, not deducted from the wall finish (line 46). The plan's own opening records keep their shape. |
| Device only | `babyT_<key>`, `babyQx_<uid>` | Last known card of a team project; the list of refused entries. Offline queue entries may carry a `reason`. |

'''+t[a1:]
b0=t.index("| Case | Line | What changes | How the person is told |")
b1=t.index("**The bill of quantities of an existing project that nobody edits gives exactly the same lines and grand total as in 3.2.**")
b2=t.index("## 10. The fixes, one by one")
t=t[:b0]+'''| Case | Line | What changes | How the person is told |
|---|---|---|---|
| Number and date wording | 17, 70 | Marks and month names only; no amount | "What's new" |
| Tender document | 10, 24 | Every line is printed as net quantity × all-in rate = amount (demo line 1.1: 217.80 × 41,195 = 8,762,530 becomes 198.00 × 44,255 = 8,762,490); trade subtotals are the sums of the printed lines; a "Rounding" row (demo about −44); the tender price itself is unchanged. A line can differ from the same line on a payment certificate by a few dinars, at most a few hundred (decision 24). The client's copy shows no cost, overheads, profit or waste % unless turned on; one more click before the download | The choice window; "What's new" |
| Excel bill | 11 | "GRAND TOTAL" becomes "Direct cost (materials + labour)"; new rows down to "Tender price"; "Cost per m2" becomes two rows, so row positions move. No amount changes | The "Internal cost bill" note; "What's new" |
| WhatsApp bill text | decision 18 | The "Direct cost" line is gone | "What's new" |
| Per-m² figure in the project header | 22 | "Cost / m²" (direct cost per m², demo 297,929) becomes "Tender price / m²" (demo 350,663) with "direct 297,929" under it | The new label; "What's new" |
| Cash-book totals | 20 | Less than one dinar per row that held a fraction (the demo: 44,219,996 → 44,219,995). Home shows the new cash figure for a project only after that project is next opened | "What's new" |
| Company total in one currency | 20 | Each project converted at its own rate: the accountant's figure becomes the owner's. A team project in another currency pair gets its right currency on Home (3.2 shows it as IQD / $) | "What's new" |
| Supplier balances | 23 | A 3.2 payment aimed at an invoice in the other currency now settles that invoice at its stored rate; the supplier's stray "Paid in advance" in the other currency disappears; "owed to suppliers" on the company overview and the overdue flag follow | The second line "= $ 1,000.00" under the payment |
| Payroll | 12 | Nothing is paid by itself; past paid weeks whose attendance was changed afterwards show "Not paid yet" | The chip itself |
| Over / under budget | 13 | Over / under and "Value of work done" show a dash on repeated places; the "Over budget" alert is not raised while repeats exist, so the bell and Home's count of alerts can drop by one | The words in its place; "What's new" |
| Schedule header | 26 | The signed figure after the word goes; a project 5 to 15 points behind with no late trade changes from amber "Behind plan" to green "On plan"; with a late trade it reads "N trades late" | "What's new" |
| Home, by permission | 30 | Money tiles, table columns, the one-currency block, the Guarantees button, the Daily summary's money lines and the card's price appear only for projects where the viewer holds the permission; a tile can be a part-sum; nothing is shown while the member record cannot be read (offline) | The small line "from 2 of 3 projects"; "What's new" |
| Room types | 16 | No figure; rooms the old rule typed wrongly show "Check type" | The mark |
| Plans damaged by 3.2 | 35, 39, 46 | Room sizes, door and window counts and their deductions return to what the drawing shows when the plan is shown in Edit mode (decision 14); for projects imported from Revit, also at any later save of that plan | One message naming the rooms and counts; Undo until the walls are next changed |
| Restored copies made before 3.2.1 | 8 | The borrowed client link is removed from the copy when the original is in the same person's list; a copy restored into another account keeps the link. The original and the client's page are untouched | One message |
| Wall lengths, existing projects | 43, 40 | No length changes. "From plan" lines now name the rule ("inside faces") and say how many metres of wall close no room and are not counted. Lengths change only when the manager switches the project in Wall settings (demo apartment: 83.30 m → 88.75 m) | The line text; the confirmation with both numbers |
| Wall lengths, new projects | 43, 40 | Centre lines once a plan has been opened in Edit (decision 17); walls closing no room counted | The bill line names the rule; the message at conversion |

**The on-screen bill of quantities of an existing project that nobody edits keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Only the wording of "From plan" lines gains the rule's name, and the papers print the bill differently (rows above). This is locked by a golden-total check: the bill lines and grand total of the saved demo (`guide/state/s11.json`, which has 40 walls, 14 openings and one "From plan: inside" item) are recorded on 3.2 before any change and compared after every part.

'''+t[b2:]

# ---- section 10 preamble
rep('''Each section is the code reader's report, complete. "Fails today because" is the reason the proving test fails on 3.2. Where a section says "see owner question" or "recommended", **section 5 gives the decision**.''',
    '''Each section is the code reader's report, complete. "Fails today because" is the reason the proving test fails on 3.2. Where a section says "see owner question" or "recommended", **section 5 gives the decision**. Where a section opens with **"Designer's correction"**, that paragraph was added after two independent readers checked this document, and it overrides the reader's text below it.''')

# ---- what's new
c0=t.index("1. What you type while the app is saving is no longer lost.")
c1=t.index("## 12. Build order")
t=t[:c0]+'''1. What you type while the app is saving is now kept and saved. A tap during a save is answered with "Still saving" instead of silence. (A first step; saving itself becomes fast in 3.3.)
2. Weak signal: team projects stay in your list, and entries the server did not accept are kept in a "Not saved" list on this phone instead of disappearing.
3. Tender document: every line multiplies (quantity × rate = amount). Quantities are net; wastage is inside the rate. The client's copy shows the final price only unless you turn the breakdown on. The Excel bill is marked "Internal cost bill" and ends on the tender price.
4. Money: one name for each figure (Tender price, Direct cost, Cash balance); owner and accountant read the same totals; a dollar invoice paid in dinars is settled properly. Cash-book totals now add the rounded rows you see, so a total can differ by one dinar from before.
5. Payroll: days added after a week was paid show as "Not paid yet", with "Pay the difference".
6. Home no longer shows money to people without the permission for it. (Hidden on screen; full separation comes in 3.3.)
7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish.
8. Plan: turning rooms into walls and moving a wall no longer change other rooms; doors and windows stay on their walls. Open Edit once on each plan changed in 3.2: the app repairs it and says what changed. New projects measure walls on centre lines.
9. "Over / under budget" is not shown while floors or apartments are repeated, because it could not be right, and there is no "Over budget" alert meanwhile. "Expand repeats" brings both back, but it cannot be undone except from a backup.
10. On a phone: tap to choose, then drag to move. One slide no longer moves something you have not chosen.
11. Schedule: work that is late is called "Late" everywhere, and the header follows its rows.

**Text added by the designer's corrections** (not in the readers' lists): "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." · "No access" · "Still working - try again in a moment." · "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." · "Undo brings the plan back as it was until its walls are next changed." · "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." · "inside faces: plan not turned into walls yet" · "{n} plans not turned into walls yet are on inside faces" · "Plans that are not walls yet follow when they are opened in Edit." In the Wall settings confirmation the readers' sentence "Everyone working on this project must have version 3.2." reads "… version 3.2.1 or newer."

'''+t[c1:]

# ---- build order
rep("5. **Part D** — golden totals and new unit cases first; then 35 (safety net, then conversion), 38, 39, the repair on Edit, 46, 43 + 40, 57.",
    "5. **Part D** — golden totals and new unit cases first; then 35 (safety net, then conversion), 38, 39, 46, the repair function (decision 14), 43 + 40, 57.")
rep('''6. **Translations** of all new text (Arabic, Kurdish, Turkish); version 3.2.1 and "What's new"; crawl in four languages.''',
    '''6. **Last translation sweep** (the translations themselves are done part by part, decision 25); version 3.2.1 and "What's new"; crawl in four languages.''')
rep("About @@NSTR@@ new or changed pieces of text, listed under \"New text\" in each section, plus the \"What's new\" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, after that part's wording is final; then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.",
    "About @@NSTR@@ new or changed pieces of text, listed under \"New text\" in each section, plus the designer's additions and the \"What's new\" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, as soon as that part's wording is final (decision 25); then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.")

# ---- testing
rep("- **Existing regression**: `SP/regress2.sh … regress7.sh`, `regress32.sh` (they run `tests_mr/t1–t8`, `p1–p8`, `w1–w8` and the older suites), and the four-language crawl `t8_crawl.js`.",
    "- **Existing regression**: `SP/regress2.sh … regress7.sh`, `regress32.sh` (they run `tests_mr/t1–t8`, `p1–p8`, `w1–w8` and the older suites), and the four-language crawl `t8_crawl.js`. The 66 existing unit tests pass on 3.2 today (ifc 6, mreq 18, plan 12, walls_core 18, walls_fit 5, walls_join 7). Existing scripts that change with a fix are listed in section 8, item 17.")
rep("how the real server answers a reset invite link (line 3), whether the published page blocks inline handlers (line 32)",
    "how the real server answers a reset invite link (line 3; decision 21 covers both answers), whether the published page blocks inline handlers (line 32)")

# ---- unverified header
rep("## 15. Not verified yet (to settle while building, before each fix)\n\n@@UNVERIFIED@@", '''## 15. Not verified yet (to settle while building, before each fix)

**Settled since by the check of this document** (second reader, in the code): the live copies of `loadProjects`, `guard` and `render`; the project record's "Key" fields; that a version of 32.1 breaks nothing but `verLabel` and `t9d_version.js`; that every test input and helper named here exists (`h.store`, `h.downloads` in `tests_mr/mr_lib.js`); that the two new-project paths (`actions.js:50`, `features3.js:777`) are the only ones besides restore. Of the readers' open points below, the WhatsApp bill text is decision 18, the Saturday wage import is a non-goal, and the unwalled plans of line 43 are decision 17.

@@UNVERIFIED@@''')

# ---- per-fault corrections
rep("by = {}\nfor k in 'abcd':", '''FIXNOTE = {
    32: "`features10.js:171` (office task status used as a class name) gets the same fixed-list check, so every place listed at the end of part A is closed in this release.",
    8: "(1) The repair below cannot find a team original as written: a team project's list entry carries no `clientKey` (`features3.js:648` copies name, totals, area, rooms, currency, updatedAt, scope, owner, progress, summary, client and location only), and in the demo the original is a team project. `loadProjects` therefore also copies `clientKey` from the team record onto the list entry (section 8, item 1). (2) The repair fires only when the original is in the same person's list; a copy restored into another account keeps the link. (3) \\"Drop any field whose name ends in Key\\" applies to the top-level fields of the project record only, not to the backup's collections (section 8, item 12).",
    3: "Decision 21 replaces the open point under Risk: a clear \\"no permission\\" answer is retried once on tap and then offers Remove with its own wording and a \\"No access\\" chip; every other failure is \\"No connection\\" with no Remove. `s2_offline_team` gains that case (the mock refuses the team record with a permission error).",
    5: "Decision 23: after a flush that moves entries to \\"Not saved\\", the open project is reloaded once (line 6's `reloadKeep`), because `netFlush` (`features13.js:46-51`) has no reload of its own and the refused value would otherwise stay on the screen. `s5_queue` (a) also looks at the screen.",
    1: "Decision 22: `guard` is busy for as long as a form window is open and during exports and the AI check, so the \\"Saving…\\" sign and the words \\"Still saving\\" follow database writes in flight, not `busy`; other refusals say \\"Still working\\". Plan gestures: section 8, item 14 (a finger may still pan and tap-select during a save; only a move is refused).",
    10: "Decision 24 states the leftover against payment certificates; question 2 (the Rounding row) is open with the owner and this section is written for the recommended answer.",
    24: "Decision 18: the WhatsApp bill text (`features4.js:201`) loses its \\"Direct cost (materials + labour)\\" line in this release.",
    20: "`r7_money_agree` finds the cash tile by position, not by the label \\"Profit so far\\" (section 8, item 3). Home shows the new cash figure for a project only after that project is next opened (section 9).",
    30: "Decision 7 adds the project card: its total and per-m² figure are drawn only when the viewer holds \\"prices\\" for that project, read by the same `loadProjects` edit. Alert counts on Home stay as bare numbers until 3.3.",
    70: "Decision 20: month names are chosen; the owner is asked only about their spelling.",
    16: "The Arabic, Kurdish and Turkish word lists (`design321/c-roles/rt.js`) are shown to the owner to read. Build with them as they stand and correct any word he changes.",
    54: "Section 8, item 16: the month-label lines are also edited by line 70; do this one first.",
    35: "The repair of plans 3.2 already converted is `wlRepair` (decision 14). It runs when the plan is shown in Edit mode, which includes choosing another floor or apartment while Edit is on; the `ACT.plEdit` wrapper is at `features30.js:75`.",
    39: "The one-time repair below is part (b) of `wlRepair` (decision 14).",
    46: "Decision 14 covers projects imported with 3.2, which this section left to \\"the next save\\". Because the `wlWrite` wrapper (`features30.js:239`) runs `wlSyncOpenings` after every plan save, the new rule would otherwise add openings to the bill silently at any save. So: `wlRepair` part (c) rebuilds the rooms' lists when the plan is shown in Edit mode, with the message \\"{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.\\", and the `wlWrite` wrapper shows the same message whenever a save raises the rooms' door and window count by more than the plan's own count of openings rose. Added to `w_rev05_import.js`: with the lists as 3.2 saved them (22 / 20), press Edit on L1: message, 24 / 23; choose L2 in the tree while Edit is on: message before any other save; Undo: 22 / 20.",
    43: "Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says \\"inside faces: plan not turned into walls yet\\"; press Edit: the conversion message shows both lengths and the line then says \\"centre lines\\". The confirmation sentence about versions reads \\"version 3.2.1 or newer\\".",
    57: "Decision 19: the same rule is applied to plans that are not walls yet. Section 8, item 14: this fix is written on top of line 1's changes to the same handlers.",
    13: "\\"What's new\\" (section 11, item 9) carries both warnings from this section: no \\"Over budget\\" alert while repeats exist, and \\"Expand repeats\\" cannot be undone except from a backup.",
    26: "Decision 10 names the visible change: 5 to 15 points behind with no late trade becomes green \\"On plan\\".",
}

by = {}
for k in 'abcd':''')
rep("        para('Cause.', f['cause'])", "        para(\"Designer's correction (after the check).\", FIXNOTE.get(ln))\n        para('Cause.', f['cause'])")
rep("stops = ['- **Line %d**", '''SHARED_FIX = "**Corrections to the lists above (after the check).** The repair step serves lines 35, 39 **and 46** and is the function `wlRepair` of decision 14. The Home overview is touched by five lines (section 8, item 3). `oneOf` is also used at `features10.js:171`. `loadProjects` is edited four times (section 8, item 1)."
stops = ['- **Line %d**''')
rep("doc = doc.replace('@@SCOPE@@', '\\n'.join(scope)).replace('@@STOPS@@', '\\n'.join(stops)).replace('@@SHARED@@', '\\n'.join(shared))",
    "doc = doc.replace('@@SCOPE@@', '\\n'.join(scope)).replace('@@STOPS@@', '\\n'.join(stops)).replace('@@SHARED@@', '\\n'.join(shared) + '\\n' + SHARED_FIX)")

# ---- open questions + status
rep('''4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them?\'\'\'''',
    '''4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them? With them he is shown, to read when convenient, the Arabic, Kurdish and Turkish room-name words used by "Detect from name" (line 16); a wrong word there mistypes rooms silently.

He is also told plainly that five of the 30 are stop-gaps until 3.3 (lines 1, 5, 13, 30, 57), that line 43 measures a plan on centre lines only once it has been opened in Edit (decision 17), and that tender lines and certificate lines can differ by small amounts until 3.3 (decision 24).\'\'\'''')
rep('''status = ANS.get('status', "written; a fresh reader is checking it before it goes to the owner")''',
    '''status = ANS.get('status', "checked by two independent readers and corrected; waiting for the owner's answers to four questions and his approval")''')
open(p,'w').write(t)
print('patched')
