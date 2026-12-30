# Step 1 "Repair" (release 3.2.2): design of the 19 NEW serious repairs

You are one of a few helpers. Write in plain English. The final reader of the design is a builder who will write the code with tests first.

## The app
B.A.B.Y Engineering: one single-file web app (published inside claude.ai) for a small construction company in the Kurdistan Region of Iraq:
rooms and plans -> bill of quantities -> price -> contract, variations, payment certificates -> site reports, store, workers, cash book -> client page.
Owner: Bawar Abbas, civil engineer. Languages: English, Arabic, Kurdish (Sorani), Turkish. Two currencies per project (usually IQD + USD).
S = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad
- Source: S/boq/*.js, shell.html, dict.txt (en|ar|ckb), dict_tr.txt. `S/boq/build.py` makes three apps from ONE source (full, `boq`, `boq-web`; markers //@{full //@{boq //@{web … //@}).
- Several functions are declared twice or wrapped later in the file order given in build.py. Always find the LIVE copy.
- Readable test copy of the live version 3.2.1: http://127.0.0.1:8765/page_life.html (local mock data only, nothing real).
- Run a probe from S: `MR_NOW=2026-12-02T10:30:00Z MR_URL=http://127.0.0.1:8765/page_life.html node -r ./tests_mr/shiftdate.js <your script>`.
  Helpers: S/audit33/lib.js (open, shot, IDS) and S/tests_mr/mr_lib.js. Example: S/audit34/try.js. Earlier proofs of these faults: S/audit34/check1/*.js, check2/*.js, office/, site/, newcode/.

## The faults
All details (steps, what happens, what should happen, evidence, second helper's correction): S/audit34/result.json — search the id (OF-1 …, SI-1 …, NC-1 …, C2-1).

## The older 29 repairs that are built in the same release
S/docs/2026-12-06-v321-design.md is long (300 KB). Do NOT read all of it. Read only: section 8 (lines 324-346) and the sections of the old lines named in your task
(find them with: grep -n "^#### Line" ), plus the decisions they cite in section 5 (lines 84-236). Your design must fit with them, never contradict them silently.

## The owner's fixed decisions
- "Certificates stay exactly as issued, and the next one carries the terms on."
- The bigger rebuild comes later: step 3 = one button "Client accepted" that freezes price, bill and terms, variations with lines, part-payment screen; step 4 = cost sheet, corrections with a reason, closed months; step 5 = one progress number, a whole day without signal. So here: the SMALLEST repair that makes the number right and loses nothing, stored so that the later step can build on it without a second conversion.
- Old projects must open and stay right. Nothing already issued or paid may change silently.
- Every refusal or change of behaviour is told to the person in one plain sentence. No new menus unless there is no other way.
- New text needs Arabic, Kurdish and Turkish; list the English texts, the builder translates.

## Your rules
- Read-only: do not change anything in S/boq, S/tests_mr, S/docs, the repositories, or any online service. Your own files go to S/design322/<your key>/ .
- Prove what you say: cite file:line of the live copy, and try the app where a fact is in doubt (short scripts, few of them). Do the arithmetic on the demo project's numbers.
- Never write a private e-mail address anywhere.
- Be economical: about 40 tool calls. Read parts of files (grep, sed -n), not whole files.

## What you deliver: S/design322/<your key>.md
For each fault:
1. **Cause** — live file:line, in two or three sentences.
2. **Repair** — what the person sees and what is stored (field names, where), step by step, precise enough that two builders would build the same thing. Name every screen, paper, WhatsApp text, Excel file and client copy that reads the same figure and must follow.
3. **Old projects** — what happens to records saved by 3.2.1 and earlier, and to a phone that still runs the old version.
4. **Meets** — which old line (3, 5, 6, …) or other new fault touches the same code or number, and the order to build them in.
5. **Proof** — the test: steps, the exact expected values, and why it fails on 3.2.1 today.
6. **Texts** — new or changed English sentences.
7. **Size and risk** — S / M / L, and what could go wrong.
Then: **Choices for the owner** — only real ones (he is a civil engineer; anything a sensible builder can settle you settle yourself and mark "my call"). Each with 2-3 options, the downside of each, and your recommendation first.
Then: **Left out on purpose** — what waits for steps 3-7.
Keep it tight: decisions and facts, no essays.
