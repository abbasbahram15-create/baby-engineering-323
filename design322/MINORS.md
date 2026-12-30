# Small findings of the reviewers (made by minors.py; done ones stand in DONE at the end of this file's script output)

## 1 DONE [a9e235b7 ab231b] line 16 — boq/rules_core.js:113-120 (the order office before bedroom)
"Manager bedroom", "Manager's bedroom" and "Study bedroom" now become Office / Study; in 3.2.1 they were Bedroom. A new room gets office items.
- seen: Browser: Add room "Manager bedroom", type detected: toast "Room type detected: Office / Study", items c_mineral, e_data, win_tb, h_split ...; on 3.2.1 bedroom with wardrobe. An older room "Manager bedroom" typed Bedroom is marked Check type with the advice Office.
- repair: When the name holds the word bedroom / yatak odası / غرفة نوم / ژووری نوستن itself, the bedroom row should win over the office row. Add the names to the table.

## 2 DONE [a9e235b7 ab231b] line 20 — boq/features9.js:164-172 (payDoc, payWaText) and the Total row of renderPayroll
For a week that holds two or more wage payments saved with a half dinar before this version, the payroll Total is not the sum of the rows shown, on screen, on the paper and in the WhatsApp text. It also no longer agrees with the cash book: the cash book now adds rounded rows, the payroll still adds the raw ones (in 3.2.1 both were raw and agreed).
- seen: Browser, demo with a second old payment of 194,687.5 in the week 28 Nov - 4 Dec. Gross rows 150,000 + 194,688 + 70,000 + 194,688 + 120,000 = 729,376, Total shown 729,375. Net rows add to 679,376, Total shown 679,375 (screen, payDoc and payWaText alike). In the cash book the same five wages lower the balance by 679,376 (Money spent 12,309,376). The design (Waits for 3.3) mentions the payroll total, but the new disagreement with the cash book is not mentioned. New payments are whole dinars, so only old weeks are affected.
- repair: Round paid.gross, paid.deduct and paid.net with rCur / pShow in payRowsNow before they are shown and added; one place serves the screen, the paper and the message.

## 3 DONE [a9e235b7 ab231b] line 20 — boq/features9.js:249, homePot: only recv, spent and bal go through pShow; contract and unpaid stay raw
On Home the tiles Contract value and Unpaid certificates can differ by 1 from the sum of the column under them, while the received, spent and balance tiles now add up.
- seen: Browser: demo plus two own projects with contract and unpaid 1,000,000.5 and 2,000,000.5. Table: 277,652,287 + 1,000,001 + 2,000,001 = 280,652,289, tile IQD 280,652,288. Unpaid: 1,000,001 + 2,000,001 = 3,000,002, tile IQD 3,000,001. 3.2.1 shows the same. Contract totals normally hold a fraction (the demo: 277652287.24).
- repair: Use pShow in homePot for contract and unpaid too.

## 4 DONE [a9e235b7 ab231b] line 70 — boq/features9.js:167 (payDoc header) and :172 (payWaText); the same raw text in cashRows, features9.js:37
On the Kurdish and Arabic payroll paper the week reads from the end to the start: the arrow points from the last day to the first. The new helper datePair was not used here.
- seen: Payroll paper of the week 28 Nov 2026, app in Kurdish, drawn in the browser: under the title stands "2026-12-04 → 2026-11-28". The stored text is "2026-11-28 → 2026-12-04" without direction marks. The code of these lines is as in 3.2.1. That these papers keep the year-first form was announced; the reversed order was not.
- repair: Build these three texts with a pair that is isolated left to right, in Arabic as well as in Kurdish when both dates are numbers only (datePair does nothing in Arabic).

## 5 DONE [a9e235b7 ab231b] line 20 — boq/features21.js:222, the "Rates used" line: <span class='notr'> without a direction
In Kurdish and Arabic the rate is drawn broken: the first "1" jumps away from "USD". With one rate per project there can now be two rates in the line, and then it is hard to read which rate is which.
- seen: Kurdish, 390 px, two projects (1,315 and 1,400): the line is drawn "USD = 1,315 IQD · 1 USD = 1 :..." with "1,400 IQD" on the next line. With one project: "USD = 1,315 IQD 1". A single rate had the same drawing before.
- repair: Put each rate in its own <bdi dir='ltr'>, with white-space:nowrap, and join them with a point outside it.

