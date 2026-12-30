# Step 2A, Part B: the rest for the ten engineers (work plan)

**Goal:** what the owner's first stop does not need yet: prices page, papers with his own name, Deleted, first view, reports, copies on the device and on the owner's PC, the rest of the owner's page, terms.
**Spec:** `docs/2026-12-25-step2a-design.md` (6.5 to 6.9). **First plan:** `docs/2026-12-25-step2a-plan.md`: its Global Constraints and "My calls beside the spec" hold here too, word for word.
**Order:** B0 is mine and comes first. Then three builders at the same time, each in a work copy of its own, each with a fresh reader and a repair. Then joining, whole check, new version for the owner's two devices.

## Rules for every builder (short form)
- Test first; see it fail; then the code. Real server on this computer (`srv/README.md`), real page (`tests_2a/lib.js`). Nothing ever reaches the live address.
- `full` and `boq` stay byte-identical: `bash tests_2a/same.sh` says "full same, boq same". Online code only in web files, `//@{web` blocks, or `/*w: … :w*/` inside a line. Many functions are wrapped later: change the live copy, the last one in build order.
- New sentences: English in the code through `T("…")`, rows in `dict.txt` (English|Arabic|Kurdish Sorani) and `dict_tr.txt` in ONE block of your own at the end, no empty line before it. Words of the app: project = پرۆژە, WhatsApp = واتساپ, server = ڕاژەکار, sheet = شیت. Short sentences a site engineer understands. No word like tab, browser, link, sync, server error.
- Everything works on a phone 360 px wide, right to left, light and dark. Boxes at least 44 px high on a phone. Look at your own pictures before you say it is done.
- Money and quantities: never a second way of counting. Use what the bill uses (`boqRows`, `tenderOf`, `libNative`, `saveLibRate`).
- Several records changed by one press are ONE step of Undo, and are sent as one group when they wait without internet.
- Commit in your work copy only. End with the report of the schema you were given.

