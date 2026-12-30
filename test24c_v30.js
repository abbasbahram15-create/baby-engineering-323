const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1000); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Manager Kawa','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Store Test'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(400); await p.click('[data-act=startSite]'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(500);
 console.log('seg:', T(await p.textContent('.sc-seg')));
 const addP=async(name,un,job)=>{ await p.click('.tab:has-text("Team")'); await p.waitForTimeout(700); await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 const e1=await addP('Ali Hassan','eng.ali','engineer'), s1=await addP('Rebin Store','store.rebin','storekeeper'); const engCode=e1.c, skCode=s1.c, siteLink=e1.link;
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(900);
 // purchase -> store
 await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(300);
 await p.click('[data-act=addPurchase]'); const mat0=await p.locator('.modal [data-f="0"] option').first().textContent(); const k0=await p.locator('.modal [data-f="0"]').inputValue();
 await p.fill('.modal [data-f="3"]','40'); await p.fill('.modal [data-f="4"]','3500'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 // v30: what the buyer bought is on its way until it is received into the store
 await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(800); await p.locator('#main .mr-arr [data-act=mrReceive]').first().click(); await p.waitForTimeout(400); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(800);
 console.log('1 purchased', mat0, k0, '| store strip:', T(await p.textContent('.sum-strip')));
 console.log('  store row:', T(await p.locator('.st-tbl tbody tr').filter({hasText:mat0.split(' (')[0]}).first().textContent()));
 await p.waitForTimeout(3000);
 // ENGINEER requests
 await as('u_eng','#'+siteLink.split('#')[1]); await signup('Ali Hassan','ali.h'); await p.fill('#jnUser','eng.ali'); await p.fill('#jnCode',engCode); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(1800);
 console.log('2 worker tabs:', T(await p.textContent('.seg')));
 await p.click('[data-act=wkTab][data-v=store]'); await p.waitForTimeout(400);
 await p.click('[data-act=stReq]'); await p.selectOption('#sfK',k0); await p.fill('#sfQ','30'); await p.waitForTimeout(200); console.log('3 avail (30):', T(await p.textContent('#sfAv')));
 await p.selectOption('#sfLoc',{index:1}); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.click('[data-act=stReq]'); const other=await p.locator('#sfK option').nth(1).getAttribute('value'); await p.selectOption('#sfK',other); await p.fill('#sfQ','25'); await p.waitForTimeout(200); console.log('  avail other (25):', T(await p.textContent('#sfAv'))); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 console.log('4 my requests:', T(await p.locator('.card').first().textContent()).slice(0,300));
 await p.screenshot({path:'s24_eng.png',fullPage:true});
 // STOREKEEPER hands out
 await as('u_sk','#'+siteLink.split('#')[1]); await signup('Rebin','rebin.s'); await p.fill('#jnUser','store.rebin'); await p.fill('#jnCode',skCode); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(1800);
 await p.click('[data-act=wkTab][data-v=store]'); await p.waitForTimeout(400);
 console.log('5 sk open requests:', T(await p.locator('.card').first().textContent()).slice(0,300));
 await p.locator('[data-act=stOut][data-req]').first().click(); await p.waitForTimeout(300); console.log('  hand-out prefill qty', await p.inputValue('#sfQ'), 'to', await p.inputValue('#sfTo')); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('6 after hand-out strip:', T(await p.textContent('.sum-strip')), '| row', T(await p.locator('.st-tbl tbody tr').filter({hasText:mat0.split(' (')[0]}).first().textContent()));
 await p.screenshot({path:'s24_sk.png',fullPage:true});
 // MANAGER: store, alerts
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2500); await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(1200); await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(500);
 console.log('7 mgr store:', T(await p.textContent('.sum-strip')), '| to buy:', T(await p.textContent('.st-buy').catch(()=>'-')).slice(0,200));
 console.log('  bell', await p.textContent('#bellBtn .bell-n')); await p.click('#bellBtn'); await p.waitForTimeout(400); console.log('  alerts:', T(await p.textContent('#alMenu')).slice(0,400)); await p.keyboard.press('Escape');
 await p.screenshot({path:'s24_store.png',fullPage:true});
 // quotes
 await p.click('.tab:has-text("Purchase list")'); await p.waitForTimeout(700);
 for(const [sup,pr] of [['Erbil Cement Co.','4200'],['Sulaimani Supply','3900']]){ await p.click('[data-act=addQuote]'); await p.fill('.modal [data-f="3"]',sup); await p.fill('.modal [data-f="4"]',pr); await p.click('.modal [data-ok]'); await p.waitForTimeout(500); }
 console.log('8 quotes:', T(await p.textContent('.qt')));
 await p.locator('.qt-r.best [data-act=useQuote]').click(); await p.waitForTimeout(600); console.log('  after use:', T(await p.textContent('.qt-r.best')));
 await p.screenshot({path:'s24_quotes.png',fullPage:true});
 // subcontractor
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(800); await p.click('[data-act=scView][data-v=cost]'); await p.waitForTimeout(300); const before=T(await p.textContent('.sc-kpis'));
 await p.click('[data-act=scView][data-v=subs]'); await p.waitForTimeout(300);
 await p.click('[data-act=editSub]'); await p.fill('.modal [data-f="0"]','Hawre Tiling'); await p.fill('.modal [data-f="3"]','1000000'); await p.selectOption('.modal [data-f="4"]','IQD'); await p.fill('.modal [data-f="5"]','5'); await p.fill('.modal [data-f="7"]','40'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('9 sub row:', T(await p.locator('.sub-tbl tbody tr').first().textContent()), ' expect earned 400,000 due 380,000');
 await p.click('[data-act=subPay]'); await p.fill('.modal [data-f="0"]','100000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('  after pay:', T(await p.locator('.sub-tbl tbody tr').first().textContent()), ' expect due 280,000');
 await p.click('[data-act=subStmt]'); await p.waitForTimeout(300);
 // equipment
 await p.click('[data-act=scView][data-v=equip]'); await p.waitForTimeout(300);
 await p.click('[data-act=editEquip]'); await p.fill('.modal [data-f="0"]','JCB excavator'); await p.fill('.modal [data-f="2"]','50000'); await p.selectOption('.modal [data-f="3"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 await p.click('[data-act=logEquip]'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','20'); await p.fill('.modal [data-f="4"]','1000'); await p.selectOption('.modal [data-f="5"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('10 equip:', T(await p.textContent('.eq-c')), ' expect cost IQD 220,000');
 await p.screenshot({path:'s24_equip.png',fullPage:true});
 await p.click('[data-act=scView][data-v=cost]'); await p.waitForTimeout(400); console.log('11 hero before:', before, '\n   after:', T(await p.textContent('.sc-kpis')), ' expect +100,000 labour, +220,000 equipment');
 // client portal + VO
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(800);
 await p.click('[data-act=newVO]'); await p.fill('.modal [data-f="0"]','Extra guard room'); await p.fill('.modal [data-f="2"]','2500'); await p.selectOption('.modal [data-f="3"]','USD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=clientMake]'); await p.waitForTimeout(1200); const cLink=await p.inputValue('#clientLinkIn'); console.log('12 client link', cLink.split('#')[1], '| qr/wa buttons', await p.locator('.cl-card .copy-row .sq').count());
 const snap=await p.evaluate(()=>{ const k=Object.keys(window.__store).find(k=>/^sh\/.*\/x\/meta$/.test(k)&&window.__store[k].kind==='client'); return JSON.stringify(window.__store[k]); });
 console.log('  snapshot has prices?', /unitCost|labourRate|lineItems|matPrices/.test(snap), 'size', snap.length);
 await as('u_cli','#'+cLink.split('#')[1]); await signup('Mr. Karwan Client','karwan'); await p.waitForTimeout(800);
 console.log('13 client view:', T(await p.textContent('#main')).slice(0,400));
 await p.screenshot({path:'s24_client.png',fullPage:true});
 await p.click('[data-act=clDecide][data-v=approved]'); await p.fill('.modal [data-f="0"]','OK go ahead'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 console.log('  after approve:', T(await p.locator('.cl-row').first().textContent()));
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2500); console.log('14 owner bell', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 await p.click('#bellBtn'); await p.waitForTimeout(500); console.log('  alerts:', T(await p.textContent('#alMenu')).slice(0,500)); await p.keyboard.press('Escape');
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(1200); console.log('  decisions:', T(await p.textContent('.cl-dec')));
 await p.click('[data-act=clientApply]'); await p.waitForTimeout(600); console.log('  VO status now:', T(await p.locator('table tbody tr').filter({hasText:'Extra guard room'}).first().textContent()));
 // Arabic + phone on worker store
 await as('u_eng'); await p.setViewportSize({width:390,height:820}); await p.selectOption('#langSel','ar'); await p.click('.proj-card'); await p.waitForTimeout(1500); await p.click('[data-act=wkTab][data-v=store]'); await p.waitForTimeout(400);
 console.log('15 ar phone sw', await p.evaluate(()=>document.documentElement.scrollWidth), T(await p.textContent('#main')).slice(0,200)); await p.screenshot({path:'s24_ar_phone.png',fullPage:true});
 console.log('errors',errs); await b.close(); })();
