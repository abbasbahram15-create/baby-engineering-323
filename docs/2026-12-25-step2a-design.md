# Step 2A: B.A.B.Y BOQ as two installed files, for ten engineers (design)

25 December 2026, third version (second version plus the trials on Android and without internet). Status: APPROVED by the owner on 25 December 2026, 21:51 UTC: "Build it (Recommended)", opening without internet "Yes, from the start (Recommended)", Android file on "My own Android phone", Windows file on his Revit PC.
S = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad. Material behind this text: S/step2/ (reports and trials, named where they are used). Two fresh readers went over the first version (step2/check2/REPORT.json); what I decided on each point is in step2/me/rulings2.md. Where notes differ, this text wins; then rulings2.md, then rulings.md, then the reports.

## 1. What it is for
The owner is one civil engineer in the Kurdistan Region who is not a programmer. He wants real users first (21 Dec), an app for PC and Android that brings its new versions by itself, everybody with his own data, and himself in control (16 Dec). On 25 December he chose:
- First users: "Ten engineers first (Recommended)".
- Web address: "Lets just have it checked as a apk for now both windows and android  is it okay?" I answered yes.
- Database: "When a customer pays". Until then the free plan.
- A customer who has not paid: "One project stays free (Recommended)". This belongs to 2B.

So step 2 has two halves. **2A, the test (this text):** about ten engineers whom he knows get two files and use the BOQ app for real tenders, free of charge. **2B, later, with a design page and a yes of its own:** web address, page for browsers and iPhones, e-mail, payment, plans, paid database.

What we want to know at the end of 2A: does the app carry a real tender from the first room to the paper the client gets; is any work lost; do the two files work on the machines people really have.

## 2. Goals
1. A tester installs the file with the owner beside him or on the phone, signs up, and has a first bill with prices in one sitting.
2. About ten engineers use it for real jobs for at least two weeks.
3. No work is lost. What the server has taken lies in three places: on the server, on the tester's own device, on the owner's PC. What the server has not taken stays on the device, and the app says so.
4. A new version reaches every device without a new file, first the owner's devices, then all, and can be taken back.
5. It costs nothing, and the owner needs no account anywhere that he does not have today.
6. 2B only adds to it. Accounts, records and installed programs stay as they are.

## 3. Not in 2A
iPhone. A page in the browser. Any e-mail (so no link to a new password, no confirmation). Payment, plans, prices of the app, receipts, reminders. Pictures and files kept on the server. Several people in one account. Without internet: signing in, the first opening of a project on a device, and the owner's page (6.4). Android 8 and older. A "finish project" screen. An example house. The new look (step 3). Shops (Play, Microsoft).

What would make it a failure even if everything works: an engineer loses a bill; a tender with price zero leaves the app without a question; somebody is stuck and has nobody to ask; the owner needs technical work every week.

## 4. Fixed conditions
- Free Supabase plan: 500 MB database, 5 GB traffic a month, no backup, sleeps after about 7 quiet days (step2/facts2/REPORT.json, part 11). Project "baby-boq", empty: 0 accounts, 0 records.
- No secret key of Supabase in this container, in the page or in the programs. Only the publishable key.
- **Three private keys of our own**, never in a repository, a page, a program or Supabase; all in the safe copy that the owner keeps in two places before the first file goes out:
  - the Android key signs the Android file; made in December, used in my private work folder;
  - the update key signs new versions; made and used in my private work folder. Both programs also know a second, spare public key whose private half lies only in the safe copy. A version signed with the spare key switches the first key off for good;
  - the copy key opens the copies of all accounts (6.8); made once, handed over in the safe copy, then deleted here.
  My work folder is a rented machine on the internet; that is why there is a spare key, and why a stolen update key alone can publish nothing (it also takes the owner's second lock, 6.6).
- Source, tests and notes stay private. The page inside the programs is the protected build.
- English, Arabic, Sorani Kurdish, Turkish for every new text. Same look as today.
- One source, three builds stay as they are (boq/build.py). The BOQ edition on claude.ai and the full app must not change by this work; everything new is inside the online build (`//@{web`).
- Needs a word of the owner of its own: giving the files to anybody else; anything that costs money. His yes to this design covers: building it, putting the new rules on the empty Supabase project, and his own test there.
- Trials and tests never reach the live project. Every trial page gets the stand-in's address before it starts, and the trial stops when the old address is still inside (on 25 Dec a trial of mine reached the live project three times through this machine's proxy: a sign-in with an invented address, refused, and the public settings line).

