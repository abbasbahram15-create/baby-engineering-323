######## afc83531e26514af7
- late_money 1: partly — The reported route is repaired: after closing, one more half day makes only that half day due, and the advance is taken off only as far as the closed days did not cover it. The whole closed week still comes due again, also inside 'Pay all', when the worker gets a new advance or is set back to 'Working', because both wipe closedWeeks. A second device that was open before the closing also still pays the closed days (findings 1 and 3).
- late_money 2: partly — Labour payment, Purchase, Price check, Issued certificate and Updated variation are now kept from people without the right, also for 3.2.1 entries. The 3.2.1 entry 'Payment received · IPC n · amount' was forgotten and still shows a certificate amount to somebody with only prices + boq. The BOQ app shows it too (finding 2).
- doors 7: partly — With signal the engineer is told that the office rejected the report and nothing is written. When the correction is made without signal and the office rejects meanwhile, it is written into the rejected report and nobody is told (finding 4).

1. [critical] late_money 1: a closed wage account comes due again through another door
  where: boq/features9.js:206 (editWorker), :212 (OPEN_ACC), :217 (giveAdvance); payBooks reads closedWeeks only while the account is closed (:153)
  problem: A new advance to a closed worker, or setting him back to 'Working', clears closedWeeks together with closedAt. All days that were settled outside the app are then unpaid again, with a Pay button and inside 'Pay all'. The old advance those days covered is taken off his next wages. money.md:248 did plan the clearing, but the correction now says that closed days are finished, and the same amount can be paid twice as in the original finding.
  seen: S/check322/r_money/t2.js and t6.js, state s8 as the accountant, Hama Rashid left with 5.5 unpaid days. After 'Close his account' his row says closed and 'Pay all' asks for 4 workers, IQD 105,000. Then an advance of 10,000: the row shows 5.5 days, 165,000, Pay, and 'Pay all' asks for 5 workers, IQD 210,000, with Hama Rashid IQD 105,000. The other way, set to 'Working': 5 workers, IQD 220,000, with Hama Rashid IQD 115,000. Stored in both cases: closedWeeks null. After 'Working' with 2 new days in the next week: gross 60,000, advance deducted 50,000, net 10,000, although the closed days (165,000) were more than that advance.
  fix: Clear only closedAt and closedBy and keep closedWeeks. Let weekGap, payCalc and ded use closedWeeks whether he is closed, left or working. When he is closed again, add to closedWeeks instead of replacing it. Add both ways to m3_left part g.

2. [critical] late_money 2: a 3.2.1 log entry still shows certificate amounts
  where: boq/features2.js:38-40 (LOG_CASH, LOG_PAY, LOG_AT); written by 3.2.1 in boq/features4.js:236 (commit 294057b)
  problem: 3.2.1 logged every certificate marked as paid as 'Payment received · IPC n · amount'. That action is in none of the three lists, so logNeed gives '' and everybody who sees 'Recent activity' reads the amount. Every project whose certificates were marked paid in 3.2.1 has such entries. The BOQ app shows it too, because there only entries that need a right are hidden.
  seen: S/check322/r_money/t1.js, state s8, a person with only prices + boq (tabs building, boq, purchase, team, versions, rates) and an entry in the form 3.2.1 writes. 'Recent activity' shows 'Payment received IPC 1 · 6,454,683 IQD + $2,310', while the entry 'Issued certificate IPC 1 · 6,454,683 IQD' beside it is hidden. page_boq.html shows the same line.
  fix: Add "Payment received":"certs|cash" to LOG_AT and the entry to m5_log.js.

