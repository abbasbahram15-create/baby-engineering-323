# Rebuilding step 2A from the stored history (guide for every helper)

27 December 2026. On 27 Dec about 14:00 UTC the machine with all work on "step 2A" (B.A.B.Y BOQ test version, built 25 Dec 21:51 to 27 Dec 13:58 UTC) was replaced and its disk is gone. Safe are: release 3.2.3 (git), the design trials (S/step2), and the chat history: every command I (the lead) ran with its whole text and its printed answer, my briefs to the helpers and the helpers' final reports. NOT stored: the helpers' own steps. The goal is the state of 27 Dec 13:58 ("7e" plus Android), as exactly as the evidence allows, then what was still open.

## Places
- S = /tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad (this old path works again, it is a link). In every command use this S, exactly as the old commands did.
- S/wt/NAME = work copies (git worktrees, branch r322-NAME), made with `S/wt.sh new NAME [BASE]`. S/wt/7a is mine (the joining copy). Work only in the copy your task names; never write into another one.
- H = /tmp/claude-0/s/366196202297/scratchpad/hist : the history. `python3 $H/h.py` prints its help (files, file NAME, step N, grep REGEX, list FROM TO, notes). A step has a number; `h.py step N` gives the whole command and answer. `$H/newlines.py boq/FILE ...` lists every line of a shared file that was ever shown and is not in release 3.2.3. `$H/mine.py FROM TO` lists my own changing steps. `$H/replay.py N...` runs my old steps again word for word and compares the answers (only for steps that change files in YOUR copy; read them first; never replay a step that sends, publishes, commits into another copy or stops programs).
- R = /tmp/claude-0/s/366196202297/scratchpad/rescue : summary-1.md and summary-2.md, my long records of the lost build with many details of the final state.
- S/docs/2026-12-25-step2a-design.md (approved, binding), S/docs/2026-12-25-step2a-plan.md (tasks 1 to 14), S/docs/2026-12-26-step2a-plan-b.md (B0 to B9), S/docs/briefs/wave1.js, wave2.js, wave3.js (the old task texts of the helpers), S/step2/me/rulings2.md and rulings.md.
- Tools: PostgreSQL 17.12 in /opt/boq-pg17/bin (use BOQ_PG=/opt/boq-pg17/bin; it cannot run as root, see srv/stack.js and step2/testserver/try.sh), PostgREST 14.18 in S/step2/tools/postgrest, the real sign-in service in S/step2/testserver/gotrue/auth (v2.200.0, taken from its public image; its table files in gotrue/migrations), Chromium with Playwright (`require('playwright')`, no download), the scrambler in S/tools (link `tools` in each work copy). cdn.jsdelivr.net refuses today; the npm registry, dl.google.com, github.com releases and fonts.googleapis.com work.

## What counts as the truth, in this order
1. A text that was printed whole at the latest time, or that I wrote whole in a command (heredoc). Copy it exactly, letter by letter, by script (read it out of `$H/steps.pkl` or `prints.pkl`; do not type it again by hand).
2. My later changes in commands (python replace, sed). Apply them exactly; an `assert ... count(...)==1` that holds proves that the text before was right.
3. Later prints of parts, printed diffs (`git diff`, `git show`), `grep -n` lines, and the browser or test outputs.
4. Reports of the helpers (find them with `h.py notes` and the step numbers in your task) and the titles of the lost commits (list: `python3 $H/h.py grep "^[0-9a-f]{7} "` or in your task).
5. The design, then rulings2, rulings, plan, briefs. Where nothing was shown, write the part again from these, test first, in the style of the code around it.
Traps of the prints: a print whose first line was empty lost that line (numbers are then one too low); `cut -c1-N` cuts long lines; "[… output cut here …]" and "<persisted-output>" mean that the middle is missing; line numbers of an older print do not fit a newer state. Check every joint between two prints with a third one, then with a syntax check and with the tests.
Say in your report what is exact (from evidence) and what you wrote again.

## Rules (binding)
- Never touch the live project: its address part `ypsxbtwmnovpvrgfwmkm` may stand only in boq/web_live.txt (and be built from two halves in refusals, as srv/stack.js does). Tests run only against this computer. Remove HTTPS_PROXY and HTTP_PROXY for Electron and Chromium of a test.
- No keys, passwords or private addresses in git, in files that are given on, or in reports. Test keys are made by the test at run time. The real update key, spare key, copy key and the Android signing key are made or added later by the lead; do not make them. The owner's e-mail address must not appear anywhere.
- No publishing, no pushing, no messages, no Supabase tools, no cloud services. Do not work around a refusal of the proxy or of a tool.
- Stop only processes you started (keep their ids). The machine is shared (4 processors, 15 GB): at most 2 browsers at a time per helper, generous waits. Use free ports (port 0) as the test tools do.
- The two other editions stay byte for byte as released: `tests_2a/same.sh` must say "full same, boq same" before every commit that touches boq/. New code of the online edition stands in web_*.js files or between marks `//@{web ... //@}`, `//@{old ... //@}`, `/*w: ... :w*/`, `/*o:*/ ... /*:o*/` (see the head of boq/build.py and the plan's global rules).
- Unit tests: `cd boq && node --test tests/*.test.js`; on the files as the online edition gets them: `tests_2a/unit_web.sh`.
- Commits: only your own files, `git -c user.name="B.A.B.Y Engineering" -c user.email="noreply@users.noreply.github.com" commit -qm "..."`, plain English title that says what the person gets, then an empty line and the two lines
  Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_01AKRMtSrNY12c6qQovRuDfF
- Commit early and often. Temporary files under S/step2a/<your part>/, not in the repository.
- Kurdish (Sorani), Arabic and Turkish texts: natural, short, the same words as in dict.txt; WhatsApp = واتساپ, project = پرۆژە, server = ڕاژەکار.
