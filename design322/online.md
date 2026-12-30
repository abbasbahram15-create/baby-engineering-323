# Online version and the waiting list: NC-1, NC-2, NC-3, NC-4, C2-1

Folder `S/design322/online/`: `oq_core.js` (the list), `gate_patch.js` (sign-in part), `20261222000004_boq_web_own_address.sql` (migration text, **not run** on the live project), `mk.py`/`mkcsp.py` (make the test pages), `t_list.js`, `t_nc2.js`, `t_csp.js`, `t_xlsx.js`, `t_full.js`, `pdf_try.js` (the trials). These are tried prototypes, not finished code. Line numbers are those of `S/boq` on 22 Dec 2026.

**Result of the trials.** One list, same code in both apps. Every scenario of NC-2, NC-3, NC-4 and C2-1 came out right in the online page, with browser locks and without them; the two-tab offline case also in the full app.

---

## A. The one waiting list (serves line 5, NC-2, NC-3, NC-4, C2-1)

### A1. What is stored on the device
| Key | Content | Replaces |
|---|---|---|
| `babyQe_<uid>\|<id>` (one key per change) | `{id, by, tab, path, op, data, t, st?}` | `babyQ_<uid>` (one key with the whole list, `features13.js:10-12`) |
| `babyQx_<uid>\|<id>` (one key per refused change) | the same entry + `why` (server text), `code`, `at` | the single list `babyQx_<uid>` designed in old line 5 |
| `babyQl_<uid>` | `{tab, until}`: who is sending; only used where the browser has no locks | new |
| `babyOut` (online only) | `{uid, t}`: "this person pressed Sign out" | new |

- `by` = the person's id. `tab` = random mark of the tab. `t` = time of the change. `st:"now"` = being sent directly at this moment.
- `id` = time in ms (14 digits) + "." + counter (5 digits) + "." + tab mark. It is always larger than the largest id already in the list, so sorting by id is the order of work even if the computer's clock jumps back.
- One key per entry means two tabs cannot overwrite each other. `OQ` stays as an array (used by `features13.js` and `features20.js:43`), but it is only a picture of the storage: `oqLoad()` rebuilds it before every save and every send, and on every `storage` event.

### A2. A save (`write`, `features13.js:26-27`)
1. Rebuild the list. If something waits, or there is no signal, or the sign-in is gone, or another tab is sending the **same address** right now: add the entry and return, as today.
2. Otherwise write the entry with `st:"now"`, send it directly (15 s limit, as today), and remove it when the server has accepted it.
3. No answer: the entry simply stays, with its original place in the order. Really refused: remove it and throw, so line 6 tells the person. Sign-in gone: the entry stays, see A4.

Step 2 is what stops an old value from overtaking a newer one: tab 2 sees that an older save of the same box is still on its way and queues behind it. It also saves the change when the page is closed in the middle of a save. `st:"now"` entries are not counted on the badge until they are 20 s old; then they count as waiting.

### A3. Sending (`netFlush`, `features13.js:46-52`)
- Only one tab sends: `navigator.locks.request("babyQ_"+uid, {ifAvailable:true}, …)`. If locks are missing or throw: a lease in `babyQl_<uid>`, valid 25 s, renewed before each entry, taken, then read again after 120-300 ms; whoever's mark is there sends.
- The loop always takes the oldest entry from **storage**, sends it, removes its key, and reads the storage again. A tab never sends from a copy in its memory.
- Before every single entry it checks that the signed-in person is `uid` and that `entry.by === uid`.
- It stops at an `st:"now"` entry younger than 20 s (that save goes first).
- Only the sending tab shows the toast. Other tabs repaint the badge from the `storage` event.

### A4. How to tell the answers apart: `saveErr(e)`
It replaces the word list in `netErr` (`features13.js:14`); `netErr(e)` stays as `saveErr(e)==="net"`. `web_store.js:13 fail()` must also carry the HTTP status (`r.status`); it throws it away today.