3. [important] A closing (or a new wage) made on another device is not read before paying
  where: boq/features9.js:229-236 (payFresh reads wagePays, advances, receipts and the attendance of the week, but not workers)
  problem: payFresh is meant to read again what another device changed. The worker's own record, which holds closedAt, closedWeeks, active and the wage, is not read. A page that was open before the closing still pays the closed days without a word. By reading the code, a wage changed on another device is also paid at the old rate. payFresh did not read workers on c6ba08c either.
  seen: S/check322/r_money/t3.js, two pages of the accountant in the same week. A presses 'Close his account' and his row says closed. B, opened before, presses Pay for Hama Rashid: 'Paid: IQD 115,000'. Stored: a payment of 5.5 days, 165,000 less 50,000, beside closedAt and closedWeeks {2026-11-28: 5.5}. 'Pay all' on B also offered him, with 5 workers and IQD 220,000.
  fix: Read workers in payFresh too. dueSame then sees the difference and says 'Changed on another device. Check the list again.'

4. [important] doors 7: a correction made without signal still lands in a rejected report
  where: boq/features3.js:341 (repRead goes on when there is no answer) and boq/oq_core.js:131 (only certificates are checked again when the waiting change is sent)
  problem: Without signal repRead has no answer and the correction waits. If the office rejects the report meanwhile, the waiting change is sent into the rejected record without a check. The report stays rejected and does not count. The engineer gets no message, and his list goes on showing it as sent, with Correct and Withdraw. Engineers on site often work without signal, and this is the situation of the original finding.
  seen: S/check322/r_money/t5.js on the phone: signal off, correct the report ('offline correction'), 1 change waits. The office rejects it, the signal returns. The record then has status 'rejected', note 'offline correction', rev 1. Waiting 0, refused 0, no message on the screen, and 'My reports' shows the corrected report without 'Rejected'.
  fix: In the attempt of oq_core treat an update of w/<key>/x/r/<id> like a certificate: when the record now has status 'rejected' and the change is not the office's own decision, return ask 'rejected'. SHUT already has the sentence. Then read the reports again.

5. [minor] A mark moved to another week after the closing makes a day due that was already settled
  where: boq/rules_core.js weekGap and openWeeks with closedWeeks
  problem: Closing is now kept per week. When a mark that was entered on the wrong day is moved from a closed week to another week, his total is unchanged, but the day in the other week is offered for payment. The earlier plan compared the total (closedDays).
  seen: In node with rules_core.js: marks on 28, 29 and 30 Nov, closed gives {2026-11-28: 3}. Move the 30 Nov mark to 5 Dec: the total is still 3, but openWeeks gives [{from: 2026-12-05, days: 1}], one full daily wage.
  fix: Take the closed days that a week no longer holds off the open days of the other weeks, or name them beside the row ('1 closed day less in the week of Nov 28').

NOT TRIED: Expand repeats with a copy or the original deleted afterwards: only read in the code, not played. | A report corrected after 'Expand repeats' on a real phone page: only read in the code. | Rounding of the tax of 3.2.1 certificates after a change of currencies (netToDate, previous net and payable are rounded one by one): not calculated. | A 3.2.1 office page that sets a closed worker to 'Working' and leaves closedAt and closedWeeks in the record. | The changed texts in Arabic, Kurdish and Turkish for the pages of my part. | The online page (page_web.html): only searched for the function names, not opened. | The existing tests were not run, as asked.

######## a240d922d8e88ef17
- late_saving 7: partly — Repaired when the server answers, also with two tabs of one browser (tried: 'Not saved. This certificate is already issued'). Not repaired when a single read got no answer: the page's memory then counts as the server's word and the issued certificate is written over without a message (finding 1, tried).
- doors 1: partly — Repaired when every read is answered. After one read without an answer the issued certificate can still be changed, issued again with another amount, and even deleted (finding 1, four ways tried).
- doors 2: partly — The two cases of the tester are repaired by reading: a colleague's fields stay, and a certificate somebody else issued is not turned back. The same place is reached another way: Undo of one's own issuing turns IPC 2 into a draft although a colleague's issued IPC 3 rests on it (finding 2, tried).
- doors 9: partly — Read only. With an answer the lists are read again before a number is given (features.js:436 certsMoved, features2.js voNext). Without a signal both still count from memory, so two people can make the same number.

