# Contract, certificates and variations: OF-1, OF-2, OF-3, OF-4, OF-5, OF-7, OF-8, SI-7 (release 3.2.2)

Live files are in `S/boq/`. Numbers marked **[app]** were read in the running 3.2.1 test copy, **[calc]** come from the scripts in `S/design322/cert/` (`proto.js`, `proto2.js`, `pay.js`), **[audit]** from `S/audit34/result.json`. None of the repair is built yet.

Demo: original contract 273,152,287 + VO 1 4,500,000 = 277,652,287. IPC 1: gross 6,794,403, retention 5 %, payable 6,454,683.32, paid by a receipt of 6,454,683 **[app]**.

## The idea in six rules
1. The contract is stored once, when the first certificate is issued. The bill may move afterwards, the contract does not.
2. An issued certificate stores its own figures. Every screen and paper reads them and never calculates them again.
3. All certificate terms are "to date" and go on to the next certificate. No new work gives exactly 0.
4. Certified value never goes above the revised contract.
5. Whether a certificate is paid is worked out from its receipts.
6. An approval belongs to one version of a variation. A changed variation is asked again; the last approved version counts until then.

Build order: pure rules → OF-1 (with SI-2) → OF-2 → OF-3 → OF-7 → OF-4 + OF-5 (with lines 20, 31) → OF-8 + SI-7 → labels (lines 22, 25). Lines 20 and 23 (`mrSettle`) must be in before OF-4.

New pure functions in `boq/rules_core.js`, each with unit tests: `certSum`, `certPay`, `voNow`, `voAsk`, `ansFits`.

---

## OF-1. Contract and issued certificates change when the bill changes

### 1. Cause
- `contractLines()` (`features2.js:199-205`) prices today's bill at today's profit. `certCalc()` (`:206-216`) uses it for issued certificates too.
- `issueCert` (`features.js:434-439`) stores only `netP, payP, netToDate, toDate, due, payable`.
- The same live sum is built again in the strip (`features2.js:221`) and in `contractPair` (`features9.js:40`).
- The client page mixes both: stored amount, live % (`features5.js:272`). In the demo, the next refresh after VO 1 was approved changed issued IPC 1 there from 2.49 % to 2.45 % **[app]**.

### 2. Repair
**A. The stored contract.** New collection `contract`, one record with the fixed id `c1`. Add the name to `SUBCOLS` (`actions.js:88`), `BK_COLS` (`features4.js`) and the money registry of OF-6.

```
{ no:1, src:"cert" | "old" | "client", at, by, certNo,
  curs, currency, fx, markups:{contPct, ohPct, profitPct}, factor,
  terms:{retentionPct, advancePct, recoveryPct, taxPct},
  lines:[ {id:"L1", k:<lineKey>, trade, desc, unit, q, rateP:{IQD,USD}, amtP:{IQD,USD}, ids:[line item ids]} ] }
```
- `amtP` keeps full precision. The original contract is always the sum of `lines`; no separate total is stored.
- `src:"client"` is not used now. Step 3 writes the same record earlier, at "Client accepted". No conversion is needed then.
- 49 demo lines take about 24 KB **[calc]**. Above 400 lines, continue in `c1_2`, `c1_3` with field `part` (my call).

**B. When it is written.** In `issueCert`, before the certificate, if `c1` does not exist:
1. No connection, or changes waiting (`OQ.length`): text 1, nothing is issued. Only for the first certificate, because two phones must not store two contracts.
2. Read `c1` again. If it is there, use it. Never overwrite it.
3. Write `c1`. If that fails, nothing is issued.
4. The question gains text 2.
5. If the first certificate has no value (gross 0), refuse with text 3. A mistaken tap would fix the contract and cannot be undone (my call).

Until then the contract is today's bill, as now.

**C. Who reads it.** `contractLines()` returns the stored lines plus the approved variations. `contractPair()`, the strip and `certCalc` use it. So these follow: Progress & payments, cash book "Still to receive", Home's contract value and `sum.contract`, company overview, retention held (`features17.js:23`), schedule by trade and cash flow (`features2.js:289-302, 329`).
- Planned margin = stored contract − today's direct cost (my call: that is the margin really left).
- Building tab, tender paper and project card stay today's bill.

