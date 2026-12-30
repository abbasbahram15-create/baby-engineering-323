# SITE: repair of SI-1, SI-4, SI-6 (release 3.2.2)

Live copy = `S/boq/*.js`. "Seen" = I ran it on `page_life.html`; my probes are `S/design322/site/p1.js` (villa, state v3) and `p2.js` (demo). Nothing below is built yet.
Build order inside this file: **SI-4, SI-6, SI-1** (SI-6 changes `siteAgg`, which SI-4 reads).

---

## SI-1. Concrete is asked for twice

### Cause
`BD.concrete` (`catalog.js:522-524`) always returns cement + sand + gravel AND "Ready-mix alternative <grade>" for the same volume. Every list takes all lines: `liBreakdown` (`app.js:306`, wrapped `features6.js:35`) feeds `purchaseList` (`app.js:668`) and `estMatsAt` (`features3.js:75`). The start-work window (`features23.js:26-65`) ticks every line it gets.
Seen, 28 m³ slab (28.84 with waste): cement 230.72 bags, fine sand 12.978 m³, gravel 24.514 m³, ready-mix 28.84 m³, rebar 2,884 kg.

**It is the only "alternative" line in the catalog** (searched `catalog.js` and `catalog_more.js`). It is reached by 10 items: `s_slab, s_beam, s_col, s_wall, s_footing, s_raft, s_stair, s_blinding, s_scc` (`catalog.js:251-259`) and `s_hordi` (`catalog_more.js:106`). The opposite gap: a custom item "Made of: Concrete" takes `slice(0,3)` (`features6.js:27`), so it can never be ready-mix.
The bill's money does not come from these lines. No price, certificate or tender changes.

### Every place that shows both today, and must follow

| Screen or file | Where |
|---|---|
| Bill line, small list under the item | `app.js:586` |
| Add-material window, "To order" | `features6.js:153` (live; `actions.js:336` is the replaced copy) |
| Materials to order, also in the BOQ and web editions | `features2.js:428-440` (live), `app.js:674` |
| Excel bill, sheet "materials" | `actions.js:726` |
| Quotation request text (4 languages) | `features.js:550` |
| Record a delivery | `features2.js:417` |
| Site control > Purchases "What to buy", record a purchase | `features3.js:382, 397` |
| Supplier quotes; purchase form with invoice | `features5.js:158`; `features24.js:114` |
| Site control > Materials (estimate / used) | `features3.js:334-338` |
| Store (estimate, list in the store forms), office and phone | `features5.js:22-27` |
| Start work, Request materials; office and phone; and the WhatsApp text of that request | `features23.js:16-63` |
| Daily report "Materials used today" | `features3.js:282-286, 314` |
| The site copy the phones read | `features3.js:144` |

All follow by themselves once `BD.concrete` returns one way. Only the start-work window, the daily report and the site copy need their own code.

