const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('#npName','Calc'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Store'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','2');
 await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','1000'); await p.fill('#mLab','0'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500); // porcelain 10 m2 +8% = 10.8 m2 -> 10,800
 await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(300);
 for(const [k,v] of [['contPct','5'],['ohPct','10'],['profitPct','15']]){ await p.fill(`input[data-k=${k}]`,v); await p.press(`input[data-k=${k}]`,'Tab'); await p.waitForTimeout(250); }
 console.log('tender:', (await p.locator('.tg-row b').allTextContents()).join(' | '), ' expected 10,800 | 540 | 1,134 | 1,871 | 14,345');
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(400); await p.click('[data-act=newCert]'); await p.waitForTimeout(300);
 const pin=p.locator('input[data-chg=certPct]').first(); await pin.fill('50'); await pin.press('Tab'); await p.waitForTimeout(300);
 console.log('cert:', (await p.locator('.cert-sum b').allTextContents()).join(' | '), ' expected gross 7,172 ret 359 net 6,814 due 6,814');
 console.log('errors',errs); await b.close(); })();
