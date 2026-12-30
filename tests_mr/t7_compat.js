// Task 8: existing data opens unchanged (v29 build vs v30), the two switches, the admin's read-only view, backup and restore
const {start,assert,eq,SITE,SP}=require('./mr_lib.js'); const fs=require('fs');
const {withAlerts,PROJ}=require('./mr_setup.js');
const OLD='http://127.0.0.1:8765/page_old.html';
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
  // ---- 1. the v29 demo company in the v29 build and in v30 ----
  const look=async url=>{ const h=await start({url}); const p=h.p; const o={};
    await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(1200); await h.idle(); o.hero=T(await p.textContent('.cash-hero'));
    o.rows=T(await p.textContent('.cash-tbl tbody'));
    await h.tab('control'); await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(1000); await h.idle(); o.levels=T(await p.textContent('.st-tbl'));
    o.strip=T(await p.textContent('#main .sum-strip'));
    await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(800); o.purch=T(await p.textContent('#main'));
    await p.click('#bellBtn'); await p.waitForTimeout(1200); o.bell=(await p.locator('#alMenu .al-i').allTextContents()).map(T); await p.click('#bellBtn');
    if(await p.locator('.tab[data-tab=mreq]').count()){ await h.tab('mreq'); await p.click('[data-act=mrFilter][data-v=open]').catch(()=>{}); await p.waitForTimeout(500); o.mr=T(await p.textContent('#main')); }
    o.errs=h.errs.slice(); await h.b.close(); return o; };
  const v29=await look(OLD), v30=await look();
  eq(v30.hero,v29.hero.replace('44,219,996','44,219,995').replace('Profit so far (cash)','Cash balance').replace('received − spent','received − spent, including client advances').replace('tender price − direct cost','contract − today\'s direct cost'),'cash book figures identical (the margin is named after the stored contract, OF-1), but the balance is now received less spent as shown and called Cash balance (3.2.2, lines 20 and 25)'); const M3=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], noBal=t=>t.replace(/IQD-?[\d,]+ IQD/g,'IQD').replace(/(\d{4})-(\d\d)-(\d\d)/g,(m,y,mo,d)=>M3[+mo-1]+' '+(+d)+', '+y);   // a day is written the same way everywhere since 3.2.2: "Dec 3, 2026", not "2026-12-03"
  eq(noBal(v30.rows),noBal(v29.rows),'cash book rows identical (the running balance is checked in r7_money_agree)'); eq(v30.levels,v29.levels,'store levels identical'); eq(v30.strip,v29.strip,'store summary identical');
  assert(!/Invoice missing/.test(v30.purch),'no "Invoice missing" on purchases from before v30');
  assert(!v30.bell.some(x=>/waiting for your approval|without an invoice|Late material requests|Supplier payments overdue|Price checks|Invoices to check|Amount to enter/.test(x)),'no new alerts for old data: '+v30.bell.join(' | '));
  assert(/Tile adhesive \(25 kg bag\) 25 bag.*In store/.test(v30.mr)&&!/Awaiting approval/.test(v30.mr),'the old open request shows In store, not Awaiting approval: '+v30.mr.slice(0,300));
  eq(v30.errs,[],'no page errors');
  // ---- 2. the switches (set as the project manager would) ----
  const sw=(tab,steps)=>db=>{ withAlerts(db); db[PROJ].mrTab=tab; db[PROJ].mrSteps=steps; const c0=JSON.parse(db[SITE+'/c0'].s); c0.mrTab=tab; c0.mrSteps=steps; db[SITE+'/c0'].s=JSON.stringify(c0); };
  let h=await start(); let p=h.p;
  try{
    await h.restore('s8',null,sw(false,true)); await h.as('u_buy'); await h.openProject();
    eq(await p.locator('.tab[data-tab=mreq]').count(),0,'tab off: no Material requests tab (office)');
    await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(800); assert(await p.locator('#main .mr-tb').count()>0,'tab off: To buy still inside Purchases');
    await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(800); assert(await p.locator('#main [data-act=mrNew]').count()+await p.locator('#main .mr-arr').count()>0,'tab off: request steps still in Store');
    await h.as('u_eng'); await h.openProject(); eq(await p.locator('[data-act=wkTab][data-v=mreq]').count(),0,'tab off: no Requests tab in the site app');
    await h.wkTab('tasks'); assert(await p.locator('[data-act=mrStartWork]').count()>0,'tab off: Start work stays in Tasks');
    await h.restore('s8',null,sw(true,false)); await h.as('u_buy'); await h.openProject();
    await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(800); eq(await p.locator('#main .mr-tb').count(),0,'steps off: no To buy inside Purchases');
    await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(800); eq(await p.locator('#main [data-act=mrNew]').count()+await p.locator('#main .mr-arr').count(),0,'steps off: no request steps in Store');
    await h.tab('mreq'); assert(await p.locator('#main .mr-tb').count()>0,'steps off: the tab has everything (To buy)');
    await h.as('u_eng'); await h.openProject(); await h.wkTab('tasks'); eq(await p.locator('[data-act=mrStartWork]').count(),0,'steps off: no Start work in Tasks');
    await h.wkTab('mreq'); assert(await p.locator('#main [data-act=mrNew]').count()>0,'steps off: the engineer requests from the Requests tab');
    // ---- 3. the admin looks at a v30 project: everything visible, nothing to press ----
    await h.restore('s8',null,db=>{ withAlerts(db); db[PROJ+'/supPays/osuppay000000001']={sup:'Erbil Tiles Co',supKey:'erbil tiles co',cur:'IQD',amount:1000,fx:1310,date:'2026-11-29',method:'cash',ref:'',note:'',target:null,by:'shilan.acc',createdAt:Date.now()}; });
    await h.as('u_owner'); await p.click('[data-act=admin]'); await p.waitForTimeout(900); await p.click('[data-act=adminUser][data-id="u_buy"]'); await p.waitForTimeout(900);
    await p.locator('[data-act=adminOpen]').first().click(); await p.waitForTimeout(2000); await h.idle();
    const ACTS=['mrNew','mrApproveOpen','mrBuyLine','mrAskCheck','mrBuyTicked','mrReceive','mrTell','mrCheckAns','mrPay','mrInvCheck','mrInvEdit','mrAddInv','mrRemindInv','addPurchase','stIn','stOut','stReq','mrMyPhone','mrSwitch'];
    const none=async where=>{ for(const a of ACTS){ const n=await p.locator(`#main [data-act=${a}], #main [data-chg=${a}]`).count(); assert(n===0,where+': no "'+a+'" button for the admin ('+n+')'); } };
    await h.tab('mreq'); await p.click('[data-act=mrFilter][data-v=open]'); await p.waitForTimeout(400); assert(await p.locator('#main .mr-card').count()>0,'admin sees the requests'); await none('requests tab');
    await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(800); await none('purchases');
    await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(800); await none('store');
    await h.tab('cash'); await p.waitForTimeout(800); await p.click('[data-act=cashView][data-v=inv]'); await p.waitForTimeout(500); assert(await p.locator('#main .mr-iv').count()>0,'admin sees the invoices'); await none('invoices');
    await p.click('[data-act=cashView][data-v=owed]'); await p.waitForTimeout(500); assert(await p.locator('#main .mr-owe').count()>0,'admin sees what is owed'); await none('unpaid invoices');
    // ---- 4. backup and restore keep price checks, invoices and supplier payments ----
    await h.restore('s8',null,db=>{ withAlerts(db); db[PROJ+'/supPays/osuppay000000001']={sup:'Erbil Tiles Co',supKey:'erbil tiles co',cur:'IQD',amount:1000,fx:1310,date:'2026-11-29',method:'cash',ref:'',note:'',target:null,by:'shilan.acc',createdAt:Date.now()}; });
    await h.as('u_owner'); await h.openProject(); const d0=(await h.downloads()).length;
    await p.click('[data-act=account]'); await p.waitForTimeout(300); await p.click('[data-am=backup]'); await p.waitForTimeout(1500);
    const dl=(await h.downloads()).slice(d0); eq(dl.length,1,'backup file'); const J=JSON.parse(Buffer.from(dl[0].b64,'base64').toString('utf8'));
    eq([(J.cols.pchecks||[]).length,(J.cols.invoices||[]).length,(J.cols.supPays||[]).length],[2,2,1],'backup has price checks, invoices, supplier payments');
    const bf=SP+'/tests_mr/out_backup.json'; fs.writeFileSync(bf,JSON.stringify(J));
    await p.click('[data-act=home]'); await p.waitForTimeout(600); await p.click('[data-act=account]'); await p.waitForTimeout(300);
    const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-am=restore]')]); await fc.setFiles(bf); await p.waitForTimeout(700); await p.click('.modal [data-ok]'); await p.waitForTimeout(3500); await h.idle();
    const db=await h.store(); const root=Object.keys(db).find(k=>/^u\/u_owner\/p\/[^/]+$/.test(k)&&/restored/.test(db[k].name||'')); assert(root,'restored project');
    const cnt=c=>Object.keys(db).filter(k=>k.startsWith(root+'/'+c+'/')).length; eq([cnt('pchecks'),cnt('invoices'),cnt('supPays')],[2,2,1],'restored price checks, invoices, supplier payments');
    await h.done('t7_compat');
  }catch(e){ console.log('FAIL t7_compat: '+e.message); await h.b.close(); process.exit(1); }
})().catch(e=>{ console.log('FAIL t7_compat: '+e.message); process.exit(1); });
