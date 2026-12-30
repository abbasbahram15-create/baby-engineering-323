const {start,TEAM}=require('./mr_lib.js');
(async()=>{ const h=await start(); const p=h.p;
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('team');
  console.log('switch boxes:', await p.locator('[data-chg=mrSwitch]').count(), '| disabled:', await p.locator('[data-chg=mrSwitch][data-k=mrSteps]').isDisabled());
  await p.uncheck('[data-chg=mrSwitch][data-k=mrSteps]'); await p.waitForTimeout(800);
  const db=await h.store(); console.log('docs with mrSteps:', Object.keys(db).filter(k=>db[k]&&db[k].mrSteps!==undefined));
  console.log('errors', h.errs); await h.b.close(); })();