## 5. Ways considered
| Way | For | Against |
|---|---|---|
| **A. The page lies inside both programs; new pages come signed from our own database (chosen)** | No address, no account, no cost. The program opens at once. Windows and Android ask their "unknown file" questions once and not for every version. A later web address changes nothing for installed programs. Tried in the Windows program: four kinds of broken page (13 checks) and nine kinds of damaged or false download (21 checks); each time the last good page was there. | A little more code in the programs (about 45 dense lines each). The update key must be kept well. |
| B. The programs open a page at a free address (Cloudflare "workers.dev") | Same page also for browsers and iPhones. | One more account for the owner now; an address that changes later, and with it the place where unsent work and the sign-in are kept. |
| C. The programs open the page at GitHub, as built in December | Exists already. | GitHub does not work for us at present and forbids a commercial service there; the page would be public. |

The owner handed over the how; A is my choice.

## 6. The parts

### 6.1 The two programs
Windows: BABY-BOQ-Setup.exe (Electron, about 105 MB, per user, no administrator). Android: BABY-BOQ.apk (Android 9 and newer, about 3 MB with the libraries inside). Both show the same page from a fixed inner address that never changes again: Windows `baby://boq/`, Android `https://appassets.androidplatform.net/boq/` (a host Google keeps free for this, answered by the program itself). Storage and sign-in hang on this address; that is why it must not be the later web address.

Inside each program: the protected page, the libraries that are fetched from outside today (Excel, 3D, PDF reader) and the fonts, together about 3.75 MB (sizes: step2/files/REPORT.json, "Libraries and fonts inside"). The content rule of the page allows only the inner address and the Supabase project.

**One bridge for both**, one call `ask(word, json) -> json`, open only to the inner address:
| Word | In | Out |
|---|---|---|
| hello | {} | {bridge, kind: windows or android, program, page: {n, name, own}} |
| started | {} | {} ; the page says it runs |
| look | {} or {note} | {state: same, ready, wrong, program, bad or net, n, name} |
| again | {} | clears the mark "bad" of the newest version, then as look |
| restart | {} | the program shows the newest good page |
| paper | {name, html} | {file}; the program lays the paper out unseen as an A4 PDF and saves it in Downloads. Windows opens it; Android offers "Open" and "Share" |
| copy | {who, name, text, day} | {file} ; the daily copy on this device, without a window; read again after writing |
| copies | {who, do: list or drop} | {files, last} |

Saving Excel, backup and other files, picking files, WhatsApp links and copying stay as they are.

Windows needs besides (found by trying, step2/files/REPORT.json): a window "Stay / Leave" when something is half typed, or the program cannot be closed; storage written to the disk once a second, or a crash loses the last typed work; a hanging page must have its process ended, loading another page is not enough; the installer closes a running program normally first. Folders are asked from Windows and never written as fixed paths (OneDrive, user names in Arabic letters).

### 6.1a Android on a real system
The file was run on simulated phones with Android 14 and 16, and partly Android 9 (step2/android/REPORT.json; pictures in shots/; appB is the pattern for the builder). It works: the page from inside the file, sign-in, project and room, Kurdish from right to left, turning the phone, unsent work, Excel, files up to 20 MB, importing an Excel file, and three times a newer file over an older one with sign-in, language and unsent work kept.

The file of December must not go out as it is. Faults seen and what the new file does ("tried" = the repair was seen working in the trial):
| Fault | Rule |
|---|---|
| Android 16: the keyboard covers password and button, the page lies under the clock | the program keeps the page between clock, buttons and keyboard by itself (tried) |
| Back leaves the app, on Android 16 even with a window open | Back closes the keyboard, then the window, then goes one level up in the page; only from the first page it puts the app into the background. New way of Android 13 and later in the program (tried with a window), one small function in the page for "one level up" |
| Excel needs a library from outside | all libraries and fonts lie in the file (tried with Excel) |
| The tender is saved as a web page | A4 PDF, made by the program (tried: three pages, 103 KB) |
| "Open" fails when the phone has no program for Excel or PDF | the window "Saved in Downloads, B.A.B.Y BOQ" gets "Share" beside "Open" (tried), and says in his language when no program fits |
| The WhatsApp button asks "Leave this page?" | links to other programs open without a question (tried) |
| Picking a file hides .csv | the program shows all files, the page checks the ending |
| A phone whose browser part (Android System WebView) is old shows an endless spinner | the program looks first. Below version 111 it shows its own page in four languages, "Update Android System WebView or Chrome", with a button to it and the WhatsApp button |
| The browser part dies and takes the app with it | the program starts the page again, from what the device holds (6.4) |
| A new language or letter size of the phone rebuilds the screen | the program handles it itself, typed text stays (not tried) |

