# Rulings on the designs of the 19 new repairs (22 Dec 2026)

Read after cert.md, money.md, site.md, online.md. **Where this file and a design differ, this file wins.** K = check-money.md, O and S = check-site.md (the findings with their numbers and proofs stand there). Every finding was accepted unless it says otherwise. The owner's answers are at the end.

## Certificates and contract (cert.md)
- K1 `certPay` gives a negative certificate back as a credit. Home, company, daily summary, bell and client page show the open amounts less the credits of the same project and currency. On the certificate: "In the client's favour: {0}" (never "Nothing to pay" for a negative amount; "Nothing to pay" only for exactly 0). A receipt above the amount is a credit in the same way.
- K2 c1 is written without the waiting list (a direct send that throws when there is no answer), read back, and only then the certificate is issued. The same for old projects, only with an empty waiting list. "Could not be read" is never "missing": then one sentence says so, nothing is calculated from today's bill for issued certificates, nothing is issued, and `sum` on the project record is not rewritten. c1 counts only while at least one issued certificate exists; without one the next issue may replace it.
- K3 Old projects: first try the saved versions (newest before the first issued certificate first). One is used as the contract only if the first issued certificate, recalculated on it with the 3.2.1 formula, gives its stored netP to the smallest unit. Otherwise today's bill. If the stored figures still differ, the next draft shows one row "{0} of this comes from the changed bill, not from new work." This settles the designer's choice 2: the owner is told, not asked.
- K4 Text for a draft with an approved omission: "Work was removed from the contract. Leave its lines at what was built. On the last certificate set every line to 100 %: the total stops at the new contract." Under the sum of such a draft: "Still to certify: {0}".
- K6 one function voRev(v): rev, else 2 when Pending with clientAt, else 1; used for reading, publishing and +1. ansFits also compares amount, currency and type.
- K7 the sentence under the strip: "Today's bill differs from the contract by {0}. Approved variations: {1}." The request "To change the contract, add a variation order." is added only when the difference is not between 0 and the approved variations.
- K8 with src "old", c1 also keeps `old:{<certId>:{ov,gross,retention}}` for the certificates issued before; nothing is written into them. The comparison with netP uses the 3.2.1 formula without the cap.
- K9 previous value of a variation row = its amount x % in the previous certificate's vos; a variation taken out keeps its row with minus the previous value.
- K10 amounts in c1, sum, vos, ok, hist are never re-valued. When an allowed change of currencies moves a currency to the other slot, the slot names, curs and fx follow (fx through convFx, not rounded: K19).
- K11 "paid" tolerance by the real currency: IQD 250, others 0.01; when a dinar receipt paid a certificate in another currency, 250 divided by its rate.
- K13 deleting a receipt: first paidAt:null + paidBy:"receipt" on the certificate, then the receipt. A receipt found beside an unmarked paidAt: paidBy is stamped at the next write by a person who may.
- K14 schedule: today's trades and weights stay; the certified % of a trade comes from the lines of c1; a trade that is only in c1 and has certified work is added as a row. Home's progress and the client's bars keep their value after a swap to another trade.
- K15 materials on site are carried on; when work went up and materials did not change, the issue question adds "Materials on site are still {0}. Correct?"
- K17 one text always, for one project and for the Home tile: "contract or tender prices + approved variations". The test of line 22 changes with it.
- K18 the planned margin is called "contract - today's direct cost"; it uses the revised contract when the difference of K7 lies between 0 and the approved variations, else the original contract.
- K20 before the % of a first draft is moved, certs must be loaded.
- Contract lines above the size of one stored piece: use the same pieces as the site copy and the share link (their existing size limit), not a new number.

## Money (money.md)
- K5 receipts with workerId stay in the cash book and the balance, but are left out of "Still to receive" and of "Money received from the client".
- K12 convBlock uses voNow(v): blocked when a variation counts and a certificate is issued, or when its ok came from the client. A refusal by the client blocks nothing.
- K16 an amount below the smallest unit of the worker's currency counts as 0.
- K19 stored rates are never rounded; they are only shown rounded.
- Changing currencies after an issued certificate is refused as designed (his rule "certificates stay exactly as issued" decides it). He is told, not asked.
- The rest of money.md stands, with the finishing of a stopped change (convJob) and the guard moneyUnknown.

## Site (site.md)
- S1 the automatic look at an old project happens once and is noted (P.concChk=322) also when it writes nothing; store moves with job.conc and reports with conc are ignored; a new project gets the note at creation.
- S2 the start-work window and the report always start with the project's way. The report shows the lines of every way that was asked for at this place and trade; the suggestion is filled only for the project's way, the other starts at 0.
- S3 the office never writes a mark on a report when its own clock is before 2026-11-01 or earlier than the newest time already in the project (P.updatedAt, or two or more reports). A stored mark from before 2026-11-01 is ignored.
- S4 a report whose createdAt lies more than 10 minutes ahead of the reader's clock gets the mark clk:1 (written once by an office screen, guard S3) and never beats a report with a good time at the same place and trade. Its card: "The clock of this phone was wrong. Check this report." This replaces seenAt where both would do the same work: keep one mark if one is enough.
- S5 when today or an earlier day is refused although the site copy's updatedAt (or two loaded reports) is more than 10 minutes later than the phone's clock, the clock sentence is shown instead of "This date has not come yet".
- S6 the one-time message: old rule and new rule are both worked out on the same reports; the sentence about apartments only when the weights changed the figure, the sentence about dates only when the order changed it.
- S7 under a repeated place in the report form: "This place stands for {0} equal ones. Enter the average of all of them."
- S9 "Concrete {0}: {1} m³ needed, with waste". S10 asked volume = job.conc[].vol when present, scaled when the approver changed the quantity; bags only for requests made before 3.2.2.
- **SI-6 part E is cut.** No Approve, Approve all, Open again and no "not approved" state in this release: that is a new daily duty for the project manager and belongs to step 5, where certificates take their % from reports. Now: the sender has **Correct** and **Withdraw** on his own report within the time the owner chooses; every correction keeps the earlier version (hist) and shows "Corrected {date}"; the office keeps Reject and Restore as today. S8 falls away with it.
- The drop of the progress figure in projects with repeated apartments is told to the owner before release: his client sees it too.

