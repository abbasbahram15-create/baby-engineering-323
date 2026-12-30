# To do when joining the parts of 3.2.2
1. Every place that uses the Excel library must wait for it: `await xlsxLib()` (lane p made this for 7 places; lanes b, m, s may have changed or added some). Search for `XLSX.` after joining.
2. tests_mr/s4_refused.js, part "en": it presses Details more than 12 s after the message on a slow machine, then the message is gone. Refuse again just before pressing.
3. newtests.sh builds the other editions first (page_boq.html, the online page through tests_mr/web_open.py), otherwise n1_pdf and s4_web_answers fail for that reason alone.
4. "What's new" must also name: the app opens even when the address of the Excel library gives no answer. DONE 22 Dec (in the line about speed).
5. Toasts: lane d centred the dark toast, lane a the red message: look at both, also right-to-left. DONE 22 Dec: both in the middle in English and Kurdish, computer and phone; the red one stood on a dark one of two lines on a phone: repaired, test f_found ONLY=boxes.
6. three.js: integrity mark sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu (FOUND 7).
7. Daily summary: rCur (FOUND 10).
8. Run again on a quiet machine: w6_import, b2_crawl in four languages, the full regression.
9. New texts must exist in all four languages: run the four-language crawl and look for English left over.

## Small findings of the reviewers (MINORS.md, made by minors.py)
- Done in j: 3 (Home tiles), 5 (rates used), 6 (month names after turning), 7 (plMakeRoom; the image reader stays as the builder decided: the type there is Claude's, so the mark is useful).
- Open, wait for c's corrector: 1 (order office before bedroom). Wait for m's line 25: 2 (payroll Total of old weeks with half dinars) and 4 (week text on payroll papers reads from the end in Kurdish/Arabic).
- XLSX check on j at 53773d5: every live use waits for xlsxLib().
- FOUND 17 done (number heading, unit of the area). WhatsApp bill: "Tender price per m²" instead of "Cost / m²" done.
10. After every join: `node undef.js page_321x.html wt/j/page.html`, and on page_boq.html and page_web.html of the copy; `python3 joints.py > joints.txt` and read the functions that several repairs changed.
11. Tests that ask the old waiting list by name (OQ.filter, babyQ_) must ask the new one (OQ.all, OQ.waiting).
12. FOUND 20 (Excel headings of the certificate) after lane b is finished.
13. After lane d's corrections are joined, small findings 8, 9, 10 of MINORS.md (found by d's reviewer) are mine, tests first: 9 first (Duplicate room in a walled plan: the copy's door and window leave the bill at the next wall move without a word; 3.2.1 too), then 8 (the message about rooms in one space comes again after Undo), 10 (counts in wlN through nf, so that ١٢٣ is used everywhere).
    DONE 22 Dec (978f03b, test w_g14_copy.js, 4 parts, fails on the version before). MINORS 1 to 10 are all closed: 2 and 4 checked on j with check322/mine/oldpay.js (old wages of 194,687.5: rows, total, paper, WhatsApp and cash book agree; the week is written left to right).
14. Release step = `python3 release322.py wt/j` (version 32.2, What's new in four languages, t9d_version); before it `python3 harmony.py wt/j/boq/dict.txt write`; the guides page = `python3 docs/guide322/page.py` after make.sh and the three sheets.

15. **Line 1 with OF-6 and OF-1 (found while trying the join, 22 Dec 15:40):** what is typed during an action now waits and is carried out afterwards. Two cases where that would store something wrong: a rate or price typed while the project changes its currencies (1320 dinars became 1320 dollars for a euro), and a percentage or penalty typed while a certificate is being issued (written into the issued paper). Repaired on the trial branch `trial322` (wt/x, commits f37ec3d and the next; also as design322/handover/joint_typed_late.patch): actions.js `keptAt()` (place + currencies), `certDraft(el)`; features31.js compares keptAt(); test tests_mr/j1_typed_late.js (reading running before issue), all failing before. After the final join of a and m: `git cherry-pick` both commits on r322-j, run the test. The overlaps of a and m with j are solved and remembered (rerere): b2_crawl.js and r5_ckb_dates.js keep j's side, actions.js keeps both (CONV_ACTS + the new guard).
