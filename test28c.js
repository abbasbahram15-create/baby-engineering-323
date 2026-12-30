const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html'; const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1000); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Manager Kawa','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Villa Ankawa'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Hall'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','20000'); await p.selectOption('#mCur','IQD'); await p.fill('#mLab','5000'); await p.selectOption('#mLabCur','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('tabs:', T(await p.textContent('nav.tabs')));
 // certificate 50% issued and paid
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(800); await p.click('[data-act=newCert]'); await p.waitForTimeout(400);
 const pin=p.locator('input[data-chg=certPct]').first(); await pin.fill('50'); await pin.press('Tab'); await p.waitForTimeout(400);
 await p.click('[data-act=issueCert]'); await p.waitForTimeout(400); if(await p.locator('.modal [data-ok]').count()){ await p.click('.modal [data-ok]'); await p.waitForTimeout(600); }
 await p.click('[data-act=certPaid]'); await p.waitForTimeout(300); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 // cash book
 await p.click('.tab:has-text("Cash book")'); await p.waitForTimeout(1200);
 console.log('1 cash hero:', T(await p.textContent('.cash-hero')));
 await p.click('[data-act=addReceipt]'); await p.fill('.modal [data-f="2"]','300000'); await p.selectOption('.modal [data-f="3"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 await p.click('[data-act=addExpense]'); await p.selectOption('.modal [data-f="0"]','Transport'); await p.fill('.modal [data-f="1"]','Truck for rubble'); await p.fill('.modal [data-f="2"]','40000'); await p.selectOption('.modal [data-f="3"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('2 after advance+expense:', T(await p.textContent('.cash-hero')).slice(0,260));
 console.log('  rows:', await p.locator('.cash-tbl tbody tr').count(), '|', T(await p.locator('.cash-tbl tbody tr').first().textContent()));
 // workers & payroll
 await p.click('[data-act=cashView][data-v=pay]'); await p.waitForTimeout(300);
 for(const [n,w] of [['Hama Rashid','25000'],['Saman Ali','30000']]){ await p.click('[data-act=editWorker]'); await p.fill('.modal [data-f="0"]',n); await p.fill('.modal [data-f="3"]',w); await p.selectOption('.modal [data-f="4"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500); }
 const cells=p.locator('tr:has-text("Hama Rashid") [data-act=attMark]');
 await cells.nth(0).click(); await p.waitForTimeout(300); await cells.nth(1).click(); await p.waitForTimeout(300); await cells.nth(2).click(); await p.waitForTimeout(300); await p.locator('tr:has-text("Hama Rashid") [data-act=attMark]').nth(2).click(); await p.waitForTimeout(300);
 await p.locator('tr:has-text("Saman Ali") [data-act=attMark]').nth(0).click(); await p.waitForTimeout(300);
 console.log('3 attendance Hama:', T(await p.locator('.att-tbl tr:has-text("Hama Rashid")').textContent()), ' expect P P ½ = 2.5');
 await p.locator('tr:has-text("Hama Rashid") [data-act=giveAdvance]').click(); await p.fill('.modal [data-f="0"]','20000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 await p.locator('.pay-tbl tr:has-text("Saman Ali") [data-chg=payOt]').fill('2'); await p.locator('.pay-tbl tr:has-text("Saman Ali") [data-chg=payOt]').press('Tab'); await p.waitForTimeout(300);
 console.log('4 payroll:', T(await p.textContent('.pay-tbl tbody')), '\n  expect Hama 2.5d gross 62,500 - 20,000 = 42,500; Saman 1d + 2h OT(5,625) = 35,625');
 await p.click('[data-act=payAll]'); await p.waitForTimeout(300); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('  after pay:', T(await p.textContent('.pay-tbl tfoot')), '| paid chips', await p.locator('.pay-tbl .chip.ok').count());
 await p.screenshot({path:'s28_pay.png',fullPage:true});
 await p.click('[data-act=cashView][data-v=book]'); await p.waitForTimeout(400); console.log('5 cash after wages:', T(await p.textContent('.cash-hero')).slice(0,200));
 console.log('  where money went:', T(await p.locator('.card').filter({hasText:'Where the money went'}).textContent()).slice(0,200));
 await p.screenshot({path:'s28_cash.png',fullPage:true});
 // documents
 await p.click('.tab:has-text("Documents")'); await p.waitForTimeout(400);
 fs.writeFileSync('t28_plan.pdf','%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF');
 await p.setInputFiles('input[data-chg=docUpload]',['t28_plan.pdf','s22_menu.png']); await p.waitForTimeout(400); console.log('6 upload modal:', T(await p.textContent('.modal h3')));
 await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); console.log('  docs:', await p.locator('.doc-c').count(), '|', T(await p.locator('.doc-c').first().textContent()).slice(0,120));
 await p.setInputFiles('.doc-c:has-text("t28_plan.pdf") input[data-chg=docVer]','t28_plan.pdf'); await p.waitForTimeout(1200); console.log('  after new version:', T(await p.locator('.doc-c:has-text("t28_plan.pdf")').textContent()).slice(0,140));
 await p.screenshot({path:'s28_docs.png',fullPage:true});
 // site + engineer
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(400); await p.click('[data-act=startSite]'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(500);
 const addP=async(name,un,job)=>{ await p.click('.tab:has-text("Team")'); await p.waitForTimeout(700); await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 const e1=await addP('Ali Hassan','eng.ali','engineer'); const code=e1.c, siteLink=e1.link; await p.waitForTimeout(3200);
 await as('u_eng','#'+siteLink.split('#')[1]); await signup('Ali Hassan','ali.h'); await p.fill('#jnUser','eng.ali'); await p.fill('#jnCode',code); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(1800);
 console.log('7 engineer tabs:', T(await p.textContent('.seg')));
 await p.click('[data-act=wkTab][data-v=att]'); await p.waitForTimeout(300); console.log('  attendance:', T(await p.textContent('.wk-att')).slice(0,160), '| prices?', /25,000|IQD/.test(await p.textContent('#main')));
 await p.locator('.wa-r:has-text("Saman Ali") [data-s=p]').click(); await p.waitForTimeout(500); console.log('  marked:', T(await p.textContent('.hint')));
 await p.click('[data-act=wkTab][data-v=docs]'); await p.waitForTimeout(300); console.log('  drawings:', T(await p.textContent('#main .wk')).slice(-160));
 await p.screenshot({path:'s28_eng.png',fullPage:true});
 // manager sees engineer's attendance + dashboard overview
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2500); await p.click('.tab:has-text("Cash book")'); await p.waitForTimeout(1200); await p.click('[data-act=cashView][data-v=pay]'); await p.waitForTimeout(300);
 const today=new Date().toISOString().slice(0,10); console.log('8 Saman today from engineer:', T(await p.locator('.att-tbl tr:has-text("Saman Ali")').textContent()));
 await p.waitForTimeout(2500); await p.click('[data-act=home]'); await p.waitForTimeout(1000);
 console.log('9 overview:', T(await p.textContent('.co')).slice(0,600));
 await p.screenshot({path:'s28_dash.png',fullPage:true});
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(400); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(300); console.log('10 phone sw', await p.evaluate(()=>document.documentElement.scrollWidth)); await p.screenshot({path:'s28_phone.png',fullPage:true});
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