| Answer | How it is recognised | What happens |
|---|---|---|
| **net** (no signal) | no status and a network or timeout text; `navigator.onLine` false; status 429 or 500 and above | stays, tried again by itself |
| **signin** (sign-in gone) | status **401**, `PGRST301-303`, "JWT expired", "not signed in", "session expired" | renew **once** (`refreshSession`, 10 s limit). Renewed: send the same entry again. No answer: treat as *net*. Rejected: keep everything, ask to sign in |
| **other** (another person) | stored sign-in belongs to another id; `documents_path_owner`; `owner_mismatch` | keep everything, close this tab (C) |
| **closed** (account blocked or not approved) | status 403, then the person's own `profiles` row says so | keep everything, show the existing gate page (`showWait`). My call: without this, blocked for an hour = all offline work moved to "Not saved" |
| **refused** | everything else with an answer (400, 413, 403 of an open account) | goes to "Not saved" (line 5) |

The key point: a request sent without a sign-in is answered "permission denied" with status **401**; a real refusal of a signed-in person has **403**. The words are the same, only the status differs.

The full app has no status. It uses the texts only ("unauthenticated", "not signed in", "session expired") and shows "Please sign in to Claude again, then reload this page. Your work is kept on this device." Not provable here.

### A5. The list saved by 3.2.1
At start and before each send, `oqImport()` turns each item of `babyQ_<uid>` into its own key, in the old order (id = old time + position + `old00000`), and removes the old key only after all are written. Running it twice makes the same ids, so nothing doubles. Tried: two old changes of one name, the later one won, the old key was gone.
Limit: a tab still running 3.2.1 keeps its own copy in memory and can send an entry a second time. It ends when that tab is reloaded; the "What's new" text says "Close other open tabs of the app once."

### A6. What replaces what in the old design
| Old text | Now |
|---|---|
| Line 5 "The device queue keeps its format" | **Replaced** by A1 and A5 |
| Line 5 "second list `babyQx_<uid>`"; table row "Device only" (design line 359) | **Replaced**: one key per refused entry, `babyQx_<uid>\|<id>`. Same window, same three buttons |
| Line 5 F11 "oqSave reports failure, frees copies, retries" | **Kept**, moved into `oqPut()`: on failure free `babyC_w/…` largest first (decision 6), try again; if still full the entry lives in `OQmem` in this tab, with the lasting red message and the "leave page?" warning. An `st:"now"` note that does not fit is skipped, never a reason to free copies |
| Line 5 toast, badge "{0} not saved", window section, Try again / Copy / Remove | **Kept**. "Try again" gives the entry a **new id at the end** of the list and removes the `babyQx` key |
| Decision 23 (reload after a refusal) | **Kept and widened**: the reload runs in every tab that has that project open (a `storage` event brings the new `babyQx` key), because the sending tab need not be the tab that made the change. Same waiting rules (open window, box being typed in) |
| Decision 29 (`queueOnly` mark), decision 30 (what counts, headings) | **Kept unchanged** |
| Decision 21 ("clearly no permission" = five words) and line 3 | **Kept, with one check in front**: ask `saveErr` first; only `refused` may lead to "No access" and Remove. A sign-in that ran out also says "permission denied" |
| Decision 22 (Saving… sign) | **Unchanged**. A save that is put in the list ends at once, as today |
| Line 6 `errSentence` | **Kept**, reads `saveErr`; one more sentence for *signin* |
| Line 6 "guard catch reloads after a refusal" | **Unchanged**: a direct refusal still throws |
| Line 5 test `s5_queue` | (a) and (c) look for keys starting `babyQx_<uid>\|` and `babyQe_<uid>\|` |

**Build order:** migration → `saveErr` + status in `web_store.js` → line 6 → the list with line 5, NC-2, NC-3 as **one** piece → NC-4/C2-1 gate part → line 3 → line 1. NC-1 is independent.

---

## NC-1: a prepared PDF can run as a program

**1. Cause.** `actions.js:495-498` loads pdf.js 3.11.174 and calls `getDocument({data})`. The option that lets pdf.js turn parts of a PDF into program code is on by default. This is a published fault (CVE-2024-4367, versions below 4.2.67); it was not demonstrated on this app. The online page has no content rule. `shell.html:1030` loads xlsx 0.18.5 (CVE-2023-30533 repaired in 0.19.3, CVE-2024-22363 in 0.20.2).

**What was tried** (ordinary two-page PDF, page 1 to a picture, no worker allowed)

| Version | Page 1 drawn | Program pieces built from the PDF | Size (sent) |
|---|---|---|---|
| 3.11.174 as today | lines yes, **text missing** | **22** | 1,407 KB (379 KB) |
| 3.11.174, option off | same as today | **0** | same |
| 4.2.67 | complete | 0 | 1,676 KB (483 KB) |
| 4.10.38 legacy | complete | 0 | 1,816 KB (529 KB) |
| 6.5.438 legacy | complete | 0 | 1,865 KB (551 KB) |

