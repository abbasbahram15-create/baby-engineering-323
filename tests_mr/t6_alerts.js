// Task 7: the bell for each role, the site app's Requests (N), late lines in red, the daily summary,
// WhatsApp at each hand-off (right person, right number), and working offline
const {start,assert,eq,SITE}=require('./mr_lib.js');
const {withAlerts,PH,digits,PROJ,PID,K,FX,A,B,C,D_,E_,F_,PLACE}=require('./mr_setup.js');
const later=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8',null,withAlerts);
  const bell=async()=>{ await p.waitForTimeout(800); await p.click('#bellBtn'); await p.waitForTimeout(1200); const t=await p.locator('#alMenu .al-i').allTextContents(); if(await p.locator('#alMenu').count()) await p.click('#bellBtn'); await p.waitForTimeout(200); return t.map(x=>x.replace(/\s+/g,' ')); };
  const has=(L,re,msg)=>assert(L.some(x=>re.test(x)),msg+' — bell: '+L.join(' | '));
  const waBar=async()=>{ await p.waitForSelector('#mrWaBar a[data-wa]',{timeout:8000}); const hrefs=await p.locator('#mrWaBar a[data-wa]').evaluateAll(es=>es.map(e=>e.getAttribute('href'))); await p.click('#mrWaBar [data-wa-x]'); return hrefs; };
  const to=(hrefs,who,msg)=>assert(hrefs.some(x=>x.startsWith('https://wa.me/'+digits(PH[who])+'?text=')),msg+': '+hrefs.join(' '));
  const purchasesView=async()=>{ await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(900); await h.idle(); };
  // ---- each role sees its own alerts ----
  await h.as('u_dara'); await h.openProject(); let L=await bell();
  has(L,/Material requests waiting for your approval: 1/,'manager: approval waiting'); has(L,/Late material requests: 1/,'manager: late line');
  await h.as('u_buy'); await h.openProject(); L=await bell();
  has(L,/Late material requests: 1/,'buyer: late'); has(L,/Price checks answered: 1/,'buyer: answered check'); has(L,/Purchases without an invoice: 1/,'buyer: invoice missing'); has(L,/On the way: 1/,'buyer: on the way');
  // the late line is red in the To buy list and on its request card
  await purchasesView(); eq(await p.locator(`.mr-tb.late[data-id="${E_}"]`).count(),1,'late line red in To buy');
  await h.tab('mreq'); await p.click('[data-act=mrFilter][data-v=late]'); await p.waitForTimeout(400); eq(await p.locator('.mr-card.late[data-grp="gE"]').count(),1,'late request card red');
  await h.as('u_cost'); await h.openProject(); L=await bell(); has(L,/Price checks waiting: 1/,'cost control: waiting check');
  await h.as('u_acc'); await h.openProject(); L=await bell();
  has(L,/Invoices to check: 2/,'accountant: to check'); has(L,/Amount to enter: 1/,'accountant: amount to enter'); has(L,/Supplier payments overdue: 1/,'accountant: overdue');
  // ---- site app: Requests (N) ----
  await h.as('u_eng'); await h.openProject(); eq((await p.textContent('[data-act=wkTab][data-v=mreq]')).trim(),'Requests (1)','engineer: one line ready to collect');
  await h.as('u_sk'); await h.openProject(); eq((await p.textContent('[data-act=wkTab][data-v=mreq]')).trim(),'Requests (2)','storekeeper: 1 arriving + 1 in store to tell');
  // ---- daily summary for today ----
  await h.as('u_owner'); await p.click('[data-act=dailySum]'); await p.waitForTimeout(2500); const ds=(await p.textContent('.modal')).replace(/\s+/g,' ');
  assert(/Late material requests: 1/.test(ds),'summary: late requests — '+ds.slice(0,400)); assert(/Received into store today: 1/.test(ds),'summary: received today');
  assert(/Purchases without an invoice: 1/.test(ds),'summary: missing invoice'); assert(/Owed to suppliers: IQD 26,000/.test(ds),'summary: owed per currency'); await h.closeModals();
  // ---- WhatsApp at each hand-off ----
  // 1. engineer → manager (a request for later needs approval)
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq'); await p.click('#main [data-act=mrNew]'); await p.waitForTimeout(500);
  await p.selectOption('.modal #mrPlace',PLACE); await p.waitForTimeout(150); await p.selectOption('.modal #mrTrade','Floor Tiling'); await p.waitForTimeout(250);
  const r=p.locator('.modal .mr-l'); for(let i=0;i<await r.count();i++) await r.nth(i).locator('.mr-on').uncheck(); await r.nth(0).locator('.mr-on').check(); await r.nth(0).locator('.mr-q').fill('2');
  await p.fill('.modal #mrNeed',later(6)); await h.modalOk(); let W=await waBar(); to(W,'dara','engineer → engineering manager'); to(W,'owner','engineer → project manager');
  // 2. manager → engineer (approved), and on to the buyer (to buy)
  await h.as('u_dara'); await h.openProject(); await h.tab('mreq'); await p.click('[data-act=mrApproveOpen][data-grp="gD"]'); await p.waitForTimeout(400); await h.modalOk();
  W=await waBar(); to(W,'hemn','manager → engineer'); to(W,'saman','manager → buyer');
  // 4. buyer → cost control
  await h.as('u_buy'); await h.openProject(); await purchasesView(); await p.click(`.mr-tb[data-id="${B}"] [data-act=mrAskCheck]`); await p.waitForTimeout(400);
  await p.locator('.modal .mr-pq .mr-pq-sup').first().fill('Erbil Tiles Co'); await p.locator('.modal .mr-pq .mr-pq-price').first().fill('5100'); await h.modalOk();
  W=await waBar(); to(W,'rawa','buyer → cost control');
  // 5. cost control → buyer
  await h.as('u_cost'); await h.openProject(); await purchasesView(); const ck=p.locator('.mr-chk').filter({hasText:'5,100'}).first(); await ck.locator('[data-act=mrCheckAns][data-v=ok]').click(); await p.waitForTimeout(500);
  W=await waBar(); to(W,'saman','cost control → buyer');
  // 6 + 8. buyer → storekeeper (coming) and → accountant (invoice)
  await h.as('u_buy'); await h.openProject(); await purchasesView(); await p.click(`.mr-tb[data-id="${B}"] [data-act=mrBuyLine]`); await p.waitForTimeout(400);
  await p.fill('.modal [data-f="4"]','5100'); await p.fill('.modal [data-f="7"]','Erbil Tiles Co'); await p.setInputFiles('.modal #mrInvPh',FX+'a.jpg'); await h.modalOk(); await p.waitForTimeout(500);
  W=await waBar(); to(W,'rebin','buyer → storekeeper'); to(W,'shilan','buyer → accountant');
  // 9. accountant → buyer (invoice missing)
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(600); await p.click('[data-act=cashView][data-v=owed]'); await p.waitForTimeout(500);
  await p.click(`[data-act=mrRemindInv][data-id="${PID}"]`); await p.waitForTimeout(400); const rem=await p.getAttribute('.modal a[data-wa]','href'); assert(rem.startsWith('https://wa.me/'+digits(PH.saman)+'?text='),'accountant → buyer: '+rem); await h.closeModals();
  // ---- offline: the engineer's request and the storekeeper's receipt wait, then go ----
  const reqCount=async()=>(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='req')).length;
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq'); const n0=await reqCount();
  await h.ctx.setOffline(true); await p.click('#main [data-act=mrNew]'); await p.waitForTimeout(500);
  await p.selectOption('.modal #mrPlace',PLACE); await p.waitForTimeout(150); await p.selectOption('.modal #mrTrade','Floor Tiling'); await p.waitForTimeout(250);
  const r2=p.locator('.modal .mr-l'); for(let i=0;i<await r2.count();i++) await r2.nth(i).locator('.mr-on').uncheck(); await r2.nth(0).locator('.mr-on').check(); await r2.nth(0).locator('.mr-q').fill('1');
  await h.modalOk(); await p.waitForTimeout(600); eq(await reqCount(),n0,'offline: kept on the phone, not sent yet');
  W=await waBar(); to(W,'saman','engineer → buyer (needed today, goes straight to the buyer)');
  await h.ctx.setOffline(false); await p.waitForTimeout(2500); eq(await reqCount(),n0+1,'back online: the request is sent');
  await h.as('u_sk'); await h.openProject(); await h.wkTab('store'); await h.ctx.setOffline(true);
  await p.click(`#main .mr-arr[data-id="${PID}"] [data-act=mrReceive]`); await p.waitForTimeout(400); await p.fill('.modal #mrRq','5'); await p.setInputFiles('.modal #mrInvPh',FX+'b.jpg'); await h.modalOk(); await p.waitForTimeout(900);
  assert(/couldn't be uploaded/.test((await p.locator('.toast').allTextContents()).join(' ')),'offline photo: the upload message'); eq((await h.store())[SITE+'/in/'+PID].recvQty,0,'offline: receipt kept on the phone');
  await h.ctx.setOffline(false); await p.waitForTimeout(2500);
  eq((await h.store())[SITE+'/in/'+PID].recvQty,5,'back online: the receipt is saved'); eq((await h.find(new RegExp('^'+SITE+'/iv/'))).length,0,'the photo taken offline saved nothing');
  await h.done('t6_alerts');
}catch(e){ console.log('FAIL t6_alerts: '+e.message); await h.b.close(); process.exit(1); } })();
