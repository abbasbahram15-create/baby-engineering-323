// Final review fix (2): a line stays "bought" after its purchase arrives — the engineer can no longer cancel it or change
// its quantity (spec: "cancel a line until it is bought, change quantities until it is approved or bought"), in either view.
const {start,assert,eq}=require('./mr_lib.js'); const {withAlerts,A,PID}=require('./mr_setup.js');
(async()=>{ const h=await start({phone:true}); const p=h.p; try{
  await h.restore('s8',null,withAlerts);
  // the storekeeper receives the purchase made for line A: line A is now in the store
  await h.as('u_sk'); await h.openProject(); await h.wkTab('store');
  await p.locator(`#main .mr-arr[data-id="${PID}"] [data-act=mrReceive]`).click(); await p.waitForTimeout(500); await h.modalOk(); await p.waitForTimeout(500);
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq');
  const line=p.locator(`#main .mr-line[data-id="${A}"]`);
  assert(/Bought/.test(await line.innerText())&&/Arrived/.test(await line.innerText()),'line A shows Bought and Arrived');
  eq(await line.locator('[data-act=stCancel], [data-act=mrLnQty]').count(),0,'bought and arrived: no Cancel, no Change quantity (Requests tab)');
  await h.wkTab('store');
  eq(await p.locator(`#main [data-act=stCancel][data-id="${A}"]`).count(),0,'bought and arrived: no Cancel (Store tab list)');
  await h.done('t9c_bought');
}catch(e){ console.log('FAIL t9c_bought: '+e.message); await h.b.close(); process.exit(1); } })();
