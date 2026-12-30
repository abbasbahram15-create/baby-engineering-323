// OF-9: money paid to a subcontractor in the other currency is taken off his balance at the payment's own rate:
// on the screen, on the saved statement and in the WhatsApp text; the cash book keeps the dollars that went out.
const {start,assert,eq,TEAM}=require('./mr_lib.js'); const HAWRE='oveinpy6j9w396vch';
const flat=t=>String(t||'').replace(/[\u2066-\u2069]/g,'').replace(/[\u00A0\s]+/g,' ').trim();
(async()=>{ const h=await start(); const p=h.p, bad=[]; p.setDefaultTimeout(9000); const ck=(c,m)=>{ if(!c) bad.push(m); };
  const subs=async()=>{ await h.tab('control'); await p.click('[data-act=scView][data-v=subs]'); await p.waitForSelector('.sub-tbl'); await h.idle(); };
  const cell=async n=>flat(await p.textContent(`.sub-tbl tbody tr:first-child td:nth-child(${n})`)); const foot=async n=>flat(await p.textContent(`.sub-tbl tfoot td:nth-child(${n})`));
  const look=async()=>({paid:await cell(5),due:await cell(6),tp:await foot(5),td:await foot(6)});
  const cash=async()=>{ await h.tab('cash'); await p.click('[data-act=cashView][data-v=book]').catch(()=>{}); await p.waitForSelector('.cash-hero'); return flat(await p.locator('.cash-hero b').nth(1).textContent()); };
  const stmt=async()=>{ const n=(await h.downloads()).length; await p.click('[data-act=subStmt]'); await p.waitForFunction(n=>JSON.parse(localStorage.getItem('__dl')||'[]').length>n,n,{timeout:15000}); return flat(Buffer.from((await h.downloads())[n].b64,'base64').toString().replace(/<style>[\s\S]*?<\/style>/,'').replace(/<[^>]+>/g,' ')); };
  const wa=async()=>{ await p.click('[data-act=subWa]'); await p.waitForSelector('.modal #waText'); const t=await p.inputValue('.modal #waText'); await h.closeModals(); return t.split('\n').map(flat); };
  const F=n=>`.modal [data-f="${n}"]`;
  const pay=async(amt,cur,fx)=>{ await p.click('[data-act=subPay]'); await p.waitForSelector(F(0)); await p.fill(F(0),String(amt)); await p.selectOption(F(1),cur); await p.fill(F(2),String(fx)); };
  try{
    await h.restore('s8'); await h.as('u_owner'); await h.openProject();
    ck(await cash()==='IQD 12,234,688','cash book before: '+await cash()); await subs(); ck(/^3,000,000 IQD$/.test(await cell(5))&&/^3,840,000 IQD$/.test(await cell(6)),'before: '+JSON.stringify(await look()));
    // the window says what the payment takes off, before it is saved
    await p.click('[data-act=subPay]'); await p.waitForSelector(F(0)); ck(!await p.locator('.modal .mr-settle').isVisible(),'same currency: no line'); eq(await p.inputValue(F(0)),'3840000','the balance is offered'); await p.selectOption(F(1),'USD');
    ck(await p.locator('.modal .mr-settle').isVisible()&&/IQD 5,049,600,000/.test(flat(await p.textContent('.modal .mr-settle').catch(()=>''))),'dinars left in the box with dollars chosen are not noticed');
    ck(/Paying in the other currency\? Enter the rate you agreed with the subcontractor\./.test(await h.text('.modal')),'hint in the window');
    await p.fill(F(0),'2000'); await p.fill(F(2),''); await p.click('.modal [data-ok]'); await p.waitForTimeout(400); const stays=await p.locator(F(0)).count(); ck(stays===1&&(await h.find(/\/subPays\//)).length===1,'an empty rate was replaced by the rate of today'); if(!stays) { await h.as('u_owner'); await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await subs(); await pay(2000,'USD',1315); }
    await p.fill(F(2),'1315'); ck(flat(await p.textContent('.modal .mr-settle').catch(()=>''))==='Takes IQD 2,630,000 off the balance at this rate','live line: '+flat(await p.textContent('.modal .mr-settle').catch(()=>'(none)'))); await h.modalOk();
    // screen, statement, WhatsApp, cash book
    let v=await look(); ck(/^5,630,000 IQD ?includes \$ 2,000\.00 = IQD 2,630,000$/.test(v.paid)&&/^1,210,000 IQD$/.test(v.due)&&v.tp==='5,630,000 IQD'&&v.td==='1,210,000 IQD','after $ 2,000 at 1,315: '+JSON.stringify(v));
    const row=()=>p.locator('.sub-pays tbody tr',{hasText:'2,000'}); ck(/@ 1,315/.test(flat(await row().textContent().catch(()=>'')))&&/= IQD 2,630,000/.test(flat(await row().textContent().catch(()=>''))),'recent payments');
    let s=await stmt(); ck(/Less paid to date − IQD 5,630,000/.test(s)&&/Balance due IQD 1,210,000/.test(s)&&/\$ 2,000\.00 = IQD 2,630,000 \(1 USD = 1,315 IQD\)/.test(s),'statement: '+s.slice(s.indexOf('Agreed'),s.indexOf('Project manager')));
    let w=await wa(); ck(w.includes('Less paid to date: IQD 5,630,000')&&w[w.indexOf('Less paid to date: IQD 5,630,000')+1]==='$ 2,000.00 = IQD 2,630,000'&&w.includes('*Balance due:* IQD 1,210,000'),'WhatsApp: '+w.slice(4).join(' / '));
    ck(await cash()==='IQD 12,234,688 + $ 2,000.00','the cash book keeps the real money: '+await cash());
    for(let i=0;i<50&&!Object.values(await h.store()).some(x=>x&&x.sum&&x.sum.spent&&x.sum.spent.USD===2000);i++) await p.waitForTimeout(100);   // Home is told a moment after the payment, once the receipts are read again
    await h.as('u_owner'); await p.waitForSelector('.co-k'); ck(/IQD 12,234,688 \+ \$ 2,000\.00/.test(flat(await h.text('.co-k'))),'Home keeps the real money: '+flat(await h.text('.co-k')));
    await h.openProject(); await subs(); v=await look(); ck(/^5,630,000/.test(v.paid)&&/^1,210,000/.test(v.due),'after a reload: '+JSON.stringify(v));
    // Change rate
    if(await p.locator('[data-act=mrRate]').count()!==1) ck(false,'one button "Change rate": '+await p.locator('[data-act=mrRate]').count());
    else { await p.click('[data-act=mrRate]'); await p.waitForSelector('.modal #rtFx'); eq(await p.inputValue('.modal #rtFx'),'1315','the stored rate'); ck(/Only the rate changes\. The money paid stays as recorded\./.test(await h.text('.modal')),'note'); await p.fill('.modal #rtFx','1300'); ck(/Takes IQD 2,600,000 off/.test(flat(await p.textContent('.modal .mr-settle'))),'live line in Change rate'); await h.modalOk();
      v=await look(); ck(/^5,600,000/.test(v.paid)&&/^1,240,000/.test(v.due),'at 1,300: '+JSON.stringify(v)); const x=(await h.find(/\/subPays\//,q=>q.cur==='USD'))[0]; eq([x.amount,x.fx],[2000,1300],'only the rate is written');
      ck((await h.find(/\/log\//,q=>q.action==='Subcontractor payment rate changed'&&/1,315/.test(q.detail)&&/1,300/.test(q.detail))).length>0,'activity log'); }
    // a second one: more than the work done
    await pay(2000,'USD',1315); await h.modalOk(); v=await look(); ck(/^8,230,000/.test(v.paid)&&/−?-?1,390,000 IQD ?overpaid/.test(v.due),'second payment: '+JSON.stringify(v));
    ck(await p.evaluate(()=>window.__ev('computeAlerts().some(a=>/Subcontractor overpaid/.test(a.t))')).catch(()=>false),'the alert "Subcontractor overpaid" does not follow');
    // a payment stored without a rate is named, not converted; the button repairs it
    await h.restore('s8',null,db=>{ db[TEAM+'/subPays/onorate000000001']={subId:HAWRE,amount:500,cur:'USD',date:'2026-12-02',note:'',loc:'pg',by:'shilan.acc',createdAt:1796281200000}; for(let i=0;i<26;i++) db[TEAM+'/subPays/osmall0000000'+(100+i)]={subId:HAWRE,amount:0.001,cur:'IQD',fx:1310,date:'2026-12-04',note:'',loc:'pg',by:'shilan.acc',createdAt:1796281300000+i}; });
    await h.as('u_owner'); await h.openProject(); await subs(); v=await look(); const NO=/\$ 500\.00 is not taken off the balance: no exchange rate is stored with this payment\./;
    ck(/^3,000,000/.test(v.paid)&&/^3,840,000/.test(v.due)&&NO.test(v.paid),'without a rate: '+JSON.stringify(v)); s=await stmt(); ck(NO.test(s)&&/Balance due IQD 3,840,000/.test(s),'statement without a rate'); w=await wa(); ck(NO.test(w.join('\n')),'WhatsApp without a rate');
    ck(await p.locator('.sub-pays [data-act=mrRate]').count()===1,'the button stays in reach behind 25 newer payments');
    if(await p.locator('[data-act=mrRate]').count()){ await p.click('[data-act=mrRate]'); await p.waitForSelector('.modal #rtFx'); await p.fill('.modal #rtFx','1320'); await h.modalOk(); v=await look(); ck(/^3,660,000/.test(v.paid)&&/^3,180,000/.test(v.due),'repaired: '+JSON.stringify(v)); }
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('m2_sub');
  }catch(e){ console.log('FAIL m2_sub: '+e.message+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
