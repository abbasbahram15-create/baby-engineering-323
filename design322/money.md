# Money: OF-6, OF-9, OF-10 (release 3.2.2)

Live code = `S/boq/`. Everything marked "seen" was run on the 3.2.1 test copy on 22 December 2026 (`design322/money/p1.js`, `p2.js`, output in `.txt`). A prototype of the money list and its guard is in `design322/money/money_core.proto.js` + `guard_try.js`.

**Build order:** old line 20 → old line 23 → **OF-9** → old line 12 → **OF-10** (with OF-11, see there) → OF-1/2/4/7/8 (other designer) → **OF-6 last**, because its list must include every new money field the others add.

---

## OF-6. Changing a project's currencies

### 1. Cause
- `CONV_REG` (`features21.js:131-133`) is a hand-kept list. It lacks three collections added in version 30: `supPays`, `invoices`, `pchecks` (`features25.js:82`, `:46`, `features24.js:52-56`). Their amounts stay and only the currency label changes. The window counts from the same list, so it cannot warn.
- Seen while reading or running, same function, repaired here too:
  - **(a)** An issued certificate is rewritten: IPC 1 stored 6,454,683.32 IQD became 4,908.50 USD. Screen now recalculates 4,907.52, and the client page changes from "IQD 6,454,683" to "$ 4,908.50".
  - **(b)** `grandPair` is not converted (`:192-195`): it stayed 273,152,287.24 with the pair USD + EUR, so the project card reads dollars for dinars until the next bill edit.
  - **(c)** A collection that cannot be read is treated as empty (`:181`, `catch → []`) and is silently left out. The backup does the same (`features4.js:146`) and still says "saved".
  - **(d)** The rate stored with every payment is wiped (`:143`, `fx=null`). OF-9 and line 23 need that rate.
  - **(e)** Records are written one by one with the project last (`:191-195`). If the page is closed half-way, amounts are mixed, and a second try converts some of them twice.
  - **(f)** Unit rates are rounded to cents: tile 1,900 IQD became 1.44 instead of 1.4449. The demo contract became $207,692.60; 273,152,287.24 ÷ 1,315 is $207,720.37, so $27.77 is lost.

### 2. Repair

**One list, one pure file.** New `money_core.js` (in all three builds, loaded before `features21.js`; `module.exports` like `mreq_core.js`). It replaces `CONV_REG`, `CONV_POTS`, `CONV_LABEL`, `convDoc`, `convSrc`, `dropsIn`. `curConvert` uses only this file.

**The complete registry.** Slots are "IQD" / "USD" = first / second currency of the pair. "r" = unit rate, "pot" = `{IQD,USD}` object. **Bold = missing today.**

| Collection | Money fields | Currency field | Stored rate |
|---|---|---|---|
| lineItems | unitCost r, total | cur | – |
| lineItems | labourRate r | labCur (empty = cur) | – |
| variations | amount | cur | – |
| certs | mos / penalties | mosCur / penCur | – |
| certs | netToDate, toDate, due, payable | cur | – |
| certs | netP, payP (pots) | the pot's own keys | – |
| receipts, expenses, actuals, labourPay | amount | cur | fx |
| purchases | price r, total | cur | fx |
| **invoices** | **amount** (empty stays empty) | **cur** | **fx** |
| **supPays** | **amount**; also **forCur** (line 23: a currency with no amount) | **cur** | **fx** |
| **pchecks** | **quotes[].price** r | **quotes[].cur** | – |
| quotes | price r | cur | – |
| subs | amount | cur | – |
| subPays | amount | cur | fx |
| equip | rate r | cur | – |
| equipLog | fuelPrice r | fuelCur | fx |
| workers | wage r, otRate r | cur | – |
| advances | amount | cur | fx |
| wagePays | otRate r, gross, deduct, net | cur | fx |
| guar | amount, fee | cur | – |
| project record | fuelPrice r | fuelCur | – |
| project record | matPrices.* r / wages.* r | matPricesCur.* / wagesCur.* | – |
| project record | **grandPair, sum.contract, sum.direct, sum.recv, sum.spent, sum.unpaid.p** (pots) | own keys | – |
| project record | **grandTotal, directTotal** | currency | fx is replaced by the new rate |

