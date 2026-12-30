// Task 6: the accountant — invoices (check, enter amounts), unpaid invoices per supplier and currency,
// paying suppliers (oldest first), the cash book counting only money really paid, Excel, Documents → Invoices
const {start,assert,eq,SP}=require('./mr_lib.js'); const fs=require('fs'); const {execFileSync}=require('child_process');
const {withMoney,PROJ,P1,P2,P3,P4,I1,I3,I4}=require('./mr_setup.js');
const N=s=>Number(String(s).replace(/[^\d.-]/g,''));
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8',null,withMoney);
  const cashView=async v=>{ await p.click(`[data-act=cashView][data-v=${v}]`); await p.waitForTimeout(600); await h.idle(); };
  const rows=async()=>p.locator('.cash-tbl tbody tr').evaluateAll(trs=>trs.map(tr=>[...tr.children].map(td=>td.textContent.replace(/\s+/g,' ').trim())));
  const owe=k=>p.locator(`.mr-owe[data-k="${k}"]`);
  // ---- accountant: the cash book counts only what was really paid ----
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await h.idle();
  let R=await rows(); const mats=R.filter(r=>r[1]==='Materials');
  assert(!mats.some(r=>/erbil\s+cement/i.test(r[2])),'pay-later purchases are not money spent yet: '+mats.map(r=>r[2]).join(' | '));
  assert(mats.some(r=>/Kurdistan Paints/.test(r[2])&&N(r[4])===200),'paid on the spot counts'); assert(mats.some(r=>/Old Shop/.test(r[2])&&N(r[4])===300),'purchases from before v30 count as paid');
  // ---- Invoices: the store's invoice needs its amount ----
  await cashView('inv'); await p.click('[data-act=mrInvF][data-v=enter]'); await p.waitForTimeout(400);
  eq(await p.locator('#main .mr-iv').evaluateAll(es=>es.map(e=>e.dataset.id)),[I4],'Amount to enter: the store invoice');
  await p.click(`[data-act=mrInvEdit][data-id="${I4}"]`); await p.waitForTimeout(400);
  await p.fill('.modal #ivAmt','50'); await p.selectOption('.modal #ivCur','USD'); await p.fill('.modal #ivSup','Sulaimani Supply'); await h.modalOk();
  let D=await h.store(); eq([D[PROJ+'/invoices/'+I4].amount,D[PROJ+'/invoices/'+I4].cur],[50,'USD'],'amount entered');
  // ---- Unpaid invoices: per supplier and currency; names typed two ways group together ----
  await cashView('owed');
  let t=(await owe('erbil cement|IQD').textContent()).replace(/\s+/g,' '); assert(/1,500/.test(await owe('erbil cement|IQD').locator('.mr-owed').textContent()),'Erbil Cement owes 1,500: '+t);
  assert(/50/.test(await owe('sulaimani supply|USD').locator('.mr-owed').textContent()),'Sulaimani Supply owes $50');
  assert(await owe('erbil cement|IQD').evaluate(e=>e.classList.contains('overdue')),'pay-by date passed: overdue'); assert(/Overdue/.test(t),'says Overdue');
  eq(await p.locator('.mr-owe[data-k^="kurdistan"]').count(),0,'paid on the spot owes nothing');
  assert(await p.locator(`.mr-miss[data-id="${P2}"]`).count()===1,'purchase missing its invoice is listed'); assert(await p.locator(`[data-act=mrRemindInv][data-id="${P2}"]`).count()===1,'with a reminder for the buyer');
  // ---- pay 1,200 to Erbil Cement: oldest first ----
  await owe('erbil cement|IQD').locator('[data-act=mrPay]').first().click(); await p.waitForTimeout(400);
  eq(await p.inputValue('.modal #spCur'),'IQD','currency of the row'); await p.fill('.modal #spAmt','1200'); await p.selectOption('.modal #spMethod','bank'); await p.fill('.modal #spRef','TR-55'); await h.modalOk();
  const SP_=(await h.find(new RegExp('^'+PROJ+'/supPays/')))[0]; assert(SP_,'supplier payment saved');
  eq([SP_.sup,SP_.cur,SP_.amount,SP_.method,SP_.ref,SP_.target||null,SP_.by],['Erbil Cement','IQD',1200,'bank','TR-55',null,'shilan.acc'],'payment fields');
  assert(/300/.test(await owe('erbil cement|IQD').locator('.mr-owed').textContent()),'owed 300 after paying 1,200');
  const it=id=>p.locator(`.mr-oi[data-id="p:${id}"]`); assert(/Paid/.test(await it(P1).textContent()),'first invoice paid in full');
  assert(/200/.test(await it(P2).locator('.mr-oi-paid').textContent()),'second invoice: 200 paid');
  await cashView('book'); R=await rows(); const sp=R.filter(r=>r[1]==='Supplier payments'); eq(sp.length,1,'one supplier payment in the cash book'); eq(N(sp[0][4]),1200,'money out 1,200'); assert(/Erbil Cement/.test(sp[0][2]),'names the supplier');
  assert(/Owed to suppliers/.test(await h.text()),'cash book shows what is owed to suppliers'); assert(/300/.test(await p.locator('.mr-owed-card').textContent()),'IQD 300 owed');
  // ---- the invoice says 950, not 1,000: amount differs, owed recalculated ----
  await cashView('inv'); await p.click('[data-act=mrInvF][data-v=all]'); await p.waitForTimeout(300); await p.click(`[data-act=mrInvEdit][data-id="${I1}"]`); await p.waitForTimeout(400); await p.fill('.modal #ivAmt','950'); await h.modalOk();
  await p.click('[data-act=mrInvF][data-v=differs]'); await p.waitForTimeout(300); eq(await p.locator('#main .mr-iv').evaluateAll(es=>es.map(e=>e.dataset.id)),[I1],'amount differs');
  await cashView('owed'); assert(/250/.test(await owe('erbil cement|IQD').locator('.mr-owed').textContent()),'owed 1,450 − 1,200 = 250');
  // ---- checked marks stay ----
  await cashView('inv'); await p.click('[data-act=mrInvF][data-v=check]'); await p.waitForTimeout(300); await p.click(`[data-act=mrInvCheck][data-id="${I3}"]`); await p.waitForTimeout(500); await h.idle();
  D=await h.store(); eq([D[PROJ+'/invoices/'+I3].checked,D[PROJ+'/invoices/'+I3].checkedBy],[true,'shilan.acc'],'checked by the accountant');
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await cashView('inv'); await p.click('[data-act=mrInvF][data-v=check]'); await p.waitForTimeout(300);
  eq(await p.locator(`#main .mr-iv[data-id="${I3}"]`).count(),0,'a checked invoice leaves To check');
  // ---- Excel: unpaid invoices and payments ----
  await cashView('owed'); const d0=(await h.downloads()).length; await p.click('[data-act=mrExportOwed]'); await p.waitForTimeout(1200);
  const dl=(await h.downloads()).slice(d0); eq(dl.length,1,'one file'); assert(/Unpaid invoices.*\.xlsx$/.test(dl[0].filename),'file name: '+dl[0].filename);
  const xf=SP+'/tests_mr/out_t5.xlsx'; fs.writeFileSync(xf,Buffer.from(dl[0].b64,'base64'));
  const sheets=execFileSync('python3',['-c','import openpyxl,sys;wb=openpyxl.load_workbook(sys.argv[1]);print("|".join(wb.sheetnames))',xf]).toString().trim(); eq(sheets,'Unpaid invoices|Supplier payments','both sheets');
  // ---- Documents → Invoices, for someone who sees documents ----
  await h.as('u_buy'); await h.openProject(); await h.tab('docs'); await p.click('[data-act=docFolder][data-v=Invoices]'); await p.waitForTimeout(500);
  eq((await p.locator('#main .doc-c').count()),3,'three invoice PDFs'); assert(/2026-12-01 Erbil Cement — Cement\.pdf/.test(await h.text()),'listed by name');
  // ---- line 23: a dollar invoice paid in dinars (and the window "Change rate", decision 33) ----
  await h.restore('s8',null,db=>{ withMoney(db); const now=Date.now();
    const st=(id,sup,total,o)=>{ db[PROJ+'/purchases/'+id]=Object.assign({k:'Steel|kg',mat:'Steel',unit:'kg',qty:1000,price:total/1000,total,cur:'USD',fx:1310,supplier:sup,date:'2026-10-20',v:30,pay:'later',due:'2026-11-01',reqIds:[],inv:null,invTodo:false,note:'',by:'saman.buy',createdAt:now-5e6},o||{}); };
    st('osteel0000000001','Erbil Steel',1000); st('osteel0000000002','Zagros Steel',1000); st('osteel0000000003','Duhok Steel',500);
    const pay=(id,sup,o)=>{ db[PROJ+'/supPays/'+id]=Object.assign({sup,supKey:sup.toLowerCase(),cur:'IQD',amount:1310000,fx:1315,date:'2026-11-20',method:'cash',ref:'',note:'',target:null,by:'shilan.acc',createdAt:now-4e6},o); };
    pay('ospay00000000001','Zagros Steel',{target:'p:osteel0000000002'}); pay('ospay00000000002','Duhok Steel',{amount:655000,fx:null,target:'p:osteel0000000003'}); });
  const sp1=t=>String(t).replace(/[\u00A0\s]+/g,' '), cashOut=async re=>{ await cashView('book'); return (await rows()).filter(r=>r[1]==='Supplier payments'&&re.test(r[2])).map(r=>r.join('|')); };
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await cashView('owed');
  eq(sp1(await owe('zagros steel|USD').locator('.mr-owed').textContent()),'3.8 $','a payment saved by 3.2 settles its invoice at its stored rate'); eq(await owe('zagros steel|IQD').count(),0,'no stray dinar credit');
  await owe('erbil steel|USD').locator('[data-act=mrPay]').first().click(); await p.waitForSelector('.modal #spAmt');
  assert(!await p.locator('.modal .mr-settle').isVisible(),'same currency: no line'); assert(/Paying in the other currency\? Enter the rate you agreed with the supplier\./.test(await h.text('.modal')),'hint');
  await p.selectOption('.modal #spCur','IQD'); await p.fill('.modal #spAmt','1310000'); await p.fill('.modal #spFx','1315'); eq(sp1(await p.textContent('.modal .mr-settle')),"Settles $ 996.20 of this supplier's invoices at this rate",'live line at 1,315');
  await p.fill('.modal #spFx',''); await p.click('.modal [data-ok]'); await p.waitForTimeout(300); eq([await p.locator('.modal #spFx').count(),(await h.find(/\/supPays\//)).length],[1,2],'no rate: refused, the window stays');
  await p.fill('.modal #spFx','1310'); eq(sp1(await p.textContent('.modal .mr-settle')),"Settles $ 1,000.00 of this supplier's invoices at this rate",'live line at 1,310'); await h.modalOk();
  const S23=(await h.find(/\/supPays\//,x=>x.sup==='Erbil Steel'))[0]; eq([S23.cur,S23.amount,S23.fx,S23.forCur],['IQD',1310000,1310,'USD'],'the money really paid, its rate, and the currency of the debt');
  eq(await p.locator('.mr-owe[data-k^="erbil steel"]').count(),0,'nothing owed to Erbil Steel, in no currency');
  const pr=sup=>p.locator('.mr-pays tr',{hasText:sup}); assert(/1,310,000 IQD ?= \$ 1,000\.00/.test(sp1(await pr('Erbil Steel').textContent())),'second line under the payment: '+sp1(await pr('Erbil Steel').textContent()));
  // a payment without a stored rate is named and never converted
  assert(/IQD 655,000 is not taken off the balance: no exchange rate is stored with this payment\./.test(sp1(await pr('Duhok Steel').textContent())),'named: '+sp1(await pr('Duhok Steel').textContent())); eq(sp1(await owe('duhok steel|USD').locator('.mr-owed').textContent()),'500 $','still owed 500');
  assert((await cashOut(/Erbil Steel/)).join().includes('1,310,000'),'the cash book shows the dinars that went out');
  // Change rate
  const was=await cashOut(/Zagros Steel/); await cashView('owed'); await pr('Zagros Steel').locator('[data-act=mrRate]').click(); await p.waitForSelector('.modal #rtFx'); eq(await p.inputValue('.modal #rtFx'),'1315','the stored rate');
  assert(/Only the rate changes\. The money paid stays as recorded\./.test(await h.text('.modal')),'note'); await p.fill('.modal #rtFx','1310'); assert(/\$ 1,000\.00/.test(sp1(await p.textContent('.modal .mr-settle'))),'live line'); await h.modalOk();
  eq(await p.locator('.mr-owe[data-k^="zagros steel"]').count(),0,'paid in full at the corrected rate'); D=await h.store(); eq([D[PROJ+'/supPays/ospay00000000001'].fx,D[PROJ+'/supPays/ospay00000000001'].amount],[1310,1310000],'only the rate changed'); eq(await cashOut(/Zagros Steel/),was.map(x=>x.replace('@ 1,315','@ 1,310')),'the cash-book row is the same, with the corrected rate');
  assert((await h.find(/\/log\//,x=>x.action==='Supplier payment rate changed'&&/1,315/.test(x.detail)&&/1,310/.test(x.detail))).length>0,'activity log with old and new rate');
  await cashView('owed'); await pr('Duhok Steel').locator('[data-act=mrRate]').click(); await p.waitForSelector('.modal #rtFx'); eq(await p.inputValue('.modal #rtFx'),'','no rate is offered as if it were stored'); await p.fill('.modal #rtFx','1310'); await h.modalOk(); eq(await p.locator('.mr-owe[data-k^="duhok steel"]').count(),0,'with a rate it settles');
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await cashView('owed'); eq(await p.locator('.mr-owe[data-k*="steel"]').count(),0,'after a reload: the same');
  await h.as('u_cost'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await cashView('owed'); eq([await p.locator('.mr-pays').count(),await p.locator('[data-act=mrRate]').count()],[1,0],'without "Pay suppliers" no button');
  await h.done('t5_money');
}catch(e){ console.log('FAIL t5_money: '+e.message); await h.b.close(); process.exit(1); } })();