**New fact, found on the way:** the way the app loads 3.11.174 today (reader inside the page, without its own worker) loses the writing of some PDFs in the current Chromium: "invalid font data". The test plan's heading and "Living 5.00 x 4.00 m" were gone; one page of the Arabic guide lost its text too. A certificate PDF was drawn the same by all. 4.10.38 and 6.5.438 draw everything.

6.x only adds weight here, and versions 5.6.83 to 6.2.107 have a newer published fault (CVE-2026-16633). 4.10.38 is in neither range.

**2. Repair (recommended)**
- **Both apps:** pdf.js **4.10.38 legacy** from `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/`, fetched only when somebody opens a PDF, as today. Load `pdf.worker.min.mjs`, then `pdf.min.mjs`, each with `<script type="module" crossorigin integrity=…>`. They set `window.pdfjsWorker` and `window.pdfjsLib`, so the rest of `pdfToImage` stays as it is and no worker is needed. Tried in the online page: 1697 x 2400 picture.
- **Always** `getDocument({data, isEvalSupported:false})`.
- **Fallback:** if a module does not load (old phone, or the host refuses modules), load 3.11.174 as today, with integrity and the option off. That is the cure the advisory itself names.
- Not chosen: keeping it inside the page (1.8 MB more in a 1.6 MB file for a rarely used step); option off alone (safe, but the lost text stays).
- **Excel library, both apps:** `https://cdn.jsdelivr.net/npm/@e965/xlsx@0.20.3/dist/xlsx.full.min.js` with integrity. This machine can reach cdn.sheetjs.com. The npm copy is **byte for byte** the official file (sha256 `cc015130…3a6f41`, also equal to the file inside the official `.tgz`), and the integrity mark keeps it so. claude.ai does not allow cdn.sheetjs.com, but allows jsdelivr. 952 KB instead of 882 KB. A test workbook written by both versions had the same size and read back the same; 9 of 9 real Excel files read the same.
- **Online version only: a content rule**, as the first thing in `<head>`, made at the end of `build.py boq-web` and again after `scramble_web.js` (the marks change when the text changes):
  `default-src 'none'; script-src <sha256 of each inline script> <exact xlsx, pdf.js and three.js addresses>; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src 'self' data: blob: <project address>; connect-src <project address>; worker-src blob:; base-uri 'none'; form-action 'none'; object-src 'none'`
  No `unsafe-eval`, no `unsafe-inline` for scripts. The page has no inline click handlers, so nothing needs changing. The full app gets no rule from us: claude.ai sets its own.

Integrity marks (sha384): xlsx `EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT`; pdf.min.mjs `z/XbAtvhBXJoK+yvYimnFuTCF6/2wTCDSIFD09/HtIfwFtvDKOMdAe5Z3wOChkmW`; pdf.worker.min.mjs `vbNBYP03jHFPlgtK4qSXtazEmGfmpTWlSsfq9OiU20MroW/Q9TbaEXiM7PpeWg+6`; fallback pdf.min.js `/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e`; fallback worker `SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2`.

**3. Old projects.** Nothing stored changes. Plans already uploaded are pictures.
**4. Meets.** Nothing. Tests that intercept `xlsx.full.min.js` still match by name; the served file must be 0.20.3 and carry `access-control-allow-origin`.
**5. Proof** (`n1_pdf.js`). I did **not** build the prepared PDF that was asked for: a working attack file is not needed, and should not lie in the test folder. The proof measures the same door with an ordinary PDF:
- (a) Count calls to `Function` while the plan is drawn: today **22**, after **0**.
- (b) Online page: `new Function(...)` from the page's own timer gives `EvalError`; an added script tag does not run; a call to a foreign address is refused. Measured with the rule. Today the page has no rule, so nothing stops them (read in the code).
- (c) In normal use (sign in, open a project, PDF, Excel library, Revit reader) the rule blocks **0** things. Measured. Still to run by the builder: the 3D view, photo upload and all downloads.
- (d) The picture of `plan.pdf` contains the heading's dark pixels: 9,061 dark points at scale 1, today 7,001.
- (e) `XLSX.version` is `0.20.3`.

