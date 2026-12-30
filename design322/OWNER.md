# What the owner hears before he gives his word for 3.2.2 (plain words, short; not questions)

## Good news beside the 48 repairs
0. Large projects are much faster (found while checking; the live version has this weakness). Measured 23 Dec on the PROTECTED files, twice, a project of 3,700 lines on the test machine: opening 12 s -> 5 s, changing a tab 10 to 22 s -> 1 to 2 s.

## First day after the update
1. Close other open tabs of the app once (they still run the old version).
2. Open "Team" in every project once and check that everybody is in the list. People who joined an old team through the link before there was a team list must be added once.
3. Look once at old payments to suppliers and subcontractors that were made in the other currency: their balance can change. Correct with "Change rate".
4. People who changed a project's currencies in 3.2.1: check supplier payments, invoices and price checks.
4b. Variations that were changed after the client approved them in 3.2.1: the app cannot recognise these. Compare them once with what the client really approved.
5. Some workers who left earlier can be on the payroll again until their days and advance are settled.
5a. "Close his account" is final for the days it closed: a new advance or work later does not bring them back. A button "Open his account again" does, if it was a mistake.

## Figures that change by themselves
6. Progress drops in projects with repeated apartments, and the client sees it too (example 28 -> 16 %).
7. In projects with repeated floors or apartments, Materials, the store, What to buy, requests and the daily report now count every copy, like the Purchase list always did.
8. A percentage in the schedule stands until a site report holds one; then the reports count.
8b. Walls taken "from the plan": a floor with a duplicated apartment counted 0 m of wall for all its apartments (3.2.1 put the copy exactly on the original). The walls now count again, so the bill of such a project goes UP to the right amount. Say it plainly: whoever duplicated an apartment on a floor plan with walls should look at the wall lines of that bill once.
8c. In an apartment with walls of different thickness a room could count up to 0.2 m too much wall. It is corrected the next time its plan is changed.

## Money and contract
9. The first issued certificate fixes the contract (internet is needed for that one). Old projects get their contract from a saved version that fits, else from today's bill.
10. Work taken out: certificates stop at the new total (his answer).
11. The next certificate takes over advance, recovery, penalties, materials on site and tax from the one before. Tax is given back on a negative certificate: he may ask his accountant.
12. "Mark as paid" now makes a receipt. A rest under 250 dinars counts as paid. Money the client paid too much on one certificate comes off the next open one.
12a. Cash book, "Still to receive": money paid in the other currency now comes off the contract at the rate stored with it (before, it could show a minus in dinars beside a large dollar amount). Tax and penalties that the client keeps are taken off too and are named under the figure, so it reaches 0 when everything is paid.
12b. A variation that is changed after approval waits for the client again; until he answers, the approved version counts. A refused one can be corrected or asked again.
12c. The WhatsApp text of a certificate now has every line of the paper (materials on site, part above the contract, retention, advance recovered, penalties, tax).
13. A project's currencies cannot be changed if that would alter an issued certificate.
13a. IN THE LIVE 3.2.1, in Arabic and Kurdish: the label over the rate in "Change currencies" is drawn the opposite way round. It always means "1 EUR = ... USD" (first the currency on the left in English). Do not "correct" the number there. Repaired in 3.2.2, together with 60 other places that show a rate.

13b. When a currency goes away and its payments become the currency that stays, each payment keeps the rate it was recorded with; everything else uses the rate he enters. (3.2.1 used one rate for all, so paid certificates and invoices could open again.)

## Nothing entered gets lost
13c. What is typed is on the phone at once. If the phone closes the page before it was saved, the value is put back when the project is opened again; if somebody changed it meanwhile, the app asks which one counts.
13d. A change the server refused can be sent again; if the record was changed later, the app shows both values and asks before it replaces anything.
13e. "Restore not finished" on a project card = a restore that was cut in the middle: remove it and restore the file again.
13f. "Reset the site link" now takes everything along. In 3.2.1 only the daily reports moved to the new link; attendance (so the days of the payroll), the store, deliveries, inspections, safety checks, questions, approvals and people added on site stayed at the old link and disappeared from the office. Ask him: "Did you or anybody ever press Reset site link in a real project?" If yes: those records are still in the storage and can be brought back by hand (the old link stands in the list of a person who joined with it).