## State of the base (26 Dec 2026, 01:10 UTC; read this first)
- B0 is done: the five files stand in `boq/` with their head comment, their places are in `shell.html` and `build.py`. `docs/words_web.txt` in the work copy names every sentence that still speaks of tab, link, browser, download, Claude (made by `python3 tests_2a/words_web.py`; several of them are never shown in this edition: look first).
- Lines under the top bar: `#devLine` (no internet, unsent; stays in sight, in the bar), then `<div id="topLines">` with `#wgSay` (the owner's message) and `#verLine` (new version). A new line goes into `#topLines`.
- The terms of the test are in (`boq/web_terms.js`, version 1). The owner's door during maintenance is in (`G.ownerDoor` in `web_owner.js`): nothing to do for B7 there.
- The WhatsApp number of the owner can be `"-"` (= taken away, no button): use `G.wa`, never `state.phone` itself.
- When a program is built with another page inside, number and name of that page go into `ownInside` in `web_owner.js` (a unit test fails until then).
- Every page test can also run on the protected page: `HOW=pubopen node tests_2a/<test>.js` (protected once, about 40 s, then 2 s more a test). Your new tests must pass both ways at the end.
- Without a line everything is read from this device (`DEV`, `noLine()`), and nothing asks the server. Lists that only the server has (Deleted, the owner's lists) say so.
- `full` page tests: `S/step2a/join/all.sh` shows how the suites run one after the other. This machine is shared: give waits generous limits.
- Copies on Windows: two names that differ only in capital letters are one file. `who` must be different for two people within its first 60 signs, whatever the letters: put a shortened name (at most 40 signs) in front, then the 6 signs.
- The word `copy` with a `day`: the program always writes "<day> <name>.json"; use the names from `copies list` for `read` and `drop`. A word that a page sent before a restart is refused (the promise rejects).

## B0 (mine): places for the new files
`shell.html`, `build.py`/`inside.py`: after `/*WEBLATE*/` come `/*WEBPRICES*/ /*WEBPAPERS*/ /*WEBBIN*/ /*WEBCOPY*/`, then `/*WEBOWNER*/ /*WEBVAULT*/ /*WEBPROG*/`. Files `web_prices.js`, `web_papers.js`, `web_bin.js`, `web_copy.js`, `web_vault.js`, each with its head comment only.
One holder for every line above the page (`#topLines`, made by `web_late.js`): owner's message, no internet, unsent, new version, in this order; each keeps its own id.

---

## Builder 1: prices and papers

### B1 Prices
Files: `boq/web_prices.js`, small hooks in `features.js`/`actions.js`, `boq/tests/web_prices.test.js`, `tests_2a/q1_prices.js`.
- **What has no price:** a line whose material rate and labour rate are both 0 (or no number). A line with one of the two is priced (demolition has no material). Lines are grouped: library items by `itemId`, own items by name and unit. Pure function `noPrice(items) -> [{key,itemId,name,unit,ids,q,rooms}]`, in the order of the bill.
- **Above the bill** (tab Bill of quantities, and on the tender card): "20 items have no price." [Enter prices]. Nothing when there are none or when the bill is empty.
- **The page "Prices for this project":** a window over the page (`wide`), one row for each group: name in his language, unit, total quantity in the project, boxes Material and Labour. One choice of currency at the top (the two currencies of the project, his main currency first). A price the library already holds stands in the box in grey as a proposal and counts when he leaves it. Enter goes to the next box, the number keyboard opens on a phone. At the bottom stands the new total while he types, by the same function as the bill.
  [Save prices] saves every row with something in it: to all lines of the group that still have no price, and to the library (`saveLibRate`, one record for each item, line by line, so another device's price of another currency stays). What stays empty stays without a price. Rows are never lost by an error: what could not be saved stays typed. One Undo takes back the project's prices, not the library.
  A line that got a price on another device while the window was open keeps it; he is told "2 items have a price already. They were left as they are."
- **Library → project, asked once:** when he types a price in the Rates tab for an item that stands in the open project without a price: "3 items in this project have no price yet. Use the prices you type here for them?" [Use them] [No]. The answer holds until he leaves the project.
- **Before a paper leaves** (tender, Excel, WhatsApp bill) with lines without a price: "12 items have no price. They stand at 0 in this paper." [Enter prices] [Go on]; × ends it. Not for the purchase list and not for the request to a supplier.
- Checks that must be there: 1 item in 40 rooms is one row and 40 lines are saved in one step; own item without library; two currencies; Kurdish digits typed; the tender total after saving equals the bill; without internet everything waits and arrives; Undo; a finished project shows the line but no button.

### B2 Papers carry his name
Files: `boq/web_papers.js`, hooks in `features.js`, `features6.js` (letterhead), `tests_2a/q2_papers.js`.
- `brandName()` in the online edition: his company name, else his own name (profile), never "B.A.B.Y Engineering". `letterheadHtml` without a letterhead: his own name.
- **Before the first tender** (once for each account, `u/<id>/s/brand` gets `asked`): "Your papers carry your name." Company name, logo, address, phone. [Save] [Later]. The window he knows (`editBrand`) is used, not a second one.
- The pale mark across the paper (`.wm` inside the paper) goes away. At the end of every paper one small line: "Made with B.A.B.Y BOQ" (translated with the paper). "Confidential — not for redistribution" goes away.
- Names of files begin with the project: "Villa Erbil - Tender", "Villa Erbil - Bill of quantities". No B.A.B.Y in front. The backup keeps `app` and `kind` inside, its file name becomes "Villa Erbil - backup - 2026-12-26.json"; old files are still read.
- Excel: first row his name; the last sheet row "Made with B.A.B.Y BOQ".
- The request to a supplier: "Download as file" becomes a PDF through `PROG.paper` when a program is there.
- Checks: tender, Excel, supplier request in four languages with and without a letterhead; a search for "B.A.B.Y Engineering" in every paper gives nothing; the logo stands in the PDF of the real Windows program (`wrappers/windows/test/real.js` shows how).

---

## Builder 2: Deleted, first view, reports, words

### B3 Deleted in the last 30 days
Files: `boq/web_bin.js`, `tests_2a/q3_bin.js`.
- Account menu: "Deleted in the last 30 days", and in an open project at the end of its log card "Deleted". One list, newest first: what (room, apartment, floor, project, or what the label says), its name, the project, when, [Bring back]. Read from table `bin` (`back_at is null`), 100 at a time.
- [Bring back] → `bin_back`. A project comes back whole. Afterwards the list of projects or the open project is read again, so that totals are right. "You have 10 running projects. This one is back as finished." when `projects.state` says so. 404 → "Part of it is not there any more, so it cannot be brought back." 423 (project finished) → say it, with [Open again]. 413 (space full) → say it.
- What was undone already must not stand in the list as deleted: look at what the server does when the records exist again (`private.bin_back`, `docs_delete`) and make the list and the button true in this case.
- The questions before deleting a room, an apartment, a floor and a project end with "You can bring it back for 30 days." A project: account menu; a room: the log card of the project. Without internet the deletion waits, and the list says "1 deletion is not sent yet."
- Without internet: "This list needs the internet."
- Checks: each kind deleted and brought back, with lines and sums as before; deleted on the phone, brought back on the PC; two devices press at the same moment; 200 rooms in one step; a floor whose project was deleted afterwards.

### B4 First view, reports, words
Files: `boq/web_papers.js` is not yours; use hooks in `features.js`, `features13.js`, `features20.js`, `tests_2a/q4_first.js`.
- "Welcome, Azad" as long as he has no project, "Welcome back" afterwards.
- A project without a room: the button "+ Room by dimensions" stands first and large, right under the name of the project, with one sentence; the other ways (plan, Revit, CAD) small below it. It goes away with the first room.
- **Report a problem:** one window: what happened (text), a tick "with technical details" (on). [Send] → `report_send('problem', text, info)`, then the window says "Sent." and offers the WhatsApp button with the same text, "for a picture". Without internet: the text is kept and sent when the line is back, and the WhatsApp button works at once. No list "My reports".
- Hidden in this edition: Share, view-only link, invite, QR of a link, "Sign in to Claude", everything that leads to claude.ai. The code behind them may stay; no button, no sentence.
- Words: every sentence that speaks of tab, browser, link, reload, page address, Claude. List: `node tests_2a/pz_walk.js` names them, and `docs/words_web.txt` (made by B0). Each gets a true sentence for a program, in four languages.
- The window of the connection still names reports, attendance and inspections, which this edition does not have: "No internet, or the signal is weak. Go on working: your changes are kept on this device and are sent by themselves when the connection is back."
- `pz_walk.js` ends without a complaint in all four languages, PC and phone.

---

## Builder 3: copies and the rest of the owner's page

### B5 The daily copy on the person's own device
Files: `boq/web_copy.js`, `boq/tests/web_copy.test.js`, `tests_2a/q5_copy.js`.
- Only inside a program (`HOST`). Once a day by the server's date (`G.now.serverNow()`), when he is online, nothing waits, nothing is typed, 2 minutes after the start at the earliest; and on [Make a copy now].
- For each project of his that changed since its last copy: the backup file of today (`backupFile`'s format, made without opening the project: take its core `wholeProject` with another root), sent with `HOST.ask("copy", …)` in pieces of at most 400,000 signs. **The first piece of every file carries `first:true`** (also when it is the only one). `who` = his name, a space and the first 6 signs of his account number ("Azad 3f9a2c"), because two people can have the same name. File name: "2026-12-26 Villa.json"; two projects with the same name: " (2)" behind it, always the same project gets the same one.
- One more file: "2026-12-26 Prices and letterhead.json" (kind `own-backup`): library, consumption, own materials, watch list, templates, letterhead.
- "Changed since": found cheaply. Decide with the server's data what tells it (for example the highest `rev` of the project), measured with 60 projects; do not read every record every day.
- Old copies: after a successful day `copies list`; of a project that still exists the newest always stays; everything older than 14 days goes. A project that does not exist any more: its copies go after 14 days.
- Account menu: "Last copy on this device: today 09:10", red after 3 days. A press opens a window: where the folder is (from the answer of the program), [Make a copy now], [Bring a project back] (= Restore from backup).
- Restore from backup reads three kinds: a project (as today, a new project beside the others), the file with prices (fills only what is missing, says how much), and anything else is refused with a clear sentence.
- Signing out: "Delete the copies on this device too?" as a tick, off by default. The window of signing out is `web_gate.js`/`web_late.js`.
- Checks: 3 projects, only the changed one is written the next day; line gone in the middle; program closed in the middle; the date of the device is wrong; two accounts on one PC; a project of 5 MB; restored totals equal the old ones.

### B6 The owner's PC: locked copy of everything, and bringing back
Files: `boq/web_vault.js`, `boq/tests/web_vault.test.js`, `tests_2a/q6_vault.js`, `wrappers/release/vault.py` (makes the key; opens a copy without the app), `srv/restore.js` (one person; everything into an empty database).
- Key: RSA-OAEP 3072 with SHA-256, made once by `vault.py key DIR`. The public half is built into the page (`wrappers/keys/copy.pub.pem`, through `inside.py`). The private half is a text file "B.A.B.Y copy key.txt" that he keeps with the safe copy. In tests another key.
- File `<date>.babycopy`: text, one line for each piece, first line `{"v":1,"app":"boq","at":…,"key":<finger print of the public key>}`. Each piece: `{k: <AES-256-GCM key locked with RSA>, i: <iv>, d: <locked bytes>, t: <type>, sig: <server's sig>, id: <HMAC of company|project with a secret that is locked in the file>}`. Nothing readable but date, sizes and number of pieces. The list (`admin_copy_list`) is a piece too.
- Once a day, only on Windows, only for the owner with his code given in this sign-in: list → pieces whose `sig` changed are fetched (`admin_copy_piece`, pages by `next`), locked, written with the word `copy` (folder "All accounts", `who:"*"`, `more`); unchanged pieces are carried over from the newest file on the disk in locked form (read with `copies read`). The finished file is read back, counted and compared with the list before `admin_copy_done({accounts,records,bytes,file})`. A piece that changed while it was read (sig differs) is read once more.
- Kept: the last 14 daily files and one for each of the last 5 weeks.
- **Bring back:** he picks the copy file and the key file. The page shows people, the names of their projects and the date; [Bring back] for one project → `admin_back_put` in parts, `admin_back_project` with the name "Villa (copy of 12 Jan)". "Prices and templates" of a person the same way (`u/<person>`). An account that is gone: `admin_back_account` first, then "New password". Key and names leave the memory when the window closes.
- Scripts: `srv/restore.js one <copy> <key> <person>` and `… all <copy> <key>` write into a database given by its address; `all` refuses when it is not empty. Both tried against the test server from the newest file alone; the counts of the records must agree.
- Checks: a wrong key; a file cut in half; a changed byte; no names in the file (search for every name and every project); 12 accounts, 60 projects, 40 MB; the PC off for three days; a person removed.

### B7 The rest of the owner's page
Files: `boq/web_owner.js` (tabs Copy, Problems, Settings), `tests_2a/q7_owner.js`.
- **Copy:** "Last copy: today 09:10, 11 accounts, 48,210 records", red when older than 2 days; [Copy now]; [Bring back].
- **Problems:** what people reported (text, who, when, version, device, how often), [WhatsApp], [Done].
- **Settings:** message to everybody (empty = none; it shows how it will look), closed for maintenance (asks twice; everybody else sees his message), size of the database in MB, red from 300 MB. The WhatsApp number moves here.
- While it is closed the owner can still get in: his code can be given on the maintenance screen (found by builder "owner": after a fresh start he sees only that screen).

---

## B8 (mine): words he can rely on
Terms for the test and privacy (spec 6.9), four languages, as a page inside the app (sign-up form, account menu, foot). One page of instructions for the ten, four languages, as a picture and as text for WhatsApp. The old terms of the full app do not appear in this edition. `termsVersion` begins again at 1 for this edition.

## B9: second stop, the trial run (spec 7, point 6)
A list of steps with the owner, after all of the above is on his two devices.
