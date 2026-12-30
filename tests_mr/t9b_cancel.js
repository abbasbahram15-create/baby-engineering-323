// Final review fix: the engineer can cancel a line until it is bought, and change its quantity until it is approved or bought
const {start,assert,eq,SITE}=require('./mr_lib.js'); const {withAlerts,A,B,D_}=require('./mr_setup.js');
(async()=>{ const h=await start({phone:true}); const p=h.p; try{
  await h.restore('s8',null,withAlerts);
  const line=id=>p.locator(`#main .mr-line[data-id="${id}"]`); const doc=async id=>(await h.store())[SITE+'/s/'+id];
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq');
  // waiting for approval: quantity can change, line can be cancelled
  assert(await line(D_).locator('[data-act=mrLnQty]').count()===1,'pending line: Change quantity'); assert(await line(D_).locator('[data-act=stCancel]').count()===1,'pending line: Cancel');
  await line(D_).locator('[data-act=mrLnQty]').click(); await p.waitForTimeout(400); await p.fill('.modal #mrLq','5'); await h.modalOk();
  eq((await doc(D_)).qty,5,'pending quantity changed by the engineer');
  // needed today, not bought yet: still his to change or cancel
  assert(await line(B).locator('[data-act=mrLnQty]').count()===1,'to-buy line (no approval needed): Change quantity');
  await line(B).locator('[data-act=stCancel]').click(); await p.waitForTimeout(400); await h.modalOk();
  eq((await doc(B)).status,'cancelled','line cancelled');
  // bought and on its way: neither
  eq(await line(A).locator('[data-act=stCancel], [data-act=mrLnQty]').count(),0,'bought line: no cancel, no change');
  await h.done('t9b_cancel');
}catch(e){ console.log('FAIL t9b_cancel: '+e.message); await h.b.close(); process.exit(1); } })();
