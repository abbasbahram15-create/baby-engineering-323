// Task 2: new permissions with their defaults, phone numbers, site copy contacts, the two switches
const {start,assert,eq,TEAM,SITE}=require('./mr_lib.js');
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('team');
  const mem=async u=>(await h.find(new RegExp('^'+TEAM+'/members/'),d=>d.username===u))[0];
  const dara=await mem('dara.eng'), shilan=await mem('shilan.acc'), hemn=await mem('hemn.site');
  // existing engineering manager: the access window already ticks "Approve material requests"
  await p.click(`[data-act=personEdit][data-id="${dara._k.split('/').pop()}"]`); await p.waitForTimeout(500);
  assert(await p.locator('.modal [data-pp=mrApprove]').isChecked(),'engineering manager has mrApprove by default');
  await p.fill('.modal #pnPhone','+964 750 111 2222'); await h.modalOk();
  const dara2=await mem('dara.eng'); eq(dara2.phone,'+964 750 111 2222','phone saved'); assert(dara2.perms.includes('mrApprove'),'mrApprove saved'); eq(dara2.pv,30,'pv saved');
  // existing accountant gets "Pay suppliers"
  await p.click(`[data-act=personEdit][data-id="${shilan._k.split('/').pop()}"]`); await p.waitForTimeout(500);
  assert(await p.locator('.modal [data-pp=supPay]').isChecked(),'accountant has supPay by default'); await h.closeModals();
  // a new cost controller gets "Check prices"
  await p.click('[data-act=personAdd]'); await p.waitForTimeout(500);
  await p.fill('.modal #pnName','Rawa Cost'); await p.fill('.modal #pnUser','rawa.cost'); await p.selectOption('.modal #pnJob','costCtl'); await p.waitForTimeout(200);
  assert(await p.locator('.modal [data-pp=priceCheck]').isChecked(),'cost control has priceCheck'); await h.modalOk(); await h.closeModals();
  const rawa=await mem('rawa.cost'); assert(rawa&&rawa.perms.includes('priceCheck'),'priceCheck saved for the new cost controller');
  // site engineer phone
  await p.click(`[data-act=personEdit][data-id="${hemn._k.split('/').pop()}"]`); await p.waitForTimeout(500);
  await p.fill('.modal #pnPhone','+964 750 333 4444'); await h.modalOk();
  // the price-free site copy carries phones and the office contacts, without prices
  const c0=(await h.store())[SITE+'/c0']; const site=JSON.parse(c0.s);
  eq((site.members.find(m=>m.username==='hemn.site')||{}).phone,'+964 750 333 4444','engineer phone in site copy');
  const dc=(site.contacts||[]).find(c=>c.name==='Dara Rasul'); assert(dc,'dara in contacts'); eq(dc.phone,'+964 750 111 2222','dara phone in contacts'); eq(dc.can.approve,true,'dara can approve');
  const sc=(site.contacts||[]).find(c=>c.name==='Shilan Omar'); assert(sc&&sc.can.cash===true&&sc.can.approve===false,'accountant flags');
  assert(!/"(price|total|prices|matPrices)"/.test(JSON.stringify(site.contacts)),'no prices in contacts');
  eq(site.mrTab,true,'site copy says the requests tab is on');
  // switches on the Team tab: at least one stays on
  const proj=async()=>(await h.store())[TEAM];
  await p.uncheck('[data-chg=mrSwitch][data-k=mrSteps]'); await p.waitForTimeout(600); eq((await proj()).mrSteps,false,'steps switched off');
  await p.click('[data-chg=mrSwitch][data-k=mrTab]'); await p.waitForTimeout(600); // the app ticks it again at once
  assert((await proj()).mrTab!==false,'refused to switch both off'); assert(await p.locator('[data-chg=mrSwitch][data-k=mrTab]').isChecked(),'tab box ticked again');
  assert(/Keep at least one/.test(await h.toast()),'explains why');
  await p.check('[data-chg=mrSwitch][data-k=mrSteps]'); await p.waitForTimeout(600);
  await p.uncheck('[data-chg=mrSwitch][data-k=mrTab]'); await p.waitForTimeout(800);
  eq((await proj()).mrTab,false,'tab switched off'); eq((await proj()).mrSteps,true,'steps back on');
  eq(JSON.parse((await h.store())[SITE+'/c0'].s).mrTab,false,'site copy follows the switch');
  await h.done('t1_data');
}catch(e){ console.log('FAIL t1_data: '+e.message); await h.b.close(); process.exit(1); } })();
