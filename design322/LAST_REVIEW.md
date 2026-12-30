# q_money
## repaired
- money 1: yes — Closed days stay closed after a new advance and after 'Working'. Shown in q_money/t1.js: the closed week has no Pay button and no amounts, and a new advance is counted apart from the closed one. Closing again, a half-paid week and a payment that is undone also come out right by reading. New edges are findings 1 to 5.
- money 2: yes — 'Payment received' needs certs or cash (LOG_AT). I compared all logAct calls of 3.2.1 with today's: 'Payment received' was the only sum left open. The new general rule LOG_SUM hides a little too much (finding 6).
- money 3: yes — payFresh reads the workers again, payWorker takes the fresh record, and dueSame compares amounts and currency. The question of 'Close his account' is not checked a second time (finding 2).
- words 2: yes — renderClient writes dayTx(v.date) (features5.js:344). Read only.
- words 3: yes — daysIn played in node with Arabic digits: single day, range, file name, empty and null are right.
- words 4: yes — The schedule tooltip and the head of the certificate Excel file use dayTx. xlsPlain takes the direction marks out of every cell. An empty date stays empty. Read only.
- words 5: yes — 'See what is sent' and the message use the same text (tech in fbForm). Without the tick it is left out. Read only.
- words 6: yes — ODD_SAVE and ERR_SEND have their own BOQ version and rows in the three languages. The old words remain in the BOQ files only as dictionary rows. Read only.
- words 7: yes — Sign and number stand in one left-to-right bdi with a fixed space, the unit outside (features5.js:120). Read only.
- words 8: yes — CONC_USE has a full and a BOQ version, with rows in three languages. Read only.
- words 9: yes — The two rows use 'وثيقة المناقصة' and 'إكسل' / 'ئێکسڵ'. 'وثيقة العطاء' no longer occurs in dict.txt.
## findings

### 1. [critical] money 1, closed wage account: typed deduction and overtime survive the closing
where: boq/features9.js:158-159 (payCalc reads payDraft), :229-230 (wkClose does not clear it), :195 (the field is disabled when a.bal is 0)
problem: What the accountant typed in a week (overtime, 'Advance deducted') stays in payDraft when the account is closed. When a day is added to that week later, the draft is applied to the new day. The settled advance is deducted again, and the overtime of the closed days is paid. The deduction field is disabled because the open balance is 0, so he cannot correct it. Only while the same page stays open.
evidence: q_money/t1.js way a, state s8, accountant, Hama Rashid left with 5.5 unpaid days at 30,000 and an advance of 50,000. Typed deduction 20,000 and 4 h overtime. 'Close his account' asks for 5.5 days, IQD 165,000 (the overtime is not named); stored closedAdv 50,000. Then Dec 4 marked: the row shows 1 day, gross 52,500, deduction 20,000 (field disabled), net 32,500. Pay stored days 1, ot 4, gross 52,500, deduct 20,000, net 32,500. Right would be 30,000, 0, 30,000. Afterwards the advance rest is 30,000 while closedAdv is still 50,000, so by the formula in payBooks 20,000 of the next advance would count as closed.
fix: In wkClose, after saving, delete the entries of payDraft that begin with w.id+'|' (the same in wkOpen). In payCalc also limit the deduction to a.bal when the week holds closed days or the account is closed. Name typed overtime in the closing question or say that it is not included. Add the case to m3_left part g.

### 2. [important] money 1 and 3: closing while another device pays him
where: boq/features9.js:229-230 (wkClose: a is worked out before the question; no second payFresh after it, unlike payWorker and payAll)
problem: If he is paid on another device while the question stands open, the closing stores closedAdv for an advance that this payment has already deducted. closedAdv is then larger than the real rest, and the next advance he gets counts as 'closed with his account'. It is never taken off his wages.
evidence: q_money/t2.js: the question stands open; a second device writes the payment of 5.5 days, 165,000 less 50,000; then OK. Toast 'Saved', stored closedWeeks {2026-11-28: 5.5}, closedAdv 50,000, although the advance was already 0. Then a new advance of 40,000: the register shows '—' and 'IQD 40,000 was closed with his account', and he does not appear in the next week. The 40,000 are lost to the office.
fix: After the confirmation call payFresh again and compare days, amount and balance with what was asked. If they differ: render and PAY_MOVED, as in payWorker. The same for wkOpen.

