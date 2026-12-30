const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 await p.addInitScript(()=>{ window.__saved=[]; });
 const url='http://127.0.0.1:8765/page.html'; const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1100); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 const tab=async k=>{ await p.click(`.tab[data-tab="${k}"]`); await p.waitForTimeout(900); };
 const addPerson=async(name,un,job)=>{ await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 const join=async(u,link,name,un,code)=>{ await as(u,'#'+link.split('#')[1]); await signup(name,un+'x'); await p.waitForTimeout(400); if(await p.locator('#jnForm').count()){ await p.fill('#jnUser',un); await p.fill('#jnCode',code); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(2200); } };
 const addRoom=async(name,w,l)=>{ if(!await p.locator('[data-act=addRoom]').count()){ const sel=p.locator('[data-act=select]'); for(let i=0;i<await sel.count();i++){ await sel.nth(i).click(); await p.waitForTimeout(300); if(await p.locator('[data-act=addRoom]').count()) break; } } await p.locator('[data-act=addRoom]').first().click(); await p.fill('.modal [data-f="0"]',name); await p.fill('.modal [data-f="2"]',w); await p.fill('.modal [data-f="3"]',l); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800); };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Kawa Owner','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Villa 9'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await addRoom('Master bedroom','4','5'); await addRoom('Kitchen','3','4'); await addRoom('Bathroom','2','2.5'); await addRoom('Living room','5','6');
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','20000'); await p.selectOption('#mCur','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 // ---- 1 electrical calculator
 { const sel=p.locator('[data-act=select]'); for(let i=0;i<await sel.count()&&!(await p.locator('[data-act=elec][data-level=project]').count());i++){ await sel.nth(i).click(); await p.waitForTimeout(300); } console.log('  level buttons:', await p.locator('[data-act=elec]').evaluateAll(a=>a.map(x=>x.dataset.level).join(','))); }
 await p.locator('[data-act=elec]').first().click(); await p.waitForTimeout(400);
 const pts=await p.locator('[data-ec]').evaluateAll(a=>a.slice(0,7).map(x=>x.dataset.ec+'='+x.value).join(' ')); console.log('1 points:',pts);
 console.log('  summary:', T(await p.textContent('#ecOut .sum-strip')));
 console.log('  rows:', await p.locator('#ecOut tbody tr').count(), '|', T(await p.textContent('#ecOut tbody')).slice(0,400));
 await p.screenshot({path:'s32_elec.png'});
 await p.locator('#ecGen').scrollIntoViewIfNeeded(); console.log('  gen h:', (await p.locator('#ecGen [data-g=own]').boundingBox()).height);
 await p.click('#ecGen [data-g=own]'); await p.waitForTimeout(150); console.log('  own gen:', T(await p.textContent('#ecOut .sum-strip')).slice(-60));
 await p.click('#ecGen [data-g=amps]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600); console.log('  toast:', await p.locator('.toast').last().textContent().catch(()=>'-')); await p.waitForTimeout(2000); console.log('  elec items in db:', await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__db'))).filter(v=>/Electrical installation/.test(v.details||'')).length));
 await tab('boq'); const boqTxt=T(await p.textContent('#main')); console.log('  bill has MCB:', /MCB breaker 16 A/.test(boqTxt), '| board:', (boqTxt.match(/Distribution board \d+-way/)||['-'])[0], '| ATS:', /changeover/i.test(boqTxt));
 // ---- 2 guarantees
 await tab('site'); await p.click('[data-act=guarAdd]'); await p.waitForTimeout(300);
 await p.selectOption('#gK','perf'); await p.fill('#gRef','LG-2026/118'); await p.fill('#gBank','Rafidain Bank'); await p.fill('#gAmt','25000000'); await p.selectOption('#gCur','IQD');
 const d=n=>{ const x=new Date(Date.now()+n*864e5); return x.toISOString().slice(0,10); };
 await p.fill('#gIss',d(-120)); await p.fill('#gExp',d(20)); await p.fill('#gCom','2'); await p.fill('#gMar','10'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=guarAdd]'); await p.waitForTimeout(300); await p.selectOption('#gK','insurance'); await p.fill('#gBank','Iraqi Insurance Co.'); await p.fill('#gExp',d(-3)); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('2 guar card:', T(await p.textContent('.g-card')).slice(0,520));
 console.log('  bell:', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 await p.screenshot({path:'s32_guar.png',fullPage:true});
 await p.locator('[data-act=guarExt]').first().click(); await p.waitForTimeout(300); await p.fill('.modal [data-f="1"]','50000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 console.log('  after extend:', T(await p.locator('.gu-row,.g-row').first().textContent()).slice(0,240));
 await p.click('[data-act=guarPrint]'); await p.waitForTimeout(400);
 // ---- 3 price tracker
 const li=await p.evaluate(()=>{ const db=JSON.parse(localStorage.getItem('__db')); return Object.entries(db).filter(([k,v])=>/lineItems/.test(k)&&v.unitCost===20000).map(([k,v])=>({id:v.itemId,name:v.item}))[0]; }); console.log('3 tracked item:', JSON.stringify(li));
 await tab('rates'); await p.click('[data-act=rateView][data-v=track]'); await p.waitForTimeout(800);
 console.log('  watch table:', T(await p.textContent('.ph-tbl')).slice(0,240));
 await p.click('[data-act=phWatch]'); await p.waitForTimeout(300); await p.selectOption('#pwSel',li.id); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=phRecord]'); await p.waitForTimeout(300); await p.fill('#phDate',d(-30)); await p.fill('[data-pk=fx]','1460'); await p.fill('[data-pk=s_rebar]','1050'); await p.fill(`[data-pk="${li.id}"]`,'21000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=phRecord]'); await p.waitForTimeout(300); await p.fill('#phSup','Erbil market'); await p.fill('[data-pk=fx]','1480'); await p.fill('[data-pk=s_rebar]','1120'); await p.fill(`[data-pk="${li.id}"]`,'23500'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 console.log('  after 2 records:', T(await p.textContent('.ph-tbl')).slice(0,420));
 await p.locator('[data-act=phHist][data-k=s_rebar]').click(); await p.waitForTimeout(500); await p.locator('.ph-hit').last().hover(); await p.waitForTimeout(200); console.log('  tooltip:', T(await p.textContent('.ph-tip'))); await p.screenshot({path:'s32_chart.png'}); await p.click('.modal [data-ok]'); await p.waitForTimeout(200);
 await p.screenshot({path:'s32_track.png',fullPage:true});
 await p.click('[data-act=phReprice]'); await p.waitForTimeout(500); console.log('  reprice:', T(await p.textContent('.modal')).slice(0,420)); await p.screenshot({path:'s32_reprice.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 const after=await p.evaluate(id=>{ const db=JSON.parse(localStorage.getItem('__db')); return Object.entries(db).filter(([k,v])=>/lineItems/.test(k)&&v.itemId===id).map(([k,v])=>v.unitCost); },li.id); console.log('  item rate now:', after, '| versions:', await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('__db'))).filter(k=>/\/versions\//.test(k)).length), '| fx:', await p.inputValue('[data-chg=projFx]').catch(()=>'-'));
 // ---- 4 meetings
 await tab('team'); const eng=await addPerson('Hemn Site','hemn.site','engineer'); const acc=await addPerson('Shilan Accounts','acc.boss','accMgr');
 await tab('control'); await p.click('[data-act=scView][data-v=meet]'); await p.waitForTimeout(500); console.log('4 meet empty:', T(await p.textContent('.empty-card')).slice(0,60));
 await p.click('[data-act=meetNew]'); await p.waitForTimeout(400); await p.click('[data-addp="Hemn Site"]'); await p.click('[data-addp="Shilan Accounts"]');
 await p.fill('#mtN','Discussed tiling delay and payment of IPC 2.'); await p.fill('#mtDec','Tiling in kitchen starts Sunday\nClient to pay IPC 2 this week');
 await p.click('#mtAddAct'); await p.fill('#mtActs [data-ai="0"][data-af=text]','Prepare kitchen floor for tiling'); await p.selectOption('#mtActs [data-ai="0"][data-af=who]',{label:'Hemn Site — Site engineer 📱'}).catch(async()=>{ const v=await p.locator('#mtActs [data-ai="0"][data-af=who] option:has-text("Hemn")').getAttribute('value'); await p.selectOption('#mtActs [data-ai="0"][data-af=who]',v); });
 await p.click('#mtAddAct'); await p.fill('#mtActs [data-ai="1"][data-af=text]','Send IPC 2 reminder to client'); const av=await p.locator('#mtActs [data-ai="1"][data-af=who] option:has-text("Shilan")').getAttribute('value'); await p.selectOption('#mtActs [data-ai="1"][data-af=who]',av);
 await p.fill('#mtActs [data-ai="1"][data-af=due]',d(-1));
 await p.click('#mtAddAct'); await p.fill('#mtActs [data-ai="2"][data-af=text]','Send revised drawings'); await p.selectOption('#mtActs [data-ai="2"][data-af=who]','_other'); await p.waitForTimeout(100); await p.fill('#mtActs [data-ai="2"][data-af=whoName]','Consultant Ali');
 await p.screenshot({path:'s32_meetform.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 console.log('  minutes modal:', T(await p.textContent('.modal')).slice(0,500)); await p.screenshot({path:'s32_minutes.png'});
 await p.click('#mtPrint').catch(()=>{}); await p.waitForTimeout(300); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);
 console.log('  meet list:', T(await p.textContent('#main')).match(/Open action items\d+|Late\d+|MTG-01[^O]{0,60}/g));
 await tab('team'); await p.click('[data-act=teamView][data-v=tasks]'); await p.waitForTimeout(300); await p.click('[data-act=otFilter][data-v=all]').catch(()=>{}); await p.waitForTimeout(300); console.log('  office tasks:', T(await p.textContent('.ot-list').catch(()=>'-')).slice(0,200));
 console.log('  bell:', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 // engineer ticks his action on the phone
 await join('u_eng',eng.link,'Hemn','hemn.site',eng.c); await p.setViewportSize({width:390,height:820}); await p.click('[data-act=wkTab][data-v=tasks]'); await p.waitForTimeout(400);
 console.log('5 eng tasks:', T(await p.textContent('.wk')).match(/From meetings.{0,120}/)); await p.screenshot({path:'s32_phone.png'});
 await p.click('[data-chg=wkMaDone]'); await p.waitForTimeout(800); console.log('  done class:', await p.locator('.wk-ma.done').count());
 await p.setViewportSize({width:1300,height:900}); await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2200); await tab('control'); await p.click('[data-act=scView][data-v=meet]'); await p.waitForTimeout(400);
 await p.click('[data-act=meetOpen]'); await p.waitForTimeout(400); console.log('6 owner sees statuses:', T(await p.textContent('.modal .ma-list')).slice(0,300)); await p.click('.modal [data-ok]');
 // dashboard: guarantees across projects + daily summary
 await p.click('[data-act=home]'); await p.waitForTimeout(1500); await p.click('[data-act=guarAll]'); await p.waitForTimeout(1500); console.log('7 all guarantees:', T(await p.textContent('.modal')).slice(0,360)); await p.click('.modal [data-ok]');
 await p.click('[data-act=dailySum]'); await p.waitForTimeout(2000); console.log('8 daily:', T(await p.textContent('.ds-out')).slice(0,300)); await p.click('.modal [data-ok]'); await p.selectOption('#langSel','ckb'); await p.waitForTimeout(500); await p.click('.proj-card'); await p.waitForTimeout(2000); await p.click('.tab[data-tab="site"]'); await p.waitForTimeout(800); console.log('9 ckb guar:', T(await p.textContent('.g-card')).slice(0,300)); await p.click('.tab[data-tab="rates"]'); await p.waitForTimeout(500); await p.click('[data-act=rateView][data-v=track]'); await p.waitForTimeout(800); console.log('  ckb track:', T(await p.textContent('#main')).slice(-420)); await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(400); await p.screenshot({path:'s32_ckb_phone.png',fullPage:true}); console.log('  phone sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
