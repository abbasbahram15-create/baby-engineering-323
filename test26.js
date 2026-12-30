const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 // converter
 await p.click('#convBtn'); await p.waitForTimeout(300); await p.fill('#ucVal','100'); await p.waitForTimeout(150);
 console.log('1 100 cm =', T(await p.textContent('.uc-grid')));
 await p.click('[data-uc=area]'); await p.waitForTimeout(150); await p.selectOption('#ucFrom','dunam'); await p.fill('#ucVal','1'); await p.waitForTimeout(150); console.log('  1 dunam =', T(await p.textContent('.uc-grid')).slice(0,120));
 await p.click('[data-uc=pipe]'); await p.waitForTimeout(150); console.log('  pipe row 1":', T(await p.locator('.uc-pipe tbody tr').nth(2).textContent())); await p.screenshot({path:'s26_conv.png'}); await p.click('.modal [data-ok]');
 // project with 2 apartments with bathroom+kitchen (template fills WC etc.)
 await p.click('[data-act=newProject]'); await p.fill('#npName','Plumb'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.screenshot({path:'s26_dbg.png'}); console.log('dbg', T(await p.textContent('#main')).slice(0,300), await p.locator('.modal').count());
 for(const nm of ['Bathroom','Kitchen']){ await p.locator('text=Type A').first().click(); await p.waitForTimeout(400); await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]',nm); await p.fill('.modal [data-f="2"]','3'); await p.fill('.modal [data-f="3"]','2.5'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); }
 const sels=await p.locator('[data-act=select]').evaluateAll(els=>els.map(e=>e.dataset.type)); console.log('  tree types', sels.join(','));
 await p.locator('text=Type A').first().click(); await p.waitForTimeout(500);
 const pb=p.locator('[data-act=plumb]').first(); console.log('2 plumb buttons:', await p.locator('[data-act=plumb]').count());
 if(await pb.count()){ await pb.click(); await p.waitForTimeout(400);
  const vals=await p.locator('[data-pc]').evaluateAll(els=>els.slice(0,8).map(e=>e.dataset.pc+'='+e.value).join(' ')); console.log('  fixtures:', vals);
  console.log('  out:', T(await p.textContent('#plOut')).slice(0,700)); await p.screenshot({path:'s26_plumb.png'});
  await p.click('.modal [data-ok]'); await p.waitForTimeout(2000); console.log('  bill rows with PPR:', await p.locator('tr:has-text("PPR")').count()); }
 await p.click('.tab:has-text("Purchase list")'); await p.waitForTimeout(500); console.log('3 purchase has PPR 20 lengths:', /PPR pipe 20 mm \(hot \/ cold\) 4 m length/.test(await p.textContent('#main')));
 // calculator
 await p.click('#calcBtn'); await p.waitForTimeout(400);
 for(const k of ['sin','3','0',')','+','√','1','6','=']) await p.click(`.ck[data-ck="${k}"]`);
 console.log('4 calc sin(30)+√16 =', await p.inputValue('#calcIn'));
 await p.fill('#calcIn','2.5*1.2+15%'); await p.waitForTimeout(100); console.log('  preview:', await p.textContent('#calcRes')); await p.press('#calcIn','Enter'); console.log('  enter ->', await p.inputValue('#calcIn'), '| hist', T(await p.textContent('#calcHist')));
 await p.fill('#calcIn','5/0'); await p.press('#calcIn','Enter'); console.log('  5/0:', await p.textContent('#calcRes'));
 await p.keyboard.press('Control+z'); await p.waitForTimeout(300); console.log('  ctrl+z in calc did not undo project:', await p.locator('.modal').count()===0);
 await p.screenshot({path:'s26_calc.png'});
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(400); await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(300);
 const bb=await p.locator('#calcPanel').boundingBox(); console.log('5 phone calc box', Math.round(bb.x), Math.round(bb.x+bb.width), Math.round(bb.y+bb.height), 'sw', await p.evaluate(()=>document.documentElement.scrollWidth)); await p.screenshot({path:'s26_phone.png'});
 console.log('errors',errs); await b.close(); })();