### 3. [important] money 1: wage currency changed after the closing
where: boq/features9.js:210 (editWorker: closedAdv converted with today's fxRate()) against :153 (the advances are converted with the rate stored with each of them)
problem: The closed part and the advances themselves are converted at different rates. When a closed worker is taken on again with a wage in the other currency, part of the settled advance comes back and is deducted, or part of a new advance disappears.
evidence: q_money/t1.js, advance IQD 50,000 with stored rate 1,310, closed with 5.5 days, then 'Working' at $25. Way b, project rate 1,500: closedAdv 33.33, advance 38.17, so the register shows 4.84 $. One day in the next week: gross 25 $, net 20.16 $, although the advance was fully closed. Way B, project rate 1,150: closedAdv 43.48; a new advance of $10 shows as 4.69 $, so $5.31 of it is lost.
fix: Convert closedAdv in the same proportion as the advances: new closedAdv = old closedAdv × (rest of the advances in the new currency ÷ rest in the old one), both from advanceRest. Or store for the closing which part of each advance was covered. Add both directions to m3_left.

### 4. [important] money 1: closed account that a 3.2.1 phone set back to 'Working'
where: boq/features9.js:210 (leaves sets only leftAt; closedAt is cleared only on the way from Left to Working)
problem: The editWorker of 3.2.1 writes active:true and does not know closedAt. When that worker leaves again in 3.2.2, the old closedAt makes his account closed at once. The office gets no message, he is not on the payroll, and an advance that is really open is shown as closed.
evidence: q_money/t1.js way d: record {active:true, closedAt, closedWeeks {2026-11-28: 5.5}, closedAdv 50,000} as 3.2.1 leaves it, plus a new advance of 80,000. While he works the row shows 'advance balance 80,000 IQD'. Set to 'Left the site' in 3.2.2: no message, no row in that week, register '130,000 IQD closed'. Nobody is told that he still owes 80,000, and there is no 'Paid back' button.
fix: When leaves is true, add OPEN_ACC to d as well (closedAt and closedBy null). closedWeeks and closedAdv stay.

### 5. [minor] 'Open his account again' cannot be found from the week where he was closed
where: boq/features9.js:174 (the button stands only in payNotes, in a week with marks or payments) and :200-204 (Workers list has no such button)
problem: A worker who left also appears in later weeks, with 'Close his account'. Closed there by mistake, he disappears from that page. The list of workers says 'closed' but offers no way back; the button exists only in the weeks in which he worked. Somebody with an advance and no marked day has it nowhere. OWNER.md 5a promises this button.
evidence: q_money/t1.js way c: week of Dec 5, 'Close his account' pressed: his row is gone, the register shows '50,000 IQD closed', and the page holds 0 buttons wkOpen.
fix: Show the same button in the Workers list beside the chip 'closed' (advCell or the acts cell), when ed and w.closedAt.

### 6. [minor] money 2: the activity list hides entries whose name holds a currency
where: boq/features2.js:40-41 (LOG_SUM is tried on every detail, also on names people type)
problem: The rule for unknown actions also catches well-known ones. An item, template, file or task whose name holds a number beside USD, IQD, $ and so on is hidden from everybody without the right 'Cash', also from the person who made it. In the BOQ apps it is hidden from everybody, the owner included, because there every entry that needs a right is hidden. In 3.2.1 these entries were shown.
evidence: q_money/t2.js way log, entries in the form the app writes. Hidden for a person with prices + boq and also for the owner in page_boq_x.html: 'Imported Excel BOQ · Villa Erbil 2026 USD.xlsx · 45', 'Added item · Safe box 500 USD · Room 1', 'Saved template · Villa 350 USD per m2', 'Gave a task · Pay 500 USD to the driver'. Shown beside them: 'Villa plain.xlsx · 46' and 'Safe box · Room 2'.
fix: Use LOG_SUM only for actions that today's versions do not write: add the known ones whose detail is a name (Added item, Edited item, Removed item, Added room, Saved template, Imported Excel BOQ, Gave a task, Added task, Edited task, the document and RFI entries) to LOG_OPEN.

## held
- Closing with and without an advance, with an advance larger than the wages (closedAdv is only the covered part, the rest stays owed), and with 0 days.
- A second closing after new days: shutWeeks counts all unpaid days of all weeks again, and closedAdv is added to and not replaced.
- Closing while a week is half paid; the payment undone afterwards opens only the paid days, and its deduction comes back to the balance.
- Days deleted in a closed week open nothing; a day added opens only that day. A payment of the added day is not offered twice.
- A change of the wage in the same currency after the closing: closed days are stored as days, so nothing comes due again.
- 'Pay all', 'Pay the difference', 'Settle from his advance' and 'Paid back' use the balance without the closed part (read).
- Screen, printed sheet and WhatsApp text use the same rows; fully closed rows are left out of the papers and count 0 in the total. Cash book and Home read only the payments, so a closing moves no money there.
- closedAdv is in the money register and closedWeeks among the numbers that are no money: moneyUnknown gives nothing, and moneyPatch converts closedAdv with the wage.
- A worker without closedWeeks behaves as before. A record of an earlier test build without closedAdv keeps its days closed, only its advance counts as open again.
- Prices, supplier quotes and exchange rates stay visible in the activity list; sums of wages, cash, certificates and variations stay hidden from people without the right.
- The currency window: choosing the present pair or the same currency twice clears the count and locks the button; 'Counting…' appears only while the lists are read (read).
- The changed dictionary rows are present in Arabic, Kurdish and Turkish with the same {0} places.
## not tried
- A change of the project's currencies in the browser with closedAdv. Played in node only: worker in IQD, closed advance of $100 (131,000 IQD at 1,310), IQD becomes USD at 1,500: closedAdv becomes 87.33 while the advance stays $100, so $12.67 would come back. By reading, normal deductions behave the same way, so I did not report it as new. The fix of finding 3 could cover it.
- Rounding by one cent between several converted advances and closedAdv.
- A 3.2.1 page that changes the project's currencies or the wage currency of a worker with closedAdv (3.2.1 does not know the field).
- 'Change rate' on an old advance after the closing: by reading it changes the rest but not closedAdv.
- Global Undo right after 'Close his account'.
- The closed account in Arabic, Kurdish and Turkish and on a phone screen: dictionary rows only read.
- The report window and the concrete card in the BOQ builds, the store movements right-to-left and the client page: read only.
- The online page page_web_x.html was not opened.
- The existing tests were not run, as asked.
# q_saving
## repaired
- money 4: yes — Read in full. A correction (corrAt) or withdrawal (wdAt) of a report is looked at on the server before it is sent: direct, from the waiting list, after a restart of the page and on Try again. If the office has rejected it, nothing is written. The entry stands under Not saved with Copy and Remove only, and the list is read again (oqDone now counts r.ask). Two waiting corrections are each looked at. A change whose answer was lost is recognised (oqStands). Reject and Restore by the office are not held up.
- saving 1: partly — The reported case is closed: how.server hands on a value only when the server gave it, otherwise env.peek asks, or the change waits and is looked at when it is sent. This covers %, date, terms, delete and issue. It is looked at only for 'issued'. A draft that is still a draft on the server is written over as before (finding 2), and the writes of Undo are not looked at (finding 1).
- saving 2: partly — A later issued certificate is found when Undo is pressed and every answer comes quickly. It is not looked at again when the Undo itself waits for a signal, and a payment that arrives while the list is being read is written over (finding 1, tried twice). A part payment does not stop Undo either (finding 3).
- saving 3: partly — Changes made at the old link after copying now come along, field by field. Records deleted at the old link while copying come back at the new one (finding 5, tried). After an interruption a mark made only at the old link can be dropped (finding 6).
- words 1: yes — baseCur is in SHARE_FIELDS and normCur in the shared page reads it. It is only a currency code, and old links are renewed with it when the owner opens the project. Checked by reading; the existing part share_old covers the display.
## findings

### 1. [critical] saving 2: Undo of issuing writes over a certificate that was paid meanwhile, or that a later certificate rests on
where: boq/features4.js doUndo (plan is made from curs before getAll("certs"); then ref[b.act](b.data)); boq/oq_core.js:71 oqPaper (false for op "set" and for status "draft")
problem: Undo of issuing is a "set" of the whole old draft. Payment and later certificates are checked only before that write, never when it is really sent. (a) If the save gets no answer, the set goes into the waiting list and is sent later without any look, also after a restart of the page. (b) If the list of certificates answers slowly, a payment that came in meanwhile is written over, although the list just read already shows it. The set that restores a draft after its first entry in a field (terms, date) has the same gap, because oqPaper ignores every set.
evidence: S/check322/q_saving/t1.js, state s8, IPC 2 issued with IQD 1,664,880.62. Part undo_wait: reads are answered, writes to certs get 'Failed to fetch'. Undo says 'Undone · 1 change' and the list holds ["set","certs/draft2","draft"]. A second device then records the payment (receipt, paidAt, paidBy 'receipt') and issues IPC 3. The signal returns: 'Sent 3 saved changes', 0 refused. Stored: IPC 2 {status:'draft'} without payP and paidAt, IPC 3 issued, the receipt for IPC 2 still there. Part undo_slow: the certs list needs 4 s, the payment is stored after 2 s. Before: issued with paidAt. After: draft, 'Undone · 1 change'.
fix: After getAll, work out ugBack again with the record from L and refuse if it says no. Do not let a change of a certificate's status by Undo or Redo wait: send it directly and say 'No connection. Nothing was undone.' when there is no answer. Or mark it (rest and number), let oqPaper accept it and repeat both checks in attempt. Add both cases to a3_two.

### 2. [critical] saving 1: a percentage typed without signal takes back what another device typed into the same draft
where: boq/actions.js:930 certPct (writes {pct:c.pct}, the whole list); boq/oq_core.js:72 oqShut (looks only for 'issued')
problem: Without an answer certNow works from the memory of the page, and the waiting change holds all percentages of the draft. When it is sent, the server's record is read but compared only with 'issued'. The percentages a colleague entered meanwhile go back to their old values and nobody is told. The next certificate amount is then wrong. The same gap existed before these corrections; with signal the values are merged correctly.
evidence: S/check322/q_saving/t1.js, part type_off, state s8, draft IPC 2. Signal off, line 1 set to 20, 1 change waits. The second device sets line 2 to 77. Signal on: 'Sent 1 saved changes'. Stored: line 1 = 20, line 2 = 15 (the old value), 0 refused, no message.
fix: Let the waiting change carry only the lines that were typed (for example pctSet:{key:value}) and merge them into cur.pct in attempt, where the record has just been read. The same for the moves of percentages in features2.js:370 and certLost. Add the case to a3_two.

### 3. [important] saving 2: Undo of issuing is allowed although part of the certificate is already paid
where: boq/features4.js doUndo; boq/oq_core.js ugBack (o.rest looks only at the certificate); boq/features9.js certMark (paidAt is set only when fully paid)
problem: A part payment is only a receipt with certId and leaves paidAt empty on the certificate. The check 'nothing else has changed' therefore sees nothing, and the certificate the client has partly paid becomes a draft that can be changed or deleted. FOUND 46 is the other order (receipt entered after the Undo).
evidence: S/check322/q_saving/t1.js, part undo_part: A issues IPC 2 (IQD 1,664,880.62). Another device stores a receipt of IQD 500,000 with certId of IPC 2. A presses Undo: 'Undone · 1 change'. Stored: IPC 2 status 'draft', the receipt of 500,000 still points to it, and 'Delete draft' is offered.
fix: In the block that reads all certificates, read receipts too. If one has the certId of this certificate, refuse with a sentence such as 'Money was already received for this certificate, so it stays as it is.' Refuse without an answer as well.

### 4. [important] Reset of the site link while the clearing of an earlier reset still runs: the old link stays open for ever
where: boq/features3.js resetSite (sets siteOld without looking at an unfinished one) and siteClear (returns at once when siteClearing; the first run then writes siteOld:null)
problem: The first reset was interrupted, so the project remembers siteOld and clears in the background when it is opened. If the link is reset again during that time, siteClear for the second old link does nothing, and the first run deletes the note siteOld at its end. The link the owner has just closed goes on working with all its records, and what people enter there is never seen. The app says 'New site link created'.
evidence: S/check322/q_saving/t2.js, part again: first reset with the deletions of s and att failing (21 records left, siteOld set). Page opened again, clearing slowed to 700 ms per call, reset pressed while siteClearing was true. Result: new key, link 1 still has 24 records and its meta, siteOld null. After opening the project again: still 24 records, meta still there.
fix: In resetSite wait for the running clearing, or refuse while siteClearing or P.siteOld is set and finish the old one first. In siteClear write siteOld:null only when the record on the server still holds the key that was cleared.

### 5. [important] saving 3: what was deleted at the old link while copying comes back at the new link, also a removed person
where: boq/features3.js:686 siteClear (goes only through the records that still exist at the old link)
problem: A record that was copied and then deleted at the old link before it is closed stays at the new link. For a person added on site (list m) this means that somebody who was just removed can join again with his code. The map 'had' already holds what is needed to see it.
evidence: S/check322/q_saving/t2.js, part deleted, 50 ms per call: after m/pm1 (Hiwa) and in/in1 (40 bags of cement) had been copied and while the old meta was still there, both were deleted at the old link. The reset ended with 'New site link created'. At the new link both records exist unchanged.
fix: In siteClear, when had is given: for every path in had that is missing at the old link now, delete the copy at the new link if it still equals had. Add it to s9_sitelink part late.

### 6. [minor] saving 3: after an interruption a mark that exists only at the old link can be dropped
where: boq/oq_core.js:79 siteLate (branch without had)
problem: Without had, the record with the later time stands completely. If the day at the new link was changed later, a worker ticked only at the old link does not come along and the old day is deleted. His day is then missing in the wages. The two marks do not contradict each other.
evidence: S/check322/q_saving/n1.js: siteLate({date:'d',m_a:'p',m_b:'p',at:100},{date:'d',m_b:'h',at:200}) gives null, so the mark of worker a is lost. The part late_cut tries only the same worker at both links.
fix: Without had, always bring along the fields that are missing in the new record (!(k in now)), and use the times only for fields that both have.

### 7. [minor] The badge 'Offline' stays although the line is back (new with the change of certsMoved)
where: boq/features.js:436 certsMoved (sets netOnline=true without paintNet); boq/features13.js:143 (the 20 s timer paints only while netOnline is false)
problem: After one failed read the badge shows Offline. If certsMoved then gets its answer and stops because something changed, netOnline is true but nobody draws the badge again. It stays until the next save.
evidence: S/check322/q_saving/t1.js, part badge: Refresh without a server, line back, Issue pressed after the draft was changed on another device: 'Changed on another device. Check the list again.', netOnline true, badge 'Offline'. 26 s later still 'Offline'.
fix: Call paintNet() in certsMoved after the answer (payRead and payFresh have the same pattern).

### 8. [minor] Waiting deletion of a draft from 3.2.1 is not looked at
where: boq/oq_core.js:71 oqPaper (needs data.draft, which 3.2.1 does not write); takeOld takes the entry over with data null
problem: 3.2.1 deleted a draft without {draft:1}. If that deletion waits on a phone, the draft is issued on another device and the phone then opens 3.2.2, the issued certificate is deleted. Rare and only at the change of version.
evidence: By reading and by the function: oqPaper({path:'t/k/x/meta/certs/a',op:'delete',data:null}) is false, with data {draft:1} it is true. 3.2.1 (commit 294057b) calls pdoc("certs",d.id).delete(). Not played in the browser.
fix: In takeOld give a delete of certs/<id> the data {draft:1}, unless the same old list also deletes the project record itself.

## held
- Typing, date, terms, Delete draft and Issue on a remembered draft that is issued by now: every path goes through oqPaper with a value from the server or a new question (read; direct, second quick save of the same record, waiting list, restart, Try again).
- 'Mark as paid' and 'Mark as not paid' write only paidAt, paidBy and paidNote, and are rightly not held up.
- Redo of an issuing is an update with status 'issued': it is looked at before sending and refused under a later issued certificate.
- Undo of an issuing while the later certificate is only a draft: allowed, and right, because the draft counts its previous amount anew (read).
- Undo when the certificate is not known, or when there is no answer before the write: 'No connection. Nothing was undone.' and the step is kept (read).
- certPatch writes pct always: the percentages belong to the amounts of the issued paper, also when another device typed into the draft.
- Reports: first and second correction waiting together, a correction whose answer was lost, a report restored by the office, reject and restore by the office: right by reading. In 3.2.1 a report could not be corrected, so its phones only send new reports.
- Site link: a change at the old link after copying comes along field by field; a signal that drops leaves siteOld set and the old records in place.
- Delete a team project: the owner's entry goes last, a cut in the middle can be finished, a second device that comes later finds nothing and ends normally. A member removes only his own entry. A project that could not be read is not deleted (teamOff). Without signal it stops with 'No connection' (read).
- deleteProject of the whole project deletes issued certificates without a complaint, because it does not send {draft:1}.
- The two BOQ builds contain every function the changed code calls (getAll, readErr, movedOn, oqCert, deleteShare); checked by name in page_boq_x.html and page_web_x.html.
## not tried
- The existing tests were not run, as asked.
- Deleting a team project was only read, not played (owner and member, no signal, two devices at the same time, a page that is still open and publishes the view-only copy again).
- Reset of the site link with real photos and very long lists.
- A correction of the same report waiting on one phone while another phone of the same engineer corrects it with signal: only read; the later one stands and the history of the other seems to be lost.
- No browser trial in the BOQ builds or the online edition.
- A certificate issued without signal while a colleague changes the terms of the same draft: only read.
- Arabic, Kurdish and Turkish texts of the new messages were not looked at.
