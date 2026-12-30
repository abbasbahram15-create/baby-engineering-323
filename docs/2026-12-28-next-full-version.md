# Faults that also stand in the released full app (3.2.3), found while the test version was built

Repaired only in the test version (boq-web). The full app gets them with its next version, and only on the owner's word.

## Money and numbers (first)
- "Apply library rates to this project": when the library holds only the material price, the labour price of the lines becomes 0. boq/actions.js applyRates, boq/app.js libFor.
- Version comparison: the same item at two prices makes two lines, only the last one stands in the table. boq/features.js.
- Excel (BOQ by Trade, BOQ by Location): the rate currency says USD in a project in IQD and EUR. boq/actions.js exportExcel.
- The price of one unit is shown rounded (0.3448 as 0.34), so quantity × price is not the amount beside it. boq/app.js natR, actions.js r4.
- New project from a template: the exchange rate that was typed is replaced by the template's. features3.js, features2.js applyProjectTemplate.
- Import of the app's own Excel file opens on the sheet Summary and offers a nonsense total. features2.js onXlsImport.
- Template total; "$ 0.00" for an empty project in dinars.
- A template (or an apartment type) that holds prices only in a currency the project does not have: the prices are lost and nobody hears it. features2.js applyProjectTemplate, tplCur.
- "Update prices by %": a small price is rounded, twice in a row it goes wrong. features.js priceUp.
- A box that was emptied by accident (repeat of a floor, a mark-up) counts as 0 or 1 at once: the total changes and nothing is said. app.js, features6.js.

## Lost input
- Add room, floor, apartment without a name: the window closes, all typed sizes are gone. actions.js openModal.
- Sizes typed in centimetres are taken as metres without a question (repaired in the test version: rooms, doors, windows, "Add material"; web_size.js).

## Two devices, screens, keyboard
- A list that was asked for before a change went out and arrives after it undoes the change on the screen (seen: an area, and the total IQD 4,935,949 instead of 7,953,277 until the project is opened again). By reading the code also in the full app; features13.js colW get, oq_core.js pendCol (repair: commit 9fa73da).
- Import of the app's own Excel file loses the waste (the total comes back too low); the request to a supplier leaves out concrete without a word; the currency window works out a third currency from an old rate; the button "Import Excel BOQ" cannot be reached with the keyboard.
- newsLook (an open page hears late of other devices); a new name of a room, floor or apartment does not reach another open page; "My projects" pressed while a project is being opened or while something is saved.
- After a window is opened with Enter, Tab walks the page behind it; Enter does nothing in the material window; a typed version name mixes with the suggested one.
- The search of the price library knows only English names.
- At 130 % letters some buttons make the page wider than the phone.
- The repair of a room that stands on no floor is refused by the server for somebody who may only look, and the refusal is caught nowhere (a red line in the console, nothing on the screen).
