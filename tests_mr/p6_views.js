// v3.1 Task 7: the site app shows Plan & 3D from its own copy (look only, no prices); after a plan edit in the office the
// site copy carries the new positions; a team member who may not edit the bill sees the plan without Edit
const {start,assert,eq,TEAM,SITE}=require('./mr_lib.js'); const {setup}=require('./mr_setup.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
(async()=>{ let h=await start(); let p=h.p; try{
  // office: place the kitchen next to the living room; the site copy is published with the positions (and no prices)
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(300);
  const a=await scr(p,8.5,1.6), b=await scr(p,7.62,1.6); await p.mouse.move(a[0],a[1]); await p.mouse.down(); await p.mouse.move(b[0],b[1],{steps:8}); await p.mouse.up(); await p.waitForTimeout(4500);
  const c0=JSON.parse((await h.store())[SITE+'/c0'].s); const kit=c0.rooms.find(r=>r.id===KIT);
  assert(kit&&kit.plan&&Math.abs(kit.plan.x-5.6)<1e-6,'site copy has the kitchen at x 5.60'); assert(!/unitCost|labourRate|price/i.test(JSON.stringify(c0.rooms)),'no prices in the site copy');
  eq(c0.units.find(u=>u.id===UNIT).repeat,2,'site copy knows the apartment is repeated ×2');
  await h.done('p6_views (office publishes positions)');
  // site engineer (phone): Plan & 3D tab, the floor by default, no Edit; the apartment; 3D
  h=await start({phone:true}); p=h.p; await h.restore('s8',null,db=>{ const c=JSON.parse(db[SITE+'/c0'].s); c.rooms.find(r=>r.id===KIT).plan={x:5.6,y:0,rot:0}; c.rooms.find(r=>r.id===LIV).plan={x:0,y:0,rot:0};
    c.units.find(u=>u.id===UNIT).repeat=2; c.floors.find(f=>f.id===FLOOR).repeat=4; db[SITE+'/c0'].s=JSON.stringify(c); });
  await h.as('u_eng'); await h.openProject(); await h.wkTab('plan3d');
  assert(await p.locator('svg.pl-svg').isVisible(),'site app: the plan is drawn'); eq(await p.locator('svg.pl-svg .pl-room').count(),16,'the floor: 2 apartments × 8 rooms');
  eq(await p.locator('[data-act=plEdit]').count(),0,'no Edit in the site app');
  await p.selectOption('select[data-chg=plWkSel]','unit:'+UNIT); await p.waitForTimeout(500); eq(await p.locator('svg.pl-svg .pl-room').count(),8,'the apartment: 8 rooms');
  assert(await p.locator('svg.pl-svg .pl-wall.inside').count()>=1,'the shared wall shows on the site too');
  await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000});
  await p.selectOption('select[data-chg=plWkSel]','project:'); await p.waitForTimeout(500); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000});
  eq((await p.evaluate(()=>window.__pl3d)).floors,4,'site 3D: the building, 4 storeys');
  await h.done('p6_views (site app)');
  // a team member without the right to edit the bill: the plan, no Edit
  h=await start(); p=h.p; await h.restore('s8',null,setup); await h.as('u_cost'); await h.openProject();
  if(await p.locator('.tab[data-tab="building"]').count()){ await h.tab('building'); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(500);
    assert(await p.locator('svg.pl-svg').isVisible(),'cost control sees the plan'); eq(await p.locator('[data-act=plEdit]').count(),0,'no Edit without the right to edit the bill'); }
  else console.log('note: cost control has no Building tab');
  await h.done('p6_views (look-only member)');
}catch(e){ console.log('FAIL p6_views: '+e.message); await h.b.close(); process.exit(1); } })();