One signing key for ever and a rising number for every file: another key or an older file is refused by the phone (seen), and the only way out would be uninstalling. Before every sending I check the key of the finished file. The icon gets the phone's own shape.

Not tried: a real phone and its speed, WhatsApp itself, warnings of the makers and of Play Protect, new signed versions on Android, the camera (not needed in 2A). The simulated phones needed a repaired copy of the browser part, because the simulation calculates one instruction wrongly; the app was not touched for it.

### 6.2 New versions
- Every version has a **number** that only rises, and a name for people (1.0.4). A version is one packed file of the page (about 0.7 MB) with a signed note {app, n, name, file, bytes, sha256, bridge}. Signature ECDSA P-256 with SHA-256, checked on download and again at every start.
- **A program only ever takes a higher number** than the one it has seen. An old note offered again does nothing. This is the rule that was tried (step2/files/win/pages.js).
- **Going back:** with every release I also prepare a "back" version: the last good page once more, signed, one number higher. The owner gets both in one file and adds them in one step.
- Files lie in the public folder "app" of our Supabase storage under names that are never used twice, as plain bytes and not as a web page. Table `releases` holds the notes.
- The program asks `app_now()` ten seconds after the start and every six hours, downloads, checks size, sha256 and signature, keeps the page beside the running one and shows it at the next start. The page shows one line, "New version. Restart", never by itself while something is unsent.
- **First the owner, then all:** his page has "For me", "For everybody" and "Go back". The version for him comes with `my_state` and goes to the program through `look {note}`. The older one from `app_now` has a lower number, so the two never fight.
- A new page has 45 seconds in the foreground to say "started". After two failures the program marks it as bad and returns to the last page that worked; the page inside the program is the last resort. A start that the person closed or left does not count. "bad" is reported to the owner's list, and the line has "Try the new version again".
- **Oldest allowed page and program:** settings on the server, not on his page; I set them on his word, and the server refuses a number above the version for everybody. The page checks them before it opens a project; without internet the last known numbers count. Too old: saving waits, nothing is thrown away, the page fetches the newest version and offers "Restart", or says "Install the new file". This also covers somebody who installs an old file again.
- **The form of the records:** a new version may add fields and never changes the meaning of an old one. The page tells the server its form with every change; the server can answer "too old", and the work waits. Unsent work written by the page before must stay readable.
- If the owner's page itself is broken in a version that everybody has, I set the version in the database on his word. Tried once in the trial run.

### 6.3 The server
Sketch: step2/testserver/006_test_time.sql, tried with the real sign-in service of Supabase, 138 checks. It becomes the migration that replaces 001 to 004 on the empty project. It contains everything that touches a saved record in its final form: company under every record, `doc_save` as the only door for writing (who, revision, space, maintenance, history), `docs_delete`, `bin_back`, `project_set`, `my_state`, `app_now`, history and bin of 30 days. 2B adds tables and gives a new body to five small functions named there; this was tried with data inside (step2/testserver/007_proof_2b.sql). Functions, inputs, answers and refusals: step2/testserver/REPORT.json.

Limits in the test: 10 projects, 20 MB of records for each account, 1 MB for one record, 12 accounts by the word, 200 waiting accounts. When a limit is met the page says which one and offers the WhatsApp button. The page knows the number of projects and says it before the eleventh is made, also without internet.

**Changes against the sketch**
1. `make_owner` and `rescue_owner` take the number of the account, never an e-mail address.
2. A sign-in that has ended answers 401. A password that must be changed first answers with its own word, "choose_password".
3. `doc_save` gets the form of the records (6.2).
4. `project_set('delete')` writes a line with the project's name into the bin, so that the list "Deleted" can name it.
5. `my_state` takes version, device and the number of unsent changes, and gives the owner's account besides: version for me, age of the last copy, number of waiting people, open problems.
6. A project brought back from a copy always becomes a project of its own (6.8); the limit of 10 does not refuse it.
7. Setting `page_try` beside `page_newest`; the check of 6.2 for the oldest allowed page.

