const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('#npName','Calc'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Hall'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.click('#calcBtn'); await p.waitForTimeout(400); console.log('tabs:', T(await p.textContent('.calc-tabs')));
 await p.fill('#calcIn','5 m to in'); await p.waitForTimeout(100); console.log('1 preview:', T(await p.textContent('#calcRes')));
 await p.press('#calcIn','Enter'); console.log('  =', await p.inputValue('#calcIn'));
 await p.fill('#calcIn',''); for(const u of ['4']) await p.click(`.ck[data-ck="${u}"]`); await p.click('.calc-units [data-u=m]'); await p.click('.ck[data-ck="×"]'); await p.click('.ck[data-ck="3"]'); await p.click('.calc-units [data-u=m]'); await p.click('.calc-units [data-u=to]'); await p.fill('#calcIn',(await p.inputValue('#calcIn'))+'ft²');
 console.log('2 typed via unit keys:', await p.inputValue('#calcIn'), '|', T(await p.textContent('#calcRes'))); await p.press('#calcIn','Enter');
 await p.fill('#calcIn','5 m + 2 kg'); await p.waitForTimeout(100); console.log('3 mixed units:', T(await p.textContent('#calcRes')));
 // memory
 await p.fill('#calcIn','12 m²'); await p.click('[data-mm="m+"]'); await p.fill('#calcIn','8 m²'); await p.click('[data-mm="m+"]'); await p.fill('#calcIn',''); await p.click('[data-mm=mr]'); console.log('4 memory recall:', await p.inputValue('#calcIn'), '| badge', await p.isVisible('#calcMem'));
 await p.press('#calcIn','Enter');
 // history
 await p.click('[data-tab=hist]'); await p.waitForTimeout(200); console.log('5 history count:', await p.locator('.ch-i').count(), '| first:', T(await p.locator('.ch-i').first().textContent()).slice(0,60));
 await p.locator('[data-hn]').first().click(); await p.fill('.ch-in','Hall floor'); await p.press('.ch-in','Enter'); await p.waitForTimeout(100);
 await p.fill('#calcHq','hall'); await p.waitForTimeout(100); console.log('  search "hall":', await p.locator('.ch-i').count(), T(await p.locator('.ch-i').first().textContent()).slice(0,50));
 await p.fill('#calcHq',''); await p.screenshot({path:'s27_hist.png'});
 // formulas
 await p.click('[data-tab=fx]'); await p.click('[data-fx=conc]'); await p.waitForTimeout(100); console.log('6 concrete 5x4x15cm:', T(await p.textContent('#calcFxR')));
 await p.click('[data-fx=stairs]'); console.log('  stairs 320/16:', T(await p.textContent('#calcFxR'))); await p.screenshot({path:'s27_fx.png'});
 // → field into the material modal quantity
 await p.click('[data-k=min]'); await p.waitForTimeout(200); await p.click('[data-act=addMaterial]'); await p.waitForTimeout(400); await p.check('#mManual'); await p.waitForTimeout(100); await p.click('#mQty');
 await p.click('.modal .modal-calc'); await p.waitForTimeout(200); await p.click('[data-tab=calc]'); await p.fill('#calcIn','5 m × 4 m + 10%'); await p.waitForTimeout(100); console.log('7 calc over modal:', T(await p.textContent('#calcRes')));
 await p.click('[data-mm=field]'); await p.waitForTimeout(300); console.log('  material qty now:', await p.inputValue('#mQty'), '| modal still open:', await p.locator('.modal').count());
 await p.screenshot({path:'s27_field.png'});
 await p.click('.modal [data-x]');
 // persistence
 await p.reload(); await p.waitForTimeout(1500); await p.click('#calcBtn'); await p.waitForTimeout(300); await p.click('[data-tab=hist]'); console.log('8 after reload history:', await p.locator('.ch-i').count(), 'labelled:', await p.locator('.ch-l').count());
 await p.click('[data-k=clear]'); await p.click('[data-k=clear]'); console.log('  after clear:', await p.locator('.ch-i').count());
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(400); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(300); await p.click('[data-tab=calc]');
 const bb=await p.locator('#calcPanel').boundingBox(); console.log('9 phone box', Math.round(bb.x), Math.round(bb.x+bb.width), Math.round(bb.y), Math.round(bb.y+bb.height), 'sw', await p.evaluate(()=>document.documentElement.scrollWidth)); await p.screenshot({path:'s27_phone.png'});
 console.log('errors',errs); await b.close(); })();
