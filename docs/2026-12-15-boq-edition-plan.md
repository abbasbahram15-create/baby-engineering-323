# B.A.B.Y BOQ edition — work plan (15 Dec 2026)

Design: docs/2026-12-15-boq-edition-design.md (owner's choices at its end). Log: docs/2026-12-15-boq-edition-log.md.
Git: S is a local repository; baseline commit on master, work on branch `boq-edition`, one commit per finished step, no remote.

## Mechanism (one source, two builds)
- `python3 build.py` = full app (boq/boq-takeoff.html), `python3 build.py boq` = boq/baby-boq.html.
- Whole files that belong only to hidden parts are listed in build.py (BOQ_DROP) and are left out of the BOQ build (placeholder replaced by nothing).
- Mixed files carry line markers, each alone on its line:
  `//@{full` … `//@}` = lines only in the full build; `//@{boq` … `//@}` = lines only in the BOQ build.
  In HTML/CSS the same markers are written inside a comment (`<!--@{full-->`, `/*@{full*/`, `<!--@}-->`).
  The full build drops the marker lines and the `boq` blocks, so its output stays byte for byte the 3.2.1 file.
- Rule: remove the reference to a hidden part; a stub only where unavoidable and without logic.
- `node scramble.js baby-boq.html baby-boq.pub.html baby-boq.js.map` makes the protected BOQ file.

## Tools (boq/edition/)
- map.js: acorn map of the sources (top-level names per file, who uses whom, re-assignments). xdeps.js: names a kept file takes from dropped files.
- check_refs.js: parses a built file and lists identifiers used but declared nowhere (each one would be a ReferenceError).

## Tests (written first, seen failing)
- D `tests_mr/b1_cut.js`: built BOQ file contains none of the characteristic names of hidden parts; reports sizes.
- E `tests_mr/b2_crawl.js`: every BOQ screen, window, menu as the signed-in user, en/ar/ckb/tr, desk/phone; fails on page error, dead button, English left.
- C `tests_mr/b3_shape.js`: title, version 3.2.1, tabs only from "Stays", no people/roles/permissions, no What's new.
- G `tests_mr/b4_backup.js`: backup made in BOQ opens in the full app.
- H `tests_mr/b5_signup.js`: new person signs up and creates a first project in BOQ.
- F: existing suites run against the BOQ page (MR_URL -> page_boq.html), adapted only where they must differ.
- B: full build byte-identical to boq-takeoff.v321.html / pub.v321.html, plus the whole regression (regress321.sh) on the protected full build.

## Order
1. Build mechanism (build.py, markers) + proof that the full build is unchanged.
2. Tests D, C first (fail), then cut whole files, then mixed files, iterate with check_refs.js until no dangling name.
3. Crawl E, then F, G, H.
4. Scramble BOQ, sizes, final regression, report.

## Stop rule
If the cut needs a rewrite of a large shared area, stop and report with evidence.
