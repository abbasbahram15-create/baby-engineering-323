# Rulings on the fourth (narrow) check — 13 Dec 2026

Run wf_b7c011be-4f1. First start: dates and paper readers finished; plan, partA, money, rooms, cross were cut by the
5-hour usage limit (reset 21:00 UTC) and restarted at 21:02 UTC with a leaner budget (effort high, about 30 tool calls).
Findings: `fourth/<reader>.jsonl`, readable copies `fourth/<reader>_show.txt` (python3 finalcheck/show.py).
Where a ruling says DESIGN it goes into `ans4/text2.txt` (S/L pairs, C4 notes) -> patch8.py; PAPER goes into mksummary3.py / ans4/paperkeys.py.

## dates reader (2 medium, 6 low; all five items done) — every finding ACCEPTED
- D0 MEDIUM dFmt and the three browser calls. TRUE (12 toLocaleDateString, 2 toLocaleTimeString, 1 toLocaleString today).
  DESIGN line 70 Fix: for English, Arabic and Turkish dFmt(date, options) calls `toLocaleString(locale, options)` when options are
  given and `toLocaleDateString(locale)` when none are given: the reader ran every option set in use and got today's text from these
  two (fourth/dates/methods.js). Proving test gains, for the English and the Arabic app: an activity-log line still reads
  'Dec 3 07:01 AM' / '3 كانون الأول 07:01 ص' and the offline-queue time still reads '07:01 AM'.
- D4 MEDIUM stored dates on papers are printed raw, year first (2026-12-03), in every language: certificate page features4.js:224,
  its WhatsApp text :209, statement rows features5.js:216, payroll paper features9.js:164-165, Excel cells. TRUE, and it is so today.
  RULING: not in 3.2.1 (not a dangerous fault; one wording for every date is 3.3). Say the truth instead:
  DESIGN line 295 + line 24 answer note + non-goals: only the date the paper is made on gets the one wording; dates typed into the app
  stay year first on papers, Excel files and several screens. PAPER: row 24, "Numbers and dates" bullet, answer 4 in the box,
  "What is not in 3.2.1".
- D5 LOW ckbDate must use the phone's local time. DESIGN Fix + unit test with TZ=Asia/Baghdad (new Date(2026,11,1) -> '12/26';
  new Date(2026,11,4,1,30) -> '4/12 01:30').
- D6 LOW WhatsApp messages are not saved files, so latinDigits does not reach them; an Arabic message with the switch on mixes digits.
  RULING: pass the text of the share window through latinDigits (waModal features4.js:164, waUrl :161; all four WhatsApp texts leave
  through it: VERIFY by grep before writing), one assertion in r4_numbers_locale. DESIGN decision 8 + section 8 item 18. PAPER: choice 4
  and the Numbers bullet say "papers, Excel files and WhatsApp messages".
