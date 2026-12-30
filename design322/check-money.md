# Check of cert.md and money.md

Scripts: `S/ckmoney/job.js` (whole job, uses the designers' own `certSum` and `certPay`) and `S/ckmoney/live.js` (run on the 3.2.1 page 8765/page_321x.html).
Played job: contract 13,497,394, advance 10 %, recovery 20 %, retention 5 %, penalty 100,000, tax 3 %, addition 1,500,000, omission 2,000,000, swap.
Result: the main sum holds. Sum of payables 10,570,851.36 + tax 326,933.54 = 10,897,784.90 = 12,997,394 - 649,869.70 - 1,349,739.40 - 100,000. A certificate with no new work asks 0. The faults are around that sum.

## Blockers

**K1. A negative certificate vanishes from what is owed (cert.md OF-4 rule table and "Everyone who follows").**
"Payable below 0 = Nothing to pay", and Home and the bell show the open amount. OF-2, OF-3 and OF-8 all name a negative certificate as the way a mistake is corrected.
Numbers: IPC 1 5,965,752.78 (paid), IPC 2 -1,552,252.78, IPC 3 +2,658,052.78. Really owed: 1,105,799.78. The design shows 2,658,053. 3.2.1 shows 1,105,800 (`features9.js:232` adds negative `payP`; seen live). So the repair makes a right figure wrong, and the client is asked 1,552,253 too much.
Fix: `certPay` returns the negative as a credit. Home, company, daily summary and the client page show open amounts less credits. The certificate says "In the client's favour: {0}" instead of "Nothing to pay". The same for a receipt above the amount (48,799 more).

**K2. The stored contract can be written twice or overwritten on a weak signal (cert.md OF-1 2B and 3).**
"Write c1. If that fails, nothing is issued" cannot work with `pdoc().set()`: on a lost connection the write goes into the waiting list and resolves (`features13.js:33-34`; live: "resolved, queue 1"). The certificate then follows it, and the later flush overwrites a contract another phone stored. The old-project rule ("no c1: store today's bill") has no check for waiting changes and does not say what an unreadable `contract` means; the usual loaders turn a failed read into an empty list (`features9.js:7`, `features.js:374`), so a bad read would replace the contract by today's bill. And if c1 is saved but the certificate is not, the contract is fixed with nothing issued.
Fix: write c1 through `db.__raw` (no queue), read it back, then issue. Same steps for old projects, with `OQ.length` = 0. Unreadable is not missing: show "could not be read", calculate and issue nothing, do not save `sum`. c1 counts only while at least one issued certificate exists; otherwise the next issue may replace it.

**K3. Old project whose bill moved after IPC 1: the next certificate asks for money without new work (cert.md OF-1 3, choice 2).**
IPC 1 stands at the old bill (13,497,394), c1 is today's bill (14,819,511). Same percentages again: due 73,584 (5.9 % done, 5 % retention). Rule 3 "no new work gives exactly 0" is broken and nothing tells the person; text 5 only says the contract is fixed.
"The contract valid then is not recorded anywhere" is not always true: saved versions keep lines, amounts and markups (`features.js:272-279`), and IPC 1's `netP` is a checksum.
Fix: for c1 try saved versions (newest before IPC 1 first); use one only if IPC 1 recalculated on it gives `netP` to the smallest unit; else today's bill. If the figures still differ, the next draft shows one row "{0} of this comes from the changed bill, not from new work".

**K4. Text 2 of OF-3 leads to a final certificate below the contract.**
"Leave its lines at the % that was really built", but the agreed omission is seldom equal to the line. Demo: AC line 40,112,160 never built, omission 20,000,000. Certified at the end 237,540,127, contract 257,652,287: 20,112,160 never asked for, no row, no warning. In the played job 12,497,394 instead of 12,997,394. The table reaches the contract only because it enters 50 % for the AC line, which is not "the % that was built".
Fix: text "Work was removed from the contract. Leave its lines at what was built. On the last certificate set every line to 100 %: the total stops at the new contract." Under the sum of a draft with an omission: "Still to certify: {0}".

**K5. "Advance paid back" lowers what the client still has to pay (money.md OF-10).**
It is saved as a receipt, and "Still to receive" = contract - ALL receipts (`features9.js:51-52`). Live: 85,000 paid back moves it from 221,197,604 to 221,112,604. The tile "Money received" also says "from the client".
Fix: receipts with `workerId` stay in the cash book and the balance but are left out of "Still to receive" and of "Money received from the client". Add the assertion to m3_left C.

## Medium

**K6. Version numbers collide (cert.md OF-8).** "Missing = 1" and "rev + 1" on one side, "Pending with clientAt and no rev: read as version 2" on the other. The client approves this version 2 at 6,000,000; the office then changes it to 7,000,000 and stores 1 + 1 = 2; his answer fits and is applied to 7,000,000. Fix: one function `voRev(v)` = rev, else 2 if pending with clientAt, else 1, used for reading, publishing and +1; `ansFits` also compares amount, currency and type.

**K7. Text 4 of OF-1 asks for the same variation twice.** It compares the bill with the ORIGINAL contract. Whoever enters VO 4,500,000 and also adds the work to the bill reads for ever "differs by 4,500,000. To change the contract, add a variation order." A second VO puts 4,500,000 too much in the contract. Fix: also show "Approved variations: {1}" and drop the request when the difference is not above them.

**K8. The % on old issued certificates still moves.** If the net matches, an old certificate is recalculated, and % = work / today's revised contract. Live: IPC 1 2.447 %, after one more approved VO of 20,000,000 2.283 %, net unchanged. The proof (profit change only) does not catch it. Fix: when c1 is written with `src:"old"`, store `ov`, gross and retention of the old certificates in c1 (nothing is written into them). The comparison with `netP` must use the 3.2.1 formula, without the cap.

**K9. A re-priced VO: rows and due disagree.** VO at 50 % in IPC 1, then 1,500,000 becomes 2,500,000. The row's "This period" = new amount x (50 - 50) = 0, but due is 375,000 (gross 500,000). Fix: previous value of a VO row = amount x % in the previous certificate's `vos`; same for a VO taken out: keep its row with minus the previous value.

**K10. The contract's rate after an allowed currency change.** money.md allows IQD + USD to IQD + EUR after a certificate; cert.md says c1 is never converted, yet the cap uses `c1.fx`. An omission of 2,000 EUR is taken at 1,310 instead of 1,523.2558: work 10,877,394 instead of 10,450,882 (426,512 too much). The two files also disagree on whether slots in c1 are re-labelled. Fix: c1 amounts never change; its `curs` and `fx` and the slot names follow the pair with `convFx`. Same for `sum`, `vos`, `ok`, `hist`.

**K11. The 250 dinar tolerance is tied to the slot in the prototype and is missing for dollar certificates paid in dinars.** `pay.js` TOL is keyed by "IQD"/"USD" slots: in a USD + EUR project a $1,000 certificate with $760 received is "paid". And $1,234.56 paid with 1,617,250 dinars at 1,310 stays "part paid, $0.02 owed" for good. Fix: tolerance by real currency (IQD 250, others 0.01); if a dinar receipt paid the certificate, 250 / its rate.

**K12. `convBlock` reads the wrong fields for variations.** `clientAt` is also written when he REJECTS (`features5.js:296`), so a refused VO would block the change with "approved by the client". A changed VO that is Pending while its old `ok` still counts is not blocked. Fix: use `voNow(v)`; blocked if it counts and a certificate is issued, or if `ok` came from the client.

**K13. Deleting a receipt entered in 3.2.1.** Such a certificate has `paidAt` and no `paidBy` (demo IPC 1, seen live). Receipt deleted first and the certificate write refused, or deleted on an old phone: it looks like an old hand mark and counts 6,454,683 again (OF-5). Fix: first write `paidAt:null, paidBy:"receipt"` on the certificate, then delete; when a receipt is found beside an unmarked `paidAt`, stamp `paidBy` at the next write by a person with the right.

**K14. The schedule does not follow by itself.** cert.md says schedule and cash flow follow because `contractLines()` changes. `schedTrades` reads the bill itself (`features2.js:290`) and joins by trade name (`:293-297`): after a swap to another trade the certified % is lost, and Home's progress and the client's bars with it. Fix: with c1, build weights and trades from its lines.

**K15. Materials on site carried on by default.** Materials are measured again each month. 1,000,000 carried on after they were built in is billed twice: about 727,500 payable too much until the cap stops it at the very end. 3.2.1 forgot them (too little). Fix: carry on, but if work went up and materials did not change, the issue question adds "Materials on site are still {0}. Correct?"

**K16. A fraction keeps a worker on the list.** 33.35 dollars at 1,315 = 43,855.25; line 20 deducts whole dinars; 0.25 stays, so `advBal` = 0 is never true and he "still owes IQD 0". Fix: below the smallest unit of his currency counts as 0.

## Low

**K17.** Text 7 "contract prices + approved variations" sits under a Home tile that adds up all projects, with and without contract, and line 22's test `d4_labels` expects "tender prices + ..." on the demo, which will have a c1. Use one text always and change that test.
**K18.** Planned margin = original contract - today's cost: when a VO's work is in the bill, its cost counts and its price does not. The small line "tender price - direct cost" becomes false too. Fix: say "original contract - today's direct cost", and use the revised contract once K7 finds the VOs in the bill.
**K19.** Stored rate must not be rounded: 1,000 / 1.0714 = 933.36, not the promised 933.33.
**K20.** Moving the % of the first draft in `refreshTotals` needs `certs`, which load later (`features4.js:263`). Load them first or do it in `wiApply` and the item editor.

## Checked and holding
See the structured result. Main ones: rounding net to 2 decimals gives exactly 0; the OF-2 table and 2,637,428 / 2,572,982; option C never negative and exact at 100 %; all currency figures of OF-6; all balances of OF-9; Pay all 220,000 and balance 85,000 of OF-10; faults and file places as cited (`certCalc` is 205-213, not 206-216); order with lines 20, 23, 12, 31.

## Choices for the owner
- cert 1 (omission): his. A is right, with the text of K4.
- cert 2 (old projects): his only where no saved version fits (K3). Then A, but tell him the next certificate may contain money that is not new work.
- money 1 (currencies after a certificate): not really a choice, his rule already decides it. Tell him, do not ask.
- money 2 (worker's debt): his. A is right.
- Taken as "my call" but should be told or asked: tax given back on a negative certificate (his accountant), a rest under 250 dinars counts as paid, "Mark as paid" always makes a receipt.