**Where there is money that is not converted, and why**

| Place | Rule |
|---|---|
| `versions` | Frozen copies. Each carries its own pair in `curs` and is shown in it (`features.js:293`). Stays. The step that stamps `curs` on old ones (`features21.js:189`) stays. |
| Templates (`…/tpl`) | Company level, carry `data.curs`; `tplCur` handles another pair. Stay. |
| Rate library, price tracker | Company level, kept per real currency. Stay. |
| Activity log, `imports` | Text and row counts. Stay. |
| Site-app space `w/<siteKey>` | No money at all: publishing leaves prices out (`features3.js:142-156`), and a scan of all saved demo states found none. |
| View-only copy `sh/<shareKey>` and client page `sh/<clientKey>` | Copies made from the project. Republished after the change, as now. If that fails, say so (text 9). |

**What converting one record does**
1. Amounts: as now (`makeConv`). Unit rates keep 4 decimals when the new currency has cents, 2 decimals when it has none.
2. The stored rate follows the pair instead of being wiped. With old rate `r` (1 second = r first), `k0`/`k1` the factors of the old first/second currency (1 if it stays):
   - both old currencies end in the same currency → `fx = null` (nothing left to convert);
   - otherwise `x = r × k0 ÷ k1`; store `x` if the old first currency lands in the new first slot, else `1 ÷ x`.
   - Effect: a payment of $1,000 at 1,400 against a dinar contract, with dinars becoming euros at 1/1,500, settles €933.33 before and after (new rate 1.0714).
3. `forCur` moves to the slot of its converted currency.
4. **A record is written only if a value really changes.** So a certificate whose currency stays is byte-identical afterwards.

**Stored contracts and issued certificates.** Both ways weighed against the owner's rule "certificates stay exactly as issued":

| | For | Against |
|---|---|---|
| Convert them | The change always works. | Breaks the rule. The signed paper says 6,454,683 IQD, the app says $4,908.50. "Previously certified" on the next one is a figure nobody signed. |
| **Refuse (chosen)** | The rule holds, no reader needs a second currency pair. | From the first certificate, the project keeps that currency. |
| Keep old certificates in the old pair beside new ones | Most flexible. | `certCalc`, cash book, client page, Home, Excel, daily summary and unpaid totals would all have to mix two pairs. Not a small repair. |