## 6 DONE [a9e235b7 ab231b] line 54 — boq/features3.js:420-422, gMonths: which month names fit is worked out from innerWidth at the moment of drawing only
When a tablet is turned from landscape to portrait, or a computer window is made narrower, the month names of the schedule lie on each other again until the next redraw.
- seen: Browser, tasks chart, programme Nov 2026 - Jan 2028: drawn at 1180 x 820, then the window set to 820 x 1180. All 14 names stay: in English and Turkish 13 pairs overlap by 0.8 to 8.8 px, in Arabic 5 pairs by up to 13 px. Drawn fresh at 390 (all four languages) and at 600 to 1600 px (Arabic) nothing overlaps, and 844 to 390 on a phone is fine too.
- repair: Draw the chart head again on resize (with a short delay), or choose the names after layout from the real width of the row.

## 7 DONE [a9e235b7 ab231b] line 16 — boq/actions.js:701 (aiImport) and boq/features27.js:302 (plMakeRoom): createRoom without pickedType
A room whose type was shown and accepted in the review table of the image reader can get the mark "Check type" at once. The Add room window and the IFC import do pass pickedType, so they do not ask. The plan's "Make a room here" window has the same gap in the code.
- seen: Browser: aiReview with one ticked row {name:'Guest room', type:'bedroom'}, then aiImport(): the room is saved as bedroom without typeOk, and typeHint gives "living", so the row carries Check type. For plMakeRoom this is from reading the code only.
- repair: createRoom(pickedType(d)) in both places.

## 8 DONE [a9e235b7 acaf8d] line 35 / 39 — boq/features30.js:63-73 (wlShared), boq/features4.js undo
The message 'These rooms are in one space on the plan, so their sizes were not changed' is not repeated after Undo. The person undoes the move, makes the same move again, and this time the sizes stay unchanged with no explanation.
- seen: Kitchen, Duplicate, open the apartment plan in Edit, drag the kitchen's east wall 1 m out: the message appears. Undo ('Undone · 4 changes'), then the same drag again: no message, and the Kitchen stays 12.8 m2 although its wall moved. By reading the code, wlShared is a page-wide text that is cleared only when a save finds no shared rooms, or by the repair. Undo does not clear it, and neither does changing plan or project.
- repair: Clear wlShared on Undo and Redo and when the plan or project changes, or key it by project + plan.

## 9 DONE [a9e235b7 acaf8d] line 35 / 39 — boq/actions.js:176-181 (copyRoom, used by Duplicate room), boq/features30.js wlSyncOpenings and the 'one space' message at :72
Duplicating a room in an apartment that is already walls puts the copy on the same point as the original. At the next wall move the copy's door and window leave the bill, and the message speaks only of sizes.
- seen: After Duplicate, Kitchen and Kitchen (copy) both have the point [7.6, 1.6] and each counts a door and a window; total 322,999,891. Drag the kitchen's east wall 1 m: Kitchen (copy) has no openings and the total is 317,029,872. The only message is 'These rooms are in one space on the plan, so their sizes were not changed: Kitchen, Kitchen (copy)...'. 3.2.1 drops the copy's openings in the same way, so this part did not cause it.
- repair: In copyRoom, when the copy stays in the same walled plan, leave out plan.pt and the wall ids (wl) of its openings, so the copy keeps its own typed list until it is placed. Or add to the message that its doors and windows are no longer counted.

## 10 DONE [a9e235b7 acaf8d] line 35 / 39 / 46 — boq/features30.js:124 (wlN) and the texts built from it
In Kurdish with Eastern Arabic digits, the counts in the new repair window are written in Latin digits, while the lengths in the other new messages use Eastern Arabic digits.
- seen: Phone 390 px, Kurdish, device locale ar-IQ, repair window: '2 دەرگا یان پەنجەرە لە دیواری نێوان دوو ژووردا...' (picture rv/dmg_ckb.png). In the same language and settings the length messages read '١٠٧٫٤ م دەبێت بە ١١٣٫٥٥ م' and '٩٤٠٫٤ م دەبێت بە ٨٥٨٫٤ م'. By reading the code, wlN puts the raw number in after T() has already converted the digits; it is shared by all languages, so Arabic should show the same.
- repair: Format the number in wlN with the same function the length messages use.

