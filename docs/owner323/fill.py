#!/usr/bin/env python3
# writes numbers.json for build.py.  Change the figures here, once, at the end.   python3 fill.py && python3 build.py
import json,os
D=os.path.dirname(os.path.abspath(__file__))
STATE=os.environ.get('STATE','ready')      # ready | online
SPEED=json.load(open(D+'/speed.json')) if os.path.exists(D+'/speed.json') else [["Open the project",1.4,0.9],["Bill of quantities",0.9,0.4]]
FIXED=os.environ.get('FIXED','{{FIXED}}'); TESTED=json.load(open(D+'/tested.json')) if os.path.exists(D+'/tested.json') else ["(figures of the final test run)"]
row=lambda *c:'<tr>'+''.join('<td>'+x+'</td>' for x in c)+'</tr>'
li=lambda L:'\n'.join('<li>'+x+'</li>' for x in L)
was=[
("Excel and pasted sheets","An amount written 1.500.000 came in as 1.5, and “250,000 د.ع” as 0.25. Dollar prices were taken as dinars. A list with the titles “Date, Expense, Amount” came in as money received. Lines it could not read were left out without a word. A bill with the titles “Material, Unit, Qty, Price” was read one column too far. A bill imported twice stood in the project twice. In Kurdish, Arabic and Turkish a second sheet called “Expenses” or “Workers” stayed empty.","It reads all these forms and asks which currency the prices are in. Every line it did not take is listed. Rows that are already there are left out unless you want them."),
("Typing numbers","12,5 became 125. Arabic digits emptied the box and wiped the figure that was saved there.","Both are read. A number it cannot read turns red and is not saved."),
("Purchases","A wrong price could not be corrected once the goods had arrived. An uploaded invoice did not open when you tapped it.","The accountant or the manager corrects it. Invoices open. The app also asks when an invoice shows another amount."),
("Weak internet","What could not be read counted as “nothing there”. The money you owe suppliers showed IQD 0, or 1,200,000 instead of 647,500. “Create tasks from the bill” made every task a second time, and importing your old sheet again booked every row twice. The phones on site could lose their tasks and people. Your saved prices, your letterhead and your list of watched prices could be written over. Two questions from the site could get the same number. The daily summary said “No daily report”.","The page says what it could not read and asks for it again by itself. Until it is there, nothing is written over and no half copy goes to the phones."),
("Store","One delivery confirmed on two phones counted twice. After a stock count, material handed out was no longer taken off, and a report that came in late could lower the count.","It counts once, and the store stays right after a count."),
("Wages and machines","Attendance on a phone left open overnight went to the day before. A payroll printed from an office page that stood open showed old days. A new machine price changed the cost of all past days. If you closed the page right after “Pay”, nothing was booked and nothing was said.","Marks go to the right day. The payroll is read fresh before it is printed or sent. Every past day keeps its price. On a computer the browser asks before a page closes that is still saving."),
("Who sees what","The Excel button of a buyer gave him the whole priced bill, with your profit. The bell showed certificate amounts to people who may not open certificates.","Files, alerts and summaries show each person only what he may open."),
("Certificates","On a weak line, a percentage typed into a draft certificate was lost if you closed the page right after it. An older project showed today’s bill as the contract sum until its saved versions had loaded.","What you type is kept on the device at once and sent later. The contract sum appears when it is known, never before."),
("Two people, or two computers","An amount typed while somebody else changed the currencies of the project was saved in the wrong one: 50,000 dinars became 50,000 dollars. The same happened when you chose a currency beside an amount that somebody else had just typed. If the connection broke at the last step of such a change, the page showed the old figures under the new currency. What one person had just changed, a price or a wage, could go back to the old figure when somebody else saved another one on a page that had stood open for hours, or without a signal.","An amount goes in only while the currencies are the same; otherwise the app asks you to enter it again. A project is shown whole or not at all. Only what you changed is saved. If you both change the same entry, the app says so."),
("Reports and variations","An emptied percent box was sent as 0 % and wiped the progress. A variation typed with a minus was added to the contract.","An empty box changes nothing. A minus is refused, and the app says how to enter work taken out."),
("Plans with walls","Typing a room into an apartment drawn with walls could lock the project: it did not open any more. Two joined rooms were billed twice.","The project opens. Joined rooms are billed once."),
("Plans from Revit","Round rooms were measured too small. The open side between a kitchen and a living room was plastered and painted in the bill.","Curves are measured as curves. An open side is not counted."),
("Copying floors","If the connection broke during “Expand repeats”, or somebody opened the project while a floor was being copied, the bill was too low.","A copy is there completely or not at all. Opening a project never moves its rooms."),
("Client link","A client from outside, whom you had not invited to the app, could not open his link: the app told him to sign in, although he was signed in. And a client whose link you had turned off could still press “Approve” on his open page, but nobody got his answer.","His page opens. If he cannot answer on it, it asks him to tell you by phone. A link you turned off says so."),
("People you remove","Somebody you removed from the team kept the site app as long as his page stayed open, and his reports counted. A suspended account came back in with one tap on the name of the app, or when you wrote a note about it.","He is out after one or two minutes. A suspended account stays outside."),
("Two projects","If you pasted the invite link of another project while a form stood open, your entry was saved in the other project without a word. The red buttons in the Share window then changed the links of the other project too.","The link waits and opens when you close the window. Your entry stays in its own project."),
("Another language","When you chose another language, many sentences on the open page stayed in the old one.","The whole page changes at once."),
("Safety","Somebody in your team could hide program code in a record. It ran with your rights when you opened the project.","Text, links and files from other people never run as a program."),
("Storage","The app’s own activity list took half of the space that all users share.","It takes one record for each person and day."),
]
once=[
("Everybody","Close the app and open it again. A phone that was asleep or a second tab may still run the old version."),
("Who imported sheets","Look at imported cash entries and bills once: expenses that stand there as money received, amounts below 100 dinars, prices in dollars, item names like “1.1”, a unit where the quantity should be, a bill or rows that stand there twice. The app cannot find the old mistakes itself."),
("Who used “Expand repeats”","Count the apartments once. If it stopped halfway in the past, some are missing."),
("Manager","Check the start date of each project. The app could write the day on which you added the first person of the site."),
("Manager","Look at your variation orders once. One typed with a minus was stored as an addition."),
("Manager","Look at the tasks and at your saved prices once. With weak internet, tasks could be made twice, and a new price could wipe out the other prices of the same material."),
("Site engineer","Look at the percent of the trades once. An emptied box was sent as 0 %."),
("Accountant","“Other income” no longer counts as money from the client. If you booked client money there, book it as a client payment."),
("Accountant","The balance of a client, a machine or the store can change once, because double entries are no longer counted. The new figure is the right one."),
("Engineer","In a project from Revit the wall quantities can change once, at the next change of the plan: walls now count with their own height. Import floors with round rooms again: they were measured too small."),
]
notice=[
("Smoother",["A page keeps its place and what you type when something changes.","What another person changes appears on your page by itself.","Forms stay open, say what is missing and keep what you typed.","Copying a floor with 178 lines takes 8 seconds instead of 29 on a slow line, deleting it 15 instead of 57."]),
("Safer",["Program code from other people never runs, not on screen and not in printed papers.","A damaged record no longer stops a page.","One slip cannot fill the storage: “Expand repeats” first says how many apartments it will make and stops above 10,000 records, and one import takes at most 5,000 rows.","Every deletion of money asks first, with the name and the amount, and stands in the activity list.","Deductions from wages are never more than what the worker owes."]),
("Money",["A supplier payment can be deleted.","The app asks about an odd price, a missing price and an odd exchange rate.","The price of a machine changes “From today” or for “All days”; you choose.","The cash book shows the total of the list you filtered."]),
("Site phone",["Your messages stand above every page: late tasks, answers, open defects, a rejected report with the reason.","A rejected report can be corrected and sent again.","A half-typed report is still there when the phone reloads the page.","The phone warns when its date is wrong."]),
]
open_=[
"<b>Can other people save?</b> Nobody has tried yet. The rules of claude.ai say: people who do not belong to your own Claude organisation can only look, unless you make them Editors. An Editor can also change the app itself and read everything, so never do that for customers. Please let one colleague open the app. If he reads “Your access is view-only”, customers need our own server before anything else. The BOQ app of step 2 already has one.",
"<b>Links to your team.</b> Whoever has the office link of a project and an account can read and change everything in it. Give it only to people you trust. People on site get the site link. Real protection needs our own server: steps 2 and 3.",
"<b>The six-digit site code and the button “Suspend account”</b> keep out normal people, not somebody who knows computers. Same answer.",
"<b>Space for all users together:</b> 25,000 records. One room of a bill takes about 20, so this is enough for about 50 villas or 15 to 20 buildings, all customers counted together. Our own server takes this limit away: steps 2 and 3.",
"<b>An engineer</b> cannot mark his own task as done on the phone. That belongs to step 5, the site.",
"Two people who change the same line in the same second: the app asks, but not in every place.",
]
now_ready=["You say yes: the app and the new guides go to the same link as before.","Every open page of the app loads the new version by itself. What somebody typed and did not save yet is lost in that moment, so a quiet hour is best.","One more lock goes on with it: somebody who may only look at the app, not save in it, can no longer read team or site data, even if he has the link.","If something is wrong afterwards, I put 3.2.2 back at the same link.","If you say no, nothing changes."]
now_online=["The app, the new guides and the extra lock are at the same link as before.","If something looks wrong, tell me what you saw and in which project. I keep 3.2.2 and can put it back.","Please let one colleague open the app, make an account and make one project. Does it work, or does he read “Your access is view-only”?"]
N=dict(head="Version 3.2.3 is ready." if STATE=='ready' else "Version 3.2.3 is online.",
 lead="It is not online yet. It goes online when you say so." if STATE=='ready' else "It is at the same link as before.",
 title="B.A.B.Y 3.2.3 is ready" if STATE=='ready' else "B.A.B.Y 3.2.3 is online",
 old="the version that is online (3.2.2)" if STATE=='ready' else "the version before it (3.2.2)", k1="3.2.2, online" if STATE=='ready' else "3.2.2, before",
 washead="What could go wrong in the version that is online today" if STATE=='ready' else "What could go wrong in 3.2.2",
 oncehead="Do this once, after it is online" if STATE=='ready' else "Do this once, now",
 fixed=FIXED, proj=os.environ.get('PROJ',"Test project: 63 rooms, 1,240 lines."),
 was='\n'.join(row(*r) for r in was), once='\n'.join(row(*r) for r in once),
 notice='\n'.join('<div><h3>%s</h3><ul>%s</ul></div>'%(h,li(L)) for h,L in notice), open=li(open_), tested=li(TESTED),
 nowhead="What happens now", now=li(now_ready if STATE=='ready' else now_online), speed=json.dumps(SPEED,ensure_ascii=False), max=str(max(r[1] for r in SPEED)))
json.dump(N,open(D+'/numbers.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
