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
    3: '''Decision 21 replaces the open point under Risk. Remove is offered in two cases only: a read that succeeds and finds nothing (the project really is gone, as the fix below says), and a clear "no permission" answer, which is tried once more on tap and then offers Remove with its own wording and a "No access" chip. Every other failure is "No connection" with no Remove. "Clearly no permission" means the error's text holds one of the five access words of decision 21 (permission, denied, not_granted, forbidden, unauthori), not the whole word list `netErr` uses (`features13.js:14`); the catch at `features3.js:648` throws the error away today and must first look at it. `s2_offline_team` gains that case; for it the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`) first gains a way to refuse one path with an error whose message holds "permission": it has none today (section 8, item 17).''',
    5: 'Decision 23: after a flush that moves entries to "Not saved", the open project is reloaded once (line 6\'s `reloadKeep`), because `netFlush` (`features13.js:46-51`) has no reload of its own and the refused value would otherwise stay on the screen. Which entries count, when the reload is made and what it waits for are in decision 23. `s5_queue` (a) also looks at the screen, and gains: a form window open when the flush ends keeps its typed text. Said to the owner as limits of this stop-gap: the "Not saved" list is kept on that phone only; "Try again" sends the old entry over whatever is saved now (the list shows its time); and when the phone is still full after the reading copies are deleted, the last changes are kept only while the page stays open.',
    1: '''Decision 22: `guard` is busy for as long as a form window is open and during exports and the AI check, so the "Saving…" sign and the words "Still saving" follow a save in flight, not `busy`: from the first database write of the running action (seen in `wrapDb`, `features4.js:79-88`) until that action ends, the gaps between its writes included. Other refusals say "Still working". `s6_typing` therefore expects the sign 0.4 s after the first write of a save, and "Still saving" for a tap anywhere inside that save, also between two of its writes. Plan gestures: section 8, item 14 (a finger may still pan and tap-select during a save; only a move is refused). Decision 5: the "kept and applied" part is designed, not tried; the trial in section 12, step 2 decides between it and the visible lock, and the owner is told which of the two he gets.''',
    10: '''Decision 24 states the leftover against payment certificates: up to half a dinar for each unit of quantity, in the demo at most about 820 dinars (line 5.1), not "a few dinars". Question 2 (the Rounding row) is open with the owner and this section is written for the recommended answer. A line priced in two currencies prints two rates and two amounts, and each must multiply on its own.''',
    16: '(1) Decisions 26 to 28 and section 11 replace the test order and the word lists given below: the name is folded; a joining word is honoured; pair rows come first; the general living words come after the dining words and are stopped by a stop word; "guest room" is its own last row (the owner\'s answer to question 5; written here for Living room). The reference is `design321/final/roomrule.js`. (2) The unit test is the 262-row table in `design321/final/roomtable.js`. It holds the table below with two rows changed on purpose: \'Guest room\' -> living (by his answer) and \'Maid room\' -> bedroom. Tried on the second check\'s 215 further names: 213 right, where the rule below with decision 26 alone gave 110; on the third check\'s 215 names: 213 right (decision 27 says how to read that figure). Known misreadings, left for 3.3: \'Bathroom lobby\' and \'WC lobby\' (read as bathroom), \'Retail store\' (store), \'Terrace kitchen\' (balcony), \'Study hall\' (living room), \'BR-2\' (no type). (3) The word lists are printed in section 11 and shown to the owner to read (Arabic and Kurdish in his summary, the new words marked). Build with them as they stand and correct any word he changes. (4) Today\'s rule knows four Arabic words (غرفة نوم, مطبخ, حمام, درج; `catalog.js:535-551`) and no Kurdish or Turkish ones. (5) The app says which type it chose when a room is added, but nobody is told when a word is missing: the room simply gets no type.',
    17: '''Decision 8, from point (2) of the Risk paragraph below: printed papers and Excel labels always carry Latin digits, also with the Arabic-numerals switch on. The owner is told; the switch for papers is 3.3.''',
    20: '''`r7_money_agree` finds the cash tile by position, not by the label "Profit so far" (section 8, item 3). Home shows the new cash figure for a project only after that project is next opened (section 9). The Daily summary's money line still adds raw amounts and can differ from the cash book by one dinar until 3.3. A newer rate in the viewer's own Price tracker no longer moves the one-currency total when it is shown in one of the project's own two currencies, so the owner's own figure can change too. The owner is told all three.''',
    23: '(1) "Delete and enter again", offered below for an old dinar payment made without choosing an invoice, is not possible: a supplier payment can only be added (`features25.js:83`; its table has no edit or delete, `:69`); editing and deleting are 3.3. Such a payment stays as "Paid in advance" until then. (2) The "Settles" line should be read before saving; a wrong rate can be corrected afterwards with "Change rate" (decision 33), the money paid cannot. (3) The rate saved with old payments was never used before this fix, so some may hold a careless figure; the accountant looks at them once and corrects a wrong one with "Change rate" (section 9). The owner is told all three.',
    25: '''Line 20 is built before this line and changes the figure by one dinar: read 44,219,995 wherever this section says 44,219,996 (section 8, item 4).''',
    30: '''Decision 7 adds the project card: its total and per-m² figure are drawn only when the viewer holds "prices" for that project, read by the same `loadProjects` edit. Alert counts on Home stay as bare numbers until 3.3. The Buyer job holds "prices" (`features10.js`, `JOBS.buyer`), so a buyer keeps the tender price on each card; the owner is told.''',
    35: '''The repair of plans 3.2 already converted is `wlRepair` (decision 14). It runs the first time the plan is drawn in Edit mode, whatever led there. The `ACT.plEdit` wrapper is at `features30.js:75` where this section says 73. The message "The walls of this plan were repaired. …" in the list below is replaced by the one repair message of section 11. Not repaired, and said to the owner: a wall 3.2 left slanted, and merged rooms whose walls were moved after the damage. One small leftover stays for 3.3 (point 2 under Risk): where rooms stand 10 or 15 cm apart a room can come out up to 0.025 m² (0.4 %) different, without a warning.''',
    39: '''The one-time repair below is part (b) of `wlRepair` (decision 14); the `ACT.plEdit` wrapper is at `features30.js:75`, not 73. The repair itself speaks through the one repair message of section 11. The text "{n} doors or windows were put back on their walls. The bill counts them again." in the list below stays in the app as the second message of the net (decision 14), and the other two texts stay.''',
    46: 'Decision 14 covers projects imported with 3.2, which this section left to "the next save". The rooms\' lists are rebuilt after every save that passes the `wlWrite` wrapper (`features30.js:239`), so the new rule would otherwise add openings to the bill silently. So: `wlRepair` part (c) rebuilds the lists the first time the plan is drawn in Edit mode, inside the one repair message (section 11); and the net in the wrapper shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.", where n counts the doors and windows that the 3.2 rule had left out and this save adds: on the plan as it is stored before the save they get a room only through the fall-back by point, they are in no room\'s list as that room\'s own (an entry with their `wl` id and without side "other"), and after the save they are in one (decision 14; tried on 13 saves in `design321/final/net_sim2.js`). Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a shared wall, two rooms joined, a room opened and closed again. The rule is not tied to Revit: a hand-drawn plan with a door in a wall that bounds no room changes the same way. The wall finish of a room that receives such an opening goes down by its area, unless the same room lies on both sides of its wall (decision 34). Added to `w_rev05_import.js`. The fixture is the sample house as 3.2 imported it, with floor L1 duplicated and the lists as 3.2 saved them (22 / 20 on each of the two floors); each run below starts from a fresh copy of it. Run 1: press Edit on L1: message, 24 / 23; Undo: 22 / 20. Run 2: press Edit on L1: message; choose the copy of L1 in the tree while Edit is on: message before any other save; then add a door to a wall between two rooms: no message; join two rooms that each have a door or a window: no message; delete an outside wall of a room and draw it again: no message. Run 3: select the copy of L1 and press Edit: message; leave Edit on, go Home and open the project again (the first floor, L1, is shown now, and it has not been drawn in Edit in this page load): the message appears before any save. Run 4, the net by itself: after the plan has been checked in this page load, put the rooms\' lists back as 3.2 saved them (22 / 20) and add a window: the message with 5, lists 24 / 24; the save after that: no message. Found while proving this, and left for 3.3 (section 2, non-goals): a room made with the Room tool gets the doors and windows of its walls only at the next save of that plan.',
    43: '''Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. The scope of the bill line decides: a floor that is not walls yet keeps inside faces on its floor-level and building-level lines even where its apartments are walls. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says "inside faces: plan not turned into walls yet"; press Edit: the conversion message shows both lengths and the line then says "centre lines"; a floor with two apartments, Edit pressed on one apartment only: that apartment's own line says "centre lines", the floor's line says "inside faces: plan not turned into walls yet"; press Edit on the floor: the message gives the floor's total before and after. The confirmation sentence about versions reads "version 3.2.1 or newer". Copies of an old project, restored backups and currency-converted copies keep the rule their source had.''',
})

