const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html'; const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1100); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 const tabs=async()=>T(await p.textContent('nav.tabs')).replace(/([a-z])([A-Z])/g,'$1|$2');
 const addPerson=async(name,un,job,extra)=>{ await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); if(extra) await extra(); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 const join=async(u,link,name,un,code)=>{ await as(u,'#'+link.split('#')[1]); await signup(name,un+'x'); await p.waitForTimeout(400); if(await p.locator('#jnForm').count()){ await p.fill('#jnUser',un); await p.fill('#jnCode',code); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(2200); } };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Kawa Owner','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Tower B'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Hall'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','20000'); await p.selectOption('#mCur','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('owner tabs:', await tabs());
 await p.click('.tab:has-text("Team")'); await p.waitForTimeout(800);
 const eng=await addPerson('Dara Engineer Boss','eng.boss','engMgr');
 const acc=await addPerson('Shilan Accounts','acc.boss','accMgr');
 console.log('1 tree:', T(await p.textContent('.tree')).slice(0,330));
 // engineering manager
 await join('u_eng',eng.link,'Dara','eng.boss',eng.c); console.log('2 eng crumb:', await p.textContent('#tbCrumb'), '| tabs:', await tabs());
 await p.click('.tab:has-text("Team")'); await p.waitForTimeout(800);
 await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.selectOption('#pnJob','qc'); await p.waitForTimeout(200);
 console.log('3 eng picker cash disabled:', await p.locator('[data-pp=cash]').isDisabled(), '| qc checked:', await p.locator('[data-pp=qc]').isChecked(), '| type:', T(await p.textContent('#pnType')));
 await p.fill('#pnName','Ali QC'); await p.fill('#pnUser','qc.ali'); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const qc={c:(await p.textContent('.code-big')).trim(),link:(await p.inputValue('#codeMsg')).match(/https:\S+/)[0]}; await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(3200);
 console.log('  eng tree:', T(await p.textContent('.tree')).slice(0,260));
 // accounting manager
 await join('u_acc',acc.link,'Shilan','acc.boss',acc.c); console.log('4 acc tabs:', await tabs());
 await p.click('.tab:has-text("Team")'); await p.waitForTimeout(800);
 await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.selectOption('#pnJob','accountant'); await p.waitForTimeout(150);
 console.log('5 acc picker boq disabled:', await p.locator('[data-pp=boq]').isDisabled(), '| payroll checked:', await p.locator('[data-pp=payroll]').isChecked());
 await p.fill('#pnName','Rozh Accountant'); await p.fill('#pnUser','rozh.acc'); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400);
 await p.click('[data-act=teamView][data-v=tasks]'); await p.waitForTimeout(200); await p.click('[data-act=otAdd]'); await p.fill('.modal [data-f="0"]','Enter October fuel receipts'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('6 tasks:', T(await p.textContent('.ot-list')));
 // import a pasted Google Sheet into the cash book
 await p.click('.tab:has-text("Cash book")'); await p.waitForTimeout(1500);
 await p.click('[data-act=importSheet]'); await p.waitForTimeout(300);
 await p.fill('#imPaste','التاريخ\tالبيان\tوارد\tصادر\tالعملة\n01/10/2026\tسلفة العميل\t5,000,000\t\tIQD\n03/10/2026\tنقل الأنقاض\t\t150,000\tIQD\n2026-10-05\tCement\t\t$1,200\t\n\t\t\t\t\n07/10/2026\tFuel generator\t\t85000\tIQD'); await p.waitForTimeout(300);
 console.log('7 map:', await p.locator('[data-mp]').evaluateAll(s=>s.map(x=>x.dataset.mp+'='+x.value).join(' ')));
 console.log('  preview:', T(await p.textContent('#imPrev')).slice(0,400));
 await p.screenshot({path:'s29_import.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); console.log('  cash hero:', T(await p.textContent('.cash-hero')).slice(0,160)); console.log('  imports:', T(await p.textContent('.imp-card')).slice(-160));
 await p.click('[data-act=undoImport]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200); console.log('  after undo:', T(await p.textContent('.cash-hero')).slice(0,120));
 // QC engineer on phone
 await join('u_qc',qc.link,'Ali','qc.ali',qc.c); console.log('8 qc tabs:', T(await p.textContent('.seg')));
 await p.click('[data-act=wkTab][data-v=qc]'); await p.waitForTimeout(300); await p.click('[data-act=qcNew]'); await p.waitForTimeout(300); await p.selectOption('#qTrade','Tiling'); await p.waitForTimeout(150);
 const n=await p.locator('#qRows .qc-row').count(); for(let i=0;i<n;i++){ await p.locator(`#qRows [data-qr="${i}"][data-v="${i===1?'f':'p'}"]`).click(); } await p.fill('[data-qn="1"]','3 hollow tiles at door'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('  qc:', T(await p.textContent('.sum-strip')), '|', T(await p.locator('.card').first().textContent()).slice(0,160));
 await p.click('[data-act=wkTab][data-v=store]'); await p.waitForTimeout(300); await p.click('[data-act=stReq]'); await p.selectOption('#sfK','_other'); await p.fill('#sfMat','Safety boots'); await p.fill('#sfUnit','pair'); await p.fill('#sfQ','12'); await p.check('#sfBoq'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.screenshot({path:'s29_qc.png',fullPage:true});
 // engineering manager approves into the bill
 await as('u_eng'); await p.click('.proj-card'); await p.waitForTimeout(2600); await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(600);
 console.log('9 eng boq request:', T(await p.textContent('.bq-req')).slice(0,160)); await p.click('[data-act=bqOk]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="4"]','35000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1300);
 console.log('  bill has boots:', /Safety boots/.test(await p.textContent('#main')), '| alerts:', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(1200); await p.click('[data-act=scView][data-v=qc]'); await p.waitForTimeout(400); console.log('10 eng sees defects:', T(await p.locator('.card').first().textContent()).slice(0,140));
 console.log('  eng has cash tab?', /Cash book/.test(await tabs()));
 await p.screenshot({path:'s29_eng.png',fullPage:true});
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2200); await p.click('.tab:has-text("Team")'); await p.waitForTimeout(1200); console.log('11 owner tree:', T(await p.textContent('.tree')).slice(0,500)); await p.screenshot({path:'s29_team.png',fullPage:true});
 await p.selectOption('#langSel','ar'); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(500); console.log('12 phone sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
