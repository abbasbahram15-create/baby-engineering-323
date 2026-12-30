// Task 5: the storekeeper — arriving, partial receipt, invoice photo from the site app (drop-box, names only),
// the office collects it, tell the engineer (WhatsApp), hand-out, a direct delivery with an invoice, and a team without a storekeeper
const {start,assert,eq,SITE}=require('./mr_lib.js'); const {withIncoming,noStorekeeper,PID,PROJ,K,FX,A}=require('./mr_setup.js');
(async()=>{ const h=await start({phone:true}); const p=h.p; try{
  await h.restore('s8',null,withIncoming);
  const stock=async()=>(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.k===K)).reduce((a,m)=>a+(m.type==='in'?m.qty:m.type==='out'?-m.qty:m.type==='adj'?m.qty:0),0);
  const inc=async()=>(await h.store())[SITE+'/in/'+PID];
  const arr=p.locator(`#main .mr-arr[data-id="${PID}"]`);
  // ---- storekeeper (site app): Arriving, receive 3 of the 5 ----
  await h.as('u_sk'); await h.openProject(); await h.wkTab('store');
  eq((await arr.locator('.mr-arq').textContent()).trim(),'5','arriving: 5 bags'); assert(/Erbil Tiles Co/.test(await arr.textContent()),'with the supplier');
  assert(!/5,200|26,000/.test(await h.text()),'no prices in the site app');
  await arr.locator('[data-act=mrReceive]').click(); await p.waitForTimeout(500); eq(await p.inputValue('.modal #mrRq'),'5','defaults to what is still to come');
  await p.fill('.modal #mrRq','3'); await h.modalOk(); await p.waitForTimeout(500);
  let I=await inc(); eq([I.recvQty,I.recvBy],[3,'rebin.store'],'incoming: 3 received, by whom'); assert(I.recvAt>0,'and when');
  eq(await stock(),8,'stock goes up now: 5 + 3'); eq((await arr.locator('.mr-arq').textContent()).trim(),'2','2 still on the way');
  const rc=(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='in'&&d.src==='receipt'))[0]; eq([rc.qty,rc.inId,rc.pid,rc.by],[3,PID,PID,'rebin.store'],'receipt movement');
  // ---- the rest, with a photo of the invoice → drop-box; the storekeeper sees only its name ----
  await arr.locator('[data-act=mrReceive]').click(); await p.waitForTimeout(500); eq(await p.inputValue('.modal #mrRq'),'2','the rest');
  await p.setInputFiles('.modal #mrInvPh',FX+'a.jpg'); await p.fill('.modal #mrInvName','Erbil Tiles delivery 77'); await h.modalOk(); await p.waitForTimeout(900); await h.idle();
  eq((await inc()).recvQty,5,'all received'); eq(await stock(),10,'stock 10'); eq(await arr.count(),0,'no longer arriving');
  const drops=await h.find(new RegExp('^'+SITE+'/iv/')); eq(drops.length,1,'one invoice in the drop-box'); eq([drops[0].name,drops[0].inId,drops[0].by],['Erbil Tiles delivery 77.pdf',PID,'rebin.store'],'drop fields');
  assert(/Erbil Tiles delivery 77\.pdf/.test(await h.text()),'the storekeeper sees its name'); eq(await p.locator('#main a[href*="assets.test"]').count(),0,'but no link to its contents');
  // ---- tell the engineer: the line becomes "ready to collect" and WhatsApp opens to him ----
  await p.click(`#main [data-act=mrTell][data-ids*="${A}"]`); await p.waitForTimeout(700); await h.idle();
  const wa=await p.getAttribute('.modal a[data-wa]','href'); assert(/^https:\/\/wa\.me\/9647503334444\?text=/.test(wa),'WhatsApp to the engineer: '+wa); assert(/Tile%20grout/.test(wa),'the message names the material');
  await h.closeModals(); const LA=(await h.store())[SITE+'/s/'+A]; assert(LA.readyAt>0&&LA.readyBy==='rebin.store','line marked ready, by whom');
  // ---- the engineer sees "Ready to collect" ----
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq'); assert(/Ready to collect/.test(await h.text()),'engineer sees Ready to collect');
  // ---- hand out the 10 bags from the ready list ----
  await h.as('u_sk'); await h.openProject(); await h.wkTab('store');
  await p.click(`#main .mr-ready [data-act=stOut][data-req="${A}"]`); await p.waitForTimeout(500); eq(await p.inputValue('.modal #sfQ'),'10','hand-out filled from the line'); await h.modalOk(); await p.waitForTimeout(600);
  eq((await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='out'&&d.reqId===A)).map(o=>o.qty),[10],'handed out 10');
  await h.wkTab('mreq'); assert(/Handed out/.test(await h.text()),'the line shows Handed out');
  // ---- a supplier delivers straight to site: Receive into store with an invoice photo ----
  await h.wkTab('store'); await p.click('#main [data-act=stIn]'); await p.waitForTimeout(500);
  await p.selectOption('.modal #sfK','_other'); await p.fill('.modal #sfMat','Tile spacers 3 mm'); await p.fill('.modal #sfUnit','bag'); await p.fill('.modal #sfQ','4'); await p.fill('.modal #sfSup','Ankawa Hardware');
  await p.setInputFiles('.modal #mrInvPh',FX+'b.jpg'); await h.modalOk(); await p.waitForTimeout(900); await h.idle();
  const d2=await h.find(new RegExp('^'+SITE+'/iv/'),d=>!d.inId); eq(d2.length,1,'direct delivery invoice in the drop-box'); eq(d2[0].sup,'Ankawa Hardware','with its supplier');
  // ---- the accountant opens the project: the office collects both invoices from the drop-box ----
  await h.as('u_acc'); await h.openProject(); await p.waitForTimeout(1500); await h.idle();
  eq((await h.find(new RegExp('^'+SITE+'/iv/'))).length,0,'drop-box emptied');
  const IV=await h.find(new RegExp('^'+PROJ+'/invoices/'),d=>d.from==='store'); eq(IV.length,2,'two store invoices in the office');
  const iv1=IV.find(x=>x.inId===PID); assert(iv1,'invoice of the delivery'); eq([iv1.pid,iv1.name,iv1.by],[PID,'Erbil Tiles delivery 77.pdf','rebin.store'],'linked to its purchase');
  const pu=(await h.store())[PROJ+'/purchases/'+PID]; eq([pu.inv,pu.invTodo],[iv1._k.split('/').pop(),false],'the purchase now has its invoice');
  const iv2=IV.find(x=>!x.inId); eq([iv2.pid,iv2.sup,iv2.amount==null],[null,'Ankawa Hardware',true],'direct delivery: amount still to enter');
  // ---- a team without a storekeeper: the buyer receives in Site control → Store ----
  await h.restore('s8',null,db=>{ withIncoming(db); noStorekeeper(db); });
  await h.as('u_buy'); await h.openProject(); await h.tab('control'); await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(900); await h.idle();
  eq((await arr.locator('.mr-arq').textContent()).trim(),'5','the buyer sees Arriving');
  await arr.locator('[data-act=mrReceive]').click(); await p.waitForTimeout(500); await p.setInputFiles('.modal #mrInvPh',FX+'a.jpg'); await h.modalOk(); await p.waitForTimeout(900); await h.idle();
  eq((await inc()).recvQty,5,'received by the buyer'); eq(await stock(),10,'stock up');
  const IV2=await h.find(new RegExp('^'+PROJ+'/invoices/')); eq(IV2.length,1,'an office receipt puts the invoice straight into the office'); eq([IV2[0].from,IV2[0].pid],['store',PID],'from the store, linked');
  eq((await h.store())[PROJ+'/purchases/'+PID].invTodo,false,'purchase invoice found');
  await h.done('t4_store');
}catch(e){ console.log('FAIL t4_store: '+e.message); await h.b.close(); process.exit(1); } })();
