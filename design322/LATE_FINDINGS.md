# What the testers of the second half found on c6ba08c (22 Dec 2026), as they wrote it. Every point was judged by the coordinator and corrected in r322-j (762ca1c, fbe6d4a, 7f91893) unless a line below says otherwise.

## late_money
1. [critical] 6a85ad6 (a closed wage account is not paid again)
   where: boq/features9.js:155 (settled) and :161 (payRow) / payCalc; Cash book & payroll > Workers & payroll, week list and "Pay all"
   problem: One more half day after an account was closed makes the whole closed week due again, not only the new half day. Someone settled outside the app (which is how the close window describes its use) is offered for payment a second time, also inside "Pay all".
   seen: State s8, as the accountant. Setup: I removed Hama Rashid's wage payment from the test data and he is marked as left. "Close his account" with 5.5 days (IQD 165,000; closedDays 5.5 is stored). His row says closed and there is nothing to pay. Then I corrected Dec 3 from half day to P. The row now shows 6 days, 180,000, advance 50,000, net IQD 130,000 with a Pay button, and "Pay all" asks "5 workers · IQD 235,000" including "Hama Rashid IQD 130,000". Only 0.5 day = IQD 15,000 is new since the closing. Setting the day back to a half closes the row again. money.md decides only that more open days than closedDays bring him back on the list, not that the closed days are due again. Script: S/check322/late_money/closed2.js
   his idea: Make due only the days above closedDays (gross and advance worked out on the difference), or show "5.5 days closed, 0.5 day new" and keep the row out of "Pay all" until somebody confirms the amount.
2. [critical] ea4b5d3 (payments only for those who may see them; OWNER 18c)
   where: boq/features3.js:499 (logAct "Labour payment"), boq/features2.js:33 ("Issued certificate"), filter LOG_CASH at features2.js:38-39. Read in code only: Purchase (features3.js, features24.js:162), "Price from quote" / "Supplier quote" (features5.js), "Price check" (features24.js:86)
   problem: "Recent activity" on the Building page still shows amounts of labour payments and certificates to a person who has neither the cash book nor the certificates right. These log entries carry no `need` and their names are not in LOG_CASH.
   seen: State s8: the owner recorded a labour payment of 777,000 (Site control > Labour > + Payment). A person with only the rights prices + boq (no cash, payroll, certs or site control tab) then reads on the Building page: "Labour payment · IQD 777,000" and "Issued certificate IPC 1 · IQD 6,454,683". Entries that carry a `need` (cash book, payroll) stay hidden from the same person. The purchase, quote and price-check entries I only read in the code; I did not see them on screen. Script: S/check322/late_money/log1.js
   his idea: Give these logAct calls their need (cash for labour payments, certs for certificates, the matching right for purchases, quotes and price checks) and add their names to the filter for entries already stored without a need.
3. [important] d288d48 (Expand repeats)
   where: boq/features23.js:29 (mrPrior) and boq/rules_core.js:273 (concShare): both compare only m.loc === place; standsFor / placeCopies are used for reports and costs only
   problem: After "Expand repeats" the material requests already sent for all copies count for the first copy only. The request window suggests the same materials again for every other copy, so they can be asked for and bought twice. The question before expanding speaks only of reports.
   seen: villa1, ground floor x2 and Type A x2, so the Hall stands for 4. Request window, Floor Tiling, Hall: "This place stands for 4 equal ones", one place needs 46 tiles, 37 skirting, 7 bags adhesive, 13.2 kg grout. I asked for all four (184 / 148 / 28 / 52.8) and sent it; the window then suggests nothing. After Expand: "Ground floor › Type A" still suggests nothing, but "Ground floor › Type A (2)", "Ground floor (2) › Type A" and "Ground floor (2) › Type A (2)" each suggest 46 / 37 / 7 / 13.2 again, together 138 tiles, 111 skirting and 21 bags too much. Not run on 3.2.1. Script: S/check322/late_money/exp1.js
   his idea: Count a request sent before the expansion for every copy, as siteAgg does for reports: standsFor(m.loc, m.createdAt, copies), quantity divided by the number of copies, in mrPrior and concShare. Or say in the question before expanding that requests are not carried over.
4. [minor] d288d48 (Expand repeats) and the list of amounts for a currency change
   where: boq/money_core.js:38-39 (PLAIN for floors, units, rooms); tests_mr/si4_expand, step "new apartments"
   problem: The new field cp (copies) is missing from the lists in money_core.js, so the project's own test fails at the frozen commit. In the app itself it does no harm (moneyUnknown ignores it without `all`).
   seen: Run against the jf page with MR_NOW=2026-12-02T10:30:00Z: "FAIL si4_expand [new apartments]: money_core.js does not know: units.cp[], rooms.cp[], floors.cp[]". The steps before it pass.
   his idea: Add cp[] to the PLAIN lists of floors, units and rooms, and a case for it in boq/tests/money_core.test.js.
5. [minor] d288d48 (a report sent before Expand goes on counting for every copy)
   where: boq/features3.js:394 (correction form, ctx.rep)
   problem: When a report sent before Expand is corrected afterwards, the form no longer says that it stands for several places and shows the estimate of one hall, although what is typed is still shared over all four copies.
   seen: Phone, report for the Hall x4 with 20 bags. Correct before Expand: "This place stands for 4 equal ones", estimate for all four (184 tiles, 27 bags). Correct after Expand: no such sentence, estimate of one hall, while the 20 bags and the percentage still count for all four copies, a quarter each. Someone who corrects 20 down to one hall's amount makes all four wrong. Script: S/check322/late_money/corr.js
   his idea: For a corrected report take the number of copies from standsFor(rep.loc, rep.createdAt, copies) and show the sentence and the estimate for that many.