**What the page does with an answer** (today it throws unsent work into "Not saved" too early; proved in step2/check2/REPORT.json, holes 1, 11 and 12)
| Answer | Meaning | Unsent work |
|---|---|---|
| no answer, 503, 540, read-only (405 or 25006), any 402 that is not "plan_limit" | not reached, maintenance, sleeping, full, over the limits of Supabase | waits, is tried again |
| 401, "choose_password" | sign in again, choose your password | waits until `my_state` says open |
| other 403 | the page asks `my_state` first; only when that says open it is a refusal of this change | "Not saved" |
| "too old" | 6.2 | waits |
| 402 "plan_limit", 413 | our own limit | "Not saved", with the limit named |
| "changed" | somebody (or his other device) saved this record in between | different fields: joined and sent again. The same field changed later elsewhere: nothing is written over; both values stand under "Not saved" with "Use this one" for each |

"Later" is counted from the moment a change was typed. The page corrects that moment by the difference between the device's clock and the server's last answer, so a wrong clock decides nothing. What is typed while online is always the newest and is saved; what stood there before is in the history.

To check on the first day on the real project, before anybody is invited: the right to write in the sign-in tables (needed for "New password" and for bringing back a person; way out: a small server program with the key that Supabase itself holds); the file rules of the folder "app"; the refusals of the table above as the page sees them; a copy part of 4 MB.

### 6.4 Signing up, signing in, passwords, internet
- One form: name, phone number, e-mail, password with "show", invitation word, tick for the terms. It says: "We send no e-mail. Your e-mail is only your sign-in name." No second form, no user name, no age.
- **E-mail:** before sending, the form shows it once in large letters: "This is your sign-in name. Is it right?" The owner sees it in his list, and the message with a new password names it. A wrong address I correct in the database on his word.
- **Phone:** the form shows +964, turns 0750 into 964750, takes Arabic digits and other country codes, and refuses a wrong length.
- The word is used right after the sign-up (`invite_use`). Right: he is in. Wrong, switched off or full: the waiting screen with a box for the word and the button "Write to us on WhatsApp" with his name filled in; it asks the server again by itself every 30 seconds. After five wrong tries: "Too many tries. Wait an hour, or write to us."
- The word is made by the server (8 characters, no letters that look alike), has 12 places in all, can be switched off and made new. More people come in only by "Approve".
- An e-mail that has an account already: "There is an account with this e-mail. Sign in, or write to us."
- "Forgot your password?" opens WhatsApp to the owner. He presses "New password" at the person; the app shows it once with a WhatsApp button to the phone number of the account. All sign-ins of that person end; until he has chosen a password of his own the server lets him do nothing else. Unsent work on his other devices waits for the new sign-in.
- Account menu: "Change password".
- **Internet** is needed to sign up and sign in, for the first opening of a project on a device, for copying, converting or deleting a whole project, for bringing back, for new versions and for the owner's page. Everything else goes on without it.
- **While the app is open** he goes on working. What is typed waits on the device, a fixed line counts it ("3 changes are only on this device. Keep the app until they are sent."), and it is sent by itself.
- **Start without internet: the app opens from what the device holds.** Kept there, only for the account that is signed in: the last answer of `my_state`, and all lists of every project that was opened here or read by the daily copy, so after one day all of them (a store in the page, IndexedDB; today only the list of projects is kept). At the start the server is asked for four seconds at most. Without an answer the projects open as this device had them last, with the line "No internet. You see what this device had on 12 Jan, 14:20." While there is no line, the device answers at once and the server is not waited for. When the line is back, `my_state` comes first, then the waiting changes go out, then the lists are read again and the screen changes as soon as nothing is typed.
  - Only when the last answer was "open" and is not older than 14 days. "Blocked", "waiting" or "choose_password" ends it until the server says open again.
  - A project opens this way only when the device holds all its lists. If not: "This project was never opened on this device. It needs the internet the first time."
  - Signing out deletes this store; when something is unsent, the app asks first, as today.
  - Tried on 25 December (step2/offline/REPORT.json): 60 rooms and 1,200 items opened without internet with the same total; two changes were still there after closing and starting again without internet, and were sent when the line came back. About 30 lines.
