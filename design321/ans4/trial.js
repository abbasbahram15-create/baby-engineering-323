// Trial for the owner's answer 4 (numbers only for Kurdish dates): does the page translator leave number-only dates alone,
// and in which order are they drawn on a right-to-left page? Read-only: nothing in the app is changed.
const { chromium } = require('playwright');
const SAMPLES = ['3/12', '3/12/2026', '3/12 07:01', '28/11', '12/26', '28/11 – 4/12/2026', '07:01'];
(async () => {
  const b = await chromium.launch();
  const out = {};
  for (const nums of ['0', '1']) {
    for (const lang of ['ckb', 'ar']) {
      const ctx = await b.newContext({ locale: 'en-US' });
      await ctx.addInitScript(([l, n]) => { try { localStorage.setItem('bios_lang', l); localStorage.setItem('bios_nums', n); } catch (e) {} }, [lang, nums]);
      const p = await ctx.newPage();
      await p.goto('http://127.0.0.1:8765/page_audit.html');
      await p.waitForTimeout(1500);
      const r = await p.evaluate(async (samples) => {
        const res = { dir: document.documentElement.getAttribute('dir'), lang: document.documentElement.getAttribute('lang'), rows: [] };
        const host = document.createElement('div'); host.id = 'ans4host'; host.style.cssText = 'position:fixed;top:0;left:0;right:0;background:#fff;z-index:99999;font:16px sans-serif';
        document.body.appendChild(host);
        for (const s of samples) {
          const el = document.createElement('p'); el.textContent = s; host.appendChild(el);
          const lab = document.createElement('p'); lab.textContent = 'Updated ' + s; host.appendChild(lab);
        }
        await new Promise(r => setTimeout(r, 400));
        const ps = [...host.querySelectorAll('p')];
        for (let i = 0; i < ps.length; i += 2) {
          const el = ps[i]; const tn = el.firstChild; const txt = tn.nodeValue;
          // visual order: x position of every character
          const pos = [];
          for (let k = 0; k < txt.length; k++) { const rg = document.createRange(); rg.setStart(tn, k); rg.setEnd(tn, k + 1); const rc = rg.getBoundingClientRect(); pos.push([txt[k], Math.round(rc.left * 10) / 10]); }
          const visual = pos.filter(x => x[0] !== ' ').sort((a, b) => a[1] - b[1]).map(x => x[0]).join('');
          res.rows.push({ src: samples[i / 2], shown: txt, leftToRight: visual, inSentence: ps[i + 1].textContent });
        }
        return res;
      }, SAMPLES);
      out[lang + ' nums=' + nums] = r;
      await ctx.close();
    }
  }
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
