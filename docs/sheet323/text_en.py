# "What changed in version 3.2.3": the English text. [[Label]] = a name as the app shows it (looked up in the app's own dictionary for Arabic and Kurdish).
# The third part of each line names the points of check323/PLAN323.md it speaks of, so the text can be checked against what was really built.
VER = "3.2.3"
TITLE = "What changed"
LEAD = "This version repairs faults and makes the app faster and safer. The screens and steps you know stay the same. Do the short list below once, then read the lines for your job on the next page."
ONCE_HEAD = "Please do this once"
ONCE = [
 ("Everyone", "Close all other open tabs of the app, then reload the page.", "NC-3 a"),
 ("Manager", "Open [[Schedule & status]] in each project and check the start date: the app could write the day you added the first person of the site. If it says [[Set the start date]], enter it.", "OF-14 S4"),
 ("Manager", "Look at your variation orders once. One that was typed with a minus was stored as an addition.", "T3"),
 ("Accountant", "If you ever imported or pasted a sheet, compare its total with the sheet: amounts like 1.500.000 or 200,000- could come in wrong, a list of expenses could come in as money received, and a monthly salary could stand as a daily wage.", "limits-4 sheets"),
 ("Accountant", "Look in the cash book for money received twice for the same certificate, and delete the second entry.", "OF-16"),
 ("Accountant", "If the price of a machine ever changed, its earlier days took the new price. Enter the old price with [[Correct all days]], then today's price with [[From today]].", "OF-12"),
 ("Storekeeper", "Do a [[Stock count]] once. A delivery that two people marked could count twice.", "site-2"),
 ("Office", "If [[Expand repeats]] was ever broken off, or a floor was copied while a second device had the project open, check the apartments and floors: a copy can be missing, half empty, or have its rooms outside the apartment.", "F33 D1"),
 ("Engineer", "If you duplicated a floor with a plan, check the walls between its apartments. A [[Single wall]] could count twice in the copy.", "plan-5"),
 ("Engineer", "If a project came from Revit, its walls in the bill change once when you next edit the plan. The app shows both figures. Import floors with round rooms again: they were measured too small.", "K47 P3 P4"),
 ("Engineer", "If you used the [[Electrical calculator]] for a home above 63 A, let an electrical engineer check the main breaker and the cables.", "corners-4"),
 ("Site engineer", "Look at the percent of your trades once. A box that was emptied in a daily report was sent as 0 %.", "T2"),
]
JOBS_HEAD = "What you will notice"
JOBS = [
 ("Everyone", [
  ("The app is faster, and a page keeps its place when something changes.", "speed redraw"),
  ("Number boxes read 12,5 and 1,200,000 and Arabic digits. A number that cannot be read turns red and is not used until you correct it.", "numbers"),
  ("Forms stay open, say what is missing and keep what you typed.", "K58 T5"),
  ("What somebody else changes on another device appears on your page by itself. If you both change the same entry, the app tells you.", "NEWS D3 D4 D8"),
 ]),
 ("Manager", [
  ("Excel files, alerts and the [[Daily summary]] show each person only what he may open. Somebody you take out of the team is out after one or two minutes.", "A1 A2 A5 S2"),
  ("[[Expand repeats]] and every copy are complete or not there at all. After a broken connection, [[Finish it]] goes on where it stopped.", "F33 limits-7"),
  ("A certificate the client rejected stands first in the bell with his words. A client who may only look can open his link.", "OF-15 LOOK"),
  ("A task can be given to everyone who uses the site app. Without a trade it has its own percent and, in the office, the button [[Done]].", "SI-22 SI-9"),
  ("New projects plan the work in the order of building. [[Team]] has a new job: [[Foreman]].", "SI-5 SI-22"),
 ]),
 ("Accountant", [
  ("If an invoice shows another amount than the purchase, the app asks whether to correct the purchase. A purchase without a price is marked [[Price missing]].", "office-1 K27"),
  ("A payment to a supplier can be deleted. Every deletion of money first shows the amount, and stays in the list [[Activity]].", "OF-17 office-4 OF-21"),
  ("[[Other income]] no longer counts as money from the client, so [[Still to receive]] can be higher now. The cash balance is the same.", "OF-19"),
  ("Each machine entry keeps the price of its day. A deduction is never more than the worker owes.", "OF-12 F21"),
  ("Rows of an Excel sheet that are not clear, and columns that are not used, are shown. The app no longer guesses.", "limits-3 limits-4 X15 X17 X18"),
 ]),
 ("Engineer", [
  ("A wall you move can no longer open a room or push two rooms over each other. Doors and windows stay when you join two rooms.", "F6 K37 K41 P5"),
  ("If you try another material in a calculator, your measurements stay.", "corners-1"),
  ("If a file has the name of a drawing that is there already, the app asks whether it is a new version.", "SI-21"),
  ("A Revit import that fails leaves nothing behind. Round walls keep their curve, and an open side between two rooms is not counted as a wall.", "K50 P3 P4"),
 ]),
 ("Site engineer", [
  ("[[Attendance]] starts with today every morning. If you mark another day, the app says which one.", "site-1"),
  ("Your messages stand above every page: late tasks, answers to your questions, open defects, and a rejected report with the reason.", "SI-12 SI-18 SI-19 SI-8"),
  ("A daily report typed half is still there when the phone reloads the page. Only the photos must be added again. A percent box you leave empty changes nothing.", "iphone-2 T2"),
  ("After a new site link, work that still waits on the phone can be sent to the new link.", "S5"),
 ]),
 ("Buyer, storekeeper", [
  ("While you type a purchase you see its total. The app asks when the price is missing or far from the last one.", "K27 office-3"),
  ("If somebody else has already received a delivery or handed out a request, the app says who, and nothing counts twice. It asks when the same quantity comes a second time.", "site-2 S3"),
  ("A purchase typed half is offered again when the page reloads.", "iphone-2 office"),
 ]),
]
FOOT = "User guide"