## 11 DONE [ad0f3601 a52102] line NC-4 / line 5: sign-out with refused changes — boq/web_late.js:38 signOutDialog (counts OQ.waiting only); boq/web_gate.js:59 someWaits (babyQe_ and babyQ_ only)
Changes in 'Not saved' are not mentioned when the person signs out, nor on the sign-in page. He leaves a shared computer without knowing that work of his was not saved.
- seen: web1.js refused_out: badge '1 not saved', Sign out: the window has no sentence about it; the sign-in page says nothing. After another person used the computer and the first signed in again, the entry was still there ('1 not saved'), so it is kept but not announced.
- repair: Count OQ.bad in the sign-out window ('1 change was not saved. It stays on this computer.') and babyQx_ in someWaits.

## 12 DONE [ad0f3601 aa82b3] line NC-2 online: after "Later" — boq/features13.js, wrapQueue get (`if(!netErr(e)) throw e`) and boq/features20.js:64; the approved design is design322/online.md:128
The approved design says that a read which fails because the sign-in has ended uses the stored copy if there is one, else shows "No connection" with "Please sign in again." The build throws the error instead. After "Later", going to My projects and tapping a project both show "Something went wrong. Your sign-in has ended. Reload this page and sign in again." with a "Send to support" button. The project does not open and the password window does not come, although one tap on the badge would solve it without a reload.
- seen: Online page with web_mock, token out of date and renewal rejected (rev_eyes/w2.js and reload_later.js). Rename a room, window comes, Later, My projects: that red message. Tap the project card: the same message, no project, no #wgAgainForm. Kurdish picture: rev_eyes/w_ckb_open.png. Nothing is lost: after a reload and sign-in "Diwan" was saved.
- repair: For a "signin" failure on a read, use the stored copy as for "net". Without a copy, open the sign-in window (ask()) for something the person tapped, or at least show "Please sign in again" as designed.

## 13 DONE [ad0f3601 aa82b3] line Line 5 + NC-2 online: the "Not saved" list while the sign-in has ended — boq/web_late.js:35 `netInfo=function(){ return OQ.state==="signin"?ask():_n(); }`
The badge says "… · 1 not saved", but a tap opens only the password window. The refused change, its reason and the Copy button cannot be reached until he has signed in again.
- seen: rev_eyes/w1.js, in English and Kurdish: one change refused, then the sign-in ends, then Later. Badge "Sign in again · 1 waiting · 1 not saved". Tap: only the window "Please sign in again", 0 elements .nq-bad.
- repair: When OQ.bad is not empty, open the Connection window with a "Sign in" button in it, or put the count and a "Show what was not saved" link in the password window.

## 14 DONE [ad0f3601 aa82b3] line NC-4 online: language of the closed tab — boq/web_late.js:17-21 (close: the page is built once from texts already passed through T())
On "You are signed out" the language box still works, but only the direction of the page changes. The text stays in the old language, so a person who does not read it (a shared computer) gets, for example, Arabic text laid out left to right. The blocked page does change language.
- seen: rev_eyes/lang.js: two tabs, Arabic, sign out in one. In the closed tab choose en, tr, ckb: <html lang> follows, the text stays "تم تسجيل خروجك …" each time. The same was seen starting from Kurdish (rev_eyes/w3.js: dir ltr, Kurdish text). The blocked page changed from Kurdish to Turkish in the same trial.
- repair: Draw the closed page again when #langSel changes (keep why and n, call the same function), and add one assert to n4_person.js.

## 15 DONE [ad0f3601 aa82b3] line Line 5: changes of a number in the "Not saved" list — boq/features13.js:87 (oqWords looks only at name, title, item, note and similar text fields) and :89 (oqText)
A refused change that holds only numbers is listed as kind and time, nothing else. Several of them look exactly the same, so the person cannot tell which one to try again or remove. Money entries without a note would look the same way (by reading). Copy does give the value, but under the app's internal English field name.
- seen: rev_eyes/m_bad.png (ar, ckb, tr at 390 px): room name, length 6.1 and width 4.1 refused. The list shows the name once and then two identical cards: "Room 15:59 – You don't have permission…".
- repair: When oqWords finds no text, show the changed values with the labels of the form ("Length (m): 6.1", "Amount: 500"). Use the same labels in Copy.