- **One screen when there is nothing to open from:** "The server cannot be reached. Your work is safe", the number of changes kept on this device, "Try again" (it also tries by itself), the WhatsApp button. The WhatsApp number is in the page and kept from the last answer. When the date of the device is older than the page: "The date of this device is wrong."
- Sleeping server (540) or its limits (402): the same, with "The server is resting."

### 6.5 What the page must do better before the ten come
From my walk as a new user (step2/online/REPORT.json, first_hour) and the open faults of the online version:
1. **Prices.** Above the bill: "20 items have no price" with the button "Enter prices". It opens one page with only the items of this project that have none, two boxes each (material, labour), saved to the project and to the library together. A price typed in the library asks once whether it shall be used for the items without a price in this project. Before a tender, an Excel file or a WhatsApp message with price zero the app asks: "Go on" or "Enter prices". (NEW-1, NEW-2)
2. **His own name on his papers.** Before the first tender the app asks for company name and logo. Papers carry his name; the pale B.A.B.Y mark across the paper goes away; one small line stays at the bottom, "Made with B.A.B.Y BOQ".
3. **The tender is a PDF**, through the bridge.
4. **Deleted in the last 30 days:** one screen with rooms, floors and whole projects, each with "Bring back". The question before deleting says so. Undo stays as it is. (A value that was typed over: no screen in the test; the history is on the server, and I look into it on the owner's word.)
5. The first view of a new project shows "Add a room" first and large; "Welcome" instead of "Welcome back".
6. Faults: work of one person never goes to another account (NC-4); Android Back (NC-5); "Report a problem" (NC-6, see 6.7); deleting a large project in one step (NC-9); a deleted room does not come back as a ghost (NC-10); a blocked person is told so and never sees "No projects yet" (NC-13); closed for maintenance also stops open pages (NC-16); the owner's message is shown (NC-21); version check at every start (NC-22); one name, B.A.B.Y BOQ, and only true sentences (NC-23). NC-12, 15, 19 and 24 disappear because there is no web page and no link in an e-mail.
7. Texts that speak of tab, browser, link, reload or claude.ai (list: step2/files/REPORT.json, "Texts to change"). Invite links and view-only links are hidden.

### 6.6 The owner's page
Inside the same app, only for the owner's account and only after the code of his authenticator (checked by the server, once for each sign-in).
- **People:** name, e-mail, phone with WhatsApp button, last seen, program and page version, number of projects, unsent changes ("phone: 12 not sent since Tuesday"), saving problems in the last 7 days. Buttons: Approve, Block, New password, Remove (only waiting or blocked).
- **Word:** the word, places left, on/off, new word, and a ready message for WhatsApp with the instructions.
- **Version:** "You have 1.0.4, everybody has 1.0.3", "For me", "For everybody", "Go back", "Add version".
- **Copy:** "Last copy: today 09:10, 11 accounts, 48,210 records", red when older than 2 days; "Copy now"; "Bring back" (6.8).
- **Problems:** what people reported, with "Done".
- **Settings:** WhatsApp number shown to users, message to everybody, closed for maintenance, size of the database (red from 300 MB).
Project names and records are not shown there; the one exception is "Bring back", which needs the copy key.

**On his ordinary first page**, on PC and phone, before any code: one line, only when there is something: "Last copy 4 days ago, open the app on your PC. 2 people wait. 1 problem. The database is filling up."

**Way back in for himself:** his sign-in at Supabase has a second lock and ten recovery codes on paper beside the safe copy (Supabase offers both). With it a new password and a new authenticator for the app can be made. The case "phone lost" is tried in the trial run.

### 6.7 When something is wrong
"Report a problem" sends a line to the owner's list (text, version, device, no project content) and opens WhatsApp to him with the same text; pictures go by WhatsApp. A change that the server refuses is counted for the owner without its content and stays with the person under "Not saved", with "Copy". The WhatsApp button stands on every screen where somebody can be stuck: sign-in, waiting, blocked, maintenance, cannot be reached, resting, too old.

### 6.8 Copies and bringing back
1. **Server:** what is deleted can be brought back for 30 days (6.5, point 4). The history of changed values is kept as long, or until it reaches 100 MB in all.
2. **The tester's own device:** once a day, when he is online and nothing waits, the program writes each project that changed since its last copy as a backup file (today's format, `backupFile`), and one more file with his prices, templates and letterhead. Windows: Documents, B.A.B.Y BOQ, Copies, one folder for each account. Android: Downloads, B.A.B.Y BOQ, Copies, one folder for each account. The name of a file begins with the date, "2026-12-25 Villa.json", because the phone cuts long names. The program remembers the address of each file it wrote and never looks one up by its name; otherwise a newly installed app makes "(1)", "(2)" (seen). **The newest copy of a project that still exists is never deleted**; older ones go after 14 days. Days are counted from the server's date, not the device's. When the folder refuses (on Android 9 it needs a permission, asked for once with the reason), the program uses its own folder and says so in one line. The account menu shows "Last copy on this device: today 09:10". He brings a project back with today's "Restore from backup", which adds a project and never overwrites; the file with prices fills only what is missing. On Android the copies survive uninstalling, and a new installation reaches them only through the phone's file window; the screen says where: menu, Downloads, B.A.B.Y BOQ, Copies. At "Sign out" the app asks "Delete the copies on this device too?"
3. **The owner's PC:** once a day, when his Windows program runs and he has given his code in this sign-in, it fetches the changed pieces of all accounts and writes Documents, B.A.B.Y BOQ, All accounts, <date>.babycopy. Every piece is locked by itself with the public copy key, also the list of names, before it touches the disk. Unchanged pieces are carried over in locked form. So **every file is complete**, nothing readable lies on the PC, and nothing has to be typed each day. Kept: the last 14 daily files and one for each of the last 5 weeks. After each copy the server clears history older than 30 days.

