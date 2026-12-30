# B.A.B.Y Engineering 3.2.1 — urgent fixes (design)

Owner: Bawar Abbas · Written 6 December 2026; checked three times by independent readers and corrected, 13 December 2026 · Status: **checked three times by independent readers and corrected (the corrections after the third check are the designer's own and have not been read by an independent reader yet); waiting for the owner's answers to five questions and his approval**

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

**How to treat each fault inside 3.2.1.** For each line the readers looked for (a) a contained cure in today's code, (b) a stop-gap that makes the fault harmless or visible until 3.3 cures it, or (c) leaving it. All 30 lines got (a) or (b): 25 cures and 5 stop-gaps. Where a reviewer's own suggested fix would have been wrong or incomplete, the section says so under "Where the review was off".

**Size.** The owner was told "about 20 faults". Reading the code showed that all 30 candidate lines fit: 15 are small (a few lines to an hour or two each, with the test) and 15 are medium (half a day to a day each, with the test). Whether all 30 go in, or a smaller first batch, is the owner's to say (section 16, question 1); this document is written for all 30 and each fix stands on its own, so any of them can be left out without touching the others, except the pairs that must travel together (section 8, item 13).

## 5. Decisions

### The owner's (6 Dec 2026)
- **Three releases**: 3.2.1 → 3.3 → 3.4 (above).
- **Tender document**: the manager chooses for each document whether the client sees the breakdown; it starts on **"Final price only"** every time (line 24).
- **Wall lengths** (line 43): **new projects measure walls on centre lines; existing projects keep today's inside-face rule until the manager switches them; the bill line says which rule is used.**
- **Publishing** only on his word. Nothing is built before he approves this document.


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

| Part | Line | Fault | Size | Cure or stop-gap | Proving test |
|---|---|---|---|---|---|
| A | 32 | A client's comment typed in the client link can run as code on the office screens | S | Cure | `tests_mr/s1_portal_xss.js` |
| A | 8 | A restored backup copy stays tied to the original project's client link | S | Cure | `tests_mr/s3_restore.js` |
| A | 3 | On a weak signal a team project looks deleted and the app offers to remove it | S | Cure | `tests_mr/s2_offline_team.js` |
| A | 6 | A refused save stays on the screen as if it were saved, with the server's raw English text | M | Cure | `tests_mr/s4_refused.js` |
| A | 5 | Entries the server refuses after an offline spell are thrown away; a full phone loses the waiting list | M | Stop-gap | `tests_mr/s5_queue.js` |
| A | 1 | What is typed or tapped while the app is saving is silently dropped | M | Stop-gap | `tests_mr/s6_typing.js` |
| B | 31 | The accountant cannot see that a certificate is paid, or print it | S | Cure | `tests_mr/d5_cert_acc.js` |
| B | 25 | "Profit so far" in the cash book is really the cash balance | S | Cure | `tests_mr/d4_labels.js` |
| B | 22 | "Cost / m²" and "Contract value" mean different things in different places | S | Cure | `tests_mr/d4_labels.js` |
| B | 10 | Tender document: quantity × rate does not give the amount on most lines | S | Cure | `tests_mr/d1_tender.js` |
| B | 24 | Tender document always shows the client the direct cost, overheads, profit and wastage | M | Cure | `tests_mr/d1_tender.js` |
| B | 11 | The Excel bill calls the direct cost GRAND TOTAL and never shows the tender price | S | Cure | `tests_mr/d2_excel.js` |
| B | 23 | A dollar invoice paid in dinars is filed under the wrong currency and stays unpaid | M | Cure | `boq/tests/mreq_core.test.js` |
| B | 12 | Attendance changed after a week was paid: the unpaid days never show | M | Cure | `tests_mr/d3_payroll.js` |
| B | 13 | Over / under budget is wrong while floors or apartments are repeated | S | Stop-gap | `tests_mr/d6_repeats.js` |
| C | 54 | The schedule chart is crushed by a style written for the Guarantees list | S | Cure | `tests_mr/r3_schedule_layout.js` |
| C | 17 | Numbers follow the phone's language, not the app's | M | Cure | `tests/rules_core.test.js` |
| C | 70 | Kurdish dates come out in the phone's language | M | Cure | `tests/rules_core.test.js + tests_mr/r5_ckb_dates.js` |
| C | 20 | Owner and accountant see different company totals; cash-book figures differ by a dinar | M | Cure | `tests_mr/r7_money_agree.js` |
| C | 30 | Home shows company money to people who may not see it | M | Stop-gap | `tests/rules_core.test.js` |
| C | 18 | The site engineer's report list shows wage money as $ 0.00 | S | Cure | `tests_mr/r2_eng_reports.js` |
| C | 26 | Schedule header says On plan above a row that says Late; five words for late | S | Cure | `tests/rules_core.test.js + tests_mr/r8_schedule_words.js` |
| C | 16 | "Detect from name" gives rooms the wrong type | M | Cure | `tests/rules_core.test.js + tests_mr/r6_room_type.js` |
| D | 35 | Turning a 3.1 plan into walls merges rooms and changes their sizes | M | Cure | `boq/tests/walls_core.test.js` |
| D | 38 | Moving a wall slants its neighbour or opens the next room | M | Cure | `boq/tests/walls_core.test.js` |
| D | 39 | Doors and windows fall off their walls after a split, a move or picking up a room | M | Cure | `boq/tests/walls_core.test.js` |
| D | 46 | Imported doors and windows in walls that bound no room are missing from the bill | S | Cure | `tests_mr/w_rev05_import.js` |
| D | 43 | Wall lengths in the bill: centre lines for new projects (owner's decision) | M | Cure | `boq/tests/walls_core.test.js` |
| D | 40 | Walls that close no room count 0 m in the bill | S | Cure | `boq/tests/walls_core.test.js` |
| D | 57 | On a phone, one slide of a finger moves a room or a wall | S | Stop-gap | `tests_mr/p9_touch.js` |

Stop-gaps and why they cannot be cures yet:

- **Line 5** — the waiting list stays in the phone's small storage; the proper store and conflict check are 3.3.
- **Line 1** — the lock itself (one save at a time, several writes per typed number) is the 3.3 save queue.
- **Line 13** — a report on a repeated place cannot be valued until site reports say which copy they cover (3.3).
- **Line 30** — the figures leave the screen, but the device still downloads them until the data is split by permission (3.3).
- **Line 57** — real two-finger pan and pinch, and wider pick bands, come with the 3.3 plan screen.

## 7. Shared pieces (built once, used by several fixes)

**Part A — Nothing lost, nothing unsafe**

- errSentence(e): one helper that turns a server refusal into a translated sentence plus the raw text as details (no permission / not accepted or too large / no connection / other). Built for line 6, reused by line 5's 'Not saved' list and toast. It reuses the word list already in netErr (features13.js:14).
- busyNote() and the 'Saving…' chip: one visible refusal message and one visible busy sign, used by guard (line 1 fields and buttons) and by the plan code in features27.js and features30.js (line 1, REV-02).
- oneOf(value, allowedList, fallback): a two-line fixed-list check for values used as class names; used at features5.js:286, features15.js:22/29/93 and features11.js:53/86 (line 32 and the extra places).
- SP/tests_mr/s_lib.js: the delay / offline / refuse gate around the mock database, copied from audit33/engine-verify/vlib.js, used by the new tests for lines 1, 3, 5 and 6.
- guard (actions.js:847) is edited by line 6 (catch branch) and line 1 (entry and exit): one combined rewrite of that single line, done once.

**Part B — Papers and money**

- tenderLine(e, factor) beside exportTender in boq/features.js: net quantity, one all-in rate per currency, amount = quantity x rate, plus the 'Rounding' row. Built once, used by both papers of the tender document (lines 10 and 24).
- One date wording for papers: fmtDate(Date.now()) (boq/app.js:78, month as a word) on the tender cover, the Excel heading, the WhatsApp bill text and the subcontractor statement (lines 24 and 11).
- One set of names for the same figures everywhere: 'Direct cost (materials + labour)', 'Tender price', 'Tender price / m²', 'Direct cost per m²', 'Contract value', 'Cash balance' on Home, project header, cash book, Excel and WhatsApp text (lines 11, 22, 25).
- mrPaySettle(payment, payables) in boq/mreq_core.js: one pure rule for what a supplier payment settles, used by mrAllocatePayments and mrSupplierBalances and therefore by the Unpaid invoices screen and the company overview (line 23).
- weekPaid(worker, week) in boq/features9.js: the sums of all wage payments of a week, used by the payroll table, Pay all, the printed payroll and the WhatsApp text (line 12).
- A small test helper 'last saved file' (read the newest entry of h.downloads() as HTML text or as a workbook via SP/xlsx.full.min.js), shared by the new tests d1_tender, d2_excel and d5_cert_acc.
- One translation pass for all new strings of this part (about 20 rows in dict.txt and dict_tr.txt) after the wording is approved.

**Part C — Roles, numbers, dates and words**

- One new small file of pure rules with its own unit test, boq/rules_core.js + boq/tests/rules_core.test.js, written like mreq_core.js (plain functions, exported for node at the bottom) and joined into the page before app.js by one extra entry in build.py and one placeholder in shell.html. It holds: nf(n,min,max) - the one number formatter (line 17); ckbDate(date,options) with the Kurdish month and day lists (line 70); homeCan(perms,what) - which Home figure needs which permission (line 30); roomTypeOf(name) (line 16); schedState(done,planned,lateTrades) (line 26); rCur(amount,decimals) (line 20). README test count goes from 66 to the new number.
- loadProjects() in boq/features3.js:645-651 is edited once for two faults: it copies the team project's currency pair, rate and rate date (line 20) and reads the viewer's own permissions for each team project (line 30). Note the older copy at boq/app.js:147-152 is dead code; delete it in the same edit so nobody fixes the wrong one again.
- dFmt(date,options) beside dateLocale() in boq/i18n.js: the one date function for all 16 date places; serves line 70 (Kurdish built by hand) and line 17 (English pinned to en-US).
- The Home overview is touched by three faults (30: who sees which tile; 20: one-currency block and the 44,219,995 balance; 26: the word 'late'): features9.js:245-266 and features21.js:190-197 should be changed in one sitting and covered by one Home test run per role.
- One browser test helper for 'device language' (a browser context opened with locale ar-IQ or tr-TR) used by the number test (17) and the Kurdish date test (70); mr_lib.js start() does not take a locale today, so the new tests open their own context.
- Translations: one batch for dict.txt and dict_tr.txt - 'from {0} of {1} projects', 'Room type detected: {0}', 'Check type', 'The name suggests {0}. Change the type or keep it.', '1 trade late', '{0} trades late', 'Late task', 'More late tasks' (Arabic, Kurdish, Turkish), plus the 19 Kurdish date words and the room-name word lists for native checking.

**Part D — Plan and Revit**

- wcTidyLines(walls) in walls_core.js (walls on one line never overlap): used by the conversion fix (line 35) and by the one-time repair of plans 3.2 already converted; ready for G2 in 3.3.
- 'Two room points in one space are not measured' in wlRoomResults (features30.js): the safety net behind lines 35 and 38 and any other merge; stops merged areas being saved whatever the cause.
- wcCarryOpenings(oldWalls,newWalls,openings,opts) in walls_core.js, called in wlSaveWalls: lines 39 (all three findings), the conversion after tidying (line 35) and the repair of openings saved off their wall.
- The 'wall that holds this point on its line' search: one small function used by wcCarryOpenings, by wcFromRooms' openings placement and by the move fix (new end lies on a staying wall).
- One repair step when Edit is pressed (ACT.plEdit wrapper, features30.js:73): tidy overlapping walls (line 35) and re-home openings (line 39) in one write with one message.
- wcKinds/wcTotals options in walls_core.js: 'measure' (clear | centre) for line 43 and the 'free' metres for line 40; one change to the bill line text in the computeBasis wrapper (features29.js) carries both the rule and the free metres.
- Project field wallMeasure with one reader function next to plThk() (features27.js:8), used by plPlanLength, wlFloorTotals and Wall settings.
- Golden-total browser check on the saved demo (guide/state/s11.json): bill lines and grand total recorded on the 3.2 build must be identical on 3.2.1 with no switch; serves lines 35, 38, 39, 43 and 40.

**Corrections to the lists above (after the check).** The repair step serves lines 35, 39 **and 46** and is the function `wlRepair` of decision 14. The Home overview is touched by five lines (section 8, item 3). `oneOf` is also used at `features10.js:171`, `features17.js:37` and `features30.js:255`. `loadProjects` is edited four times (section 8, item 1). The `ACT.plEdit` wrapper is at `features30.js:75` wherever these lists and the sections of lines 35 and 39 say 73.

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


### Part A — Nothing lost, nothing unsafe

#### Line 32 — A client's comment typed in the client link can run as code on the office screens

*Review ids: engine.F2 · Size S · Cure*

**Designer's correction (after the check).** `features10.js:171` (office task status used as a class name) gets the same fixed-list check, so every place listed at the end of part A is closed in this release.

**Designer's correction (third check).** Two more places of the same kind get the same fixed-list check and join the list at the end of part A: the status of a guarantee row (`features17.js:37`, a stored status printed raw into a class name; allowed: active, released, called, done, the keys of `G_ST` at `:12`) and the kind of a door or window on the plan (`features30.js:255`; allowed: door, window). Both are written by signed-in team members, like `features10.js:171`. `s1_portal_xss` gains one seeded record for each. Counted the way the owner's paper counts them, that makes twelve other places.

**Cause.** features5.js:286 (clientCard, the 'Client decisions' list on Progress & payments) builds HTML by string joining and puts two fields of the portal record sh/<clientKey>/x/a/* on the page raw: the note/answer (`String(d.note||d.answer).slice(0,140)` without h()) and d.decision straight into a class attribute. Those records are written by whoever holds the client link (features5.js:317-321 clDecide, features15.js:82-88 clAnswer/clSub), so their text runs as code in the signed-in manager's or accountant's page. A second path: features15.js:93 copies the portal's d.decision unchecked into the material-approval record (w/<siteKey>/x/sub/<id>.status), which features15.js:29 then prints raw into a class attribute on the office RFI screen and in the site app.

**Where (live code)**

- features5.js:286 (clientCard: note/answer and d.decision)
- features15.js:93 (loadDecisions wrapper: status:d.decision copied from the portal)
- features15.js:22 and :29 (class='rfi '+x.status, String(x.no), x.rev)
- features15.js:77 and :79 (portal view: String(x.no))
- features5.js:312-313 (portal view: v.no, c.no)
- features11.js:53 and :86 (class=i.r)
- new test SP/tests_mr/s1_portal_xss.js

**Fix.** 1) features5.js:286: wrap the note in h(): h(String(d.note||d.answer).slice(0,140)); replace the raw d.decision in the class by a value from the fixed list approved|approvedNotes|answered|resubmit|rejected (anything else -> 'rejected', which is already what the chip text falls back to). 2) features15.js:93: copy a portal decision into a material approval only when d.decision is one of approved|approvedNotes|resubmit|rejected; otherwise skip the record. 3) Same one-line treatment for the other raw places found (list in otherUnescaped): h() around String(x.no) / x.rev / v.no / c.no, and a fixed-list check for x.status and i.r used as class names. Nothing changes on screen for honest data; a hostile note is shown as plain text inside the quotation marks.

**Considered and not chosen.** Fix only features5.js:286 (the proven hole). Cost: the decision->status copy and the raw number/status fields stay open to anyone who writes a crafted record through the portal or site link (needs more than the normal windows, but the link holder is exactly the outsider this fault is about). The extra lines are trivial, so not recommended.

**Proving test (browser).** `SP/tests_mr/s1_portal_xss.js (new; reuses lib.js open({client:true,phone:true}) as engine-verify/v3.js does)`

**It asserts:** (a) As the client on a phone: Reject the pending variation order and type <img src=x onerror="window.__xss=1"> in the portal's own Comment box. Then as u_owner and as u_acc open Progress & payments: window.__xss is undefined, document.querySelector('.cl-d img') is null, and the .cl-d text contains the literal characters '<img'. (b) Put a decision record straight into the mock database with decision = "x' onmouseover='window.__xss=2" for a VO and for a material approval: every .cl-d element has exactly one attribute (class) and its class list is 'cl-d rejected'; w/<siteKey>/x/sub/<id>.status is still 'submitted'. (c) A site-link RFI record with no='<b id=xn>' and status="open' data-x='1": no #xn element exists and .rfi elements carry no data-x attribute, as owner and as site engineer (u_eng).

**Fails today because** Part (a) reproduces xss_proof.out / engine-verify v3.out: {"ran":"code from the client note ran as ...","imgInjected":true}. Parts (b) and (c) fail because the values are concatenated raw at features5.js:286, features15.js:93/29/22.

**Old projects and stored data.** No data is changed and nothing is repaired: hostile notes already stored simply become harmless text the next time the screen is drawn. Existing projects, backups, team data, site links and the client portal behave the same; no totals involved. A material approval whose status was already polluted by a crafted decision keeps that stored value but is now drawn with the neutral 'submitted' look.

**Risk and what to re-test.** Very low. Re-test: the Client decisions card in all four languages (chip colours approved/rejected/answered/resubmit), 'Mark VO approved/rejected' button, RFI and Material approval lists in the office and in the site app (status colours still right), the client portal page, and the inspection/safety checklists (✓ ✗ – colours).

**Why it fits 3.2.1.** A handful of one-line escapes and fixed-list checks in existing rendering code, no new behaviour, and a test that can be added to the regression set.

**Where the review was off.** The cause is as stated, but the claim 'the only unescaped fields are cert_*.note and vo_*.note' holds only for free-text fields: their sweep (audit33/engine/xss.js) injected markers into fields named like name/note/title and never into numbers or fixed-choice fields. Reading the code shows more raw places (decision, status, no, rev, checklist result) and a second-order path the findings do not mention: features15.js:93 writes the portal's decision into the site record's status. The '22 screens' are one card seen 22 times. The note is cut to 140 characters only on display; 400 (VO/certificate) or 1000-2000 (approvals/RFI) are stored.

**Waits for 3.3.** A single safe way of building screen HTML (so a missed h() cannot happen), a full sweep of every record field including numbers and fixed choices as part of the regression set, and checking on the real server whether the published page blocks inline handlers and who may write sh/<key>/x/meta.

#### Line 8 — A restored backup copy stays tied to the original project's client link

*Review ids: engine.F5 · Size S · Cure*

**Designer's correction (after the check).** (1) The repair below cannot find a team original as written: a team project's list entry carries no `clientKey` (`features3.js:648` copies name, totals, area, rooms, currency, updatedAt, scope, owner, progress, summary, client and location only), and in the demo the original is a team project. `loadProjects` therefore also copies `clientKey` from the team record onto the list entry (section 8, item 1). (2) The repair fires only when the original is in the same person's list; a copy restored into another account keeps the link. (3) "Drop any field whose name ends in Key" applies to the top-level fields of the project record only, not to the backup's collections (section 8, item 12).

**Designer's correction (third check).** (1) Decision 31 corrects three points of this section. The repair needs `restoredAt` as well as `clientKey` on team entries, and settles nothing when every holder of the link was itself restored. It runs only for a person who may manage the project, outside the shared view and the admin view (the conditions of `publishClient`). And it ends by telling the person to open the original and press "Update now", because an edited copy has overwritten the client's page: the sentence below, "A client holding the link keeps seeing the original project", is true only for a copy that was never edited. (2) The message becomes "The client link was removed from this restored copy. The original project keeps it. Open the original project and press Update now, so the client sees the right project again." (3) Line numbers: `publishClient` is `features5.js:273` and its 3-second wrapper `:275` (not 274-276); `clientMake` is `:289` (not 288). (4) `s3_restore` gains: a team original with a restored copy of it: opening the copy removes the copy's link; a restored project holding the link with a team copy that was restored too: nothing is changed and nothing is shown; a member who is not a manager opens a copy: nothing is written; after a repair, open the original and press "Update now": `sh/<origKey>/x/meta.name` is the original's name.

**Cause.** restoreBackup (features4.js:139-150) copies the whole saved project record and deletes a fixed list of fields (features4.js:146: id, shareKey, shareChunks, sharedAt, teamKey, teamOwner, siteKey, siteChunks, kind) that does not include clientKey. The restored copy therefore carries the original's portal key: every edit republishes to sh/<clientKey>/x/meta (features5.js:274-276), the copy reads and applies the original's client decisions, and 'Turn off' in the copy (features5.js:290-292) deletes the original's portal page and all the client's decisions.

**Where (live code)**

- features4.js:146 (restoreBackup: field removal)
- features5.js:274 (publishClient) or the openProject wrapper at features5.js:328 for the one-time repair
- features5.js:288 (clientMake: stamp when the link was made)
- new test SP/tests_mr/s3_restore.js

**Fix.** 1) features4.js:146: add clientKey to the removed fields, and with it the other fields that only make sense for the original: progressPct and the internal __ flags. Better still, as the second reviewer says, also drop any field whose name ends in 'Key' so a future key cannot be missed. The restored copy then opens with 'Create client link' like any new project, exactly as the window promises. 2) One-time repair for copies restored before 3.2.1: when a project that has restoredAt and a clientKey is opened, and another project in the person's list has the same clientKey and no restoredAt (the original), clear clientKey on the restored copy only (do NOT run clientStop, which would delete the original's portal) and show a short message. New links made from 3.2.1 on are stamped (clientKeyAt) so a link legitimately created inside a restored copy is never touched.

**Considered and not chosen.** Fix only new restores and leave old restored copies alone. Cost: any copy already restored keeps overwriting the real client's page, and pressing 'Turn off' in it still wipes the real portal and the client's approvals. The repair is about ten lines; recommended.

**Proving test (browser).** `SP/tests_mr/s3_restore.js (new; same steps as audit33/engine-verify/v3b.js)`

**It asserts:** Backup then Restore through the account menu. The restored record has no clientKey, shareKey, siteKey or teamKey. Rename the restored copy to 'TRIAL COPY - DO NOT SHOW' and wait 4 s: sh/<origKey>/x/meta.name is still 'Ankawa Residence – Block A'. The restored copy's Progress & payments tab shows the 'Create client link' button and no client link field. Repair case: seed a project with restoredAt and the original's clientKey, open it: its clientKey becomes null, sh/<origKey>/x/meta and every sh/<origKey>/x/a/* record still exist, the original project still shows its client link. Old backup file (tests_mr/out_backup.json, made by 3.2) still restores with the same counts of rooms, items and certificates and the same grand total.

**Fails today because** restore.out / v3b.out: restored record 'clientKey ... (SAME as original: true)'; after the rename the live portal record reads 'RESTORED COPY RENAMED' / 'TRIAL COPY - DO NOT SHOW'.

**Old projects and stored data.** Backup files are unchanged and old files keep restoring with exactly the same rooms, items and totals; only the link fields are left out. Existing restored copies are repaired once on opening (their borrowed client link is removed; the original and the client's page are untouched). A client holding the link keeps seeing the original project. Team data and site links are not affected (those keys were already removed).

**New text**

- The client link was removed from this restored copy. The original project keeps it.

**Guide.** User guide, 'Backup and restore': add one sentence that a restored copy has no share, team, site or client link and that new links are created in the copy if wanted. No picture changes (the restore window text stays).

**Risk and what to re-test.** Low. The repair must never fire on the original: it requires restoredAt on the copy AND another listed project with the same key and no restoredAt. If the original was deleted the copy keeps the link (nothing to protect). Re-test: restore of a team project backup and of a project that never had a portal; the client portal of the original before and after; 'Turn off' in a repaired copy is not offered.

**Why it fits 3.2.1.** One missing name in a list plus a guarded ten-line repair; the test is a direct replay of the reviewers' script.

**Where the review was off.** Nothing wrong about the cause. Understated: 'Turn off' in the restored copy deletes the original's portal and the client's recorded decisions (features5.js:290-292), and the copy applies the original's client answers to its own RFIs and variations. They also did not say that copies restored before the fix need repairing.

**Waits for 3.3.** Restoring from an allow-list of plain fields with a version number in the backup file, and a restore that can bring back a team project as a team project.

#### Line 3 — On a weak signal a team project looks deleted and the app offers to remove it

*Review ids: engine.F4 · Size S · Cure*

**Designer's correction (after the check).** Decision 21 replaces the open point under Risk. Remove is offered in two cases only: a read that succeeds and finds nothing (the project really is gone, as the fix below says), and a clear "no permission" answer, which is tried once more on tap and then offers Remove with its own wording and a "No access" chip. Every other failure is "No connection" with no Remove. "Clearly no permission" means the error's text holds one of the five access words of decision 21 (permission, denied, not_granted, forbidden, unauthori), not the whole word list `netErr` uses (`features13.js:14`); the catch at `features3.js:648` throws the error away today and must first look at it. `s2_offline_team` gains that case; for it the test mock (the `mock` string of `test13.js`, patched in `tests_mr/mr_lib.js:5-9`) first gains a way to refuse one path with an error whose message holds "permission": it has none today (section 8, item 17).

**Designer's correction (third check).** (1) Decision 29: a read that the offline queue answered by itself, or a record with no name, is "no connection": it is not written to `babyT_<key>`, and a tap shows the No connection window. `s2_offline_team` gains that case (cut the signal, rename a room, go to My projects); as first written the test changed nothing before cutting the signal and would have passed without the fix. (2) Decision 21: "clearly no permission" means the five access words only. `s2_offline_team` gains a read refused with an error holding "quota": the card says "No connection" and no Remove is offered. (3) Decision 7: a card that cannot be read shows name, area, rooms, progress and "—" for the price, for everyone, and `babyT_<key>` holds no money. Where the Fix below says "the last known total", read "—"; the owner's paper says "its name and last known size".

**Cause.** The live loadProjects is features3.js:646-651 (it replaces the app.js copy). For each team project it reads t/<key>/x/meta and treats every failure as 'removed': `else p.gone=true; }catch(e){ p.gone=true; }` (features3.js:648; same for site links at :649). Team data is not kept on the device (features13.js:16 CACHE_OK), so with no signal the read throws, the card is drawn from an empty record ('$ 0.00, 0 m², 0 rooms', app.js:362-369) and openProject (actions.js:65) offers 'Team project no longer available ... Remove', whose delete of u/<uid>/p/<id> is queued and sent when the signal returns.

**Where (live code)**

- features3.js:648 (teamref read: success / missing / error)
- features3.js:649 (siteref read: same catch)
- actions.js:65 (openProject: the Remove dialog)
- actions.js:88-91 (deleteProject on a team card that could not be read)
- app.js:362-369 (renderDashboard card)
- new test SP/tests_mr/s2_offline_team.js

**Fix.** 1) features3.js:648: set gone only when the read succeeded and the record does not exist. In the catch set p.off=true (and keep p.gone=true so the company totals that filter on !p.gone still skip it) and fill the card from a small last-known copy: on every successful read store the dozen card fields (name, totals, area, rooms, currency, progress, updatedAt) in localStorage under babyT_<key>; in the catch read it back. 2) actions.js:65: if pl.off, first try loadProjects() once more; if the project is still unreachable show an information window with only OK: 'No connection' / 'This team project cannot be opened without a connection...' and return. The Remove dialog stays only for a successful read that found nothing. 3) app.js card: when p.off show a 'No connection' chip, the last known total (or '—' when there is none) instead of '$ 0.00', and no × button. 4) deleteProject: refuse with the same message when p.off. Afterwards a manager on a weak signal sees his project card with its name and last figures, a 'No connection' chip, and a plain message when he taps it; nothing can be removed by mistake.

**Considered and not chosen.** Without the last-known copy: keep the name stored in the person's own link record (it is saved at join time) and show '—' for the figures. One line less and no device storage, but the card loses its total while offline. Cost of the recommended version: about 300 bytes of device storage per team project.

**Proving test (browser).** `SP/tests_mr/s2_offline_team.js (new; delay/offline gate copied from audit33/engine-verify/vlib.js into a shared tests_mr/s_lib.js)`

**It asserts:** Owner (u_owner) on a phone inside the team project 'Ankawa Residence – Block A'; cut the signal; go to My projects. The card still shows the name, does NOT show '$ 0.00', shows a 'No connection' chip and has no × button. Tap the card: no window contains a 'Remove' button; a window says the project cannot be opened without a connection. Signal back: the record u/u_owner/p/<id> still exists, the home page has 1 project card, tapping it opens the project. Control case: delete t/<key>/x/meta in the mock (really removed) and reload: tapping the card still shows 'Team project no longer available' with Remove.

**Fails today because** engine-verify v3.out: card shows '$ 0.00 0 m² 0 rooms'; tapping opens the red Remove dialog; after Remove and signal back the record u/u_owner/p/<id> is gone and the home page has 0 cards.

**Old projects and stored data.** No server data changes and no repair. One small device-side copy per team project (babyT_<key>) is added; it is display-only and rewritten at each successful load. Links already removed by this fault cannot be brought back by the app: the person needs the invite link again (the project data itself is intact under t/<key>). Totals, backups, site links and the client portal are untouched.

**New text**

- No connection
- This team project cannot be opened without a connection. It is still in your list. Try again when the signal returns.

**Guide.** User guide, 'My projects' and 'Working on poor internet': one sentence that a team project shows 'No connection' and cannot be opened offline; no picture needs retaking unless the offline picture shows the home page.

**Risk and what to re-test.** A team project that is truly unreachable for another reason (for example a permission error after the owner resets the invite link) now shows 'No connection' instead of the Remove offer, and its × is hidden; if the server answers such cases with an error rather than 'not found', the dead card cannot be removed. To be checked against the real server; if needed treat a clear permission error like 'missing'. Re-test: joining a team by link, owner reset of the invite link (member's card must still offer Remove), company dashboard and combined totals with one project offline, site-link cards offline.

**Why it fits 3.2.1.** The harm is one over-broad catch plus one dialog; separating 'missing' from 'could not read' is a few lines and fully testable with the existing offline mock.

**Where the review was off.** The line they quote (app.js:151) is dead code: the same function is declared again in features3.js:646 and that later copy is the one that runs, so the fix must go there (and :649 has the same catch for site links). Their third suggestion, keeping the whole team project on the device like site data, is not a small change (it would half-open a project offline: the root record would come from the cache while floors, rooms and items would fail) and is not needed to remove the harm. They did not mention that the × on the same card deletes the link the same way.

**Waits for 3.3.** Opening and working in a team project offline (keeping its data on the device), telling the company dashboard that a project was left out for lack of signal, and a way to re-join a lost team project without the invite link.

#### Line 6 — A refused save stays on the screen as if it were saved, with the server's raw English text

*Review ids: engine.F15 · Size M · Cure*

**Designer's correction (third check).** (1) The reload after a refused save also waits while a box in the page holds text that is not saved yet (decision 23; section 8, item 2). (2) The heading "Not saved" is used only for a failed write; a failed read gets the heading "No connection" and "This could not be opened. Try again when the signal returns." (decision 30). `s4_refused` gains both: Width is being typed when the save of Length is refused: the typed text is still in the box, and the reload comes after the box is left; and opening one of your own projects with no signal shows the "No connection" heading, not "Not saved".

**Cause.** Every handler changes the copy in memory first and writes afterwards (for example updateRoom, actions.js:144-147: Object.assign(r,patch) then await update). When the server refuses, guard's catch (actions.js:847) only shows 'Something went wrong: ' plus the server's raw English text and leaves memory as it is, so the field and, after the next redraw, the tree show a value the server never accepted; a later whole-record write can even push that value through. Only the heading is translated (features20.js:48-50).

**Where (live code)**

- actions.js:847 (guard catch: reload after a refused save)
- features20.js:48-52 (errToast: sentence in the person's language, raw text as details)
- features13.js:14 (netErr word list reused to classify the reason)
- features4.js:89 (reloadKeep, already exists, reused)
- new test SP/tests_mr/s4_refused.js

**Fix.** 1) A small helper errSentence(e) turns a refusal into one of four translated sentences (no permission / not accepted or too large / no connection / other). 2) errToast shows the heading 'Not saved' and that sentence; the server's raw text moves to a small left-to-right 'Details' line and still goes to support. 3) In guard's catch, when the error is a refused save (not a network error) and a project is open, call the existing reloadKeep() (features4.js:89: reloads the open project from the server and keeps the tab, selection and undo list) and add 'The screen now shows what is saved.'; in the site app do the same with the site reload. The person sees his change disappear at once together with a message in his language that says why and what to do.

**Considered and not chosen.** Put the old value back handler by handler, as the finding suggests. Cost: about 54 change handlers and some 300 actions each need their own undo code and test; that is a rebuild, not a small release. The reload does the same job in one place; its price is that a refused save scrolls the page to the top and reloads the project once.

**Proving test (browser).** `SP/tests_mr/s4_refused.js (new; refusal gate from engine-verify/vlib.js)`

**It asserts:** Mock server refuses writes to rooms with 'PERMISSION_DENIED: Missing or insufficient permissions.'. Rename 'Living room' to 'Diwan'. English: the alert heading is 'Not saved', it contains 'You do not have permission', and the raw text appears only inside the details line. Arabic (lang ar): the alert's main sentence contains no Latin letters. Then: the name box reads 'Living room', the tree reads 'Living room', the database reads 'Living room'. Switch tab and back: still 'Living room'. Lift the refusal and switch tab again: the database still reads 'Living room' (no late write of 'Diwan'). The current tab and the selected room are the same as before the refused save.

**Fails today because** v1b.out: message 'Something went wrong PERMISSION_DENIED: Missing or insufficient permissions.'; box 'Diwan', tree 'Living room', and after a tab switch the tree shows 'Diwan' while the database says 'Living room'; in v1.out the unsaved name reached the server later by itself.

**Old projects and stored data.** No stored data changes. The reload reads what the server has, so totals after a refused save are the server's totals (today they can silently include the unsaved value). Backups, team data, site links and the portal are untouched.

**New text**

- Not saved
- You do not have permission for this change. Ask your manager.
- The server did not accept this change. It may be too large: shorten the text or remove a photo, then try again.
- No connection. Try again when the signal returns.
- The change could not be saved. Try again; if it happens again, send it to support.
- The screen now shows what is saved.
- Details

**Guide.** User guide, troubleshooting / 'If something goes wrong' paragraph: new wording of the red message ('Not saved' with reason). Retake the picture of the error message if the guide has one.

**Risk and what to re-test.** reloadKeep scrolls to the top and resets data that loads on demand (site data reloads when next needed); on a weak signal the reload itself can fail, in which case the message stays without the 'screen now shows' line. A save that half-succeeded (first write accepted, second refused) is shown as the server has it, which is correct but may surprise. The helper must not swallow programming errors: anything that is not a recognised refusal keeps the old path (logged, 'Send to support'). Re-test: error reporting to the admin panel still receives the raw text; undo list after a refused save; the same case in the site app and in the client portal.

**Why it fits 3.2.1.** The repair uses a reload function the app already has and one message helper; it removes both harms (wrong value on screen, raw English) without touching the individual handlers.

**Where the review was off.** The location and behaviour are right. Their fix ('on failure restore the old value in memory') is rated S but would have to be written per handler; done in one place it can only be a reload. As the second reviewer noted, the heading is already translated, only the server's sentence is not. The fault depends on the real server refusing a save, which neither reviewer could observe outside the mock.

**Waits for 3.3.** Proper rollback inside the save queue (apply, send, undo on refusal without reloading), field-level messages next to the box, and translated wording for every server error code.

#### Line 5 — Entries the server refuses after an offline spell are thrown away; a full phone loses the waiting list

*Review ids: engine.F16, engine.F11 · Size M · Stop-gap*

**Designer's correction (after the check).** Decision 23: after a flush that moves entries to "Not saved", the open project is reloaded once (line 6's `reloadKeep`), because `netFlush` (`features13.js:46-51`) has no reload of its own and the refused value would otherwise stay on the screen. Which entries count, when the reload is made and what it waits for are in decision 23. `s5_queue` (a) also looks at the screen, and gains: a form window open when the flush ends keeps its typed text. Said to the owner as limits of this stop-gap: the "Not saved" list is kept on that phone only; "Try again" sends the old entry over whatever is saved now (the list shows its time); and when the phone is still full after the reading copies are deleted, the last changes are kept only while the page stays open.

**Designer's correction (third check).** (1) Which entries count, when the reload is made and what it waits for: decision 23. Entries under the site path count too, and the reload also follows a successful "Try again". (2) What the "Not saved" list holds: decision 30, every refused entry except the named background writes, a kind without a name being listed as "Change"; not "only kinds that have a name", as the Fix below says. (3) The full-phone step frees only the `babyC_w/…` keys, never the person's own profile and project list (decision 6). (4) `netFlush` is `features13.js:46-51` where the Cause below says 44-51. (5) `s5_queue` gains: a refused daily-report approval made in the office app starts the reload; a refused variation order is listed as "Change" and counted; after "Try again" succeeds the name box and the tree read "Diwan"; in (b) and (c), `babyC_u/<uid>` and `babyC_u/<uid>/p` still exist after the freeing, and a restart with no signal shows the project list, not the sign-up form; Width is being typed when the flush ends: the typed text is kept and the reload comes after the box is left.

**Cause.** F16: netFlush (features13.js:44-51) removes a queued change the server refuses (`OQ.shift(); OQfail++`), keeps only a number and always shows the toast '{0} changes could not be saved (no permission)', whatever the reason; the number also counts the app's own background copies. F11: oqSave (features13.js:12) wraps localStorage.setItem in an empty catch and then paints the badge from memory, so with a full or blocked device store the badge says '1 waiting' while nothing is kept; closing the page loses it.

**Where (live code)**

- features13.js:12 (oqSave: failure no longer swallowed)
- features13.js:17 (cPut copies that can be freed)
- features13.js:44-51 (netFlush: keep refused entries, real reason, honest count)
- features13.js:54-57 (paintNet: badge states)
- features13.js:58-61 (netInfo window: 'Not saved' list)
- shell.html (two small badge/list styles)
- new test SP/tests_mr/s5_queue.js

**Fix.** F16: instead of dropping a refused entry, move it with the reason and time to a second list kept on the device (babyQx_<uid>). The toast becomes '{0} changes could not be saved. Tap the connection badge to see them.' and counts only what the person did (entries whose kind has a name in netInfo's existing label table; background copies under sh/, the site copy and the activity log are not counted or listed, they are republished by the next edit). The badge stays visible in red with '{0} not saved'. The Connection window gets a 'Not saved' section: kind (Daily report, Room, ...), time, the first words of the entry (its name/title/note), the reason in the person's language (errSentence from line 6), and three buttons: Try again, Copy, Remove from this list. F11: oqSave reports failure; on failure it deletes the offline reading copies (babyC_ keys, largest first) and retries; if the queue still cannot be stored it shows a lasting red message and the badge says 'not kept on this phone' until a later save succeeds; a browser 'leave page?' warning is armed while unsent work exists only in memory.

**Considered and not chosen.** Minimum only: fix the wording and count of the toast and show the storage warning, without the kept list. Cost: the person still does not learn WHICH report or mark was refused and cannot copy its text, which is the harm the owner was told about. The list reuses the existing window and label table, so it is the recommended version.

**Proving test (browser).** `SP/tests_mr/s5_queue.js (new; scenarios from audit33/engine-verify/v4.js, v5.js and engine/v_full.js)`

**It asserts:** (a) Offline, rename one room to 'Diwan'; signal back with the server answering 'INVALID_ARGUMENT: the record is too large'. The toast does not contain 'no permission' and says 1 change, not 3. The badge shows '1 not saved'. The Connection window lists one entry 'Room' with 'Diwan' and the 'too large' sentence. Reload the page: the entry is still listed. Lift the refusal, press Try again: the server reads 'Diwan' and the list is empty. (b) Device store filled with data the app cannot free (cannot store 200 bytes); offline rename: a visible message contains 'storage is full' and the badge contains 'not kept on this phone'. (c) Device store filled with babyC_ copies; offline rename: localStorage holds 1 queued entry (savedOnDevice >= 1); close and reopen with signal: the server reads the new name.

**Fails today because** v4.out: toast '3 changes could not be saved (no permission). Check with your manager.', queue empty, nothing listed, server still 'Living room'. v_full.out: {"waitingBadgeOnScreen":"Offline · 1 waiting","savedOnDevice":0,"messages":[]} and after reopening the server still says 'Living room'.

**Old projects and stored data.** Server data and totals unchanged. The device queue keeps its format (entries may gain a reason field), so changes already waiting on phones when 3.2.1 arrives are still sent. A new device-side list babyQx_<uid> holds refused entries until the person removes or resends them. Freeing babyC_ copies means site data cannot be READ offline again until it is next loaded with a signal; no entered data is lost by that.

**New text**

- {0} changes could not be saved. Tap the connection badge to see them.
- {0} not saved
- Not saved ({0})
- Try again
- Copy
- Copied
- Remove from this list
- This phone's storage is full. Your last changes are kept only while this page stays open. Do not close it until the signal returns.
- not kept on this phone
- Offline copies of site data were removed from this phone to make room for your unsent work.

**Guide.** User guide, 'Working on poor internet' (the Connection window and the top-bar badge): describe the 'Not saved' list with Try again / Copy and the storage-full warning; retake the picture of the Connection window. Site quick guide: one line 'if the badge turns red, open it'.

**Risk and what to re-test.** 'Try again' replays an old whole-field update on top of whatever the record is now (the same weakness the normal queue has); the list must show the time so the person can judge. Entries refused for permission will be refused again; that is visible, not harmful. Freeing babyC_ must never touch babyQ_/babyQx_ or the mock database keys used by the tests. The mock keeps its database in the same localStorage, so the storage-full test needs care. Re-test: normal offline run (3 renames sent in order, 0 left), photos offline, the site app's offline reading after copies were freed, badge in RTL languages, private window.

**Why it fits 3.2.1.** Naming what was refused and warning when the phone cannot keep the queue are small and remove the silent loss now; the real cure (queue in IndexedDB, change checked against the current record before replay) belongs to the 3.3 save queue.

**Where the review was off.** Both causes are as described. Effort 'S' twice is optimistic: together with the list, storage handling and three test scenarios it is a day. F11 is narrower than its title, as the second reviewer says: the entry is lost only if the store is full or blocked AND the page is closed before the signal returns. The suggestion 'move the queue to IndexedDB' is not a small change (every queue call becomes asynchronous) and is left for 3.3.

**Waits for 3.3.** Queue in IndexedDB (room for photos too), check whether the record changed before replaying an old update, one queue for typed saves and offline saves, per-entry edit before resending.

#### Line 1 — What is typed or tapped while the app is saving is silently dropped

*Review ids: engine.F1, revit.REV-02 · Size M · Stop-gap*

**Designer's correction (after the check).** Decision 22: `guard` is busy for as long as a form window is open and during exports and the AI check, so the "Saving…" sign and the words "Still saving" follow a save in flight, not `busy`: from the first database write of the running action (seen in `wrapDb`, `features4.js:79-88`) until that action ends, the gaps between its writes included. Other refusals say "Still working". `s6_typing` therefore expects the sign 0.4 s after the first write of a save, and "Still saving" for a tap anywhere inside that save, also between two of its writes. Plan gestures: section 8, item 14 (a finger may still pan and tap-select during a save; only a move is refused). Decision 5: the "kept and applied" part is designed, not tried; the trial in section 12, step 2 decides between it and the visible lock, and the owner is told which of the two he gets.

**Designer's correction (third check).** (1) The fallback has its own rule now (decision 5): the page is locked while `guard` is busy for any reason, with "Saving…" or "Working…", and a second click that the lock swallows still ends a wall line. (2) Two sentences below hold for the first variant only (kept changes): "saves all three on any connection" in the Fix, and "none is dropped" under Old projects. In the fallback nothing typed is lost because nothing can be typed while the app is busy. (3) The fallback version of `s6_typing`: during a slow save no box in the page can take focus, and the sign shows after 0.4 s; after the save the next size is accepted and saved; no value is ever on the screen unsaved; during an export the sign reads "Working…"; and on the plan: draw three walls, double click on the last corner during its save, then click elsewhere: 3 walls are saved, not 4. (4) The owner's paper says that with the lock the plan also waits after every wall. (5) Both reloads (lines 5 and 6) wait for a box that is being typed in, in either variant (section 8, item 2).

**Cause.** Two things, both silent. (1) guard (actions.js:846-847) starts with `if(busy) return;`: every change, tap, plan click, drag end and arrow key that arrives while one save is running is dropped, and the only sign is a mouse cursor (shell.html:29). (2) Every action ends with render(), which replaces the whole #main (app.js:326-350) and has no focus keeping, so a box the person is typing in while the previous save finishes is destroyed with its text and no change event ever fires. In the plan the gesture code changes the picture before guard decides (features30.js:160 moves the wall chain start; features30.js:152-155 and features27.js:243-245 leave a refused drag drawn in its new place).

**Where (live code)**

- actions.js:846-847 (guard: keep changes, visible refusal, Saving chip)
- actions.js:859-864 (change listener: remember the committed value)
- end of features31.js, after the last render wrapper (features30.js:169): outermost render wrapper that waits while a box is being typed in
- features27.js:213 (plBind pointerdown) and :240 (up) and :257 (arrow keys)
- features30.js:150-163 (wlUp: Wall tool, split, drags) and :267-269 (doors/windows)
- shell.html:29 (style of the Saving chip; body.busy)
- new test SP/tests_mr/s6_typing.js

**Fix.** Stop-gap in three small parts. A) Typed values are kept: when a change event arrives while busy, guard puts {handler, element} in a short list instead of returning, and runs the list in order when the running save ends (the element keeps its typed value even after a redraw; for the four project-detail boxes that are read by id, the typed value is first copied into the redrawn box). B) The box being typed in is not destroyed: a new outermost render wrapper does nothing but set 'redraw due' when a text or number box inside #main has focus, holds text that differs from its last committed value, and the project, view, tab and selection are the same as at the last real redraw; the redraw runs when the person leaves the box (its own change handler redraws anyway). Because the box survives, the browser's normal change event fires and the value is saved. C) Everything else is refused visibly instead of silently: taps on buttons and tabs, plan gestures and arrow keys during a save show 'Still saving - try again in a moment.' and a 'Saving…' chip appears in the top bar after 0.4 s of saving. In the plan a gesture cannot start while saving (pointerdown is refused in Edit mode), the Wall tool does not move its start corner when refused, and a refused drag is redrawn in its old place. Result: typing length, width and height one after another saves all three on any connection; a tap during a save is answered with a message; a wall chain can no longer be saved with a hole.

**Considered and not chosen.** Lock instead of keep: while a save runs make #main untouchable (inert plus a dimmed look) with the 'Saving…' chip, so nothing can be typed or tapped until it ends. About 15 lines, size S, lowest risk, and it also ends the silent loss. Cost: on a weak signal every field entry is followed by a 0.5-4 s wait, the tap that moved to the next box is refused, the phone keyboard closes and the person must tap again; entering three sizes becomes six taps and two waits.

**Proving test (browser).** `SP/tests_mr/s6_typing.js (new; scenarios from audit33/engine/typing.js, engine-verify/v1b.js, revit t6_edit.js / v_slow_two.js / b2_busy_cancel.js)`

**It asserts:** (a) Phone, room 5.5 x 4.5 x 2.8, each request delayed 150 ms and then 400 ms; tap Length and type 6, tap Width and type 4, tap Height and type 3 with pauses of 0.7 s: the database has lengthM 6, widthM 4, wallHeightM 3, floorAreaM2 24, and the bill is priced on 24 m². (b) Same delay, tap 'Bill of quantities' during the save: the page shows 'Still saving' and the 'Saving…' chip is visible; after the save a second tap opens the tab. (c) Double tap on 'Add floor' still adds one floor. (d) Plan, Wall tool, 250 ms per database call, 5 corners clicked every 1000 ms: each refused click shows the message, the saved walls form an unbroken chain (each wall starts where the previous ended), and clicking the refused corners again gives 4 of 4. (e) Drag wall B while the drag of wall A is saving: B is drawn in its old place, the message is shown, saved: A moved 0.30 m, B 0.00 m.

**Fails today because** typing.out: saved {"lengthM":6,"widthM":4.5,"wallHeightM":2.8}. v1b.out: Width lost at 150 ms (no change event) and at 400 ms (busyWhenFired true), tab tap leaves 'building' with msgs []. revit-verify: 250 ms per call gives 2 of 4 walls (the 1st and the 4th) with no message; b2.out: wall B shown moved, saved 0.00 m, message "".

**Old projects and stored data.** No change to stored data, formats, backups, team data, site links or the portal. The same writes are made in the same order; the only difference is that none is dropped, so totals now include every typed size. Old projects give exactly the same totals.

**New text**

- Saving…
- Still saving - try again in a moment.

**Guide.** User guide, 'Entering rooms and sizes' and 'Plan > Edit': one sentence about the 'Saving…' sign and that the plan asks you to wait while it saves. Site quick guide for phones: the same sentence. No picture must change (the chip is visible only during a save).

**Risk and what to re-test.** This touches the two most central functions, so it is the riskiest item of the part. A kept change runs against the state left by the action before it; if that action removed its record the kept change fails with the line-6 message (visible, not silent). The waiting redraw must not leave a stale page: it applies only to text and number boxes in #main, only while the context is unchanged, and never to select boxes, tick boxes, file inputs or pop-up windows. Pressing Enter in a box must still redraw at once (handled by remembering the committed value). Re-test the whole regression set, especially: every screen with inline boxes (rooms, rates library, wages and material prices, certificates, schedule, cash book filters, rate search), undo/redo, the plan editor tests p1-p8 and w1-w8, read-only and view-only modes, and RTL. A half-hour trial of part B in the readable build should come before the plan is written; I read the code but did not run this design.

**Why it fits 3.2.1.** The full cure is the 3.3 save queue with a conflict check; these three parts end the silent loss now without changing how or how often the app saves.

**Where the review was off.** The first reviewer's suggested fix (make guard queue all calls) would also queue taps and so remove the protection `if(busy) return` gives today against double taps (two floors, two certificates); taps must be refused visibly, not queued blindly. It also covers only one of the two causes, as the second reviewer found: at 150 ms no change event exists to queue because the redraw destroyed the box. The lock times in the finding are about double what the second reviewer measured (466 ms against 888 ms at 100 ms per request). The revit line '0 ms, 400 ms apart: 1 of 4 walls' did not reproduce; the loss needs roughly 250 ms per database call or more.

**Waits for 3.3.** The lock itself (5-7 writes and 0.5-4 s per typed number, 12 database calls per wall) is unchanged. Taps and plan gestures during a save are refused, not remembered. A value waiting behind a running save is lost if the page is closed or reloaded in those seconds. Text typed in a box is not kept when the person changes project, tab or selection by another route. Two people in one project still overwrite each other. All of that is the 3.3 save queue: apply at once in memory, one batched write, conflict check, 'Saving / Saved' state per change.

**Other places in part A where a stored value reaches the page unescaped (all fixed with line 32)**

- features5.js:286 - d.decision from the portal record sh/<clientKey>/x/a/* goes raw into a class attribute (same line as the note; part of the line-32 fix)
- features15.js:93 - the portal's d.decision is copied unchecked into w/<siteKey>/x/sub/<id>.status, which features15.js:29 prints raw into class='rfi ...' on the office RFI screen and in the site app (second-order path, not in the findings)
- features15.js:22 - site-link RFI record: x.status raw in a class attribute and String(x.no) raw as HTML
- features15.js:29 - site-link material approval: x.status raw in a class attribute, String(x.no) and x.rev raw as HTML
- features15.js:77 and features15.js:79 - client portal view: String(x.no) raw for RFIs and approvals (values copied from site-link records into sh/<key>/x/meta by features15.js:74-75)
- features5.js:312 and features5.js:313 - client portal view: v.no (variation order) and c.no (certificate) raw, read from sh/<key>/x/meta
- features11.js:53 and features11.js:86 - inspection and safety checklist items from site-link entries: i.r raw in a class attribute
- features10.js:171 - office task t.status raw in a class attribute (written by signed-in team members, so lower concern; listed for completeness)
- features17.js:37 - guarantee row: x.status raw in a class attribute (written by signed-in team members; allowed: active, released, called, done; added by the third check)
- features30.js:255 - plan drawing: the kind of a door or window (o.kind) raw in a class attribute (written by signed-in team members; allowed: door, window; added by the third check)
- Checked and found escaped: imported file and sheet names (features12.js:62-72), IFC level, room and zone names (features31.js:27-49), DXF layer names (actions.js:538), every window title (modalShell, actions.js:8), toasts (textContent, app.js:79-82), alert bell lines (features4.js:293), letterhead (features4.js:21-23), photo addresses (features11.js:41).


### Part B — Papers and money

#### Line 31 — The accountant cannot see that a certificate is paid, or print it

*Review ids: money.M06 · Size S · Cure*

**Designer's correction (third check).** Decision 32 replaces the condition in the Fix below ("not a bill editor who sees prices"), which gives the wrong answer at that place in the code: the heading reads the person's real right to change the paid state, kept from before `renderSite`'s override (`features3.js:677`), for the paid and the unpaid state alike. The sentence "The unpaid state is already drawn that way" is not true for people who hold certsEdit without boqEdit (the Accounting manager job and the old accountant role). `d5_cert_acc` gains an Accounting-manager member.

**Cause.** In the certificate heading (boq/features2.js:231) the paid state is drawn as a button, '✓ Paid <date>' with data-act='certPaid', and 'Print / PDF' as data-act='printCert'. For everyone who may not edit the bill (accountant, cashier, cost control) applyReadOnly (boq/actions.js:841) hides every button whose action is not in the allowed list (actions.js:836 plus features3.js:672). 'exportCert' is in the list; 'certPaid' and 'printCert' are not. Seen in the browser as the accountant: 'Issued Dec 3, 2026' visible, '✓ Paid Dec 3, 2026' hidden, 'Print / PDF' hidden, 'Export to Excel' visible.

**Where (live code)**

- boq/features2.js:231 (how the paid state is drawn)
- boq/features4.js:324 (add printCert to the allowed list, next to where the action is defined)

**Fix.** (1) When the person cannot change the paid state (not a bill editor who sees prices), draw it as plain text, a green chip '✓ Paid Dec 3, 2026' with no action on it. The unpaid state is already drawn that way ('Waiting for payment'). (2) Add 'printCert' to the allowed list: printing is reading, and the button is only drawn for people who see prices. Nothing else changes. The accountant can already mark a certificate paid from the cash book: + Money received > Certificate payment > pick the certificate (boq/features9.js:82 sets the paid date), so no new permission is needed now.

**Considered and not chosen.** Also let people with the cash-edit permission press 'Mark as paid' on the certificate itself (add certPaid to the allowed list and a permission check inside certPaid and in the heading). Small, but it is a new right on a client paper and needs its own tests for each role; it is not needed to remove the harm.

**Proving test (browser).** `SP/tests_mr/d5_cert_acc.js (new; state s8, u_acc)`

**It asserts:** Progress & payments as the accountant: the certificate heading shows a visible '✓ Paid Dec 3, 2026' that has no data-act, and a visible 'Print / PDF' button; pressing it saves one file '... - IPC 1.html' of type text/html that contains 'Paid'; clicking the paid chip opens nothing. As u_owner the paid chip is still a button and 'Mark as not paid' still works. With the paid date removed by the test, the accountant sees 'Waiting for payment'.

**Fails today because** For u_acc both elements exist in the page with hidden = true (probe output: '✓ Paid Dec 3, 2026' act certPaid hidden, 'Print / PDF' act printCert hidden); no file is saved.

**Old projects and stored data.** None.

**New text**

- none new: 'Paid', 'Print / PDF' and 'Waiting for payment' are already in the dictionary

**Guide.** The accountant's chapter: the picture of Progress & payments as the accountant sees it.

**Risk and what to re-test.** Very low. Check the read-only share link (no print button is drawn there, as today) and the admin view (the admin can now print, which matches Export to Excel).

**Why it fits 3.2.1.** Two small edits, no data, and it gives a role back something it was always meant to see.

**Where the review was off.** 'Sees only Issued on every certificate, paid or not' is half right: for an UNPAID certificate the code draws a plain 'Waiting for payment' chip that is not hidden; only the paid state and its date disappear. And marking paid is already open to the accountant through the cash book receipt, so the third part of the suggestion is not required.

**Waits for 3.3.** Rights named per button instead of one hide-list (the 3.3 'named places' work); a direct 'Mark as paid' for cash roles.

#### Line 25 — "Profit so far" in the cash book is really the cash balance

*Review ids: money.M10 · Size S · Cure*

**Designer's correction (after the check).** Line 20 is built before this line and changes the figure by one dinar: read 44,219,995 wherever this section says 44,219,996 (section 8, item 4).

**Cause.** The third tile of the cash book (boq/features9.js:56) prints money received minus money spent (cashTotals().bal) under the label 'Profit so far (cash)'. Client advances are receipts (line 26), so the IQD 50,000,000 advance is inside it. The same figure on Home (features9.js:259) is called 'Cash balance'.

**Where (live code)**

- boq/features9.js:56 (label and the small line under it)
- boq/dict.txt + boq/dict_tr.txt (one new row; the row 'Profit so far (cash)' becomes unused)

**Fix.** Change the label to 'Cash balance', the name Home already uses and which is already translated in all four languages, and change the small line under it from 'received − spent' to 'received − spent, including client advances'. The number does not change: IQD 44,219,996 in both places, now under one name.

**Considered and not chosen.** The reviewer's 'Cash in hand' in both places: four new translations and a change on Home as well, for no gain over the name that already exists.

**Proving test (browser).** `SP/tests_mr/d4_labels.js (new; shared with line 22)`

**It asserts:** u_owner, project open, Cash book: the third tile's label is 'Cash balance', its value 'IQD 44,219,996', its small line contains 'including client advances'; the page has no text 'Profit so far'. Home > Company overview: the tile 'Cash balance' shows the same 44,219,996. In Arabic the label is «الرصيد النقدي».

**Fails today because** The tile's label reads 'Profit so far (cash)'.

**Old projects and stored data.** None: a label only.

**New text**

- received − spent, including client advances
- Cash balance (already in the dictionary)

**Guide.** Cash book: the picture of the five tiles and the sentence that names the third one.

**Risk and what to re-test.** Practically none. Someone looking for a profit figure still has the 'Planned margin' tile beside it.

**Why it fits 3.2.1.** One label and one small line.

**Where the review was off.** The cause is right. The proposed new name is not needed: 'Cash balance' is already on Home and translated. The second half of the finding (Home contract value against the card) is the same fault as line 22 and is fixed there.

**Waits for 3.3.** A real 'profit so far' (value of work done minus what it cost), which belongs to the money rework.

#### Line 22 — "Cost / m²" and "Contract value" mean different things in different places

*Review ids: office.F5, lang.L10 · Size S · Cure*

**Cause.** Labels, not arithmetic. Home's tile 'Contract value' (boq/features9.js:255) adds each project's tender price plus approved additions minus omissions (features9.js:40): 277,652,287. The project card (boq/app.js:368) prints the stored tender price with no label: 273,152,287, and its '/m2' (line 369) is tender price / area = 350,663. The project header tile 'Cost / m2' (app.js:388) and the Excel row 'Cost per m2' divide the DIRECT cost: 297,929. The WhatsApp bill text (boq/features4.js:202) uses the same words 'Cost / m2' for tender price / area.

**Where (live code)**

- boq/app.js:368 (caption on the card)
- boq/features9.js:255 (small line under the Home tile)
- boq/app.js:388 (header tile: label, value, small line)
- boq/features4.js:202 (label in the WhatsApp text)
- boq/actions.js:703 (Excel rows; done with line 11)
- boq/dict.txt + boq/dict_tr.txt

**Fix.** No number is recalculated. (1) Card: the caption 'Tender price' in front of the big figure. (2) Home tile 'Contract value': a small line under the number, 'tender prices + approved variations'. (3) Project header: the tile becomes 'Tender price / m²' showing IQD 350,663 (the same figure as the Home card) with the small line 'direct IQD 297,929' (the 'direct ...' wording already exists under the first tile). (4) WhatsApp text: the label becomes 'Tender price / m²' (its value already is). (5) Excel: 'Direct cost per m²' and 'Tender price per m²' (line 11). Afterwards every per-m² figure says which price it divides, and Home explains why its total is 4,500,000 above the card.

**Considered and not chosen.** Change only the header label to 'Direct cost / m²' and leave its value at 297,929: one string, but Home and the header would still show two different per-m² figures side by side for the same building.

**Proving test (browser).** `SP/tests_mr/d4_labels.js (new; shared with line 25)`

**It asserts:** Home (u_owner): the 'Contract value' tile shows 277,652,287 and the text 'tender prices + approved variations'; the project card contains 'Tender price' beside 'IQD 273,152,287' and 'IQD 350,663/m²'. Project open: a tile labelled 'Tender price / m²' shows 'IQD 350,663' with 'direct IQD 297,929' under it; no tile is labelled 'Cost / m²'. Phone width 390 px in Kurdish: the tile text is not cut off.

**Fails today because** The card figure has no label, the Home tile has no small line, and the header tile reads 'COST / M²' with IQD 297,929.

**Old projects and stored data.** None: labels and which of two already-computed figures a tile shows. The card still reads the tender price saved at the project's last save.

**New text**

- tender prices + approved variations
- Tender price / m²
- Tender price (already in the dictionary)
- direct {0} (already in the dictionary)

**Guide.** Home screen picture (overview tiles and project card) and the project header picture (the row of four tiles), wherever 'Cost / m²' is quoted.

**Risk and what to re-test.** The longer label can wrap on a phone in Kurdish or Turkish; the card caption must fit narrow cards. The guide quotes 'Cost / m²'.

**Why it fits 3.2.1.** Four labels and one tile value swap, no data and no arithmetic.

**Where the review was off.** Both findings are right about the screen. Missed: a third place (the WhatsApp bill text) already uses 'Cost / m²' for the tender price per m², so the same words meant two things inside the app; and the card's figure is a stored copy written when the project is saved, not computed live.

**Waits for 3.3.** One fixed list of names for every money figure (direct cost, tender price, contract value) applied on all screens and papers in the new look; showing '+ variations 4,500,000' on the card itself.

#### Line 10 — Tender document: quantity × rate does not give the amount on most lines

*Review ids: office.F2 · Size S · Cure*

**Designer's correction (after the check).** Decision 24 states the leftover against payment certificates: up to half a dinar for each unit of quantity, in the demo at most about 820 dinars (line 5.1), not "a few dinars". Question 2 (the Rounding row) is open with the owner and this section is written for the recommended answer. A line priced in two currencies prints two rates and two amounts, and each must multiply on its own.

**Designer's correction (third check).** (1) The quantity is printed with two decimals, or with three when the stored quantity has a third (decision 24); `d1_tender` gains a line with the quantity 12.345. (2) Trade headings and the WhatsApp message: decisions 24 and 18; `tenderLine` gives the paper and the message the same line amounts, trade sums and Rounding figure (section 8, item 19). (3) "Considered and not chosen" below describes option C as "most lines still miss by a few dinars". For the demo that is wrong on both counts: 22 of its 48 lines are off, by up to 818 dinars, and seven of them by 100 or more (`design321/finalcheck/partBC/t10.py`). Question 2 now gives those figures.

**Cause.** exportTender (boq/features.js:516-517) prints three things that come from different sums: the quantity WITH wastage (e.gq), a rate from rateTxt (boq/app.js:67) = (material rate + labour rate) x markup, and the amount = e.amtP x markup. The amount itself is (quantity with wastage x material rate) + (NET quantity x labour rate), because labour is paid on the net quantity (boq/app.js:299-302). So on every line that has wastage and a labour rate, quantity x rate is bigger than the amount. Demo line 1.1: 217.80 x 41,195 = 8,972,271 but the paper prints 8,762,530; my probe re-counted 28 of 48 lines.

**Where (live code)**

- boq/features.js:511-535 exportTender (lines 516, 517, 518, 528, 530, 531)
- boq/app.js:67 rateTxt (only caller is features.js:517; becomes unused)
- boq/dict.txt + boq/dict_tr.txt (2 new rows)

**Fix.** Only the paper changes, in exportTender. One small helper beside it, tenderLine(e, factor): quantity = the NET measured quantity rounded to 2 decimals (e.tq); rate per currency = (material rate x (1 + waste%/100), in the material's currency) + (labour rate, in the labour currency), x markup factor, rounded to that currency's decimals (IQD none, others 2); amount = printed quantity x printed rate, rounded the same way. Trade headings and the Summary page add up the printed line amounts. Column heading 'Total qty' becomes 'Quantity'. If the lines do not add up to the app's tender price to the dinar, one row 'Rounding' is printed just above the final 'Tender price' (Summary page and Bill page), so the paper ends on exactly the figure the app, Home and the payment certificates use. The footnote becomes 'Rates include materials, labour, wastage, contingency, overheads and profit. Quantities are net measured quantities.' What the client sees on line 1.1 afterwards: 198.00 m2 x IQD 44,255 = IQD 8,762,490. In the demo the lines add to about 273,152,331, Rounding about -44, Tender price 273,152,287.

**Considered and not chosen.** Keep today's exact amounts and print rate = amount / quantity, rounded, with a note 'rates are rounded'. No Rounding row and the paper's line amounts equal the certificate's to the dinar, but most lines still miss by a few dinars on a calculator (198 x 44,255 = 8,762,490 against a printed 8,762,530), so the fault is only made smaller, not removed.

**Proving test (browser).** `SP/tests_mr/d1_tender.js (new; state s8, u_owner, reads the saved file from h.downloads())`

**It asserts:** Parse the 'Bill of quantities' table of the downloaded tender: all 48 lines satisfy |quantity x rate - amount| < 0.5 (IQD); line 1.1 reads 198.00 / IQD 44,255 / IQD 8,762,490; column heading is 'Quantity'; every trade heading equals the sum of its lines; sum of trade headings + Rounding = 273,152,287 = the figure on the cover and in the on-screen Tender price card; |Rounding| < 1,000.

**Fails today because** 28 of 48 lines fail (line 1.1: 217.80 x 41,195 = 8,972,271 against 8,762,530); sum of quantity x rate is 275,732,373 against a printed total of 273,152,287; the heading is 'Total qty' and there is no Rounding row.

**Old projects and stored data.** Nothing saved changes. The on-screen bill, totals, saved versions, backups, team data, site links, portal and certificates are untouched and give exactly the same totals. Known leftover: the paper's line amounts can differ from the certificate's 'Contract amount' for the same line by a few dinars up to a few hundred (line 1.1: 8,762,490 on the paper, 8,762,530 on IPC 1), because certificates (boq/features2.js:196 contractLines) keep the unrounded amounts and already-issued certificates must not move. Totals agree.

**New text**

- Quantity (already in the dictionary)
- Rounding
- Rates include materials, labour, wastage, contingency, overheads and profit. Quantities are net measured quantities.

**Guide.** Bill of quantities > Tender document: the pictures of the Summary page and the Bill of quantities page, and the sentence describing the columns.

**Risk and what to re-test.** Lines whose material and labour are in different currencies (rate and amount print as a pair; each currency must multiply on its own); zero-quantity lines; manual quantities with 3 decimals; the Rounding row's minus sign in Arabic/Kurdish. Older test scripts that read the tender table by column position (test5, test6, test16-18, test23, test34 mention the tender) need a look. Re-test: tender in 4 languages, a two-currency project, p4_bill.js (walls in the bill).

**Why it fits 3.2.1.** One function that only builds a paper; no stored data and no on-screen total changes. It must be built together with line 24, which edits the same function.

**Where the review was off.** The cause and the 28/48 count are right. The reviewer's first suggestion (rate = amount / quantity with wastage) would leave quantities inflated by a wastage the client can no longer see once line 24 hides the Waste % column; net quantity with an all-in rate is the one that fits. Not mentioned by the reviewers: certificates use the unrounded line amounts, so after any honest fix on paper the tender lines and the certificate lines differ by small amounts until 3.3.

**Waits for 3.3.** One rounded all-in rate per line as the single source for the bill screen, the tender, the certificates and Excel, so no Rounding row is needed and certificate lines equal tender lines to the dinar.

#### Line 24 — Tender document always shows the client the direct cost, overheads, profit and wastage

*Review ids: office.F3 · Size M · Cure*

**Designer's correction (after the check).** Decision 18: the WhatsApp bill text (`features4.js:201`) loses its "Direct cost (materials + labour)" line in this release.

**Designer's correction (third check).** Decision 18 as corrected: the WhatsApp message takes its trade amounts and its Rounding line from `tenderLine`; its code is `features4.js:196-206`. The dates on the paper pass through `latinDigits` with the rest of the page (decision 8), so the cover date carries the digits 1, 2, 3 also with the Arabic-numerals switch on.

**Cause.** exportTender has one fixed layout and is called straight from the button with no question (boq/actions.js:744). Line 529 always prints the table Direct cost / Contingency % / Overheads % / Profit %; lines 517 and 531 always print the Waste % column; line 526 prints the date with toLocaleDateString(dateLocale()) and no options, which gives an all-number date in the browser's own order (12/3/2026 on a US-style browser).

**Where (live code)**

- boq/features.js:511-535 exportTender (new first step; lines 517, 526, 529, 531, 534)
- boq/app.js:78 fmtDate (reused, not changed)
- boq/actions.js:692 (Excel heading date), boq/features4.js:204 (WhatsApp bill text date), boq/features5.js:214 (subcontractor statement date): same one-word date change
- boq/dict.txt + boq/dict_tr.txt

**Fix.** THE SWITCH. Pressing 'Tender document' first opens the app's ordinary small window (openModal, actions.js:15, which already supports a choice list) titled 'Tender document' with one choice 'What the client sees': 'Final price only' (always pre-selected) or 'With direct cost, overheads, profit and wastage %', and the button 'Download'. HOW IT IS STORED: it is not stored at all. It is asked for each document and always starts on 'Final price only', so it can never stay switched on by accident and no project data changes. WHO IS ASKED: people who may edit the bill (canWrite: owner, project manager, engineering manager). Anyone else who has the button (other price roles, admin view) is not asked and always gets 'Final price only'. WHAT EACH PAPER SHOWS. Final price only: cover (project, client, location, built area, date, prepared by, tender price); Summary = trades with their amounts, Rounding if any, Tender price, and NO cost/overheads/profit table; Bill = No., Description, Unit, Quantity, Rate, Amount (six columns). With breakdown: the same paper plus the Direct cost / Contingency % / Overheads % / Profit % / Tender price table under the Summary and one extra 'Waste %' column in the bill (for information; wastage is already inside the rate). Quantity, rate and amount are identical in both papers because both use the line 10 helper, so with wastage hidden every line still multiplies: 198.00 x 44,255 = 8,762,490. File name of the second paper ends '- Tender - with breakdown.html' so the two files cannot be mixed up. DATE: use fmtDate(Date.now()) (month as a word: 'Dec 6, 2026', and the month name in Arabic, Kurdish and Turkish) on the cover, and the same change on the three other papers that print a number-only date.

**Considered and not chosen.** Remember the choice on the project (P.tenderSplit) so the manager sets it once per client. Cost: a new saved field that travels into backups and team data, and the risk the owner wanted to avoid: switched on once for an internal copy, it stays on and the next client copy shows the profit.

**Proving test (browser).** `SP/tests_mr/d1_tender.js (same new file as line 10)`

**It asserts:** (a) u_owner clicks Tender document: a window appears whose choice is on 'Final price only'; after Download the file does NOT contain 'Direct cost', 'Overheads', 'Profit 10%', '232,075,010', '16,245,251', '24,832,026' or 'Waste %', and does contain 'Tender price' and '273,152,287'; the bill heading has 6 columns; the Date cell contains a month word and does not match digits/digits/digits. (b) choosing the breakdown: file contains 'Direct cost (materials + labour)' with IQD 232,075,010, 'Overheads 7%' with IQD 16,245,251, 'Profit 10%' with IQD 24,832,026 and a 'Waste %' column; every Quantity, Rate and Amount cell equals paper (a); file name ends 'with breakdown.html'. (c) opening the window again: the choice is back on 'Final price only'. (d) a member with prices+boq but without boqEdit (state changed by the test): no window, paper (a). (e) Arabic: the date shows a month name.

**Fails today because** No window appears; the one paper always contains 'Direct cost (materials + labour) IQD 232,075,010', 'Overheads 7% IQD 16,245,251', 'Profit 10% IQD 24,832,026', a 'Waste %' column on all lines, and 'Date: 12/3/2026'.

**Old projects and stored data.** None: nothing is saved, so projects, saved plans, backups, team data, site links and the portal are untouched. Files downloaded before stay as they were.

**New text**

- What the client sees
- Final price only
- With direct cost, overheads, profit and wastage %
- Download
- The client's copy shows the final price only. Turn the breakdown on only when you mean to send it.

**Guide.** Bill of quantities > Tender document: a new step (the choice window), both pictures of the paper (Summary and Bill pages), and the cover picture (date). Subcontractor statement and WhatsApp bill text only if the guide shows their dates.

**Risk and what to re-test.** A manager used to the old paper thinks the breakdown vanished: needs a line in What's new. One more click before the download: older test and review scripts that click [data-act=tender] and expect a file at once (test5, test6, test16-18, test23, test34, audit33/office/arith.js) must press Download. Check the six-column and seven-column tables in right-to-left, and the phone width of the window.

**Why it fits 3.2.1.** It is one question in an existing window and two if-branches in one function, with nothing stored. Counted M only because lines 10 and 24 are built and tested as one piece.

**Where the review was off.** The date: for English the app passes no locale at all, so the paper follows the browser's own English (US order gives 12/3/2026, UK order 03/12/2026); the fix is the same. The same number-only date is on three more papers the finding did not list (Excel heading at actions.js:692, which ignores the app language entirely; WhatsApp bill text; subcontractor statement). Also not in the finding: the WhatsApp bill text (boq/features4.js:201) sends 'Direct cost (materials + labour)' next to the tender price, the same leak in a second place (see notes).

**Waits for 3.3.** A print preview inside the app and a real PDF instead of an .html file; remembering the choice per client; the same choice for the Excel bill and the WhatsApp text.

#### Line 11 — The Excel bill calls the direct cost GRAND TOTAL and never shows the tender price

*Review ids: office.F1 · Size S · Cure*

**Cause.** exportExcel (boq/actions.js:686-727) builds every sheet from the cost amounts only and never calls tenderOf(). The Summary sheet ends with 'GRAND TOTAL' = the sum of cost amounts (line 701) and 'Cost per m2' = direct cost / area (line 703); 'BOQ by Trade' ends with the same GRAND TOTAL (line 708). Nothing in the heading rows (line 692) says these are cost rates before markups.

**Where (live code)**

- boq/actions.js:692 (heading rows: note + date)
- boq/actions.js:700-703 (Summary: rename + new rows)
- boq/actions.js:708 (BOQ by Trade: rename + Tender price row)
- boq/dict.txt + boq/dict_tr.txt

**Fix.** In exportExcel only. Summary sheet: 'GRAND TOTAL' is renamed 'Direct cost (materials + labour)'; under it come the rows Contingency x%, Overheads x%, Profit x% and 'Tender price' in the IQD and USD columns, taken from the same pots(tenderOf(...)) the on-screen Tender price card uses; 'Cost per m2' is replaced by two rows 'Direct cost per m2' and 'Tender price per m2'. 'BOQ by Trade' sheet: the last row is renamed the same way and a 'Tender price' row is added under it. Heading rows of both sheets get one note: 'Internal cost bill: rates are cost rates, before contingency, overheads and profit. For the client use the Tender document.' The heading date uses fmtDate. Afterwards the Summary ends: Direct cost 232,075,010.4; Overheads 7% 16,245,250.73; Profit 10% 24,832,026.11; Tender price 273,152,287.24; Tender price per m2 350,663.

**Considered and not chosen.** Add only one row 'Tender price' and the note, without the contingency / overheads / profit rows. Slightly smaller, but the file then jumps 41 million between two rows with no explanation, and it hides nothing (direct cost and tender price side by side already give the markup).

**Proving test (browser).** `SP/tests_mr/d2_excel.js (new; reads the .xlsx from h.downloads() with SP/xlsx.full.min.js as audit33/office/xl.js does)`

**It asserts:** Summary sheet: a row 'Direct cost (materials + labour) / ...' with 232075010.4; 'Overheads 7%' 16245250.73 (+-1); 'Profit 10%' 24832026.11 (+-1); 'Tender price' 273152287 (+-1) equal to the on-screen card; 'Tender price per m2' 350663 (+-1); 'Direct cost per m2' 297929.3; no cell is 'GRAND TOTAL / ...'. 'BOQ by Trade': last rows contain 'Tender price' 273152287. A heading row contains 'Internal cost bill'. The date cell contains a month word.

**Fails today because** No cell in any of the 5 sheets contains 'Tender price', 'Overhead', 'Profit', 'Contingency' or 273152287; the Summary ends 'GRAND TOTAL ... 232075010.4' and 'Cost per m2 297929.3'.

**Old projects and stored data.** None for saved data. Files exported earlier still say GRAND TOTAL for the direct cost and cannot be changed; the new label makes old and new files tell apart. Scoped exports (one floor or apartment) apply the same percentages to the scoped cost, as the screen does.

**New text**

- Internal cost bill: rates are cost rates, before contingency, overheads and profit. For the client use the Tender document.
- Direct cost per m²
- Tender price per m²
- Direct cost (materials + labour), Contingency, Overheads, Profit, Tender price (all already in the dictionary)

**Guide.** Bill of quantities > Export to Excel: the picture of the Summary sheet and the sentence that names its last row.

**Risk and what to re-test.** Anyone who built their own spreadsheet on top of the export and looks for the cell 'GRAND TOTAL' or the row position of 'Cost per m2' must adjust. The Excel prints English plus Arabic (or Kurdish); a Turkish user still gets English + Arabic, as today. Re-test the scoped export and a two-currency project (USD column).

**Why it fits 3.2.1.** About ten lines in one export function; no calculation of the app changes, only rows and labels in the file.

**Where the review was off.** 'Owner or accountant': in the demo the accountant has no Bill of quantities tab at all (job 'Accountant' has no bill permission; tabs seen in the browser: control, mreq, team, site, cash), so the exporter is the owner, project manager or engineering manager. The harm (a file handed on with a total 41 million low) stands. The suggested second export 'For the client' is a new feature, not needed to remove the harm.

**Waits for 3.3.** A client version of the Excel bill (all-in rates, final price only) following the same choice as the tender document; Turkish as second language in exports.

#### Line 23 — A dollar invoice paid in dinars is filed under the wrong currency and stays unpaid

*Review ids: geometry.G14 · Size M · Cure*

**Designer's correction (after the check).** (1) "Delete and enter again", offered below for an old dinar payment made without choosing an invoice, is not possible: a supplier payment can only be added (`features25.js:83`; its table has no edit or delete, `:69`); editing and deleting are 3.3. Such a payment stays as "Paid in advance" until then. (2) The "Settles" line should be read before saving; a wrong rate can be corrected afterwards with "Change rate" (decision 33), the money paid cannot. (3) The rate saved with old payments was never used before this fix, so some may hold a careless figure; the accountant looks at them once and corrects a wrong one with "Change rate" (section 9). The owner is told all three.

**Designer's correction (third check).** Decision 33 adds "Change rate" on an existing supplier payment, so points (2) and (3) of the correction above now have a remedy: a wrong rate, on an old payment or on a new one, is corrected there; the money paid is never changed. New text: "Change rate", "Supplier payment rate changed", "Only the rate changes. The money paid stays as recorded." The added block in `t5_money` is described in decision 33.

**Cause.** mrAllocatePayments (boq/mreq_core.js:66-71) settles the chosen invoice only when its currency equals the payment's, then only that supplier's invoices in the same currency; mrSupplierBalances (lines 74-81) books the payment on the supplier's row of the payment's currency, where it appears as 'Paid in advance'. The pay form (boq/features25.js:72-83) is always opened for one supplier-and-currency row but offers a free currency list (line 75) and saves the picked currency; the exchange rate is saved with the payment but never used. So a dollar invoice paid in dinars stays fully owed and can turn overdue.

**Where (live code)**

- boq/mreq_core.js:66-71 mrAllocatePayments, 74-81 mrSupplierBalances, new pure helper mrPaySettle, export list at line 121
- boq/features25.js:72-83 mrPaySupplier (one saved field, one live line), and the 'Supplier payments' table a few lines above
- boq/tests/mreq_core.test.js (new cases)
- boq/dict.txt + boq/dict_tr.txt

**Fix.** Recommended: convert with the payment's own rate. (1) The form saves one more field on the payment, forCur = the currency of the row it was opened for. When the chosen currency differs, a line under the amount says what will be knocked off, updating as amount, currency or rate change: 'Settles $ 1,000.00 of this supplier's invoices at this rate'. (2) New pure helper mrPaySettle(payment, payables) gives the currency and amount a payment settles: if forCur differs from the payment's currency and a rate is stored, the amount converted with that rate (same rule as conv() in app.js:41); if the payment has no forCur but is aimed at an invoice in the other currency (payments saved by 3.2), converted the same way; otherwise the payment as it is. mrAllocatePayments and mrSupplierBalances use it in place of the raw currency and amount. (3) The cash book keeps the real money (IQD 1,310,000 out). In the 'Supplier payments' table a small second line shows '= $ 1,000.00'. Afterwards: 1,000 USD invoice, payment 1,310,000 IQD at 1,310: invoice 'Paid', dollars owed 0, no dinar credit, not overdue.

**Considered and not chosen.** Lock the currency list to the row's currency (the second reviewer's choice). Two lines and no conversion to get wrong. Cost: the accountant must type dollars for dinars he actually handed over, so the cash book shows dollars leaving that never left and dinars still in the box; the per-currency cash balances become wrong. It also leaves payments already saved the wrong way as they are.

**Proving test (both).** `SP/boq/tests/mreq_core.test.js (extend) and SP/tests_mr/t5_money.js (one added block)`

**It asserts:** Unit: invoice {id 'p:p1', Erbil Steel, USD 1000, due 2026-11-01} with payment {Erbil Steel, IQD 1,310,000, fx 1310, target 'p:p1'} gives paid['p:p1'] = 1000; balances: USD owed 0, overdue false, and no IQD credit. Same result with forCur:'USD' and no target. Payment of 655,000 IQD gives paid 500, owed 500. A payment with forCur but no rate falls back to today's result and never gives NaN. The 18 existing tests stay green. Browser: open the form from the dollar row, switch to dinars, see 'Settles $ 1,000.00', save; the invoice shows 'Paid'; the cash book shows IQD 1,310,000 out.

**Fails today because** The paid map is {'p:p1': 0}; balances are USD owed 1000 with overdue true, plus an IQD row with credit 1,310,000 (the verifier's output in audit33/geometry-verify/v2_core.js, block g14).

**Old projects and stored data.** Supplier payments gain one optional field (forCur); nothing is rewritten. Payments without it behave exactly as before, with one deliberate exception: a payment already aimed at an invoice in the other currency now settles that invoice at its stored rate, so the supplier's dollar debt goes down and the stray dinar 'Paid in advance' disappears. Cash book totals do not change. Old other-currency payments made without choosing an invoice cannot be recognised and stay as a credit (delete and enter again). The company overview's 'owed to suppliers' (features26.js:78) follows by itself. Version 3.2 ignores the new field. The demo has no supplier payments, so nothing changes there.

**New text**

- Settles {0} of this supplier's invoices at this rate
- Paying in the other currency? Enter the rate you agreed with the supplier.

**Guide.** Cash book > Unpaid invoices > Pay supplier: the picture of the payment window and one sentence on paying in the other currency.

**Risk and what to re-test.** A wrong rate settles the wrong amount (the live line shows it before saving). Rounding can leave a cent owed; amounts under 0.005 already count as paid. Projects on another pair (EUR and TRY use the same two slots). Re-test: t5_money.js, t7_compat.js, the mreq_core unit tests, the company overview.

**Why it fits 3.2.1.** The rule lives in a pure file that already has unit tests, and the form change is one field and one line of text.

**Where the review was off.** The reach is wider than 'a payment aimed at an invoice': the window is always opened for one currency row, so 'Pay supplier' without choosing an invoice misfiles in exactly the same way. The simpler lock would put wrong currencies in the cash book. As the second reviewer said, it belongs to money, not geometry.

**Waits for 3.3.** A payment screen where invoices are ticked and a payment can be split; editing and deleting supplier payments; one named place for exchange-rate handling.

#### Line 12 — Attendance changed after a week was paid: the unpaid days never show

*Review ids: money.M05 · Size M · Cure*

**Cause.** boq/features9.js keeps one wage payment per worker per week. The payroll row (line 124) looks for that record with wagePays.find(...) and, once found, shows its frozen days and money and never looks at attendance again. payWorker (line 151) refuses a second payment for the same week and 'Pay all' (line 155) skips paid workers, while attendance stays editable in the office (attMark, line 148) and from the site phone. Days marked after the payment have nowhere to go. In the demo week 28 Nov - 4 Dec the stored payments are for 5 / 5 / 3.5 / 4 / 3 days and attendance now says 5.5 / 6 / 4.5 / 5 / 3.5: 4 days, IQD 120,000, unpaid and unflagged.

**Where (live code)**

- boq/features9.js:124-129 renderPayroll (paid row)
- boq/features9.js:151-154 payWorker, 155-159 payAll, 160 unpay, 161 payRowsNow (print and WhatsApp use it)
- boq/features9.js:275 and 287 (new action payDiff in ACT and in the allowed list)
- boq/dict.txt + boq/dict_tr.txt

**Fix.** Allow a 'difference' payment for a week already paid, and show the gap. (1) Helper weekPaid(worker, week): all payments of that worker for that week (imported ones are left out: they carry 0 days), with the sums of days, overtime, gross, deducted, net. (2) Paid row shows those sums. Days not paid = attendance now - days paid. If more than 0: under the name a yellow chip 'Not paid yet: 0.5 days · IQD 15,000' and, for people allowed to pay, a button 'Pay the difference'. If less than 0: chip 'Paid 0.5 days more than the attendance shows', no button (the accountant decides: Undo payment and pay again). (3) payDiff asks 'Pay the difference?' with name, days and amount, then saves a second wage payment for the same week: days = the difference, gross = days x daily wage, deducted 0 (the advance balance waits for next week), net = gross, today's date, flag extra:true. (4) 'Pay all' also pays open differences. (5) Printed payroll and WhatsApp text show the summed figures. (6) The undo arrow removes the latest payment of the week first. Afterwards for Hama Rashid: chip 'Not paid yet: 0.5 days · IQD 15,000'; after the click Days 5.5, and the cash book gets a second 'Wages' line of 15,000.

**Considered and not chosen.** Lock the attendance of a paid week (attMark answers 'This week is already paid'). Smaller, but it does not stop marks coming from the site phone (wage payments are not in the site data, so the phone cannot know the week is paid), and it blocks the normal case: paid Thursday morning, Thursday marked in the evening.

**Proving test (browser).** `SP/tests_mr/d3_payroll.js (new; state s8, u_acc)`

**It asserts:** Cash book & payroll > Workers & payroll > previous week (28 Nov - 4 Dec): five chips; Hama Rashid 'Not paid yet: 0.5 days' with IQD 15,000; Karzan Omar 1 day IQD 35,000; Aram Salih 1 day 20,000; Bestun Ali 1 day 30,000; Rawand Kareem 0.5 day 20,000 (sum 120,000). Click 'Pay the difference' on Hama Rashid and confirm: stored wagePays go from 5 to 6, the new one is {from:'2026-11-28', days:0.5, gross:15000, deduct:0, net:15000}; his row shows 5.5 days and no chip; 'Money spent' in the cash book rises by exactly 15,000; after reload the same. Undo removes only the 15,000 record and the chip returns. 'Pay all' then pays the open differences (120,000 in total). With one attendance mark removed by the test: chip 'Paid 0.5 days more than the attendance shows' and no button.

**Fails today because** No chip and no button exist; the rows read 'Paid' with 5 / 5 / 3.5 / 4 / 3 days while the attendance table above shows 5.5 / 6 / 4.5 / 5 / 3.5, and 'Pay all' answers 'Nobody is waiting to be paid this week'.

**Old projects and stored data.** The wage payment record keeps its shape; a week may now hold two or more records per worker (new optional flag extra). Nothing is rewritten and no old total changes. Existing projects will at once show a chip on every past paid week whose attendance was changed afterwards: that is the unpaid money coming to light; nothing is paid by itself. Backups and the currency-conversion tool (features21.js:122) carry the extra records unchanged. Version 3.2 opening such data shows only the first payment in the row but still counts both in the cash book. Imported wage payments are left out of the comparison so an import cannot raise false chips.

**New text**

- Not paid yet: {0} days · {1}
- Pay the difference
- Pay the difference?
- Paid {0} days more than the attendance shows

**Guide.** Cash book & payroll > Workers & payroll: the payroll table picture and a short paragraph 'attendance changed after payment'.

**Risk and what to re-test.** Two people pressing pay at the same moment can still pay twice (true today for 'Pay' as well; the save queue is 3.3). If the daily wage was changed after the first payment, the difference is paid at the new wage. Re-test: printed payroll, WhatsApp text, cash book totals, daily summary (counts wage payments by date), import and undo import of wage payments, half days.

**Why it fits 3.2.1.** Contained in one file and one record type that already exists; half a day with the test. It surfaces money owed to workers, which is the point of the release.

**Where the review was off.** Nothing on the cause; the evidence figures match the stored data exactly. Two additions: the block sits in three places (lines 124, 151, 155), and their alternative 'lock paid days' cannot cover marks made on the site phone.

**Waits for 3.3.** A proper list of payments per week with history; an approval or lock step for attendance; live refresh of attendance coming from phones; deducting advances on difference payments.

#### Line 13 — Over / under budget is wrong while floors or apartments are repeated

*Review ids: money.M04 · Size S · Stop-gap*

**Designer's correction (after the check).** "What's new" (section 11, item 9) carries both warnings from this section: no "Over budget" alert while repeats exist, and "Expand repeats" cannot be undone except from a backup.

**Cause.** nodeStats (boq/features3.js:93-104) multiplies the estimate of each item by the repeats inside the place (x8 for the whole building in the demo) but takes progress as the one percentage reported for the one template place, and value of work done = estimate x progress. One living-room report is therefore valued as if done in all 8 identical apartments, while spending (materials used, labour, equipment, payments) is real money counted once. Demo: 503,675 of work becomes 4,029,396 against 3,610,000 spent, printed as 'Under budget IQD 419,396' in green (line 213); the per-row Over / under column (line 223) and the 'Over budget' alert (boq/features4.js:253) use the same figure, so the alert stays silent.

**Where (live code)**

- boq/features3.js:213-216 scCost (headline box and the yellow note)
- boq/features3.js:219-223 (table row: Value of work done and Over / under cells)
- boq/features4.js:253 computeAlerts (over-budget alert)
- boq/dict.txt + boq/dict_tr.txt

**Fix.** A correct contained fix does not exist: a report on a repeated place does not say how many of the copies it covers, so it must wait for the 3.3 money and site rework. STOP-GAP for 3.2.1: while the project has repeated floors or apartments, give no verdict. (1) The headline box 'Over / under' shows '—' and the words 'Not shown while floors or apartments are repeated', not green and not red. (2) In the table, rows that contain repeated places (whole building, a repeated floor, a repeated apartment and what is inside them at a higher level) show '—' under 'Value of work done' and 'Over / under'; the row of a single reported place keeps its true figures (Living room 503,675 against 210,000). (3) The yellow note gains one sentence saying why and keeps its 'Expand repeats' button, which is the way out today. (4) The 'Over budget' alert is not raised or withheld on these figures: with repeats it is skipped. Projects without repeats are untouched.

**Considered and not chosen.** Count each report once (the reviewer's first idea). It only moves the error: the first report is undervalued 8 times, and once that place reaches 100% the other 7 copies can never be reported, so 'Over budget' becomes false instead; progress on Home and the client portal would also drop (2% to about 0.3%) in running projects.

**Proving test (browser).** `SP/tests_mr/d6_repeats.js (new; state s8, u_owner)`

**It asserts:** Site control > Cost & progress: the headline does not contain 'Under budget' or '419,396' and does contain 'Not shown while floors or apartments are repeated'; the 'Whole building' row shows '—' for Value of work done and Over / under; the 'Living room' row still shows 503,675 and 293,675; the bell has no 'Over budget'. Second run with the repeats set to 1 by the test: the headline reads 'Over budget IQD 3,106,325' (503,675 − 3,610,000) and the bell lists 'Over budget'.

**Fails today because** The headline shows 'Under budget IQD 419,396' in green and the Whole building row shows 4,029,396 and 419,396.

**Old projects and stored data.** Nothing saved changes. Progress percentages (Home, client portal, schedule) are unchanged. Projects with repeats lose the Over / under figure until someone presses 'Expand repeats' (which makes real copies and keeps existing reports on the first copy; it cannot be undone except from a backup).

**New text**

- Not shown while floors or apartments are repeated
- Until you expand them, the value of work done and over / under are not shown for repeated places, because one report cannot be valued for several identical places.

**Guide.** Site control > Cost & progress: the picture (the demo has repeats, so the headline changes) and the paragraph on 'Expand repeats'.

**Risk and what to re-test.** Owners who watched this figure see it disappear: needs a clear line in What's new. With repeats there is then no over-budget alert at all; it was unreliable before, but say so. Check the table layout with '—' cells and the summary saved for Home (the count of red alerts can drop by one).

**Why it fits 3.2.1.** The full fix needs reports per copy (or 'n of 8 done'), which changes the site form, the saved reports and the progress shown to clients. Hiding a verdict that is known to be false is small and safe.

**Where the review was off.** 'Count a report once' is offered as a fix; the code shows it flips the error rather than removing it. 'The inflated 2% reaches Home': the 2% is the progress of one copy of the typical apartment (the weights at line 95 are not multiplied), so it is ambiguous rather than multiplied by 8. And the 3,610,000 spent includes 3,610,000 − 210,000 = 3,400,000 booked on the whole building, so the building-level comparison mixes building-wide money with one room's work in any case.

**Waits for 3.3.** Reporting per copy or 'n of N done' on site, value of work done built from that, and the over-budget alert on true figures.


### Part C — Roles, numbers, dates and words

#### Line 54 — The schedule chart is crushed by a style written for the Guarantees list

*Review ids: site.site-04, money.M02, visual.F1 · Size S · Cure*

**Designer's correction (after the check).** Section 8, item 16: the month-label lines are also edited by line 70; do this one first.

**Cause.** The class name .g-row is defined twice in shell.html: line 389/392 for a schedule chart row (two columns: name, bar track) and line 887 for a Guarantees list row (34px 1fr auto auto, border, padding), with line 891 for phones (28px 1fr). The later rule wins everywhere, so every chart row gets a 34 px (28 px on phones) name column. Three screens draw chart rows with it: Schedule & status (features2.js:312), Site control > Tasks and the site app's Tasks (features3.js:421).

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/shell.html:887, 888, 891 - rename the Guarantees row rules to .gu-row
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features17.js:37 - the one place that draws a Guarantees row: class 'gu-row'
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features2.js:309 and features3.js:419 - month labels: leave out the first, cut-off month when it takes less than about 6% of the chart, so 'Nov 26' no longer sits on top of 'Dec 26'

**Fix.** Rename the Guarantees row (four places). The chart rows fall back to their own rule: name column 260-330 px, bars under their months, row about 60 px; on phones 200 px + 360 px, scrolling sideways inside the card as designed. The Guarantees list keeps its look under its new name. Separately, the first month label is skipped when it would overlap the next.

**Considered and not chosen.** Leave the name and write the Guarantees rules as '.g-list > .g-row' (CSS only, no code line). Works, but the Guarantees rows would still inherit the chart rules underneath and the next person can trip on the same name; the rename costs one extra line.

**Proving test (browser).** `tests_mr/r3_schedule_layout.js`

**It asserts:** Owner, 1300 px, Schedule & status: first chart row's name column >= 260 px (today 34), row height <= 80 px (today 228), row and head have the same columns '330px 892px' and the same track left and right edge within 1 px, 19 rows, page height under 2,500 px (today about 6,000). Month labels: each label's left edge >= the previous label's right edge. Phone 390 px: row columns '200px 360px'. u_eng phone Tasks: row height <= 110 px and page height under 3,500 px (today 9,596). Owner, Progress & payments: the two Guarantees rows have class gu-row, first column 34 px, 12 px corners.

**Fails today because** Measured (probe2.json): row columns '34px 1144px 0px 0px', name width 34, row height 227.6, head columns '330px 892px'; labels 'Nov 26' at 375-412 and 'Dec 26' at 394-431 overlap.

**Old projects and stored data.** None. Styles only.

**Guide.** Retake: Schedule & status (office), Site control > Tasks, site app Tasks - in each language guide. Guarantees picture unchanged.

**Risk and what to re-test.** Low. Check the Guarantees list on a phone (its own phone rule moves with the rename), dark theme, right-to-left (bars use inline-start, already direction-safe), and that the protected build does not rename or drop the new class.

**Why it fits 3.2.1.** A four-place rename plus a one-line label rule; removes the fault on all three screens.

**Where the review was off.** Nothing on the cause. Two notes: the overlapping month labels (money.M02) are a second, separate cause (the cut-off first month is pinned to the left edge) and would remain after the rename alone; and on phones the chart is meant to scroll sideways (shell.html:431), so 'cards instead of chart rows' (site.site-04) is a new design, not part of the repair.

**Waits for 3.3.** Phone layout of the schedule as cards; feature prefixes for class names so two parts cannot share a name; a picture check in the regression run.

#### Line 17 — Numbers follow the phone's language, not the app's

*Review ids: lang.L03, engine.F7 · Size M · Cure*

**Designer's correction (after the check).** Decision 8, from point (2) of the Risk paragraph below: printed papers and Excel labels always carry Latin digits, also with the Arabic-numerals switch on. The owner is told; the switch for papers is 3.3.

**Designer's correction (third check).** Decision 8 as corrected: `latinDigits` runs over every saved page and over the text cells of the Excel files, and it is built with this line. `r4_numbers_locale` gains: Arabic app with the Arabic-numerals switch on: the saved tender and the saved certificate hold no Arabic-Indic or Persian digit. Old lines of the activity log keep the way they were written (the side effect named under Old projects below); the owner's paper now says so.

**Cause.** Numbers are turned into text with the device's language: fmt() (app.js:7) and moneyReal() (app.js:37) call toLocaleString(undefined, ...), and plFmt (features27.js:118, plan measurements) does the same. The Arabic-numerals switch works separately, on the finished text (toArDigits, i18n.js:14, called from one place, i18n.js:56), and assumes English-style marks ('.' decimal, ',' thousands); on a Turkish- or German-set device the marks arrive swapped and it converts them the wrong way round. Dates have the same root for English: dateLocale() (i18n.js:58) returns 'undefined' = device language.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/app.js:7 fmt() - 218 callers
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/app.js:37 moneyReal() - reached by money / moneyIn / moneyReal / fmtPair / fmtM, 210 callers; cellPair and nat go through fmt
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features27.js:118 plFmt (plan dimensions)
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features7.js:29 fmtU (unit converter; already fixed to en-US - route through the same function)
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/i18n.js:58 dateLocale() - English returns a fixed 'en-US' instead of the device
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/actions.js:692 the date in the Excel bill header (toLocaleDateString() with no language at all) - use fmtDate

**Fix.** COUNT: 4 places make number text (3 follow the device, 1 is already fixed) and 16 places make date/time text (15 through dateLocale(), 1 with no language); toFixed is used 44 times but only for positions in styles and drawings and must stay as it is. DESIGN: one function nf(n, minDecimals, maxDecimals) in the shared rules file, using one constant language for marks ('en-US': 273,152,287 and 194.7) chosen by the app, never the device. fmt, moneyReal, plFmt and fmtU become one-line calls to it. Digits stay Latin out of nf; the Arabic-numerals switch remains the only thing that changes digits and marks (existing toArDigits, which is now always right because its input is always English-style). English dates use 'en-US' (same look as today's guide pictures). After the fix everyone sees 273,152,287 and 194.7 in every app language on every phone; with Arabic numerals on, ٢٧٣٬١٥٢٬٢٨٧ and ١٩٤٫٧.

**Considered and not chosen.** Turkish-style marks (273.152.287 and 194,7) when the app language is Turkish: nf picks 'tr-TR' for Turkish only. Cost: a Turkish-language and an Arabic-language colleague again read different marks on the same certificate, and typed values in boxes still use '.', so 194,7 on screen sits beside 2.8 in a box. See owner question.

**Proving test (both).** `tests/rules_core.test.js (run three times by the test itself with LC_ALL=tr_TR.UTF-8, ar_IQ.UTF-8, en_US.UTF-8 - I checked node follows that setting) + tests_mr/r4_numbers_locale.js (browser context locale tr-TR and ar-IQ)`

**It asserts:** Unit: nf(1234567.5,0,2) === '1,234,567.5', nf(273152287.24,0,0) === '273,152,287', nf(194.7,0,1) === '194.7' under all three device settings; toArDigits('273,152,287') === '٢٧٣٬١٥٢٬٢٨٧' and toArDigits('194.7') === '١٩٤٫٧'. Browser: English app on an ar-IQ device - Home card 'IQD 273,152,287' (Latin digits); Turkish app on tr-TR device - 'IQD 273,152,287' and tree '×4 · 194.7 m²'; Arabic app with numerals on, tr-TR device - 'IQD ٢٧٣٬١٥٢٬٢٨٧' and '١٩٤٫٧'; English app on ar-IQ device shows 'Dec 3, 2026'.

**Fails today because** Under LC_ALL=tr_TR node prints 1.234.567,5 and under ar_IQ ١٬٢٣٤٬٥٦٧٫٥ (measured); the reviewers' browser runs give 'IQD ٢٧٣٬١٥٢٬٢٨٧' (en app, ar-IQ device), 'IQD 273.152.287' and '194,7' (tr-TR), 'IQD ٢٧٣٫١٥٢٫٢٨٧' and '١٩٤٬٧' (ar + numerals, tr-TR).

**Old projects and stored data.** Display only; no amount stored anywhere changes and all totals are identical. One side effect to state: texts already written into the activity log were stored as formatted text, so old log lines keep the digits of the device that wrote them; new lines are Latin, English-style. Backups, shared links and the client portal are formatted on the viewer's device, so they are fixed too.

**Guide.** None for the English, Arabic and Kurdish guides (pictures were taken on an English-set machine and the look does not change there). Add one line to the language section: numbers no longer follow the phone's language; the Arabic-numerals switch is the only control.

**Risk and what to re-test.** Wide but shallow: every number on every screen passes through it. MUST RE-TEST on devices set to ar-IQ and tr-TR as well as English: (1) Excel exports - bill (5 sheets), certificate, cash book, unpaid invoices: money cells are raw numbers and do not change; three label texts ('Less retention 5%', quantities in two descriptions) and the header date do; (2) printed papers - tender document, certificate, payroll sheet, subcontractor statement, daily summary, guarantees register, supplier RFQ: money there is NOT passed through the numerals switch (it never was), so papers now always carry Latin digits, where an Arabic-set phone used to print Arabic-Indic by accident; (3) WhatsApp texts - bill summary, certificate, payroll, subcontractor statement, daily summary, material-request messages; (4) typed-number reading: num() = parseFloat is unchanged, boxes still take 2.8; confirm no formatted number is put back into a box or re-read (I searched: none); (5) unit converter and calculator, plan dimension labels, price-tracker chart, client portal, site app; (6) right-to-left with numerals on: thousands ٬ and decimal ٫ the right way round; (7) the protected (scrambled) build gives the same texts.

**Why it fits 3.2.1.** Four small code places behind one function and a fixed constant; the work is the re-test list, not the change.

**Where the review was off.** Both named two places; there are four for numbers (plFmt on the plan also follows the device) and sixteen for dates, and English dates follow the device as well. engine.F7's remark that dates are done properly for Arabic and Kurdish is wrong for Kurdish (line 70). 'Excel uses the same function' needed checking: Excel money cells are raw numbers, only a few label texts and one date pass through formatting.

**Waits for 3.3.** Reading typed numbers in other forms ('2,5' is read as 2; Arabic-Indic digits typed into a text box are not read) - belongs with the form rebuild. Applying the numerals switch to printed papers and Excel labels. A per-language choice of marks if the owner wants one later.

#### Line 70 — Kurdish dates come out in the phone's language

*Review ids: lang.L01 · Size M · Cure*

**Designer's correction (after the check).** Decision 20: month names are chosen; the owner is asked only about their spelling.

**Cause.** dateLocale() (i18n.js:58) asks the browser for 'ckb-IQ'. Chrome carries no Kurdish date data, and a browser that lacks a language silently uses the device's own language - so a Kurdish app shows the phone's dates, not Kurdish ones. All 16 date places (fmtDate in app.js:78 with 94 callers, payroll week, schedule months, times, the client portal) go through it.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/i18n.js:58 dateLocale() and a new dFmt(date, options) beside it
- shared rules file: ckbDate(date, options) with the 12 month and 7 day names, covering the 9 shapes in use (day+month+year, day+month, month+2-digit year, weekday+day, numeric date, time, date+time)
- the 15 direct calls, changed mechanically to dFmt: app.js:78; features.js:526; features13.js:60; features2.js:42 (two), 309, 326, 450; features3.js:419; features4.js:204; features5.js:214; features8.js:152; features9.js:114, 116 (two)

**Fix.** Never ask the browser for Kurdish. dFmt() is the one date function: for Kurdish it builds the text itself from a fixed list (Gregorian month names used in the Kurdistan Region, weekdays from Sunday); for Arabic, Turkish and English it calls the browser exactly as today (English pinned to en-US, see line 17). Kurdish shapes: '3ی کانوونی یەکەمی 2026' (full), '3ی کانوونی یەکەم' (day and month), 'شەممە 28' (payroll column), '12/26' on the schedule month axis (a month name is too wide there), '3/12/2026' numeric, '07:01' 24-hour time (no morning/afternoon words needed). Digits come out Latin and the numerals switch converts them on screen like every other number. Because the client portal uses fmtDate, it is fixed by the same change.

**Considered and not chosen.** Numbers only for Kurdish (3/12/2026 everywhere): no word list to confirm and nothing can be misspelt, but it reads less naturally than Arabic, which shows month names. See owner question.

**Proving test (both).** `tests/rules_core.test.js + tests_mr/r5_ckb_dates.js`

**It asserts:** Unit: ckbDate(2026-12-03, full) === '3ی کانوونی یەکەمی 2026'; weekday+day for 2026-11-28 === 'شەممە 28'; month axis === '12/26'; time === '07:01'. Browser, Kurdish app, device en-US and again device ar-IQ: Home 'نوێکراوە 3ی کانوونی یەکەمی 2026'; no text on Home, cash book > payroll, schedule, alerts, requests on the phone or the client portal matches /\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\b/ and none contains 'كانون'; client portal shows 'کۆتایی پلانکراو: 17ی نیسانی 2027'. Arabic app still shows '3 كانون الأول 2026'.

**Fails today because** Measured in the test browser (probe2.json): ckb date = 'Dec 3, 2026' on an English device, '٣ كانون الأول ٢٠٢٦' on an Arabic device (Arabic words and Arabic-Indic digits although the numerals switch is off), '3 Ara 2026' on a Turkish device.

**Old projects and stored data.** Display only. Dates are stored as numbers or yyyy-mm-dd and are untouched. Portal and site links need no re-issue.

**New text**

- Kurdish only, no English text changes - 12 month names: کانوونی دووەم، شوبات، ئازار، نیسان، ئایار، حوزەیران، تەممووز، ئاب، ئەیلوول، تشرینی یەکەم، تشرینی دووەم، کانوونی یەکەم
- Kurdish only - 7 day names from Sunday: یەکشەممە، دووشەممە، سێشەممە، چوارشەممە، پێنجشەممە، هەینی، شەممە
- Spelling to confirm by a Kurdish reader: the international standard list writes تەمووز and کانونی یەکەم; the reviewers' list writes تەممووز and کانوونی یەکەم

**Guide.** Kurdish guide only: every picture that shows a date (Home table, alerts, certificates, payroll week, schedule, phone requests, client portal).

**Risk and what to re-test.** Kurdish weekday and month names are long (no short forms): check the payroll week header on a phone and the 'updated' column on Home for wrapping. A date shape added later that ckbDate does not know must fall back to the numeric form, never to the browser. Re-test Arabic and Turkish dates unchanged, and Kurdish with the numerals switch on.

**Why it fits 3.2.1.** A fixed list of 19 words and one function; the fifteen call changes are mechanical. Size M only because of the Kurdish re-take and the spelling check.

**Where the review was off.** Not 'in English': in the phone's language. English appeared because the test machine was English; on an Arabic-set phone a Kurdish user gets Arabic month names in Arabic-Indic digits, on a Turkish-set phone Turkish. So two Kurdish users can see different dates today. The suggested short form '3/12' would be read as a fraction by the page translator's number rules in some places; I use day+month name instead.

**Waits for 3.3.** A Kurdish (solar) calendar option if ever wanted; short weekday forms designed with the new look.

#### Line 20 — Owner and accountant see different company totals; cash-book figures differ by a dinar

*Review ids: shell.SH-14, money.M07, money.M08 · Size M · Cure*

**Designer's correction (after the check).** `r7_money_agree` finds the cash tile by position, not by the label "Profit so far" (section 8, item 3). Home shows the new cash figure for a project only after that project is next opened (section 9). The Daily summary's money line still adds raw amounts and can differ from the cash book by one dinar until 3.3. A newer rate in the viewer's own Price tracker no longer moves the one-currency total when it is shown in one of the project's own two currencies, so the owner's own figure can change too. The owner is told all three.

**Designer's correction (third check).** "Every person reads the same figure" holds when the total is shown in one of the project's own two currencies. Shown in another currency (the box offers five), the conversion still goes through `rateBetween` and the viewer's own Price tracker (`features21.js:23-33`), as the Risk paragraph below says; section 9 and the owner's paper now carry the condition.

**Cause.** Two separate causes. (1) Different dollar totals: the one-currency block (features21.js:190-197) converts with rateBetween() (features21.js:29-33), which takes the newest rate from the viewer's own Price tracker or from each project's own rate. But the live loadProjects() (features3.js:645-651) does not copy a team project's rate, rate date or currency pair onto the Home list (the older copy in app.js:151 did; it is overridden), so a team project brings no rate: the owner's tracker has 1,315, the accountant and buyer have no tracker and get the built-in 1,310 marked 'approximate'. (2) Off by one: cashRows() (features9.js:25) keeps amounts with fractions (wage 194,687.5; certificate 6,454,683.32); totals add the raw amounts and each figure is rounded only when shown, so shown received minus shown spent differs from shown balance.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features3.js:648 loadProjects() - also copy curs, fx, fxAt from the team record (same line the line-30 fix touches)
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features21.js:190-197 - convert project by project: a project's own two currencies with that project's own rate; rateBetween() only for other pairs
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features9.js:25 cashRows() push - round each row to the currency's own decimals (dinar: whole; dollar: cents) before anything is added
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features9.js:153 saving a wage payment - gross, deduction and net rounded to the currency's decimals instead of always two
- shared rules file: rCur(amount, decimals)

**Fix.** (1) Home loads each team project's rate and pair; the one-currency block converts each project with its own 'today's rate', so every viewer gets the same figure: owner, accountant and buyer all read Contract value ≈ $ 211,142.42 and 'Rates used: 1 USD = 1,315 IQD' with no 'approximate'. The built-in rate is used only when a project has no rate for that pair and is then marked 'approximate' as now. (2) Each cash-book row is rounded to what is shown, and tiles, Total row, running balance, Home and the Excel sheet add the rounded rows: 56,454,683 - 12,234,688 = 44,219,995 everywhere. New wage payments are saved as whole dinars.

**Considered and not chosen.** Only copy the rate in loadProjects (one line) and leave the conversion as it is: fixes the demo, but a person who records a newer rate in his own Price tracker again sees a different company total from his colleagues, because the newest rate wins.

**Proving test (browser).** `tests_mr/r7_money_agree.js`

**It asserts:** Home with the one-currency choice set to USD, as u_owner, u_acc (and u_buy before line 30 hides it): '.co-all' reads 'Contract value ≈ $ 211,142.42 ... Rates used: 1 USD = 1,315 IQD' and does not contain 'approximate'; with the owner's tracker given a newer personal rate of 1,320 in the test set-up, the owner still reads $ 211,142.42. With the team project's pair set to TRY + USD in the set-up, the Home card reads '₺ 273,152,287.24', not 'IQD'. Cash book as u_owner: number(Money received) - number(Money spent) === number(Profit so far) = 56,454,683 - 12,234,688 = 44,219,995; last running balance and Total row agree; exported sheet: Out total 12234688, Balance 44219995; Home tile Cash balance 'IQD 44,219,995'.

**Fails today because** Measured (probe1.json): accountant 'Contract value ≈ $ 211,948.31 ... 1 USD = 1,310 IQD (approximate)', owner '$ 211,142.42 ... 1,315'; TRY + USD team project shows 'IQD 273,152,287' on Home; cash balance shows 44,219,996 and the sheet 12234687.5 / 44219995.5.

**Old projects and stored data.** No stored record is rewritten. Old cash rows keep their fractions in storage; on screen and in Excel each is shown and added as rounded, so cash-book totals of existing projects can move by less than one dinar per fractional row (the demo's spent 12,234,687.5 becomes 12,234,688, balance 44,219,995.5 becomes 44,219,995) - they now equal the sum of the rows a person can see. The saved Home summary refreshes itself the next time the project is opened. Certificates, the bill, the tender and the client portal are not touched. Backups unchanged.

**Guide.** Home pictures taken as the accountant and buyer (one-currency box now shows 1,315 and $ 211,142.42 without 'approximate'); Cash book picture and Home tile where 44,219,996 appears (becomes 44,219,995).

**Risk and what to re-test.** Projects in other pairs: the per-project rate applies only when both the amount's currency and the chosen currency are that project's pair; anything else still goes through rateBetween - re-test a EUR + GBP project shown in USD. Two projects with different rates for the same pair now list both under 'Rates used'. Rounding: payroll sheet, payroll WhatsApp text and 'unpay' for a new whole-dinar payment; cash-book import; the daily summary's money line still adds raw amounts and can differ by one from the cash book on days with old fractional rows (state it; 3.3). Any test that asserts 44,219,996 must be updated.

**Why it fits 3.2.1.** Four small, separate edits with exact expected figures; no rebuild needed.

**Where the review was off.** The cause of the different totals is not only the personal Price tracker (features18.js:11): the Home list never receives the team project's rate at all, because a later copy of loadProjects replaced the one that carried it. The same omission drops the project's currency pair, so a team project in lira or euro is labelled 'IQD' / '$' on Home - a wrong-currency fault that is not in the two findings (shown with a TRY + USD project in probe1.json). 'Round to the nearest 250 for wages' is a new option, not a repair.

**Waits for 3.3.** Rounding wages to 250 or 1,000 dinars as a setting; one money type that carries its own rounding through every paper (certificates, daily summary, payroll total); a shared company rate book instead of personal trackers.

#### Line 30 — Home shows company money to people who may not see it

*Review ids: shell.SH-03 · Size M · Stop-gap*

**Designer's correction (after the check).** Decision 7 adds the project card: its total and per-m² figure are drawn only when the viewer holds "prices" for that project, read by the same `loadProjects` edit. Alert counts on Home stay as bare numbers until 3.3. The Buyer job holds "prices" (`features10.js`, `JOBS.buyer`), so a buyer keeps the tender price on each card; the owner is told.

**Designer's correction (third check).** On a card that cannot be read (a team project with no connection) the price is "—" for everyone, and the last-known copy `babyT_<key>` holds no money (decision 7): the "prices" permission comes from the member record, which cannot be read at that moment.

**Cause.** overviewHtml() (features9.js:245-266) builds the seven Home tiles and the per-project table straight from each project's saved summary (p.sum: contract, recv, spent, unpaid) and checks no permission; the only gate (features9.js:268) is 'may create projects'. Home cannot simply ask hasPerm(): a person's permissions are only worked out when a project is opened (resolveRole, features10.js:51-56), so on Home they are 'everything' after a fresh load or whatever the last opened project left. The summary itself sits in the shared team record that loadProjects() copies for every member (features3.js:648).

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features3.js:645-651 loadProjects() (the live copy; app.js:147 is an older dead copy) - for each team project not owned by the viewer read the members list once and keep the viewer's own permissions on the list entry (p.my); owner / own project = all; read failed = none
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features9.js:245-266 overviewHtml() - tiles and table columns per permission
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features21.js:190-197 'All projects in one currency' block - same rule for its four figures
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features17.js:101 Guarantees button - only when at least one project passes the rule guarAll() already uses (prices and (certs or cash))
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features14.js:33-40 daySummary0() - 'Money in / Money out' line needs cash, 'Unpaid certificates' line needs certs (today either permission shows both)
- new pure helper homeCan(perms, what) in the shared rules file (see shared)

**Fix.** One rule, per project: Money received, Money spent, Cash balance (tiles, table columns, one-currency figures) need 'cash'; Contract value and Unpaid certificates need 'certs'; Average progress, Needs attention, 'late' and the Daily summary button stay for every office member. A tile adds up only the projects where the viewer holds the permission; when no project qualifies the tile and its table column are not drawn at all (not drawn as zero); a project the viewer may not see money for shows a dash in a column others qualify for; when a tile covers only some projects a small line under it says so. What each of the seven roles then sees on Home: Project manager / owner - all seven tiles, as today. Accountant (prices, certs, cash) - all seven, as today. Buyer (prices, buy, plan, docs) - Average progress and Needs attention only; table = Project, Progress, Alerts; Daily summary button (it already shows him no money); no Guarantees button; no one-currency block; the project card keeps the tender price, which he also sees inside the project header. Site engineer, storekeeper, quality, safety - unchanged: they open the site link, their Home has only the site card and never had the overview (it needs an office project). Other jobs follow the same rule: cashier (cash, no certs) sees received / spent / balance but not contract value or unpaid certificates; engineering manager (certs, no cash) the reverse. WHAT THIS DOES AND DOES NOT PROTECT: it removes the figures from the screen, the printed/WhatsApp daily summary and the one-currency block. It does not stop the download: the summary with the money is still inside the shared team record every member's device fetches, and opening a project still loads the cash book for every office member (line 33 / engine.F3). A person with technical skill can still read it until 3.3.

**Considered and not chosen.** Remember the viewer's permissions in his own project-list entry each time he opens the project and read them on Home (no extra read on weak internet). Cost: stale until he opens the project again (a person whose cash access was removed keeps the tiles until then) and money must be hidden for a project he has never opened. Not recommended.

**Proving test (both).** `tests/rules_core.test.js (homeCan table for the 13 jobs) + tests_mr/r1_home_roles.js (browser, state s8)`

**It asserts:** Buyer u_buy on Home: tile labels are exactly Average progress and Needs attention; #main contains none of 277,652,287 / 56,454,683 / 12,234,688 / 44,219,99; table headers are Project, Progress, Alerts; no [data-act=guarAll]; no .co-all; .pc-total still 'IQD 273,152,287'. u_acc and u_owner: all seven tiles with 277,652,287 and 56,454,683. With the accountant's record changed in the test to cashier permissions: Money received present, Contract value and Unpaid certificates absent; changed to certs without cash: the reverse. u_eng: no .co section. Daily summary opened as buyer has no 'Money in' line; as certs-only member no 'Money in' line.

**Fails today because** probe2.json (my folder) shows the buyer's Home today with all seven tiles: CONTRACT VALUE IQD 277,652,287, MONEY RECEIVED IQD 56,454,683, MONEY SPENT IQD 12,234,688, CASH BALANCE IQD 44,219,996, plus the Guarantees button.

**Old projects and stored data.** Nothing stored changes; no repair. One extra small read (the members list) per team project when Home loads, the same read Daily summary and Guarantees already make. Totals are unchanged for owner and accountant. Site links, client portal, backups untouched. The shared summary record keeps its money fields (needed by owner/accountant) - that is the part left for 3.3.

**New text**

- from {0} of {1} projects

**Guide.** User guide: Home / Company overview pictures taken as the buyer (the role chapter 'what each person sees') - retake buyer Home; add one sentence that money tiles follow the cash and certificate permissions. Owner and accountant pictures unchanged.

**Risk and what to re-test.** A member whose record cannot be read (offline) loses the money tiles until the next load - safe side, but re-test Home offline with the poor-internet queue. People added before version 26 (old 'role' records) must be mapped by permsOf() exactly as inside the project. Re-test: Home for owner, accountant, buyer, a cashier and a certs-only member; own (non-team) projects still show everything; admin view; one-currency block; Daily summary print and WhatsApp text; Home in the four languages and on a phone (fewer columns).

**Why it fits 3.2.1.** Hiding the tiles, columns and buttons by permission is a contained change and removes what the owner saw; the real leak (the money is still downloaded) cannot be closed without the 3.3 engine work.

**Where the review was off.** The suggestion reads as if a permission check could be added in place; it cannot - on Home no permission is known, the member record has to be fetched first (hence M, as they estimated). I opened Daily summary and Guarantees as the buyer (the reviewer had not): both already filter per project by membership (features14.js:10-12, features17.js:81) - his Daily summary has no money line and his Guarantees list is empty, though it wrongly says 'No guarantees recorded yet' when two exist. Daily summary is looser than the tabs: certs alone shows money in/out and cash alone shows unpaid certificates.

**Waits for 3.3.** Stop sending the money to devices that may not see it: split the saved summary and the project loads by permission (line 33 / engine.F3). Resolve permissions once in a named place instead of per screen. Alert counts on Home still include money alerts as a bare number.

#### Line 18 — The site engineer's report list shows wage money as $ 0.00

*Review ids: site.site-06 · Size S · Cure*

**Cause.** reportCard() (features3.js:246) prints the wage cost of each worker line when isPriceRole() is true. In the site app that check is always true: permissions start as 'everything' (features10.js:44) and are only narrowed when an office project is opened, which never happens on the site link. Wages are not loaded there, so wageP() gives zero, and fmtPair() of zero falls back to the project's main currency, which with no project open is taken as USD (app.js:8) - hence '$ 0.00'.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features3.js:246 reportCard() - the Workers line

**Fix.** Print the money only when all three hold: the office view (not the site app: view is not 'worker'), the viewer sees prices, and the wage for that trade is known and not zero (the amount is not an empty pair). The engineer then reads 'Floor Tiling: 4 x 1 day(s)' with nothing after it; the owner still reads 'IQD 120,000' and 'IQD 90,000'; in the office a trade with no wage set shows no amount instead of a zero.

**Considered and not chosen.** Make hasPerm() answer from the site member's own record whenever the site app is open. That is the root, but it changes every permission check the site app passes through and needs the full site regression - 3.3.

**Proving test (browser).** `tests_mr/r2_eng_reports.js`

**It asserts:** u_eng on a phone, My reports: the Workers section text is 'Workers Floor Tiling: 4 × 1 day(s) Plaster & Render: 3 × 1 day(s)' and the whole page contains neither '$' nor '0.00'; same in Kurdish. u_owner, Site control > Daily reports: the same report still shows 'IQD 120,000' and 'IQD 90,000'. With the wage for Plaster & Render removed in the test set-up the owner's line ends after 'day(s)'.

**Fails today because** Today the engineer's section reads 'Floor Tiling: 4 × 1 day(s) $ 0.00 Plaster & Render: 3 × 1 day(s) $ 0.00' (probe2.json engWorkers).

**Old projects and stored data.** Display only. No stored data, totals, links or portal change.

**Guide.** Site app guide: 'My reports' picture for the engineer (retake; the '$ 0.00' disappears).

**Risk and what to re-test.** Very low. Re-test the office Daily reports card for owner and buyer, and a two-currency wage (IQD trade and USD trade in one report).

**Why it fits 3.2.1.** One condition on one line; no data involved.

**Where the review was off.** Not 'for anyone with the prices permission': the engineer does not have it. The line appears because the site app never narrows permissions at all, so every permission check answers yes there. I checked the other 16 uses of the same check; this is the only one that prints money on a site screen (the others are guarded or run only inside an office project).

**Waits for 3.3.** Real permissions inside the site app (named place for 'who may see what'), so no screen depends on a default of 'everything'.

#### Line 26 — Schedule header says On plan above a row that says Late; five words for late

*Review ids: money.M11 · Size S · Cure*

**Designer's correction (after the check).** Decision 10 names the visible change: 5 to 15 points behind with no late trade becomes green "On plan".

**Cause.** The Schedule header (features2.js:304) judges the whole project by the plain difference done minus planned with fixed bands (within 5 points = 'On plan' in green, then prints the difference after it), while each trade row (features2.js:291), the bell (features4.js:263) and Home (features9.js:253, 264) call a thing late when it is more than 15 points behind. Early in a job the value-weighted project figure is small, so one trade can be 30 points behind (12% done, 42% planned) while the project is 3 points behind and the header says 'On plan -3%'. The same state is worded four ways in code: 'Behind plan', 'Behind', 'Behind schedule', 'behind schedule'; tasks past their end date say 'Late' / 'Task overdue'.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features2.js:304 the header chip
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features2.js:316 the row word 'Behind'
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features4.js:263 and 266-267 bell wording
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features9.js:253, 261, 264 Home rule and wording
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/features2.js:291 trade rule - calls the shared function, same 15 points
- shared rules file: schedState(done, planned, lateTrades)

**Fix.** One rule in one function, used by the header, the rows, the bell and Home: late = more than 15 points behind plan (the rule three of the four places already use). The header takes the worst of its parts: red 'Late' when the project is more than 15 points behind; amber '1 trade late' / 'N trades late' when any row is late; green 'On plan' or 'Ahead of plan' only when no row is late. The signed figure after the word is dropped (done % is in the ring and 'Planned by today: 5%' stays beside it). One word for work: 'Late' on the row, in the bell ('Late: Floor Tiling - 12% done · 42% planned by today'), on Home ('1 late'), and for tasks ('Late task'); 'Overdue' stays for money only (supplier invoices). On the demo the header then reads '1 trade late' in amber above a row that says 'Late'.

**Considered and not chosen.** Judge by ratio (done below 80% of planned = late) as the reviewer suggests. It flags early slippage sooner, but a trade that started yesterday with nothing recorded is 'Late' on day one, so the bell fills with noise, and it changes which trades are flagged in every existing project. See owner question.

**Proving test (both).** `tests/rules_core.test.js + tests_mr/r8_schedule_words.js (the browser test sets the project start and two trades' dates relative to today in its set-up, because the header changes with the calendar)`

**It asserts:** Unit: schedState(2,5,1) -> amber, '1 trade late'; schedState(2,5,0) -> green 'On plan'; schedState(10,30,0) -> red 'Late'; schedState(12,5,0) -> green 'Ahead of plan'. Browser, one trade at 12% done / 42% planned and the project 3 points behind: header chip is not green and reads '1 trade late', contains no '-3%'; that row's chip reads 'Late'; bell contains 'Late: Floor Tiling' and '12% done · 42% planned by today'; the words 'Behind', 'Behind plan', 'Behind schedule' appear nowhere on Schedule, Home or the bell in English or Turkish.

**Fails today because** Reviewer's capture on 3 Dec: 'Planned by today: 5% · On plan -3%' in green above a row marked 'Behind'; my run on 6 Dec: 'Planned by today: 8% · Behind plan -6%' (amber) above 'Floor Tiling | Behind' (probe2.json) - four different wordings on screen.

**Old projects and stored data.** Nothing stored changes; trades flagged late are exactly the same trades as today (same 15-point rule), so bell counts and the Home 'Needs attention' number do not move. Only the header's colour/word and the wording change. The client portal does not show this status.

**New text**

- Late (replaces 'Behind plan' in the header and 'Behind' on the row; translation exists)
- 1 trade late
- {0} trades late
- Late: {trade} (bell title, replaces 'Behind schedule: {trade}')
- late (Home, replaces 'behind schedule'; translation exists)
- Late task (bell, replaces 'Task overdue')
- More late tasks (bell, replaces 'More overdue tasks')
- Removed: Behind plan, Behind, Behind schedule, behind schedule, Task overdue, More overdue tasks

**Guide.** Schedule & status picture (header chip), the bell/alerts picture, and Home where 'behind schedule' is shown; the sentence in the schedule chapter that explains On plan / Behind.

**Risk and what to re-test.** A project 5 to 15 points behind with no single trade over 15 used to show amber 'Behind plan' and will now show green 'On plan' - consistent with its rows, but the owner should know (owner question on the threshold). Tests and guide texts quoting the old words. Re-test Home sorting and the daily summary line 'late'.

**Why it fits 3.2.1.** One small pure function and a handful of word changes; no data, and the set of late trades does not change.

**Where the review was off.** The header text depends on the day it is read: 'On plan -3%' on 3 December, 'Behind plan -6%' in amber on 6 December - the contradiction is real but any test must fix the dates. 'Five words' holds in English and Turkish only: the Arabic and Kurdish dictionaries already use one word (متأخر / دواکەوتوو) for Behind, Late and behind schedule. The 'Late - 12%' in Tasks is a different thing judged by a different rule (a site task past its end date), not a second opinion on the same trade.

**Waits for 3.3.** A real programme status (critical path, forecast finish), status by ratio or by days late, and the same status shown to the client in the portal.

#### Line 16 — "Detect from name" gives rooms the wrong type

*Review ids: office.F4 · Size M · Cure*

**Designer's correction (after the check).** (1) Decisions 26 to 28 and section 11 replace the test order and the word lists given below: the name is folded; a joining word is honoured; pair rows come first; the general living words come after the dining words and are stopped by a stop word; "guest room" is its own last row (the owner's answer to question 5; written here for Living room). The reference is `design321/final/roomrule.js`. (2) The unit test is the 262-row table in `design321/final/roomtable.js`. It holds the table below with two rows changed on purpose: 'Guest room' -> living (by his answer) and 'Maid room' -> bedroom. Tried on the second check's 215 further names: 213 right, where the rule below with decision 26 alone gave 110; on the third check's 215 names: 213 right (decision 27 says how to read that figure). Known misreadings, left for 3.3: 'Bathroom lobby' and 'WC lobby' (read as bathroom), 'Retail store' (store), 'Terrace kitchen' (balcony), 'Study hall' (living room), 'BR-2' (no type). (3) The word lists are printed in section 11 and shown to the owner to read (Arabic and Kurdish in his summary, the new words marked). Build with them as they stand and correct any word he changes. (4) Today's rule knows four Arabic words (غرفة نوم, مطبخ, حمام, درج; `catalog.js:535-551`) and no Kurdish or Turkish ones. (5) The app says which type it chose when a room is added, but nobody is told when a word is missing: the room simply gets no type.

**Designer's correction (third check).** (1) The rule is version 3 (decision 27; section 11). The fold also reads ھ as ه, ؤ as و and two و as one; "with" words end the reading while "and" words and signs do not; a Turkish word ending in -li or -lu is dropped when its stem is a room word; some Arabic and Kurdish words must begin a word; some rows have "not" words. (2) "Check type" can be dismissed: keeping the type stores `typeOk` on the room (decision 9). So the sentence below, "The mark is worked out on screen and stores nothing", no longer holds, and "rooms the old rule typed wrongly" should read "rooms whose stored type is the one the 3.2 rule gave and whose name the new rule reads differently": that is the condition of the Fix below, it stays, and decision 9 names the two kinds of room it marks (a wrong word; a name the old rule could not read, left as "Other"). The 3.2 rule is kept in the app for this comparison. New text: "Change type", "Keep type". (3) What the answer to question 5 does to existing guest rooms and maid's rooms: decision 28. (4) The Risk note below, "word edges cannot be tested for these scripts in this engine", is about the engine's own word-edge test only. The rule makes its own test for the words marked "must begin a word": the word must follow the start of the name, a space, a bracket, a dash or a slash, and ال may stand before it.

**Cause.** guessRoomType() (catalog.js:548-551) tests the name against the room types in list order and takes the first hit; Bedroom is first with the fragments bed|master|guest, so 'Guest WC' and 'Master bathroom' never reach Bathroom. The fragments match anywhere inside a word: 'din' in buil-din-g, lan-din-g, rea-din-g; 'liv' in de-liv-ery; 'off' in c-off-ee. Only four Arabic words exist, no Kurdish or Turkish. Nine places call it (add room, new-project wizard, tracing, AI review, CAD/IFC import, electrical points) and the type decides which typical items are filled.

**Where (live code)**

- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/catalog.js:535-551 - guessRoomType() calls the new rule; ROOM_TYPES keeps its order (it is also the order of the drop-down)
- shared rules file: roomTypeOf(name) - an explicit test order (bathroom, kitchen, stair, balcony, corridor, store, living, dining, office, bedroom), Latin words must begin a word, plus Arabic, Kurdish and Turkish words per type
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/actions.js:128-135 addRoomDialog() - after adding with 'Detect from name', a short message naming the detected type
- /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/app.js:513-520 rooms table (Type column) - a small 'Check type' mark on rooms the old rule typed wrongly (see owner question)

**Fix.** New rule, tried on 69 names (design321/c-roles/rt.js): all names that were right stay right (Living room, Kitchen, Master bedroom, Bedroom 2, Bathroom, Corridor, Guest room, Living / Dining...); Guest WC, Guest toilet, Guest bathroom, Master bathroom become Bathroom / WC; Building entrance becomes Corridor / Lobby; Stair landing becomes Staircase; Landing, Reading room, Delivery room, Coffee corner become Other instead of a wrong type; Banyo, Mutfak, Yatak odası, Salon, Balkon, حمام, مطبخ, صالة, ممر, ژووری نوستن, چێشتخانە, حەمام, ڕاڕەو, باڵکۆن and the like get their type. After 'Add room' with detection the person sees 'Room type detected: Bathroom / WC'. Existing rooms are not changed; those whose stored type is what the old rule gave and the new rule contradicts get a 'Check type' mark in the rooms table, so the person corrects the type and refills the items himself.

**Considered and not chosen.** Rule only, no mark on existing rooms: smallest, but every bill already built with a wrongly typed room (the demo's Guest WC: 19 bedroom items, x8) stays wrong and nobody is told.

**Proving test (both).** `tests/rules_core.test.js + tests_mr/r6_room_type.js`

**It asserts:** Unit, exact table: 'Guest WC'->bathroom, 'Guest toilet'->bathroom, 'Master bathroom'->bathroom, 'Building entrance'->corridor, 'Stair landing'->stair, 'Landing'->other, 'Master bedroom'->bedroom, 'Guest room'->bedroom, 'Living / Dining'->living, 'Dining room'->dining, 'Banyo'->bathroom, 'Mutfak'->kitchen, 'Yatak odası'->bedroom, 'صالة'->living, 'ژووری نوستن'->bedroom, 'چێشتخانە'->kitchen, 'حەمام'->bathroom; and the eight demo names keep their type except Guest WC. Browser: Add room 'Guest WC', detect, fill typical items -> the room's type is Bathroom / WC, its items include a WC and wall waterproofing and no 'Split AC unit' or 'Built-in wardrobe'; the message 'Room type detected: Bathroom / WC' appears; the demo's existing Guest WC row carries 'Check type'.

**Fails today because** Today's rule gives Guest WC, Guest toilet, Guest bathroom, Master bathroom -> bedroom; Building entrance, Stair landing, Landing, Reading room -> dining; all Turkish, Kurdish and most Arabic names -> other (rt.js output, 41 of 69 names differ).

**Old projects and stored data.** Stored rooms, their types, items and totals are NOT changed - every existing project, version, backup, tender and client portal gives exactly the same totals as before. Only rooms added or imported from now on are typed by the new rule. No automatic repair: an automatic change of type would swap items in bills that may already be with a client. The 'Check type' mark is worked out on screen and stores nothing.

**New text**

- Room type detected: {0}
- Check type
- The name suggests {0}. Change the type or keep it.

**Guide.** Building & rooms: the rooms table picture (demo row 'Guest WC' gains the mark) and the Add room step text (one sentence on the message). Demo data is deliberately left as it is, so no total quoted in the guides changes.

**Risk and what to re-test.** A name that used to hit by accident now lands in Other (for example 'Landing'): the person gets no typical items and must choose - acceptable and visible through the new message. The Arabic, Kurdish and Turkish word lists must be read once by native speakers; a wrong word there mistypes rooms silently. Arabic and Kurdish words are matched anywhere in the name (word edges cannot be tested for these scripts in this engine), so they must be distinctive. Re-test all nine callers: add room, wizard, tracing, AI review, CAD import, IFC import (the type column in the import window), electrical estimate.

**Why it fits 3.2.1.** The rule is one small pure function with a table test; M rather than S because of the three word lists and the mark on existing rooms.

**Where the review was off.** 'No new words' is wrong twice: the fix needs detection word lists in three languages (to be checked by native speakers) and, to make the result visible, two or three new texts. 'Show the detected type as soon as the name is typed' needs a live field in the generic form window, which that window cannot do today; a message after adding is the small equivalent. And correcting the rule does not correct existing bills, the demo included - the finding's suggestion to 'fix the demo project' would change totals quoted in the guides, so I leave the demo and mark the row.

**Waits for 3.3.** Live preview of the detected type inside the Add room window; a guided 'retype and refill' for existing rooms; fixing the demo project when all guide pictures are retaken for the new look.


### Part D — Plan and Revit

#### Line 35 — Turning a 3.1 plan into walls merges rooms and changes their sizes

*Review ids: geometry.G1 · Size M · Cure*

**Designer's correction (after the check).** The repair of plans 3.2 already converted is `wlRepair` (decision 14). It runs the first time the plan is drawn in Edit mode, whatever led there. The `ACT.plEdit` wrapper is at `features30.js:75` where this section says 73. The message "The walls of this plan were repaired. …" in the list below is replaced by the one repair message of section 11. Not repaired, and said to the owner: a wall 3.2 left slanted, and merged rooms whose walls were moved after the damage. One small leftover stays for 3.3 (point 2 under Risk): where rooms stand 10 or 15 cm apart a room can come out up to 0.025 m² (0.4 %) different, without a warning.

**Designer's correction (third check).** Decision 17 as corrected. A floor's conversion is all or nothing: it is first worked out without writing for the floor's own rooms and for every apartment on it that is not walls yet; if any is refused, nothing is written and the message names the rooms and the apartment ("These rooms in {apartment} could not be turned into walls without changing their size: {room names}. Nothing on this floor was changed."). Pressing Edit on a floor that is already walls converts the apartments on it that are not. `w_g1_convert` gains: a floor with one good and one bad apartment, press Edit on the floor: nothing is written and the message names the bad apartment's rooms; and Edit on a walled plan with no damage: the rooms' lists are byte-identical, nothing is written, no message (decision 14).

**Cause.** wcFromRooms puts a wall between two rooms on the middle of the gap and an outside wall half an outside-thickness outside each free edge. When the gap equals the outside thickness (20 cm by default) both land on the same line; the corner rule then stretches the shared wall 10 cm over the outside piece (and two rooms' outside pieces can overlap 5 cm by construction when their facing overlap is under the 0.05 m 'shared' limit). wcGraph then has two edges between the same joints, wcFaces cannot separate the rooms, and they come back as one space. wlConvert saves these walls anyway (it only shows a toast), and the first wlWrite then stores the merged outline, area and perimeter in every room of that space.

**Where (live code)**

- boq/walls_core.js: wcFromRooms, just before 'const healed=' (line ~234): new clean-up pass
- boq/walls_core.js: new pure function wcTidyLines(walls), exported
- boq/walls_core.js: wcFromRooms openings loop (lines ~235-241): take the wall that holds the opening's point after the clean-up
- boq/features30.js: wlConvert (lines 49-58): do not save when res.bad is not empty
- boq/features30.js: wlRoomResults (lines 30-32): two room points in one space = not measured
- boq/features30.js: ACT.plEdit wrapper (line 73): one-time repair of plans already converted by 3.2
- boq/tests/walls_core.test.js

**Fix.** 1) Add wcTidyLines: walls on one line never lie on top of each other; a piece wholly inside another is dropped, otherwise the thinner (or later) one is cut back to where the other ends. Same thickness on the same centre line, so the wall bodies and every room face stay exactly where they were. Call it once at the end of wcFromRooms, before the openings are placed, and place each opening on the wall that holds its point. 2) wlConvert becomes all-or-nothing: if res.bad is not empty nothing is written, the plan stays a 3.1 plan (the 3.1 editor still opens) and a message names the rooms. 3) Safety net for every cause of merging: in wlRoomResults, when two or more room points fall in the same closed space, those rooms are returned as not enclosed, so wlWrite never overwrites their polygon, area or perimeter; they keep their last shape and show the existing warning mark. 4) Plans already converted by 3.2: on pressing Edit, if tidying the saved walls gives every room its own space again, save the tidied walls and say so (see owner question). I tried 1) on a private copy (design321/d-plan/wc_fix.js): two rooms 3x4 and 3x3, 20 cm apart: 12/9 (today 20.98/20.98); classic T: 18.6/9/9 (today 36.56 x3); 600 random layouts: wrong rooms at 20 cm gap 137 of 138 -> 0; the 461 layouts that were right today come out byte-for-byte identical; the 30 existing wall tests pass. The person sees: Edit on such a plan now shows the same rooms with the same sizes, walls drawn once.

**Considered and not chosen.** Reviewer's way: where an outside piece has the same offset as the shared wall beside it, do not make it and let the shared wall run through. Fewer wall pieces, but it rewrites the piece bookkeeping (shared pieces are created per room pair before the edge pieces) and does not cover the second overlap case (two outside pieces of different rooms on one line). I also tried a guard only in the corner rule: 27 of 138 layouts stayed wrong, so it is not enough.

**Proving test (both).** `boq/tests/walls_core.test.js (new cases) + tests_mr/w_g1_convert.js (new browser script)`

**It asserts:** Unit: wcFromRooms([A 3x4 at 0,0; B 3x3 at 3.2,0], outside 0.2) -> bad=[], room at A's point 12.0 m2 / perimeter 14, at B's point 9.0 / 12; classic T (A 3x6.2, B 3x3 at 3.2,0, C 3x3 at 3.2,3.2) -> 18.6, 9, 9 and no two non-connector walls overlap on one line by more than 0.1 mm; same with 10 cm gap and 10 cm outside walls; the reviewer's 600 seeded layouts: every room within 1e-6... (20 cm gap) and results for gaps 0.25 unchanged; wcTotals 'all' = 23.0 for the two-room case. wcTidyLines([w1 -0.1..3.1, w2 3.1..6.3, w5 3..3.2 on x=3.1]) -> w1 and w2 only. Browser: living room 24.75, kitchen 12.8 (20 cm beside), master bedroom 18 (20 cm above the kitchen): press Edit, move one wall 10 cm, reload -> the three room records are still three different outlines, kitchen 12.8 and master 18 unchanged, no room marked open, no toast. Second browser case: a plan saved by 3.2 with the overlapping walls -> after Edit a wall move does not write 57.04 into any room.

**Fails today because** Unit: today bad=[A,B] with 20.98/20.98 and 36.56 x3; three pieces overlap on x=3.10. Browser: today all three rooms are saved as 57.04 m2 after one move.

**Old projects and stored data.** Conversion only runs on plans that are not walls yet, so no saved wall plan is touched by the core change; layouts that convert correctly today give identical walls (checked on 461 layouts). Plans already converted by 3.2 with 20 cm gaps hold overlapping walls: with the safety net their rooms stop being re-measured as one space (no size changes by itself); the one-time repair on Edit puts rooms that were already saved merged back to their true sizes, which lowers a bill that was counting floors three times, so it must be announced (owner question). Backups, team copies and site links carry plan.wl as saved; the repair only runs for a person who may edit. The 3.1 measure of walls for the two-room case is outside 20 / inside 3; after conversion it is 19.9 / 3.1 (total 23.0 the same): 10 cm moves between 'outside' and 'inside' at the T, as it already does today for every converted T.

**New text**

- These rooms could not be turned into walls without changing their size: {room names}. The plan was left as it is.
- These rooms are in one space on the plan, so their sizes were not changed: {room names}. Put a wall between them or join them.
- The walls of this plan were repaired. These rooms have their own space again: {room names}.

**Guide.** Plan chapter, 'Edit: the plan turns into walls' (text only: the message when a plan cannot be converted). No picture changes.

**Risk and what to re-test.** A clean-up that cuts walls could detach an opening or a saved dimension that pointed at a dropped piece (handled by placing openings by point; conversion has no dimensions yet). A plan that used to convert with a wrong result now either converts right or is refused: check the refusal leaves the 3.1 editor usable for apartments and for floors with apartments (mixed state is already supported by wlCtx). The safety net changes what 'enclosed' means for wlWrite, plItems and 3D: re-test delete-wall-and-join (it must still join), Room tool, import from Revit (26 rooms, none flagged), and tests_mr/w*.js, p1-p8.

**Why it fits 3.2.1.** The cause is one overlap in a pure function with unit tests; the candidate change is about 15 lines, leaves every correctly converted layout byte-identical and passes the existing tests.

**Where the review was off.** The counts are right (137 of 138). Two things the findings do not say: (1) stretching at the corner is not the only source: two rooms' outside pieces can overlap on one line by construction, so a fix only in the corner rule leaves 27 of 138 layouts wrong; a general 'no overlap on one line' pass is needed. (2) The same fuzz shows rooms a few cm2 wrong at 10 and 15 cm gaps too (66 and 80 rooms, at most 0.025 m2 / 0.43 %, under the 0.5 % warning limit, from the zero-thick connector notches). That is a separate, much smaller fault; this fix does not change it. The toast text is, as the reviewer says, untrue today; with the safety net it would become true, but it is replaced by a message that names the rooms.

**Waits for 3.3.** The few-cm2 notches at 10/15 cm gaps; the same overlap weakness when a wall is drawn on top of a wall (G2: wcTidyLines is ready to be reused there); merging in-line pieces into one wall after conversion; a visible 'repair plan' tool.

#### Line 38 — Moving a wall slants its neighbour or opens the next room

*Review ids: geometry.G4 · Size M · Cure*

**Cause.** attachedEnds (walls_core.js:91) lists every wall end that lies on the moved wall, including the end of a wall that is in line with it and only touches it end to end. wcMoveWall (line 99) then shifts that one end sideways with the moved wall while the other end stays, so the wall becomes slanted and the room beside it a trapezoid; the cross wall at that joint is also re-cut to the moved wall. After conversion every row of rooms has outside walls in line meeting end to end, so this is the normal first edit.

**Where (live code)**

- boq/walls_core.js: wcMoveWall (lines 92-101), the 'att.forEach' line 99
- boq/walls_core.js: wcMoveWall return: drop walls the move shrank to nothing
- boq/tests/walls_core.test.js

**Fix.** In wcMoveWall: a wall in line with the moved wall that touches it end to end is never shifted. Its joint must stay closed, so at such a joint: (a) if the moved wall's new end lies on a wall that stays, the other walls ending at the joint stay as they are; (b) else the cross wall ending at the joint grows to the moved wall's new end (it may grow, never shrink away from the joint); (c) else (a plain split, nothing across) a short wall of the moved wall's thickness is added from the old joint to the new end. Walls that a move shrinks to zero length are removed. When the moved wall has no in-line neighbour the code path is the old one, result identical. Tried on a private copy: '+' joint, moving 'up' 0.5 m: 'dn' stays [[4,0],[4,3]], the two rooms not touched stay 10.9725 (today 11.69/10.25); two converted rooms in a row (gaps 0.1, 0.2, 0.25), A's south wall 0.5 m out or in: A 10.5 or 7.5, B stays 9.0 / 12 (today B 9.76 or 8.23 with a slanted wall); split then move 1 m: both halves straight plus one 1 m joining wall, room 24.84; the reviewer's 2,000 random moves: slanted 8 -> 0, rooms lost 5 -> 0; 30 existing tests pass. The person sees: the neighbour's wall and room do not change when one wall is dragged.

**Considered and not chosen.** Only stop shifting the in-line wall (one line). Cheaper, but when the wall is moved inward the cross wall is still cut back to the moved wall and the neighbour's end is left loose: the neighbouring room opens and (G6) its walls drop out of the bill. Not recommended.

**Proving test (both).** `boq/tests/walls_core.test.js (new cases) + tests_mr/w_g4_move.js (new browser script)`

**It asserts:** Unit: box 8x6 with through wall h at y=3 and partitions up (4,3)-(4,6), dn (4,0)-(4,3): wcMoveWall(ws,'up',0.5) -> dn is [[4,0],[4,3]], no wall with both dx and dy non-zero, areas [10.9725,10.9725,9.5475,12.3975]; same with four separate arms, both directions, and no overlap on the line y=3. wcFromRooms([A 3x3, B 3x3 at 3.1,0]) then move A's south wall 0.5 m out and 0.5 m in -> B's room 9.0 / 12.0 both times, A 10.5 / 7.5, wall count unchanged. wcSplit(box 6x4,'s',3) then move 's' 1 m -> no slanted wall, one extra wall [3,0]-[3,-1] t 0.2, one room of 24.84; moving back -> no zero-length wall left, room 22.04. A partition with no in-line neighbour: result deep-equal to today's. Browser: converted living room + kitchen side by side 10 cm apart, drag the living room's south wall 0.5 m out, reload -> kitchen record still 12.8 m2 and its polygon has only right angles.

**Fails today because** Today dn becomes [[4,0],[4.5,3]], B becomes 9.7581 (app: kitchen saved as 13.81 instead of 12.8), split-then-move gives s~1 [[3,-1],[6,0]], and moving back leaves a zero-length wall.

**Old projects and stored data.** No saved data is changed by the fix; it only changes what a future wall move writes. Plans that already hold a slanted wall keep it (it can be deleted and redrawn; the rooms beside it keep their saved sizes until then). No totals change by themselves. A move at a plain split now adds one short wall to plan.wl: older app versions and the site copy read it as an ordinary wall.

**Guide.** none (the help line 'Drag a wall to move it — the rooms on both sides follow' stays true).

**Risk and what to re-test.** wcMoveWall is used by drag, by typing a temporary dimension and by typing a saved dimension: re-test all three. The added joining wall after a split is a new wall id: check Undo takes the whole move back, and that the joining wall is classed outside/inside correctly in the bill. Floors with apartment copies: copies' walls are not moved by this function (moveblock), unchanged.

**Why it fits 3.2.1.** Contained in one pure function with unit tests; identical results whenever no in-line wall touches the moved wall; proven on the reviewers' own cases and fuzz.

**Where the review was off.** The cause and numbers are right. The suggestion ('never shift the end; add a short wall if no through wall') is incomplete: the cross wall at the joint must also be kept from being pulled away, otherwise moving inward opens the neighbour's room. Also not in the finding: today's code can leave zero-length walls (seen after moving a split half back), and a zero-length wall is treated as parallel to, and touching, everything; they must be removed.

**Waits for 3.3.** A tool to straighten an already slanted wall; merging the joining wall away into one wall when halves are lined up again; limits on how far a wall may be moved (G11).

#### Line 39 — Doors and windows fall off their walls after a split, a move or picking up a room

*Review ids: geometry.G5, revit.REV-06, revit.REV-10 · Size M · Cure*

**Designer's correction (after the check).** The one-time repair below is part (b) of `wlRepair` (decision 14); the `ACT.plEdit` wrapper is at `features30.js:75`, not 73. The repair itself speaks through the one repair message of section 11. The text "{n} doors or windows were put back on their walls. The bill counts them again." in the list below stays in the app as the second message of the net (decision 14), and the other two texts stay.

**Designer's correction (third check).** (1) Decision 35: which openings travel with a picked-up room is read from the plan before the move (the list rule on the old walls), not from `plan.op[].owner`; `wlMoveRoom` passes those openings with the final delta. `w_g5_openings` gains the two cases named there. (2) The net counts doors and windows that had come off their wall and are put back at a wall save, and says so with the text "{n} doors or windows were put back on their walls. The bill counts them again." (decision 14). That text therefore stays in the app; only the repair itself speaks through the one repair message. `w_g5_openings` gains: on the project saved by 3.2 with o3 beyond its wall, press Edit (the repair message), take the repair back with Undo, then move any wall: the net's message with 1, and the list is back to door, window, window.

**Cause.** An opening is stored as a wall id plus metres from that wall's start (plan.op: wall, s). wcSplit, wcMoveWall, wcMoveRoom and wcHeal change wall ids, start points and lengths, but wlSaveWalls (features30.js:109) passes the old openings on unchanged and only drops those whose wall id vanished. So after Split the far openings sit beyond the end of the shortened wall (wlOpRooms finds no room edge there: out of the bill, no hole in 3D, still drawn), and when a wall's start point moves every opening on it slides.

**Where (live code)**

- boq/walls_core.js: new pure function wcCarryOpenings(oldWalls,newWalls,openings,opts), exported
- boq/features30.js: wlSaveWalls (line 109): call it with the walls as saved before the change
- boq/features30.js: wlMoveRoom (lines 111-113): pass the room id and the final delta so the room's own openings travel with it
- boq/features30.js: wlSplitAt (line 119): refuse a cut inside an opening
- boq/features30.js: ACT.plEdit wrapper (line 73): one-time re-homing of openings saved off their wall
- boq/tests/walls_core.test.js

**Fix.** One helper, as the second reviewer says, with two additions. wcCarryOpenings takes each opening's point on the plan from the old walls (start + direction x s), then: if its own wall still exists and is still parallel, the point is dropped onto that wall's new line (so an opening moves sideways with its own wall and keeps its place when the wall is only stretched); if that place is no longer on that wall, the wall on the same line that holds the point gets it (new id, new s); if none holds it, it is returned in a 'lost' list. wlSaveWalls reads the old walls with wlOf(scope) before writing, runs the helper, saves the result and shows one message when something was lost (Undo brings it back). Additions: (1) room pick-up: openings owned by the picked-up room are first shifted by the room's delta, so they travel with it; the others stay where they are on the neighbour's piece. (2) Split: a cut inside a door or window (|s - cut| < width/2) is refused with a message. One-time repair: when Edit is pressed, any saved opening with s beyond its wall's length is re-homed the same way (after a Split the far piece is still on the same line, so the point is exact), saved, and the rooms' lists are synced so the bill counts it again. Afterwards: Split keeps every door and window in the room's list; a wall move no longer slides the neighbour's windows.

**Considered and not chosen.** REV-06's small fix only in wlSplitAt (re-point openings beyond the cut; size S) plus REV-10's shift in wcMoveWall: two separate patches, and room pick-up and wall-heal shifts stay broken. The single helper costs about the same and covers every caller of wlSaveWalls.

**Proving test (both).** `boq/tests/walls_core.test.js (new cases from audit33/geometry/g13_openings.js) + tests_mr/w_g5_openings.js (new browser script)`

**It asserts:** Unit (8x4 house, one south wall 's', windows at x=2 and x=6): after wcSplit(s,4) + wcCarryOpenings the window at x=6 is on 's~1' with s=2 and its plan point is still [6,0]; after moving the west wall 1 m both windows' plan points are still [2,0] and [6,0]; after picking the left room up by [0,3] its own window is at [2,3] on its wall and the neighbour's window is still at [6,0]; a split at x=6 (inside the window) is reported as blocked; an opening whose wall is deleted is in 'lost'. Browser: demo apartment, Split w1 (3.40 m) at 1.50 m with the door at 2.35 m -> rooms' lists still count doors 7 / windows 7 (reviewer: 6/7 today), door now on the far piece at s=0.85; move the living/kitchen wall 0.5 m -> window o5 on w7 still at [7.6,-0.1]; a project saved by 3.2 with o3 at s=3.77 on a 2.85 m wall: press Edit -> list back to door,window,window and the toast is shown.

**Fails today because** Today the window at x=6 stays on 's' at 6 m of a 4 m wall; the bill goes 7/7 -> 6/7 (or 7/5); o5 moves to [8.1,-0.1]; nothing re-homes saved openings.

**Old projects and stored data.** plan.op keeps its shape (wall, s): older versions, backups, team data and the site copy read it as before. Openings lost by a 3.2 Split are recovered exactly on the next Edit of that plan (their point is still on the line of the far piece), which raises that room's door/window count and deductions back to what they were before the Split; until someone who may edit presses Edit, the saved lists stay as 3.2 left them. Windows that 3.2 slid along a wall (REV-10) are at a valid place and cannot be told apart from intended ones: not repaired. No other totals change.

**New text**

- A door or window is in the way. Cut the wall beside it.
- {n} doors or windows no longer sat on a wall and were removed. Use Undo to bring them back.
- {n} doors or windows were put back on their walls. The bill counts them again.

**Guide.** Plan chapter, 'Split' paragraph (one sentence: a wall cannot be cut through a door or window). No picture changes.

**Risk and what to re-test.** The helper runs on every wall save: a mistake would move openings everywhere. It must leave openings untouched when the walls did not change (assert deep-equal for thickness change and add-wall far from any opening). Floors: apartment copies' openings (ids with '#') must be skipped. Re-test door/window drag along a wall, Size, Delete, 3D holes (count before = after), import from Revit (47 openings unchanged), delete wall (its openings still go with it).

**Why it fits 3.2.1.** One pure helper with unit tests called at the single place walls are saved; no data format change; the repair is exact for the Split case.

**Where the review was off.** The second reviewer's 'one helper in wlSaveWalls covers all three' is right in substance, with three corrections: wlSaveWalls is not handed the old walls (it can read them from wlOf before writing); room pick-up also needs the room id and the final (snapped) delta, otherwise the room's own windows stay behind; and a cut through an opening needs its own rule. REV-06's effort S covers Split only. REV-10 is correctly limited to walls whose start point moves.

**Waits for 3.3.** Openings stored by plan point instead of wall + distance; a warning colour for openings that hang over a wall end; splitting a wall through an opening by moving the opening automatically.

#### Line 46 — Imported doors and windows in walls that bound no room are missing from the bill

*Review ids: revit.REV-05 · Size S · Cure*

**Designer's correction (after the check).** Decision 14 covers projects imported with 3.2, which this section left to "the next save". The rooms' lists are rebuilt after every save that passes the `wlWrite` wrapper (`features30.js:239`), so the new rule would otherwise add openings to the bill silently. So: `wlRepair` part (c) rebuilds the lists the first time the plan is drawn in Edit mode, inside the one repair message (section 11); and the net in the wrapper shows "{n} doors or windows that belonged to no room were added to their rooms. The bill counts them now.", where n counts the doors and windows that the 3.2 rule had left out and this save adds: on the plan as it is stored before the save they get a room only through the fall-back by point, they are in no room's list as that room's own (an entry with their `wl` id and without side "other"), and after the save they are in one (decision 14; tried on 13 saves in `design321/final/net_sim2.js`). Whatever else enters or leaves a list at a save follows from the edit itself and shows nothing, as in 3.2: a door added to a shared wall, two rooms joined, a room opened and closed again. The rule is not tied to Revit: a hand-drawn plan with a door in a wall that bounds no room changes the same way. The wall finish of a room that receives such an opening goes down by its area, unless the same room lies on both sides of its wall (decision 34). Added to `w_rev05_import.js`. The fixture is the sample house as 3.2 imported it, with floor L1 duplicated and the lists as 3.2 saved them (22 / 20 on each of the two floors); each run below starts from a fresh copy of it. Run 1: press Edit on L1: message, 24 / 23; Undo: 22 / 20. Run 2: press Edit on L1: message; choose the copy of L1 in the tree while Edit is on: message before any other save; then add a door to a wall between two rooms: no message; join two rooms that each have a door or a window: no message; delete an outside wall of a room and draw it again: no message. Run 3: select the copy of L1 and press Edit: message; leave Edit on, go Home and open the project again (the first floor, L1, is shown now, and it has not been drawn in Edit in this page load): the message appears before any save. Run 4, the net by itself: after the plan has been checked in this page load, put the rooms' lists back as 3.2 saved them (22 / 20) and add a window: the message with 5, lists 24 / 24; the save after that: no message. Found while proving this, and left for 3.3 (section 2, non-goals): a room made with the Room tool gets the doors and windows of its walls only at the next save of that plan.

**Designer's correction (third check).** (1) Decision 34 settles the deduction: counted and not deducted when the same room lies on both sides of the opening's wall; counted and deducted when the room is on one side only. It closes "To verify while building…" in the Fix below and the last sentence of the Risk paragraph. (2) `wlOpRooms` is `features30.js:220-222`; lines 223-230 are the list functions that use it. (3) The sample house has no floor L2 (it imports as L1 and an empty Roof, and a floor without rooms draws no plan), so the fixture of the steps above is the sample with floor L1 duplicated. (4) Two more rare cases of a door that is added without being counted are named in decision 14: a room pick-up as the first save, and a room opened and closed again in two saves. (5) The repair writes and speaks only when it finds something (decision 14).

**Cause.** wlOpRooms (features30.js:221-224) gives an opening to a room only when a room outline has an edge on that same wall at that distance. Walls marked not room-bounding (nb) are left out of wcGraph, so they never carry a room edge, and where Revit's room boundary runs 0.5-0.9 m off the wall (bay, room separation line) the room's edge is on the separation line, not on the wall. Those openings get no room, so wlDerivedOpenings skips them: drawn on the plan and in 3D, absent from every room's list and the bill, and the import says nothing.

**Where (live code)**

- boq/features30.js: wlOpRooms (lines 221-224): fall-back by point when no room edge is on the wall
- boq/features31.js: the import result message (after the rooms are written): count openings still in no room
- boq/app.js: geo(r) (line 235) only if the deduction check below shows it is needed

**Fix.** In wlOpRooms, when no face has an edge on the opening's wall at its place: test a point on each side of the wall at the opening's centre, at thickness/2 + 0.1 m, then + 0.5 m, then + 1.0 m, and give the opening to the room whose outline contains it (each room once; owner rule unchanged, so a door between a room and outside counts once and a door in a wall inside one room counts once). Whatever still has no room is counted, and the import result says so. To verify while building: geo() counts doors from entries without side 'other' but deducts all entries from the wall finish; a door in a not-room-bounding wall stands in a wall that is not in the room's perimeter, so it should be counted as a door but not deducted (one extra flag on that entry, honoured in geo). The person sees: 24 doors and 23 windows in the rooms after importing the sample house, or a line saying how many are not in the bill.

**Considered and not chosen.** Only report them (message, no fall-back): honest but leaves about 10 % of a real house's openings to be typed by hand.

**Proving test (browser).** `tests_mr/w_rev05_import.js (new; reuses audit33/revit-verify/v_import.js on ../ifc_sample_in)`

**It asserts:** Import Revit's sample house: floor L1 on the plan doors 24 / windows 23; in the rooms' lists (entries without side 'other') doors 24 / windows 23 (today 22 / 20); the five named openings (doors o159059, o232233; windows o428254, o428419, o428727) each appear in exactly one room's list; a door in an ordinary shared wall still appears once as own and once as side 'other'. If any opening is still in no room the import message contains the count. tests/fixtures/mini.ifc counts unchanged.

**Fails today because** Today the lists hold 22 doors and 20 windows and the only message is 'Imported: 26 rooms, 2 floors'.

**Old projects and stored data.** Nothing stored changes shape. Rooms' lists are rebuilt from the walls at the next save of a plan (wlSyncOpenings), so on a project already imported with 3.2 the missing openings appear in the bill after the next edit of that floor: door/window counts rise to match the drawing. Hand-drawn plans are affected the same way only if they have an opening on a wall with no room edge (rare). Old 3.1 plans and typed openings are untouched.

**New text**

- {n} doors or windows belong to no room and are not in the bill.

**Guide.** Import from Revit chapter, 'What is imported' (one sentence on openings without a room). No picture changes.

**Risk and what to re-test.** A point 1 m off a thin wall could land in the wrong room in tight plans: take the nearest distance that hits a room and stop. Finish deductions rise by the opening's area in the room that receives it: check the sample house totals before/after and decide the 'count but do not deduct' flag for not-room-bounding walls. Re-test w*.js import scripts and the 3D hole count.

**Why it fits 3.2.1.** A fall-back in one small function plus one message; no geometry or data change.

**Where the review was off.** Nothing on the cause or the numbers. Not mentioned: giving a door in a not-room-bounding wall to the room also deducts it from a wall finish that does not include that wall, so the deduction side needs a look.

**Waits for 3.3.** Drawing openings without a room in a warning colour with a 'Give to room' action; wall finishes for not-room-bounding walls themselves.

#### Line 43 — Wall lengths in the bill: centre lines for new projects (owner's decision)

*Review ids: geometry.G13 · Size M · Cure*

**Designer's correction (after the check).** Decision 17 settles the two points this section left to the designer: unwalled plans stay on inside faces and say so, with a message showing both lengths when they are turned into walls; party-wall pairs are measured as the reader proposes. The scope of the bill line decides: a floor that is not walls yet keeps inside faces on its floor-level and building-level lines even where its apartments are walls. Added to `w_g13_measure.js`: new project, one room placed, Edit never pressed: the from-plan line says "inside faces: plan not turned into walls yet"; press Edit: the conversion message shows both lengths and the line then says "centre lines"; a floor with two apartments, Edit pressed on one apartment only: that apartment's own line says "centre lines", the floor's line says "inside faces: plan not turned into walls yet"; press Edit on the floor: the message gives the floor's total before and after. The confirmation sentence about versions reads "version 3.2.1 or newer". Copies of an old project, restored backups and currency-converted copies keep the rule their source had.

**Designer's correction (third check).** Decision 17 as corrected covers the opposite state: a floor that is walls with an apartment on it that is not walls yet. Its lines count none of that apartment's walls, as in 3.2, and now say so ("{n} apartments not turned into walls yet are not counted"); pressing Edit on the floor converts them, all or nothing, with the floor's total before and after. `w_g13_measure` gains: a floor with one apartment, Edit pressed on the floor; add a second apartment and never open it in Edit: the floor's line says that 1 apartment is not counted and its length is the same as before the apartment was added; press Edit on the floor: the message gives the floor's total before and after, and the note is gone.

**Cause.** wcKinds (walls_core.js:169-175) gives each wall piece the longer of its two room-face lengths ('clear lengths, as 3.1 measured them'), so every corner loses one wall thickness; plPlanLength (features29.js:20-27) sums that for masonry items set to 'From plan', and the bill line only says 'From plan, each wall once'. It is a deliberate rule, identical in 3.1 (pcWallTotals in plan_core.js measures room edges) and 3.2; there is no project setting.

**Where (live code)**

- boq/walls_core.js: wcKinds(walls,rooms,faces,opts) piece length, lines 169-176
- boq/features29.js: plPlanLength (20-27) and the computeBasis wrapper (28-35) for the line text
- boq/features29.js: plWallSet (49-58): the new choice in 'Wall settings'
- boq/features30.js: wlFloorTotals (line ~315): floors with apartments
- boq/actions.js:50 and boq/features3.js:777: new projects are created with the new rule
- boq/dict.txt, boq/dict_tr.txt

**Fix.** The rule lives on the project record: wallMeasure = 'centre'; absent means inside faces (today's rule). New project = created by the two 'add project' paths (the New project form, also used before applying a template, and the project made from a drawing): they write wallMeasure 'centre'. Everything that copies a project keeps what the source had: restored backups (old backups have no field = inside faces = the totals they were saved with), team copies (copyProject), currency conversion. Import from Revit adds floors to the open project, so it follows that project's rule. The manager switches an old project in Plan > Wall settings (a new select), after a confirmation that shows this project's from-plan length before and after. wcKinds gets a measure option: 'clear' runs today's expression untouched; 'centre' counts each piece's own length along the centre line (s1 - s0) and a not-room-bounding wall's full length. The bill line says the rule. Which lines change: only masonry items measured by length whose 'Length' option is one of the four 'From plan' choices (the default is 'Typed length'); nothing else. On the demo (guide/state/s11.json, apartment 'Type A – 3 bedrooms', 40 walls): all walls 83.30 m -> 88.75 m (+5.45 m, +6.5 %); outside 44.30 -> 48.85; inside 39.00 -> 39.90; a 6x4 m box 19.2 -> 20.0. I did not list which demo bill items use 'From plan'; the designer should take them from the demo and multiply.

**Considered and not chosen.** Print the rule on the line only and leave centre lines to 3.3 (size S): zero risk, but new projects keep under-measuring, against the owner's decision.

**Proving test (both).** `boq/tests/walls_core.test.js (new cases) + tests_mr/w_g13_measure.js (new browser script)`

**It asserts:** Unit: 6x4 box of 0.2 m walls: wcTotals(...clear).all = 19.2 and (...centre).all = 20.0; two crossing walls in a box: clear outside 26.4 / inside 13.2, centre 28 / 14; with no option the result deep-equals the option 'clear' on every fixture already in the test file. Browser: open the saved demo (s11) with no wallMeasure: every bill line and the grand total equal the values recorded from the 3.2 build, and 'From plan' lines read '..., inside faces'; create a new project: project record has wallMeasure 'centre', a from-plan line reads '..., centre lines'; restore a 3.2 backup: no wallMeasure, totals equal the original; switch the demo in Wall settings: the apartment's 'all walls' length goes 83.30 -> 88.75 and the confirmation showed both numbers.

**Fails today because** Today there is no option (centre = 20.0 cannot be produced), no rule in the line text, no field on new projects and no setting.

**Old projects and stored data.** Old projects: the field is absent, the 'clear' branch is the unchanged code, so every existing total is identical; this is locked by the golden-total browser test on the demo and by the unit deep-equal. Backups and team copies carry the field with the project record; a 3.2 or older app opening a centre-line project ignores the field and shows inside-face numbers (smaller), so team members must all be on 3.2.1 before a project is switched: the confirmation should say so. Saved bill versions, certificates and variations keep their stored numbers. The site link and client portal do not compute from-plan lengths themselves; confirm the portal shows the owner's computed bill. Two places need a decision by the designer, not the owner: (1) a plan that is not walls yet (3.1 layout, no Edit pressed) is measured by plan_core on room edges; in a centre-line project either convert it in memory with wcFromRooms for the length (pure, no save, cache per plan) or say 'inside faces' on that line until Edit is pressed; (2) on floors with apartments the party-wall pairs are measured where the two leaves face each other; keep that and subtract it from the centre-line outside total.

**New text**

- Wall lengths in the bill
- Centre lines
- Between inside faces (as before)
- From plan, each wall once, centre lines
- From plan, each wall once, inside faces
- Measure walls on centre lines?
- Wall lengths taken from the plan will be longer by about one wall thickness at every corner. In this project: {a} m becomes {b} m. Everyone working on this project must have version 3.2.1 or newer.

**Guide.** Plan chapter: 'Wall settings' window (picture changes: one more field); Bill chapter: 'Length: From plan' paragraph and any picture that shows a 'From plan, each wall once' line.

**Risk and what to re-test.** The line text 'From plan, each wall once · ...' is translated in halves by the page translator and may be matched by text elsewhere (exports, tender, AI check): search for the old string before changing it. Floors with apartments and not-yet-walled plans (above) are where a wrong number could slip in. Re-test: New project, project from a drawing, template applied to a new project, restore backup, team share copy, currency conversion copy, Import from Revit into old and new projects, p1-p8 and w*.js.

**Why it fits 3.2.1.** The owner has decided; the old rule stays as untouched code behind an absent field, so old totals cannot move; the new rule is a different expression in one pure function. It grows to L only if not-yet-walled plans must also be measured on centre lines.

**Where the review was off.** The numbers are right. The first reviewer's '4 %' is for a bare box; on the demo apartment with its partitions it is 6.5 %. Neither reviewer mentions that plans not yet turned into walls are measured by a different function (plan_core), or that party-wall pairs on floors are measured on faces; both must be covered by the rule.

**Waits for 3.3.** A named place for measuring rules; showing each wall's counted length on the plan; centre-line measuring of room perimeters is not part of this (finishes stay per room face).

#### Line 40 — Walls that close no room count 0 m in the bill

*Review ids: geometry.G6 · Size S · Cure*

**Cause.** wcKinds (walls_core.js:170-175) reads a wall piece's length from the room faces beside it: 'len: faceLen.get(key) || 0'. A piece with no room on either side (garden wall, a wall running on past the house, a free-standing wall, every wall of a room that is open) has no face, so it counts 0 m; plPlanLength adds that straight into masonry items set to 'From plan'.

**Where (live code)**

- boq/walls_core.js: wcKinds, the 'parts.get(e.wall).push({len:...' expression (line ~175); wcTotals: a 'free' sum
- boq/features29.js: computeBasis wrapper (28-35): say the metres on the line
- boq/tests/walls_core.test.js

**Fix.** Yes, a contained fix exists. In wcKinds a piece with no room face on either side takes its own length along the wall (s1 - s0), is marked free, and wcTotals also returns the sum of free metres; pieces with a room on at least one side are computed exactly as today. The bill line then states the free metres. Because this raises 'From plan' lengths on existing projects that have such walls, when it applies is the owner's choice (see question): my recommendation is to tie it to the same project switch as line 43 (centre-line projects count them; inside-face projects keep today's totals) and, in every project, print on the line how many metres close no room.

**Considered and not chosen.** Count them in every project from 3.2.1 (the bill line shows the amount): the under-count ends everywhere at once, but old projects' totals rise by themselves, which breaks the 'old projects give exactly the same totals' promise of line 43.

**Proving test (unit).** `boq/tests/walls_core.test.js (new cases from audit33/geometry/g1_basics.js block C)`

**It asserts:** With the new counting on: U of three walls (6 + 4 + 6 m) -> all 16.0, free 16.0 (today 0); 6x4 box whose south wall runs on 4 m -> all 23.2, free 4.0 (today 19.2); box + free-standing 4 m wall -> 23.2; box with one wall deleted -> more than 0; plain box -> 19.2 and free 0, deep-equal to today. With the counting off (old project): all four results equal today's and 'free' still reports 16.0 / 4.0 / 4.0 for the line text. Browser (add to w_g13_measure.js): a 4 m wall drawn 1.4 m south of the demo house: old project total stays 107.3 m and the line says 4.0 m is not counted; switched project counts it.

**Fails today because** Today the U gives all 0, the garden wall adds 0 m, and nothing reports free metres.

**Old projects and stored data.** If tied to the switch: existing projects give exactly today's totals; only the line text gains the 'not counted' note where such walls exist. Imported Revit projects are the main beneficiaries (sample house: 5 of 66 walls, 13.2 m of 188 m count 0 today). A room that opens for a moment no longer takes its walls to 0 m in counting projects; their length is then the centre-line piece length, so the total can differ by up to a wall thickness per corner while the room is open.

**New text**

- includes {x} m of wall that closes no room
- {x} m of wall closes no room and is not counted

**Guide.** Bill chapter, 'Length: From plan' paragraph (one sentence). No picture changes unless the demo has such a wall.

**Risk and what to re-test.** wcKinds parts are also read by the 3D view and by wlFloorTotals (outside minus party pairs): the extra 'free' mark must not change kinds or the rooms lists. Free pieces are classed 'outside', so 'From plan: outside walls' rises too; check that is what the estimator expects for a garden wall.

**Why it fits 3.2.1.** One expression in a pure function plus one note on the bill line; fully covered by unit tests; no data change.

**Where the review was off.** Nothing on the cause or numbers. The reviewer's risk line ('totals rise on plans that already have such walls; show the change once') understates it: with the owner's decision on line 43 this is the same question of old totals moving, so it should follow the same switch. G7 (a room inside a room) is on the same list line but is not part of this fix and has no contained fix.

**Waits for 3.3.** G7 (rooms with holes: cores, shafts, courtyards); marking free walls on the plan; the stronger cure for G2 so rooms do not open by accident.

#### Line 57 — On a phone, one slide of a finger moves a room or a wall

*Review ids: plan.P5, revit.REV-03 · Size S · Stop-gap*

**Designer's correction (after the check).** Decision 19: the same rule is applied to plans that are not walls yet. Section 8, item 14: this fix is written on top of line 1's changes to the same handlers.

**Designer's correction (third check).** Line numbers: in `plBind` the pointer-down handler is `features27.js:212-220` and the "up" handler is `:232-245` (`:246` for pointercancel is right), where the Cause and Where below say 219-228 and 237-245. Section 8, item 14 has them right.

**Cause.** In plBind (features27.js:219-228) a pointer going down on a room, wall or opening of a walled plan in Edit calls wlDown (features30.js:142-146), which starts a move at once whatever the pointer type; on release wlUp saves it. pointercancel is bound to the same 'up' handler as pointerup (features27.js:246), so a cancelled touch saves too. There is no test of pointerType anywhere in the plan code, and the pan's 'moved' limit is 0.01 m of plan (a fraction of a pixel), so a finger tap almost always counts as a drag.

**Where (live code)**

- boq/features30.js: one new outer wrapper around wlDown (after the Task 6 wrapper, line ~335)
- boq/features27.js: plBind, the 'up' handler (lines 237-245): a touch tap selects; and line 246: pointercancel gets its own handler that aborts
- boq/features30.js: wlEditBar help line (lines 196-198) for touch screens

**Fix.** Stop-gap, touch only (pointerType 'touch'; mouse and pen keep today's code path): (1) a finger that goes down on a room, wall, door, window or apartment block that is NOT already chosen does not start a move: it pans the picture; if it lifts within 10 px it chooses that thing (today's blue selection). (2) A finger that goes down on the thing already chosen moves it, as today. So moving needs tap, then drag: one accidental slide can no longer move anything. (3) pointercancel, for every pointer type, removes the preview transform, ends the drag and saves nothing. (4) On touch screens the help line under the tools says how. Tools (Wall, Split, Room, Door, Window, Dimension) are deliberate taps and stay as they are.

**Considered and not chosen.** Long-press 350 ms to pick up (reviewer): no second gesture, but needs a timer, a lift animation and competes with the browser's own long-press menu; more to test on real phones. Or make Edit read-only on touch: safest, but site engineers lose editing.

**Proving test (browser).** `tests_mr/p9_touch.js (new; real touch events through CDP as in audit33/revit-verify/v_phone.js, 390x844)`

**It asserts:** Edit on the demo apartment: one finger slid 24 px left / 30 px down starting on the kitchen and lifted -> kitchen room point still [7.6,1.6], area still 12.8, no write to the store, viewBox changed (the picture panned); tap the kitchen -> it is selected; slide again from the kitchen -> it moves and is saved; finger down on the selected living room, slide, touchCancel -> room point still [2.75,2.25], saved=false, no transform left on the polygon; the same drag with a mouse at 1280x800 on an unselected room moves it exactly as in 3.2 (tests_mr/p3, p4, p8 unchanged and green).

**Fails today because** Today the first slide moves the kitchen to [5.95,-0.45] and saves 10.57 m2, and the cancelled touch saves [4.8,3.55].

**Old projects and stored data.** None: no stored data changes; only which touch gestures start a move.

**New text**

- Tap a room, wall, door or window to choose it, then drag it. Slide one finger anywhere else to move the picture.

**Guide.** Plan chapter, phone page 'Editing a plan on a phone' (text; the phone Edit picture's help line changes).

**Risk and what to re-test.** Hybrid laptops report touch and mouse separately, so each keeps its own rule. A 10 cm wall is 2 px wide on a phone, so choosing a wall by tap stays hard (P4, not in this part): people will mostly choose rooms. The 3.1 (not walled) editor has the same instant-move on touch; apply the same wrapper there or accept it for the few plans not yet converted. Re-test pinch zoom, the Dimension tool pick, and deselect by tapping empty space.

**Why it fits 3.2.1.** The real cure (two-finger pan and zoom about the fingers, handles, full-screen canvas, scroll trap) is the rebuilt editor in 3.3; tap-then-drag and a true cancel end the accidental, saved move now in about 20 lines without touching mouse behaviour.

**Where the review was off.** Nothing wrong. Added from the code: the pan threshold is in plan metres (0.01 m), so any tap-to-select rule needs its own pixel threshold for touch.

**Waits for 3.3.** Two-finger pan, pinch about the fingers, wider pick bands for walls and openings (P4), the page-scroll trap (REV-19), a full-screen canvas with 44 px buttons, an 'Undo' bar after each move.


## 11. New text

About 81 new or changed pieces of text, listed under "New text" in each section, plus the designer's additions and the "What's new" lines below. Every one gets a row in `dict.txt` (English | Arabic | Kurdish) and `dict_tr.txt` (Turkish); one translation pass per part, as soon as that part's wording is final (decision 25); then the existing crawl (`tests_mr/t8_crawl.js`) is run in all four languages to catch any text left in English.

**Kurdish month and day names** (line 70) are built into the app, not asked from the browser. They are, pending the owner's reading (section 16, question 4; the two spellings in doubt are تەممووز / تەمووز and کانوونی / کانونی):

- Months, January to December: کانوونی دووەم، شوبات، ئازار، نیسان، ئایار، حوزەیران، تەممووز، ئاب، ئەیلوول، تشرینی یەکەم، تشرینی دووەم، کانوونی یەکەم
- Days, Sunday to Saturday: یەکشەممە، دووشەممە، سێشەممە، چوارشەممە، پێنجشەممە، هەینی، شەممە
- Shapes: "3ی کانوونی یەکەمی 2026" (full), "3ی کانوونی یەکەم" (day and month), "شەممە 28" (payroll column), "12/26" (schedule month axis), "3/12/2026" (numbers), "07:01" (time).

**Room-name rule for "Detect from name"** (line 16; decisions 26 to 28; the word lists wait for the owner's reading). The reference is `design321/final/roomrule.js` (version 3, after the third check) with its 262-row table `design321/final/roomtable.js`; the app's copy is one pure function in `rules_core.js` with that table as its unit test.

1. **Fold** the name and every listed word the same way: small letters, with İ, I and ı as i; ş, ç, ğ, ü, ö as s, c, g, u, o; ي, ى and ێ as ی; ك as ک; ة and ە as ه; the second Kurdish h, ھ, as ه; أ, إ, آ as ا; ؤ and ۆ as و, and two و in a row as one; ڵ as ل; ڕ as ر; the lengthening line (ـ), the hidden joiners and the small marks dropped; several spaces as one. One spelling per word is then enough. Only listed words are read: a misspelling or a plural is read when it is in the list (several are), not otherwise.
2. **Turkish "-li / -lu"** ("with …"): a word that ends so, and whose stem is itself a listed room word, is dropped before reading, so "Banyolu yatak odası" is a bedroom; "çok amaçlı" stays.
3. **Joining word.** The first one in the name decides. "With" words: with, w/, ile, مع, لەگەڵ, بە. "And" words: and, ve, و. Signs: +, &, /, a comma, the Arabic comma, an opening bracket, a dash with spaces. A word needs a space on each side, a sign does not; و and ب written joined to a listed Arabic or Kurdish word count too (غرفة نوم وحمام, غرفة نوم بحمام). The part before the joining word is tried first and its type is taken. When that part gives no type: after a "with" word the name gets no type ("Room with bathroom" is a room, not a bathroom), and so does a name whose first part is a room or a unit of its own (room, oda, shop, dükkan, suite, unit, apartment, flat, daire; غرفة, محل, شقة; ژوور, دوکان, شوقە); otherwise the whole name is tried. A hyphen without spaces splits the name only when both sides give a type; the first side then wins.
4. **Pair rows**, tried before the rows: a store word with a staircase word or a kitchen word = store; a balcony word with a kitchen word = balcony.
5. **The rows below, from the top; the first hit wins**; no hit = Other. Words in Latin letters must begin a word of the name. Arabic and Kurdish words are matched anywhere in the name, except where a note says a word must begin a word (the article ال may stand before it). A Kurdish word is also read when its ە was typed as ه followed by a space, as an Arabic keyboard gives it. A row with "not" words gives no type when the name also holds one of them. The Hall row gives Living room unless the name holds a stop word. The Guest row is tried last and gives the owner's answer to question 5. **Bold** = added after the second or the third check.

| Row | English and Turkish | Arabic | Kurdish | Notes |
|---|---|---|---|---|
| Bathroom / WC | bath, wc, w.c, **w/c**, **water closet**, toilet, **toilte**, shower, washroom, **wash room**, **restroom**, lav, powder, **en-suite**, banyo, tuvalet, duş, lavabo | حمام، مرحاض، **مراحيض**، تواليت، دورة مياه، **دورات المياه**، مغاسل، **مغسلة**، **صحيات**، **مرافق**، **مجموعة صحية**، **مجاميع صحية**، **وحدة صحية**، **ميضأة**، **وضوء**، **دوش** | حەمام، گەرماو، تەوالێت، ئاودەست، **دەستشۆر**، **سەرئاو**، **مەرافق** | "duş" only as a whole word. حمام is not read in حمام سباحة (swimming pool). مرافق is not read in مرافقين / مرافقة (companions). دوش must begin a word. |
| Kitchen | **kitch**, kit, **kichen**, **ketchen**, pantry, cook, mutfak, kiler, **çay ocağı** | مطبخ، **مطابخ** | چێشتخانە، **چێشت خانە**، مەتبەخ، موتبەخ، **ئاشپەزخانە** | "kit" only as a whole word now ("kitch" reads Kitchen and Kitchenette). "cook" is not read in "Cook's room". |
| Staircase | stair, **stiar**, merdiven | درج، سلم، **سلالم**، **ادراج** | پەیژە، پلیکانە، **پلەکان**، **پێپلکە**، قادرمە، **قاڵدرمە**، **دەرەجە** | درج, سلم, سلالم, ادراج must begin a word (so درج is not read in مدرج, and سلم not in a name like سلمان). |
| Balcony | balc, **belcon**, terrace, **terace**, veranda, porch, balkon, teras | شرفة، **شرفات**، بلكون، بالكون، تراس، **تيراس**، **طارمة** | باڵکۆن، بەلەکۆن، **بەلکۆن**، هەیوان، **تەراس**، **تێراس** | شرفة must begin a word (so it is not read in مشرفة). |
| Corridor / lobby | corr, **corid**, lobby, **loby**, passage, entr, **enterance**, foyer, hallway, **vestibule**, koridor, antre, giriş, **rüzgarlık**, hol | ممر، مدخل، لوبي، **كليدور**، **موزع** | ڕاڕەو، چوونە ژوور، **کۆریدۆر**، **ڕێڕەو**، **مەمەڕ**، **لۆبی**، **مەدخەل**، **داڵان** | "hol" and "antre" only as whole words. ممر is not read in ممرض… (nurse). چوونە ژوور is read with or without the space. داڵان must begin a word (it stands inside منداڵان). No longer read: ردهة (in Iraq also a hospital ward) and دەروازە (a gate). |
| Store / laundry | stor, **stock**, laund, **loundry**, util, closet, **wic**, **w.i.c**, depo, **depolama**, **sandık odası**, **kömürlük**, çamaşır | مخزن، **مخازن**، **خزن**، **خزين**، **مستودع**، **كيلر**، غسيل، **غسالة** | کۆگا، عەمبار، **ئەمبار**، جلشۆر، **جلشتن**، **مەخزەن** | "stor" is not read in "storey" / "story". "wic" (walk-in closet) and "depo" only as whole words. غسيل is not read in غسيل الكلى (dialysis) or غسيل السيارات (car wash). |
| Living room | liv, **leaving room**, **setting room**, lounge, recep, **recip**, **resepsiyon**, sitting, majlis, **majles**, **diwan**, oturma, **yaşam**, **tv**, misafir odası | معيشة، استقبال، جلوس، مجلس، ديوان، **ديوخانة**، **مضيف**، **كعدة**، **غرفة العائلة** | ژووری دانیشتن، **دانیشتن**، دیوەخان، **دیواخان**، میوانخانە، **پێشوازی**، **ژووری خێزان** | "tv" only as a whole word. مجلس is not read in مجلس الادارة (board room). ديوان must begin a word. |
| Dining room | dining, **dinning**, **daining**, diner, dinner, yemek | طعام، سفرة، **غرفة الاكل** | خواردن، ژووری نان | خواردن also covers نانخواردن, but not خواردنەوە (drinks). No type when the name also holds تحضير, اعداد or ئامادەکردن (food preparation). |
| Living room: the general words, tried after the dining words | salon, **saloon**, hall, family | صالة، **صالون**، **هول** | هۆڵ، **ساڵۆن** | "hall" only as a whole word. "family" is not read in "Family bedroom". هول / هۆڵ must begin a word (so it is not read inside هەولێر). No type is given when the name also holds one of the stop words below. |
| Office | office, **ofice**, study, work, workroom, workspace, **workstation**, library, **manager**, **admin**, ofis, çalışma, büro, **müdür**, **kütüphane** | مكتب، **مكاتب**، دراسة، مكتبة، **مدير**، **ادارة**، **محاسب**، **سكرتارية** | نووسینگە، ئۆفیس، ژووری کار، **ژووری کارکردن**، **ژووری کارگێڕی**، **ژووری خوێندن**، **کتێبخانە**، **فەرمانگە**، **بەڕێوەبەر** | "work" only as a whole word (not "workshop"). ژووری کار is not read in ژووری کارەبا or ژووری کارەکەر. خوێندن is read only as ژووری خوێندن (not خوێندنگە, a school). دراسة must begin a word. No type when the name also holds قاعة (a hall), or is مجلس الادارة. |
| Bedroom | bed, **badroom**, master, **mbr**, nursery, **kids room**, **children's room**, **baby room**, **maid**, **servant**, yatak, **y. odası**, çocuk odası, **bebek**, **ebeveyn odası**, **genç odası**, **hizmetçi** | نوم، **منام**، **غرفة أطفال**، **أطفال**، **ماستر**، **خادمة**، **خدامة**، **شغالة**، **غرفة اولاد**، **غرفة بنات**، **غرفة الوالدين**، **غرفة الخدم**، **غرفة العرسان** | نوستن، ژووری خەو، خەوتن، **ژووری منداڵ**، **ژووری مناڵ**، **منداڵ**، **ماستەر**، **کارەکەر**، **ژووری کچان**، **ژووری کوڕان**، **ژووری خزمەتکار** | "nursery" replaces "nurs" (which also read "nurse"); it is not read in "Nursery class / school". "master" is not read in "Master control / plan / switch / panel / meter". The children words (kid, child, baby, أطفال, منداڵ) are read only with a room word, with a number, or alone, so "Kids pool" and حديقة الأطفال get no type. "maid" moved here from Store (designer's call). Kurdish نهۆم / نۆم (a storey) is not read as نوم. |
| Guest room (question 5): tried last | guest, misafir | ضيوف، **ضيف**، **خطار** | میوان | Tried after every other row, so "Guest WC" is a bathroom and "Guest bedroom" a bedroom. No type when the name also holds a parking word (parking, car park, garage, otopark, garaj, كراج, موقف, پارک). |

**Stop words** for the general living words (a hall for one of these uses gets no type): meeting, conference, prayer, gym, sport, wedding, event, exhibition, lecture, multi, banquet, assembly, exam, fitness, games, function, party, lift, elevator, waiting, operating, theatre, theater, cinema, billiard, ball, dance, mosque, church, class, training, seminar, town, city, municipal, beauty, hair, barber, spor, toplantı, düğün, konferans, sergi, çok amaçlı, nikah, oyun, namaz, ibadet, sinema, bekleme, tören, bilardo, ameliyat, güzellik, kuaför, antrenman; رياض، عرض، اجتماع، مؤتمر، أفراح، مناسبات، محاضر، صلاة، مصلى، عمليات، ولادة، طوارئ، امتحان، احتفالات، اعراس، العاب، متعددة، انتظار، بلياردو، لياقة، حديد، سينما، مطعم، حلاقة، تجميل; کۆبوونەوە، وەرزش، ئاهەنگ، کۆنفرانس، پێشانگا، پێشانگە، نوێژ، بۆنە، شایی، تاقیکردنەوە، نەشتەرگەری، لەشجوانی، سیمینار، چاوەڕوانی، یاری، سینەما، مزگەوت، ئارایشت، سەرتاش.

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

**Part A — the reader's own notes**

What I did: read the code for all six lines and the reviewers' outputs; I ran no browser script of my own and changed nothing (only the empty folder SP/design321/a-safety/ was created). Every line number above was read in SP/boq today.

Not verified, to settle before the plan is written:
- Line 1 part B (redraw waits while a box is being typed in) is designed from the code, not tried. It was chosen because it needs no artificial events and keeps the phone keyboard open; a half-hour trial in the readable build should confirm it, with the visible lock as fallback.
- Line 3: how the real server answers when a team project's invite link was reset (error or 'not found') decides whether a dead card can still be removed; the mock answers 'not found'.
- Line 32: whether the published page blocks inline handlers, and whether a link holder can write sh/<key>/x/meta, could not be checked locally; the fix does not depend on either.
- Line 6: the reload path for the site app and client portal views was not read to the end (openWorker at features3.js:565); the project view uses reloadKeep at features4.js:89.

Two facts the designer should carry into the document:
- The function the reviewers cite for line 3 (app.js:151) is a dead copy; features3.js:646 is the one that runs. Several functions in this code base are declared twice or wrapped later (guard is wrapped at features4.js:315 and features20.js:46; render nine times), so each fix must be placed against the live copy.
- `if(busy) return` in guard is also the app's only protection against double taps. Any 3.3 queue has to keep that protection deliberately.

Sizes add up to roughly 3.5-4 working days for this part including tests: 32 S, 8 S, 3 S, 6 M, 5 M, 1 M. New or changed on-screen strings: 22, all listed per line for translation into Arabic, Kurdish and Turkish; one existing string ('{0} changes could not be saved (no permission). Check with your manager.', dict.txt:2640) is replaced.

**Part B — the reader's own notes**

All nine faults were read in the code and seven were re-checked in the local 3.2 build with one throw-away, read-only script (/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/b-papers/probe1.js); nothing in the app or its tests was changed. Figures measured there: tender bill 48 lines, 28 not multiplying today; with net quantity x all-in rate the lines add to about 273,152,331 against 273,152,287 (measured from the on-screen bill figures, so the Rounding amount of about -44 should be asserted as 'small', not as an exact number); payroll week 28 Nov - 4 Dec paid 5/5/3.5/4/3 days against attendance 5.5/6/4.5/5/3.5 (IQD 120,000 unpaid); as the accountant the Paid chip and Print / PDF are in the page but hidden; cost and progress shows 'Under budget IQD 419,396'; the demo has no supplier payments. The app code sits inside one closure, so browser tests cannot call its functions; they must read the screen, the stored data (h.store()) and the saved files (h.downloads()).

Eight of the nine fit 3.2.1 whole; line 13 fits only as a stop-gap (hide a verdict known to be false). Size of the part: five S, three M (10+24 together, 12, 23), about three working days with tests, before translations and guide pictures. About 20 new or changed pieces of text.

Three things found beside the listed faults, for the designer to decide (none built into the answers above):
1. The WhatsApp bill text (boq/features4.js:201, button 'WhatsApp' on the bill) sends 'Direct cost (materials + labour)' right under the tender price. If that message goes to a client it is the same leak as line 24. Smallest cure: drop that one line from the message (no new text), or make it follow the same choice.
2. The subcontractor statement (boq/features5.js:214) and the WhatsApp bill text print the same number-only date as the tender cover; the answers for line 24 include the one-word change for them.
3. Imported wage payments (boq/features12.js:89) are saved with the payment date as the week and 0 days; if that date happens to be a Saturday the whole week shows as 'Paid' with 0 days. Not made worse by the line 12 fix (imports are left out of the comparison), but it is a separate small fault.

Wording to settle before translation: the payroll chips ('Not paid yet: {0} days · {1}', 'Paid {0} days more than the attendance shows') use 'days' also for 0.5 and 1, to avoid plural forms that do not carry over to Arabic and Kurdish.

What's new must mention: the tender document now asks what the client sees and shows the final price only by default; quantities on it are net with wastage inside the rate; the Excel bill is marked internal and ends on the tender price; past paid weeks may show 'Not paid yet' chips; Over / under is not shown while floors or apartments are repeated.

**Part C — the reader's own notes**

I changed nothing in the app or its tests. My working files are in /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/c-roles/ : probe1.js / probe1.json (owner vs accountant dollar totals; a TRY + USD team project on Home), probe2.js / probe2.json (buyer's Home, Daily summary, Guarantees and project header; schedule measurements; engineer's My reports; what the test browser does with Kurdish dates on English, Arabic and Turkish devices), rt.js (old room-type rule against the proposed one on 69 names). Source folder: /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/ ('boq/' above). Things the designer should know: (1) The readable test build does not expose the app's inner variables to browser scripts, so all browser tests must assert on what is on screen, as mine did. (2) Several screens depend on today's date (schedule header, 'planned by today'); tests for line 26 must set dates relative to today in their set-up. (3) New finding from reading the code for line 20: on Home a team project loses its currency pair and rate (features3.js:648), so a team project not in IQD + USD is shown with the wrong currency name on its card and in the overview; the line-20 edit cures it and the test covers it. (4) Not run by me: build.py, scramble.js, regress*.sh, t8_crawl.js; I ran no existing test file. Figures quoted as 'expected after the fix' (211,142.42; 44,219,995; the Kurdish date texts; the room-type table) are worked out from the code and the demo data, not from a built fix. (5) The seven demo roles map to jobs in features10.js:23-37; the app has 13 jobs, and the Home rule is written per permission, not per job, so custom jobs follow automatically. (6) Not checked: how the Home overview behaves offline with the poor-internet queue after the extra members read; Kurdish weekday width on the payroll header on a phone; whether the protected build keeps a newly added class name and file - all three are in the re-test lists.

**Part D — the reader's own notes**

What I did and did not do. I read walls_core.js whole, features30.js whole, the relevant parts of features27.js, features29.js, features31.js, actions.js, features3.js, features4.js and app.js geo(). I changed nothing in the app or its tests. No browser was run: the app-level numbers quoted (57.04, 13.81, 7/7 -> 6/7, 22/20, 107.3, touch moves) are the reviewers' and second reviewers', which agree with the code I read; they are not re-measured by me.

Tried on a private copy only (candidate changes, not the final code): /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/d-plan/wc_fix.js holds the candidate wcTidyLines + conversion change (line 35) and the candidate wcMoveWall change (line 38). Scripts beside it: g1.js (conversion cases + the reviewer's 600 layouts), g1b.js (size of the small errors at 10/15 cm gaps), g1c.js (layouts still failing with a corner-only guard), g4.js (move cases + the reviewer's 2,000 moves), g13.js (inside-face versus centre-line lengths on the saved demo states). Results: conversion wrong rooms at 20 cm gaps 137 of 138 -> 0, the 461 layouts right today byte-identical; moves slanted 8 -> 0, rooms lost 5 -> 0; the 30 existing wall unit tests (walls_core 18, walls_join 7, walls_fit 5) pass against the copy. The helper for openings (line 39), the room fall-back (line 46), the measuring option (lines 43, 40) and the touch stop-gap (line 57) were designed from the code but not prototyped.

Things the designer should know that are outside my seven lines: (a) conversion also leaves rooms up to 0.025 m2 (0.43 %) wrong at 10 and 15 cm gaps with no warning (connector notches); the first wall move then saves that small difference. Not fixed here. (b) wcMoveWall can already leave zero-length walls today; the move fix removes them, and they should be treated as poison anywhere else they could arise. (c) In the centre-line demo figure my script classes kinds simply (room on both sides = inside), so the outside/inside split may differ by a few cm from the final code; the 'all walls' figure 83.30 -> 88.75 m is the reliable one. (d) I did not check which demo bill items are set to 'From plan'; the default is 'Typed length', so the demo bill may not change at all until an item is switched. (e) For the repair of openings, plans nobody presses Edit on keep the short door/window lists 3.2 saved; the release note should tell the manager to press Edit once on plans that were split in 3.2.

Old 3.1-style plans that are refused conversion stay editable in the 3.1 editor (the code path is still there for scopes without walls); that is what makes 'all-or-nothing' conversion safe.


## 16. Open with the owner

Five things only he can say. The document is written with the recommended answer to each; it is updated when he answers.

1. **All 30 lines in 3.2.1, or a smaller first batch?** Recommended: all 30. Other ways: parts A, B and C first (23 fixes) and the seven plan fixes as 3.2.2; or only the small ones first (13 of the 15: line 10 must wait for line 24, and line 40 for line 43; section 8, item 13).
2. **Tender paper: when the lines add up a few dinars away from the tender price** (the demo: 273,152,331 against 273,152,287). Recommended (A): the app's tender price stands and the paper prints one small "Rounding" row above it, so the paper ends on the same price as Home and the certificates. Other ways: (B) no Rounding row, the paper ends on the sum of its own lines (273,152,331) while the app, Home and the certificates say 273,152,287: two tender prices for one project; (C) keep today's exact amounts and print a rounded rate with the note "rates are rounded": no Rounding row, and every tender line equals the same line on the certificate to the dinar, but on a calculator 22 of the demo's 48 lines are still off, by up to about 820 dinars (line 1.1 by 40), so the fault is only made smaller. Making the tender price itself the sum of rounded lines everywhere is the 3.3 item "one rounded rate" (decision 24), because it would move issued certificates.
3. **Plans 3.2 already damaged** (merged rooms, doors and windows that fell off their walls, doors and windows left out of the bill). Recommended: repair when the plan is drawn in Edit, with a message naming what changed (decision 14). He is told three things with it: Undo takes the repair back only while the person stays in that project; the repair is made again the next time the app is loaded and that plan is opened in Edit; so the repair cannot be refused for one project. Other ways: only mark such plans and offer a "Repair" button ("Mark and ask"); or leave them. With either of those two, two parts still cannot be held back: at the next change of a wall of such a plan, doors and windows that had fallen off a wall return to it, and in a plan that has a door or window in a wall bounding no room (in practice plans imported from Revit) the ones that were left out are added to the bill; each with a message that counts them. The repair of restored copies (line 8) is no longer part of this question: it changes no figure, it is listed among the designer's choices (decision 31), and he may overturn it by itself.
4. **Kurdish month and day names** (section 11): are the 19 words spelled as he wants them? Two are in doubt: تەممووز (also written تەمووز) and کانوونی (also written کانونی). With them he is shown, to read when convenient, the Arabic and Kurdish room-name words used by "Detect from name" (line 16), the new ones marked; a wrong word there mistypes rooms silently. The Turkish words are ordinary dictionary words and are not read by a Turkish speaker yet.
5. **"Guest room"** (Guest room, غرفة الضيوف, ژووری میوان): the room where guests sit, or a bedroom for guests? Recommended: the room where guests sit (Living room), in every language. Other ways: a bedroom in every language; or a bedroom in English and a sitting room in Arabic and Kurdish (decision 28). The answer also decides a mark on rooms he already has: with "living room", every existing room named Guest room and typed Bedroom today gets "Check type" (the person keeps the type or changes it); with "bedroom" none does.

He is also told plainly: that five of the 30 are stop-gaps until 3.3 (lines 1, 5, 13, 30, 57); that the "kept and saved" part of line 1 is not tried yet and has a fallback, with which the plan also waits after every wall (decision 5); that line 43 measures a plan on centre lines only once it has been opened in Edit (decision 17); that tender lines and certificate lines can differ by up to half a dinar for each unit of quantity, and trade subtotals by up to about 1,000 dinars in the demo, until 3.3 (decision 24); that papers always carry the digits 1, 2, 3 (decision 8); what his people must do once by hand (section 9); and that one of the third check's five readers was stopped by a usage limit before the end of its list, and that the corrections made after that check have not been read by an independent reader yet (section 15).