**D. One sentence when bill and contract differ.** Under the strip, only when the difference is at least the smallest unit of a currency: text 4. Nowhere else.

**E. What an issued certificate stores.** Missing today: gross, retention, advance, penalties, previous net, tax, contract, %, the variations as they stood, who issued it. Add in the same write:
```
ct:"c1", by, byName, fxAt,
sum:{ work, less, mos, gross, retention, advance, advRec, penalties, netToDate, prevNet,
      due, tax, payable, original, add, om, contract }   each {IQD,USD}
ov: <% complete>, pp:{<line key>:<previous %>},
vos:[ {id, rev, no, title, kind, amount, cur, pc, pp} ]
```
`netP, payP, netToDate, toDate, due, payable, cur` stay as they are, for old phones. Line rows are rebuilt from the stored contract × stored %.

`certCalc(c)` returns the stored figures for an issued certificate, in the same shape as today. So the screen, print (`certDocHtml`), Excel (`exportCert`), WhatsApp (`certWaText`), client page `pct` and retention follow without their own calculation (they only gain the new row of OF-3). "Prepared by" on the print becomes `byName`; today it is whoever presses Print (`features4.js:234-246`).

**F. Client page.** Saving a variation does not refresh it: unchanged 6 seconds after a new VO **[app]**. Call `scheduleShareSync()` after issue, VO save, `clientApply`, receipt, receipt deletion and paid mark. It publishes only for people with "planEdit" (`features3.js:30`); for the accounting manager the page waits until a manager opens the project, as today.

### 3. Old projects
- **Issued certificates but no `c1`:** store today's bill as the contract the first time a person who may edit certificates opens the project with a connection (`src:"old"`), and show text 5 once. Owner's choice 2. The contract that was valid on the day of the first certificate is not recorded anywhere, so it cannot be brought back.
- **Certificate without `sum`:** net, payable and dates are shown as stored.
  - Recalculated net equals `netP` to within the smallest unit: lines are shown as today. This is the demo's case: 6,794,403.49 × 95 % = 6,454,683.32 **[app]**.
  - Otherwise: line amounts show "—" and only these rows appear: net to date, previously certified, due, tax, payable; with text 6. Percentages stay. The % complete is left out on the client page too.
  - No `netP/payP` (very old): use `netToDate`, `payable` and `cur`.
- Nothing is written into an old certificate.
- **Phone on 3.2.1:** still shows moving figures, and may issue a certificate without `sum`; that one is then treated as an old certificate.

### 4. Meets
- **SI-2** is the same fault; done here.
- **OF-6** (`money.md`) refuses a currency change that would touch an issued certificate or its contract. So `c1` and `sum` are never converted. Register them; `convBlock` must read `c1` instead of today's bill.
- **Line 22**: its small text "tender prices + approved variations" is wrong once a contract is stored. Use text 7 then. A change to an approved line, said openly.
- **Line 10**: tender paper rounds rates; certificates keep full precision. No clash.
- **SI-4**: ring and certificate now agree on a frozen figure.

### 5. Proof
`tests_mr/c1_contract.js`, demo, owner:
- Profit 10 → 20 %. Expect original 273,152,287, IPC 1 6,454,683, client % unchanged, bill 297,984,313, text 4 with 24,832,026. *3.2.1: 297,984,313 and 7,041,473* **[audit]**.
- New project: issue the first certificate, change a room. Contract stays 13,497,394 and IPC 1 stays 751,201. *3.2.1: 14,819,511 and 835,499* **[audit]**.
- Print as another user: "Prepared by" keeps the issuer.
- Backup and restore: same figures.
- Old project: remove `c1`, set `netP` to another value: text 6 and "—".