# ---- third check (13 Dec 2026): a second paragraph, printed under the first; it overrides it ----
FIXNOTE3 = {
    32: "Two more places of the same kind get the same fixed-list check and join the list at the end of part A: the status of a guarantee row (`features17.js:37`, a stored status printed raw into a class name; allowed: active, released, called, done, the keys of `G_ST` at `:12`) and the kind of a door or window on the plan (`features30.js:255`; allowed: door, window). Both are written by signed-in team members, like `features10.js:171`. `s1_portal_xss` gains one seeded record for each. Counted the way the owner's paper counts them, that makes twelve other places.",
    8: '(1) Decision 31 corrects three points of this section. The repair needs `restoredAt` as well as `clientKey` on team entries, and settles nothing when every holder of the link was itself restored. It runs only for a person who may manage the project, outside the shared view and the admin view (the conditions of `publishClient`). And it ends by telling the person to open the original and press "Update now", because an edited copy has overwritten the client\'s page: the sentence below, "A client holding the link keeps seeing the original project", is true only for a copy that was never edited. (2) The message becomes "The client link was removed from this restored copy. The original project keeps it. Open the original project and press Update now, so the client sees the right project again." (3) Line numbers: `publishClient` is `features5.js:273` and its 3-second wrapper `:275` (not 274-276); `clientMake` is `:289` (not 288). (4) `s3_restore` gains: a team original with a restored copy of it: opening the copy removes the copy\'s link; a restored project holding the link with a team copy that was restored too: nothing is changed and nothing is shown; a member who is not a manager opens a copy: nothing is written; after a repair, open the original and press "Update now": `sh/<origKey>/x/meta.name` is the original\'s name.',
    3: '(1) Decision 29: a read that the offline queue answered by itself, or a record with no name, is "no connection": it is not written to `babyT_<key>`, and a tap shows the No connection window. `s2_offline_team` gains that case (cut the signal, rename a room, go to My projects); as first written the test changed nothing before cutting the signal and would have passed without the fix. (2) Decision 21: "clearly no permission" means the five access words only. `s2_offline_team` gains a read refused with an error holding "quota": the card says "No connection" and no Remove is offered. (3) Decision 7: a card that cannot be read shows name, area, rooms, progress and "—" for the price, for everyone, and `babyT_<key>` holds no money. Where the Fix below says "the last known total", read "—"; the owner\'s paper says "its name and last known size".',
    6: '(1) The reload after a refused save also waits while a box in the page holds text that is not saved yet (decision 23; section 8, item 2). (2) The heading "Not saved" is used only for a failed write; a failed read gets the heading "No connection" and "This could not be opened. Try again when the signal returns." (decision 30). `s4_refused` gains both: Width is being typed when the save of Length is refused: the typed text is still in the box, and the reload comes after the box is left; and opening one of your own projects with no signal shows the "No connection" heading, not "Not saved".',
    5: '(1) Which entries count, when the reload is made and what it waits for: decision 23. Entries under the site path count too, and the reload also follows a successful "Try again". (2) What the "Not saved" list holds: decision 30, every refused entry except the named background writes, a kind without a name being listed as "Change"; not "only kinds that have a name", as the Fix below says. (3) The full-phone step frees only the `babyC_w/…` keys, never the person\'s own profile and project list (decision 6). (4) `netFlush` is `features13.js:46-51` where the Cause below says 44-51. (5) `s5_queue` gains: a refused daily-report approval made in the office app starts the reload; a refused variation order is listed as "Change" and counted; after "Try again" succeeds the name box and the tree read "Diwan"; in (b) and (c), `babyC_u/<uid>` and `babyC_u/<uid>/p` still exist after the freeing, and a restart with no signal shows the project list, not the sign-up form; Width is being typed when the flush ends: the typed text is kept and the reload comes after the box is left.',
    1: '(1) The fallback has its own rule now (decision 5): the page is locked while `guard` is busy for any reason, with "Saving…" or "Working…", and a second click that the lock swallows still ends a wall line. (2) Two sentences below hold for the first variant only (kept changes): "saves all three on any connection" in the Fix, and "none is dropped" under Old projects. In the fallback nothing typed is lost because nothing can be typed while the app is busy. (3) The fallback version of `s6_typing`: during a slow save no box in the page can take focus, and the sign shows after 0.4 s; after the save the next size is accepted and saved; no value is ever on the screen unsaved; during an export the sign reads "Working…"; and on the plan: draw three walls, double click on the last corner during its save, then click elsewhere: 3 walls are saved, not 4. (4) The owner\'s paper says that with the lock the plan also waits after every wall. (5) Both reloads (lines 5 and 6) wait for a box that is being typed in, in either variant (section 8, item 2).',
    31: 'Decision 32 replaces the condition in the Fix below ("not a bill editor who sees prices"), which gives the wrong answer at that place in the code: the heading reads the person\'s real right to change the paid state, kept from before `renderSite`\'s override (`features3.js:677`), for the paid and the unpaid state alike. The sentence "The unpaid state is already drawn that way" is not true for people who hold certsEdit without boqEdit (the Accounting manager job and the old accountant role). `d5_cert_acc` gains an Accounting-manager member.',
    10: '(1) The quantity is printed with two decimals, or with three when the stored quantity has a third (decision 24); `d1_tender` gains a line with the quantity 12.345. (2) Trade headings and the WhatsApp message: decisions 24 and 18; `tenderLine` gives the paper and the message the same line amounts, trade sums and Rounding figure (section 8, item 19). (3) "Considered and not chosen" below describes option C as "most lines still miss by a few dinars". For the demo that is wrong on both counts: 22 of its 48 lines are off, by up to 818 dinars, and seven of them by 100 or more (`design321/finalcheck/partBC/t10.py`). Question 2 now gives those figures.',
    24: 'Decision 18 as corrected: the WhatsApp message takes its trade amounts and its Rounding line from `tenderLine`; its code is `features4.js:196-206`. The dates on the paper pass through `latinDigits` with the rest of the page (decision 8), so the cover date carries the digits 1, 2, 3 also with the Arabic-numerals switch on.',
    23: 'Decision 33 adds "Change rate" on an existing supplier payment, so points (2) and (3) of the correction above now have a remedy: a wrong rate, on an old payment or on a new one, is corrected there; the money paid is never changed. New text: "Change rate", "Supplier payment rate changed", "Only the rate changes. The money paid stays as recorded." The added block in `t5_money` is described in decision 33.',
    20: '"Every person reads the same figure" holds when the total is shown in one of the project\'s own two currencies. Shown in another currency (the box offers five), the conversion still goes through `rateBetween` and the viewer\'s own Price tracker (`features21.js:23-33`), as the Risk paragraph below says; section 9 and the owner\'s paper now carry the condition.',
    17: "Decision 8 as corrected: `latinDigits` runs over every saved page and over the text cells of the Excel files, and it is built with this line. `r4_numbers_locale` gains: Arabic app with the Arabic-numerals switch on: the saved tender and the saved certificate hold no Arabic-Indic or Persian digit. Old lines of the activity log keep the way they were written (the side effect named under Old projects below); the owner's paper now says so.",
    30: 'On a card that cannot be read (a team project with no connection) the price is "—" for everyone, and the last-known copy `babyT_<key>` holds no money (decision 7): the "prices" permission comes from the member record, which cannot be read at that moment.',
    16: '(1) The rule is version 3 (decision 27; section 11). The fold also reads ھ as ه, ؤ as و and two و as one; "with" words end the reading while "and" words and signs do not; a Turkish word ending in -li or -lu is dropped when its stem is a room word; some Arabic and Kurdish words must begin a word; some rows have "not" words. (2) "Check type" can be dismissed: keeping the type stores `typeOk` on the room (decision 9). So the sentence below, "The mark is worked out on screen and stores nothing", no longer holds, and "rooms the old rule typed wrongly" should read "rooms whose stored type is the one the 3.2 rule gave and whose name the new rule reads differently": that is the condition of the Fix below, it stays, and decision 9 names the two kinds of room it marks (a wrong word; a name the old rule could not read, left as "Other"). The 3.2 rule is kept in the app for this comparison. New text: "Change type", "Keep type". (3) What the answer to question 5 does to existing guest rooms and maid\'s rooms: decision 28. (4) The Risk note below, "word edges cannot be tested for these scripts in this engine", is about the engine\'s own word-edge test only. The rule makes its own test for the words marked "must begin a word": the word must follow the start of the name, a space, a bracket, a dash or a slash, and ال may stand before it.',
    35: 'Decision 17 as corrected. A floor\'s conversion is all or nothing: it is first worked out without writing for the floor\'s own rooms and for every apartment on it that is not walls yet; if any is refused, nothing is written and the message names the rooms and the apartment ("These rooms in {apartment} could not be turned into walls without changing their size: {room names}. Nothing on this floor was changed."). Pressing Edit on a floor that is already walls converts the apartments on it that are not. `w_g1_convert` gains: a floor with one good and one bad apartment, press Edit on the floor: nothing is written and the message names the bad apartment\'s rooms; and Edit on a walled plan with no damage: the rooms\' lists are byte-identical, nothing is written, no message (decision 14).',
    39: '(1) Decision 35: which openings travel with a picked-up room is read from the plan before the move (the list rule on the old walls), not from `plan.op[].owner`; `wlMoveRoom` passes those openings with the final delta. `w_g5_openings` gains the two cases named there. (2) The net counts doors and windows that had come off their wall and are put back at a wall save, and says so with the text "{n} doors or windows were put back on their walls. The bill counts them again." (decision 14). That text therefore stays in the app; only the repair itself speaks through the one repair message. `w_g5_openings` gains: on the project saved by 3.2 with o3 beyond its wall, press Edit (the repair message), take the repair back with Undo, then move any wall: the net\'s message with 1, and the list is back to door, window, window.',
    46: '(1) Decision 34 settles the deduction: counted and not deducted when the same room lies on both sides of the opening\'s wall; counted and deducted when the room is on one side only. It closes "To verify while building…" in the Fix below and the last sentence of the Risk paragraph. (2) `wlOpRooms` is `features30.js:220-222`; lines 223-230 are the list functions that use it. (3) The sample house has no floor L2 (it imports as L1 and an empty Roof, and a floor without rooms draws no plan), so the fixture of the steps above is the sample with floor L1 duplicated. (4) Two more rare cases of a door that is added without being counted are named in decision 14: a room pick-up as the first save, and a room opened and closed again in two saves. (5) The repair writes and speaks only when it finds something (decision 14).',
    43: 'Decision 17 as corrected covers the opposite state: a floor that is walls with an apartment on it that is not walls yet. Its lines count none of that apartment\'s walls, as in 3.2, and now say so ("{n} apartments not turned into walls yet are not counted"); pressing Edit on the floor converts them, all or nothing, with the floor\'s total before and after. `w_g13_measure` gains: a floor with one apartment, Edit pressed on the floor; add a second apartment and never open it in Edit: the floor\'s line says that 1 apartment is not counted and its length is the same as before the apartment was added; press Edit on the floor: the message gives the floor\'s total before and after, and the note is gone.',
    57: 'Line numbers: in `plBind` the pointer-down handler is `features27.js:212-220` and the "up" handler is `:232-245` (`:246` for pointercancel is right), where the Cause and Where below say 219-228 and 237-245. Section 8, item 14 has them right.',
}

by = {}
for k in 'abcd':
    for f in d[k]['faults']:
        by[f['line']] = (k, f)

# --- the owner's answers of 13 December 2026 (patch8.py) ---
_A8 = json.load(open(S + '/design321/ans4/answers_text.json', encoding='utf-8'))
_f70 = by[70][1]
_n70 = [x for x in _f70['where'] if 'ckbDate(date, options) with the 12 month and 7 day names' in x]
assert len(_n70) == 1, 'line 70: the ckbDate line of "Where" was not found'
_f70['where'] = [_A8['f70']['where'] if x is _n70[0] else x for x in _f70['where']]
for _k in ('fix', 'alternative', 'guide', 'risk', 'why', 'reviewersWrong', 'leftFor33'):
    _f70[_k] = _A8['f70'][_k]
_f70['test']['asserts'] = _A8['f70']['asserts']
_f70['strings'] = []
FIXNOTE.pop(70, None)
OWNERNOTE = _A8['ownernote']
CHECKNOTE = _A8.get('checknote') or {}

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

Owner: Bawar Abbas · Written 6 December 2026; checked three times by independent readers and corrected, 13 December 2026 · Status: **@@STATUS@@**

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
- At the first wall save of a plan that 3.2 turned into walls with a room's typed doors and windows only partly placed, the placed ones are counted twice: the conversion keeps such a room's typed list (`features30.js:232-237`) and the save adds the wall copies on top (`:229`). Rare, because `wcFromRooms` (`walls_core.js:202-248`) places every typed opening unless no wall piece holds its spot. Found by the third check beside decision 14: 3.3.
- A "Mark as paid" button on the certificate heading for people who work the cash book but may not edit the bill (decision 32): 3.3.
- Editing or deleting a supplier payment, and old other-currency payments made without choosing an invoice (decision 33): 3.3.
- Room names the rule still misreads ("Bathroom lobby", "WC lobby", "Retail store", "Terrace kitchen", "Study hall", "BR-2"; decision 27): 3.3.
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
5. **Typing while the app saves** (line 1): what is typed is kept and applied when the running save ends; taps and plan gestures during a save are refused **visibly** ("Still saving - try again in a moment.") with a "Saving…" sign. This part is designed from the code and not yet tried; section 12, step 2 tries it first. If keeping the typed box alive proves unreliable in that trial, the fallback is the visible lock alone: nothing is lost, but on a weak signal every number is followed by a wait of up to 4 seconds and the next box must be tapped again, and on the plan every wall is followed by the same wait. The owner is told which of the two was built.

    **The fallback's own rule** (third check; "while a save runs" is not enough once decision 22 has separated saving from busy). The page (`#main`) is locked for as long as `guard` is busy, for any reason, so that no value can be committed into a busy app and dropped: the kept list of the first variant is not built in the fallback. The page is made untouchable at once (`inert`); the dimmed look and the sign appear when that has lasted 0.4 s; the sign reads "Saving…" while a save is in flight and "Working…" otherwise; no sign is drawn while a form window is open (the window is the reason, and it sits outside `#main`, in `#modal-root`).

    One plan rule comes with the lock. A wall line is ended by a double click, and the second click normally lands while the last wall is being saved (about 12 database calls). A click that the lock swallows within 500 ms and 8 px of the Wall tool's last click is therefore remembered and ends the line when the lock lifts (`features30.js:157-165`; it is seen by a listener on the document, because a locked page receives no events itself). Without this the line would stay open and the next click would draw a wall nobody wanted; a phone has no Esc key.

    `s6_typing` gets a fallback version (the third-check correction of line 1).

