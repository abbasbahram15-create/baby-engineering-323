# The last stretch of 3.2.2, in order (S = this folder)
Do one step after the other; tick with the time. Nothing goes live before the owner says so.

A. Join (after every finished builder or corrector X):
 1. `python3 report.py <agent>` read his report; `./join.sh X`; conflicts: keep both sides, look into JOIN.md.
 2. `./wt.sh build j` ; `cd wt/j && node --test boq/tests/*.test.js` ; `node undef.js page_321x.html wt/j/page.html` (4 known names only) ; `python3 dupes.py` ; `python3 joints.py > joints.txt`.
 3. `python3 design322/collect.py` ; `python3 design322/minors.py` ; new points -> FOUND.md.
 4. the tests of the joined part on j or on the frozen copy jt (`git -C wt/jt merge --ff-only r322-j`, three editions, `./some.sh jt …`).

B. When all 48 are joined and corrected:
 1. dead code out: mMul, voTotals (if still unused), dbg_*.js and p_shot*/shots_t* only when no test needs them (leave when in doubt).
 2. `python3 harmony.py wt/j/boq/dict.txt` and `… dict_tr.txt` (look), then `write` both ; `python3 check322/mine/words.py wt/j/boq/dict.txt wt/j/boq/dict_tr.txt` ; then si1_concrete (it holds the old spelling).
 3. new English texts without a translation: `node newtexts.js page_321x.html wt/j/page.html`.
 4. JOIN.md points 2, 3, 4, 6 to 9 ; every XLSX use waits for xlsxLib().
 5. docs/sheet322/whatsnew.py against design322/COLLECTED.md, line by line ; then ONCE `python3 release322.py wt/j`.
 6. First half (46 repairs, 5 testers, on the frozen copy jt): started 22 Dec 15:19, run wf_cb5be2ea-986, scripts of the trials in check322/a_*. Second half on the finished page: `Workflow({scriptPath: design322/final-check.js})` (6 agents) ; read its answers, join the corrections.
C. Full test run:
 1. repair322 := `git merge r322-j` in S (branch repair322) ; build ; `python3 mkpage.py boq/boq-takeoff.html page.html` ; `./regress321.sh r322a` (about 44 min on a free machine) ; reference reg_summary_full0.txt: only test13, test24c, test23 fail there.
 2. `./par.sh j 3` = every test of tests_mr side by side (3 at a time; EXT=_pub for the protected pages) or `./newtests.sh j` one by one (every new test) ; BOQ app `./runboqF.sh r322boq` with page_boq.html ; online: web1_adapter web5_pub (READ_URL, PUB_URL) web6_download n1_web n2_signin n4_person s4_web_answers ; tests_mr/web_rules_local.sh. NOT web2_rules, web3_flow, web4_langs: they use the real online project and test accounts (only with the owner's OK).
 3. crawls: t8_crawl and b2_crawl in four languages.
 4. `./pub.sh j` (three protected files) ; the same runs on the protected pages (s1_portal_xss, t9d_version, n1_pdf, b1 to b5, web5 first).
 5. on a quiet machine: w6_import, w_rev05_import, b3_shape ; speed on the PROTECTED pages of 3.2.1 and 3.2.2 (check322/mine/big.js FL=5, page made with mkpage.py without "open"): the word "ten times" in OWNER.md stands on the readable pages only until then.
D. Papers:
 1. docs/guide322/edits.py: the waiting sentences to 'ready' after comparing every label with the finished app ; `python3 docs/guide322/apply.py wt/j/boq/dict.txt` ; `python3 docs/guide322/names.py` ; `docs/guide322/make.sh wt/j/boq/dict.txt` (15 min) ; look at every changed page.
 2. sheets: `DICT=wt/j/boq/dict.txt python3 docs/sheet322/build_sheet.py en|ar|ckb` ; `node docs/sheet322/fit.js` ; two pages each.
 3. `python3 docs/guide322/page.py` (last) ; look at it on a phone and a computer.
 4. list of the new Kurdish and Arabic texts for the owner (optional for him).
E. Safe copy as zip (private): source, tests, docs, installers, signing key ; send it.
F. The owner: short report, what he should know (list in the project summary), then his word. Live = Artifact of the full app with boq/boq-takeoff.pub.html ; then the guides page ; then the BOQ page (app/index.html + version.json) waits for step 2.
