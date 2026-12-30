// K11: one rule for what is too small to pay. An invoice or a subcontractor paid in the other currency leaves a few dinars by the rate:
// that is settled, not "Overdue" for ever. 250 dinars or more, and what was paid in its own currency, stays owed.
//   node tests_mr/m4_rest.js [part]
const {assert,eq,job,run,sp,TEAM}=Object.assign({},require('./mr_lib.js'),require('./c_lib.js')); const HAWRE='oveinpy6j9w396vch';
const buy=(db,id,sup,total,cur,pay,o)=>{ db[TEAM+'/purchases/'+id]=Object.assign({mat:'Sand',unit:'m3',qty:10,price:total/10,total,cur,fx:1310,pay:'later',supplier:sup,date:'2026-12-01',due:'2026-12-03',by:'shilan.acc',createdAt:1796281200000},o); (Array.isArray(pay[0])?pay:[pay]).forEach(([amount,c,fx],i)=>{ db[TEAM+'/supPays/'+id+i]={sup,supKey:sup.toLowerCase(),amount,cur:c,fx,forCur:cur,date:'2026-12-0'+(4+i),method:'cash',ref:'',note:'',target:null,by:'shilan.acc',createdAt:1796281300000+i}; }); };
run('m4_rest',{
 async suppliers(on){ const S=await job('s8',{mut:db=>{ buy(db,'p1','Sherko Co',2630100,'IQD',[2000,'USD',1315]); buy(db,'p2','Dara Stone',1234.56,'USD',[1617250,'IQD',1310]); buy(db,'p3','Rebin Steel',2630300,'IQD',[2000,'USD',1315]); buy(db,'p4','Azad Paint',100100,'IQD',[100000,'IQD',1310]);
    // the few dinars of the first invoice are not taken from the payment of the second one
    buy(db,'p5','Karez Sand',2630100,'IQD',[2000,'USD',1315]); buy(db,'p6','Karez Sand',500000,'IQD',[500000,'IQD',1310],{date:'2026-12-02'}); db[TEAM+'/supPays/p60'].createdAt+=9e5; }}); on(S); const {h,p}=S;
  await h.tab('cash'); await p.click('[data-act=cashView][data-v=owed]'); await p.waitForSelector('.mr-owe'); const names=(await p.locator('.mr-owe h3').allTextContents()).map(sp).join(' | ');
  for(const n of ['Sherko Co','Dara Stone','Karez Sand']) assert(!names.includes(n),n+' is still in the list: '+names); for(const n of ['Rebin Steel','Azad Paint']) assert(new RegExp(n+'[^|]*Overdue').test(names),n+' is really owed: '+names);
  eq((await p.locator('.sum-strip').first().locator('b').allTextContents()).map(sp),['IQD 400','2','2'],'the strip');
  const bell=JSON.parse(await S.ev("JSON.stringify(computeAlerts().filter(a=>/overdue/.test(a.t)).map(a=>a.t+' '+a.d))")).map(sp); eq(bell.length,1,'bell'); assert(/overdue: 2/.test(bell[0])&&!/Sherko|Dara/.test(bell[0]),'bell: '+bell[0]);
  const f=await S.paper('mrExportOwed',/xlsx$/), r=f.rows('Unpaid invoices').filter(x=>x&&/Sherko|Dara|Karez|Rebin/.test(String(x[0]))).map(x=>[x[0],x[7],x[8]||'']); eq(r.filter(x=>!/Rebin/.test(x[0])).map(x=>x[1]+x[2]),['0','0','0','0'],'Excel, owed and overdue'); eq(r.find(x=>/Rebin/.test(x[0])).slice(1),[300,'Yes'],'Excel, really owed');
  const day=JSON.parse(await S.ev("(async()=>JSON.stringify(daySummary(await dayData(projects.find(x=>x.id===P.id)||P,'2026-12-05')).lines.map(l=>l.txt)))()")).map(sp).filter(x=>/Owed to suppliers/.test(x)); eq(day,['Owed to suppliers: IQD 400'],'daily summary');
  const cash=await S.ev("JSON.stringify(cashTotals(cashRows()).sp)"); assert(JSON.parse(cash).USD===6000,'the cash book keeps the real money: '+cash); return S; },
 async subs(on){ const pay=(amount,fx)=>db=>{ db[TEAM+'/subPays/x1']={subId:HAWRE,amount,cur:'USD',fx:fx||1315,date:'2026-12-05',note:'',loc:'pg',by:'shilan.acc',createdAt:1796281300000}; };
  // 3,840,000 are due: 2,920 dollars leave 200 dinars, 2,920.30 are 194.5 too much, 2,900 leave 26,500
  for(const [usd,due,over] of [[2920,'0 IQD',0],[2920.3,'0 IQD',0],[2900,'26,500 IQD',0],[2921,'-1,115 IQD',1]]){ const S=await job('s8',{mut:pay(usd)}); on(S); const {h,p}=S, m=usd+' dollars'; await h.tab('control'); await p.click('[data-act=scView][data-v=subs]'); await p.waitForSelector('.sub-tbl'); await h.idle(); const c=sp(await p.textContent('.sub-tbl tbody tr:first-child td:nth-child(6)')); eq(c.replace(/ ?overpaid/,''),due,m+': balance due'); eq(/overpaid/.test(c)?1:0,over,m+': overpaid');
   eq(await S.ev("computeAlerts().filter(a=>/overpaid/.test(a.t)).length"),over,m+': bell'); if(usd===2920){ await p.click('[data-act=subWa]'); await p.waitForSelector('#waText'); const t=sp(await p.inputValue('#waText')); assert(/Balance due:\* IQD 0\b/.test(t),'WhatsApp: '+t.slice(-120)); await h.closeModals(); }
   assert(!h.errs.length,h.errs.join()); await h.b.close(); } return null; }
});