6. **A full phone** (line 5): the app deletes its offline *reading* copies, with a message, to keep the person's unsent entries. Only the copies of site data are deleted (the `babyC_w/…` keys, largest first). The person's own profile and project list (`babyC_u/<uid>` and `babyC_u/<uid>/p`, both small; `features13.js:16`) are never deleted: without them a start with no signal would take the person for a new user and show the sign-up form (`features.js:106-107`, `actions.js:984`). Until that phone next loads with a signal it cannot show site data without one. If the phone is still full after that, a lasting message says the last changes are kept only while the page stays open.
7. **Home never shows a person more money than the projects themselves show them** (line 30): the tiles, the table columns, the one-currency block, the Guarantees button, the money lines of the Daily summary, and the project card's total and per-m² figure (drawn only when the viewer holds the "prices" permission for that project; `r1_home_roles` gains a member without it). A tile that has nothing to show is not drawn (never drawn as zero). Alert counts on Home still include money alerts as a bare number until 3.3.

    **A card that cannot be read** (a team project with no connection, line 3) shows the project's name, area, rooms, progress and "—" where the price stands, for everyone: whether this person may see prices is read from the member record, which cannot be read at that moment either. The last-known copy `babyT_<key>` therefore stores no money (third check: lines 3 and 30 said opposite things about this card).

8. **One way of writing numbers in all four languages**: 273,152,287 and 194.7 (line 17). Turkish users get the same marks as everyone; a company whose people use several languages reads one figure one way. With the Arabic-numerals switch on: ٢٧٣٬١٥٢٬٢٨٧ and ١٩٤٫٧. Printed papers and Excel files always carry Latin digits (1, 2, 3), also with that switch on: money on papers was never passed through the switch, and a phone set to Arabic printed Arabic-Indic digits on them by accident.

    **How that is made true** (third check: with the switch on, the dates on a paper and the digits inside translated texts such as "120x60 cm" would still have come out in Arabic digits, `i18n.js:56-59`). One pure function `latinDigits(s)` in `rules_core.js` maps ٠-٩ (U+0660 to U+0669) and ۰-۹ (U+06F0 to U+06F9) to 0-9, ٬ (U+066C) to "," and ٫ (U+066B) to ".". It is applied to the whole text of every paper saved as a page, just before the file is made (the nine `downloadsCap.save` sites: `features.js:534` and `:563`, `features14.js:91`, `features15.js:109`, `features17.js:76`, `features19.js:102`, `features4.js:230`, `features5.js:219`, `features9.js:168`), and to every text cell of the five Excel files (`actions.js:726`, `features.js:457`, `features2.js:274`, `features25.js:97`, `features9.js:99`); never to the two backup files (`features4.js:131`, `features21.js:139`) or the QR picture (`features4.js:180`).

    Two things follow, and the owner is told both: digits that someone typed in Arabic form, in a name or a note, also print as 1, 2, 3 on papers; and with the switch on, the dates and the digits inside descriptions on a paper change from Arabic digits to 1, 2, 3 (the money on papers always was). The switch for papers is 3.3.