**6. Texts.** None.
**7. Size S-M, risk low-medium.** A forgotten address in the rule would block a feature: run the full online test set with the rule on and fail on any "Content Security Policy" console line.

---

## NC-2: work thrown away when the sign-in ran out

**1. Cause.** `netFlush` (`features13.js:49-50`) removes every change whose error is not in the network word list. A request without a sign-in is answered "permission denied", which that list calls a refusal (`:14`). `web_gate.js:14` listens only to password reset, so nobody notices the lost sign-in.

**2. Repair.** A4. What the person sees when the sign-in is really gone: his project stays open and a window comes over it: **"Please sign in again"**, "Your sign-in has run out. Your work is kept on this computer and is sent after you sign in.", his e-mail (fixed), the password box, **Sign in** and **Later**.
- After signing in the list is sent at once and he stays where he was.
- After **Later** the badge is red: "Sign in again · 1 waiting"; a tap opens the window. New work goes on being kept. The window does not come back by itself until the next page load.
- It also comes when supabase-js reports `SIGNED_OUT` and nobody pressed Sign out.
- Signing in again in one tab closes the window in the others.
- A read that fails for this reason uses the stored copy if there is one, else line 6's heading "No connection" with the sentence "Please sign in again."

**3. Old projects.** Changes already waiting are taken over (A5). Those thrown away earlier cannot be brought back.
**4. Meets.** Lines 5, 6, 3 (A6).
**5. Proof** (`n2_signin.js`, from `t_nc2.js`), room "Room 0", changed offline:

