const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await p.fill('#suName','Kawa Owner'); await p.fill('#suUser','kawa.pm'); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 const newProj=async(name,a,b,fx)=>{ await p.click('[data-act=newProject]'); await p.waitForTimeout(300); await p.fill('#npName',name); if(a){ await p.selectOption('#npCur',a); await p.waitForTimeout(100); await p.selectOption('#npCur2',b); await p.waitForTimeout(100); }
   const lab=await p.textContent('#npFxL'), def=await p.inputValue('#npFx'); if(fx) await p.fill('#npFx',fx); await p.click('.modal [data-ok]'); await p.waitForTimeout(900); return lab+' default '+def; };
 const addRoom=async(name,w,l)=>{ if(!await p.locator('[data-act=addRoom]').count()){ const sel=p.locator('[data-act=select]'); for(let i=0;i<await sel.count();i++){ await sel.nth(i).click(); await p.waitForTimeout(300); if(await p.locator('[data-act=addRoom]').count()) break; } } await p.locator('[data-act=addRoom]').first().click(); await p.fill('.modal [data-f="0"]',name); await p.fill('.modal [data-f="2"]',w); await p.fill('.modal [data-f="3"]',l); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800); };
 const addMat=async(rate,slot)=>{ await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); const opts=await p.locator('#mCur option').allTextContents(); await p.fill('#mRate',String(rate)); await p.selectOption('#mCur',slot); await p.click('.modal [data-ok]'); await p.waitForTimeout(900); return opts.join('/'); };
 // 1 EUR + GBP
 await p.click('[data-act=newProject]'); await p.waitForTimeout(300); console.log('1 form currencies:', T(await p.textContent('.np-cur')).slice(0,260)); await p.screenshot({path:'s34_form.png'}); await p.locator('.modal [data-x]').first().click(); await p.waitForTimeout(300);
 console.log('  EUR/GBP:', await newProj('London Office','EUR','GBP','1.17'));
 console.log('  header:', T(await p.textContent('.proj-head, .ph-grid, header ~ main .card').catch(()=>'')).slice(0,10), '| pCur opts:', (await p.locator('#pCur option').allTextContents()).join('/'), '| fx label:', T(await p.locator('#pFx').locator('xpath=..').textContent()));
 await addRoom('Office 1','5','4'); console.log('  mat currency options:', await addMat(25,'IQD')); await addMat(10,'USD');
 console.log('  tender kpi:', T(await p.textContent('.kpi')).slice(0,80));
 await p.click('.tab[data-tab="boq"]'); await p.waitForTimeout(700); console.log('  boq total:', T(await p.textContent('#main')).match(/(€|£)[^A-Za-z]{2,40}/g)?.slice(0,4));
 await p.click('.tab[data-tab="cash"]'); await p.waitForTimeout(1200); await p.click('[data-act=addReceipt]').catch(()=>{}); await p.waitForTimeout(300);
 if(await p.locator('.modal').count()){ console.log('  receipt fields:', T(await p.textContent('.modal')).match(/Exchange rate that day[^A-Z]*/)?.[0], '| cur opts', (await p.locator('.modal select[data-f]').nth(2).locator('option').allTextContents().catch(()=>[])).join('/')); await p.fill('.modal [data-f="2"]','5000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800); }
 console.log('  cash hero:', T(await p.textContent('.cash-hero').catch(()=>'-')).slice(0,140));
 await p.screenshot({path:'s34_eur.png',fullPage:true});
 // 2 TRY + USD
 await p.click('[data-act=home]'); await p.waitForTimeout(800); console.log('2 TRY/USD:', await newProj('Istanbul Villa','TRY','USD','42.5')); await addRoom('Salon','6','5'); await addMat(900,'IQD'); await addMat(12,'USD');
 console.log('  tender kpi:', T(await p.textContent('.kpi')).slice(0,80));
 // 3 default IQD + USD
 await p.click('[data-act=home]'); await p.waitForTimeout(800); console.log('3 default:', await newProj('Erbil Tower')); await addRoom('Hall','5','4'); await addMat(20000,'IQD');
 console.log('  tender kpi:', T(await p.textContent('.kpi')).slice(0,60));
 // library rate in EUR should not leak into the IQD project
 await p.click('[data-act=home]'); await p.waitForTimeout(1200);
 console.log('4 cards:', (await p.locator('.proj-card .pc-total').allTextContents()).map(T).join(' | '));
 // open each project once so the overview has its figures
 for(const n of ['London Office','Istanbul Villa','Erbil Tower']){ await p.click(`.proj-card:has-text("${n}")`); await p.waitForTimeout(1800); await p.click('[data-act=home]'); await p.waitForTimeout(1200); }
 console.log('5 overview:', T(await p.textContent('.co-k').catch(()=>'-')).slice(0,300));
 console.log('  overview rows:', (await p.locator('.co-tbl tbody tr').allTextContents()).map(x=>T(x).slice(0,80)).join(' || '));
 await p.screenshot({path:'s34_overview.png',fullPage:true});
 await p.click('[data-act=dailySum]'); await p.waitForTimeout(2000); console.log('6 daily ok:', (await p.locator('.ds-p').count())); await p.click('.modal [data-ok]');
 // RTL + phone check of the new project form
 await p.selectOption('#langSel','ar'); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(400); await p.click('[data-act=newProject]'); await p.waitForTimeout(400); await p.screenshot({path:'s34_form_ar.png'}); console.log('7 ar form:', T(await p.textContent('.np-cur')).slice(0,200), '| sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