Exact rule (`convBlock`, pure). The change is refused if a currency that would be **dropped** holds an amount (not zero) in any of these:
- an issued certificate, including the contract lines and terms the OF-1/OF-2 repair stores in it;
- the bill or an approved variation, when at least one certificate is issued (that is the certificate's contract);
- a variation the client approved (`clientAt`), even without a certificate (same principle as OF-8);
- a stored accepted contract, once step 3 creates one.

So on the demo (IPC 1 issued, all in dinars) IQD + USD → USD + EUR is refused, while IQD + USD → IQD + EUR is allowed. A **draft** certificate is converted.

**The window**, in this order:
1. On opening it reads all registered collections. If one cannot be read, "Convert project" stays off and text 2 names it.
2. With no connection, or with changes waiting (`!navigator.onLine || OQ.length`): text 3, button off.
3. If `convBlock` finds something: text 1, button off. The other currency can still be chosen.
4. If `moneyUnknown` (below) finds a currency or number the list does not know in any project record: text 4, button off.
5. Otherwise the list under "Converted to the new currencies" shows every collection with a count, plus "Supplier payments", "Supplier invoices", "Price checks", "Prices and wages of the project". Counts come from the registry, so window and conversion cannot differ.
6. New line: text 5 (nobody else should be working).

**Convert:**
1. Read everything again; repeat checks 1-4.
2. Backup if ticked. A collection that fails makes the backup fail (existing sentence "The backup was not saved, so nothing was converted.").
3. Save the version as now.
4. Write the project field `convJob = {id, from:[…], to:[…], map, fx, main, by, at}`.
5. Write each changed record with its patch plus `cj: <job id>`.
6. Write the project record in one update: `curs`, `fx`, `fxAt`, `currency`, `baseCur`, prices, wages, `sum` pots, `convJob: null`.
7. `openProject`, then `refreshTotals()` (writes `grandPair`, `grandTotal`, `directTotal`), republish the copies.

If the project opens with `convJob` set, a red bar shows text 6 with the button "Finish it" (people who may change currencies). Finishing runs steps 5-7 with the stored figures and **skips records whose `cj` is the job's id**, so nothing is converted twice.

**The guard against a forgotten money field.** `moneyUnknown(collection, record)` returns every number, and every field holding a currency, that is neither in the registry nor in a second list `PLAIN` (quantities, percentages, sizes, dates). Used three ways:
- **Unit test** `boq/tests/money_core.test.js`: (1) scans the source for all names in `pcol("…")`, `pdoc("…")`, `getAll("…")`, `gAll("…")` and the `SUBCOLS` lists; each must be in the registry, in `PLAIN` or be `versions`; (2) runs `moneyUnknown` over all saved demo states.
- **Every browser test**: `h.done()` in `tests_mr/mr_lib.js` runs it over the test's final stored data. A test that uses a new money field fails until the field is classified.
- **In the app**: window check 4.

The prototype was run: 32 collections, all classified; exactly `invoices, supPays, pchecks` missing from today's list; 11,779 records with no unclassified number; an invented `expenses.deposit` and `tasks.costCur` are both caught.

**Readers that must follow** (all read stored slots, so no edit is needed, only the test): cash book and its Excel file, Unpaid invoices, Invoices, purchase list, price checks, subcontractors, payroll, guarantees and their print, Home cards, company overview, one-currency total, daily summary, bill and tender, client page, view-only link.

### 3. Old projects
- Nothing is rewritten on opening.
- Projects already changed with 3.2.1 while they had supplier payments or invoices hold wrong amounts. The app cannot know safely which were typed later, so nothing is corrected automatically. "What's new" asks the person to check them (text 10).
- After such a change old payments have no rate; OF-9 shows them and offers "Change rate".
- A phone still on 3.2.1 ignores `cj` and `convJob`, but its own window still has the old fault until it reloads. A phone that has the project open during a change keeps the old pair in memory; hence text 5.

### 4. Meets
- **OF-1, OF-2, OF-4, OF-7, OF-8**: any amount they store (contract lines, terms, part payments, approved amount) must be added to the registry in the same commit; the guard enforces it. Pots and slots inside certificates are still re-labelled when a currency only changes its slot (USD + EUR → EUR + GBP moves EUR from second to first), so nested lines need registry entries even though issued ones are never re-valued.
- **Line 23**: `forCur`. **Line 12**: second payments of a week are ordinary `wagePays`. **Line 20**: Home reads the pair together with the pots, so both must be saved in the same update (step 6). **Line 6**: a refused write reloads the project; the red bar then appears. **Line 8**: strip `convJob` on restore only if it is null; otherwise keep it, so a restored half-changed copy can be finished.

### 5. Proof
Unit, `money_core.test.js`:
- 1,200,000 IQD at 1,315 → 912.55; invoice 900,000 → 684.41; price check 6,500 → 4.9430; empty invoice amount stays empty.
- Rates: 1,400 → 1.0714 (dinars to euros at 1/1,500, pair USD + EUR); 1,310 → 1,523.2558 (dollars to euros at 0.86, pair IQD + EUR); 1,310 → null when dinars become dollars.
- `convBlock` for the four cases above. A second run with the same job id changes nothing.

Browser, `tests_mr/m1_currency.js` (state s8):
- **A. Refused.** Demo as it is, USD + EUR: text 1 names IPC 1 and IQD; button off; the stored data is identical before and after. *Today: it converts.*
- **B. Other currency.** IQD + EUR: allowed; the IPC 1 record is identical; the client page still says "IQD 6,454,683". *Today: the record is rewritten.*
- **C. Converted.** IPC 1, its receipt and the client approval removed by set-up; supplier payment 1,200,000, invoice 900,000 and price check 6,500 added. USD + EUR at 1,315: the window lists "1 Supplier payments", "1 Supplier invoices", "1 Price checks"; stored 912.55 / 684.41 / 4.943; `grandPair` within 3 dollars of 207,720.37; Home card shows the same. *Today: 1,200,000 / 900,000 / 6,500 dollars; `grandPair` 273,152,287.24.*
- **D. Cannot read.** The mock refuses `supPays`: text 2, nothing written. *Today: converts the rest.*
- **E. Stopped half-way.** Page closed after 20 records, reopened: red bar; "Finish it"; result deep-equal to C apart from the job id. *Today: mixed amounts.*

### 6. Texts
1. "{0} is already issued in {1}. Issued papers stay exactly as they are, so this project keeps {1}. You can still change the other currency." ({0} = "IPC 1" or "VO 2, approved by the client")
2. "The app could not read: {0}. Nothing was changed. Try again with a good connection."
3. "Some changes are still waiting to be sent. Connect to the internet and wait until they are sent, then change the currencies."
4. "This project holds amounts this version cannot convert ({0}). Nothing was changed. Update the app and try again."
5. "Do this when nobody else is working in this project."
6. "A change of currencies was stopped before the end. Amounts are mixed until it is finished."
7. "Finish it"
8. Labels: "Supplier payments" exists; new "Supplier invoices", "Prices and wages of the project"; "Price checks" exists.
9. "The project was converted, but the client page could not be updated. Open Client portal and press Update now."
10. What's new: "If you changed the currencies of a project before this version, check its supplier payments, supplier invoices and price checks."

The hint "Money already received or paid in a currency you drop…" stays.

### 7. Size and risk
**L** (about: list and pure functions M, window and finishing M). Risks: a wrong entry in `PLAIN` hides a money field (review that list by eye once); 4-decimal rates show more digits in the rate boxes; tests that quote the old window text (`test29`).

---

## OF-9. A subcontractor paid in the other currency

### 1. Cause
`subCalc` (`features5.js:176-180`) adds to "Paid" only payments in the contract's currency. Others go to `other`, which the screen shows beside "Paid" but never takes off. Statement (`:215-219`) and WhatsApp (`:223`) use `paid` and `due`, so they are wrong too. The rate is stored with every payment (`fx`, `:212`) but not used here. Seen: Hawre Tiling due 3,840,000; after $2,000 (stored rate 1,315) still 3,840,000.

### 2. Repair
**Shared rule (one function with line 23).** In `mreq_core.js`: `mrSettle(amount, from, to, fx)` → `{amount, ok}`:
- same currency: the amount as it is;
- other currency with a rate above 0: to the first currency `amount × fx`, to the second `amount ÷ fx`, rounded to two decimals (`mr2`);
- other currency without a rate: `{amount: 0, ok: false}`. Never today's rate, never NaN.

Line 23's `mrPaySettle` calls it. OF-9 and OF-10 call it.

**`subCalc`** returns:
- `paid` = everything settled, in the contract currency; `due` and `left` follow from it;
- `conv` = list of `{p, amt}` for converted payments;
- `noRate` = pot of payments that could not be converted;
- `other` is removed (its only reader is the screen).

No `forCur` on these payments: the payment names its subcontractor, and that has one contract currency. **Nothing new is stored.**

**Every place**

| Place | What it shows (demo + $2,000 at 1,315) |
|---|---|
| Subcontractors, Paid | 5,630,000 IQD; small line "includes $ 2,000.00 = IQD 2,630,000" |
| Balance due / Total row | 1,210,000 IQD / same |
| Payment without a rate | small line under Paid, text 2; the amount is not taken off |
| Recent payments | under the dollar amount: "= IQD 2,630,000" beside the existing "@ 1,315"; button **"Change rate"** (line 23's window, same words, note and log; writes only `fx`, on `subPays`) |
| Pay window | currency differs: live line text 1 under the amount, updated with amount, currency and rate, so 3,840,000 left in the box with "USD" chosen is noticed. Hint text 3 |
| Statement | "Less paid to date − IQD 5,630,000", "Balance due IQD 1,210,000". In the payment table a second line under the dollar amount: "= IQD 2,630,000 (1 USD = 1,315 IQD)". Payment without a rate: text 2 below the table |
| WhatsApp | same totals; after "Less paid to date" one line per converted payment, "$ 2,000.00 = IQD 2,630,000"; text 2 if needed |
| Alert "Subcontractor overpaid" (`:343`) | follows by itself |
| Site costs (`features3.js:103`) | already uses the same stored rate; no change |
| Cash book and Excel, company overview, Home, daily summary | **No change:** they show the real money, $2,000 out. They agree because the converted figure is always shown with its dollars. |

### 3. Old projects
Balances of old projects with such payments go down when opened; this is the correction, and "What's new" says so. If the balance passes zero, "overpaid" and the alert appear. Rates saved earlier were seldom checked: "Change rate" corrects them. Payments without a rate (very old, or wiped by a 3.2.1 currency change) stay off the balance, now with a sentence and the button. A phone on 3.2.1 shows the old balance until it reloads.

### 4. Meets
**Line 23 first** (rule, words, "Change rate" window; make that window take the collection as a parameter). **OF-6** keeps the stored rate valid. **Line 17**: numbers through `nf`. **Line 31** is untouched.

### 5. Proof
Unit (`mreq_core.test.js`): 2,000 USD → IQD at 1,315 = 2,630,000; 2,630,000 IQD → USD = 2,000; no rate → `ok:false`, 0.

Browser `tests_mr/m2_sub.js` (s8, owner): pay Hawre $2,000 → Paid 5,630,000, due **1,210,000** (7,200,000 − 360,000 − 5,630,000); saved statement and WhatsApp text contain both; cash book spent rises by exactly $2,000 and its dinars stay 12,234,688; reload: same. "Change rate" to 1,300 → 5,600,000 / 1,240,000, payment still $2,000. Second payment of $2,000 at 1,315 → overpaid. A payment stored without `fx` → sentence shown, balance unchanged by it. *Today the balance stays 3,840,000 in all of them.*

### 6. Texts
1. "Takes {0} off the balance at this rate"
2. "{0} is not taken off the balance: no exchange rate is stored with this payment."
3. "Paying in the other currency? Enter the rate you agreed with the subcontractor."
4. "includes {0} = {1}"
5. "Subcontractor payment rate changed" (log). "Change rate" and "Only the rate changes. The money paid stays as recorded." come from line 23.
6. What's new: "Payments to a subcontractor in the other currency are now taken off his balance."

### 7. Size and risk
**S-M.** Risk: a careless old rate now moves a balance. The screen shows the rate and both amounts.

---

## OF-10. A worker who left with unpaid days

### 1. Cause
The payroll table and the attendance table (`features9.js:115`), "Pay all" (`:155`) and the rows of the print and WhatsApp (`payRowsNow`, `:161`) take only workers with `active !== false`, and `editWorker` (`:136-142`) saves "Left the site" without a word. Also found:
- **An advance larger than the wages cannot be settled for anybody.** Seen: Hama with an advance of 250,000 and wages of 165,000 gets net 0 and **no button** (`:129` needs net > 0); "Pay all" says nobody is waiting. His days stay unpaid and the advance is never reduced, though `payWorker` (`:152`) would allow it.
- **OF-11** sits in the same line: `advBal` (`:109`) adds 100 dollars as 100 dinars. "Until his advance is settled" would then be judged on a wrong number, so it is repaired here.

### 2. Repair
**Helpers** (`features9.js`):
- `advBal(wid)`: each advance and each deduction through `mrSettle` into the worker's present currency, minus advances paid back (receipts with this `workerId`). Entries without a rate are not counted and are named under the balance (text 9).
- `openDays(w)`: for each week (Saturday start) in which he has attendance marks: marked days minus the days in line 12's `weekPaid`. Only more than 0 counts. Returns `[{from, days, amount}]`, amount = days × today's wage. A week that holds an imported payment for him is skipped, as in line 12.
- `settled(w)`: no open days beyond `closedDays`, and (`advBal` = 0 or `closedAt` set).
- `payPeople(from)`: used by **all four places**. Working people, then those who left and for whom one of these is true:
  - (a) he has a mark or a payment in that week. This stays true for ever, so paid weeks keep his row;
  - (b) he is not settled and the week is not earlier than his last marked week (no marks: the week of his last advance). So the accountant also sees him under "This week".

**Setting "Left the site".** Saved as now (`active:false`) plus `leftAt` (date). If he is not settled, the message is text 1 with his figures. He leaves the phone's attendance list at once, as today; his last days can still be marked in the office table.

**His row:** a small grey mark "Left the site" beside the name. In a week other than the unpaid one: line 12's yellow chip "Not paid yet: 5.5 days · IQD 165,000" as a button that jumps to that week (action `payGo`).

**Paying him.** "Pay" and "Pay all" work as for everybody. One exception to line 12: its "Pay the difference" deducts nothing because the advance waits for next week. A worker who left has no next week, so for him the difference **does** deduct the advance, up to the amount.

**Advance larger than wages** (everybody, not only those who left):
1. When net = 0 and the deduction > 0, the row shows the button "Settle from his advance". It saves the usual `wagePays` record with `net: 0`. "Pay all" includes these rows. The cash book gets no row (the money left when the advance was given).
2. For a worker who left, the rest stays open with text 3 and two buttons:
   - **"Paid back"**: amount (rest filled in), currency, rate, date. Saves a `receipts` record `{kind:"other", cat:"Advance paid back", workerId, amount, cur, fx, date, from:<name>, note, by, createdAt}`. The cash book shows it as money in; deleting that row brings the balance back.
   - **"Close his account"**: asks text 6 with days and advance, then saves on the worker `closedAt`, `closedBy`, `closedDays` (open days at that moment) and a log line with the amounts. No money moves. The register keeps showing the advance with the mark "closed", so it is still there if he comes back.

"Close his account" is also the way out for people who left long ago and were paid outside the app. Setting him back to "Working", or giving a new advance, clears `closedAt` and `closedDays`. More open days than `closedDays` brings him back on the list.

**Who follows:** attendance table, payroll table with totals, "Pay all" and its question, printed pay sheet (mark after the name; weeks other than his unpaid one print him with 0 days only if something is open), WhatsApp text, Workers register, cash book (label "Advance paid back"). Unchanged on purpose: number of workers on Home and phone list (working people only), daily summary.

### 3. Old projects
Nothing is rewritten. On first opening, people already marked "left" who still have unpaid days or an advance appear again. That is the hidden money coming to light; nothing is paid by itself. No `leftAt` is needed for the rule. A phone on 3.2.1 still hides them; its cash book is right, including "Advance paid back", but it shows the advance as still open.

### 4. Meets
**Line 12 first** (`weekPaid`, difference payments, chip text; `payRowsNow`, `:124`, `:151`, `:155` are the same lines). **Line 20**: new payments in whole dinars, also with net 0. **Line 18**: wages stay hidden from people without the permission. **OF-5** (deleting a receipt): a receipt with `workerId` has no `certId`, so it is not affected; keep it so. **OF-6**: `closedDays` goes into `PLAIN`; no new money field. **OF-11** is thereby done.

### 5. Proof
Browser `tests_mr/m3_left.js` (s8, accountant, week 28 Nov – 4 Dec):
- **A.** Undo Hama Rashid's payment (5.5 days, 165,000, deducted 50,000, net 115,000). Set Left: message with 5.5 days and IQD 165,000; payroll and attendance keep **5 rows**, his with the mark; print and WhatsApp contain him. "Pay all": question shows IQD 115,000 for him together with line 12's differences for the other four (105,000), 220,000 in total; stored `{days:5.5, gross:165000, deduct:50000, net:115000}`. Next week 4 rows; back in this week 5 rows, "Paid". *Today 4 rows at once, no message.*
- **B.** With line 12 only (his 5 days stay paid): Left → open 0.5 day, IQD 15,000; "Pay the difference" → he disappears from next week.
- **C.** As A, but a further advance of 200,000 first (balance 250,000): button "Settle from his advance" → `{gross:165000, deduct:165000, net:0}`, money spent unchanged; balance **85,000**; next week he is still listed with text 3. "Paid back" 85,000 → money received + 85,000, balance 0, next week 4 rows. Delete that receipt → he is back with 85,000. *Today: no button.*
- **D.** Instead of paying back, "Close his account" → 4 rows next week, register shows 85,000 and "closed". New mark of one day in the office → listed again.
- **E.** Advance of 100 USD at 1,315 → balance 131,500. *Today 100.*

### 6. Texts
1. "{0} stays on the payroll until his last days and his advance are settled. Not paid yet: {1} days · {2}. Advance: {3}. You can still mark his last days here."
2. "Settle from his advance"
3. "He still owes {0} of his advance."
4. "Paid back"; "Advance paid back" (cash book); "Advance paid back by {0}" (window title)
5. "Close his account"
6. "Close his account without settling? Not paid: {0} days · {1}. Advance still open: {2}. No money is recorded. He leaves the payroll; his record stays in the Workers list."
7. "closed" (mark); "Worker account closed" (log)
8. "Left the site" exists. Line 12 brings "Not paid yet: {0} days · {1}".
9. "{0} of advances is not counted: no exchange rate is stored with it."
10. What's new: "Workers who left stay on the payroll until they are paid. Some who left earlier may appear again."

### 7. Size and risk
**M.** Risks: old projects may show many people at first (hence "Close his account"); `openDays` runs over all marks for each redraw, so work it out once per redraw; a wage changed after he left values his open days at the new wage, as line 12 does.

---

## Choices for the owner

**1. Changing the currencies of a project after a certificate is issued**
- **A. Not allowed when it would change an issued certificate or a variation the client approved (recommended).** The paper and the app always say the same. Downside: from the first certificate the project keeps that currency.
- B. Convert everything, certificates too. Downside: the app shows a figure that is not on the signed paper; breaks your rule.
- C. Old certificates stay in the old currency, new ones use the new one. Downside: much more work, not in this release; every total then mixes two pairs.

**2. A worker leaves and his advance is larger than his last wages (example: he still owes 85,000)**
- **A. He stays on the list until he pays it back, or the accountant closes his account; the app keeps the open amount in his record (recommended).** Downside: one more press for the accountant.
- B. The app drops the rest by itself when his days are paid. Downside: the money is forgotten without anyone deciding it.
- C. He stays until he pays, with no way to close. Downside: people who never come back stay on the list for ever.

**Settled by me ("my call")**
- Unit rates keep 4 decimals when converted. Only changed records are written.
- A stopped change can be finished, and is not undone automatically.
- Payments without a rate are never converted at today's rate. Cash book and Home keep showing real money.
- No new stored field on subcontractor payments.
- "Settle from his advance" works for all workers. OF-11 is repaired here because OF-10 depends on it.
- Money a worker pays back is recorded as money in, in its own category.

## Left out on purpose
- **Step 3:** frozen contract and approved variations as records (then `convBlock` reads them); part payments of certificates; editing or deleting supplier and wage advances.
- **Step 4:** cost sheet, closed months, corrections with a reason; a machine's old rate (OF-12); unpaid weeks of **working** people shown in later weeks (line 12 shows them inside their own week).
- **Later:** store the real currency code with every amount instead of "first / second currency". That would end this kind of fault; it needs a conversion of all data, so not now.
- Converting an old payment at its own day's rate instead of the one rate typed in the window: the window promises one rate, and that stays.
- Repairing projects already changed with 3.2.1: cannot be done safely by the app.
