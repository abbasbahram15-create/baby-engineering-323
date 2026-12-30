# Check of site.md and online.md

My scripts: `S/design322/check_site/oq.js` (runs the real `online/oq_core.js` with a fake storage and clock), `rep.js` (the ordering rule of site.md SI-6 D, written out as designed), `run/` (copy of the trials) and `run/jpx.js` (scanned PDF). S = the scratchpad. Nothing in the designs, the app or online was changed.

## Blockers

**O1. A weak signal on an iPhone is taken for a refusal (online A4).** Safari's text for a lost request is "Load failed". `saveErr` (`oq_core.js:25`) knows "failed to", "fetch", "network"; not this. supabase-js returns status 0, and the code treats 0 as "no status". Run: `{status:0,"TypeError: Load failed"}` -> `refused`; `AbortError` -> `refused`; 408 -> `refused`. A direct save then: error thrown, 0 in the list, 0 under "Not saved". Safari's wording is from my knowledge, not from an iPhone here.
Fix: status carried and equal to 0, or 408 = *net*, whatever the words; without a status add `load failed|abort|cancel`. Unit rows for the words of Safari, Chrome and Firefox.

**O2. A computer clock that was ahead stops all sending (online A2, A3).** "Younger than 20 s" is `Date.now()-o.t<=20000`; a time in the future is always "younger". Run: page dies during a save with the clock one year ahead, clock corrected, new page: five sends over 5 hours, the change made offline afterwards never left. The stuck entry is not on the badge. The lease without browser locks (`until`) does the same: nothing sent a day later.
Fix: use the age only when it is between 0 and 20 s, otherwise the entry is dead; ignore a lease whose `until` is more than 25 s away.

**O3. Full storage plus one refused entry blocks everything behind it (online A2, A6).** `oqRefuse` writes the second, larger copy before it removes the first. When that write fails the loop stops, and the same entry is first again next time. Run: 4 sends, "bad" and "good" both still waiting, nothing under "Not saved", no message.
Fix: remove the waiting key first, then write the refused one; if that still fails keep it in memory with the red message, and go on with the next entry.

**S1. One small pour turns the whole project to "Mixed on site" (site SI-1, Old projects, first point).** The automatic step runs whenever `concMix` is missing, and a new project never writes it. Engineer asks 0.5 m3 mixed on site: store moves now hold "Cement (50 kg bag) for C30/37" (4 bags) and no ready-mix. At the next office opening the app writes `concMix:"site"`: the order list goes from 28.84 m3 ready-mix to 231 bags. Read from the design against `features23.js:63`; not built, so not run.
Fix: do the check once, note it (`P.concChk=322`) also when it writes nothing, and ignore moves with `job.conc` and reports with `conc`. New projects get the note at creation.

**S2. After a small pour the next window and the next report start with the wrong way (site SI-1 E and F).** "Later, the way last used is pressed": after 0.5 m3 on site the window for the remaining 28.34 m3 starts at "Mixed on site" with 227 bags ticked. The daily report also starts at the way of the newest request, so 100 % on the slab suggests 231 bags as used instead of 28.84 m3, and the store counts what the report says (`features5.js:22-30`). A report also holds only one way, so a day with a truck and a small mix cannot be told.
Fix: always start with the project's way. In the report show the lines of every way asked for at this place and trade; fill the suggestion only for the project's way, and show the other with 0.

**S3. An office computer with a wrong clock spoils all reports for good (site SI-6 D).** The office writes `seenAt:Date.now()` on each report "more than 1 day after the office's clock". An office PC at 2020-01-01 (empty battery) writes 2020 on every report. `repAt` takes the smallest time, so after the clock is right all stay on day 2020-01-01. Run: 3 of 3 marked; winner 60 % instead of 95 %.
Fix: never write `seenAt` when the office clock is before 2026-11-01 or earlier than the newest time already in the project (`P.updatedAt`, two or more reports); ignore a stored `seenAt` before 2026-11-01.

**S4. A phone clock that is ahead still blocks later reports (site SI-6 D) - the original fault, not repaired.** `seenAt` is the day the office looked, not the day of sending.
- Phone a year ahead, 50 % on 1 Dec; right reports 70 % (2 Dec) and 95 % (3 Dec); office opens 4 Dec: winner **50 %**, also a week later.
- Phone 20 hours ahead (under the 1-day limit, so never marked): 50 % beats the 95 % sent 7 hours later, also 5 days later.
Fix: a report whose `createdAt` was ahead of the reader's clock by more than 10 minutes gets a mark (`clk:1`) and never beats a report with a good time at the same place and trade. Its card says "The clock of this phone was wrong. Check this report." The mark needs S3's guard.

## Medium

**O4. A scanned plan comes out empty under the new page rule (online NC-1).** pdf.js 4.10.38 reads JPEG 2000 pictures, common in scanned plans, with WebAssembly. The rule has no `'wasm-unsafe-eval'`. Run with a one-page scan: 3.11.174 today 38,282 dark points; 4.10.38 without a rule 38,282; with the rule **0**, only a console warning. The fallback does not start, because the file did load. The same can happen inside claude.ai, whose rule we do not know.
Fix: add `'wasm-unsafe-eval'` to `script-src` (it allows WebAssembly only, `new Function` stays refused) and add a scan to the proof. In the full app, test `new WebAssembly.Module` once; if refused use 3.11.174 with the option off.