1. [critical] late_saving 7 / doors 1: issued certificate against a page left open
  where: boq/features13.js:79-80 (old falls back to lastSeen); boq/oq_core.js:130 (look&&cur===undefined, so the server is not asked); boq/actions.js certNow; boq/features.js:436 (certsMoved returns false when netOnline is false)
  problem: When one read got no answer, the page's memory is taken as the server's word. A page that still shows a draft then changes, deletes or issues again a certificate that another device has already issued. No message appears.
  seen: Script check322/r_saving/t3.js, state s8. Page A shows draft IPC 2. A second device, simulated by writing straight into the store, issues it: payP IQD 1,664,880.62, first line 50 %.
(a) A presses Refresh in Site control while the server is unreachable (badge Offline), the line comes back, and within the 20 s before the app looks again A types 3 %. The issued certificate now holds 3 %, no message; the only call was an update, no read.
(b) Only the read of the certificate fails ('Failed to fetch') and the write passes: same result.
(c) As a, then Delete draft: the issued certificate is gone.
(d) As a, then Issue certificate: 'Certificate issued' and payP is IQD 0 instead of 1,664,880.62.
Two tabs of one browser do not show this, because the storage event clears the memory; the existing a3_two tests use tabs.
  fix: Let old() say whether its value came from the server or from memory. For paper records (oqPaper) with a remembered value always call env.peek, and without an answer put the change in the waiting list, where it is checked again before sending. Add a test that writes the issued certificate directly into the store as a second device.

2. [critical] doors 2 reached another way: Undo of issuing with a later issued certificate
  where: boq/oq_core.js:57 ugBack (looks only at the record itself); boq/features4.js doUndo (about line 136)
  problem: Undo of 'Issue certificate' is allowed although a colleague has meanwhile issued the next certificate, which counts the first one as previously certified. The first becomes a draft again, can be changed or deleted, and its amount drops out of what the client owes.
  seen: Script check322/r_saving/t1.js, state s8. A issues IPC 2 (IQD 1,664,881). An accounting manager opens the project, makes and issues IPC 3 (IQD 2,497,321) with previous net 8,119,563.94, which contains IPC 2. A presses Undo. Stored afterwards: IPC 1 issued, IPC 2 draft without payP, IPC 3 issued with previous net still 8,119,563.94. Not new: the same script gives the same result on the testers' page (wt/jf).
  fix: Before Undo or Redo changes the status of a certificate, read all certificates from the server. If an issued certificate with a higher number exists, refuse and say so. Without an answer refuse as well.

3. [important] Reset the site link: a record changed while the copying runs is lost
  where: boq/features3.js:672 (copy) and :685 (siteClear: has.has(x.p) decides, then the old record is deleted)
  problem: The old link stays open until all records are copied. siteClear brings along only records that do not exist at the new link. A record that was already copied and is then changed at the old link is deleted there without its change, although the comment says what came in meanwhile goes along. Attendance is one record per day for everybody, so a worker ticked in that time disappears from the payroll days.
  seen: Script check322/r_saving/t4.js, state s8, 60 ms per call. After the attendance day was copied (1.9 s) and while the old link was still open, one worker was marked present in that day's record and a report note was corrected. The reset took 7.4 s and said 'New site link created'. At the new link the mark is missing and the note is the old one; the day at the old link is deleted. The code is the same on c6ba08c, so it is not new. FOUND 37 covers a phone that goes on writing after the change, and the window asks people to stop first; here the app itself deletes what was stored.
  fix: In siteClear, after meta is deleted, compare the content too: where the old record differs from what was copied, write it to the new link before deleting it, unless the new one was changed since. Or close the old link before copying and copy once.

NOT TRIED: The existing tests were not run, as asked. | Most 'yes' verdicts under repaired rest on reading; only late_saving 9 and the certificate cases were tried in the browser. | No browser trial in the two BOQ builds or the online edition: names checked and code read only. | No trial of a restored or copied project, a currency conversion or a deleted project followed by Undo: read only. | Mark as paid pressed at the same time from two devices: read only. | A receipt entered on one device for a certificate that Undo on another device has just turned back into a draft: not examined. | Two devices without signal making the same certificate or variation number: concluded from the code, not tried. | Owner deletes a team project and the signal drops while its records are being emptied: by reading, no note seems to be kept that would finish the emptying later; not tried. | Arabic, Kurdish and Turkish texts of the new messages were not looked at. | A record written by a phone that still runs 3.2.1 was not tried.

