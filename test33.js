const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(2200); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 const db=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__db')));
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Kawa Owner','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Villa 3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800); await p.click('[data-act=home]'); await p.waitForTimeout(800);
 console.log('1 footer:', T(await p.textContent('footer.foot')).slice(-60));
 await p.click('[data-act=account]'); await p.waitForTimeout(300); console.log('  menu:', T(await p.textContent('#accMenu')));
 await p.keyboard.press('Escape'); await p.waitForTimeout(200);
 // an action fails -> error toast -> send to support
 await p.evaluate(()=>{ const x=document.createElement('button'); x.dataset.act='guarAdd'; x.id='boom'; x.textContent='boom'; document.body.appendChild(x); }); await p.click('#boom'); await p.waitForTimeout(500);
 console.log('2 err toast:', T(await p.textContent('.err-toast').catch(()=>'-'))); await p.screenshot({path:'s33_errtoast.png'});
 await p.click('.err-toast .btn'); await p.waitForTimeout(400);
 console.log('  form:', T(await p.textContent('.modal')).slice(0,260));
 await p.fill('#fbText','I pressed Add guarantee on the home page and got an error.'); await p.fill('#fbExp','A form to add a guarantee');
 await p.setInputFiles('#fbShots','s32_gen.png'); await p.waitForTimeout(200); await p.click('.modal details summary'); await p.waitForTimeout(200); await p.screenshot({path:'s33_form.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); console.log('  thanks:', T(await p.textContent('.modal').catch(()=>'-')).slice(0,140)); await p.click('.modal [data-ok]').catch(()=>{});
 let d=await db(); const fb=Object.entries(d).filter(([k])=>/^u\/u_owner\/fb\//.test(k)); const er=Object.entries(d).filter(([k])=>/^u\/u_owner\/err\//.test(k));
 console.log('  saved fb:', fb.length, '| shots', fb[0]&&fb[0][1].shots.length, '| ctx', fb[0]&&JSON.stringify(fb[0][1].ctx).slice(0,120), '| errs', fb[0]&&fb[0][1].errs.length, '| err docs', er.length, '| profile', JSON.stringify({fbOpen:d['u/u_owner'].fbOpen,fbAt:!!d['u/u_owner'].fbAt,errAt:!!d['u/u_owner'].errAt}));
 // another user sends a suggestion
 await as('u_eng'); await signup('Hemn Site','hemn.eng'); await p.click('[data-act=account]'); await p.waitForTimeout(300); await p.click('[data-am2=report]'); await p.waitForTimeout(300);
 await p.click('[data-ft=idea]'); await p.fill('#fbText','Please add a calculator for steel staircases.'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200); await p.click('.modal [data-ok]').catch(()=>{});
 // admin
 await as('u_owner'); await p.waitForTimeout(1200); console.log('3 admin badge:', await p.textContent('[data-act=admin] .sup-n').catch(()=>'-'));
 await p.click('[data-act=admin]'); await p.waitForTimeout(2000); console.log('  admin seg:', T(await p.textContent('.adm-seg')));
 await p.click('[data-act=admRep][data-v=reports]'); await p.waitForTimeout(400); console.log('  reports:', await p.locator('.fb-c').count(), '|', T(await p.locator('.fb-c').first().textContent()).slice(0,220));
 await p.fill('#supWa','+964 750 123 4567'); await p.fill('#supName','BABY Support'); await p.click('[data-act=supSave]'); await p.waitForTimeout(600);
 const engCard=p.locator('.fb-c:has-text("staircases")'); await engCard.locator('textarea').fill('Thanks Hemn — it is on our list for version 29.'); await engCard.locator('[data-act=admFbReply]').click(); await p.waitForTimeout(800);
 const ownCard=p.locator('.fb-c:has-text("Add guarantee")'); await ownCard.locator('select').selectOption('fixed'); await p.waitForTimeout(800);
 await p.click('[data-act=admFbF][data-v=all]'); await p.waitForTimeout(300); console.log('  after reply:', T(await p.textContent('.fb-c:has-text("staircases")')).slice(0,260));
 await p.screenshot({path:'s33_admin.png',fullPage:true});
 await p.click('[data-act=admRep][data-v=errors]'); await p.waitForTimeout(300); console.log('  errors tab:', T(await p.textContent('#main')).slice(-260));
 d=await db(); console.log('  cfg:', JSON.stringify(d['cfg/app']), '| eng fbOpen', d['u/u_eng'].fbOpen, '| owner fbOpen', d['u/u_owner'].fbOpen);
 // the user sees the answer
 await as('u_eng'); await p.waitForTimeout(800); console.log('4 eng dot:', await p.locator('[data-act=account] .acc-dot').count());
 await p.click('[data-act=account]'); await p.waitForTimeout(300); console.log('  menu:', T(await p.textContent('#accMenu')), '| wa href:', await p.getAttribute('[data-am2=wa]','href'));
 await p.click('[data-am2=mine]'); await p.waitForTimeout(400); console.log('  my reports:', T(await p.textContent('.modal')).slice(0,300)); await p.screenshot({path:'s33_mine.png'});
 await p.fill('.modal [data-fbf]','Also spiral stairs please.'); await p.click('.modal [data-fbs]'); await p.waitForTimeout(800); await p.click('.modal [data-ok]').catch(()=>{}); await p.waitForTimeout(300);
 console.log('  dot after open:', await p.locator('[data-act=account] .acc-dot').count());
 // what's new after an update
 await p.evaluate(()=>localStorage.setItem('babyVerSeen','27')); await p.evaluate(()=>localStorage.setItem('__uid','u_owner')); await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(800);
 await p.evaluate(()=>{ localStorage.setItem('babyVerSeen','27'); const d=JSON.parse(localStorage.getItem('__db')); d['u/u_owner'].createdAt=Date.now()-3*864e5; localStorage.setItem('__db',JSON.stringify(d)); }); await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(3200);
 console.log('5 whats new:', T(await p.textContent('.modal').catch(()=>'none')).slice(0,330)); await p.screenshot({path:'s33_new.png'}); await p.click('.modal [data-ok]').catch(()=>{});
 console.log('  seen now:', await p.evaluate(()=>localStorage.getItem('babyVerSeen')));
 await p.selectOption('#langSel','ckb'); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(500); await p.click('[data-act=account]'); await p.waitForTimeout(300); console.log('6 ckb menu:', T(await p.textContent('#accMenu'))); await p.screenshot({path:'s33_ckb_menu.png'});
 console.log('  sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
