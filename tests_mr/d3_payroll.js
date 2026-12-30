// Line 12: days marked after a week was paid show as "Not paid yet" and can be paid as a difference.
const {start,eq}=require('./mr_lib.js'); const {WEEK,ID,flat,payTools,SITE}=require('./pay_lib.js');
(async()=>{ const h=await start(); const p=h.p, bad=[]; p.setDefaultTimeout(9000); const ck=(c,m)=>{ if(!c) bad.push(m); }; const T=payTools(h);
  const N=s=>+String(s).replace(/[^\d.-]/g,'');
  try{
    await h.restore('s8'); await h.as('u_acc'); await h.openProject(); await T.go(); await T.demo();
    const want={'Hama Rashid':['0.5','15,000','5'],'Karzan Omar':['1','35,000','5'],'Aram Salih':['1','20,000','3.5'],'Bestun Ali':['1','30,000','4'],'Rawand Kareem':['0.5','20,000','3']};
    for(const n in want){ const t=await T.txt(n); ck(t.includes('Not paid yet: '+want[n][0]+(want[n][0]==='1'?' day':' days')+' · IQD '+want[n][1]),n+': no mark for the unpaid days: '+t); ck(N(await T.cell(n,1))===+want[n][2],n+' days paid: '+await T.cell(n,1)); }
    eq(await p.locator('[data-act=payDiff]').count(),5,'buttons "Pay the difference"');
    const before=await T.cash(); eq(before.spent,'IQD 12,234,688','money spent before');
    // one worker
    let q=await T.ask(`[data-act=payDiff][data-w=${ID.hama}]`); ck(/Pay the difference\?/.test(q)&&/Hama Rashid/.test(q)&&/0\.5 days/.test(q)&&/IQD 15,000/.test(q),'question: '+q);
    await p.locator('.modal [data-x]').last().click(); await h.idle(); eq(await T.n(),5,'"Cancel" pays nothing'); await T.ask(`[data-act=payDiff][data-w=${ID.hama}]`); await T.ok();
    eq(await T.n(),6,'stored payments'); const x=(await T.pays(ID.hama))[1]; eq([x.from,x.to,x.days,x.gross,x.deduct,x.net,x.cur,x.extra],[WEEK,'2026-12-04',0.5,15000,0,15000,'IQD',true],'the second payment');
    const row=async m=>{ const t=await T.txt('Hama Rashid'); ck(await T.cell('Hama Rashid',1)==='5.5'&&/165,000 IQD/.test(t)&&/115,000 IQD/.test(t)&&!/Not paid yet/.test(t)&&/Paid/.test(t),m+': '+t); }; await row('after the difference');
    const after=await T.cash(); eq(N(after.spent)-N(before.spent),15000,'money spent rises by'); ck(after.rows.filter(r=>/Wages/.test(r)&&/Hama Rashid/.test(r)).length===2,'two lines "Wages" in the cash book');
    let t=await T.paper(); ck(/Hama Rashid Plaster & Render 5\.5 IQD 30,000 0 IQD 165,000 IQD 50,000 IQD 115,000/.test(t),'printed payroll: '+t.slice(t.indexOf('Hama'),t.indexOf('Hama')+130)); let w=await T.wa(); ck(w.some(l=>/Hama Rashid: 5\.5 days = IQD 115,000 ✓/.test(l)),'WhatsApp: '+w.join(' / '));
    await h.as('u_acc'); await h.openProject(); await T.go(); await T.demo(); await row('after a reload');
    // undo takes the latest payment first
    q=await T.ask('.pay-tbl tbody tr:first-child [data-act=unpay]'); ck(/IQD 15,000/.test(q),'the question of Undo names the payment: '+q); await T.ok(); const left=await T.pays(ID.hama); eq(left.map(y=>y.net),[100000],'undo removes only the difference'); ck(/Not paid yet: 0\.5 days · IQD 15,000/.test(await T.txt('Hama Rashid')),'the mark is back');
    // pay all
    q=await T.ask('[data-act=payAll]'); ck(/5 workers · IQD 120,000/.test(q)&&/Karzan Omar/.test(q),'"Pay all" with only differences: '+q); await T.ok(); eq(await T.n(),10,'payments after "Pay all"'); eq(await p.locator('.pay-gap').count(),0,'no marks left'); eq(N((await T.cash()).spent)-N(before.spent),120000,'paid in total');
    await p.click('[data-act=payAll]'); await p.waitForSelector('.toast'); ck(/Nobody is waiting/.test(await h.toast()),'nothing left to pay'); await h.idle(); eq(await T.n(),10,'nothing is paid twice');
    // a mark taken away afterwards: said, no button
    await p.click(`[data-act=attMark][data-w=${ID.rawand}][data-d="2026-12-03"]`); await h.idle(); t=await T.txt('Rawand Kareem'); await p.waitForTimeout(100);
    ck(/Paid 0\.5 days more than the attendance shows/.test(await T.txt('Rawand Kareem')),'too much paid: '+t); eq(await p.locator('[data-act=payDiff]').count(),0,'no button when too much is paid');
    // an imported payment raises no false mark; a changed wage counts for the difference; somebody who may not pay sees the mark, not the button
    await h.restore('s8',null,db=>{ const k=Object.keys(db).find(k=>k.includes('/wagePays/')&&db[k].workerId===ID.aram); db[k]=Object.assign(db[k],{from:WEEK,to:WEEK,days:0,ot:0,otRate:0,gross:90000,net:90000,imported:'imp1'}); db[Object.keys(db).find(k=>k.endsWith('/workers/'+ID.bestun))].wage=32000; });
    await h.as('u_acc'); await h.openProject(); await T.go(); await T.demo(); ck(!/Not paid yet/.test(await T.txt('Aram Salih')),'an imported payment raises a mark: '+await T.txt('Aram Salih')); ck(/Not paid yet: 1 day · IQD 32,000/.test(await T.txt('Bestun Ali')),'the difference at the wage of today: '+await T.txt('Bestun Ali'));
    // half dinars saved by an older version: the total is the sum of the rows as shown, on the screen, on paper and in the message; the two dates of the week stay in order on a right-to-left paper
    await h.restore('s8',null,db=>{ const k=Object.keys(db).filter(k=>k.includes('/wagePays/')); k.forEach(k=>Object.assign(db[k],{days:1,gross:100000.5,deduct:0,net:100000.5})); const id=k[0]+'b'; db[id]=Object.assign({},db[k[0]],{gross:20000.5,net:20000.5,createdAt:db[k[0]].createdAt+1}); });
    await h.as('u_acc'); await h.openProject(); await T.go(); await T.demo(); const shown=(await p.locator('.pay-tbl tbody tr td:nth-child(7)').allTextContents()).map(N), tot=N(await p.textContent('.pay-tbl tfoot td:nth-child(4)')); eq(shown.length,5,'rows'); eq(tot,shown.reduce((x,y)=>x+y,0),'the total is the sum of the rows shown');
    w=await T.wa(); eq(N(w[w.length-1]),w.filter(l=>l.startsWith('•')).reduce((x,l)=>x+N(l.split('=')[1]),0),'the same in the message'); const spent=N((await T.cash()).spent);
    eq(spent-N(before.spent),tot-(100000+194688+70000+120000+120000),'and in the cash book');
    await p.evaluate(()=>localStorage.setItem('bios_lang','ckb')); await h.as('u_acc'); await h.openProject(); await T.go(); const W2='\u2066'+(await p.evaluate(()=>__ev('payFrom||weekStart()'))).split('-').reverse().map(Number).join('/'); await p.click('[data-act=payWa]'); await p.waitForSelector('.modal #waText'); ck((await p.inputValue('.modal #waText')).includes(W2+' → '),'the week in the Kurdish message'); await h.closeModals();
    const n=(await h.downloads()).length; await p.click('[data-act=payPrint]'); await p.waitForFunction(n=>JSON.parse(localStorage.getItem('__dl')||'[]').length>n,n); ck(Buffer.from((await h.downloads())[n].b64,'base64').toString().includes(W2+' → '),'the week on the Kurdish paper'); await p.click('[data-act=cashView][data-v=book]'); await p.waitForSelector('.cash-tbl'); ck(/\u206628\/11\/2026 → 4\/12\/2026\u2069/.test(await p.textContent('.cash-tbl')),'the week in the Kurdish cash book');
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('d3_payroll');
  }catch(e){ console.log('FAIL d3_payroll: '+e.message+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