######## a25d974191d1229a4
- joints 3: partly — 13 tabs and all sub-views in Arabic and Kurdish show written-out days. The stored form is still seen on the client's page (variation orders) and in the activity list with Arabic digits on. By reading it is also left in the schedule tooltip and the certificate Excel file.
- boqapps 1: partly — Tried in both BOQ builds: the report becomes a message, nothing is stored, and it works without signal. But the window promises and shows 'Recent errors', and the message leaves them out.
- boqapps 5: partly — The menu and the report window no longer speak of a support team. The error message still has the button 'Send to support' (seen in page_boq.html), and two sentences still say 'send it to support'.

1. [critical] doors 6 (new fault made by the correction)
  where: boq/actions.js:1012-1013 (SHARE_FIELDS), read by boq/app.js:45-46 (baseCur/normCur); renewed by boq/features9.js:357
  problem: The view-only copy no longer holds baseCur. Bill lines from the time before two currencies have no 'cur'; normCur reads them in P.baseCur, and without it in today's main currency. If the main currency of such a project was changed later, the shared page shows every old amount in the wrong currency. An existing link is renewed when the owner opens the project, so a good copy becomes a wrong one by itself.
  seen: Tried on the full app with the state s8, where I removed 'cur' and 'labCur' from the 155 IQD lines to stand for an old project (no state in the test folder has such lines). The owner changes the Main currency box from IQD to USD: his page stays 'IQD 273,152,287, direct IQD 232,075,010', baseCur 'IQD' is stored. He shares, and the client opens #s-<key>. In jr: TENDER PRICE '$ 273,152,287.24, direct $ 232,075,010.40', per m² '$ 350,662.79'. The same steps on the testers' state jf: 'IQD 273,152,287'. Only projects with such old lines and a changed main currency are affected; new lines carry 'cur'.
  fix: Add 'baseCur' to SHARE_FIELDS. It says only a currency code. Add a test with lines without 'cur' and a changed main currency.

2. [minor] joints 3
  where: boq/features5.js:344 (renderClient, variation orders)
  problem: On the client's page the day of a variation order still stands in the stored form, while the certificate two rows below is written out. This is the page people outside the company read.
  seen: State s11, client page, seen in three languages: 'Addition · 2026-12-03', 'إضافة · 2026-12-03', 'زیادکردن · 2026-12-03'; the certificate beside it shows 'Dec 3, 2026' / '3 كانون الأول 2026' / '3/12/2026'. The test dates_shown.test.js does not find it because v.date stands inside h([...].join()).
  fix: Use dayTx(v.date) in that list, and let the test also look for .date inside h([ ... ].filter(Boolean).join(...)).

3. [minor] joints 3
  where: boq/features2.js:52 (activity card: h(daysIn(T(a.detail))))
  problem: With the switch for Arabic digits on, T() turns the digits first. daysIn only knows 0-9, so the day keeps its stored form.
  seen: State s11, Arabic, Arabic digits on: the list shows 'تقرير يومي ٢٠٢٦-١٢-٠٣' and 'CAR-٥٥١٢٠ · ٢٠٢٦-١٢-٢٠'. With the switch off the same row reads '3 كانون الأول 2026'.
  fix: Let daysIn also match the Arabic digits, or write the days out before the digits are turned.

4. [minor] joints 3
  where: boq/features3.js:560 (schedule tooltip), boq/features2.js:436 (exportCert)
  problem: Two more places still print the stored day.
  seen: By reading: features3.js:560 data-tip uses datePair(t.start,t.end) with the raw values '2026-11-28' and '2026-12-01'. features2.js:436 writes bi("Date")+": "+(c.date||"") into the certificate Excel file, while the payment line of the same file uses fmtDate.
  fix: Use dayTx for both days in the tooltip, and xlsPlain(dayTx(c.date)) in the Excel head.