### 6. Texts
1. "The first certificate also fixes the contract. Connect to the internet to issue it."
2. "This also fixes the contract at {0}. Later changes to the bill do not change it; use a variation order."
3. "This certificate has no value yet. Enter the work done first."
4. "Today's bill differs from the contract by {0}. To change the contract, add a variation order."
5. "The contract is now fixed at {0}, today's bill. Later changes to the bill no longer change it or your certificates."
6. "Issued with an earlier version. The totals are as issued; the amount of each line was not kept."
7. "contract prices + approved variations"

### 7. Size and risk
**L.** Main risk: a reader that still builds the sum itself. Search for `tenderOf(` and check every use.

---

## OF-2. The next certificate forgets advance, penalties and tax

### 1. Cause
`newCert` (`features.js:429-433`) copies only `retentionPct` and `pct`. The sum is "to date", so a forgotten deduction comes back as money due.

### 2. Repair
`newCert` copies from the previous certificate: `retentionPct, advancePct, recoveryPct, taxPct, mos, mosCur, penalties, penCur, pct`. Without a previous one: from `c1.terms` if present, else 5 % retention as today. Number = highest number + 1.

| Term | Meaning on the new certificate |
|---|---|
| Retention, advance recovery | % of the whole value to date |
| Materials on site, penalties | amount to date; the person changes it |
| Tax | only on this certificate's amount due |

Net to date is rounded to 2 decimals before the previous net is taken off, so equal work gives exactly 0.

Small example, two lines of 8,000,000 and 2,000,000; first line 50 %; retention 5 %, advance 10 %, recovery 20 %, penalty 100,000, tax 3 % **[calc]**:

| | Gross | Net to date | Due | Tax | Payable |
|---|---|---|---|---|---|
| IPC 1 | 4,000,000 | 2,900,000 | 2,900,000 | 87,000 | 2,813,000 |
| IPC 2, no new work, 3.2.1 | 4,000,000 | 3,800,000 | **900,000** | 0 | **900,000** |
| IPC 2, no new work, repaired | 4,000,000 | 2,900,000 | **0** | 0 | **0** |
| IPC 2, first line 70 % | 5,600,000 | 4,220,000 | 1,320,000 | 39,600 | 1,280,400 |

**Tax.** The base is right: the previous net is before tax, so nothing is taxed twice while work goes up. It is wrong after a correction downwards: a negative certificate gives no tax back, and the same work is taxed again later. Demo at 3 %: up, down 3,112,930, up again gives 445,788 tax; 3 % of the net is 352,400 **[calc]**. Repair: on a negative amount due, tax is given back, at most the tax taken so far (my call). Tax of an old certificate = its `netP` − previous `netP` − `payP`; nothing is invented.

Text 1 under the terms of a new draft that carries any term other than retention.

### 3. Old projects
- Issued certificates do not change.
- A draft made by 3.2.1 has no field for terms never typed. A missing field is read as "from the previous certificate"; a typed 0 stays 0.
- If 3.2.1 already issued one that forgot the terms: type the right terms into the next draft. They are to date, so it corrects itself.

### 4. Meets
After OF-1. OF-3 uses the same function. SI-23 (an empty certificate can be issued) stays open except for the first one.

### 5. Proof
`tests_mr/c2_terms.js`, demo. IPC 2: tile skirting 15 → 100 %, advance 10 %, recovery 20 %, penalty 100,000, tax 3 %. Expect gross 12,364,909, net 9,173,681, payable **2,637,428**. Issue, open IPC 3: all terms filled in, due and payable **0**. *3.2.1: 2,572,982 due* **[calc]**. Then lower a line: negative with tax given back.

### 6. Texts
1. "The terms are taken over from IPC {0}. Penalties and materials on site are totals to date."
2. "Tax given back"

### 7. Size and risk
**S.** Leftover "materials on site" now carries on; the limit in OF-3 stops it from passing the contract.

---

## OF-3. Work taken out is still billed

### 1. Cause
`contractLines()` leaves omissions out on purpose (`features2.js:203`), and nothing else deducts them. Only the contract total is lowered (`:209`).

### 2. Repair: four ways compared
Demo with an omission of 20,000,000; the removed work is the AC line, 40,112,160. Value of work to date **[calc]**:

| Progress | A: deduct at once | B: deduct in proportion | **C: never above the contract** |
|---|---|---|---|
| start, 0 % | −20,000,000 | 0 | **0** |
| everything 50 % | 118,826,144 | 128,826,144 | **138,826,144** |
| AC line 50 %, rest 100 % (the correct entry) | 237,596,207 | 239,040,897 | **257,596,207** |
| everything 100 % | 257,652,287 | 257,652,287 | **257,652,287** |

- A is negative at the start.
- B deducts twice when the engineer correctly leaves removed work open: 18.6 million too little.
- **C is recommended.** Weak point: a person who certifies the removed work too is billing it early until the total reaches the contract. Text 2 warns him.
- D, tying the omission to its line, is the best. It needs variations with lines (step 3).

**Exact rule** (`certSum`), at the rate stored in `c1.fx` (before `c1`: the project's rate):
1. Revised contract per currency = lines + additions − omissions. An omission larger than what the contract has in its currency takes the rest from the other one: $2,000 on a dinar contract at 1,310 = 2,620,000; at 100 % 275,032,287, at 0 % 0 **[calc]**.
2. Work counted = the smaller of certified work and revised contract, per currency.
3. If work + materials on site is above the revised contract, both currencies together, materials are cut by the excess.
4. The cut is one row, "Less the part above the revised contract", stored as `sum.less`. % complete = work counted ÷ revised contract.

400,000 random cases: never negative, never above the contract; and for omissions always 0 at the start and exactly the contract at the end **[calc]**.

The row appears on screen, print, Excel and WhatsApp. Net, retention, client %, retention held and cash flow follow.

### 3. Old projects
Issued certificates stay. If one billed above the contract, the next one comes out lower or negative. That is the correction, and the row shows why.

### 4. Meets
After OF-1, same function as OF-2. OF-8: only the approved version of an omission counts.

### 5. Proof
`tests_mr/c3_omit.js`, demo: approve an omission of 20,000,000; new certificate at 0 %: 0. All lines 100 %: certified work 277,652,287, row −20,000,000, gross 257,652,287, 100.0 %. *3.2.1: 277,652,287 and 107.8 %* **[audit]**. With 5,000,000 materials left: still 257,652,287.

### 6. Texts
1. "Less the part above the revised contract"
2. "Work was removed from the contract. Leave its lines at the % that was really built." (draft, when an approved omission exists)

### 7. Size and risk
**M.** Totals of the lines and the gross differ when the row appears; the row must therefore be on every paper.

---

## OF-7. Swapping a material wipes certified work

### 1. Cause
A certificate stores its % under `lineKey` = trade | description | unit (`features.js:271`). A swap (`wiApply`, `:340-352`), a new name or a new unit gives another key, so the % is lost.

### 2. Repair
- **After the contract is stored:** nothing more to do. Percentages belong to the stored lines, which a swap does not touch. The new material appears in the bill, and text 4 of OF-1 shows the difference in money.
- **Before it** (only the first draft): `refreshTotals` (`app.js:204-211`) compares line item id → line before and after, and moves the draft's %. When items of different lines come together, the % is weighted by amount, to 0.1. Example: 6,000,000 at 30 % with 4,000,000 at 0 % = 18.0 % **[calc]**. Text 1.
- If a % finds no line (changed on another or an old phone), it is kept in the record and text 2 is shown.

### 3. Old projects
Swaps made before 3.2.2: the % is still in the record but its line is gone. If the first opening fixes the contract, that work has no line. Text 2 then shows on the draft; the person enters the % again.

### 4. Meets
OF-1 does most of it. Two bill lines with the same name still share one % (`app.js:613-629`), as today.

### 5. Proof
`tests_mr/c4_swap.js`, demo: swap the 120x60 tile, open IPC 2. IPC 1 stays 6,454,683, IPC 2 is 0, the line keeps its name and 30 %. *3.2.1: 3,957,362 and −2,497,321* **[audit]**. New project with a first draft at 30 %: swap, the new line has 30 %.

### 6. Texts
1. "The certified % of this work moved with it to the draft certificate."
2. "{0} certified percentages have no line in the bill any more. Check the draft."

### 7. Size and risk
**S.** The comparison must run before the old line list is thrown away.

---

## OF-4 and OF-5. Part payment shows Paid; deleting a receipt adds money

### 1. Cause
- `addReceipt` sets `paidAt` for any amount (`features9.js:82`).
- `delCash` (`:91`) deletes the receipt and leaves `paidAt`. `cashRows` (`:26-28`) then counts the whole certificate as money received by hand.
- `certPaid` (`features4.js:249-255`) marks it paid with no receipt.

### 2. Repair
**One rule, `certPay(cert, receipts)`,** gives money received, still owed, over, state and date. Receipts by date: first against the same currency, the rest against the other one with **the receipt's own** rate (`mrSettle`, line 23). No rate stored: it settles nothing and text 9 names it; never today's rate.

| Case | Result **[calc]** |
|---|---|
| 751,201; receipt 300,000 | Part paid, 451,201 owed |
| + $344.43 at 1,310 | Paid, on the date of the second receipt |
| 751,201; receipt $200 at 1,310 | Part paid, 489,201 owed |
| 751,201; receipt 800,000 | Paid, 48,799 more than asked |
| 1,000,000 IQD + $500; receipt 1,655,000 IQD | Paid |
| 6,454,683.32; receipt 6,454,683 (demo IPC 1) | Paid |
| payable below 0 | Nothing to pay |

A rest under 250 dinars, or under one cent, counts as paid (my call: 250 is the smallest note).

**"Mark as paid"** keeps its place and its rights but opens the "Money received" window with certificate, open amount (in displayed decimals), currency and date filled in, and saves a receipt. The hand mark without a receipt ends. A certificate in two currencies asks for one receipt per currency.

**Undo.** Paid by receipts: the chip shows text 5; the receipt is deleted in the cash book. Old hand mark: "Mark as not paid" as today.

**Deleting a receipt** asks with text 6 and recalculates the certificate.

**Stored.** Truth = the receipts. On the certificate `paidAt` (set when fully paid, else `null`) and new `paidBy:"receipt"`. `paidAt` is only a copy for old phones. `paidAt` with `paidBy:"receipt"` and no receipt left means not paid: this heals a receipt deleted on an old phone.

**Loading.** `loadSite` also loads receipts. `gAll` hides a failed read as an empty list (`features9.js:7`); here use `getAll` and show text 10 on failure, never "not paid".

**Everyone who follows:**

| Place | Shows |
|---|---|
| Certificate heading (`features2.js:231`), print, WhatsApp | state and what is still owed |
| Bell (`features4.js:299`) | stays while anything is owed; the open amount |
| Client page (`features5.js:272`, `renderClient`) | new `rec`, `open`, `st`; "Part paid" beside his answer |
| Home and company unpaid (`features9.js:232`), daily summary (`features14.js:34, 40`) | the open amount, not the whole certificate |
| Certificate list in "Money received" | open amount; paid ones last |
| Cash book and its Excel | receipts only, plus old hand marks |

### 3. Old projects
- **Hand mark, no receipt:** stays Paid and counts in full, as today. If 3.2.1 already lost a receipt (OF-5), it looks the same; the app cannot know. "What's new" asks people to check.
- **Marked Paid with a smaller receipt:** shows Part paid and, on that certificate, text 7. Nothing is written. Money received does not change, because 3.2.1 already counted only the receipt there.
- **A receipt added to an old hand mark:** money received would drop from the full amount to the receipt, so ask first with text 8.
- **Phone on 3.2.1:** marks part payments as Paid on its own screen until it reloads; 3.2.2 still shows them right.

### 4. Meets
- **Line 31 / decision 32:** the paid state stays plain text for people without the right. Its test expects "Mark as not paid" on the demo's IPC 1; that one has a receipt, so the test must use a hand-marked certificate.
- **Line 20:** amounts in displayed decimals; first. **Line 23:** `mrSettle`; first. **Line 25:** only the label.
- **OF-10:** its receipts have `workerId` and no `certId`; not touched.

### 5. Proof
`tests_mr/c5_paid.js`, demo with IPC 2 of 8,209,010 issued:
1. Receipt 300,000: "Part paid", 7,909,010 owed; money received 56,454,683 → 56,754,683; Home 1 · 7,909,010; bell stays. *3.2.1: Paid, bell gone* **[audit]**.
2. Delete it: 56,454,683, owed 8,209,010. *3.2.1: 64,663,693* **[audit]**.
3. Receipt of 7,909,010 more after step 1: Paid with that date, bell gone.
4. "Mark as paid" makes exactly one receipt; money received rises once.
5. The accountant sees the same text without a button.

### 6. Texts
1. "Part paid" · 2. "{0} received, {1} still owed" · 3. "Paid. {0} more than asked." · 4. "Nothing to pay"
5. "This certificate is paid by a receipt. To undo it, delete the receipt in the cash book."
6. "Delete this receipt? IPC {0} will then have {1} still owed."
7. "Marked as paid in an earlier version, but the receipts come to {0}. {1} is still owed."
8. "IPC {0} was marked as paid by hand. With this receipt only {1} counts as received, and {2} is still owed."
9. "{0} is not counted: no exchange rate is stored with it."
10. "The payments could not be read. Try again with a connection."

### 7. Size and risk
**M.** An engineering manager may mark as paid but has no cash book, so he cannot undo it; text 5 tells him where.

---

## OF-8 and SI-7. A changed variation keeps its approval; a refused one can never be approved

### 1. Cause
- `editVariation` (`features2.js:184-198`) saves any change and keeps the status.
- The client's answer is found by type and id only (`features5.js:280`, `renderClient`), so an old answer also covers the new amount and the buttons disappear.
- `clientApply` (`:296`) writes the answer without checking what he saw.

### 2. Repair
**Stored on the variation:**
```
rev: 1, 2 …                          missing = 1
ok:  {rev, title, kind, amount, cur, at, by}      last approved version, written at every approval
hist:[ {rev, title, kind, amount, cur, status, by, at, note} ]     earlier versions with their answer
```
**Editing.** A change of title, type, amount or currency after an approval, a refusal or any client answer makes a new version: old one into `hist`, `rev` + 1, status Pending. Text 1 is shown before saving. Reference and date alone ask nothing. A manager may still set Approved by hand (signed on paper); that writes `ok`.

**What counts.** `voNow(v)`: the present version if approved, otherwise `ok`, otherwise nothing. Used by `voTotals`, `contractLines` and the certificate. Without this, a changed variation that is already certified would drop out and make the next certificate negative. A refused new version leaves the old approval in force. Setting an approved one to Pending or Rejected by hand without another change takes it out of the contract, as today; text 5 first.

**Office list:** "Pending approval", and below it text 2 while `ok` counts.

**Client page.** Each variation carries `rev`, and `was` = the last earlier version with its amount and his answer. Buttons appear when there is no answer for this `rev`. "Waiting for you" counts only those. Under a changed one: text 3. Refused ones are published again after they are corrected, as today.

**His answer** stores also `rev`, `amount` and `title` as he saw them. Document `vo_<id>` for version 1, `vo_<id>_r2` for version 2, and so on, so the first answer is not overwritten.

**Late or offline answers.** Before saving, the client page reads the published copy again. Another version: show it with text 4, save nothing. No connection: refuse with text 6. The office applies an answer only if `ansFits` says its `rev` is the present one. An answer without `rev` belongs to version 1. Others are listed as "Answer to an earlier version", with no button. Bell and "Client decisions" use the same check.

**Certificates.** They cannot be edited after issue, so this hole does not exist there. What did move under his approval was the % and lines; OF-1 stops that. His answer to a certificate now stores the `amount` he saw.

### 3. Old projects
- Approved, no `ok`: taken as approved as it stands. A change made in 3.2.1 after the approval cannot be recognised. "What's new" asks to compare.
- Pending, no `rev`, but `clientAt` set: his answer was applied and the variation opened again. Read it as version 2, so he is asked. No write needed.
- Pending with an old refusal that was never applied: the office sees "Mark VO rejected" and a new small button "Ask the client again", which makes version 2.
- **Phone on 3.2.1:** its edit keeps "Approved" but `ok` has another amount. 3.2.2 treats that as not approved and counts `ok`. An old client page answers without `rev`: valid for version 1 only.

### 4. Meets
After OF-1 (`vos` on the certificate stores `rev`). OF-6: `ok` and `hist` go into the registry; `money.md` already refuses to convert a variation the client approved. SI-3 is the same fault.

### 5. Proof
`tests_mr/c6_vo.js`, demo:
1. VO 1, 4,500,000 approved, edit to 45,000,000: text 1, Pending, revised contract stays **277,652,287**. *3.2.1: Approved, 318,152,287* **[audit]**.
2. Client page: "45,000,000", "You approved IQD 4,500,000", Approve button. Approve and apply: 318,152,287.
3. VO 9,000,000 refused, corrected to 6,000,000: buttons, "1 waiting for you". *3.2.1: no button* **[audit]**.
4. Client page left open on 9,000,000 while the office changes it: Approve saves nothing and shows 6,000,000.
5. A stored answer without `rev` on version 2: listed as earlier, not applied.
6. The client page shows a new VO without reopening the project. *3.2.1: not after 6 seconds* **[app]**.

### 6. Texts
1. "The client answered an earlier version. After this change VO {0} waits for approval again."
2. "Until then the approved version counts: {0}"
3. "Changed. Before: {0}. You approved it on {1}." and "Changed. Before: {0}. You rejected it on {1}."
4. "The contractor changed this variation. Please check the new amount."
5. "VO {0} will no longer count in the contract. {1} is taken off."
6. "No connection. Your answer was not saved."
7. "Answer to an earlier version ({0})" · 8. "Ask the client again"

### 7. Size and risk
**M.** An old 3.2.1 phone drops a Pending variation from its own contract sum until it reloads.

---

## Choices for the owner

**1. Work is taken out of the contract. How should certificates follow?**
- **A. The certified total never goes above the new contract (recommended).** Right at the start and at the end, and right in between when the removed work is left open. Downside: if somebody certifies the removed work too, the client pays it early until the total reaches the contract; the app warns.
- B. Take off a share with every certificate. Downside: when the removed work is correctly left open it is taken off twice; in the demo 18.6 million dinars too little until the last certificate.
- C. Take off everything at once. Downside: the first certificate can be negative.

**2. Projects that already have certificates: when is their contract fixed?**
- **A. The first time you open them in the new version, at today's bill, with one sentence (recommended).** Stops the moving at once. Downside: if the bill was changed since the first certificate, the changed bill becomes the contract.
- B. When the next certificate is issued. Downside: until then the contract and the unlocked figures go on moving.
- C. Ask for each project. Downside: a question about a number the app no longer has.

## My calls
- The contract is fixed at the first issued certificate; the first one needs a connection and a value.
- Planned margin = fixed contract − today's direct cost.
- Tax is given back on a negative certificate, at most what was taken.
- A rest under 250 dinars counts as paid.
- "Mark as paid" makes a receipt; undo is deleting the receipt.
- The last approved version of a variation counts until the new one is approved.
- Line 22's small text and line 31's test change as said above.

## Left out on purpose
- **Step 3:** "Client accepted" (writes `c1` earlier), variations with lines, an omission tied to its line, a payment screen.
- **Step 4:** taking back or correcting an issued certificate, carrying an overpayment to the next one, reasons for changes, releasing retention.
- **Step 5:** certificate % from site reports; client page that refreshes with no office screen open.
- Not in this list: SI-10 (warning when the client refuses a certificate), SI-23 (empty later certificates), separate % for bill lines with the same name.

## Not proven
- The repair itself: nothing is built. The sums, limits and payments were run as small scripts, not in the app.
- The size limit of one stored record online (hence 400 lines per part).
- Two phones issuing the first certificate in the same second: step B2 makes it unlikely, not impossible.
- "Works on a 3.2.1 phone" is read from its code, not tried with two versions on one project.
