# Found by the testers of the last check (part A), being corrected by the coordinator on branch r322-j
Reviewers and correctors of the lanes: leave these alone, they are not your work and would be repaired twice.

1. OF-10: after "Close his account" without settling, the worker keeps a Pay button in the week he worked and "Pay all" pays him (features9.js payRow/payAll).
2. Tender paper in Kurdish: the headings Quantity and Amount are both the word بڕ.
3. Lines "amount @ rate = amount": the rate is shown rounded (1,328 instead of 1,327.5).
4. Line 1 with OF-6 / OF-1: a value typed while the currencies change or while a certificate is being issued (see joint_typed_late.patch).

(22 Dec 17:45 UTC: 1 to 4 are repaired. These too, all on r322-j:)
5. SI-4: "Expand repeats" made every copy start at 0 %; a copy now keeps what the site did (placeCopies in rules_core.js, field cp).
6. Leaving a project too early (Home, another project, a closed page): the figures on Home, the client's page, the copy for the phones and the view-only copy were not sent, or got another project's lines (sendLater, sendWaiting in actions.js).
7. The amounts of a certificate lay over their names on a phone (shell.html .cert-sum).
8. Line 6: six more buttons that did not say when a save was refused (item window, price history, minutes, "My reports", account, rooms from a drawing).
9. Places were stored in the sender's language (placeEn, placeOf in features3.js; requests, defects, safety, questions, photos).
10. Line 35: an apartment from a template could not be edited as walls; a template keeps its walls now (features2.js saveTemplate, walls_core.js wcTidyOutline). In a copied apartment the doors stay with their rooms (wlOwnerOf).
11. Line 57: a chosen wall could not be dragged at its middle with a finger (features27.js plBind: byFinger, slideOn).
12. Line 35 and walls in the bill: a duplicated apartment lay exactly on its original on the floor plan and the floor's walls counted 0 (features27.js plPlaces, plInstSaved; test w_g17_places.js).