6. [minor] 50f032f (request window with repeated places)
   where: boq/features23.js, paint of the request lines: left>0
   problem: A material that was already asked for in full can stay ticked with quantity 0, left over from rounding to 2 decimals. The same comparison is in the 3.2.1 code.
   seen: After asking for exactly the suggested total (4 x 13.2 kg = 52.8 kg grout) the window opens again with "Tile grout" ticked and quantity 0. Script: S/check322/late_money/exp1.js
   his idea: Compare the rounded quantity: mrQty(left) > 0.

## late_saving
1. [critical] new site link (df3c5b7) + Undo
   where: boq/features4.js doUndo (about line 124: `ref.set(op.old)`, or the update of every field that differs); boq/features3.js:661-678 resetSite / siteClear
   problem: Undo of an ordinary room change puts the whole old project record back, including the old site link. When the site link was reset in another window or on another device after that change, one Undo points the project back at the old link, which 3.2.2 has already emptied. All site records (reports, attendance, store, deliveries and so on) are gone from the office. The new link that was just sent out is an orphan, and the old link, which must stay shut, is published again.
   seen: check322/late_saving/t1.js part undo_tab2 (state s8, owner). Window A: length of the living room 5.5 to 6. Window B: Reset the site link, result 22 records at the new link and 0 at the old one. Window A: Undo, 'Undone · 2 changes'. The project record holds the OLD key again, w/<old>/x/meta and c0 are written again, and the office shows 0 site reports. After reload it is still the old key and still 0 reports. The same step in page_321x.html also turns the key back, but there the old link still held 19 records, so the reports could still be found. Room changes and totals are one Undo step ('rooms/<id>','x/meta'), so any room edit is enough.
   his idea: Undo must not touch fields its own action did not change. Keep in each step what the action wrote (old and new value per field) and put back only the fields that still hold the new value. At the least, never put back siteKey, siteOld, siteChunks, siteV, shareKey, teamKey, curs, fx, convJob or conc* on the project record. resetSite should also empty UNDO/REDO.
2. [critical] Reset invite link + Undo opens the project to removed people again
   where: boq/features.js:616 resetTeam (steps recorded, UNDO not cleared, ugMute not set); boq/features4.js doUndo
   problem: 'Reset link (remove all editors)' is recorded as an Undo step because the emptying of the old place goes through the recorded writes. One Undo writes the whole project, with prices, back under the old invite link. Everyone who was removed can open it again. The owner is told 'Undone' and sees no difference.
   seen: t1.js part team_reset_undo (s8, owner): change a room, reset the invite link, old place has 0 records. Undo says 'Undone · 230 changes'; 229 records and the project record are back under the old key, and the owner's screen and server record at the new place are unchanged (length still 6). Then signed in as u_acc, who was removed by the reset and still holds the old key: the card shows 'Tender price IQD 273,152,287', and opening it gives root t/<old key>, 8 rooms and all prices.
   his idea: Run resetTeam (copy, new key, emptying) under ugMute, and empty UNDO/REDO when projRoot changes.
