const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('#npName','Mixed'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Store'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','2');
 await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','10'); await p.selectOption('#mCur','USD'); await p.fill('#mLab','5000'); await p.selectOption('#mLabCur','IQD');
 await p.waitForTimeout(200); console.log('modal amount:', (await p.textContent('#mBd .amt')).replace(/\s+/g,' '), '  expect $108 + IQD 50,000');
 await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 console.log('header kpis:', (await p.textContent('.ph-kpis')).replace(/\s+/g,' '));
 await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(300);
 for(const [k,v] of [['contPct','5'],['ohPct','10'],['profitPct','15']]){ await p.fill(`input[data-k=${k}]`,v); await p.press(`input[data-k=${k}]`,'Tab'); await p.waitForTimeout(250); }
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(600);
 console.log('ar sum:', (await p.textContent('.sum-strip')).replace(/\s+/g,' '));
 console.log('ar tender:', (await p.locator('.tg-row b').allTextContents()).slice(-1).join(''));
 await p.screenshot({path:'s18_ar.png'});
 console.log('errors',errs); await b.close(); })();
