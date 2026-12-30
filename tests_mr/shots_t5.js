const {start}=require('./mr_lib.js'); const {withIncoming,PID,FX,A}=require('./mr_setup.js');
(async()=>{ const h=await start({phone:true}); const p=h.p; const S=n=>p.screenshot({path:__dirname+'/shots/t5_'+n+'.png'});
  try{ await h.restore('s8',null,withIncoming); await h.as('u_sk'); await h.openProject(); await h.wkTab('store'); await S('arriving');
    await p.click(`#main .mr-arr[data-id="${PID}"] [data-act=mrReceive]`); await p.waitForTimeout(400); await p.fill('.modal #mrRq','5'); await p.setInputFiles('.modal #mrInvPh',FX+'a.jpg'); await p.waitForTimeout(300); await S('receive'); await h.modalOk(); await p.waitForTimeout(800);
    await S('after'); await p.click(`#main [data-act=mrTell][data-ids*="${A}"]`); await p.waitForTimeout(700); await S('wa'); await h.closeModals();
    await h.wkTab('mreq'); await S('reqtab');
  }catch(e){ console.log('ERR',e.message); } await h.b.close(); console.log('done'); })();