### Repair
**A. One rule.** The recipe `concLines` goes into `rules_core.js`, `concWay` stands beside `liBreakdown` in `app.js`: all three editions need them (`features23.js` is not in the BOQ edition).
- New project field **`P.concMix`: `"ready"` or `"site"`**. Missing = `"ready"` (owner's choice 1).
- `concWay()` returns `P.concMix==="site" ? "site" : "ready"`. `BD.concrete(q,o)` uses `o.way || concWay()`:
  - ready: one line, the volume;
  - site: cement, sand, gravel as today;
  - both: the rebar line as today.
- `features6.js:27` drops `slice(0,3)`; it passes no `rebar`, so it gets the chosen way only.
- `concLines(way, grade, vol, k)` is the pure recipe function (`k` = cement kg/m³, bag kg, sand, gravel). `BD.concrete`, the start-work window and the report all use it.

**B. The name.** Stored names and keys stay exactly as they are (`"Ready-mix alternative C30/37|m3"`), because purchases, prices, store moves and reports are stored under them. Only the words shown change, to "Ready-mix concrete C30/37":
- English: one line at the top of `trTo` (`i18n.js:52`): for `en`, replace a leading `Ready-mix alternative ` with `Ready-mix concrete `.
- Wrap the material name in `T()` where it is printed raw: `app.js:587, 680`, `features2.js` materials rows, `features3.js:246, 248, 250, 286, 341, 386`, the purchase rows, `features6.js:157`, and the English column of `actions.js:726`.
- `dict.txt:815` and `dict_tr.txt:811`: new translation, same key.

**C. The project's choice (office).** At the top of **Materials to order**, only when the bill holds concrete:
> **Concrete comes as** [ **Ready-mix** ] [ Mixed on site ]
> *Used for the order list, the store and the site's requests. The engineer can still choose the other way for one job.*

Who: anyone who may edit the bill (`canWrite`); others see the choice as text. Saving: `touch({concMix})` + activity log "Concrete: ready-mix" / "Concrete: mixed on site". `touch` already republishes the site copy and the share link; the share copies the whole project record, so it follows.

**D. The site copy** (`publishSite`). `locs[rl].mats` holds the chosen way only, so a phone still on 3.2.1 shows one list. New beside it: `locs[rl].conc=[{trade,grade,vol}]` and top level `conc:{way, bag, sand, gravel, kg:{<grade>:kg}}`. No prices are in it.
A new phone that reads an old copy (no `conc`) builds the same: a line starting `Ready-mix alternative ` gives grade and volume; the lines `Cement … for <grade>`, `Fine sand`, `Coarse gravel 20 mm` of that trade are dropped; way = ready. This is safe because mortar uses other names (`Sand`, `Cement (50 kg bag)`, `catalog.js:476`).

**E. Start work / Request materials**, phone 390 px, only when the place and trade hold concrete:
```
Concrete · Whole building
Concrete C30/37: 28.84 m³ in the bill
Already asked for: 0 m³
[  Ready-mix  ✓ ] [  Mixed on site  ]     two buttons, half width each, 48 px high
How much this time?  [  28.84 ] m³
--------------------------------------------
[x] Ready-mix concrete C30/37      28.84 m3
[x] Rebar Grade 60 (allowance)      2884 kg
```
- The buttons are a radio group (`role=radio`, `aria-checked`; chosen = filled blue plus a tick, not colour alone).
- The first time, the project's way is pressed. Later, the way last used for this place and trade is pressed.
- Changing the way or the volume rewrites the concrete lines from the recipe. A quantity typed in a line afterwards stays. Rebar and other materials are not touched. The unit column gets a small gap (today "231" and "bag" touch).
- **Small pour:** type 2, press "Mixed on site": 16 bags, 0.9 m³ sand, 1.7 m³ gravel. The project's choice does not change. Next time the window offers 26.84 m³.
- Volume left = bill volume − volume already asked for. Asked volume is counted per request group and grade as `max(ready-mix m³, cement bags × bag kg ÷ cement kg/m³)`, so switching the way never offers the same concrete again, and an old double request counts once. Rejected and cancelled requests do not count (as `mrPrior` does today).
- Two grades at one place = two volume boxes, one pair of buttons.

Stored on each request line, inside the existing `job`: `job.conc=[{g:"C30/37", way:"ready", vol:28.84}]`. Nothing else in the move record changes.

**F. Daily report.** The same two buttons above the materials of a concrete trade. Pressed at start: the way of the newest live request with `job.conc` for that place and trade, else the project's way. Only that way's lines are shown and suggested. The report stores `conc:"ready"|"site"`.

### Old projects
- `concMix` missing: the lists show ready-mix only. One exception, checked once when the office opens the project and the store and purchases are loaded: if purchases, store moves or reports hold concrete cement (`Cement … for …`) and none holds ready-mix, the app writes `concMix:"site"` and logs it. If both or neither exist it writes nothing.
- Nothing bought, handed out or reported is touched. Cement already bought for concrete stays in the store and in the purchase list; it only leaves "What to buy". If it is used it appears as "not in estimate", which is true.
- Open double requests from 3.2.1 (one `grp` holding ready-mix and concrete cement for the same grade) stay, and the request card gets one line: "This request asks for the same concrete twice. Cancel or reject the way you do not need." The Cancel and Reject buttons exist already.
- The site copy is republished once when a person who may do it opens the project and `P.siteV!==322` (then set to 322). SI-4 needs the same republish: do it once for both.
- A phone still on 3.2.1 with the new copy sees the project's way only and cannot switch. It loses nothing.

### Meets
- Old line 11 (Excel bill) works in the same export function (`actions.js`); any order.
- SI-15 (asks the full quantity after the work is done) stays open; the volume box is where it will be repaired.
- SI-4: same `publishSite`, one republish.
- Line 1 (typing while saving): the window closes before saving as today; line 1's rule for windows applies unchanged.

### Proof
Unit `tests/conc.test.js`: `concLines("ready","C30/37",28.84,k)` = 1 line, 28.84; `"site"` = 230.72 / 12.978 / 24.514; volume 2 = 16 / 0.9 / 1.7; asked volume of one group {28.84 ready, 231 bags} = 28.875 (not 57.7); recipe rebuilt from an old site copy = the same lines.
Browser `si1_concrete.js` (state v1, phone 390, engineer):
1. Start work: one concrete line, ready-mix 28.84, plus rebar 2884. Send: **2** requests in the store. *Today: 5 lines ticked, 5 requests.*
2. Volume 2, "Mixed on site": 16 / 0.9 / 1.7. Send, open again: 26.84 offered.
3. Report 100 %: ready-mix suggestion 28.84 and no cement line. *Today: both.*
4. Office, Materials to order, press "Mixed on site": ready-mix leaves the screen, the Excel sheet and the quotation text; cement 231 comes. The bill total is the same before and after.
5. Both buttons are at least 44 px high and the window has no sideways scroll at 390 px, in English and Kurdish.
Existing tests that expect four concrete lines change with it.

### Texts
Concrete comes as · Ready-mix · Mixed on site · Used for the order list, the store and the site's requests. The engineer can still choose the other way for one job. · Concrete {0}: {1} m³ in the bill · Already asked for: {0} m³ · How much this time? · Ready-mix concrete {0} (shown for the stored "Ready-mix alternative {0}") · This request asks for the same concrete twice. Cancel or reject the way you do not need. · Concrete: ready-mix · Concrete: mixed on site

### Size and risk
**M.** Risks: a screen that prints the old raw name (test: crawl all screens in 4 languages for "alternative"); a phone with an old copy (unit test); people who really used the double list as a "menu" now have to press a button (What's new).

---

## SI-4. The progress number is too high with repeated apartments

### Cause
`nodeStats` (`features3.js:96-111`): the estimate is multiplied by the repeats (line 98, `innerMult`) but the weights of the percentage are not (`ww=liAmount(li)`), and then work done = full estimate × that percentage.
The same missing repeats sit in: `trProgressCard` (`:237`), `taskProgress` (`:414`), the trade rows of the Schedule (`:707`), `tradeProgress` (`features5.js:175`: client bars and subcontractors on automatic %), and the weights sent to the phones (`publishSite`, `:142-144`: `liAmount`, not `liTotal`).

### The formula
**In words:** progress = the money value of the work done ÷ the money value of all the work, where a repeated apartment counts as many times as it is built. A report on a repeated place is read as "all its copies stand at this %", as the Schedule already does.
**Villa (seen):** the slab is 6,311,200 and done. The rest is worth 16,274,858 for one copy, × 2 apartments = 32,549,716. All the work = 38,860,916.

| | Calculation | Result |
|---|---|---|
| Today | 6,311,200 ÷ 22,586,060 (each apartment once) | 27.94 % |
| and then | × 38,860,916 | work done 10,858,868, wrong |
| Right | 6,311,200 ÷ 38,860,916 | **16.24 %** |
| Work done | 38,860,916 × 16.24 % | **6,311,200** |

**In code** (`progShare` in `rules_core.js`, `progOfItems` beside `liTotal` in `app.js`):
```
progShare(rows): rows=[{w,n,pct}]
  W=sum w;  if W>0  return sum(w*pct)/W
  N=sum n;  return N>0 ? sum(n*pct)/N : 0          // nothing priced yet
progOfItems(list,agg) = progShare(list.map(li=>({w:liTotal(li), n:liMult(li), pct:progOf(liLoc(li), li.category||"Other", agg)})))
```
- `liTotal` is right for every row of the tree: inside one floor the floor's own repeat is common to all items and cancels out.
- The old "an unpriced item weighs 1" (`||1`) goes away everywhere. Only a wholly unpriced list uses the plain average.
- `nodeStats`: `progress=progOfItems(its,agg)`; `earned = Σ liAmount × innerMult × pct ÷ 100`, summed per item instead of `est × progress`.

`projProgress()` answers "how far is the project" for every headline: if at least one counted report holds progress, `nodeStats("p").progress`; else `workStatus(schedTrades()).done`.

### Which screens change now

| Screen | Now | Villa today → after |
|---|---|---|
| Site control: ring, table, trade bars, value of work done | yes | 28 % → **16 %**; 10,858,868 → **6,311,200** |
| Schedule: ring and trade rows | rows use `progOfItems` | 16 % → 16 % (a trade that sits in repeated AND single places was wrong here too) |
| Client page: ring and trade bars | yes, `projProgress()` in `clientData` (`features5.js:264`) | 28 % after an update → **16 %** |
| Home card and Home overview | yes: `projSummary` (`features9.js:233`) and `progressPct` (`features3.js:665`, printed at `app.js:386`) both take `projProgress()` | 27.94 stored → **16.24** |
| Site phone: ring, Progress tab, task bars | yes: weight × repeats in `publishSite` (`w=r2(t.amt×mult/Σ liTotal×10000)/10000`), plus `n`; `wkNodeProg` and `wkTaskProg` call `progShare` | 28 % → **16 %** |
| Subcontractor on "automatic %" | yes, through `tradeProgress` | amount earned can move, see Old projects |
| Bell "Over budget" | through `nodeStats`, with line 13's rule | |
| **New certificate** | **waits for step 5** | 0 % stays |

**Certificate.** Its percentages are what the contractor *claims*, typed line by line. Filling them from the site is step 5. Now only one grey line under the bar of a **draft**: "Site reports: 16 % done." Issued certificates and papers are untouched.

**The client's page is late, not only wrong** ("0 % the same day"). `publishClient` runs only when the office saves something. When `saveSummary` (`features9.js`) sees that `prog` has changed and there is a client link, it calls `publishClient()` once. So opening the project in the office brings the client up to date. A report sent while no office screen is open still waits (rest of SI-11).

### Fits with the old lines
- **Line 13** hides value of work done and Over / under while places are repeated. Same function: build SI-4 first, then line 13. Its words stay. **One change, my call:** the figures are hidden only when a repeated place *has a report above 0 %*, not whenever repeats exist. `nodeStats` returns `rep = its.some(li => liMult(li)>1 && progOf(…)>0)`; rows for one reported place (`r:`, `ug:`, `fg:`, `pg`) are never hidden. With no such report the figure is exact: the villa shows 6,311,200, and the over-budget bell keeps working while the structure is built. Line 13's test passes unchanged (the demo's living room is reported, so the building row shows "—").
- Line 13 says "progress percentages are unchanged". For the demo that is still so: 1.736 % before and after (seen, every item is × 8). For projects that mix repeated and single places it is no longer true: correct that sentence.
- **Line 26** (words for late): `schedState(done, planned, lateTrades)` takes `done` from `workStatus`, which this repair corrects. Build SI-4 first. Its 15-point rule is untouched, but a trade's % can move, so in a mixed project a trade can enter or leave "Late".
- Lines 20, 22, 25, 30 also edit the Home overview: they read `sum.prog`, no clash; SI-4 before them.
- **SI-2:** the client's certificate line prints a % calculated again at today's prices (`certCalc(c).overall`, `features5.js:272`). That belongs to SI-2 (use the frozen figure). With both repairs, ring and certificate agree after the price change: 41 % → about 26 %, beside 26 % (by arithmetic, not run).

### Old projects
- Reports, bills and certificates are not touched. `progressPct` and `sum.prog` are calculated figures and are written again when the office opens the project. Home keeps the old number until then.
- The phones follow after the one republish (`P.siteV=322`, see SI-1). An old phone needs no change: same field `w`, better number.
- **A visible drop** in projects with repeats: one alert per project, once (`P.progNote=322` when seen), only if the % moved by 1 point or more: "Progress was 28 % and is now 16 %. Repeated apartments are now counted as many times as they are built."
- **Subcontractors on automatic %:** earned and due move with the corrected trade %. Money already paid does not change. The alert gains "Check the subcontractors that use automatic progress." when there is one.

### Proof
Unit `tests/prog.test.js`: villa rows (6311200, 1, 100) and (32549716, 2, 0) → 16.24; one trade with 100 × 2 copies at 100 % and 100 × 1 at 0 % → **66.67** (today 50); all prices 0, n = 1 at 100 and n = 3 at 0 → 25; empty list → 0.
Browser `si4_progress.js` (villa, slab reported 100 %):
1. Site control "16% done", work done 6,311,200, slab row 6,311,200, both floors 0. *Today 28 % and 10,858,868.*
2. Schedule 16 %; Home card and overview 16 %; site phone ring 16 % after the republish. *Today 16, 28, 28.*
3. Open the project in the office and press nothing: the client page reads 16 %. *Today 0 %.*
4. Draft certificate: 0.0 % and "Site reports: 16 % done."
5. "Expand repeats": still 16 % (today it falls from 28 to 16).
6. Demo s8 stays 1.74 %; line 13's `d6_repeats` passes.

### Texts
Site reports: {0} % done. · Progress was {0} % and is now {1} %. Repeated apartments are now counted as many times as they are built. · Check the subcontractors that use automatic progress.

### Size and risk
**M** (small formula, many readers). Risk: one reader keeps its own formula. Guard: after the change no `liAmount(li)||1` and no `wp/w` is left in `features*.js` outside `progShare`.

---

## SI-6. A wrong future date blocks all later reports

### Cause
`siteAgg` (`features3.js:80-93`) sorts by the typed date and the last one wins, so a report dated next year always wins. The form (`:271-324`) checks nothing, and the sender has no button on his card (`reportCard(r,false)`, `:634`). The default date is the UTC day (`:273`), so from midnight to 03:00 it is yesterday.

### Repair

**A. The site's day** (`siteDay`, `repAt`, `repDay` and "is it approved" go into `rules_core.js`). `siteDay(ts)` = the day in Asia/Baghdad = `new Date(ts+3*3600e3).toISOString().slice(0,10)` (fixed +3; no summer time in Iraq). Used for the form's default date, its limit, the "Reports sent today" count (`:601-603`) and the reports' day. It does not depend on the phone's time zone setting. The rest of the app keeps its UTC day for now (SI-24).

**B. The form refuses a future date.** The date box has `max=siteDay(now)`. On Send, a later date is refused, the window stays open with everything typed, and under the date in red: "This date has not come yet. Choose today or an earlier day." Focus goes to the date.
Clock far behind (`siteDay(now) < "2026-11-01"`, a constant older than any site report): refused with "The date on this phone is wrong ({0}). Set it in the phone's settings, then press Send again."

**C. One warning, not a refusal.** Under the date, redrawn when the date or the place changes, if a counted report with progress for the same place has a later day: "A newer report for this place exists: {date}, @{name}. This one is kept, but the progress stays at the newer figure." After sending: "Report sent. Progress stays at the report of {date}."

**D. Which report wins** (repairs stored future dates and wrong clocks at reading):
```
repAt(r)  = min(createdAt, seenAt if present, now)
repDay(r) = min(date, siteDay(repAt(r)))      // createdAt before 2026-11-01: use the date alone, but never later than today
order     = repDay, then repAt
```
No report can be newer than the day it was sent. The typed date still counts when it is earlier. `siteAgg` sorts by this and gives `day` (and the report's `id`) with each progress, labour and delivery entry. Its cache key gains `rev`, `seenAt`, `status` and today's day.
- **Phone clock ahead** (both `date` and `createdAt` wrong): the first office screen that loads such a report (`createdAt` more than 1 day after the office's clock) writes `seenAt:Date.now()` on it, once. From then on it has a true place in the order. Until then it counts as "now".
- **Offline report that arrives late:** `createdAt` is the moment Send was pressed, not the arrival, so an older report never overtakes a newer one. If it was sent after the winning report but for an earlier day, its card says "Progress stays at the report of {date}."

Readers that must use `repDay` instead of `r.date`: `reportCard` title and the day groups (`features3.js:245, 257-260`), the daily summary and its WhatsApp text (`features14.js:24`), photo dates on the client page (`features5.js:268`), "sent today" (`:603`), My reports (`:634`). When the two differ the card says: "Dated {typed}. Counted on the day it was sent, {day}."

**E. Correct, withdraw, approve.**

| State | The sender | Someone who may edit the plan (today's Reject right) |
|---|---|---|
| Sent (counts at once, as today) | **Correct**, **Withdraw** | **Approve**, **Reject**; "Approve all" on the day's heading |
| Approved | only reads: "Approved. Ask the project manager to open it again." | **Open again**, **Reject** |
| Rejected | only reads; sends a new report | **Restore** |
| Withdrawn | only reads; sends a new report | **Restore** (logged) |

- Sender = `r.uid===uid`, in the site app and in the office. The storekeeper has the same buttons for his reports. Nobody rewrites another person's numbers.
- **Correct** opens the same form with everything filled in, title "Correct the report", button "Save correction". The "now" figures come from the reports *before* this one (`siteAgg` without it and without later ones), so 50 → 45 is possible. The place can be changed. Photos stay; new ones can be added. Rules B and C apply. A trade stays in the report if it was in it before or if its slider was moved.
- **Withdraw** asks once: "Withdraw this report? It stays in the list but no longer counts."
- Buttons are 44 px high.

Stored on the report `w/<siteKey>/x/r/<id>` (`update`, no new collection):
- correction: the changed fields, `rev:(rev||0)+1`, `corrAt`, and `hist` = the earlier versions `[{at,by,date,loc,locName,progress,materials,labour,deliveries,note,conc}]`, newest last. The card shows "Corrected {date}"; the office can open the earlier versions.
- withdrawal: `status:"rejected", wdAt, wdBy, rev+1`. Old versions already leave "rejected" out.
- approval: `apprAt, apprBy, apprRev:rev||0`. **Approved means `apprAt` is set and `apprRev===(rev||0)`.** So a correction made without signal that arrives after the approval is not lost: the report simply shows as not approved again. "Open again" sets `apprAt:null`. "Restore" sets `status:"ok"`, clears `wdAt`.
- Office actions go to the activity log as Reject does today.

### Old projects
- A stored future date is repaired at once by rule D, with no write: the report of the fault (dated 2027-12-05, sent 2026-12-05, 50 %) counts on 5 Dec 2026 and the 95 % sent after it wins. Reports with a correct date keep their order exactly.
- If a project's % moves because of this, the alert of SI-4 covers it; its sentence about apartments is used only when there are repeats, otherwise: "Progress was {0} % and is now {1} %. A report with a wrong date no longer blocks the later ones."
- Old reports count as "not approved", so their senders can correct them. The office can press "Approve all".
- A phone still on 3.2.1 can still send a future date; rule D handles it in every new screen. An old screen ignores the new fields; it shows the corrected values and leaves out withdrawn reports.

### Meets
- **Line 18** (wage money on the report list) edits `reportCard`: do line 18 first.
- **Lines 6, 1, 5:** a refused save. Correct, Withdraw and Approve must go through the new `guard` and be named "Daily report" in the waiting list (label exists, `features13.js`). A correction made while the original is still in the waiting list is sent after it (the list keeps the order).
- **C2-1 / NC-2** (waiting list of another account, expired sign-in): same queue; nothing here changes it.
- **Line 70** (dates in the app's language): the new sentences print dates with that function.
- **SI-24** (midnight): repaired here only for daily reports. **SI-18** (reject with a reason) is not included.
- SI-1 adds `conc` to the same form: build SI-6 first.

### Proof
Unit `tests/rep.test.js` (now = 2026-12-02 10:30 UTC): `siteDay(2026-12-01T21:30Z)` = 2026-12-02 (UTC gives 1 Dec); date 2027-12-02 sent today → `repDay` 2026-12-02; clock one year ahead with `seenAt` today → today, and a report sent one hour later wins; a report sent offline on 30 Nov that arrives on 2 Dec → day 30 Nov, does not win; rev 1 with apprRev 0 → not approved.
Browser `si6_dates.js` (villa v1, engineer's phone):
1. Date 2027-12-02, 50 %: refused, window still open, still 50 in the box, 0 reports stored. *Today: "Report sent".*
2. Put the old bad report straight into the data (dated 2027-12-02, sent one hour ago, 50 %). Send today's 95 %: the form then says "now 95%", Concrete 95 % in the office. *Today: 50 %.*
3. Date yesterday: the warning names today's report and @hemn.site; after sending, the progress stays 95 %.
4. Correct 95 → 60: the form shows 60 %, the card "Corrected", `rev` 1, `hist` holds 95. Withdraw: progress goes back to the report before it.
5. Office approves: the sender's buttons are gone. A correction queued offline before the approval arrives: the report shows as not approved.
6. Phone clock 2020-01-01: refused with the clock sentence.
7. The same with page time 2026-12-02T22:30Z (01:30 in Erbil): default date 2026-12-03 and it is accepted. *Today: 2026-12-02.*

### Texts
This date has not come yet. Choose today or an earlier day. · The date on this phone is wrong ({0}). Set it in the phone's settings, then press Send again. · A newer report for this place exists: {0}, @{1}. This one is kept, but the progress stays at the newer figure. · Report sent. Progress stays at the report of {0}. · Progress stays at the report of {0}. · Dated {0}. Counted on the day it was sent, {1}. · Correct · Withdraw · Correct the report · Save correction · Corrected {0} · Earlier versions · Withdraw this report? · It stays in the list but no longer counts. · Withdrawn · Approve all · Open again · Approved. Ask the project manager to open it again. · Progress was {0} % and is now {1} %. A report with a wrong date no longer blocks the later ones.
(Approve, Approved, Reject, Restore and Rejected exist.)
The hint on the reports page becomes: "Reports count as soon as they are sent. The sender can correct a report until you approve it. Reject a report to take it out of progress, materials and labour."

### Size and risk
**M to L** (the correction form is most of it). Risks: the "now" base of a correction (test 4); the `siteAgg` cache (test: correct, then read Site control without reloading).

---

## Choices for the owner

**1. How does concrete normally come, when nobody has chosen yet?**
- **Ready-mix for every project; one press for mixed on site (recommended).** Fits slabs and columns in Kurdistan. Downside: for a small pour the engineer must press the other button.
- By size: under 3 m³ mixed on site, above it ready-mix. Downside: one place with a slab and a small pour gets a guess, and the order list shows two ways.
- No default: the engineer must press one of the two each time. Downside: one more press, and the office order list stays empty for concrete until someone chooses.

**2. How long may an engineer correct or withdraw his own daily report?**
- **Until the project manager approves it (recommended).** Downside: if nobody presses Approve, old reports stay open; every correction keeps the earlier version.
- Until it is approved, or 3 days after sending, whichever comes first. Downside: a mistake found later needs the manager.
- Only on the day it was sent. Downside: a mistake seen the next morning needs the manager.

## My calls (no question needed)
- Stored material name stays "Ready-mix alternative …"; only the words shown change.
- One concrete choice per project, not per bill line. The volume box handles small pours.
- Line 13 hides figures only when a repeated place has a report.
- The certificate keeps typed percentages and gains one grey line.
- Approval is new but optional: reports count when sent, as today.
- A rejected or withdrawn report is not repaired by its sender; he sends a new one.
- A newer report gives a warning, never a refusal.
- Fixed UTC+3 for daily reports.

## Left out on purpose
- **Step 5:** certificate percentages filled from site reports; a % typed on the Schedule that vanishes after the first site report (SI-14); Site control and Schedule differing while there is no site report at all; "n of 8 apartments done"; a client page that updates with no office screen open (rest of SI-11); one site day for the whole app (rest of SI-24).
- **When the store and buying screens are rebuilt:** splitting the estimate when one small pour is mixed the other way (until then its cement shows as "not in estimate"); a concrete choice per bill line; not asking again for work already done (SI-15).
- **To check, not part of these faults:**
  - The slab's "Rebar Grade 60 (allowance)" and a separate reinforcement item in the same bill would both ask for steel. They are two bill items, not an alternative line. I read this in the code and did not try it.
  - Site control > Materials and the Store count the estimate of a repeated apartment once, while "What to buy" counts it × repeats (`estMatsAt` against `purchaseList`). Read in the code, not tried.