13g. The same loss was possible with "Create invite link" / "Reset invite link" when Undo was pressed after it. Until 3.2.2 is live: do not press Undo after making a new invite link.
13h. Two people in the same project at the same time: Undo takes back only what is still as I left it, an issued certificate is not changed from a page that was open longer, and a rejected report cannot be corrected any more.
13j. Two devices, one certificate: a page that still shows the draft can no longer change, issue again or delete a certificate that another device has issued, also on a bad line. The issuing cannot be undone while a later certificate is issued. It cannot be undone either when money already came in for it, also a part.
13k. IN THE LIVE 3.2.1: when the owner deletes a team project, its "view only" page stays online (whoever has the link still sees the prices), and a deletion that is cut off cannot be finished. Repaired in 3.2.2. Whoever deleted such a project before: stop the sharing first (Share, Stop sharing), then delete.
13i. IN THE LIVE 3.2.1 on a slow line: do not tap a second project before the first one is open, and wait a few seconds before leaving a project that was just opened. Figures or stock of one project could land in the other. Repaired: the card says "Opening..." and a second tap waits.

## Site
14. Concrete: the engineer is asked every time (his answer); the office chooses once per project in the Purchase list for the rest.
15. Daily report: correct or withdraw for 3 days (his answer). The app says when the clock of a phone is wrong.
16. Walls: new projects measure on centre lines; older ones keep their rule until the manager switches. Before he switches, everybody on that project needs 3.2.2. A new project made from an older template also measures on centre lines, so its walls count a little more than in the older project.
17. A room duplicated in a plan with walls counts in the bill but does not stand on the plan. A room put down where walls would stay open is refused with a message.

## Safety
18. 3.2.1 let a person with the site link put page code into the numbers of a daily report. Closed in 3.2.2 (found by us, no sign that anybody used it).
18b. A view-only link ("Share: view only") could get the lines of ANOTHER project when that project was opened within a few seconds of a change. Closed in 3.2.2 (found by us). Old copies are renewed at the next change; whoever sent such a link should look at it once.
18f. IN THE LIVE 3.2.1 (found 23 Dec while checking): a link that was closed ("Stop sharing", "Turn off" of the client link, the old site link after a reset) can open again when another computer or phone still has the project open and changes something, or when it was closed on a slow line. The project no longer shows such a link, so nobody notices. Closed in 3.2.2. Whoever closed a link before: open the old link once; if it still opens, tell me and I remove it by hand.
18c. The project's activity list on the Building page showed cash and wage entries also to people without the right "Cash" or "Payroll". Closed in 3.2.2 (found by us).
18d. The backup file holds everything (wages, money received), so only the owner and people who may see everything can make one or change the currencies. The file no longer holds the keys of the project's links.
18e. The stored copy behind a view-only link held more of the project than the page shows. It is made smaller the next time a manager opens the project. The page itself still shows costs, overheads and profit; the window now says so. An option to hide them is a design point of step 3; for the client there is the Client portal.
19. Online database (empty now): one new safety rule must run before the new online page goes live. It needs his OK.
20. Sign-out keeps work that was not sent yet on that computer.

## The BOQ app (opens in step 2)
20a. A backup of the full app opened in the BOQ app keeps everything, also what the BOQ app does not show.
20b. "Report a problem" there makes a message that the person sends to him by WhatsApp. A real inbox for him comes with step 2.

## For him to look over (optional)
21. New Kurdish and Arabic texts. One question: کڕیار stands for both "buyer" (purchasing) and "client". Spelling chosen: کۆنکریت.

## His own open steps
GitHub link again; baby-boq-only private and "Keep my email addresses private"; Supabase "Confirm email" off; ask 10 to 15 contractors, TALAL TECH's price, the fees of FIB / Qi / FastPay, a local accountant.
