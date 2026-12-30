# Repair of the 20 findings "saving and answers" (design, work copy S/wt/7a-sto, branch r322-7a-sto)

Findings with proofs: S/step2a/read-store/REPORT.md. Web build only: `full` and `boq` stay byte-identical (tests_2a/same.sh).
Rules of the answers: design 6.3. State: A done (commit 1debfa3), the rest see the list at the end.

A. Server (DONE): is_live (2 minutes), `was` in the answer, a missing field is never "later", place_gone (404 "NOT_FOUND: its place was deleted"), docs_delete takes the children, bin_back into a deleted place refuses. Tests srv/ts_same.js.

B. One choke point for changes of floors/units/rooms/lineItems (features13.js docW, update): compare with what this page showed (lastSeen + what waits); equal fields are left out, an empty patch is not sent.
   opts -> lines; openings -> every entry has an id (from the plan "w_"+wl, typed: oqId()) and goes as lines; plan with walls -> deep lines for plan.wl and plan.op.
   The caller takes the joined value from the answer {now} into memory.
C. Derived figures are never asked, dropped when later: room of shape rect: floorAreaM2, wallPerimeterM; line: total, and quantity when qtyMode is auto. After a split the room is measured again.
D. oq_core.js: entry for a deletion of several paths ({op:"delete", path, paths, step, label}); "later" fields of all rounds collected (10); direct + "later" -> the list handles it (9); direct typed > 60 s ago -> keep;
   refused while online -> everything he typed goes under "Not saved", only a deletion is just said (6); told() takes retyped fields out of older questions and refused entries (7); retry(yes) sends the values he saw, asks again when another value stands there by now (7);
   followers of a refused new project get its reason without being sent (11); env.wrote(o) gives the entry's id to the Undo step (13).
E. web_store.js: only an answer with a number counts (8); hook saved(path, rev, was); delMany(paths, {step,label,at,live}).
F. rules_core.js saveErr (web): refused only with our own codes, everything else with a status waits (8).
G. Deleting in the page: inside delStep the deletions are collected and go out as ONE entry; Undo: still waiting -> taken out of the list; sent -> bin_back(step), without a line -> made again, parents first.
H. Undo without internet: steps whose entries all still wait are simply taken out; after "Use this one" the replaced value is the old value of the Undo step.
I. News: the revision this page knows of the project record; own save with another `was` -> news. Kept totals compared on opening.
J. Window: per asked field both values, each with "Use this one"; entries grouped by project + reason; more names.
K. updateRoom puts old values back when refused (14); S.hear ignores answers after a long sleep (18); totals of a project from a template (19); currency check only for changes with an amount (17); untrue sentences (16); password chosen, answer lost (15, gate helper).
