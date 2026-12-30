const {start,SITE}=require('./mr_lib.js');
(async()=>{ const h=await start(); const p=h.p;
  await h.restore('s8'); await h.as('u_eng'); await h.openProject(); await h.wkTab('tasks');
  await p.click('[data-act=mrStartWork][data-id="ozyjvqy976hbq6f69"]'); await p.waitForTimeout(600); await h.modalOk();
  await h.wkTab('mreq'); console.log('TEXT:', (await h.text()).slice(0,700)); console.log('errs',h.errs); await h.b.close(); })();
