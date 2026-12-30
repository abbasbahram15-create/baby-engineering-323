const {start}=require('./mr_lib.js'); const {withMoney}=require('./mr_setup.js');
(async()=>{ for(const phone of [false,true]){ const h=await start({phone}); const p=h.p; const tag=phone?'phone':'desk'; const S=n=>p.screenshot({path:__dirname+'/shots/t6_'+n+'_'+tag+'.png'});
  try{ await h.restore('s8',null,withMoney); await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800);
    await p.click('[data-act=cashView][data-v=owed]'); await p.waitForTimeout(600); await p.locator('.mr-owe details').first().evaluate(d=>d.open=true); await S('owed');
    await p.locator('.mr-owe [data-act=mrPay]').first().click(); await p.waitForTimeout(400); await S('pay'); await h.closeModals();
    await p.click('[data-act=cashView][data-v=inv]'); await p.waitForTimeout(600); await p.click('[data-act=mrInvF][data-v=all]'); await p.waitForTimeout(300); await S('inv');
    await p.click('[data-act=cashView][data-v=book]'); await p.waitForTimeout(600); await S('book');
    await h.tab('mreq'); await S('mreq');
  }catch(e){ console.log('ERR',tag,e.message); } await h.b.close(); } console.log('done'); })();
