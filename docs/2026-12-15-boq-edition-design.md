# B.A.B.Y BOQ — a small app made from the full app (design for approval, 15 Dec 2026)

## What and why
The full B.A.B.Y Engineering app stays the main product, for big companies. From the same source we make smaller apps for people who need one part only. The first is **B.A.B.Y BOQ**, for one engineer or estimator who needs quantities, prices and the tender, nothing else.
Owner's words (14–15 Dec): "make this app the primary for big companies and from this make smaller ones … a engineer wants just the boq part"; "okay lets do that"; "use opus 5.5 and do it you just check later"; "i want to publish it in a way that it is in a github repo so i can give it to others".

## Goals
1. One source, two builds: the full app and the BOQ app. A fix made once reaches both.
2. The BOQ app shows only the parts listed under "Stays".
3. The full app behaves exactly as today (3.2.1).
4. A backup made in the BOQ app opens in the full app.

## Not in this job
New features, a new look, user guides, the other two small apps (Site; Accounts & Payroll), the 29 fixes (later, by the owner's word).

## What would make it a failure
- Anything in the full app behaves differently.
- A normal user of the BOQ app can reach a hidden part (a tab, button, bell line, summary, link or message that leads there).
- An error on any BOQ screen, in any of the four languages, on desk or phone.

## Stays in the BOQ app
Projects with buildings, floors, apartments and rooms · take-off and the bill of quantities · catalog · prices, markups, versions and compare, alternatives, rate adjustment · rate library · material price tracker and re-price · two currencies and the exchange rate · templates · tender document · price request to suppliers · rebar and electrical calculators · walls, doors, windows, plan, 3D, Import from Revit · Excel import and export · AI bill check · backups · the four languages, dark mode, account, terms · the admin panel (owner only).
Rule for anything not named: what is used to arrive at a price stays; what is used to run the job is hidden.

## Hidden in the BOQ app (full app only)
Site: progress and payments, variations, schedule and cash flow, diary and photos, deliveries, quality, safety, RFIs and material approvals, meetings, guarantees · material requests, buying, store · suppliers' invoices and payments, subcontractors, equipment · cash book, workers and payroll, documents · company dashboard, daily summary, and the bell lines of these parts · people, roles, permissions, hierarchy, office tasks · site link and client link.

## Decisions (the designer's unless marked "owner"; the owner can change any)
- Name: **B.A.B.Y BOQ**. Version shown: the source's version (3.2.1) with the app's name.
- One person per account, no team.
- All four languages stay: they are already written, so they cost almost nothing.
- Same look as today.
- Its own Claude link, so its own accounts and its own data.
- No "What's new" list in the BOQ app for now.
- The full app is NOT republished by this job.

## Ways to build it
1. **A switch in the build:** one setting says "full" or "boq"; the BOQ build hides the other parts. Small and safe. The hidden parts are still inside the file (scrambled), so a skilled person could switch them on.
2. **The real cut:** the BOQ build leaves the other parts out of the file. Safe to hand out. About two to three times the work of way 1, and it builds on way 1.
3. **A separate copy of the code:** rejected — every later fix would have to be made twice.

## How it will be done
Opus builds it in this workspace from a written brief: short plan first, tests first, small saved steps (git), the full app checked against the 3.2.1 results, every BOQ screen walked in four languages. Fable checks the result after the limit resets (this session reports the weekly reset at 20 Dec 2026, 04:00 UTC). Estimates: way 1 about 10–20% of a weekly allowance, way 2 about 25–40%. Stop rule: the owner stops the work if his meter reaches 88%.

## Owner's choices (asked 15 Dec 2026)
(filled in below when he answers)
1. Build "way 2", the real cut, now.
2. Nothing goes live until a later independent check. The worker does not publish, push, deploy or contact any outside service.
3. Design approved as written: name "B.A.B.Y BOQ", one person per account with no team, four languages, same look.
4. How other people will open it (a Claude link, or a website on Supabase plus GitHub) is still open. Build nothing for that. Leave storage access as it is; the report says where all storage calls pass through.
