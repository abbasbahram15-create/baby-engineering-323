// v3.1 final review: Edit belongs to people who may edit the bill. Opening the plan again starts in view mode; and a plan left in
// Edit shows no Edit and moves nothing when the same project is then looked at without the right to edit (the admin's look-only view).
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4';
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,db=>{ db[TEAM+'/rooms/'+LIV].plan={x:0,y:0,rot:0}; }); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600);
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(300); eq(await p.locator('svg.pl-svg.editing').count(),1,'Edit on');
  // back to the list and open the plan again: view mode
  await p.click('[data-act=plClose]'); await p.waitForTimeout(300); await p.click('[data-act=plOpen]'); await p.waitForTimeout(500);
  eq(await p.locator('svg.pl-svg.editing').count(),0,'opening the plan again starts in view mode');
  // Edit on in his own project, then the admin panel: the same project opened as admin (look only) — the plan is still open there
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(300); eq(await p.locator('svg.pl-svg.editing').count(),1,'Edit on again');
  await p.click('[data-act=home]'); await p.waitForTimeout(800); await p.click('[data-act=admin]'); await p.waitForTimeout(900);
  await p.click('[data-act=adminUser][data-id="u_owner"]'); await p.waitForTimeout(900); await p.locator('[data-act=adminOpen]').first().click(); await p.waitForTimeout(2000); await h.idle();
  if(await p.locator('.tab[data-tab="building"]').count()){ await h.tab('building'); }
  if(!(await p.locator('svg.pl-svg').count())){ await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); }
  if(!(await p.locator('svg.pl-svg').count())&&await p.locator('[data-act=plOpen]').count()){ await p.click('[data-act=plOpen]'); await p.waitForTimeout(500); }
  assert(await p.locator('svg.pl-svg').count()===1,'the plan is shown in the admin view');
  eq(await p.locator('svg.pl-svg.editing').count(),0,'admin view (look only): no Edit');
  eq(await p.locator('[data-act=plEdit]').count(),0,'admin view: no Edit button');
  const a=await scr(p,2.5,2), b=await scr(p,6,6); await p.mouse.move(a[0],a[1]); await p.mouse.down(); await p.mouse.move(b[0],b[1],{steps:8}); await p.mouse.up(); await p.waitForTimeout(1200);
  { const pl=(await h.store())[TEAM+'/rooms/'+LIV].plan; eq(JSON.stringify([pl.x,pl.y,pl.rot]),JSON.stringify([0,0,0]),'the room did not move'); }
  await h.done('p8_editguard');
}catch(e){ console.log('FAIL p8_editguard: '+e.message); await h.b.close(); process.exit(1); } })();