9. **Room types** (line 16): a room is **marked** "Check type" when its stored type is the one the 3.2 rule gave for its name and the new rule reads that name differently; the app never changes a priced room by itself. For that comparison the 3.2 rule is kept in the app as it was (the `re` patterns of `ROOM_TYPES` and `guessRoomType`, `catalog.js:535-551`). Two kinds of room get the mark: rooms the old rule typed by a wrong word ("Guest WC" as a bedroom), and rooms whose Arabic, Kurdish or Turkish name the old rule could not read, which were left as "Other" and now read as a type. A room whose type a person chose against its name is not marked (its stored type is not the old rule's). The mark is not a verdict that the stored type is wrong: the person looks, and changes the type or keeps it. Keeping it is stored on the room (`typeOk: true`, cleared when the room's name or type is changed), so the mark goes away and does not come back (third check: the mark stored nothing, so a kept type would have stayed marked for ever). A tap on the mark opens a small window: "The name suggests {0}. Change the type or keep it.", with the buttons "Change type" and "Keep type". "Change type" sets the type to the suggested one, exactly as choosing it in the Type box does today (the room's items are not touched; the person fills them again); "Keep type" stores `typeOk`. `r6_room_type` gains: a room named صالة and typed "Other" carries the mark, and the same room typed "Bedroom" by hand does not; tap the mark on the demo's Guest WC, press "Keep type": the mark is gone after a reload; rename the room to "Guest WC 2": the mark is back.
10. **"Late"** (line 26) keeps today's rule: more than 15 points behind plan. The header stops contradicting its rows, and one word is used for work that is late. One visible change follows: a project 5 to 15 points behind with no late trade now reads green "On plan" where 3.2 showed amber "Behind plan", and the signed figure after the word is dropped.
11. **Walls that close no room** (line 40) follow the same switch as centre lines: counted in centre-line projects; in inside-face projects today's totals stay and the bill line says how many metres are not counted.
12. **Over / under budget** (line 13) is not shown while floors or apartments are repeated, because it cannot be right; "Expand repeats" brings it back.
13. **Money in the cash book is added as shown** (line 20): each row is rounded to what is displayed and the totals add the rounded rows, so tiles, Total row, Home and Excel agree to the dinar. Existing totals can move by less than one dinar per row that held a fraction.
14. **Damage 3.2 already did to plans** (lines 35, 39, 46). One function, `wlRepair(scope)`: (a) tidies overlapping walls when that gives every room its own space again (35); (b) puts doors and windows whose place lies beyond their wall back on the wall that holds their point (39); (c) rebuilds the rooms' door and window lists with the line-46 rule. One `wlWrite` and one message, the "Repair message" of section 11, which replaces the readers' separate messages for lines 35 and 39.

    **It saves and speaks only when there is something to repair**: (a) or (b) has work, or (c) has at least one door or window of the left-out set defined below. Otherwise it writes nothing and only notes the plan as checked. (Third check: read as first written, pressing Edit on an undamaged plan that 3.2 had turned into walls would have rebuilt the rooms' lists with every count at 0, so with no message, and changed the bill: a neighbour gains its copy of a shared door, `features30.js:229` against `:235-236`.) When it does save, the lists are rebuilt for both faces of a wall as at any wall save in 3.2, so a shared door is then deducted in both rooms.

    **When it runs:** once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there: Edit pressed (`ACT.plEdit` wrapper, `features30.js:75`); another floor, apartment or room chosen while Edit is on (`ACT.select`, `actions.js:759`, does not leave Edit mode, and a room of another apartment changes the plan too, `features27.js:43-48`); the project opened again or reloaded while Edit was left on (`openProject`, `actions.js:63-77`, and `reloadKeep`, `features4.js:89-98`, clear neither `plOn` nor `plEdit`); a copy or a delete that selects another plan (`actions.js:163`, `:193`, `:203`). It is built as one check at the place where the plan panel is drawn in Edit mode (`renderPanel`, `features27.js:93`), for people who may edit the plan, not as separate call sites; the plan is noted as checked before the repair runs, so the redraw that follows the repair's own save does not start it again. The site app is not a path (`features27.js:311` sets Edit off). What it cannot repair is listed in section 9.

    **Undo** takes the repair back, with three limits that the message and the owner's paper state. The Undo list lives in the open page only (`features4.js:69`; 40 steps, `:76`): it is emptied when the person leaves the project, opens another one or reloads (`:316-317`). Every later save of that plan's walls keeps openings on their walls and rebuilds the rooms' lists again. And the repair is made again the next time the app is loaded and that plan is drawn in Edit mode: nothing stored remembers a repair that was taken back. The repair can therefore not be refused for one project; an owner who wants to be asked first answers "Mark and ask" to question 3. The message ends "Undo takes this back while you stay in this project. The repair is made again the next time the app is loaded and this plan is opened in Edit."

    **The net,** for any save that reaches a plan without that moment. The rooms' lists are rebuilt in three places: after every save that goes through the `wlWrite` wrapper (`features30.js:239`, which runs `wlSyncOpenings`); at a Revit import (`features31.js:91`), which builds new lists and needs no net; and in the wrapper around `wlConvert` (`features30.js:232-237`), which writes the rooms' own entries when a plan is turned into walls and needs no net either, because a conversion only makes openings on walls of their own room. The saves that write a plan directly (the base `wlConvert`, `features30.js:49-58`; the two dimension saves, `:139` and `:208`; the wall type, `:353-355`) do not rebuild them.

    In the `wlWrite` wrapper, before the save, the app works out two sets on the plan as it is stored at that moment (its walls, its doors and windows, its rooms). **Left out:** the plan's own doors and windows that get no room by the edge rule (no room outline has an edge on their wall at their place), get one by line 46's fall-back by point, and are in no room's list as that room's own: an entry carrying the opening's `wl` id and no side "other" (typed entries and the neighbour's copy of a shared door are not looked at; `features30.js:223-227`). **Off their wall:** doors and windows whose place lies beyond the ends of their wall, the damage of line 39. After the save, n = the left-out ones that are in a room's list as its own, and m = the off-wall ones that now sit on a wall (line 39's `wcCarryOpenings` moves them at every wall save). When n is above 0 the app shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now."; when m is above 0, the reader's text of line 39, "{n} doors or windows were put back on their walls. The bill counts them again.", which stays in the app for this. (Third check: with "Mark and ask" or "Leave them" the second kind would have returned to the bill at the next wall change of that plan with no word.)

    Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a wall between two rooms (it was not on the plan before); two rooms joined (the second room is deleted before the save, `features30.js:126-135`, and its doors and windows pass to the first by the edge rule); a room opened and closed again; a room made with the Room tool, which gets the doors and windows of its walls at the next save of that plan, as today (`plMakeRoom`, `features27.js:284-298`, saves no plan; left for 3.3). An earlier wording counted by the lists alone (on the plan before, in no list then, in one after) and gave a false message in those last three cases. Both wordings were tried on 13 saves in `design321/final/net_sim2.js`; the one above is right on all 13, and the third check ran it on eight more (`design321/finalcheck/plan/net_more.js`).

    Four rare cases are written here so that nobody is surprised by them. One gives a true message: after the Room tool, a door in a not-room-bounding wall inside the new room is counted at the next save (it belonged to no room). In the other three a left-out door is added without being counted, or the count is short. All three need a save that reaches the plan before the repair has rebuilt the lists (after Undo of the repair, or when the repair's own save failed): the first save is a Join and the door stood in the room that is deleted; the first save is a room pick-up that carries the room's point outside its old outline (`wlMoveRoom` stores the new point before the save, `features30.js:113`); the first save opens the room that holds the door and a later save closes it again.

    `wlRepair` uses the same rule on the plan as it stands after its own steps (a) and (b), does not count again a door or window that it has itself put back on its wall (those are in b), and silences the net for its own save.

    (This is the recommended answer to question 3 in section 16. If he chooses "Mark and ask" or "Leave them", (a) and (b) become a marked warning with a "Repair" button, or are left out. The net stays in both cases, with both of its counts, because neither line 46's rule nor line 39's keeping of openings on their walls can be held back from later saves of that plan's walls, and the question itself tells him so.)

15. **Guides**: 3.2.1 gets a short "What changed in 3.2.1" sheet in English, Arabic and Kurdish, and the existing guides are corrected only where they name a button or label that no longer exists. All guide pictures are retaken in 3.3, when the look changes anyway.
16. **Build order**: part A, then C, then B, then D (section 12), so the riskiest change (line 1) is exercised by every later test.
17. **Centre lines and plans that are not walls yet** (line 43). A plan becomes walls when someone presses Edit on it, or when it comes from Revit. In a centre-line project a plan that is placed but has never been opened in Edit is still measured by the 3.1 rule, between inside faces, and its bill line says so ("inside faces: plan not turned into walls yet"); a building-level line that adds both kinds says how many plans are still on inside faces. When such a plan is turned into walls, the conversion message adds "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." The Wall settings confirmation counts walled plans only and adds "Plans that are not walls yet follow when they are opened in Edit." **Not chosen:** converting unwalled plans in memory so that every line is on centre lines at once. It would make the bill depend on a conversion nobody has looked at, through the very function line 35 repairs, and it turns line 43 from medium into large. One rule for every plan arrives in 3.3, which retires the 3.1 editor. On floors with apartments the two leaves of a wall between apartments stay measured where they face each other and are subtracted from the centre-line outside total, as the reader proposes.

    **The scope of the bill line decides.** A floor-level or building-level line follows the floor's plan (`plPlanLength`, `features29.js:20-26`): a floor that is not walls yet is measured between inside faces even where apartments on it are already walls, and its line says so.

    **The opposite state** (third check): a floor that is walls, with an apartment on it that is not walls yet. It arises when an apartment is added to a floor after Edit was pressed on that floor, or to a floor that came from Revit. There the floor's and the building's lines count none of that apartment's walls: `wlCtx` (`features30.js:19-27`) gives such an apartment rooms without walls, and `wlFloorTotals` (`:315-317`) adds walls only. That is so in 3.2 today. Measuring those apartments by the 3.1 rule instead would change the totals of existing projects by itself, so it is not done: the length stays as in 3.2, and the line now says "{n} apartments not turned into walls yet are not counted".

    **Pressing Edit on a floor** turns into walls whatever on it is not walls yet: the floor itself and each such apartment (`features30.js:319-333`). Today the `ACT.plEdit` wrapper (`:75`) converts only when the floor itself is not walls; it now also converts when an apartment on it is not. The message gives the floor's total before and after.

    **All or nothing for a floor** (line 35 lets a conversion refuse a plan; today the floor's conversion goes on whatever happened to an apartment, `:328-333`). The conversion is first worked out, without writing, for the floor's own rooms and for every apartment that is not walls yet (`wcFromRooms` is pure). If any of them is refused, nothing is written and the message names the rooms and the apartment. When the floor is already walls and a late apartment is refused, the apartment stays as it is and the note stays on the line.

    For these texts `plPlanLength` also reports how many scopes went each way and how many apartments are not counted.

18. **WhatsApp bill text** (`features4.js:196-206`, found beside line 24): the line "Direct cost (materials + labour)" is removed from the message; the tender price, built area and trades stay.

    **Its trade amounts follow the tender paper** (third check). The paper's trade headings become the sums of its printed lines (line 10), while the message multiplied each trade's unrounded amount by the markup; in the demo 14 of the 19 trades would have differed between the two texts a client can receive, by up to about 1,000 dinars (Paints & Coatings by 1,002). Under the recommended answer to question 2 the message takes each trade's amount from the same `tenderLine` sums as the paper and adds a "Rounding" line when the paper has one, so both texts list the same trades and end on the same tender price. Under answer B the message's trades equal the paper's and its "Tender price" stays the app's figure (the paper then ends on the sum of its own lines: the two prices that answer costs). Under answer C the message is unchanged, as the paper's amounts are.

    No new text ("Rounding" comes with line 10). `d4_labels` asserts the message holds "Tender price" and not "Direct cost"; `d1_tender` asserts that every trade amount in the WhatsApp window equals the same trade heading on the paper. Offering the same choice as the tender document for this message waits for 3.3.

19. **The touch rule** (line 57) also covers plans that are not walls yet (the 3.1 editor's pointer-down in `plBind`), so no plan moves on one slide.
20. **Kurdish dates use month names** (line 70); numbers only was not chosen. The spelling of the 19 words is question 4. Two spellings are in doubt and are put to him by name: تەممووز (also written تەمووز) and کانوونی (also written کانونی).
21. **A team project that cannot be read** (line 3): a failure that is clearly "no permission" is tried once more when the card is tapped; if it is refused again the person reads "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." with Remove and Close, and the card carries a "No access" chip. **"Clearly no permission"** means the error's text holds one of the five access words: permission, denied, not_granted, forbidden, unauthori. The list `netErr` uses (`features13.js:14`) also holds invalid, too large and quota; a read refused for one of those is not a loss of access and must not offer Remove (third check). The catch at `features3.js:648` throws the error away today, so it must first look at it. Every other failure is "No connection", with no Remove. Remove is therefore offered in two cases only: the server answers that the project is gone (a read that succeeds and finds nothing, the reader's fix), or that access was taken away. A read that the offline queue answered by itself is no answer from the server (decision 29). How the real server answers a reset invite link cannot be seen on the test copy; this covers both answers.
22. **"Saving" is not the same as "busy"** (line 1). `guard` stays busy for as long as a form window is open, and during exports and the AI check. The "Saving…" sign is therefore driven by saving, not by `busy`. A save is in flight from the first database write of the running action until that action ends; the gaps between its writes count (reads are not wrapped, so a plain count of writes would fall to zero between two writes of one save). The sign shows when that has lasted 0.4 s. Writes are seen in `wrapDb` (`features4.js:79-88`: set, update and delete at `:82`, add at `:84`), the outermost database wrapper; the offline queue's own sending (`features13.js:46-51`) is not counted. A tap refused while a save is in flight gets "Still saving - try again in a moment."; a tap refused while the app is busy for another reason gets "Still working - try again in a moment." Clicks inside an open window keep today's path (they never reach `guard`).
23. **After an offline spell** (line 5): when entries are moved to "Not saved" and their project is open, the screen is reloaded once from the server (line 6's reload) with "The screen now shows what is saved.", so a refused value does not stay on the screen as if it were saved.

    **Which entries.** An entry belongs to the open project when its path starts with that project's root or with `w/<P.siteKey>/` (in the site app `w/<wk.key>/`). Daily reports, attendance, store, inspections, defects, safety, RFIs and material approvals live under the site path, not under the project's root (`features3.js:262`, `features5.js:128-129`); the first wording missed them (third check).

    **When.** The reload is owed from the moment such an entry is moved to "Not saved". It is made at the end of the first flush that leaves the waiting list empty (a flush that stops on a lost signal leaves entries waiting, and a read would then be answered partly from them), and it waits until no action is running, no form window is open and no box in the page holds text that is not saved yet: a text or number box inside `#main` that has focus and whose text differs from its saved value. The reload then runs when that box is left, after its own save. Line 6's own reload after a refused save waits for the same three things (section 8, item 2). If the reload cannot read, the screen is left as it is and the reload stays owed.

    **After "Try again".** When an entry of the open project is sent again from the "Not saved" list and the server takes it, the same reload runs, with the same waiting, so the screen does not go on showing the older value (third check).

    A flush is started by a timer, by the signal coming back (`features13.js:52`) or by "Send now" in the Connection window (`:61`). In the site app the reload is `openWorker` (`features3.js:565`), whose path the reader did not read to the end; it is read before line 6 is written (section 15).

24. **Tender paper against certificates** (line 10): a line amount on the tender paper can differ from the same line's "Contract amount" on a payment certificate by up to half a dinar for each unit of quantity, because the paper multiplies by a rate rounded to the whole dinar while certificates keep the unrounded amounts, and issued certificates must not move. In the demo the largest difference is about 820 dinars (line 5.1, wall primer: 2,111.52 m² × 1,515 = 3,198,953 on the paper against 3,199,771 on the certificate); line 4.1 differs by 369 and line 1.1 by 40 (8,762,490 against 8,762,530). These figures are worked out from the saved 3.2 tender (`audit33/office/tender_s8.html`) with this rule, not from a built fix. For the same reason the "Rounding" row, 44 dinars in the demo, can reach a few thousand dinars in a very large bill (my estimate: the line differences partly cancel). The totals agree.

    **Trade headings** on the paper are the sums of their printed lines, so a heading can differ from the same trade's amount elsewhere in the app (certificates, the bill on screen) by the sum of its lines' differences: in the demo by up to about 1,000 dinars (Paints & Coatings: 15,162,390 on the paper against 15,163,392). The WhatsApp message follows the paper (decision 18).

    **A quantity with a third decimal** (third check). The limit above holds only when the printed quantity is the stored one. Quantities the app works out are rounded to two decimals, but a typed or imported one can hold more (`actions.js:312`, `features2.js:118`). The paper therefore prints a quantity with two decimals, or with three when the stored quantity has a third decimal (12.345 t), and multiplies the printed quantity. Printed with two, 12.345 t at 1,353,550 would have stood 6,768 dinars away from its certificate line. A quantity with more than three decimals leaves the rounded-off part of the quantity times the rate (under 0.0005 × the rate), carried by the Rounding row. `d1_tender` gains one line with the quantity 12.345.

    One rounded rate for the bill, the tender, the certificates and Excel is 3.3.

25. **Translations are done part by part**, as soon as a part's wording is final, because some tests assert Arabic or Kurdish text; the pass at the end is the last sweep and the four-language crawl.
26. **Room names that hold a "hall" word** (line 16). The words that only mean "hall" (salon, hall, صالة, هۆڵ) are tried after the dining words, so "Dining hall", "صالة طعام", "صالة الطعام", "هۆڵی نانخواردن" and "Yemek salonu" are dining rooms; with the reader's order they would be typed as living rooms. Tried on the reader's 69 names: none of them changes (`design321/recheck/rt2.js`). The complete word lists are in section 11 and go to the owner to read.
27. **The room-name rule** (line 16), as it stands after the second and third checks. The second check tried 215 further names on the rule of decision 26: 110 right, 44 a wrong type, 61 no type. The third check tried 215 more on the rule as extended after that. It stays one pure function with a table test. The reference is `design321/final/roomrule.js` (version 3) with its 262-row table `design321/final/roomtable.js`; the full rule and the word lists are in section 11. **Principle: a wrong type is worse than no type**, because a wrong type fills a room with the wrong items.

    (a) **Fold** the name and the word lists the same way before matching, so that a name typed in capitals, without the Turkish letters, on a Kurdish or an Arabic keyboard, or without the Kurdish letters is read the same. The third check added the second Kurdish h (ھ, read as ه), ؤ (read as و) and one و for two.

    (b) **Joining words.** The part before the first joining word is tried first, so "Master bedroom with bathroom" is a bedroom. After a "with" word (with, w/, ile, مع, لەگەڵ, بە) the part behind is never read: "Room with bathroom" is a room, not a bathroom. After an "and" word or a sign (and, ve, و, +, &, /, a comma, a bracket, a dash with spaces) the whole name is tried when the first part gives nothing, unless that first part is a room or a unit of its own (room, shop, suite, apartment and the like). A Turkish word ending in -li or -lu whose stem is a room word ("Banyolu yatak odası") is dropped before reading.

    (c) **Pair rows** come first: a store word with a staircase word or a kitchen word = store; a balcony word with a kitchen word = balcony.

    (d) **The general living words** (salon, saloon, hall, family, صالة, صالون, هول / هۆڵ, ساڵۆن) are tried after the dining words and give no type when the name also holds a stop word (meeting, prayer, sport and the like): a meeting hall is not a living room.

    (e) **Word edges.** Latin words must begin a word of the name. Arabic and Kurdish words are read anywhere in the name, except those the table marks "must begin a word" (درج, سلم, شرفة, ديوان, دراسة, هول and others, so درج is not read in مدرج). Some rows have "not" words: a guest word with a parking word gives no type.

    (f) **Words added or taken out** are marked in section 11; ردهة (in Iraq also a hospital ward) and دەروازە (a gate) are no longer read.

    **Results.** The table: 262 rows, all right under each of the three answers to question 5. The second check's 215 names: 213 right (the rule of decision 26 alone: 110). The third check's 215 names: 213 right, and this must be read honestly: words were added for these very names after they were tried, so a fresh list would score lower. Known misreadings, left for 3.3: "Bathroom lobby" and "WC lobby" (read as bathroom), "Retail store" (store), "Terrace kitchen" (balcony), "Study hall" (living room), and "BR-2" (no type). Right now, where the rule of the second check was wrong: "Guest parking", "Cook's room", "Su deposu" and "ردهة المرضى" get no type. Of the first reader's 69 names two change, both on purpose (decision 28; `design321/final/try69.js`).

28. **Maid's room and guest room** (line 16). "Maid" moves from Store to Bedroom, with خادمة and کارەکەر (my call: it is a small bedroom; the 3.2 rule and the reader had it as a store). A plain guest room (guest, misafir, ضيوف, میوان) is its own row, tried last, and its type is the owner's answer to question 5; this document is written for "the room where guests sit" (Living room). Whatever he answers, "Guest WC" is a bathroom, "Guest bedroom" a bedroom and the Turkish "misafir odası" a living room. The reader's unit row 'Guest room' -> bedroom therefore becomes 'Guest room' -> living, or stays, by his answer.

    **What this does to rooms that exist** (third check). The 3.2 rule types every "Guest room" as a bedroom and every "Maid room" as a store (`catalog.js:535-551`). With the answer "living room", every existing room named Guest room and typed Bedroom gets the "Check type" mark, also where it really is a guests' bedroom; with the answer "bedroom" none does. Existing maid's rooms typed Store get the mark in every case, and so does a guest room with an Arabic or Kurdish name that was left as "Other", like any room whose name the old rule could not read (decision 9). The person changes the type or keeps it, and a kept type loses the mark (decision 9). The owner is told both, in the question and under his list of choices.

29. **A read that the offline queue answers by itself is not an answer from the server** (lines 3 and 5; third check). With changes waiting, the queue wrapper answers a failed read from its stored copy and the waiting entries; when there is no stored copy it answers from the waiting entries alone (`features13.js:33-34`). A team project's record then reads as found, holding only the totals fields that every edit writes (`app.js:208`): no name and no rooms. This is the normal weak-signal case, not a rare one: the person changed something while the signal was down.

    Such a read is marked on what the wrapper returns (for example `queueOnly: true`); a read answered from a stored copy, as the site app's reads are, is not marked. `loadProjects` treats a team record read with that mark, or with no name, as "no connection": the card is off, nothing is written to `babyT_<key>`, and a tap shows the No connection window. `openProject` treats a project record read with that mark as no connection **before** it replaces the open project: today `P` is replaced at `actions.js:68`, before the collections are read, so a reload with no signal could leave a part-record on the screen.

    `s2_offline_team` gains: cut the signal, rename a room, go to My projects: the card keeps its name with the "No connection" chip, and `babyT_<key>` is unchanged.

30. **What the "Not saved" list holds, and its two headings** (lines 5 and 6; third check).

    **The list** holds and counts every refused entry except the app's own background writes: paths under `sh/` (the client page), the site copy, the activity log, and an update of the project's own record that holds only computed totals fields (grandPair, grandTotal, directTotal, totalArea, roomCount, floorCount, unitCount, updatedAt, progressPct). A kind with no name in the label table (`features13.js:58`: floors, apartments, certificates, variation orders, diary, deliveries, labour payments, versions, actual costs, members, the project's own details) is listed as "Change". The reader's rule, "only kinds that have a name", would still have thrown a refused certificate or variation order away silently. `s5_queue` gains a refused variation order: it is listed as "Change" and counted.

    **The headings.** "Not saved" is used only when the call that failed was a write (`wrapDb` knows which). A read that fails for lack of signal, such as opening one of your own projects with none (`actions.js:66`), gets the heading "No connection" and the sentence "This could not be opened. Try again when the signal returns." A save that fails for lack of signal never reaches either message: the queue keeps it (`features13.js:28-29`).

31. **The one-time repair of restored copies** (line 8; third check).

    (a) `loadProjects` copies `restoredAt` as well as `clientKey` from a team record onto the list entry. A team project's entry never showed `restoredAt`, so every team project looked like an original, and a real project that had itself once been restored could have lost its own link to a copy of it.

    (b) The link is removed from the opened copy only when another project in the list holds the same `clientKey` and truly has no `restoredAt`. When every holder was restored the app cannot tell which is the original: nothing is changed and nothing is shown. This case and the copy restored into another account are the two the app cannot settle; the owner is told what to do by hand (section 9).

    (c) The repair runs only under the conditions `publishClient` itself uses (`features5.js:273`): not in a shared view, not in the admin view, and only for a person who may manage the project. Anyone else who opens the copy changes nothing and sees nothing.

    (d) The repair does not publish. A copy that was edited has overwritten the client's page with its own data (that is the fault itself), and the page stays so until the original publishes again. The message therefore ends "Open the original project and press Update now, so the client sees the right project again."; the same step is in the list of hand work; and `s3_restore` asserts, after that step, that `sh/<origKey>/x/meta.name` is the original's name. Publishing from the original automatically was not chosen: the session that opens the copy may not be allowed to write the original, and the original's manager should see the page before the client does.

32. **The certificate's paid state is drawn by the person's real right to change it** (line 31; third check). The heading is drawn inside `renderSite`, whose wrapper sets `canWrite` to true for everyone who holds "certsEdit" while it draws (`features3.js:677`). For the Accounting manager job and the old accountant role (certsEdit without boqEdit; `features10.js:26` and `:38`) the heading was therefore drawn as buttons, which `applyReadOnly` then hid: no paid state at all, and nothing on an unpaid certificate. The reader's fix and test covered the Accountant job only.

    The wrapper now keeps the value `canWrite` had before its override in a variable the heading reads. "May change the paid state" = that value and the "prices" permission (`features2.js:231`). For everyone else, paid and unpaid are both drawn as a plain chip: "✓ Paid" with its date, or "Waiting for payment". `d5_cert_acc` gains an Accounting-manager member (certs and certsEdit, no boqEdit): sees the paid chip with its date, sees "Waiting for payment" on an unpaid certificate, and can print.

    The Accounting manager still marks a certificate paid as today, by recording the client's payment against it in the cash book (`features9.js:80-82`); a "Mark as paid" button on the heading for the cash roles waits for 3.3.

33. **"Change rate" on a supplier payment** (line 23; third check). The owner is asked to have his accountant look at old payments made in the other currency, and a wrong rate could not have been corrected at all in 3.2.1. So the Supplier payments table (`features25.js:69-70`) gains one button, "Change rate", on payments whose money is converted (`forCur` differs from the payment's currency, or a 3.2 payment aimed at an invoice in the other currency), for people who may pay suppliers (`mrCanPay()`). A small window shows the payment's line, the rate box and the live "Settles …" line of decision 4, with the note "Only the rate changes. The money paid stays as recorded." Save writes the one field (`pcol("supPays").doc(id).update({fx})`) and logs "Supplier payment rate changed" with the old and the new rate. The money paid, its cash-book row and its date do not change.

    `t5_money` gains: a $ 1,000 invoice paid with IQD 1,310,000 at a saved rate of 1,315 shows $ 3.80 still owed; Change rate to 1,310: the invoice reads "Paid" and the cash-book row is the same as before; a member without "supPay" has no button.

    Editing or deleting a supplier payment stays 3.3, and an old other-currency payment made without choosing an invoice stays "Paid in advance" until then. Not provable on the test copy: whether the real server lets a member update, and not only add, a supplier payment (section 15). If it refuses, line 6 shows the refusal and the rate stays as it was.

34. **Counted, not deducted** (line 46; third check; this settles what the section left "to verify while building"). A door or window that gets its room through the fall-back by point is always counted in that room. Whether it is deducted from the room's wall finish depends on its wall. When the same room lies on both sides of the wall, the wall is not part of that room's perimeter: the opening is counted and **not** deducted (one flag on the list entry, `noDeduct: true`, honoured where `geo()` builds `fDoors` and `fWins`, `app.js:235`). When the fall-back finds the room on one side only, the wall bounds that room: the opening is counted **and** deducted.

    On the sample house, floor L1: the doors o159059 (wall w4416, Hallway on both sides) and o232233 (wall w232195, Primary Bathroom on both sides) are counted and not deducted; the windows o428254, o428419 and o428727 (walls w427684, w428092 and w427849; Great Room on one side only, found at + 1.0 m) are counted and deducted. So the Great Room's wall finish goes down by three windows, about 3.0 m², and the Hallway's and the Primary Bathroom's finishes do not change. `w_rev05_import` asserts those five entries and the three rooms' finish areas.

35. **Which doors and windows travel with a picked-up room** (line 39; third check). "Owned by the picked-up room" is decided from the plan as it is before the move, not from the stored `plan.op[].owner`: that field is empty on every imported plan (`features31.js:81`) and points at the source's rooms in every duplicated apartment or floor (`actions.js:183-185`, `:198-199`). The openings that travel are those the list rule gives that room as its own on the old walls: `wlDerivedOpenings` on `wlOf(scope)` before the change, entries without side "other". A builder who matched the stored owner would have passed both named tests and then dropped the room's own doors and windows on an imported or duplicated plan. `w_g5_openings` gains a pick-up on a plan whose openings have no owner (as after a Revit import) and one in a duplicated apartment: in both, the room's own window is on its wall after the move and still in its list.

## 6. Scope: the 30 lines

"Cure" = the fault ends. "Stop-gap" = it is made harmless or visible now and cured in 3.3. Size S = small, M = medium.

@@SCOPE@@

Stop-gaps and why they cannot be cures yet:

@@STOPS@@

## 7. Shared pieces (built once, used by several fixes)

@@SHARED@@

## 8. Where two fixes meet (read before planning)

1. **`loadProjects` (`features3.js:645-651`) is edited by lines 3, 8, 20 and 30.** Do them in that order. Line 3 separates "no connection" and "no access" from "really gone" (decisions 21 and 29: a read the queue answered by itself, or a record with no name, is "no connection"); line 8 adds `clientKey` and `restoredAt` to the fields copied from a team record onto the list entry, so that its repair can find a team original and can tell a restored project from one that never was (decision 31); line 20 copies the team project's rate and currency pair; line 30 reads the member record for permissions, and with it the "prices" permission for the card (decision 7). **Where lines 3 and 30 meet** (third check): on a card that cannot be read, line 30 wins. The card shows name, area, rooms, progress and "—" for the price, for everyone, and `babyT_<key>` stores no money. After each, rerun the tests of the earlier ones (`s2_offline_team`, `s3_restore`, `r7_money_agree`, `r1_home_roles`).
2. **`guard` (`actions.js:847`, wrapped at `features4.js:315` and `features20.js:46`) is edited by lines 6 and 1.** Line 6 changes the catch branch (message, reload); line 1 changes entry and exit (kept changes, visible refusal). Write line 6 first, then line 1 as one combined rewrite. `errSentence` (line 6) is also used by line 5. **Reloads against a box that is being typed in** (third check): the reload of line 6 and the reload of line 5 (decision 23) both go through `openProject`, which redraws with the first tab and the first selection before `reloadKeep` puts them back (`actions.js:72-76`, `features4.js:91-97`), so line 1's waiting redraw does not hold them and a box being typed in would be destroyed with its text. Both reloads therefore wait while a text or number box inside `#main` has focus and holds text that differs from its saved value, in the first variant and in the fallback alike. `s4_refused` and `s5_queue` each gain that case.
3. **The Home overview (`features9.js:245-266`, `features21.js:190-197`) is touched by lines 20, 30 and 26 (part C, one sitting) and by lines 22 and 25 (part B, labels only).** `r7_money_agree` (part C) finds the cash tile by its position, the third tile, not by its label, because line 25 later renames it from "Profit so far" to "Cash balance".
4. **One cash-balance figure.** After line 20 the demo's cash balance is **IQD 44,219,995** everywhere (56,454,683 − 12,234,688); 3.2 shows 44,219,996 in some places. Part C is built before part B, so the label test of lines 25 and 22 (`d4_labels`) asserts 44,219,995 and "the same figure on Home and in the cash book".
5. **Papers use the new number and date functions.** `tenderLine` (line 10), the tender cover and the Excel heading (lines 24, 11) print through `nf` (line 17) and `dFmt` (lines 17, 70). Part C's lines 17 and 70 are therefore built before part B.
6. **The tender download gains one click** (line 24). Older test and review scripts that click `[data-act=tender]` and expect a file at once must press "Download" in the new window; change the shared helper once.
7. **Words for late** (line 26): tests and guide text that quote "Behind plan", "Behind", "Behind schedule" or "Task overdue" are updated with that fix.
8. **Plan: one option object for measuring.** Lines 43 and 40 both extend `wcKinds`/`wcTotals`. With no option, and with `measure:'clear'`, the result must deep-equal today's on every fixture; the 3D view and `wlFloorTotals` also read `wcKinds` and must see no change.
9. **Plan: one repair function** (`wlRepair`, decision 14) serves lines 35, 39 and 46: one write, one message. It runs once per plan per page load, the first time that plan is drawn in Edit mode, whatever led there, and is built as one check where the plan panel is drawn in Edit mode, not as call sites. It is built after line 46. It writes and speaks only when it finds something to repair; on a walled plan with no damage it only notes the plan as checked (`w_g1_convert` asserts that the rooms' lists are byte-identical and nothing is written). Undo of the repair holds only while the person stays in that project, and the repair is made again at the next page load.
10. **Wall move** (line 38) is reached by dragging, by typing a temporary dimension and by typing a saved dimension, and on a phone through the new touch rule (line 57): test all four after both are in.
11. **New wage payments are whole dinars** (line 20); the "Pay the difference" payment of line 12 follows the same rule.
12. **Line 8 strips every field whose name ends in "Key"** from the top level of the restored project record only (the `meta` object at `features4.js:146`), never from the backup's collections: supplier payments carry `supKey`. The project record's fields ending in "Key" are exactly clientKey, shareKey, siteKey and teamKey (checked in the code and in the saved demo states).
13. **If the owner picks a smaller batch** (question 1), these go in or stay out together: 10 with 24; 40 only with 43; the Excel rows of 22 only with 11; the repair (35, 46) only with 39; the figure 44,219,995 of 25 only with 20; 5 only with 6; the repair of 8 only with the `loadProjects` edit of item 1; the WhatsApp trade amounts of decision 18 only with 10; `latinDigits` on papers (decision 8) only with 17; "Change rate" (decision 33) only with 23; the all-or-nothing conversion of a floor and the "apartments not counted" note (decision 17) only with 35 and 43.
14. **Plan pointer handlers** (`plBind`, `features27.js:205-247`: pointer down at `:212-220`, up and cancel at `:232-246`; `wlDown`, `features30.js:142-146`, and `wlUp`, `:151-163`, both wrapped again later in the file, `wlDown` at `:262` and `:335`, `wlUp` at `:265` and `:339`) are edited by line 1 (part A) and by line 57 (part D). Line 57 is written on top of line 1's version. Rule: while a save runs a finger may still pan and tap-select (nothing is written); only a move is refused, with the words of decision 22. `p9_touch` gains that case, and `s6_typing` is rerun after line 57.
15. **Line 5 uses line 6's reload** (decision 23); `s5_queue` (a) also asserts that the name box and the tree read "Living room" after the refusal, and "Diwan" after a successful "Try again". It also gains: a form window that is open when the flush ends keeps its typed text, and the reload comes after the window is closed; a refused daily-report approval made in the office app (a path under `w/<siteKey>/`) starts the reload too; a refused variation order is listed as "Change" (decision 30); after the reading copies are freed, `babyC_u/<uid>` and `babyC_u/<uid>/p` still exist and a restart with no signal shows the project list, not the sign-up form (decision 6).
16. **Month labels** (`features2.js:309`, `features3.js:419`) are edited by line 54 (skip the first label when it would overlap the next) and by line 70 (the date function): do 54 first.
17. **Existing tests that change with a fix**: `tests_mr/t9d_version.js` (version, section 3); the scripts that click `[data-act=tender]` and expect a file at once (`test5`, `test23`, `test23c`; also `all.js`, `audit33/office/arith.js`, `audit33/office/walk5.js`, `audit33/lang/cap.js` and the guide scripts `guide/s1c.js` and `guide/ml/s1c.js`, for those that are rerun; item 6); the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`), which gains a way to refuse one path with an error whose message holds a chosen word: "permission" for the no-access case and "quota" for a refusal that must stay "No connection" (line 3, decision 21); it has none today. No existing `tests_mr` script quotes "Profit so far", "Cost / m²", "GRAND TOTAL", "Behind", 44,219,996 or "Total qty".
18. **`latinDigits` at every paper save** (decision 8) is built with line 17, in part C, before part B writes `tenderLine`. The nine page saves and the five Excel saves are listed in decision 8. `r4_numbers_locale` asserts it on the saved tender and certificate with the Arabic-numerals switch on, and is rerun after part B has changed the tender.
19. **`tenderLine` is shared by the tender paper and the WhatsApp bill message** (decisions 18 and 24): one function gives each line's printed quantity, rate and amount, the trade sums and the Rounding figure, and the paper and the message both read it, so they cannot drift apart. `d1_tender` compares the two.
20. **The fallback of line 1** (decision 5) has its own rule and its own version of `s6_typing`. If the trial of section 12, step 2 chooses it, the kept-changes list of line 1 is not built, the two sentences of the line-1 section marked "first variant only" do not apply, and line 1 of "What's new" takes its bracketed wording.

## 9. Old projects and stored data

**Nothing is rewritten in bulk.** These optional fields are new; a record without them behaves exactly as in 3.2:

| Where | New field | Meaning |
|---|---|---|
| Project | `wallMeasure: 'centre'` | Written by the two "new project" paths and by the Wall settings switch; absent = inside faces (today's rule). Copies, restored backups, team copies and currency conversion keep what the source had. |
| Project | `clientKeyAt` | Stamp on client links made from 3.2.1 on, so a link created inside a restored copy is never taken for a borrowed one. |
| Supplier payment | `forCur` | The currency of the row the payment window was opened for. |
| Wage payment | `extra: true` | A "difference" payment; a week may now hold more than one payment per worker. |
| Room | `typeOk: true` | The person looked at a "Check type" mark and kept the type; cleared when the room's name or type changes (decision 9). Older versions ignore it. |
| Room, door / window list entry | `noDeduct: true` | An entry made from a door or window whose wall has the same room on both sides: counted, not deducted from the wall finish (decision 34). The plan's own opening records keep their shape. Older versions ignore the flag and deduct. |
| Device only | `babyT_<key>`, `babyQx_<uid>` | Last known card of a team project (name, area, rooms, progress, currency, updatedAt; no money, decision 7); the list of refused entries. Offline queue entries may carry a `reason`. |

A plan may also gain one short joining wall when a wall is moved at a plain split (line 38); older app versions read it as an ordinary wall.

**Every case where a figure an existing project shows can differ after 3.2.1**, and how the person learns of it:

| Case | Line | What changes | How the person is told |
|---|---|---|---|
| Number and date wording | 17, 70 | Marks and month names only; no amount. With the Arabic-numerals switch on, the dates and the digits inside descriptions on printed papers and Excel files change from Arabic digits to 1, 2, 3 (money on papers always was); digits someone typed in Arabic form, in a name or a note, also print as 1, 2, 3 on papers (decision 8). Old lines of the activity log keep the way they were written | "What's new" |
| Tender document | 10, 24 | Every line is printed as net quantity × all-in rate = amount (demo line 1.1: 217.80 × 41,195 = 8,762,530 becomes 198.00 × 44,255 = 8,762,490); a quantity that holds a third decimal is printed with three; trade subtotals are the sums of the printed lines; a "Rounding" row (demo about −44); the tender price itself is unchanged. A line can differ from the same line on a payment certificate by up to half a dinar for each unit of quantity (in the demo at most about 820 dinars), and a trade subtotal from the same trade elsewhere in the app by the sum of its lines' differences (in the demo up to about 1,000 dinars; decision 24). The client's copy shows no cost, overheads, profit or waste % unless turned on; one more click before the download | The choice window; "What's new" |
| Excel bill | 11 | "GRAND TOTAL" becomes "Direct cost (materials + labour)"; new rows down to "Tender price"; "Cost per m2" becomes two rows, so row positions move. No amount changes | The "Internal cost bill" note; "What's new" |
| WhatsApp bill text | decision 18 | The "Direct cost" line is gone. Each trade's amount is the sum of the tender paper's printed lines (in the demo 14 of the 19 trades move, by up to about 1,000 dinars), with a "Rounding" line when the paper has one; the tender price is unchanged | "What's new" |
| Per-m² figure in the project header | 22 | "Cost / m²" (direct cost per m², demo 297,929) becomes "Tender price / m²" (demo 350,663) with "direct 297,929" under it | The new label; "What's new" |
| Cash-book totals | 20 | Less than one dinar per row that held a fraction (the demo: 44,219,996 → 44,219,995). Home shows the new cash figure for a project only after that project is next opened. The Daily summary's money line still adds the raw amounts and can differ from the cash book by one dinar until 3.3 | "What's new" |
| Company total in one currency | 20 | Each project is converted at its own rate, so every person reads the same figure when the total is shown in one of the project's own two currencies; there a newer rate in the viewer's own Price tracker no longer moves it, so the owner's own figure can change too. Shown in another currency, the total still goes through the viewer's own Price tracker, as today. A team project in another currency pair gets its right currency on Home (3.2 shows it as IQD / $) | "What's new" |
| Supplier balances | 23 | A 3.2 payment aimed at an invoice in the other currency now settles that invoice at its stored rate; the supplier's stray "Paid in advance" in the other currency disappears; "owed to suppliers" on the company overview and the overdue flag follow. Where the stored rate was a careless one, the invoice can show a small amount still owed or paid in advance until the accountant corrects the rate with "Change rate" (decision 33) | The second line "= $ 1,000.00" under the payment |
| Payroll | 12 | Nothing is paid by itself; past paid weeks whose attendance was changed afterwards show "Not paid yet" | The chip itself |
| Over / under budget | 13 | Over / under and "Value of work done" show a dash on repeated places; the "Over budget" alert is not raised while repeats exist, so the bell and Home's count of alerts can drop by one | The words in its place; "What's new" |
| Schedule header | 26 | The signed figure after the word goes; a project 5 to 15 points behind with no late trade changes from amber "Behind plan" to green "On plan"; with a late trade it reads "N trades late" | "What's new" |
| Home, by permission | 30 | Money tiles, table columns, the one-currency block, the Guarantees button, the Daily summary's money lines and the card's price appear only for projects where the viewer holds the permission; a tile can be a part-sum; nothing is shown while the member record cannot be read (offline) | The small line "from 2 of 3 projects"; "What's new" |
| Room types | 16 | No figure. A room shows "Check type" when its stored type is the one the 3.2 rule gave and the new rule reads its name differently (decision 9): rooms typed by a wrong word, and rooms with Arabic, Kurdish or Turkish names that were left as "Other". With the recommended answer to question 5 that includes every room named Guest room and typed Bedroom, and in every case maid's rooms typed Store (decision 28). The person changes the type or keeps it; a kept type loses the mark | The mark |
| Plans damaged by 3.2 | 35, 39, 46 | Room sizes, door and window counts and their deductions return to what the drawing shows when the plan is drawn in Edit mode, with nothing edited (decision 14); a plan that holds a door or window in a wall bounding no room (in practice plans imported from Revit) also at any later save of its walls. The wall finish of a room that receives such a door or window goes down by its area, unless the same room lies on both sides of its wall (decision 34). A plan with no damage is not written and nothing is said. **Not repaired:** a wall that 3.2 left slanted and the room sizes it changed (delete the wall and draw it again); windows that 3.2 slid along a wall; merged rooms whose walls were moved after the damage (for those the app stops further damage and names the rooms) | One message naming the rooms and counts. Undo while the person stays in that project; the repair is made again the next time the app is loaded and that plan is opened in Edit |
| Restored copies made before 3.2.1 | 8 | The borrowed client link is removed from the copy when the original is in the same person's list and can be told apart, and the person may manage the project (decision 31). Not settled by the app: a copy restored into another account, and two holders of one link that were both restored. No figure changes. The client's page may go on showing the copy's data until someone presses "Update now" in the original | One message that ends with that step |
| Wall lengths, existing projects | 43, 40 | No length changes. "From plan" lines now name the rule ("inside faces") and say how many metres of wall close no room and are not counted. Lengths change only when the manager switches the project in Wall settings (demo apartment: 83.30 m → 88.75 m) | The line text; the confirmation with both numbers |
| Wall lengths, new projects | 43, 40 | Centre lines once a plan has been opened in Edit (decision 17); walls closing no room counted | The bill line names the rule; the message at conversion |
| A floor that is not walls yet, in a centre-line project | 43 | Its floor-level and building-level lines stay on inside faces, even where apartments on it are already walls, until Edit is pressed on the floor (decision 17) | The line text; the conversion message with the floor's total before and after |
| A floor that is walls, with an apartment on it that is not walls yet | 43, 35 | No length changes: the apartment's walls stay uncounted on the floor's and the building's lines, as in 3.2, and the line now says how many such apartments there are. Pressing Edit on the floor converts them, all or nothing (decision 17) | The line text; the conversion message with the floor's total before and after |

**The on-screen bill of quantities of an existing project in which nobody changes anything and nobody opens a plan in Edit keeps exactly the same quantities, rates, amounts and grand total as in 3.2.** Opening a plan that has no damage in Edit writes nothing either (decision 14). Only the wording of "From plan" lines changes (the rule's name, the metres of wall that close no room and the number of apartments not counted), and the papers print the bill differently (rows above). This is locked by a golden-total check: the bill lines and grand total of the saved demo (`guide/state/s11.json`, which has 40 walls, 14 openings and one "From plan: inside" item) are recorded on 3.2 before any change and compared after every part.

**What people must do once, by hand** (the app cannot do these for them; the owner is told in his summary):

1. Open Edit once on every plan that was changed in 3.2; until then the wrong sizes and counts stay in the bill.
2. Anyone who removed a team project because of the weak-signal fault joins it again with the invite link (the app cannot bring a removed link back).
3. For each room marked "Check type", look at it: choose the right type and fill its items again, or keep the type. The bill stays as it is until then.
4. The accountant looks once at old supplier payments made in the other currency (the rate saved with them was never used before 3.2.1, line 23) and corrects a wrong one with "Change rate".
5. After the app has taken a borrowed client link off a restored copy: open the original and press "Update now", so the client sees the right project again. Where the copy is the project really in use, make a new client link in it ("Create client link") and send that to the client.
6. Two cases the app cannot settle (decision 31). A copy that was restored into another person's account still holds the original's link: that person does not edit it and does not press "Turn off" in it (that would remove the client's page of the original too); they delete the copy (deleting a project leaves the client's page alone), and the original's manager presses "Update now". Two projects that hold one link and were both restored: decide which one is in use, delete the other or leave it unedited, and press "Update now" in the one in use.
7. A wall that 3.2 left slanted: delete it and draw it again. A window that 3.2 slid along its wall: drag it back. Merged rooms whose walls were moved after the damage: put a wall between them, or join them.
8. Before a project is switched to centre lines, everyone working on it must have version 3.2.1 or newer.

## 10. The fixes, one by one

Each section is the code reader's report, complete. "Fails today because" is the reason the proving test fails on 3.2. Where a section says "see owner question" or "recommended", **section 5 gives the decision**. Where a section opens with **"Designer's correction"**, that paragraph was added after two independent readers checked this document, and it overrides the reader's text below it. A second paragraph, **"Designer's correction (third check)"**, was added after the third check (section 15); it overrides both the first correction and the reader's text. Where a correction names a decision, the decision in section 5 is the full text.
'''

TOP2 = r'''
## 11. New text

About @@NSTR@@ new or changed pieces of text, listed under "New text" in each section, plus the designer's additions and the "What's new" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, as soon as that part's wording is final (decision 25); then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.

**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4; the two spellings in doubt are تەممووز / تەمووز and کانوونی / کانونی):

- Months, January to December: کانوونی دووەم، شوبات، ئازار، نیسان، ئایار، حوزەیران، تەممووز، ئاب، ئەیلوول، تشرینی یەکەم، تشرینی دووەم، کانوونی یەکەم
- Days, Sunday to Saturday: یەکشەممە، دووشەممە، سێشەممە، چوارشەممە، پێنجشەممە، هەینی، شەممە
- Shapes: "3ی کانوونی یەکەمی 2026" (full), "3ی کانوونی یەکەم" (day and month), "شەممە 28" (payroll column), "12/26" (schedule month axis), "3/12/2026" (numbers), "07:01" (time).

**Room-name rule for "Detect from name"** (line 16; decisions 26 to 28; the word lists wait for the owner's reading). The reference is `design321/final/roomrule.js` (version 3, after the third check) with its 262-row table `design321/final/roomtable.js`; the app's copy is one pure function in `rules_core.js` with that table as its unit test.

1. **Fold** the name and every listed word the same way: small letters, with İ, I and ı as i; ş, ç, ğ, ü, ö as s, c, g, u, o; ي, ى and ێ as ی; ك as ک; ة and ە as ه; the second Kurdish h, ھ, as ه; أ, إ, آ as ا; ؤ and ۆ as و, and two و in a row as one; ڵ as ل; ڕ as ر; the lengthening line (ـ), the hidden joiners and the small marks dropped; several spaces as one. One spelling per word is then enough. Only listed words are read: a misspelling or a plural is read when it is in the list (several are), not otherwise.
2. **Turkish "-li / -lu"** ("with …"): a word that ends so, and whose stem is itself a listed room word, is dropped before reading, so "Banyolu yatak odası" is a bedroom; "çok amaçlı" stays.
3. **Joining word.** The first one in the name decides. "With" words: @@JOINWITH@@. "And" words: @@JOINAND@@. Signs: @@JOINSIGNS@@. A word needs a space on each side, a sign does not; و and ب written joined to a listed Arabic or Kurdish word count too (غرفة نوم وحمام, غرفة نوم بحمام). The part before the joining word is tried first and its type is taken. When that part gives no type: after a "with" word the name gets no type ("Room with bathroom" is a room, not a bathroom), and so does a name whose first part is a room or a unit of its own (room, oda, shop, dükkan, suite, unit, apartment, flat, daire; غرفة, محل, شقة; ژوور, دوکان, شوقە); otherwise the whole name is tried. A hyphen without spaces splits the name only when both sides give a type; the first side then wins.
4. **Pair rows**, tried before the rows: a store word with a staircase word or a kitchen word = store; a balcony word with a kitchen word = balcony.
5. **The rows below, from the top; the first hit wins**; no hit = Other. Words in Latin letters must begin a word of the name. Arabic and Kurdish words are matched anywhere in the name, except where a note says a word must begin a word (the article ال may stand before it). A Kurdish word is also read when its ە was typed as ه followed by a space, as an Arabic keyboard gives it. A row with "not" words gives no type when the name also holds one of them. The Hall row gives Living room unless the name holds a stop word. The Guest row is tried last and gives the owner's answer to question 5. **Bold** = added after the second or the third check.

@@ROOMWORDS@@

**Stop words** for the general living words (a hall for one of these uses gets no type): @@STOPWORDS@@

**"What's new" for 3.2.1** (draft; the builder may tighten the wording):

1. What you type while the app is saving is now kept and saved, as long as the page stays open. A tap during a save is answered with "Still saving" instead of silence. (A first step; saving itself becomes fast in 3.3.) [If the fallback of decision 5 is built, this line reads: While the app is saving or busy, the screen waits and shows "Saving…" or "Working…"; nothing you typed is lost. (A first step; saving itself becomes fast in 3.3.)]
2. Weak signal: team projects stay in your list, and entries the server did not accept are kept in a "Not saved" list on this phone instead of disappearing.
3. Tender document: every line multiplies (quantity × rate = amount). Quantities are net; wastage is inside the rate. The client's copy shows the final price only unless you turn the breakdown on. The Excel bill is marked "Internal cost bill" and ends on the tender price. The WhatsApp bill summary no longer shows the direct cost, and it lists the same trade amounts as the tender paper.
4. Money: one name for each figure (Tender price, Direct cost, Cash balance); owner and accountant read the same totals; a dollar invoice paid in dinars is settled properly, and a wrong rate on a supplier payment can be corrected with "Change rate". Cash-book totals now add the rounded rows you see, so a total can differ from before by a dinar or a few.
5. Payroll: days added after a week was paid show as "Not paid yet", with "Pay the difference".
6. Home no longer shows money to people without the permission for it. (Hidden on screen; full separation comes in 3.3.)
7. Numbers and dates look the same on every phone. Kurdish dates are written in Kurdish. Printed papers and Excel files always carry the digits 1, 2, 3.
8. Plan: turning rooms into walls and moving a wall no longer change other rooms; doors and windows stay on their walls. Open Edit once on each plan changed in 3.2: the app repairs it and says what changed (Undo takes a repair back only while you stay in that project). New projects measure walls on centre lines once a plan has been opened in Edit; until then its bill line says "inside faces".
9. "Over / under budget" is not shown while floors or apartments are repeated, because it could not be right, and there is no "Over budget" alert meanwhile. "Expand repeats" brings both back, but it cannot be undone except from a backup.
10. On a phone: tap to choose, then drag to move. One slide no longer moves something you have not chosen. (A first step; moving and zooming the plan with two fingers come in 3.3.)
11. Schedule: work that is late is called "Late" everywhere, and the header follows its rows. A project up to 15 points behind with no late work now reads "On plan".
12. Room types: "Detect from name" now reads Arabic, Kurdish and Turkish room names. A room that got its type from the old reading, or was left as "Other" because the old reading did not know its language, shows "Check type" when its name now reads differently: look at it, and change the type or keep it. The app never changes a room by itself.

**Text added by the designer's corrections** (not in the readers' lists):

- "You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list." · "No access" (decision 21)
- "Still working - try again in a moment." (decision 22) · "Working…" (the fallback's sign, decision 5)
- "No connection" as a heading, with "This could not be opened. Try again when the signal returns." (decision 30)
- "Change" as the name of a refused entry whose kind has no name (decision 30; the word is already in the dictionary)
- "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now." (decision 14)
- "Undo takes this back while you stay in this project. The repair is made again the next time the app is loaded and this plan is opened in Edit." (the end of the repair message, decision 14)
- "Wall lengths from this plan are now measured on centre lines: {a} m becomes {b} m." · "inside faces: plan not turned into walls yet" · "{n} plans not turned into walls yet are on inside faces" · "{n} apartments not turned into walls yet are not counted" · "Plans that are not walls yet follow when they are opened in Edit." (decision 17)
- "These rooms in {apartment} could not be turned into walls without changing their size: {room names}. Nothing on this floor was changed." (a floor's conversion refused, decision 17)
- "Change rate" · "Supplier payment rate changed" · "Only the rate changes. The money paid stays as recorded." (decision 33)
- "Open the original project and press Update now, so the client sees the right project again." (added to the restored-copy message, decision 31)
- "Change type" · "Keep type" (decision 9)

In the Wall settings confirmation the readers' sentence "Everyone working on this project must have version 3.2." reads "… version 3.2.1 or newer." The second check's ending "Undo brings the plan back as it was until its walls are next changed." is withdrawn.

**Repair message** (decision 14). One toast, shown only when the repair found something; each sentence appears only when its count is above 0, and "The bill counts them now." when b or c is: "This plan was repaired. These rooms have their own space again: {room names}. {b} doors or windows were put back on their walls. {c} doors or windows that belonged to no room were added to their rooms. The bill counts them now. {d} doors or windows belong to no room and are not in the bill. Undo takes this back while you stay in this project. The repair is made again the next time the app is loaded and this plan is opened in Edit." It replaces the readers' text "The walls of this plan were repaired. These rooms have their own space again: {room names}." (line 35). The reader's text "{n} doors or windows were put back on their walls. The bill counts them again." (line 39) is not used by the repair but stays as the net's second message. The reader's text "{n} doors or windows belong to no room and are not in the bill." (line 46) stays: it is the sentence of the import result, and the fourth sentence here. The other texts of lines 35 and 39 stay as they are.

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
- **Not testable here, said plainly**: how the real server answers a reset invite link (line 3; decision 21 covers both answers), whether the published page blocks inline handlers (line 32), whether the real server lets a member update, and not only add, a supplier payment (decision 33: if it refuses, line 6 shows the refusal and the rate stays as it was), and anything else the mock database cannot show. The fixes are chosen to be safe either way; the owner is told what was not provable locally.

## 14. Left to the builder

- Exact wording of messages within the meaning given, and their Arabic, Kurdish and Turkish.
- Names of helper functions and CSS classes (the names here are suggestions, except where a test names them).
- The look of the new small pieces (chips, the "Saving…" sign, the "Not saved" list, the tender choice window) within today's design; each must work on a phone, in the dark theme and right-to-left.
- Whether small helpers live in `rules_core.js` or beside their only caller, as long as every pure rule has a unit test.
- The order of fixes **inside** a part where the sections do not depend on each other.

## 15. Not verified yet (to settle while building, before each fix)

**Settled since by the check of this document** (second reader, in the code): the live copies of `loadProjects`, `guard` and `render`; the project record's "Key" fields; that a version of 32.1 breaks nothing but `verLabel` and `t9d_version.js`; that every test input and helper named here exists (`h.store`, `h.downloads` in `tests_mr/mr_lib.js`); that the two new-project paths (`actions.js:50`, `features3.js:777`) are the only ones besides restore. Of the readers' open points below, the WhatsApp bill text is decision 18, the Saturday wage import is a non-goal, and the unwalled plans of line 43 are decision 17.

**The second check** (13 December 2026: one reader for whether the corrections landed, one for the owner's summary) is saved in `design321/recheck/result.json`. Its findings are worked into decisions 3, 5, 6, 8, 14, 17 and 20 to 24, the new decisions 27 and 28, section 8 (items 9, 14, 15, 17), section 9, section 11 and the corrections at the top of lines 1, 3, 5, 10, 16, 17, 20, 23, 25, 30, 35, 39, 43 and 46.

**The third check** (13 December 2026) was made by five independent readers: part A against the code; the plan decisions against the code and by trial; money and papers against the code and the saved demo papers; the room-name rule on 215 new names; and the owner's paper against this document. Their findings are saved in `design321/finalcheck/` (`paper`, `plan`, `partA`, `rooms` and `partBC`: each a `.jsonl` file with a readable `_show.txt` beside it), and the designer's ruling on each in `design321/finalcheck/RULINGS.md`. No finding was of the dangerous kind; 70 smaller points were saved (paper 13, plan 8, part A 16, room names 26, money and papers 7).

**Its limit, said plainly.** The money-and-papers reader was stopped by a usage limit after it had read lines 10, 24, 11, 23, 12, 13, 30 and 20, and then 31, 25, 22, 17, 70, 54, 18 and 26, against the code; the rest of its list was not read and it was not run again. And the corrections made after this check were written by the designer and **have not themselves been read by an independent reader yet**; one narrow check of the changed text is planned after the owner's answers, before he is asked to approve.

**Where the findings went.** Decisions 5 to 9, 14, 17, 18, 21, 23, 24, 27 and 28; the new decisions 29 to 35; section 2 (non-goals); section 8 (items 1, 2, 9, 13, 15, 17 and the new items 18 to 20); section 9; section 11; section 16; and the paragraphs "Designer's correction (third check)" at the top of lines 32, 8, 3, 6, 5, 1, 31, 10, 24, 23, 17, 20, 30, 16, 35, 39, 46, 43 and 57. **Not verified, added by this check:** whether the real server lets a member update, and not only add, a supplier payment (decision 33); and the fallback's wall-line rule (decision 5), which is tried with the trial of section 12, step 2.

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
SHARED_FIX = "**Corrections to the lists above (after the check).** The repair step serves lines 35, 39 **and 46** and is the function `wlRepair` of decision 14. The Home overview is touched by five lines (section 8, item 3). `oneOf` is also used at `features10.js:171`, `features17.js:37` and `features30.js:255`. `loadProjects` is edited four times (section 8, item 1). The `ACT.plEdit` wrapper is at `features30.js:75` wherever these lists and the sections of lines 35 and 39 say 73."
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
    open_md = 'Five things only he can say. The document is written with the recommended answer to each; it is updated when he answers.\n\n1. **All 30 lines in 3.2.1, or a smaller first batch?** Recommended: all 30. Other ways: parts A, B and C first (23 fixes) and the seven plan fixes as 3.2.2; or only the small ones first (13 of the 15: line 10 must wait for line 24, and line 40 for line 43; section 8, item 13).\n2. **Tender paper: when the lines add up a few dinars away from the tender price** (the demo: 273,152,331 against 273,152,287). Recommended (A): the app\'s tender price stands and the paper prints one small "Rounding" row above it, so the paper ends on the same price as Home and the certificates. Other ways: (B) no Rounding row, the paper ends on the sum of its own lines (273,152,331) while the app, Home and the certificates say 273,152,287: two tender prices for one project; (C) keep today\'s exact amounts and print a rounded rate with the note "rates are rounded": no Rounding row, and every tender line equals the same line on the certificate to the dinar, but on a calculator 22 of the demo\'s 48 lines are still off, by up to about 820 dinars (line 1.1 by 40), so the fault is only made smaller. Making the tender price itself the sum of rounded lines everywhere is the 3.3 item "one rounded rate" (decision 24), because it would move issued certificates.\n3. **Plans 3.2 already damaged** (merged rooms, doors and windows that fell off their walls, doors and windows left out of the bill). Recommended: repair when the plan is drawn in Edit, with a message naming what changed (decision 14). He is told three things with it: Undo takes the repair back only while the person stays in that project; the repair is made again the next time the app is loaded and that plan is opened in Edit; so the repair cannot be refused for one project. Other ways: only mark such plans and offer a "Repair" button ("Mark and ask"); or leave them. With either of those two, two parts still cannot be held back: at the next change of a wall of such a plan, doors and windows that had fallen off a wall return to it, and in a plan that has a door or window in a wall bounding no room (in practice plans imported from Revit) the ones that were left out are added to the bill; each with a message that counts them. The repair of restored copies (line 8) is no longer part of this question: it changes no figure, it is listed among the designer\'s choices (decision 31), and he may overturn it by itself.\n4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them? Two are in doubt: تەممووز (also written تەمووز) and کانوونی (also written کانونی). With them he is shown, to read when convenient, the Arabic and Kurdish room-name words used by "Detect from name" (line 16), the new ones marked; a wrong word there mistypes rooms silently. The Turkish words are ordinary dictionary words and are not read by a Turkish speaker yet.\n5. **"Guest room"** (Guest room, غرفة الضيوف, ژووری میوان): the room where guests sit, or a bedroom for guests? Recommended: the room where guests sit (Living room), in every language. Other ways: a bedroom in every language; or a bedroom in English and a sitting room in Arabic and Kurdish (decision 28). The answer also decides a mark on rooms he already has: with "living room", every existing room named Guest room and typed Bedroom today gets "Check type" (the person keeps the type or changes it); with "bedroom" none does.\n\nHe is also told plainly: that five of the 30 are stop-gaps until 3.3 (lines 1, 5, 13, 30, 57); that the "kept and saved" part of line 1 is not tried yet and has a fallback, with which the plan also waits after every wall (decision 5); that line 43 measures a plan on centre lines only once it has been opened in Edit (decision 17); that tender lines and certificate lines can differ by up to half a dinar for each unit of quantity, and trade subtotals by up to about 1,000 dinars in the demo, until 3.3 (decision 24); that papers always carry the digits 1, 2, 3 (decision 8); what his people must do once by hand (section 9); and that one of the third check\'s five readers was stopped by a usage limit before the end of its list, and that the corrections made after that check have not been read by an independent reader yet (section 15).'

status = ANS.get('status', "checked three times by independent readers and corrected (the corrections after the third check are the designer's own and have not been read by an independent reader yet); waiting for the owner's answers to five questions and his approval")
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
        para("The owner's answer (13 December 2026).", OWNERNOTE.get(str(ln)))
        para("Designer's correction (fourth check).", CHECKNOTE.get(str(ln)))
        para("Designer's correction (after the check).", FIXNOTE.get(ln))
        para("Designer's correction (third check).", FIXNOTE3.get(ln))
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
        _ou = list(d['a'].get('otherUnescaped') or [])
        _add = ["features17.js:37 - guarantee row: x.status raw in a class attribute (written by signed-in team members; allowed: active, released, called, done; added by the third check)",
                "features30.js:255 - plan drawing: the kind of a door or window (o.kind) raw in a class attribute (written by signed-in team members; allowed: door, window; added by the third check)"]
        _k = [n for n, x in enumerate(_ou) if str(x).strip().startswith('Checked and found escaped')]
        _at = _k[0] if _k else len(_ou)
        _ou[_at:_at] = _add
        bullets('Other places in part A where a stored value reaches the page unescaped (all fixed with line 32)', _ou)

RW = json.load(open(S + '/design321/roomwords.json'))
def _wd(x):
    return '**%s**' % x[1:] if x.startswith('+') else x
rw = ['| Row | English and Turkish | Arabic | Kurdish | Notes |', '|---|---|---|---|---|']
for r in RW['rows']:
    rw.append('| %s | %s | %s | %s | %s |' % (r['label'], ', '.join(_wd(x) for x in r['latin']), '، '.join(_wd(x) for x in r['arabic']), '، '.join(_wd(x) for x in r['kurdish']), r.get('note', '')))
stopw = ', '.join(RW['stop']['latin']) + '; ' + '، '.join(RW['stop']['arabic']) + '; ' + '، '.join(RW['stop']['kurdish']) + '.'
_J = RW['join']
def _sg(x):
    return {',': 'a comma', '\u060c': 'the Arabic comma', '(': 'an opening bracket'}.get(x, x)
joinwith = ', '.join(_J['with'])
joinand = ', '.join(_J['and'])
joinsigns = ', '.join(_sg(x) for x in _J['signs'])
t2 = TOP2.replace('@@ROOMWORDS@@', '\n'.join(rw)).replace('@@STOPWORDS@@', stopw).replace('@@JOINWITH@@', joinwith).replace('@@JOINAND@@', joinand).replace('@@JOINSIGNS@@', joinsigns).replace('@@NSTR@@', str(nStr)).replace('@@UNVERIFIED@@', '\n'.join(unver)).replace('@@OPEN@@', open_md)
w(t2)

path = S + '/docs/2026-12-06-v321-design.md'
_txt = '\n'.join(out) + '\n'
for _old, _new in _A8['sub']:
    assert _txt.count(_old) == 1, ('patch8 text', _txt.count(_old), _old[:70])
    _txt = _txt.replace(_old, _new)
_lines = _txt.split('\n')
for _old, _new in _A8['line']:
    _hit = [i for i, x in enumerate(_lines) if x.startswith(_old)]
    assert len(_hit) == 1, ('patch8 line', len(_hit), _old[:70])
    if _new.strip() == '(remove)':
        del _lines[_hit[0]]
    else:
        _lines[_hit[0]] = _new
_txt = '\n'.join(_lines)
while '\n\n\n\n' in _txt:
    _txt = _txt.replace('\n\n\n\n', '\n\n\n')
open(path, 'w').write(_txt)
txt = open(path).read()
print('written', path, len(txt), 'chars,', txt.count('\n'), 'lines; S', nS, 'M', nM, 'stopgaps', nStop, 'strings', nStr)
left = [m for m in ('@@',) if m in txt]
print('placeholders left:', left)
