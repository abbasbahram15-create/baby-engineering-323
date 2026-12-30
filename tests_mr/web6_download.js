// Stage C: the download page (index.html of baby-boq-only) in en/ar/ckb/tr, desk and phone: all texts filled,
// right-to-left for ar/ckb, both installer links and the app link right, version line from version.json,
// no sideways scroll, no page errors; the language picked is kept for the app (localStorage bios_lang).
const { chromium } = require('playwright');
const URL = process.env.SITE || 'http://127.0.0.1:8769/baby-boq-only/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) { pass++; console.log('PASS ' + m); } else { fail++; console.log('FAIL ' + m); } };
(async () => { const b = await chromium.launch(); const seen = {};
  for (const lang of ['en', 'ar', 'ckb', 'tr']) for (const vp of [{ width: 1300, height: 900 }, { width: 390, height: 844 }]) {
    const tag = lang + (vp.width < 500 ? ' phone' : ' desk'); const c = await b.newContext({ viewport: vp }); const p = await c.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(m.text()); });
    await p.goto(URL); await p.click('.langs button[data-l=' + lang + ']'); await p.waitForFunction(() => document.getElementById('ver').textContent !== '—');
    const empty = await p.evaluate(() => [...document.querySelectorAll('[data-t]')].filter(e => !e.textContent.trim()).length);
    ok(empty === 0, tag + ' every text filled');
    const t = await p.evaluate(() => document.body.innerText); seen[lang] = seen[lang] || t;
    ok(await p.evaluate(() => document.documentElement.dir) === (lang === 'ar' || lang === 'ckb' ? 'rtl' : 'ltr'), tag + ' text direction');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ' no sideways scroll');
    ok(/releases\/latest\/download\/BABY-BOQ-Setup\.exe$/.test(await p.getAttribute('#dlWin', 'href')) && /releases\/latest\/download\/BABY-BOQ\.apk$/.test(await p.getAttribute('#dlAnd', 'href')), tag + ' installer links');
    ok(await p.evaluate(() => document.getElementById('openWeb').href) === URL + 'app/', tag + ' app link');
    ok(/3\.2\.1/.test(await p.textContent('#ver')), tag + ' version line: ' + await p.textContent('#ver'));
    ok(await p.evaluate(() => localStorage.getItem('bios_lang')) === lang, tag + ' language kept for the app');
    ok(errs.length === 0, tag + ' no page errors ' + errs.join('|'));
    await c.close(); }
  ok(new Set(Object.values(seen)).size === 4, 'four different language versions');
  console.log(fail ? 'FAIL download page ' + fail + ' failed, ' + pass + ' passed' : 'ALL PASS download page ' + pass); await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL download page: ' + e.message); process.exit(1); });