## Online and the waiting list (online.md)
- O1 status 0 and 408 are "no signal", whatever the words; without a status add load failed, abort, cancel. Unit rows for the words of Safari, Chrome and Firefox.
- O2 an st:"now" entry is "young" only when its age is between 0 and 20 s; a lease more than 25 s in the future is ignored.
- O3 the waiting key is removed first, then the refused one is written; if that fails it is kept in memory with the red message and the loop goes on.
- O4 'wasm-unsafe-eval' joins script-src and a scanned page (JPEG 2000) joins the proof. In the full app `new WebAssembly.Module` is tried once; if it is refused, 3.11.174 with the option off is used.
- O5 the ids of entries already taken over from the 3.2.1 list (time + address + short sum of the data) are remembered and skipped.
- O6 a new `set` of a published copy (w/<key>/x/c<n>, w/<key>/x/meta, sh/...) replaces an older waiting `set` of the same address, except one that is being sent. The client's own answers under sh/<key>/x/a/ are never touched.
- O7 a save that timed out is cancelled with abortSignal where supabase-js allows it.
- O8 the rule names the two fallback addresses too, and the fallback is tried once in a test.
- Sign-out with waiting changes: they are kept on that computer and he is told how many (my call; it is the only way that loses nothing).
- The server rule (migration 4) is part of the repair. It is run on the live project only when the online app is prepared for release, after a test of the rules on a local PostgreSQL.

## Found while testing, repaired with this release
- The sun drawing on the light/dark switch moves for ever and keeps the whole screen repainting: about half a processor core for every open page here, battery and heat on a phone. It moves only while the pointer is on it.

## The owner's answers of 22 Dec 2026 and what they change
- **Work taken out (OF-3)**: cert.md option C with K4. **Worker who left (OF-10)**: money.md option A. No change.
- **Correct / Withdraw (SI-6)**: for 3 days, counted from the moment the report was sent (createdAt; a report from a clock that was ahead may be corrected too). After that the sender only reads, and the office has Reject and Restore as today. Hint on the reports page: "Reports count as soon as they are sent. The sender can correct or withdraw a report for 3 days. Reject a report to take it out of progress, materials and labour."
- **Concrete (SI-1): "Ask every time". There is no default anywhere.** This replaces site.md SI-1 B to F and S1, S2 wherever they speak of a default way:
  1. `P.concMix` is "ready", "site" or missing; missing = not chosen. It is only set by a person in the office who may edit the bill (or by point 6), never by an engineer's request.
  2. **Start work / Request materials**: the two buttons are there every time and neither is pressed at the start, whatever the office chose. If the office has chosen, a small line under them says "The office plans: Ready-mix." The volume box stands above; the concrete lines appear when a button is pressed and are rewritten when the volume or the way changes. Sending with a volume above 0 and no way pressed: refused, the window stays, "Choose ready-mix or mixed on site first. If you need no concrete now, set the volume to 0." Steel and all other lines work as before.
  3. **One rule for all lists (concParts)**: the concrete of a place, trade and grade = the volumes already asked for, each in the way the engineer pressed (live requests with job.conc; for requests made before 3.2.2 worked out as in S10), and the rest in the office's way; if the office has not chosen, the rest stands as ONE neutral line with its volume, for example "Concrete C30/37 · 28.84 m³ · ready-mix or mixed on site?". It is never dropped silently and it cannot be bought, handed out or priced under that neutral name: where a list offers "buy" or "record", that line offers the choice instead (or, for a person without the right, the sentence "The office has not chosen yet: ready-mix or mixed on site.").
  4. The same rule on every office screen, paper and Excel sheet of the full app (load the store's requests where a list needs them and they are not loaded). In the BOQ app there are no requests: the office's choice, else the neutral line.
  5. **Materials to order**: "Concrete comes as [Ready-mix] [Mixed on site]", neither pressed until somebody chooses; the sentence under it: "Used for the order list and the store. The engineer still chooses for each job."
  6. Old projects, one look (P.concChk=322, noted also when nothing is written): if purchases, store moves or reports hold ready-mix and no concrete cement, concMix = "ready"; the other way round "site"; both or none: not chosen. With a line in the activity log. New projects get the note at creation.
  7. **Daily report**: for a concrete trade the lines of every way asked for at this place and trade are shown, and the suggestion follows the volumes asked for (in proportion to the progress, as today). If nothing was asked for, the two buttons stand there, neither pressed, and the lines appear when one is pressed; a report without a choice may be sent, it then holds no concrete.
  8. A small pour never changes anything for the project (S1, S2 are met by this rule). Requests over the need are judged against the volume, not against one way.
