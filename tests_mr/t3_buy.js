// Task 4: the buyer's To buy list, price check with cost control, purchase with invoice photos → one PDF,
// invoice to follow, paid on the spot, and purchases from before v30 still going straight into stock
const {start,assert,eq,SITE,SP}=require('./mr_lib.js'); const fs=require('fs'); const {execFileSync}=require('child_process');
const {setup,PROJ,K,FX,A,B,C}=require('./mr_setup.js');
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8',null,setup);
  const row=id=>p.locator(`.mr-tb[data-id="${id}"]`);
  const purchasesView=async()=>{ await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(900); await h.idle(); };
  const stockOf=async k=>(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.k===k)).reduce((a,m)=>a+(m.type==='in'?m.qty:m.type==='out'?-m.qty:m.type==='adj'?m.qty:0),0);
  const until=async(f,ms)=>{ const t0=Date.now(); while(Date.now()-t0<(ms||6000)){ if(await f()) return true; await p.waitForTimeout(250); } return false; };
  // ---- buyer: To buy shows only what the store can't cover, earliest needed first ----
  await h.as('u_buy'); await h.openProject(); await purchasesView();
  eq((await row(A).locator('.mr-tbq').textContent()).trim(),'5','5 of the 10 bags are in the store: 5 to buy');
  eq((await row(B).locator('.mr-tbq').textContent()).trim(),'4','line B: 4 to buy');
  const order=await p.locator('.mr-tb').evaluateAll(es=>es.map(e=>e.dataset.id)); assert(order.indexOf(A)<order.indexOf(B)&&order.indexOf(B)<order.indexOf(C),'earliest needed first: '+order.join(','));
  assert(await until(async()=>(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='in'&&d.pid==='osandold000000001')).length===1),'a purchase from before v30 went into the store at once');
  await h.tab('mreq'); assert(await p.locator('#main .mr-tb').count()>=3,'the To buy list is also in the Material requests tab'); await purchasesView();
  // ---- ask cost control, two supplier prices and a photo of the quote ----
  await row(A).locator('[data-act=mrAskCheck]').click(); await p.waitForTimeout(500);
  const pq=p.locator('.modal .mr-pq'); await pq.nth(0).locator('.mr-pq-sup').fill('Erbil Tiles Co'); await pq.nth(0).locator('.mr-pq-price').fill('5200');
  await p.click('.modal #mrPqAdd'); await pq.nth(1).locator('.mr-pq-sup').fill('Zagros Supply'); await pq.nth(1).locator('.mr-pq-price').fill('5600');
  await p.setInputFiles('.modal #mrPcPh',FX+'a.jpg'); await p.fill('.modal #mrPcNote','Needed today'); await h.modalOk(); await p.waitForTimeout(500);
  let CK=(await h.find(new RegExp('^'+PROJ+'/pchecks/')))[0]; assert(CK,'price check saved'); const cid=CK._k.split('/').pop();
  eq([CK.status,CK.k,CK.qty,CK.quotes.length,CK.quotes[0].sup,CK.quotes[0].price,CK.quotes[1].price,CK.reqIds,CK.by],['waiting',K,5,2,'Erbil Tiles Co',5200,5600,[A],'saman.buy'],'price check fields');
  assert(CK.photo&&CK.photo.url,'photo of the quote attached'); assert(/Waiting for cost control/.test(await row(A).textContent()),'the task shows the check is waiting');
  // ---- cost control: sees it next to the bill price, the last price paid and the price tracker; answers "Too high" ----
  await h.as('u_cost'); await h.openProject(); await h.tab('mreq'); assert(await p.locator(`#main .mr-chk[data-id="${cid}"]`).count()===1,'the check is in the Material requests tab too');
  await purchasesView(); const ck=p.locator(`.mr-chk[data-id="${cid}"]`); await until(async()=>/4,800/.test(await ck.textContent()));
  let t=(await ck.textContent()).replace(/\s+/g,' ');
  assert(/Erbil Tiles Co/.test(t)&&/5,200/.test(t)&&/Zagros Supply/.test(t)&&/5,600/.test(t),'both supplier prices: '+t);
  assert(/4,500/.test(t),'price in the bill shown: '+t); assert(/4,700/.test(t)&&/Old Grout Shop/.test(t),'last price paid shown: '+t); assert(/4,800/.test(t),'price tracker shown: '+t);
  eq(await p.locator('#main [data-act=mrBuyLine]').count(),0,'cost control has no buy buttons');
  await ck.locator('.mr-ans-in').fill('Ask Zagros for 4,900'); await ck.locator('[data-act=mrCheckAns][data-v=high]').click(); await p.waitForTimeout(700); await h.idle();
  CK=(await h.store())[CK._k]; eq([CK.status,CK.ans,CK.ansBy],['high','Ask Zagros for 4,900','rawa.cost'],'answer saved');
  // ---- buyer sees the answer on the task and buys line A with two invoice photos ----
  await h.as('u_buy'); await h.openProject(); await purchasesView();
  t=(await row(A).textContent()).replace(/\s+/g,' '); assert(/Too high/.test(t)&&/Ask Zagros for 4,900/.test(t),'the answer is on the task: '+t);
  await row(A).locator('[data-act=mrBuyLine]').click(); await p.waitForTimeout(600);
  eq(await p.inputValue('.modal [data-f="0"]'),K,'material filled from the task'); eq(await p.inputValue('.modal [data-f="3"]'),'5','quantity filled from the task');
  assert(await p.locator('.modal input[name=mrPay][value=later]').isChecked(),'Pay later is the default');
  const sups=await p.locator('.modal #mrSupList option').evaluateAll(es=>es.map(e=>e.value)); assert(sups.includes('Old Grout Shop')&&sups.includes('Erbil Tiles Co'),'earlier suppliers offered: '+sups.join(', '));
  await p.fill('.modal [data-f="4"]','5200'); await p.fill('.modal [data-f="7"]','Erbil Tiles Co');
  await p.setInputFiles('.modal #mrInvPh',[FX+'a.jpg',FX+'b.jpg']); await p.waitForTimeout(300);
  const nm=await p.inputValue('.modal #mrInvName'); assert(/^\d{4}-\d\d-\d\d Erbil Tiles Co — Tile grout \(5 kg bag\)\.pdf$/.test(nm),'invoice name from date, supplier and material: '+nm);
  await p.fill('.modal #mrInvName','Grout invoice 1001');
  const up0=(await h.uploads()).length; await h.modalOk(); await p.waitForTimeout(800); await h.idle();
  const ups=(await h.uploads()).slice(up0); eq(ups.map(u=>u.type),['application/pdf'],'one PDF uploaded for the two photos');
  const pdf=SP+'/tests_mr/out_t3.pdf'; fs.writeFileSync(pdf,Buffer.from(ups[0].b64,'base64')); const pc=execFileSync('python3',[SP+'/boq/tests/pdf_check.py',pdf,'2']).toString(); assert(/OK/.test(pc),'PDF check: '+pc);
  let PU=await h.find(new RegExp('^'+PROJ+'/purchases/'),d=>d.v===30); eq(PU.length,1,'one new purchase'); const pa=PU[0], pid=pa._k.split('/').pop();
  eq([pa.pay,pa.qty,pa.price,pa.total,pa.supplier,pa.invTodo,pa.reqIds],['later',5,5200,26000,'Erbil Tiles Co',false,[A]],'purchase fields'); assert(pa.inv,'purchase linked to its invoice');
  const IV=await h.find(new RegExp('^'+PROJ+'/invoices/')); eq(IV.length,1,'one invoice'); const iv=IV[0];
  eq([iv._k.split('/').pop(),iv.pid,iv.from,iv.name,iv.pages,iv.by,iv.sup],[pa.inv,pid,'buyer','Grout invoice 1001.pdf',2,'saman.buy','Erbil Tiles Co'],'invoice record'); assert(iv.url,'invoice url');
  const inc=(await h.store())[SITE+'/in/'+pid]; assert(inc,'incoming record for the storekeeper');
  eq([inc.pid,inc.qty,inc.recvQty,inc.k,inc.reqIds,inc.sup],[pid,5,0,K,[A],'Erbil Tiles Co'],'incoming record fields');
  assert(!/"(price|total|cur|fx|amount|inv)"/.test(JSON.stringify(inc)),'no prices in the site record: '+JSON.stringify(inc));
  eq(await row(A).count(),0,'line A left the To buy list');
  // ---- lines B and C bought together, invoice to follow, added later ----
  await row(B).locator('.mr-tbon').check(); await row(C).locator('.mr-tbon').check(); await p.click('#main [data-act=mrBuyTicked]'); await p.waitForTimeout(600);
  eq(await p.inputValue('.modal [data-f="3"]'),'6','ticked lines add up'); await p.fill('.modal [data-f="4"]','5000'); await p.fill('.modal [data-f="7"]','zagros supply ');
  assert(/Invoice to follow/.test(await p.textContent('.modal #mrInvSt')),'no photo: invoice to follow'); await h.modalOk(); await p.waitForTimeout(600);
  PU=await h.find(new RegExp('^'+PROJ+'/purchases/'),d=>d.v===30&&d.qty===6); eq(PU.length,1,'one purchase for both lines'); const pb=PU[0], pidB=pb._k.split('/').pop();
  eq([pb.invTodo,pb.inv||null,pb.reqIds.slice().sort(),pb.supplier],[true,null,[B,C].sort(),'zagros supply'],'invoice to follow, both lines');
  eq((await h.store())[SITE+'/in/'+pidB].qty,6,'incoming 6');
  assert(/Invoice missing/.test(await p.locator(`[data-act=mrAddInv][data-id="${pidB}"]`).locator('xpath=ancestor::tr').textContent()),'the purchase shows "Invoice missing"');
  await p.click(`[data-act=mrAddInv][data-id="${pidB}"]`); await p.waitForTimeout(500); await p.setInputFiles('.modal #mrInvPh',FX+'b.jpg'); await h.modalOk(); await p.waitForTimeout(800); await h.idle();
  const pb2=(await h.store())[pb._k]; assert(pb2.inv&&pb2.invTodo===false,'invoice added later and linked'); eq((await h.store())[PROJ+'/invoices/'+pb2.inv].pid,pidB,'invoice points at its purchase');
  // ---- paid on the spot without a photo still waits for its invoice ----
  await p.click('#main [data-act=addPurchase]'); await p.waitForTimeout(500);
  await p.selectOption('.modal [data-f="0"]','Sand|m3'); await p.fill('.modal [data-f="3"]','3'); await p.fill('.modal [data-f="4"]','18000'); await p.check('.modal input[name=mrPay][value=now]');
  await h.modalOk(); await p.waitForTimeout(600);
  const ps=(await h.find(new RegExp('^'+PROJ+'/purchases/'),d=>d.v===30&&d.k==='Sand|m3'))[0]; eq([ps.pay,ps.invTodo,ps.reqIds],['now',true,[]],'paid on the spot, invoice missing');
  // ---- reopen: v30 purchases stay out of stock until the storekeeper receives them ----
  await h.as('u_buy'); await h.openProject(); await h.tab('control'); await p.waitForTimeout(2500); await h.idle();
  const v30=(await h.find(new RegExp('^'+PROJ+'/purchases/'),d=>d.v===30)).map(x=>x._k.split('/').pop()); eq(v30.length,3,'three v30 purchases');
  eq((await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='in'&&v30.includes(d.pid))).length,0,'no stock moves for v30 purchases'); eq(await stockOf(K),5,'grout stock still 5');
  await h.done('t3_buy');
}catch(e){ console.log('FAIL t3_buy: '+e.message); await h.b.close(); process.exit(1); } })();
