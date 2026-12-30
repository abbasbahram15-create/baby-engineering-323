# How the repairs of 3.2.2 are built (read this first)

S = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad . NAME = your work copy (c, d, …). W = S/wt/NAME, a git worktree on branch r322-NAME.
The app: B.A.B.Y Engineering, one single-file web app for construction companies in the Kurdistan Region of Iraq (rooms -> bill -> price -> contract, certificates -> site, store, wages, cash book -> client page). Four languages (en, ar, ckb = Kurdish Sorani, tr), two currencies per project.

## Rules
1. Work ONLY inside W. Never write in S itself, in another work copy, in /home/user, or online. Never publish, push or start a server (the servers on 8765-8767 already run and serve all of S). Stop only programs you started.
2. **Your part of the design**: `python3 S/design322/show.py <line numbers>` prints the sections of your lines, the decisions they cite and the rulings. The design says "3.2.1"; it is now built as **3.2.2**. File:line numbers in it are from 13 Dec: the code has since got a few marker lines (//@{full …), so search by function name. Where text and code disagree, the code is the truth: decide the smallest change that keeps the design's meaning and report it as a ruling.
3. **Tests first.** For each line: write the proving test named in the design (in W/tests_mr/, unit tests in W/boq/tests/), run it on the untouched 3.2.1 page and see it FAIL for the reason written there, then write the code, then see it pass. A test that passes on 3.2.1 is wrong.
   - 3.2.1 page: http://127.0.0.1:8765/page_321x.html
   - your page: build with `S/wt.sh build NAME` -> http://127.0.0.1:8765/wt/NAME/page.html
   - run: `cd W && MR_URL=<page> node tests_mr/<test>.js`; unit tests: `node --test boq/tests/*.test.js`
   - tests that read the demo's dates: `MR_NOW=2026-12-02T10:30:00Z MR_URL=… node -r ./tests_mr/shiftdate.js tests_mr/<test>.js`
   - both pages have `window.__ev("text")`, which reads the app's own functions and data (use it to look, not to fake a click a person would make).
   - helpers: tests_mr/mr_lib.js (start({phone,locale,tz}), restore, as(user), openProject, tab, store, downloads …). Users: u_owner, u_acc, u_buy, u_eng, u_sk, u_qc, u_hse. Saved states: guide/state/*.json (s8 and s11 = the demo project). Look at a neighbour test for the style. Tests print `PASS name` or `FAIL name: why` and exit 1 on failure.
   - other helpers run browsers at the same time: wait for a condition, not for a fixed time, wherever you can.
4. After each line: unit tests, `node tests_mr/g_golden.js` (the demo bills must stay identical to 3.2.1) and the neighbour tests of the screen you touched. Then commit in W:
   `git -c user.name="B.A.B.Y Engineering" -c user.email="noreply@users.noreply.github.com" commit` with a short plain message ("Line 17: …") that ends with these two lines:
   Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
   Claude-Session: https://claude.ai/code/session_01AKRMtSrNY12c6qQovRuDfF
5. **Style**: the source is dense on purpose; write like its neighbours, no new libraries, no reformatting of lines you do not change (other builders change the same files: keep your diff small). New pure rules go to boq/rules_core.js with a unit test. A comment only where the reason is not obvious. Several functions are declared twice or wrapped later: change the live copy.
6. **Two more apps come from the same source** (`build.py boq`, `build.py boq-web`; markers //@{full … //@}, //@{boq …, //@{web …). A helper used by both must stand outside a full-only block. At the end of your work both must build, and `S/wt.sh build NAME boq baby-boq.html page_boq.html` followed by `MR_URL=http://127.0.0.1:8765/wt/NAME/page_boq.html node tests_mr/b1_cut.js` (and b3_shape.js) must still pass.
7. **New words**: every new or changed English text gets a row in boq/dict.txt (`English|Arabic|Kurdish Sorani`) and boq/dict_tr.txt (`English|Turkish`) **directly under your anchor line `== 322NAME`**, in natural language a foreman understands, with the same {0} places. No em dashes in new sentences. Right-to-left and a 390 px phone must look right on every screen you change: take a picture and look at it.
8. Do not touch: the version number, the "What's new" list, the guides. Report instead what they must say.
9. Never write a private e-mail address anywhere.

10. **The machine is small** (4 processors, several builders). Test browsers run with reduced motion (mr_lib does it by itself; do the same in contexts you open yourself). At most two browsers at a time, close every one you open, and give every command a time limit.
11. **Shared files**: other parts add to boq/rules_core.js at the same time. Put your functions under your own heading and export them with your own line `if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{...});`. Put your unit tests in a file of your own under boq/tests/.
12. **The 19 new repairs** (names like OF-1, SI-4, NC-2) are designed in design322/cert.md, money.md, site.md, online.md. **design322/RULINGS.md wins over them.** Read the part you build, the rulings of that part, and the finding of the check the ruling names (check-money.md, check-site.md): it holds the numbers. The trial scripts of the designers lie in design322/<cert|money|site|online>/ of the main folder S (read only).

13. **If your work copy already holds commits or uncommitted changes of YOUR items, somebody began before you.** On 22 Dec at 07:58 UTC a usage limit stopped six builders in the middle. Nothing is lost. Before you write anything:
   - `git log --oneline -8`, `git status --short`, `git diff` in W: that is what exists.
   - Read his notes and his last 30 steps in S/design322/handover/ : `a_waiting_list.md` (lane a, line 5 + NC-3 + NC-2 list), `b_contract.md` (lane b, OF-1 + SI-2), `c_corrections.md` (corrector of c), `d_measure.md` (lane d, lines 43 40 57), `m_wages.md` (lane m, lines 25 12, OF-10 + OF-11), `s_dates.md` (lane s, SI-6).
   - Keep what is right and finish it. Do not start again, do not throw his work away, do not write a second test for the same thing. A test he wrote that you have not seen fail on 3.2.1: run it there once.
   - Lanes a and b: he had committed his whole piece and was only missing the report. Check it (build, unit tests, his new tests, g_golden, one look at the screens), finish what is open in his notes, and report.
   - If the folder names no piece of yours, this rule does not concern you.
14. **Lane a, from line 1 (typing while saving) on.** The touch rule and the walls (lane d, lines 57, 43, 40) are finished and change the same pointer code of the plan (features27.js plBind, features30.js wlUp).
   - Builder of line 1: begin in W with `git merge --no-edit r322-d` (that branch only) and read S/design322/handover/line1_plans.md.
   - Reviewers and corrector of lane a: the merged lane d is not your subject, it has its own review. Read `git diff r322-d...r322-a` instead of `git diff repair322...r322-a`. Everything else in your task stays as it is.

15. **Reviewers and correctors:** S/design322/handover/found_by_testers.md lists faults that fresh testers have already found in the joined app and that the coordinator is correcting on r322-j. Do not repair them again and do not report them.

## Return
What was built per line, the tests with their result on 3.2.1 (failing reason) and on your build, your rulings (what, why, cost if wrong), what is not done or not provable, the "What's new" sentence per line, guide corrections, existing tests you had to change and why.
