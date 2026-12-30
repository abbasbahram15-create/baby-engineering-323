# Material requests, from engineer to payment — design

B.A.B.Y Engineering app, version 30 · 30 November 2026 · for approval by Bawar Abbas

## 1. Why

Two problems on site today:

1. **Materials arrive late.** Nobody can see where a request is stuck, so workers wait.
2. **Invoices get lost.** Paper invoices go missing between the buyer, the store and the accountant.

Also, **the accountant pays suppliers later**, but the app treats every purchase as paid the moment it is recorded,
so nobody can see what is still owed to each supplier.

## 2. Goals, non-goals, anti-goals

**Goals**
- An engineer starting a job can request everything that job needs in one go, and type in anything extra.
- Every request shows its journey with dates, so anyone can see where it is stuck; late requests turn red.
- Every purchase has its invoice as a PDF (made from a photo) that reaches the accountant; a missing invoice keeps reminding the buyer.
- The accountant sees what is owed to each supplier and records payments; the cash book counts money when it is really paid.
- One tap sends a WhatsApp message to the next person at each step.

**Non-goals (not in this version)**
- Sending WhatsApp messages automatically, push notifications or e-mails (not possible from a claude.ai page; see 11).
- Sending purchase orders to suppliers (the existing "Request quotation" stays as it is).
- Reading invoice amounts automatically from the photo (possible later with the app's AI).
- A full accounting ledger; the cash book stays the money record.

**Anti-goals (would count as failure even if it works)**
- Anything that slows down requests needed today (no approval for them).
- Any price reaching the site app (engineers and storekeepers never see prices).
- The two views (section 4) ever disagreeing about stock or status.
- Losing or changing existing data, or changing past cash book figures.

## 3. Decided with the owner

| Topic | Decision |
|---|---|
| Starting a job | Button on the job: list of materials filled from the bill of quantities; engineer can change quantities, untick lines, **type his own materials**. |
| Ahead of time | Engineer can still request for any later date, like today ("as before"). |
| Approval | **Option C:** needed today → goes straight out. Needed on a later day → waits for a manager's approval. |
| Price check | **Optional:** the buyer *can* ask cost control to check a price. |
| Receiving | The storekeeper receives purchased materials into the store, then tells the engineer. |
| Invoices | Buyer and storekeeper photograph invoices; the app makes a PDF; they can name it; it goes to the accountant. |
| Paying suppliers | **The accountant pays later** → an "Unpaid invoices" list. |
| WhatsApp | One-tap WhatsApp buttons with the message ready; a phone number for each person. |
| How to build | **Both ways (section 4)**, sharing one set of records, with an on/off switch for each. |
| Guides | The user guides (English, Arabic, Kurdish) get the new steps, with screenshots. |
| Biggest problems | Late materials and lost invoices. |

## 4. Approaches

1. **Build on the existing Store and Purchases.** Steps appear inside the tabs people already use. One place to request; stock stays right; old data keeps working. Risk: stock timing changes (handled in 13).
2. **A new "Material requests" tab.** Every request as a card with its journey and the right button for the viewer. Clear and complete in one place.
3. **Quick version with existing tools** (automatic office tasks, invoices in Documents). Dropped: no dates per step and no missing-invoice tracking, so it does not fix late materials or lost invoices.

**Chosen: 1 and 2 together, as two views of the same records.** Every request, purchase, invoice and payment is stored once.
An action in one view shows instantly in the other. A project setting can switch off either view later without losing data.
Building two separate systems was rejected: the store and the new tab would disagree about stock.

## 5. The journey of a request

```
Engineer sends ──► needed today? ──yes──────────────────────┐
                        │ no                                 ▼
                        └─► Awaiting approval ─► Approved ─► Open
                                    └─► Rejected (reason)     │
                    already in store? ◄───────────────────────┘
                     yes │                 │ no (or only part)
                         ▼                 ▼
              Ready to hand out      To buy ─► (price check, optional) ─► Bought, on the way
                         │                                          │
                         │                         storekeeper confirms ▼
                         │                                       Arrived
                         └──────────────► Ready to collect ◄────────┘  (engineer told)
                                                 ▼
                                    Handed out (or partly) ✓
```

- Each line of a request (each material) moves on its own: some lines can be in store while others are being bought.
- Every step keeps **who** and **when**. The card shows the dates of all steps.
- **Late** = "needed by" date has passed and the line is not handed out. Late lines are red everywhere.
- The engineer can cancel a line until it is bought, and change quantities until it is approved or bought.
- A request made by someone who can approve (project manager, engineering manager) needs no approval.

## 6. Step by step, by job

**Site engineer (site app, no prices)**
- On each job in **Tasks**: **Start work & request materials**. Also in **Store** and the new **Requests** tab: **Request materials for a job** (pick place and trade) and the old **Request material** for a single item.
- The list is filled from the bill of quantities for that place and trade, including wastage, minus what was already handed out or requested for it. He changes quantities, unticks lines, adds his own lines (name, unit, quantity), sets "needed by" (today or later) and a note.
- He sees for each line whether it is in the store.
- Later: his requests with their status; "Ready to collect" ones are highlighted.

```
Request materials — Tiling · Bedroom 1 · Floor 2
Needed by: [ 05 Dec 2026 ]        later than today → a manager approves first
☑ Porcelain tile 60×60   [ 34 ] m²    in store: 0
☑ Tile adhesive          [  9 ] bags  in store: 12
☑ Grout                  [  3 ] kg    in store: 0
＋ Add a material that isn't listed
Note: [ ...................................... ]          [ Send request ]
```

**Project manager / engineering manager (office)**
- **Awaiting your approval**: approve, change quantities, or reject with a reason. Bell alert; WhatsApp button to tell the engineer.
- Sees all requests, late ones first.

**Buyer (office)**
- **To buy**: one task per request line that is not in the store, earliest "needed by" first, late ones red. Lines of the same material can be bought together.
- **Ask cost control** (optional): supplier, price per unit, currency, optional photo of the quote. Sees the answer on the task.
- **Record purchase** from a task (fills material and quantity): price, currency, rate, supplier (pick an earlier one or type new), **Pay later** (default) or **Paid on the spot**, and **invoice photo(s)** → PDF. Or **Invoice to follow**: the purchase is then marked "Invoice missing" until a photo is added.
- After saving: WhatsApp button to tell the storekeeper what is coming.

**Cost control (office, still cannot change prices)**
- **Price checks**: each shows the supplier price next to the bill-of-quantities rate, the last prices paid and the price tracker. Answer **OK** or **Too high** with a comment. Bell alert both ways; WhatsApp button.
- The answer is advice; the buyer can buy either way.

**Storekeeper (site app, no prices)**
- **Arriving**: what the buyer bought and is on the way (material, quantity, supplier, date; never prices).
- **Receive**: confirm the quantity that actually arrived (can be less; the rest stays "on the way"). **Stock goes up now.** Can photograph the delivery note or invoice → PDF, named, sent to the accountant.
- **Tell the engineer**: marks the lines "Ready to collect" and opens WhatsApp to the engineer.
- **Hand out** as today; the line becomes "Handed out".
- A supplier who delivers straight to site without the buyer: **Receive into store** as today, with an invoice photo; the accountant enters the amount (below).

**Accountant / accounting manager / cashier (office)** — in **Cash book & payroll**:
- **Invoices**: every invoice PDF, who sent it, the purchase it belongs to. Mark **Checked**. Invoices sent by the storekeeper with no purchase come in as **Amount to enter**: the accountant types supplier, amount and currency, and it becomes a supplier invoice.
- **Unpaid invoices**: per supplier and currency — invoiced, paid, **balance owed**, oldest unpaid date, optional "pay by" date (overdue in red).
- **Pay supplier**: amount, currency, rate, date, method (cash / bank transfer / cheque) and reference. Pays one invoice, or an amount applied to the oldest invoices first. Goes into the cash book as money out.
- **Purchases missing an invoice**, with a WhatsApp button to remind the buyer.
- New card in the cash book: **Owed to suppliers**.

## 7. The two views and the switch

- **View 1, inside existing tabs:** Store (request for a job, awaiting approval, arriving, ready to collect), Purchases (to buy, price checks, invoices), Cash book (invoices, unpaid invoices, pay supplier), Tasks (start work & request).
- **View 2, the new "Material requests" tab** (office and site app): cards with the journey and the viewer's action. Filters: **Needs me** · **Late** · **All open** · **Done**. Office sees prices; the site app never does.
- **Project setting** (project manager): "Show the Material requests tab" and "Show request steps inside Store and Purchases", both on by default. At least one stays on.

## 8. Invoices as PDFs

- Take one or more photos (camera on phones, files on computers). The app makes **one PDF, one page per photo**, inside the app, with no outside service. Photos are shrunk first so PDFs stay small.
- Automatic name: `2026-12-03 Erbil Cement Co — Portland cement.pdf`; the sender can rename it.
- Stored with the project's files and linked to its purchase; also shown in **Documents → Invoices** (new folder) for people who see documents.
- Photos and PDFs need an internet connection to upload, as photos do today. Everything else works offline and is sent later, as today.
- Site app: a storekeeper's invoice (which shows prices) goes into a drop-box that the office collects into the office side. In the site app he sees only the names of invoices he sent, never their contents or prices.

## 9. Money

- Each purchase is **Pay later** (default) or **Paid on the spot**.
- **Cash book:** counts money out when it is really paid: a purchase paid on the spot, or a supplier payment. Pay-later purchases do not count as spent until paid.
- **Site costs** (cost & progress, budget, cost control) count a purchase when it is bought, as today.
- Currencies are kept apart as everywhere in the app; payments keep their own rate.
- Unpaid invoices and payments can be exported to Excel like the cash book.

## 10. People, permissions and phone numbers

- New permissions in Team: **Approve material requests** (default: project manager, engineering manager), **Check prices** (default: cost control), **Pay suppliers** (default: whoever has "record money in and out": accountant, accounting manager, cashier).
- **Phone number** for each person in Team (optional, entered by the manager or by the person), used for WhatsApp.
- Existing jobs keep their current permissions plus these defaults.

## 11. WhatsApp and alerts

- WhatsApp button at each hand-off: engineer → manager (approval), manager → engineer (approved / rejected), engineer or manager → buyer (to buy), buyer → cost control, cost control → buyer, buyer → storekeeper (coming), storekeeper → engineer (ready to collect), buyer/storekeeper → accountant (invoice), accountant → buyer (invoice missing).
- It opens WhatsApp with the message written in the sender's language and the person's number filled in; they press Send. With no number saved, WhatsApp opens and they pick the contact.
- **Office bell:** awaiting approval, late requests, price checks waiting / answered, coming today, invoices missing, invoices to check, supplier payments overdue. **Daily summary:** late requests, arrivals, missing invoices, owed to suppliers.
- **Site app** (no bell today): a count on the Requests tab — engineer: ready to collect; storekeeper: arriving.
- Limit: nothing reaches a phone unless someone opens the app or presses a WhatsApp button.

## 12. Languages

All new screens and messages in English, Arabic, Kurdish (Sorani) and Turkish, right-to-left where needed.

## 13. Existing data

- Requests made before this version count as already approved; their status comes from today's data.
- Purchases recorded before this version stay in stock, count as **paid on the spot** (past cash book figures do not change) and never show "Invoice missing".
- From this version on, a purchase goes into stock when the storekeeper receives it, not when the buyer records it.
- Projects without a site link work as today (no site app, so the buyer's purchase goes into stock directly).

## 14. Guides

- English, Arabic and Kurdish user guides, version 30: a new chapter **"Materials: from request to payment"**, step by step with screenshots of every step, and updates in the chapters for the project manager, accountant, buyer, engineering manager and cost control, site engineer, and storekeeper, plus the contents page.
- New screenshots in each language from the demo company, which gets requests at every stage.
- Admin guide: no change.

## 15. Release

- App version 30 with a "What's new" note.
- Released together with the waiting changes: owner named in the terms, the AI clause, the Kurdish button fix and the code scrambling.
- Tested before release: every job's steps in both views and with each switch off, the four languages, phone and computer, offline sending, the PDF opening correctly, WhatsApp links, cash book totals before and after, and existing projects opening unchanged. Then the scrambled build is checked against the readable one, as before.
- Published only when the owner says so. The download page gets the new guides at the same time.

## 16. Calls made by the builder (owner can change any)

1. In-store lines go straight to the storekeeper; only missing ones go to the buyer.
2. Requests made by people who can approve need no approval.
3. Price check is advice only; it never blocks buying.
4. A purchase can fill several requests for the same material; anything extra goes into stock.
5. "Pay later" is the default; "Paid on the spot" for small cash buys.
6. Supplier payments go to the oldest invoices first unless an invoice is chosen.
7. Optional "pay by" date per invoice; overdue ones turn red.
8. WhatsApp messages are in the sender's language.
9. The storekeeper sees only the names of invoices he sent.
10. Old requests count as approved; old purchases count as received and paid.
11. Turkish has no user guide today, so none is made (the app itself is translated).
12. If the store has only part of a line (5 of 10), the 5 go to the storekeeper and the other 5 to the buyer.
13. One "needed by" date per request; the approval rule uses that date.
14. When a manager changes quantities while approving, the engineer sees the change with who and when.
15. Suppliers are picked from earlier ones or typed new; balances group by supplier name.
16. "Paid on the spot" purchases still need an invoice (lost invoices are the problem); they just owe nothing.
17. If an invoice amount differs from the purchase, the accountant can set the amount owed; it is marked "amount differs".
18. A price check can hold one or more supplier prices.
19. The Material requests tab shows for office people who request, buy, approve, check prices or handle money, and for engineers and storekeepers in the site app; never for clients.

## 17. Left to the builder

Field names and where records live (priced records office-side only), screen layout details within the app's existing style,
PDF page size, exact message wording, alert thresholds (for example "approval still waiting two days before needed"), test scripts.
