const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/summary.html');
  await p.pdf({ path: __dirname + '/BABY-3.2.1-design-for-approval.pdf', format: 'A4', printBackground: true });
  const n = await p.evaluate(() => document.querySelectorAll('tr').length);
  console.log('rows', n);
  await b.close();
})();
