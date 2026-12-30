const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('#npName','Custom'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3');
 await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 // 1. typed tile
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300);
 console.log('first option:', T(await p.locator('#mItem option').first().textContent()), '| floor items:', await p.locator('#mItem option').count());
 await p.selectOption('#mItem','custom'); await p.waitForTimeout(200);
 await p.fill('#mCName','Kashi Karbala 45x45'); await p.fill('[data-c=w]','45'); await p.fill('[data-c=l]','45'); await p.fill('#mRate','9000'); await p.selectOption('#mCur','IQD'); await p.waitForTimeout(200);
 console.log('1 tile qty:', T(await p.textContent('#mAuto')), '\n  order:', T(await p.textContent('#mBd')), '\n  expect 12 m² +5% = 12.6 -> 63 pcs, adhesive 2.52 bags, grout 5.04 kg, IQD 113,400');
 await p.screenshot({path:'s25_custom.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 // 2. typed paint by coverage on walls
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); await p.click('.modal [data-sf=wall]'); await p.waitForTimeout(200); await p.selectOption('#mItem','custom'); await p.waitForTimeout(200);
 await p.fill('#mCName','Jotun Fenomastic'); await p.selectOption('[data-c=kind]','coat'); await p.waitForTimeout(200); await p.fill('[data-c=rate]','10'); await p.fill('[data-c=coats]','2'); await p.fill('[data-c=pack]','3.75'); await p.waitForTimeout(200);
 console.log('2 paint:', T(await p.textContent('#mAuto')), '|', T(await p.textContent('#mBd ul')), ' expect walls 35.87 m², 7.53 L -> 3 cans');
 await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 // 3. my materials reuse
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300);
 const mine=await p.locator('#mItem optgroup').first().getAttribute('label'); const v=await p.locator('#mItem option[value^="my:"]').first().getAttribute('value');
 await p.selectOption('#mItem',v); await p.waitForTimeout(200); console.log('3 group:', mine, '| name', await p.inputValue('#mCName'), 'rate', await p.inputValue('#mRate'), 'w', await p.inputValue('[data-c=w]'));
 await p.click('.modal [data-x]'); await p.waitForTimeout(200);
 // 4. new catalog item
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); await p.selectOption('#mItem','f_mosaic'); await p.waitForTimeout(200); console.log('4 mosaic order:', T(await p.textContent('#mBd ul'))); await p.click('.modal [data-x]');
 // 5. purchase list + edit
 await p.click('.tab:has-text("Purchase list")'); await p.waitForTimeout(500); console.log('5 purchase list:', T(await p.textContent('#main table tbody')).slice(0,400));
 await p.click('.tab:has-text("Building")'); await p.waitForTimeout(400);
 const ed=p.locator('tr:has-text("Kashi Karbala") [data-act=editItem], tr:has-text("Kashi Karbala") [title=Edit]').first(); if(await ed.count()){ await ed.click(); await p.waitForTimeout(300); console.log('6 edit restores:', await p.inputValue('#mCName'), await p.inputValue('[data-c=w]'), T(await p.textContent('#mBd ul'))); await p.click('.modal [data-x]'); } else console.log('6 no edit button found');
 console.log('kpis:', T(await p.textContent('.ph-kpis')));
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(400); await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); await p.selectOption('#mItem','custom'); await p.waitForTimeout(300); await p.screenshot({path:'s25_ar.png'});
 console.log('ar:', T(await p.textContent('.cu')).slice(0,200));
 console.log('errors',errs); await b.close(); })();
