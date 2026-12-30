// The owner's request: version 32 is shown as 3.2 (30 as 3.0) (and the older ones as 2.9, 2.8 …). Inside, the app still counts 30,
// so "What's new" after an update keeps working.
const {start,assert,eq}=require('./mr_lib.js');
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject();
  const foot=(await p.locator('footer .foot-ver').textContent()).trim();
  assert(/^v3\.2\.2 /.test(foot),'footer shows v3.2.2: '+foot);
  await p.click('[data-act=account]'); await p.waitForTimeout(400);
  const am=(await p.locator('#accMenu .am-ver').textContent()).trim();
  assert(/· Version 3\.2\.2$/.test(am),'account menu shows Version 3.2.2: '+am);
  await p.click('#accMenu [data-am2=new]'); await p.waitForTimeout(600);
  eq((await p.locator('.modal .wn-v').textContent()).trim(),'Version 3.2.2','What\'s new: this version');
  eq((await p.locator('.modal .wn-old summary').allTextContents()).map(s=>s.trim()).join(' | '),'Version 3.2.1 | Version 3.2 | Version 3.1 | Version 3.0 | Version 2.9 | Version 2.8 | Version 2.7 | Version 2.6','What\'s new: the older versions');
  eq(await p.evaluate(()=>localStorage.getItem('babyVerSeen')),'32.2','the version remembered as seen is 32.2 inside');
  await h.done('t9d_version');
}catch(e){ console.log('FAIL t9d_version: '+e.message); await h.b.close(); process.exit(1); } })();
