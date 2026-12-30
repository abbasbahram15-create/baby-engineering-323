# "What changed in version 3.2.2": the English text. [[Label]] = a name as the app shows it (looked up in the app's own dictionary for Arabic and Kurdish).
# The third part of each line names the repairs it speaks of, so the text can be checked against what was really built.
VER = "3.2.2"
TITLE = "What changed"
LEAD = "This version repairs faults. The screens and steps you know stay the same. Do the short list below once, then read the lines for your job on the next page."
ONCE_HEAD = "Please do this once"
ONCE = [
 ("Everyone", "Close all other open tabs of the app, then reload the page.", "NC-3 a"),
 ("Manager", "Open each project once with a good connection. If it has an issued certificate, the app now fixes its contract. Look at the contract sum in [[Progress & payments]].", "OF-1 SI-2"),
 ("Manager", "Compare approved variations with what the client really approved. Before this version they could still be changed after his approval.", "OF-8"),
 ("Manager", "Open [[Team]] in each project and check that everyone who works on it is in the list. A person who is not in the list can no longer open the project.", "30"),
 ("Manager, engineer", "Press [[Edit]] once on every plan that was changed in version 3.2. The app repairs the plan and tells you what it changed.", "35 39 46"),
 ("Office", "Look at rooms marked [[Check type]]: change the type or keep it. The bill stays as it is until you do.", "16"),
 ("Office", "If you ever pressed [[Duplicate apartment]] on a floor with a plan, check its walls in the bill. They could count 0; now they count.", "35 places"),
 ("Office", "Open the [[Purchase list]] of each project with concrete and choose [[Ready-mix]] or [[Mixed on site]].", "SI-1"),
 ("Accountant", "Check old payments to suppliers and subcontractors in the other currency. Their exchange rate counts now; correct a wrong one with [[Change rate]].", "23 OF-9"),
 ("Accountant", "Look at certificates marked [[Paid]]: is every receipt in the cash book?", "OF-4 OF-5"),
 ("Accountant", "Look at the payroll. Workers who left unpaid are listed again, and days added after a week was paid are shown.", "12 OF-10"),
 ("Accountant", "If the currencies of a project were ever changed, check its supplier payments, supplier invoices and price checks.", "OF-6"),
]
JOBS_HEAD = "What you will notice"
JOBS = [
 ("Everyone", [
  ("What you enter without signal waits on your device and is sent in the right order, also with two tabs open. If something is refused, it stands under [[Not saved]] with the reason.", "8 6 5 3 NC-3"),
  ("If you sign out while work is waiting, it stays on that computer until you sign in there again. Nobody else can send it.", "NC-2 NC-4 C2-1"),
  ("What you type while the app is saving is kept.", "1"),
  ("Large projects open many times faster.", "speed"),
  ("Numbers, dates and exchange rates look the same on every phone.", "17 70 langs"),
  ("[[Late]] now means the same on every screen.", "26"),
  ("If the clock of your phone is wrong, the app tells you. Set date and time in the phone's settings.", "SI-6"),
 ]),
 ("Manager", [
  ("The first certificate fixes the contract. Later changes to rooms, prices or profit do not touch it. To change the contract, add a variation order.", "OF-1 SI-2"),
  ("When work is taken out of the contract, the certificates stop at the new total.", "OF-3"),
  ("A variation the client approved goes back to him if you change it. Until he answers, the approved version counts.", "OF-8 SI-7"),
  ("[[Tender document]] asks what the client sees. His copy shows the final price only. The Excel bill is for inside the company.", "10 24 11"),
  ("Progress counts a repeated apartment as often as it is built. The figure can drop once, and your client sees the new one too.", "SI-4"),
  ("“Over budget” is not shown while floors or apartments are repeated.", "13"),
  ("A person you remove from the team sees nothing of the project. A link you close stays closed. A backup is only for people who may see everything.", "30 doors"),
 ]),
 ("Your client", [
  ("He sees the new progress figure, part payments, and what changed in a variation since he answered. He can approve a corrected variation.", "SI-4 OF-4 OF-8 SI-7"),
 ]),
 ("Accountant", [
  ("A certificate shows what is paid and what is still owed, with the dates. A rest under 250 dinars counts as paid.", "31 OF-4 OF-5"),
  ("Each new certificate keeps the advance, the penalties and the tax of the one before.", "OF-2"),
  ("To pay a debt in the other currency, enter the money you really paid and the rate. The app shows how much of the debt it settles.", "23 OF-9"),
  ("If days are added after a week was paid, press [[Pay the difference]]. A worker who left stays on the payroll until his days and his advance are settled.", "12 OF-10 OF-11"),
  ("A project's currencies cannot be changed if that would alter an issued certificate.", "OF-6"),
 ]),
 ("Site engineer", [
  ("When you start concrete work, say each time whether it is ready-mix or mixed on site.", "SI-1"),
  ("A daily report takes today or an earlier day. You can correct or withdraw your report for 3 days.", "SI-6"),
  ("For a repeated apartment, enter the average of all its copies. A material request suggests the quantities of one copy.", "SI-4"),
  ("On a phone, tap a room or a wall first, then drag it. One slide no longer moves it.", "57"),
  ("New projects measure walls along their centre lines. Projects you already have keep the inside faces.", "43 40"),
 ]),
 ("Buyer, storekeeper", [
  ("What the engineer asked for comes in the way he chose. For the rest of the concrete, the office chooses in the [[Purchase list]].", "SI-1"),
  ("For repeated floors and apartments, the store and the list of materials now count every copy, as the [[Purchase list]] does.", "SI-4"),
  ("Home shows money only to people who may see it inside the project.", "30"),
 ]),
]
FOOT = "User guide"