**Bring back** on the owner's page opens a copy file with the copy key, shows people and the names of their projects, and brings back one project. It arrives as a project of its own, "Villa (copy of 12 Jan)", so nothing that stands there now is touched. Each opening is logged. One person, or everything into an empty database: I do it with a script on his word; the script is tried before the ten come, from the newest file alone.
Not in the copies: passwords. After a total loss each person gets a new one from the owner.

### 6.9 Words he must be able to rely on
Terms for the test and a privacy page, short, four languages, only true sentences:
- This is a free test. Before anything changes there is a message at least 14 days ahead.
- His work stays his. Whenever the app is open he can take it out himself as Excel, PDF and backup file.
- It lies on a server in Frankfurt run by Supabase, and in locked copies on the owner's PC.
- Copies of his projects also lie on his own devices, in the app and as readable files in Documents or Downloads. Whoever uses that device can open them.
- The owner's page shows no projects. If somebody asks him to bring one back from a copy, he sees the names of that person's projects.
- The owner of the database can technically reach what is in it. For repairs his technical helper, an AI service, can work on the database on his word.
- The owner can give an account a new password; the person notices it because he is signed out.
- Phone number and e-mail are used for sign-in and help, and later so that each number gets one free trial.
- Whoever leaves writes on WhatsApp. His account is removed within 7 days; the last locked copy with his work is gone about five weeks later.

## 7. Order of work
The owner gets something in his hands early, and the way new versions travel is used from the beginning.
1. Server on this computer: 006 with the changes of 6.3 as a migration, with its tests.
2. The two programs with today's page inside, on the stand-in server.
3. The page on the new server: records and answers (table in 6.3), sign-up form, word, waiting, passwords, start without internet. And the first part of the owner's page: second lock, People (Approve, Block, New password), Word, Version.
4. **First stop, the owner alone.** New rules on the empty project. He sets three switches in Supabase, installs both files, signs up, sets his authenticator, gets the owner's right (one line in the database, by me on his word), makes the word, uses it for a second account of his own, and goes through ten checks (8.2). I prepare one small new version for the last check. This tells us whether the files work on real machines before the rest is finished.
5. Prices page, papers, Deleted, texts, the rest of the owner's page, copies and bringing back. They reach his two devices as new versions.
6. **Second stop, the trial run:** a tender in Kurdish as a PDF by WhatsApp from PC and phone; forgotten password while the other device has unsent work; one project brought back from the newest copy; everything brought back into an empty database here; a version taken back, once by him and once by me in the database; internet off and on; his phone "lost".
7. His word, then the ten: file, word and one page of instructions by WhatsApp. **The first install of each with the owner beside him or on the phone.**
8. At least two weeks. Repairs travel as new versions.
9. Two weeks have passed, at least five have made a priced bill for a real job, no work was lost: then 2B gets its own page and its own yes. After six weeks we decide with what we have.