## 16 DONE [ad0f3601 aa82b3] line Line 5: badge when the phone's storage is full — boq/features13.js paintNet, .net-b in boq/shell.html
On a 390 px phone in Arabic the badge is wider than the screen and its last word is cut off.
- seen: rev_eyes/t_full.png: "جارٍ الإرسال · ٤ بانتظار الإرسال · غير محفوظ على هذا الها…". The red message below it is complete and fits.
- repair: When OQ.unkept is set, leave out the "Sending" part, or let the badge wrap to two lines.

## 17 DONE [d21966ca a8067c] line SI-4 — boq/features3.js:812-818 (schedule percentages are replaced as soon as siteReports.length>0)
One report without any percentage ('rain, no work') wipes the percentages the office entered in the schedule, and the client's page falls to 0 % although nothing went backwards. The Schedule and Home part was already so in 3.2.1. The client page now follows it by itself, so the client sees the drop.
- seen: Played: schedule Concrete 40 %, no report: Schedule 6 %, Home 6.5, client 6.5. After one report with only a note: Schedule 0 %, Home 0, client 0. 3.2.1 in the same steps: Home 6.5 to 0.
- repair: Let the site reports take over only once a counting report holds a progress figure, or per trade. If this waits for step 5, say so in What's new.

## 18 DONE [d21966ca a8067c] line SI-4 — Site control ring and phone ring against Home and the client page, with only schedule percentages
With only schedule percentages and no report, Site control and the phone show 0 % while Schedule, Home and the client page show the schedule figure. The builders named the Site control ring; the engineer's phone has it too.
- seen: Played: schedule Concrete 40 %, no report: Site control 0 %, phone 0 %, Schedule 6 %, Home 6.5, client 6.5.
- repair: Use the same fallback on both rings, or write under the ring 'from site reports only'.

## 19 LATER [d21966ca a8067c] line SI-1 — Site control > Purchases (What to buy) and Materials; concrete ways come only from requests and the office choice, not from the report's conc or materials
A slab that was poured and reported with ready-mix without a request still shows cement and gravel to buy when the office choice says mixed on site.
- seen: Played: office choice = mixed on site, one report Concrete 100 % with conc way 'ready' and 28.84 m³ of ready-mix used. What to buy still lists Cement 231 bags and Coarse gravel 24.51 m³. The Materials view shows ready-mix as 'not in estimate'.
- repair: Count a sent report's way for the place and grade as chosen when there is no request, or leave concrete that is 100 % done out of What to buy.

## 20 DONE [d21966ca a8067c] line SI-1 — boq/features23.js:25 (mrConcAt) and the request window for a floor with repeats
On a floor that stands for several equal ones, the request window counts one floor only. After the first floor is asked for, the window says everything is already asked for and puts 0 in the box, so the engineer on the next equal floor is told nothing is needed. Nothing in the window says the place is repeated. He can still type the volume, and the order list has the right total.
- seen: Played: slab on a floor with repeat 3. The office order list says 86.52 m³. On the phone the place 'Ground floor · general' shows '28.84 m³ needed'. After one ready-mix request it shows 'Already asked for: 28.84 m³' with 0 in the box. Screenshot taken.
- repair: Show the whole need (3 × 28.84) or add the sentence used in the report: 'This place stands for 3 equal ones', and suggest one floor's volume until all are asked for.

## 21 DONE [d21966ca a8067c] line SI-6 — boq/rules_core.js:48 (repFixable uses only the phone's clock); boq/features3.js:279
The three-day limit for correcting a report can be passed by turning the phone's clock back. The correction keeps its history and the report keeps its old place in the order, so newer reports still win. The limit is therefore a courtesy, not a lock.
- seen: Played: a report of 1 Dec has no Correct button on 5 Dec. With the phone clock set to 2 Dec, Correct appears and 30 % was changed to 100 % and saved.
- repair: Use the later of the phone clock and the known time (newest loaded report, site copy time) in repFixable.

