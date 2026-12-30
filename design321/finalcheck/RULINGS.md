# Rulings on the third check (13 Dec 2026) — designer's decisions, to be applied to mkdesign.py / mksummary.py

Status when written: room rule v3 is DONE (final/roomrule.js, final/roomtable.js 262 rows, 0 failed in 3 modes;
second check's names 213/215; third check's names 213/215). Everything below is NOT yet in the design text.

## Totals of the third check
paper 13 (6 medium, 7 low) · plan 8 (4 medium, 4 low) · partA 16 (9 medium) · rooms 26 (12 medium, 14 low) · partBC 7 saved (2 medium, 5 low; reader cut by the usage limit after items 1-3, not re-run). No high finding.

## Paper / questions
- Q2 third option: replace "a few dinars off" by the measured "22 of the demo's 48 lines are still off, by up to about 820 dinars (line 1.1 by 40)" (verify with finalcheck/partBC/t10.py). Same in design (was lines 685 and 1689).
- Q3 becomes about PLANS only. The restored-copy link repair moves to "Choices I made for you" (overturnable).
- Undo truth: Undo takes the repair back only while the person stays in that project in that sitting (Undo list is memory only, 40 steps, emptied on leaving the project or reload); the repair is made again the next time the app is loaded and that plan is opened in Edit; the repair cannot be refused for one project (if wanted: "Mark and ask").
- With "Mark and ask"/"Leave them", two parts still cannot be held back at the next wall change of that plan: left-out doors/windows are added AND doors/windows that had come off a wall return to it, both with a message. The net is generalised to count openings that were off their wall before the save and are put back: "{n} doors or windows that had come off their wall were put back."
- Say "in a plan that has a door or window in a wall bounding no room (in practice plans imported from Revit)".
- Q5: one sentence per answer on existing rooms (with "living", every existing room named Guest room, typed Bedroom today, gets the Check type mark; with "bedroom" none). Maid's rooms likewise under Choices.
- Reword "rooms the old rule typed wrongly" -> "rooms where the new reading of the name differs from the stored type: look at each and change the type or keep it".
- Check type mark: a small stored mark on the room when the person keeps the type (new stored field -> section 9 table), so the mark can be dismissed.
- Joining-word list: add "ve, ile". Add the pair-rows sentence. Look-alike letters list gains ھ/ه, one و for وو, ؤ/و. Say only listed words are read; listed misspellings/plurals are read.
- Row 46: an opening whose wall has the same room on both sides is counted but NOT deducted from the wall finish (one flag on the entry, honoured in geo's fDoors/fWins); an opening that finds its room on one side only is counted and deducted. Sample house L1: doors o159059 (wall w4416, Hallway both sides) and o232233 (wall w232195, Primary Bathroom both sides) counted, not deducted; windows o428254, o428419, o428727 (walls w427684, w428092, w427849; Great Room on one side only, found at +1.0 m) counted and deducted: Great Room finish down by three windows (about 3.0 m2); Hallway and Primary Bathroom unchanged.
- Add: "Old lines of the activity log keep the way they were written."
- Hand-work list additions: new client link in a copy used as the real project; delete/report a copy restored into another account; delete and redraw a slanted wall etc.; everyone on a centre-line project must be on 3.2.1; open the original and press Update now after a copy's link repair; accountant corrects old rates.
- Choices list additions: garden walls (decision 11); the restored-copy repair.
- Layout: keep each part heading with its first row; repeat the room-word table head on its second page (or start it on a new page).
- Company total in one currency: add the condition "when shown in one of the project's own two currencies".
- Tender: quantity with more than two decimals exception (rounded-off part of the quantity x rate; the Rounding row carries it; one test line).
- Paper row 28 -> "its name and last known size (no price while there is no connection)" (see A9).

## Part A
- A1: a team read counts as real only when it came from the server (a record with no name, or a read the queue answered itself, is "off": not written to babyT_<key>, opening shows the No connection window). Test: cut the signal, rename a room, go to My projects.
- A2: "clearly no permission" = permission|denied|not_granted|forbidden|unauthori only; invalid / too large / quota fall under "every other failure" (kept, no Remove). Mock case with quota.
- A4: loadProjects copies restoredAt as well as clientKey; repair only when another holder truly has no restoredAt; when every holder was restored: do not guess, nothing is changed (told to the owner with the other "cannot tell" case).
- A5: the repair message tells the person to open the original and press "Update now" (the copy may have overwritten the client page); hand-list item; s3_restore asserts sh/<origKey>/x/meta.name after that step.
- A6: an entry belongs to the open project when its path starts with the project's root or with w/<P.siteKey>/ (site app: w/<wk.key>/). Test with a refused daily-report approval.
- A7: "Not saved" lists and counts every refused entry except the named background ones (paths under sh/, the site copy, the activity log, and an update of the project's own record holding only computed totals fields); kinds without a name show "Change". Test with a refused certificate / variation order.
- A8: free only babyC_w/... keys, never babyC_u/<uid> and babyC_u/<uid>/p. Tests.
- A9: line 30 wins: an off card shows name, area, rooms, progress and "—" for the price for everyone; babyT_<key> stores no money.
- A11: both reloads also wait while a box inside #main has focus with uncommitted text; "Send now" also starts a flush.
- A12: write the fallback (lock) rule: #main locked while guard is busy for any reason, "Saving…" or "Working…"; fallback version of s6_typing; mark two sentences "keep variant only".
- A13: heading "Not saved" only for a failed write; a failed read gets heading "No connection" + "This could not be opened. Try again when the signal returns." (new strings).
- A14: after a successful "Try again" for an entry of the open project, the same reload; assert the name box and tree.
- A15: add features17.js:37 (g-row status) and features30.js:255 (wl-op kind) to line 32's oneOf list and count.
- A16: citations: publishClient features5.js:273, wrapper :275, clientMake :289, netFlush features13.js:46-51.
- A18: the fallback needs one plan rule (the Wall tool's ending double click must still end the line while locked; fallback test: 3 walls saved, not 4); tell the owner that with the lock the plan also waits after every wall.
- A19: the repair runs only under publishClient's own conditions (not shared view, not admin view, person may manage).

## Plan
- PL1: "owned by the picked-up room" = the openings the list rule gives that room as own on the old walls before the move (not plan.op[].owner). Tests with owner null and with a duplicated apartment.
- PL2: wlRepair saves and speaks only when (a), (b) or (c) has something to do; otherwise it only notes the plan as checked. Test: Edit on an undamaged walled plan -> no write, no message. New 3.3 item: at the first wall save of a plan that 3.2 converted with a room's typed doors/windows only partly placed, the placed ones are counted twice (features30.js:232-237 against :229).
- PL3: "three places" (conversion wrapper :232-237 also writes lists).
- PL4: add two rare cases (first save is a room pick-up; room opened then closed in separate saves).
- PL5: test fixture: the sample house as 3.2 imported it with floor L1 duplicated (the sample has only L1 and an empty Roof); the re-open step uses a fresh copy of the fixture.
- PL7: as Q3/Undo above; repair message ending reworded ("Undo takes this back. It is made again the next time the app is loaded and this plan is opened in Edit.").
- PL8: decision 17: pressing Edit on a floor that is already walls also converts apartments on it that are not walls yet; until then the floor's and building's line says "{n} apartments on this floor are not walls yet and are not counted". Line 35: if an apartment is refused during a floor's conversion the floor is not converted either and the message names the apartment. Correct the sentence "Pressing Edit on a floor turns the floor and all its apartments into walls".
- PL10: citations: wlOpRooms features30.js:220-222 (list logic :223-230), plBind pointer-down features27.js:212-220, up handler :232-245.

## Money / papers
- BC0: line 31: the heading is drawn from the person's real right to change the paid state (the value canWrite had before renderSite's override at features3.js:677), for paid and unpaid alike; add an Accounting-manager member to d5_cert_acc; note for 3.3 that the Accounting manager cannot mark a certificate paid.
- BC1: decision 8 made true: every paper's text is passed through one latinDigits() function just before it is saved (the .html save sites; Excel heading date too), mapping Arabic-Indic and Persian digits and ٬ ٫ to Latin. Assertion: Arabic app with the switch on, saved tender and certificate hold no Arabic-Indic digit.
- BC5/P7: line 23 gains a narrow "Change rate" action on an existing supplier payment (one field fx, no money moved, same right as Pay supplier, logged; new strings), so the accountant's hand task has a remedy and a wrong rate on a new payment can be corrected.
- BC7: under the recommended tender option the WhatsApp bill message takes its trade amounts (and a Rounding line when there is one) from the same printed tender lines, so the two client-facing texts agree (state what happens under options B and C).

## Rooms (implemented in rule v3)
Leftovers for 3.3: "Bathroom lobby", "WC lobby" (bathroom), "Retail store" (store), "BR-2" (no type), "Terrace kitchen" (balcony), "Study hall" (living).
Design text to correct: decisions 27/28, section 11 (rule steps; word lists via roomwords.json; the risk note near old line 1242: only the \b test does not work for these scripts), counts (142 -> 262 rows; 209 -> 213 of 215; third check's names 213 of 215, with the honest note that v3 words were added for these very names so a fresh list would score lower).

## Non-goals to add (3.3)
Saturday wage import; Room tool list rebuild; double count at first save after a partial conversion; Accounting manager cannot mark a certificate paid; room-name leftovers.