## 8. How it is tested
### 8.1 Here
Test first for every part, as before. Server: the checks of the sketch on PostgreSQL 16 with the real sign-in service. Page: unit tests, the browser tests of the online version, the walk through all screens in four languages, all of it again on the protected build. Windows program: the real Electron on Linux with a stand-in server (starts, updates of every bad kind, closing, PDF, copies). Android file: on simulated phones with Android 9, 14 and 16, as in the trial (its scripts are kept), with a new signed version, a broken one, the daily copy and a new installation. The claude.ai edition and the full app: their tests must stay as they are. Cases that must have a test of their own: a new password while a second device has unsent work; the same price changed on two devices; a finished project after three weeks of copies; a device with a wrong date; a full and a read-only database; two accounts on one PC; a start without internet with a sign-in that ran out, after "blocked", and with a project never opened on this device; two devices that both worked without internet for a day.
### 8.2 Ten checks for the owner on real machines
1. Get both files by WhatsApp and install them. 2. Open in Kurdish. 3. Sign up, authenticator, word, second account with the word. 4. A room with typical items, prices, total. 5. Close and open again: still there. 6. The same project on the other device. 7. Excel, and the tender as PDF by WhatsApp. 8. Internet off, close the app, open it again, change something, internet on. 9. Phone: password with the keyboard open; Back in a window, in a project and on the first page; go to WhatsApp and come back. 10. A new version arrives by itself.
Best on a Windows PC and an Android phone of his own, and for one hour on a second phone: one of the two an Honor, Tecno or Infinix (these are 46 of 100 phones in Iraq).

## 9. What the owner does
**Now:** his yes, and which PC and phone he has.
**Before the first stop:** three switches in Supabase and a second lock on that sign-in with the recovery codes on paper (I write every step); a password on his Windows PC, because the app stays signed in there.
**Before the ten:** a WhatsApp number that users may see; read ten screens in Kurdish; choose the ten and ask each four things: Windows 10 or 11 with 64 bit, whether Smart App Control is on, which phone, iPhone or not; the files by WhatsApp as a document, a USB stick as the second way (not Gmail, which refuses both files; Telegram is ordered blocked in Iraq). He is there, or on the phone, for each first install, and notes who did not get in and why.
**During the test:** open the app on his PC every day or two, so that the copy is made and the free database stays awake.
Not needed now: web address, Cloudflare, mail sender, bank card, accountant.
Still open from before, not part of this: make the repository baby-boq-only private.

**The page of instructions** for the ten, four languages, begins with: "Never uninstall the app. If something is wrong, write to us. A new file goes over the old one." On Android uninstalling deletes what was not sent. It shows the phone's questions at the first installation as pictures ("Allow from this source", "Install"), and Windows' "More info, Run anyway".

## 10. What 2B finds ready
Same accounts and records; the server keeps its list of projects from the first day; the phone number is there for "one trial for each number"; the installed programs stay and only learn new pages; the browser page is one more door to the same account. On the day payment opens the 30 free days of the ten begin, with a message in the app at least 14 days before. The rules for plans, payment, receipts and leaving are in step2/me/rulings.md (13 to 22) and are shown to the owner again.
A date to keep in mind: Google begins in January 2027 to ask makers of Android files for their name, country after country (25 dollars once, with identity card). It does not touch the ten now. Register before March 2027 and keep package name and key for ever.

## 11. What nobody knows yet
How the programs behave on a real Windows PC and on Honor, Tecno, Infinix and Samsung phones. Whether WhatsApp passes both files (it publishes no rule; the first sending shows it). Whether Smart App Control is on in a tester's Windows 11 (then the program is refused without a button; it can be switched off and on again). Whether the free database stays awake in a quiet week. Whether hosted Supabase allows what 6.3 names for the first day. Whether the owner opens his PC often enough; if he has no PC that runs most days, the copy also runs from his phone into Downloads, in the same locked form.

## 12. Left to the builder
Screens' exact wording and layout in today's look; names of functions in the page; how the old addresses u/<person>/p/<project> are translated to company and path (step2/base/NOTES.md, "Addresses"); size and order of the pieces of a copy; the form of the key file; tests' file names. Not left to the builder: anything in sections 3, 4, 6.2, 6.3, 6.8 and 6.9.