3. [critical] Create invite link + Undo makes two projects
   where: boq/features.js:603-615 makeTeam; callers boq/actions.js:1050, boq/features10.js:137, boq/features3.js:642
   problem: Creating the invite link is recorded as one Undo step. One Undo overwrites the record that points to the team project with the old project and puts the old records back. The key of the team project is then gone from the owner's list. The people he invited work in a copy the owner no longer sees, and he works in another one.
   seen: t1.js part undo_team (state s1c, the owner's own project). After 'Create invite link' the own record is {kind:'teamref',key:…} and Undo is active with a step of 167 records. Undo says 'Undone · 167 changes'. The own record is {kind:'project',…} again, the project opens from u/u_owner/p/…, and the complete team copy still stands under t/<key>, which nothing of the owner points to. The same happens in page_321x.html, so the fault is older than these commits. The invite link is also made silently when the first person with prices is added.
   his idea: The same as for resetTeam: ugMute around the whole action, and empty UNDO/REDO when projRoot changes.
4. [critical] Create invite link while the signal drops (0d6617b): later work is lost
   where: boq/features.js:603-615 makeTeam: the teamref is written, then `await wipeProject(from,true)`, and only then `projRoot=to`. resetTeam has the same order (line 616).
   problem: When the server cannot be reached while the old place is being emptied, wipeProject throws. The list already points to the team project, but the open page keeps working in the old place. Everything entered from then on goes there and is reported as sent. After the project is opened again it is gone from the screen. The waiting deletions also go on emptying the old place.
   seen: t1.js part team_cut (s1c): Create invite link; h.down as soon as the own record is a teamref. The person sees 'No connection. This could not be opened. Try again when the signal returns.' and the project stays open with projRoot = the old place. Signal back: rename Living room to 'After the cut'. The badge counts 137 waiting down to 0. The new name is stored only at u/u_owner/p/…/rooms/…, and the room in the team project is still 'Living room'. After reload and opening the project the name is 'Living room'. page_321x.html run through the same steps switched to the team project, and the new name was stored there. Picture: check322/late_saving/team_cut.png.
   his idea: Set projRoot=to, P.teamKey and P.teamOwner directly after the teamref (or the new key) is confirmed by the server, before the emptying. Emptying is the last step, and an error in it must not stop the action; resume it later as siteClear does.
5. [important] Undo takes back what others changed meanwhile, against the comment in the code
   where: boq/features4.js doUndo, the line with the comment 'only what differs: what others wrote in the record meanwhile stays'
   problem: What is put back is every field that differs from my old copy of the whole record, not only the fields my change touched. A colleague's later work in the same room, or in the project record (exchange rate and other settings), is turned back without a word. Money figures then use the old rate.
   seen: t1.js part undo_rate: window A changes a room length; window B types the rate 1400 (stored, 1400). Undo in A says 'Undone · 2 changes', length 5.5 and rate 1315. Part undo_two_online: my change is the name 'Diwan'; then a colleague's length 9 and a note are written in the same room; Undo gives name 'Living room', length 5.5, note gone. 3.2.1 behaves the same for the room, but 3.2.2 claims to have repaired it.
   his idea: As in the first finding: undo per field, and only where the field still holds what my change wrote. If something else stands there, leave it and say so.
6. [important] After 'Reset the site link' Undo is stuck for good
   where: boq/features3.js resetSite writes siteChunks:0, then publishSite() updates siteChunks outside ugMute; boq/features4.js doUndo calls publishSite() without waiting, so its write is recorded as a new step
   problem: After a reset every press of Undo says 'Undone · 1 change', but nothing is undone. The step it takes back is the app's own counter, which is written and recorded again at once. The earlier changes of the person can never be reached.
   seen: t1.js part stuck (s8): room length 5.5 to 6, reset the site link, then Undo five times. Each time: 'Undone · 1 change', length still 6, and the same 2 steps left. In 3.2.1 (part undo_site) the second press reached the earlier change.
   his idea: Put the siteChunks update in publishSite under ugMute, as is done for siteV one line below. Empty UNDO/REDO in resetSite, because the earlier steps hold the old key. Do not repair only the counter: then the next Undo reaches the step that turns the link back (first finding).
7. [important] A value typed into a certificate that another device has issued (4d98647)
   where: boq/actions.js:956 certDraft, used at lines 913, 916 and 919
   problem: The new check looks only at the certificate in this page's memory. If it was issued on another device or in another window, the boxes are still open here. A percentage or penalty is written into the issued certificate without any message. The issued paper keeps its figures, but the next certificate takes the changed percentages as 'done before': its rows show no work in this period while the amount to pay contains it.
   seen: t1.js part cert_two (s8 without certificates): draft with 50% on the first row in window A; window B issues it (net IQD 4,162,202). Window A types 90% on the second row and a penalty of 777,000: no message, and the record is {status:'issued', pct:[50,90], penalties:777000, netP 4,162,201.56}. Next certificate, first rows: 'Porcelain floor tile 50% … 0 now' and 'Tile skirting 90% IQD 5,898,182, 0 now', but 'Gross value to date 10,279,447, less penalties 777,000, less previously certified 4,162,202, amount payable IQD 4,826,273'. Pictures: check322/late_saving/cert_two.png and cert_two_next.png.
   his idea: Before the write, read the certificate from the server when there is signal, and refuse with the same sentence when it is issued, then read the screen again. For a waiting change, look when the list is sent, and move it to 'Not saved' when the certificate was issued meanwhile. In the next certificate, take the earlier percentages from what was fixed at issue (pp/ov), not from pct.
8. [important] 'Try again' on a change to a new record that is still refused (0d6617b)
   where: boq/oq_core.js retry (`if(up) await retry(up.id)`) with oqAgain, ask:'gone'; boq/features13.js:117 and 124
   problem: When a new record and a change to it are both under 'Not saved' and the person presses Try again on the change while the server still refuses the new record, the app says 'This record is not there any more, so the change cannot be saved'. That is untrue: it was never there. The Try again button of the change disappears for good. When the new record is accepted later, the change stays behind and the record is saved without it.
   seen: node check322/late_saving/u1.js on boq/oq_core.js: set {name:'Room'} and update {name:'Diwan'} both refused. retry(update) while still refused leaves the update with ask='gone'. The server then accepts, retry(set): the server has name 'Room', and the update is still listed with ask='gone', for which features13.js:124 draws no Try again button. This was a unit check of the list; I did not click it in the browser.
   his idea: In retry: when the nested new record was refused again, stop, leave the change as it was and show the reason of the new record. In the list, 'gone' must only be set when no refused or waiting `set` for the same path exists. Look again each time the window opens.
9. [minor] Emptying the old site link is not always finished after opening again (one failure in three runs)
   where: tests_mr/s9_sitelink.js cut_clear; boq/features3.js siteClear, called from boq/features9.js:353 saveSummary
   problem: Once, the rest at the old link was still there 60 seconds after the project had been opened again. I could not repeat it.
   seen: Full run of s9_sitelink.js: 'FAIL cut_clear: the rest is cleared'. Two single runs afterwards passed. The machine was loaded in the first run, so it may be only slowness. siteClear returns without a second try when something is waiting (OQ.length), and it then depends on the next saveSummary.
   his idea: Look once whether siteClear is tried again when the waiting list has been sent. If yes, give the test more time.

## doors
1. [critical] An issued certificate is overwritten from a page left open on another device
   where: boq/actions.js:919 (certPct), boq/features.js:438-463 (issueCert). Same in 3.2.1.
   problem: Only the first certificate of a project is read again before it is issued. For every later one, a page that still shows the draft can change the percentages of a certificate that is already issued. It can then issue it again with another amount, and no message appears.
   seen: State s8, two people with the right to edit certificates, both with draft IPC 2 open. Device 2 sets one line to 50% and issues: stored payP is IQD 1,664,881. Device 1 still shows the draft and types 10%. The percentages of the ISSUED record change (sum 105 -> 65). Device 1 presses Issue: 'IPC 2: IQD -1,664,881. After issuing, its percentages are locked.' The stored payP becomes -1,664,880.63 and the message is 'Certificate issued'. Script: S/check322/doors/certdup.js. The live 3.2.1 page does the same (old_certdup.out).
   his idea: Read the certificate again before certPct writes and before issueCert, for every certificate and not only the first. If it is no longer a draft, or its lines changed, write nothing, show 'Changed on another device. Check the list again.' and draw the screen again.
2. [critical] Undo takes back another person's change in the same record
   where: boq/features4.js:128 (doUndo). The comment there says 'only what differs: what others wrote in the record meanwhile stays'.
   problem: Undo compares the whole old record with the present one and puts back every field that differs. That includes fields another person changed afterwards. The message only says 'Undone'. The contract price can change this way, and a certificate that somebody else issued becomes a draft again.
   seen: (a) over.js: A changes the project location. B then sets Profit from 10 to 20 on the bill. A presses Undo. Stored: the location is back, and profit is 10 again. (b) undo2.js: A types a percentage in draft IPC 2. B issues it (payP IQD 311,293). A presses Undo: IPC 2 is stored as 'draft' without an amount. Case (b) is the same in 3.2.1. In case (a) on 3.2.1, the first Undo left both location and profit unchanged ('Undone · 1 change').
   his idea: Keep in each Undo step which fields this person's write changed, with old and new value. Put back only those fields, and only where the present value is still the one he wrote. Otherwise say 'Changed on another device'. Never undo a certificate that was issued since.
3. [critical] Editing one project box writes all four and wipes a colleague's change
   where: boq/actions.js:880-882 (CHG.projField). Same in 3.2.1.
   problem: Project name, client, location and default wall height are saved together from what this screen shows. A person who corrects the client name on a page opened earlier puts the old wall height, location and name back. No message appears. New rooms, and lines without their own height, then use the wrong height.
   seen: over.js, state s8, two people. A sets the default wall height from 2.8 to 3.4 (stored 3.4). B, whose page was open before, only corrects the client name. Stored: client is the new one, wall height is 2.8 again. dbl.js: a new location is lost in the same way. The live 3.2.1 page gives the same result (old_over.out).
   his idea: In projField write only the box that was changed (use the element's id).
4. [critical] The same supplier debt, or the same subcontractor balance, can be paid from two devices with no warning
   where: boq/features25.js:96-109 (mrPaySupplier), boq/features5.js:215-222 (subPay). Same in 3.2.1.
   problem: In 3.2.2, certificate receipts and payroll read the payments again before saving and stop if they changed. Supplier payments and subcontractor payments do not, so the money is recorded twice.
   seen: dup1.js, state s8, two people, both windows open. Supplier: both windows show 777,000 owed; both save; two payments of 777,000 are stored and both see 'Payment recorded'. Subcontractor Hawre Tiling, balance IQD 3,840,000: two payments of 3,840,000 are stored and both see 'Payment saved'. Same result on 3.2.1 (old_dup1.out).
   his idea: Do as payRead/PAY_MOVED does: read supPays/purchases and subPays again when Save is pressed. If the open amount differs from the one shown, save nothing and show 'Changed on another device. Check the list again.'
5. [important] The backup file gives a buyer everything he may not see, and the keys of the client page and the site app
   where: boq/features4.js:150-160 (BK_COLS, backupAllowed, backupFile). Same rule in 3.2.1.
   problem: Everyone who sees prices and may export gets 'Download project backup'. The file holds all lists whatever the person's rights are: wages by worker, advances, money received, certificates, profit, the activity log, and the project record with clientKey, siteKey and teamKey. A buyer has no tab for payroll, cash, certificates or bill, yet he can read all of it in the file.
   seen: backup.js as the buyer (tabs: purchase, control, material requests, team, schedule, diary, docs). The menu shows 'Download project backup'. The downloaded file has wagePays:5 (for example gross 150000, deduct 50000, net 100000 for one worker), workers:5, advances:1, receipts:2 (the client's advance of 50,000,000), certs:1, log:216, profitPct 10, sum with direct cost, and siteKey, teamKey and clientKey.
   his idea: Offer the backup only to the owner and people who hold all view rights, or leave out the lists the person's rights do not open. Leave clientKey, siteKey, teamKey and shareKey out of the file; restore removes them anyway.
6. [important] The copy behind a view-only link holds the whole project record: cost, wages, money received and the keys of the other links
   where: boq/actions.js:998-1013 (publishShare). Same in 3.2.1; 3.2.2 adds more internal fields (__clSig, __clVos, siteV, progNote, concChk).
   problem: The share window promises that the person sees 'this project only: rooms, bill and purchase list'. The page does show only that. But the stored copy he is allowed to read contains the project record minus only shareKey, shareChunks and id. Anyone who opens the record instead of the page reads internal money figures and the key of the client page.
   seen: leak_share.js: sh/<key>/x/meta.project holds teamKey, clientKey, siteKey, sum (contract, direct cost, received 56,454,683, spent 12,234,688, unpaid), wages {_default:30000}, matPrices, fuelPrice, contPct, ohPct, profitPct, teamOwner. The view-only page itself held: a direct change to cash, site, control, team, docs or versions falls back to the bill. OWNER 18b covers another project's lines, not this.
   his idea: Publish only a named list of fields the view needs (name, client, location, currencies, rate, scope, wall height, and only the totals that are shown). Renew the old copies when the project is opened, as 18b does.
7. [important] A correction to a report the office already rejected says 'Correction saved' but does not count
   where: boq/features3.js:337-350 (repPut, repWithdraw). New in 3.2.2.
   problem: The correction is written from what the phone has in memory, and the stored report is not read again. If the office rejected it meanwhile, the engineer is told it is saved, yet the report stays rejected and does not count.
   seen: corr.js: the engineer's page is open and the office presses Reject. The engineer opens My reports, Correct, writes a note and saves. He sees 'Correction saved', and the report still looks normal with Correct and Withdraw. Stored: status 'rejected', rev 2.
   his idea: Read the report again in repPut and repWithdraw. If its status changed, show it as rejected and say the correction was not taken (or set it to waiting again, if that is wanted).
8. [important] Two phones of the same sender: the first correction disappears from the history
   where: boq/features3.js:337-347 (repPut). New in 3.2.2.
   problem: rev and hist are built from the phone's memory. A second correction from another phone overwrites the first one, and the first is not kept in the report's history.
   seen: corr.js: both phones have the same report open. Phone 1 saves note NOTE-ONE, phone 2 saves NOTE-TWO. Stored: rev 1, and the history holds only the original. NOTE-ONE is nowhere, although the person saw 'Correction saved'.
   his idea: Read the report again before saving. If rev moved, add to the fresh history and number, or show the newer version first.
9. [minor] Two certificates or two variations with the same number
   where: boq/features.js:433-437 (newCert), boq/features2.js:222-223 (editVariation, no = variations.length+1). Same in 3.2.1.
   problem: The next number is taken from memory, so two people working at once both make No. 2.
   seen: certdup.js: New certificate pressed on two devices stores two certificates No. 2. New variation on two devices stores two VO 2.
   his idea: Read the list again before giving the number, and use highest + 1 for variations too.
10. [minor] The viewer of a view-only link is called 'Project manager'
   where: Top line of the project opened from a view-only link. Same in 3.2.1.
   problem: The line at the top reads 'Team project · Project manager' for an outsider who may only look.
   seen: share_view.js, u_client opening the view-only link.
   his idea: Show 'View only' there when the project is open through a share link.

## joints
1. [critical] Two projects tapped one after the other: the second project shows and stores the figures of the first
   where: boq/actions.js:848 (openProject action does not return the promise, so nothing holds the cards while one opens); actions.js:65 openProject, app.js:209 loadProjectData and features10.js:52 resolveRole write their answers without checking that this project is still the one being opened
   problem: On a slow line a person taps a large project, sees nothing happen, and taps another one while the cards are still there. If the lists of the first project arrive last, the page carries the name of the second project with the rooms, lines and price of the first. The next change stores these wrong figures in the second project's record and on its Home card. This is not caused by the joining: the wrong page also appears on 3.2.1 (saving was not repeated there).
   seen: Script S/check322/joints/race.js, race2.js (local mock data). Home with 'Ankawa Residence - Block A' and 'Small villa'. The lists of the team project were delayed by 3.5 s more than the others. Tap Ankawa, 1.3 s later tap Small villa: the page shows 'Small villa' with 64 rooms, 155 lines and IQD 232,075,010, all belonging to Ankawa. Then typing profit 10 in the Bill tab stored in Small villa's record grandTotal 255,282,511.44, totalArea 778.96, roomCount 64. Its Home card reads 'Small villa ... Tender price IQD 255,282,511, 779 m2, 64 rooms'. With the same delay for every call (300 ms; gaps 600, 1000, 1600 ms; both orders) the result was right, so it needs answers that come back in another order. With other delays, one run of the new version showed 'You have no access to this project' for the person's own Small villa. No decision or known point about it was found in RULINGS, OWNER, FOUND or MINORS.
   his idea: Number each opening. After every await in openProject, loadProjectData and resolveRole, stop if a later opening has started, and fill the global lists only at the end. In addition return the promise from the openProject action so that the cards are held while one project opens. Add a test in which the first project's lists answer last.
2. [important] The project's own test si4_expand fails in the frozen copy: the money list does not know the new field cp
   where: boq/actions.js:216 (copyOf writes cp:[id,when] on floors, apartments and rooms during Expand repeats) and boq/money_core.js (cp is not in PLAIN)
   problem: This is a real joint between two parts. One part added the mark 'cp' to the copies made by Expand repeats; another part demands that every number in a project is listed in money_core.js. After the join nobody added cp, so the money guard fails in every test that expands repeats. No wrong amount for a user: the check used by the screen (without the third argument) returns nothing for cp, so Change currencies is not blocked. It is rated important because the full test run cannot be green, not because a user would meet it.
   seen: MR_URL=.../wt/jf/page.html node -r tests_mr/shiftdate.js tests_mr/si4_expand.js gives 'FAIL si4_expand [new apartments]: ASSERT FAILED: money_core.js does not know: units.cp[], rooms.cp[], floors.cp[]', exit 1. The same message ended my own runs memo.js d and old.js. In node: moneyUnknown('units',{repeat:1,cp:['abc',1796207408960]},true) = ['cp[]'], without true = []. The word cp does not occur in money_core.js of jf. The other work copy wt/j has uncommitted changes in money_core.js, so this may already be in hand there.
   his idea: Add cp to the PLAIN lists of floors, units and rooms in money_core.js, then run si4_expand and every other test that expands repeats again.
3. [minor] Dates printed as they are stored (2026-12-01) beside dates written out (Dec 1, 2026)
   where: Papers: features4.js:259 (certificate), features2.js:430 (certificate Excel), features5.js:228 (subcontractor statement). Client page: features5.js:346. Screens: features.js:428, features2.js:382, 422, 570, 633, features3.js:485, features5.js:121, 198, 246, features9.js:85, features11.js:89, features12.js:65, features25.js:67, 94; also the reminder message features25.js:110
   problem: The rule is fmtDate on every screen and paper, and What's new promises that numbers and dates look the same everywhere. These places print the stored text, so one page shows two kinds of date and the stored one does not follow the language.
   seen: Seen on the client page of my own project: 'IPC 1 2026-12-02 · 40% complete ... Paid Dec 2, 2026' and 'Addition · 2026-12-02', under 'Updated Dec 2, 2026'. Seen in the site app, Store: 'Recent store movements' shows 2026-12-02 while the request above it says 'needed by Dec 6, 2026'. The certificate paper prints 'Date: 2026-12-01' and 'issued Dec 1, 2026' together. The remaining places were found by reading the lines named here. No decision about it was found in the design files.
   his idea: Put these places through fmtDate (keep the stored form only in value= of date boxes and in file names), and add a source test that refuses h(x.date) outside input fields.
4. [minor] Cash book: 'Still to receive' never reaches zero when tax is held back
   where: boq/features9.js renderBook, tile 'Still to receive'; boq/cert_core.js:93 stillToCome (takes off only the payable amounts, after tax)
   problem: After the last certificate at 100% is issued and paid in full, the tile still shows the tax the client held back as money still to come. Nobody will pay it. By reading the notes on MINORS 24, the formula (contract minus receipts) is as old as 3.2.1; I did not run this case on 3.2.1.
   seen: My project (S/check322/joints/wh.js, stages d and e): contract with variation IQD 16,387,597 + $ 6,534.56, tax 3%, both certificates shown as Paid, received IQD 15,939,132 + $ 6,358.13. The tile says 'Still to receive IQD 448,465 + $ 176.43', which is exactly 3% of the net IQD 14,948,837 + $ 5,881.10. The design files speak about tax on certificates and about the other currency in this tile, but not about this.
   his idea: Take the tax held back on issued certificates off the amount, or name it in the small line under the tile ('of which tax held back: ...'). The owner may want to decide which.

## boqapps
1. [important] Online BOQ app: reports to support reach nobody
   where: boq/features20.js:123-133 (report window and its thank-you text) with the server rule in supabase/migrations/20261222000004_boq_web_own_address.sql; boq/web_late.js webAdmin()
   problem: "Report a problem" and "Send to support" (also offered on the card of a refused save) answer "Your report was sent to the support team. You will see the answer under My reports". In the online app the report is saved only among the person's own rows, which the server rule lets nobody else read, and the admin panel lists accounts only. The owner never sees it and the person waits for an answer that cannot come. This is older behaviour, not new in 3.2.2. I did not find it written down as a known limit.
   seen: Steps: signed in as a normal person, sent a report, saw the thank-you text. The row was at u/<own id>/fb/<id>. Signed in as admin: no report in the menu or in "User accounts" (check322/boqapps/w11.js, pic/w11_sent.png, pic/w11_admin.png). My local PostgreSQL 16 test shows that another account, the admin included, cannot read those rows (w/tests_mr/own_rules.sh).
   his idea: Give the admin a way to read and answer reports (own table or admin function), or in the online build open WhatsApp/e-mail to the owner. Until then change the text so that it does not promise an answer.
2. [important] Backup of the full app restored in a BOQ app silently leaves out 17 kinds of records
   where: boq/features4.js:150 (BK_COLS) and the restore function under it; boq/actions.js:99 (SUBCOLS); the additional names are added only in features5, 9, 10, 12, 17, 19 and 22, which are not in the BOQ builds
   problem: Restoring a full-app backup in the BOQ app says "Backup restored", but quotes, subcontractors and their payments, equipment and its log, receipts, expenses, workers, advances, wage payments, documents, office tasks, guarantees, meetings, price checks, invoices and supplier payments are not in the copy. Certificates, variations, diary, purchases and tasks are kept. A new backup made from the copy lacks them too, so somebody who goes full app -> BOQ app -> full app loses them without a word. The original project and the original file are not harmed. The BOQ design promises only the direction BOQ -> full app, but docs/2026-12-15-boq-edition-log.md:15 says the names were kept unchanged so that backups stay compatible, which is not the case here.
   seen: check322/boqapps/w16.js on the online page with tests_mr/out_backup.json, counted after writing had stopped: missing quotes 0/3, subs 0/1, subPays 0/1, equip 0/1, equipLog 0/1, receipts 0/2, expenses 0/3, workers 0/5, advances 0/1, wagePays 0/5, docs 0/2, otasks 0/1, guar 0/2, meet 0/1, pchecks 0/2, invoices 0/2, supPays 0/1. The backup of the copy has the same gaps. The local BOQ app has the same SUBCOLS line (baby-boq.html:4092); I read that one, I did not run it.
   his idea: Keep the complete list of names in both BOQ builds (storage only, nothing shown), or say in the restore window which records are left out.
3. [important] Online BOQ app: texts offer an AI reading that is not there
   where: boq/app.js:504 (Add rooms window) and boq/actions.js:586 (after a plan picture is uploaded)
   problem: The online app has no AI and the button "Read dimensions with AI" is hidden, but the texts tell the person to use it: "Image or PDF: Claude reads the written dimensions, or you set the scale", "Let Claude read the written dimensions, or set the scale and trace rooms yourself", "Scale set. Trace rooms, or let Claude read the dimensions". The person looks for something that does not exist.
   seen: Uploaded a plan picture in the online app with the true content rule: the texts were shown and there was no such button (check322/boqapps/w10.js and w12.js). Older behaviour.
   his idea: When there is no AI, show the text without the part about Claude (4 languages).
4. [minor] Online BOQ app: "Check again" on the waiting page dies when the signal is lost
   where: boq/web_gate.js:122
   problem: The button is switched off first, and an error from loadConfig() is not caught. When the signal is missing for a moment, the button stays grey, no message appears, and it does not come back with the signal. The person must reload the page. The same button serves the pages for a blocked account and for maintenance. The page before the repairs has the same line.
   seen: check322/boqapps/w13.js part "again": account waiting for approval, signal cut, pressed Check again. After 12 s: error text empty, button disabled. Signal back and account approved, 8 s later: still the waiting page and the button still disabled. Unhandled page error "Object". pic/w13_again.png.
   his idea: Put both calls into try/catch and call showError(x), as start() does at lines 164-168.
5. [minor] Words of the big app in the two BOQ apps
   where: boq/features4.js:44 and :177, boq/features20.js:69 and :123, boq/features21.js:195, boq/app.js:385
   problem: Nothing of the big app can be opened, but its words are left: the letterhead window speaks of "printed payment certificates"; the examples in the report window name "the payment certificate" and "access to payroll"; the restore window counts "Certificates"; the window for changing currencies explains "Money already received or paid" and "Do this when nobody else is working in this project"; the home page says projects are private "until you share one" although there is no sharing; a refused save says "Ask your manager" in an app for one person.
   seen: Seen on screen in the online app (check322/boqapps/w10.js, w14.js) and present in baby-boq.html (lines 7151, 8481, 8734, 3171, 8434). Not found as a decision in the logs, OWNER.md, FOUND.md or MINORS.md.
   his idea: Use shorter texts for the BOQ builds, in the way the other hidden parts are cut.
6. [minor] Tests that no longer fit 3.2.2 (the app is right)
   where: tests_mr/b3_shape.js:12 and :18; tests_mr/web_testpage.py
   problem: (1) b3_shape still expects version 3.2.1, so it fails on the 3.2.2 page although FINISH.md plans to run it. (2) The page that web_testpage.py makes has no sign-in session, so the 3.2.2 window "Please sign in again" opens over the home screen and b2_crawl on that page reports buttons it could not press.
   seen: b3 fails on page_boq.html only on the version. A private copy with 3.2.2 (b3x.js) passes on the readable and the protected page. b2_crawl on webpage/page_boq.html: "could not press calc / convert / admin / templates / newProject"; the picture pic/probe.png shows the sign-in window on top.
   his idea: Take the expected version from the build, and let web_testpage.py give the page a signed-in state.

## langs
1. [important] Exchange-rate labels are drawn backwards in Arabic and Kurdish (old, same in 3.2.1)
   where: boq/features21.js:201 and 203 (#ccFxL, window 'Change this project's currencies'); boq/app.js:39 fxLabel and app.js:432 ('Today's rate'); also the price tracker / record prices (features18.js, features21.js), the activity list, the cash-flow note (features2.js:495)
   problem: '1 EUR = ... USD' has no left-to-right mark, so in Arabic and Kurdish it is drawn as 'EUR = ... USD 1'. Read from the right this says '1 USD ... = EUR', the opposite rate, directly over the box where the rate is typed. A person can 'correct' 1.16279 to 0.86, and every converted amount of the project is then wrong.
   seen: Open a project in Arabic or Kurdish, Change currencies..., main USD, second EUR. The label over 1.16279 reads 'EUR = ... USD 1' (pics/ar_phone_dark_w_cur.png, pics/ckb_phone_light_w_cur.png, pics/ckb_desk_dark_w_cur.png). The project head shows 'USD = ... IQD 1' in the same way, and the activity list 'USD = 1,315 IQD 1'. 'Now: 1 USD = 1,315 IQD' in the same window, and the labels of 'Money received', are right. 3.2.1 shows the same (pics/old_ar_cur.png). Wrong typing was not tried through to a saved conversion.
   his idea: Put the rate text in <bdi dir='ltr'> (or the existing ltr() helper) in fxLabel, #ccFxL, the price tracker, the activity list and the cash-flow note.
2. [minor] The refusal in the currency window says 'IPC 1' in Arabic (new in 3.2.2)
   where: boq/features21.js:146 convBlock: 'IPC '+x.ipc
   problem: Everywhere else the certificate is called 'ذرعة 1' in Arabic. The new red message keeps the English short name, which an Iraqi accountant does not see anywhere else.
   seen: pics/ar_phone_dark_w_cur.png and pics/ar_desk_light_w_cur.png: 'سبق إصدار IPC 1 بعملة IQD ...'. Kurdish ('بڕوانامە 1') and Turkish ('Hakediş 1') are right in the pictures.
   his idea: Build the name with T('IPC {0}') before it goes into the sentence (the row exists, dict.txt:976).
3. [minor] The button of 'Re-price this bill' stays English (old, same in 3.2.1)
   where: boq/features18.js:101; no row 'Re-price {0} items' in dict.txt or dict_tr.txt
   problem: The main button of the window reads 'Re-price 1 items' in Arabic, Kurdish and Turkish. In English '1 items' is also wrong.
   seen: pics/ckb_phone_x_reprice.png, pics/ar_desk_x_reprice.png
   his idea: Add the row in all four languages, and a singular form or 'Re-price ({0})'.
4. [minor] The WhatsApp text of a certificate does not add up (old, same lines in 3.2.1)
   where: boq/features4.js:241-248 certWaText
   problem: Materials on site, gross value and retention are left out. The client reads a net value that is larger than the value of the work, with no explanation.
   seen: Certificate 8 with materials on site 2,500,000 and retention 10%, WhatsApp: 'Value of work done to date 15,877,265 / Net value to date 16,539,539' (pics/ar_desk_light_w_wacert.png). The printed certificate shows all rows and is right.
   his idea: Add the rows Materials on site, Gross value to date and Less retention when they are not 0.
5. [minor] English units inside Arabic, Kurdish and Turkish sentences (old)
   where: boq/features3.js:287, 289, 402, 515; boq/features2.js:633
   problem: Units are printed raw in some places and translated in others on the same screen. The default unit when adding a material that is not listed is 'pcs'.
   seen: Kurdish daily reports show '16 pcs', '3 bag', '4.36 kg', '1.12 L', while the store and purchase list show 'دانە', 'کیس', 'کگم', 'لیتر' (pics/ckb_desk_dark_t_control_reports.png). The Arabic daily report shows '2,884 kg' next to 'كغم'.
   his idea: Put the unit through T() at these lines. Keep the stored value in English.
6. [minor] Cash-flow chart on a phone in Arabic: month names lie over each other (old)
   where: Schedule & status, cash-flow charts, 390 px, Arabic
   problem: Long month names overlap, and the label 'المصادق عليه' lies over the month names.
   seen: Schedule tab in Arabic on 390 px: 'تشرين الثاني 26' and 'كانون الأول 26' overlap. 3.2.1 is the same (pics/old_ar_schedule.png).
   his idea: Use short months as numbers (12/26, as Kurdish already has) or draw every second label on a narrow screen.
7. [minor] Schedule on a phone: the word 'weeks' goes to the next line and stands before the % box (old)
   where: boq/features2.js:486
   problem: The unit of the first box falls to the next line and reads as if it belongs to the percentage: 'wk 0 %', 'hft 16 %', 'أسبوع 16 %'.
   seen: pics/en_phone_light_t_schedule.png: '[2]' on one line, 'wk [0] %' on the next. 3.2.1 is the same.
   his idea: Keep each box and its unit together in one span with white-space:nowrap.
8. [minor] Payroll WhatsApp text: the arrow points the wrong way in Arabic and Kurdish (old)
   where: boq/features9.js:262
   problem: The arrow between days and money does not turn in a right-to-left line, so it points from the money back to the days. In lines that start with a Latin name the number of days also moves next to the name: 'Karzan Omar: 5'.
   seen: pics/ar_desk_light_w_paywa.png: 'Karzan Omar: 5 أيام → IQD 194,688'
   his idea: Use ':' or '=' in place of the arrow.
9. [minor] Turkish: two words with the wrong meaning (old rows)
   where: boq/dict_tr.txt:2034 'People|Kişi sayısı' and dict_tr.txt:920 'From|Başlangıç' (used in features10.js:89 and 93, features25.js:24)
   problem: 'Kişi sayısı' means 'number of people', but it is the name of the People tab and list. 'Başlangıç' means 'start', but in the Invoices table the column says who the invoice came from.
   seen: pics/tr_desk_light_t_team_people.png: heading 'Kişi sayısı' over the list of persons. pics/tr_desk_light_t_cash_inv.png: column 'BAŞLANGIÇ' with 'Ambar sorumlusu @rebin.store' under it.
   his idea: 'Kişiler' for People. For the invoice column use a separate key, such as 'Kimden'. The From/To pair in Compare can stay.
10. [minor] First column of the bill is headed 'pieces' in all three languages (old rows)
   where: boq/app.js:673 '<th class=w-no>No.'; dict.txt:734 'No.|عدد|دانە', dict_tr.txt:730 'No.|Adet'
   problem: The row-number column (1, 1.1, 2 ...) is headed 'عدد / دانە / Adet', which means quantity or pieces. The same key is used for the unit 'No.'.
   seen: pics/ckb_desk_dark_t_boq.png and pics/tr_desk_light_t_boq.png: 'دانە' / 'ADET' above 1.1, 2.1. The tender paper has it right in Arabic ('ت').
   his idea: Give the column its own key, translated as on the tender paper (ت / ژ / Sıra).
11. [minor] Different words for the same thing in the new texts
   where: dict.txt and dict_tr.txt, rows named under evidence
   problem: Understandable, but one thing has several names, or a word also means something else. This makes the messages harder to follow.
   seen: Turkish: 'Kopya keşifte sayılır ama planda yer almaz' (dict_tr.txt:3656) uses keşif (estimate) for the bill, which is metraj elsewhere. What's new says 'ek iş' for 'Değişiklik emri' and 'kesilmiş' for 'düzenlenen' hakediş. 'Replace it' = 'Değiştir' (dict_tr.txt:3502) also means edit. Kurdish: the bill is 'لیست' in the currency window ('سەرەتا لیستەکە وەک وەشانێک پاشەکەوت بکە') but 'خشتەی بڕەکان' as a tab. 'پڕۆژە' in 6 rows (1576, 1594, 1599, 1605, 1611, 3077) against 'پرۆژە' in 149. Backup has four names: پاشەکەوت, یەدەگ (also Contingency, row 921), پاشەکەوتی یەدەگ (3141), کۆپی پاڵپشت (3503, 3507). 'هیچ نییە بۆ دان' (3701) is awkward. حیساب and حساب are mixed. Arabic: version is 'النسخة 3.2.2' (3643) and 'الإصدار 3.2' (3904). The Reset site link window is titled 'إعادة إنشاء' while its red button says 'إعادة ضبط' (pics/ar_desk_light_w_resetlink.png). 'Excel' and its translated spelling are mixed in What's new in Arabic and Kurdish.
   his idea: Choose one word each: TR metraj / değişiklik emri / düzenlenen, and 'Yerine koy' for Replace it; KU خشتەی بڕەکان, پرۆژە, one word for backup that is not یەدەگ, and 'هیچ پارەیەک نییە بۆ دان'; AR 'الإصدار' for version, and the same verb in the title and the button of Reset site link.
