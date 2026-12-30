// v3.2 Task 3: walls lead — pressing Edit on a 3.1 apartment plan turns it into walls once: no room changes size, the
// total stays the same, the plan is drawn from the walls; the 3.1 app opening the converted project shows it with no errors
const {start,assert,eq,TEAM,URL}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; }); };
const R31=URL.replace(/page(_\w+)?\.html$/,'page_r31.html'); if(R31===URL) throw new Error('no older app beside '+URL);
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,placed); await h.as('u_owner'); const tot0=await p.textContent('.proj-card .pc-total');
  await h.openProject(); await h.tab('building'); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500);
  const roomsOf=st=>Object.entries(st).filter(([k,v])=>/\/rooms\/[^/]+$/.test(k)&&v.unitId===UNIT).map(([k,v])=>[k.split('/').pop(),v]);
  const before=Object.fromEntries(roomsOf(await h.store()).map(([id,r])=>[id,r.floorAreaM2]));
  await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(1800); await h.idle();
  const st=await h.store(), u=st[TEAM+'/units/'+UNIT];
  assert(u.plan&&Array.isArray(u.plan.wl)&&u.plan.wl.length>=7,'the apartment now has walls ('+(u.plan&&u.plan.wl?u.plan.wl.length:0)+')');
  roomsOf(st).forEach(([id,r])=>{ eq(r.floorAreaM2,before[id],'room '+r.name+' keeps its area'); assert(r.plan&&Array.isArray(r.plan.pt),'room '+r.name+' has its room point'); });
  assert(await p.locator('svg.pl-svg.walled').isVisible(),'the plan is drawn from walls');
  assert(await p.locator('svg.pl-svg .wl-wall').count()>=7,'walls drawn'); eq(await p.locator('svg.pl-svg .pl-room').count(),8,'8 rooms drawn');
  assert(/Living room/.test(await p.textContent('svg.pl-svg')),'room names on the plan');
  await p.click('[data-act=plClose]'); await p.waitForTimeout(300); await p.click('[data-act=home]'); await p.waitForTimeout(1200);
  eq(await p.textContent('.proj-card .pc-total'),tot0,'the project total is unchanged');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w1_view (conversion)');
  // the 3.1 app opens the converted project
  const db=st; h=await start({url:R31}); p=h.p; await h.restore('s8',null,d=>{ Object.keys(d).forEach(k=>delete d[k]); Object.assign(d,db); }); await h.as('u_owner');
  eq(await p.textContent('.proj-card .pc-total'),tot0,'3.1 app: same total');
  await h.openProject(); await h.tab('building'); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(800);
  eq(await p.locator('svg.pl-svg .pl-room').count(),8,'3.1 app: the 8 rooms are drawn'); eq(h.errs.length,0,'3.1 app: no page errors: '+h.errs.join(' | '));
  await h.done('w1_view (3.1 app)');
}catch(e){ console.log('FAIL w1_view: '+e.message); await h.b.close(); process.exit(1); } })();