| Case | 3.2.1 | After |
|---|---|---|
| Renewal down 45 s, data address up | list 0, server "Room 0", "no permission … manager" | list 1, no message; after recovery sent by itself (44 s, the library's own pause) |
| Sign-in rejected | list 0, server "Room 0", same message | window after 0.5 s, list 1; after the password the server has the new name, list 0, project still open |
| Server says 400 "too large" | dropped (read in the code) | list 0, one entry under "Not saved" with the reason |
| Account blocked | dropped (read in the code) | list 1 and state "closed" (measured); the gate page is still to build |

**6. Texts.** "Please sign in again"; "Your sign-in has run out. Your work is kept on this computer and is sent after you sign in."; "Later"; "Sign in again"; full app: "Please sign in to Claude again, then reload this page. Your work is kept on this device." Removed: "{0} changes could not be saved (no permission). Check with your manager."
**7. Size M, risk medium.** A new server answer nobody foresaw lands in "Not saved": visible, not lost.

---

## NC-3: two tabs, work lost or an old value comes back

**1. Cause.** Every tab reads the list once at start (`features13.js:11`, `:62`), then writes its whole memory copy over the shared key (`:12`) and sends from memory (`:46-52`).
**2. Repair.** A1-A3, both apps.
**3. Old projects.** A5.
**4. Meets.** Line 5. Line 1's kept typed values live inside one tab and are not part of this list.
**5. Proof** (`n3_tabs.js`, from `t_list.js` and `t_full.js`):

| Case | 3.2.1 | After (with locks and without) |
|---|---|---|
| Offline: room A in tab 1, room B in tab 2, close both, open one | only tab 2's change online; only tab 1's in the full app (the last tab to write its list wins) | both saved, list 0 |
| Tab 2 opened while tab 1 waits; sent; "NEW" typed | after about 20 s back to "OLD" | "NEW" after 26 s |
| Six changes of one name from two tabs, both send at once | not measured | 6 requests, last value `b3`, list 0 |
| Tab 1's save hangs 17 s, tab 2 saves "newer" | not measured | "newer" stays |
| 3.2.1 list with two changes | – | later one wins, old key gone |

**6. Texts.** What's new: "Close other open tabs of the app once."
**7. Size M, risk medium.** Limits, told openly: if the server saved a change but its answer was lost, the change is sent once more (same value, same address, no double record). If **another person** changed the same field in between, that second sending overwrites him; the cure is the check against the current record, step 5.

---

## NC-4 and C2-1: sign-out and another person

**1. Cause.** `web_gate.js:141-145` reloads only its own tab. `web_store.js:29` (`merge`) sends no owner, and migration 1 (`doc_merge`, `documents_insert`) checks who owns the row but not whose address it is. `netFlush` never asks who is signed in.

**2. Repair**
- *Who is signed in:* the person's id in `babyboq-auth`, read before every request in `sbApi` and before every entry sent.
- *Closing a tab:* a tab closes when (a) `babyOut` names its person, (b) the stored sign-in or a supabase-js event shows a different id, or (c) it sees that on focus or return. It empties the page and its project data, closes windows, stops sending and shows "You are signed out" or "Another person is signed in", the number of kept changes, and **Open again**. It does not jump into the new person's projects by itself.
- `signOut()` writes `babyOut` **before** it signs out. The Sign-out window adds, when something waits: "{0} changes are not sent yet. They stay on this computer and are sent when you sign in here again."
- *Waiting work* carries `by`, sits under its owner's key and is sent only for him. Sign-out removes reading copies (`babyC_`) as today, never `babyQe_`/`babyQx_`. The sign-in page shows, when another person's work waits: "Changes from another account are waiting on this computer. They are sent when that person signs in here again." No name (my call: privacy).
- *Server* (`20261222000004_boq_web_own_address.sql`): a check on the table, `documents_path_owner`: an address under `u/` must be `u/<owner>` or below it. It holds for every way of writing. `doc_merge` gets a third value `p_owner`, and refuses when it is not the signed-in person, whatever the address is (`names/…`, `sh/…`). `web_store.js` sends `p_owner: uid`.
- Order: run the migration first; the 3.2.1 page keeps working (`p_owner` may be missing). The migration stops by itself if a wrong row exists. The owner must approve running it.

**3. Old projects.** The live table is empty, so there is nothing to convert. Full app: a tab checks `userCap.id()` before sending; if the id differs it keeps the list and closes the same way. Not provable here.
**4. Meets.** Tests `web1_adapter` and `web2_rules` (new value, new refusals); NC-2 (`SIGNED_OUT` without `babyOut` means "ran out", not "signed out").
**5. Proof** (`n4_person.js` + `n4_rules.sql`)
- Azad has two tabs and one waiting change. Sign out in tab 1: tab 2 shows "You are signed out" and no price. Today it still shows the project.
- Berivan signs in; the old tab tries to save and to send: rows of Berivan at Azad's address **0** (today 1, then 2); Azad's changes still on the device: **2**. Azad signs in: both on the server, list 0.
- Rules, run on a local PostgreSQL 16 with migration 1 and this one: own address, `names/`, `sh/`: accepted. Azad's address by `doc_merge`, insert and update: refused, all three. `p_owner` of Azad while Berivan is signed in: refused. Not signed in: refused.

**6. Texts.** "You are signed out"; "Another person is signed in"; "You signed out in another tab, so this tab was closed too."; "Another account signed in on this computer, so this tab was closed."; "{0} changes are kept on this computer. They are sent when the same person signs in here again."; "Open again"; the sign-out and sign-in sentences above. Use the singular form for 1.
**7. Size M (server part S), risk low-medium.** A box being typed in is lost when the tab closes; that is the price of closing it. Kept work is readable by somebody who opens the browser's own storage on that computer, as today.

---

## Choices for the owner
**Somebody signs out while changes are still waiting. What should happen?**
1. **Keep them on that computer and say so (recommended).** Nothing is lost; downside: they wait until he signs in on that same computer.
2. Do not allow sign-out until they are sent. Downside: with no signal he cannot leave a shared computer.
3. Ask "keep or delete". Downside: one wrong tap deletes a day's work.

## Left out on purpose
- Step 5: list in IndexedDB (room for photos), checking the current record before an old change is sent, editing an entry before sending again.
- Refreshing the screen of tab 2 when tab 1 saved something: the badge follows, the numbers follow at the next opening.
- Encrypting the waiting work on the device.
- Protection against showing the page inside a foreign page: GitHub Pages cannot send that rule, and a rule inside the page may not contain it.
- A delete by a blocked account is answered "done" though nothing was deleted: the record stays, nothing is lost.

## Not proven
- That claude.ai's host accepts module scripts with integrity marks (hence the fallback), and which text it gives when its sign-in runs out.
- How old a phone 4.10.38 legacy still runs on.
- The real server's 401 / 403 difference is taken from the local stand-in and the way PostgREST works; check once with a test account before release.
- The prototype did not include: `p_owner` in `web_store.js`, the full-phone step, the "Not saved" window, the red badge, the gate page for a blocked account, the sentences on the sign-in and sign-out windows, the pdf.js fallback, and the owner check in `sbApi`.