**O5. An open 3.2.1 tab can bring old values back again and again (online A5).** The old tab writes its whole memory list back at each change; the new tab takes all of it over again. Run: "OLD" taken over, "NEW" typed and saved, one more change in the old tab -> server "OLD". So it is more than "sent a second time". The id uses the position in the list, which moves, so "twice makes the same ids" fails too.
Fix: keep a small list of entries already taken over (time + address + short sum of the data) and skip them. Keep the "close other tabs" sentence.

**S5. A phone a day behind is locked out (site SI-6 B).** His newest possible date is yesterday; today is refused with "This date has not come yet", which is not true. His reports lose to those of the others (run: 50 % wins over his 95 %). The clock sentence appears only before 2026-11-01.
Fix: if the site copy's `updatedAt` or any loaded report is more than 10 minutes later than the phone's clock, show the clock sentence instead.

**S6. The one-time message can say something untrue (site SI-4 and SI-6, Old projects).** It appears when the % moved by a point since the stored figure. Ordinary reports sent since the last office opening do that too. A project without repeats going from 40 to 45 would read "A report with a wrong date no longer blocks the later ones".
Fix: calculate the old rule and the new rule on the same reports; show the apartments sentence only if the weights changed the figure, the date sentence only if the order changed it.

**S7. Nobody tells the engineer how to report two equal apartments (site SI-4).** The formula reads one report as "all copies stand at this %". Apartment A finished, B not begun: he enters 100 and the client reads both as done. The form (`features3.js:271-283`) says nothing.
Fix: one line under a repeated place: "This place stands for {0} equal ones. Enter the average of all of them." (100 and 0 = 50.) The real cure stays in step 5.

**O6. Background copies can fill the list (online A1).** Each offline edit queues the whole site copy again (42 to 56 KB in the demo, `features3.js:158`), so about 100 edits fill a 5 MB storage and real work then lives in memory only. Old fault, but one key per entry makes the cure small.
Fix: when a `set` is added to `w/<key>/x/c<n>`, `w/<key>/x/meta` or `sh/...`, remove an older waiting `set` of the same address (not one being sent).

**S8. A withdrawal or correction made without signal can change an approved report unseen (site SI-6 E).** The design calls this right ("shows as not approved again"), but the progress changes at once and only the list shows it. A withdrawal takes the approved figures out completely.
Fix: one bell line for the approver, "A report was changed after you approved it", while `apprAt` is set and `apprRev` differs from `rev`.

## Low

- **S9.** "Concrete C30/37: 28.84 m3 in the bill": the bill says 28; 28.84 is with 3 % waste. Say "28.84 m3 needed, with waste".
- **S10.** Asked volume is worked out from cement bags. An engineer who unticks cement (it is in the store) is offered the same concrete again. Use `job.conc[].vol` when present, scaled if the approver changed the quantity; bags only for old requests.
- **O7.** A timed-out save is not cancelled, so a very late old request can land after a newer one. Say so under Limits, or cancel it with supabase-js `abortSignal`.
- **O8.** The rule text must also name the two 3.11.174 fallback addresses on cdnjs; `mkcsp.py` does not, so the fallback has never been tried.

## Checked and right
- SI-1: 230.72 bags / 12.978 / 24.514 / 28.84 / 2,884 kg (my run). 2 m3 = 16 / 0.9 / 1.7; 0.5 m3 = 4 bags / 0.23 / 0.43; 231 bags = 28.875 m3. "Fine sand" is used only by concrete; mortar uses "Sand".
- SI-4: 6,311,200 / 22,586,060 = 27.94 %; / 38,860,916 = 16.24 %; work done 10,858,868 today. The five other places with the same missing repeats are right. The order "SI-4, then 13, then 26" fits section 8.
- SI-6: cause and lines right; a wrong *date* with a right clock is repaired by rule D.
- About 25 cited lines looked up in site.md and online.md: right.
- PDF: 22 program pieces today, 0 after; 15,235 dark points (text lost) against 19,838; no worker asked for. All five integrity marks equal; the jsdelivr files fetched again today: same marks, `access-control-allow-origin: *`.
- Excel: npm file = official file (sha256 cc015130...3a6f41), fetched from both addresses; 9 of 9 files read the same.
- Page rule in normal use: 0 blocked; `new Function`, foreign script and foreign address refused.
- List trials repeated: two tabs, "NEW" stays after 26 s, 6 requests with last value b3, 17 s hang, 3.2.1 list, both NC-2 cases. My run of `t_list.js` was cut off by my own time limit before its last part.
- The table check and `doc_merge` with `p_owner` read right; I did not run them on PostgreSQL.
- Fits lines 1, 3, 5, 6: every old sentence that changes is named in A6.

## Choices for the owner
1. **Concrete, normal way**: really his. Ready-mix as default is right, but only together with S1 and S2; without them one small pour overturns his answer.
2. **How long may a report be corrected**: really his. "Until approved" is right. Tell him that approval is new work for the project manager, and that offline changes can still arrive later (S8).
3. **Sign-out with waiting changes**: hardly a question. Option 1 is the only one that loses nothing and traps nobody. Make it "my call" and tell him.
4. **Should be told, not asked**: progress in running projects drops, and the client sees it (28 to 16 % in the villa). He may want to speak to clients first.