## 22 DONE [533a1aee a24732] line Daily summary against cash book (equipment); the same code was in 3.2.1 — boq/features14.js:38 against boq/features9.js cashRows (equipLog / eqCost)
The daily summary rounds machine hours and fuel separately, while the cash book rounds their sum. The two places can differ by 1 dinar for every machine entry of the day, so several entries can add up to more. The comment in the same block says 'rounded as the cash book shows each row', which is not true for equipment.
- seen: Job 3 (S/rev_sum/j3.js, j3.out): Bobcat 3 h x 1,333.5 + 11 L x 750.5 = 4,000.5 + 8,255.5 = 12,256. Cash book, Equipment screen and Home use 12,256 (money spent IQD 870,089). The daily summary of the same day says 'Money out: IQD 870,090'. The 1 dinar difference stayed in every later step (1,108,652 / 1,108,653, 1,261,152 / 1,261,153, 1,288,652 / 1,288,653).
- repair: In daySummary0 add hours and fuel of the same currency first (use eqCost, or the same sum) and round once.

## 23 DONE [533a1aee a24732] line Line 23 / OF-1: the rate of dinar payments is missing in the cash book and its Excel file — boq/features9.js:115 (exportCash: r.cur==="USD"&&r.fx ? r.fx : "") and the cash book rows (fxNote)
A dinar receipt that settles a dollar certificate has a rate that decides what it paid, but neither the cash book row nor the Excel column 'Exchange rate' shows it. Dollar rows do show theirs. On paper nobody can follow why the certificate counts as paid.
- seen: Job 2 (j2.out): IPC 3 of IQD 1,362,817 + $5,974.48 was paid with 9,249,131 IQD at 1,320 and shows 'Paid'. The cash book row says only '9,249,131 IQD' and the Excel rate cell is empty. Job 3: the 500,000 IQD paid to Zagros at 1,305, the 333,333 IQD to Tile Co at 1,322 and the 30,000 IQD advance to Bako at 1,290 also have an empty rate cell, while the $ rows carry 1310, 1315 and so on.
- repair: Fill the rate column and show '@ rate' for any row whose stored rate was used to settle something in the other currency.

## 24 DONE [533a1aee a24732] line Cash book 'Still to receive' after payment in the other currency; the formula (contract minus receipts, per currency) is as in 3.2.1 — boq/features9.js renderBook, tile 'Still to receive'
The certificates now count a payment in the other currency at its rate, but this tile still subtracts each currency alone. After dollars were paid with dinars it shows a negative dinar figure beside a large dollar figure, although every certificate is Paid. A reader who looks at the dollar part believes the client still owes it.
- seen: Job 2 end (j2.out): all three certificates are 'Paid', contract IQD 2,617,771 + $9,499.54, received IQD 10,150,965 + $2,866. The tile shows 'IQD -7,533,194 + $ 6,633.54'. Job 1 (dinars only) is right.
- repair: Take from the contract what the receipts settled (as certStOf counts it), or put a short line under the tile when one side is negative: 'part of it was paid in the other currency'.

## 25 DONE [533a1aee a24732] line OF-9 / line 23: a supplier's 'Paid in advance' is not in the Unpaid invoices Excel file — boq/features25.js:112-118 mrExportOwed (first sheet lists only b.items)
The screen shows money paid to a supplier above his invoices as 'Paid in advance'. The Excel file made from the same screen does not have it, so the two do not tell the same story.
- seen: Job 3: Zagros Steel, $50.41 owed, $100 paid. Screen: 'OWED 0 $ PAID IN ADVANCE 49.59 $'. Excel sheet 1: only the two invoices, 143.55 / 143.55 / 0 and 690 / 690 / 0; 49.59 is nowhere.
- repair: Add one row per supplier with a credit: supplier, currency, 'Paid in advance', amount.

## 26 DONE [533a1aee a24732] line Subcontractor percentage, WhatsApp text against printed statement; same in 3.2.1 — boq/features5.js:187 (table) and subWaText (:232), fmt(k.pct,0); printed statement fmt(k.pct,1)
The table and the WhatsApp statement round the work done to a whole percent, the printed statement shows one decimal. The WhatsApp text does not add up for the person who receives it.
- seen: Job 3: Tile Co, contract $3,333, 37.5 % done. Statement: 'Work done 37.5% ... $ 1,249.88'. WhatsApp: 'Work done: 38% ... Value of work done: $ 1,249.88' (38 % would be $1,266.54). The table also says 38%.
- repair: Use fmt(k.pct,1) in all three places.