- D7 LOW "the money on papers always was in 1, 2, 3" is not exact (the phone's language decided). DESIGN lines 106, 367; PAPER row 17.
  New wording: the switch never changed the money on papers.
- D8 LOW "the app writes day first everywhere" -> "the app never writes the month before the day". PAPER answers box.
- D11 LOW two places join two dates with an arrow (features2.js:317 schedule bar tip; features23.js:147): on the right-to-left page a
  number-only pair is drawn end → start. RULING: both pairs are built by one small helper that, in Kurdish, wraps the pair in
  left-to-right isolate marks (U+2066 … U+2069), so it reads start → end; both added to the re-test list; and the sentence about
  date-beside-time is narrowed (in a line that begins with a Latin name the date is drawn left of the time). DESIGN line 70 Fix + Risk + test.
- D12 LOW "nine option sets" -> seven (nine literal option objects, seven distinct sets; ckbDate must not depend on key order).
  DESIGN lines 1182, 1185, 1191, 1201 (+ decision 20 if it says nine).

## paper reader (3 medium, 6 low; all seven items done)
- P1 MEDIUM "As I said with the question…": NOT A FAULT. The option he chose in the dialog read: "Kurdish dates are written as
  3/12/2026. Nothing can be misspelled, but the date reads less naturally, and a reader can mix up the day and the month."
  (transcript line 28353). The printed paper's question did not hold it; the dialog did. DESIGN section 16 item 4: quote the option
  text so the written record shows it. PAPER: "As the option you chose said, …".
- P2 MEDIUM "For those the app stops further damage and names the rooms" is true of the third kind only, and even there the app MARKS
  the rooms (the existing not-enclosed warning mark, line 35 Fix 3), it does not name them. ACCEPTED. DESIGN line 380 bracket;
  PAPER bullet + hand-work item 7: a slanted wall and a slid window cannot be recognised by the app: people must look for them by eye.
- P3 LOW the WhatsApp bill message also gets the Rounding line (decision 18). ACCEPTED. PAPER bullet + choice 3.
- P4 LOW Undo has three limits; message and paper state two. ACCEPTED. PAPER bullet: after Undo the doors and windows still return at
  the next change of a wall on that plan. DESIGN line 119: the message states the first and the third, the owner's paper all three.
- P5 LOW the fallback's wall-line rule is untried too. ACCEPTED. PAPER "What I cannot prove yet".
- P6 LOW Kurdish month labels 12/26 (month/year) beside day/month dates; a third thing that follows from answer 4. ACCEPTED. PAPER box.
- P9 LOW the sentence "a plan with no damage is not touched" went away with the questions. ACCEPTED. PAPER box answer 3 + bullet.
- P14 LOW three design sentences still written as if questions 2 and 3 were open (lines 119, 149, 834). ACCEPTED. DESIGN.
- P16 MEDIUM the repair message is a toast: toast() leaves after 2 s (app.js:79-82, VERIFIED), the message can hold seven sentences,
  and nothing else records the repair (no logAct in the plan code, VERIFIED). ACCEPTED, new decision 36:
  (i) the repair message (decision 14) and the restored-copy message (decision 31) are shown in the app's small window with one OK
  button (openModal with a message only, as line 3's "No connection" window), and stay until closed;
  (ii) the net's two one-sentence messages (decision 14) and the centre-line message (decision 17) stay toasts but for 8 seconds
  (toast gets an optional duration; every other toast keeps 2 s) — a window in the middle of drawing walls would swallow clicks;
  (iii) each of these writes one line to the activity log through logAct (features2.js:18; shown with T(action), so the three action
  names get dictionary rows): "Plan repaired", "Doors and windows added to the bill", "Wall lengths now on centre lines", with the
  plan's name and the counts as detail (logAct cuts the detail to 180 characters).
  PAPER: answer 3 + bullet: the message stays until it is closed and the repair is written in the activity log.
  (To settle after the plan reader's findings: it reads decision 14 and these texts too.)

## plan, partA, money, rooms, cross — pending (restarted 21:02 UTC)

## partA and plan readers (finished 13 Dec 21:10 UTC) — ruled 22 Dec 2026: every finding ACCEPTED
(money, rooms and cross readers never ran; their subject is covered by the third check and by the new tests.)
- A1 decision 23: a flush is started by a timer (features13.js:52), by the signal coming back (:63) or by "Send now" (:61).
- A2 decisions 6 + 29: a site-app read that can only be answered from waiting entries (its stored copy was freed) counts as "no connection": the list on the screen is NOT replaced by the unsent rows; the No-connection notice shows. Case in s5_queue.
- A3 decision 31: the stamp clientKeyAt is DROPPED (rule 31 b is enough). Restore strips clientKey only.
- A4 decision 30: `sum` and `fxAt` join the computed fields (background writes, never listed as "Not saved").
- A5 decision 30: only the app's own publishes under sh/<key>/x/meta and the share chunks are left out of "Not saved". Records under sh/<key>/x/a/ (the client's decisions) are held, counted and listed like any other entry. Case in s5_queue.
- P1 decision 14: "Left out" = belongs to no room AND lies on its wall; an opening off its wall is counted only in "put back on their walls". Case: exactly one message, with 1.
- P2 decision 14: the repair check never runs inside reloadKeep/openProject and never while ugMute is raised. It runs after the render in which the person's own selection is back (a deferred step that reads planScope() and plEdit again).
- P3 decision 35: the openings that travel with a picked-up room are those the EDGE rule gives it on walls that move; an opening in a wall that stays, stays. Case: pick up the Hallway of the sample, door o159059 stays on w4416.
- P4 decision 17: on a floor that is already walls, only the late apartments are converted; the floor's own walls, openings, dimensions and room points are not written (byte-identical).
- P5 decision 14: the repair runs after the action that led there has ended, in its own guard = one Undo step of its own.
- P6 repair message: one more sentence when it applies: "{e} doors in walls between two rooms are now taken off the wall finish of both rooms."