5. [minor] boqapps 1
  where: boq/features20.js:126 (fbMsg in the {boq block) against the report window (about line 137)
  problem: The window offers 'Include technical details (screen, language, app version, recent errors)' and shows them under 'See what is sent', but the message leaves the recent errors out. A report opened from the menu after a fault therefore arrives without the fault.
  seen: page_boq.html, English: after two faults, menu > Report a problem. 'See what is sent' ends with 'Recent errors: • a second fault abc • row too odd'. The text in #waText ends with the 'Browser:' line and has neither. Only a report opened from the error message itself carries one line 'Error: row too odd'.
  fix: Add the recent errors to fbMsg when the box is ticked, with the same text as 'See what is sent' (one function for both).

6. [minor] boqapps 5
  where: boq/features20.js:77 and :82, boq/features21.js:180
  problem: The BOQ apps have no support team, but their messages still say so. The button leads to a message the person must send himself to whoever gave him the app.
  seen: page_boq.html: the error message shows 'Details … Send to support'; pressing it opens the window that says 'Your report becomes a message. You send it yourself…'. By reading, 'if it happens again, send it to support' also stays in refusedText and in the window for changing currencies.
  fix: In the {boq blocks use 'Report this problem' for the button and 'if it happens again, report it' in the two sentences, with rows in the three languages.

7. [minor] changed rule for .num
  where: boq/shell.html:260 ([dir=rtl] .num: unicode-bidi plaintext) with boq/features5.js:120 (Recent store movements)
  problem: Where a cell begins with a sign and ends with an Arabic or Kurdish unit, the first letter is now an Arabic one, so the whole cell runs right to left and the sign moves to the right of the number. All other amounts keep the sign on the left.
  seen: State s11, store, Arabic and Kurdish on a phone, also in the storekeeper's site app: '− 25 كيس' is drawn with the minus to the right of 25, and '+ 40 م³' with the plus to the right of 40. In the testers' state the sign stood to the left. The meaning stays readable.
  fix: Put sign and number into one left-to-right isolate, for example <bdi dir='ltr'>− 25</bdi> كيس.

8. [minor] boqapps 6
  where: boq/app.js:738 (concCard), shown by boq/features2.js:615 in all builds
  problem: In the BOQ apps the card 'Concrete comes as' says 'Used for the order list and the store. The engineer still chooses for each job.' These apps have no store and no engineer.
  seen: By reading: the sentence stands outside every {full block, and concCan has its own {boq version, so the card is meant to appear there. It shows as soon as the bill holds a concrete line; the demo bill I opened has none, so I have not seen it on the screen.
  fix: In the {boq build use a hint such as 'Used for the order list.'

9. [minor] new dictionary rows
  where: boq/dict.txt (rows added for the BOQ builds)
  problem: The new rows use other words than the rest of the app. Tender document is 'وثيقة العطاء' in a new row and 'وثيقة المناقصة' in the row of the button itself (1062). 'Excel' is written in Latin letters in the new rows, but 'إكسل' in nine older Arabic rows and 'ئێکسڵ' in Kurdish ones.
  seen: Read in git diff c6ba08c..HEAD -- boq/dict.txt and compared with the older rows.
  fix: Take 'وثيقة المناقصة' and 'إكسل'/'ئێکسڵ' in the new rows.

NOT TRIED: Restoring a full backup in page_boq.html and page_web.html in the browser: read only, the existing test b6_words does it. | Backup button for the project manager: in the state I used he has no project card, so only the rule was read. | Opening the Excel files themselves in Arabic and Kurdish; xlsPlain was only read. | The concrete card in a BOQ build with a real concrete line. | The view-only fault on a real project from the one-currency time; it was shown with lines whose currency I removed. | Turkish screens in pictures; the Turkish rows were only read. | Printed papers other than the certificate, which I read as text and not as a printed page.