## 27 DONE [533a1aee a24732] line Daily summary: zero shown in the wrong currency; same words in 3.2.1 — boq/features14.js:39 (fmtPair of an empty pair)
A day with only dinar movements says '$ 0.00' for the empty side, while the cash book of the same project says 'IQD 0'.
- seen: Job 1 (dinar project): 'Money in: IQD 2,024,609 · Money out: $ 0.00'. Job 3: 'Money in: $ 0.00 · Money out: IQD 24,500', cash book 'IQD 0'.
- repair: Write a zero in the project's main currency, as the cash book does.

## 28 DONE [533a1aee a82804] line Payroll row of a worker who left — boq/features9.js:152 and 155 payNotes, chip .pay-gap (text from openT with payAmt)
On a 390 px phone the amount breaks over two lines: "IQD" at the end of one line and "15,000" on the next. Amounts must not break.
- seen: 390 px, payroll, worker Hama Rashid marked as left: in Arabic "0.5 يوم · IQD / 15,000", in Turkish "0.5 gün · IQD / 15,000". Kurdish happens to fit. Picture: check322/people2/pic/pay3.png.
- repair: Put a no-break space between currency and number in this text, or wrap the amount in a white-space:nowrap span.

## 29 DONE AT THE END (harmony.py) [533a1aee a82804] line Wording, Arabic and Kurdish — boq/dict.txt, rows under == 322b and == 322m ("The terms are taken over from IPC {0}...", "{0} is already issued in {1}...", "This certificate is paid by a receipt...", "Delete this receipt? IPC {0}...", "use a variation order", "The app could not read...")
The same thing has several names inside one flow. Arabic: a certificate is "ذرعة 2" in the list and on the buttons, "الشهادة" in the window and sentences, and Latin "IPC {0}" in the terms sentence. A variation is "الأمر التغييري" in the list but "أمر التغيير" in the contract sentences. Kurdish keeps "IPC {0}" in the terms sentence where the list says "بڕوانامە", and calls the app both "ئەپەکە" and "بەرنامەکە".
- seen: Arabic 390 px: the receipt window has the label "الشهادة (إن وجدت)" over the choice "ذرعة 4" (pic/sheet_ar_1.png). Rows in dict.txt: "الشروط منقولة من IPC {0}", "مەرجەکان لە IPC {0} وەرگیراون", "استخدم أمر تغيير" beside "الأمر التغييري VO {0}".
- repair: Use one word for each: "الذرعة {0}" / "بڕوانامە {0}" instead of IPC {0}, "الأمر التغييري" everywhere, and one Kurdish word for the app.

## 30 DONE AT THE END (harmony.py) [533a1aee a82804] line Wording, Turkish — boq/dict_tr.txt == 322b / == 322m: "In the client's favour", "...in the client's favour on another certificate...", "What the client sees", "For the client use the Tender document", "received − spent, including client advances"
The client is "Müşteri" in these rows and "İşveren" in the rest of the app, also on the same page. The client reads both words on his own page.
- seen: Client page in Turkish at 390 px: the title is "İşveren portalı" and the chip on Hakediş 3 is "Müşterinin lehine: IQD 1,552,253". In the cash book the receipt type is "İşveren avansı" and the balance line says "müşteri avansları dahil" (pic/cl.png, pic/tr.json).
- repair: Write "İşverenin lehine", "işveren avansları dahil", "İşverenin gördüğü" and so on in these rows.

## 31 DONE [533a1aee a82804] line Cash book, Still to receive (may be older than this part; I did not compare it with 3.2.1) — boq/features9.js:63 pAdd(CP.rev,pMul(t.client,-1))
When the client has paid something in dollars on a dinar contract, the tile shows a negative dollar amount as still to receive.
- seen: s8 with one receipt of $ 200: "Still to receive IQD 222,797,604 + $ -200.00" (all languages, pic/sheet_ckb_2.png).
- repair: Take the receipt off the contract currency at its stored rate, as the certificate balance already does, and show no negative second currency.
