B.A.B.Y Engineering — readable source (PRIVATE: do not share)
==============================================================

The app published on claude.ai is scrambled so it can't easily be copied.
This package is the readable master copy. Keep it private and safe:
any future change to the app must be made here, then rebuilt and scrambled.
Do not edit the published (scrambled) page: it can't be changed by hand.

What is in here
---------------
  shell.html               page layout and all styles
  app.js, actions.js,
  features*.js             the app's code
  mreq_core.js             the material-request rules (version 30): request status, what is
                           owed to each supplier, payments to the oldest invoices first,
                           WhatsApp links, invoice photos made into one PDF
  plan_core.js             the plan geometry (version 3.1): room outlines, which walls rooms
                           share (each wall once), single/double walls between apartments,
                           the empty space for a hall, dimensions, the 3D wall pieces
  walls_core.js            the walls (version 3.2, walls lead like Revit): joints, rooms as the
                           spaces between walls, moving walls and rooms, drawing, wall kinds and
                           lengths for the bill, joined outlines for the plan and 3D, fitting
                           imported walls to Revit's rooms
  ifc_core.js              the IFC reader (version 3.2, Import from Revit): levels, rooms, walls,
                           doors and windows from a Revit IFC export (IFC 2x3 or IFC4)
  i18n.js                  the translation engine
  dict.txt                 translations: English | Arabic | Kurdish (Sorani)
  dict_tr.txt              translations: English | Turkish
  catalog*.js              material catalogue
  qrlib.js                 QR code library (MIT licence, Kazuhiko Arase)
  (3D view)                three.js r128 (MIT licence) is loaded from cdnjs when the 3D view
                           is first opened; it is not part of this package
  build.py                 joins everything into boq-takeoff.html (readable)
  scramble.js              makes boq-takeoff.pub.html (scrambled) from it: moves every text into
                           one encrypted block, then renames and compacts the code
  package.json             exact versions of the scrambling tools (javascript-obfuscator, acorn)
  boq-takeoff.html         the readable app as built today
  app.js.map               private key that turns error positions in the
                           scrambled app back into readable code (for fixing
                           errors reported in the admin panel). Never publish it.

How to rebuild (needs Python 3 and Node.js)
-------------------------------------------
  1. npm install                       (once; installs the scrambler)
  2. python3 build.py                  -> boq-takeoff.html  (readable, for testing)
  3. node scramble.js boq-takeoff.html boq-takeoff.pub.html app.js.map
                                       -> boq-takeoff.pub.html (this is what gets published)
  The same source always gives the same scrambled file (fixed seed).

Tests (needs Node.js 18 or newer)
---------------------------------
  node --test                          (in this folder) runs every file in tests/: 66 tests
    tests/mreq_core.test.js            18  material requests
    tests/plan_core.test.js            12  the 3.1 plan
    tests/walls_core.test.js           18  walls: joints, rooms from walls, moves, kinds, totals
    tests/walls_join.test.js            7  joined wall outlines, temporary dimensions
    tests/walls_fit.test.js             5  fitting imported walls to Revit's rooms
    tests/ifc_core.test.js              6  the IFC reader: 5 on tests/fixtures/mini.ifc, and 1 that
                                           reads Revit's sample house when it is beside this
                                           folder in ../ifc_sample_in/ (skipped otherwise)
  tests/pdf_check.py checks an invoice PDF (needs Python 3 with pypdf); tests/make_fixtures.py
  remakes the two small test photos in tests/fixtures (needs Pillow).

When you ask Claude to change the app in a new conversation, upload this
package first and say: "this is the readable source of my app; edit it,
rebuild, scramble, and publish boq-takeoff.pub.html to my app's link".

App link: https://claude.ai/artifact/LdQ6JzTF1SZ7ACy39EHCrY
© 2026 Bawar Abbas — B.A.B.Y Engineering. All rights reserved.
