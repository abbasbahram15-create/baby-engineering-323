// v3.2 Task 10: the site app and older versions with walls — the office's Edit turns the floor into walls and the site copy carries
// the walls, doors/windows and room points; the site app (phone) draws the plan and 3D from the walls, look only (no Edit, no
// tools); the 3.1 and 3.0 apps open the 3.2 project with no errors and the same total
const {start,assert,eq,TEAM,SITE}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:9.85,y:0,rot:0}]; };
const URL=process.env.MR_URL||'', R31=URL.replace(/page(_\w+)?\.html$/,'page_r31.html'), R30=URL.replace(/page(_\w+)?\.html$/,'page_r30.html'); if(R31===URL) throw new Error('no older app beside '+URL);
// B.A.B.Y BOQ (page_boq.html, protected: page_boqpub.html) has no site app and no site copy: those two parts are skipped there; the office part and the older apps run
const BOQ=/page_boq\w*\.html$/.test(URL);
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600);
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(2000); await h.idle(); await p.click('[data-act=plClose]'); await p.waitForTimeout(4500); await h.idle();
  const st=await h.store();
  if(BOQ){ assert(Array.isArray(((st[TEAM+'/units/'+UNIT]||{}).plan||{}).wl),'BOQ: the apartment walls are saved on the project'); await h.done('w7_views (BOQ: office saves the walls)'); }
  else {
  const c0=JSON.parse(st[SITE+'/c0'].s);
  assert(Array.isArray((c0.units.find(u=>u.id===UNIT).plan||{}).wl),'the site copy has the apartment walls'); assert(Array.isArray((c0.units.find(u=>u.id===UNIT).plan||{}).op),'and its doors and windows');
  assert(Array.isArray((c0.floors.find(f=>f.id===FLOOR).plan||{}).wl),'and the floor walls'); assert(c0.rooms.filter(r=>r.unitId===UNIT).every(r=>r.plan&&Array.isArray(r.plan.pt)),'and the room points');
  assert(!/unitCost|labourRate|price/i.test(JSON.stringify(c0.units)+JSON.stringify(c0.floors)),'no prices in the site copy');
  await h.done('w7_views (office publishes the walls)');
  // site engineer on a phone: plan and 3D from the walls, look only
  h=await start({phone:true}); p=h.p; await h.restore('s8',null,db=>{ db[SITE+'/c0'].s=JSON.stringify(c0); }); await h.as('u_eng'); await h.openProject(); await h.wkTab('plan3d');
  await p.selectOption('select[data-chg=plWkSel]','unit:'+UNIT); await p.waitForTimeout(600);
  assert(await p.locator('svg.pl-svg.walled').isVisible(),'site app: the apartment is drawn from its walls'); eq(await p.locator('svg.pl-svg .pl-room').count(),8,'8 rooms');
  eq(await p.locator('[data-act=plEdit]').count(),0,'no Edit'); eq(await p.locator('[data-act=wlTool]').count(),0,'no wall tools');
  await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000});
  const s3=await p.evaluate(()=>window.__pl3d); eq(s3.walled,true,'site 3D is built from the walls'); eq(s3.inView,true,'phone: in the picture');
  eq(h.errs.length,0,'site: no page errors: '+h.errs.join(' | '));
  await h.done('w7_views (site app)');
  }
  // older apps open the 3.2 project: no errors, same total
  let tot=null;
  for(const [U,name] of [[URL,'3.2'],[R31,'3.1'],[R30,'3.0']]){ h=await start({url:U}); p=h.p; await h.restore('s8',null,d=>{ Object.keys(d).forEach(k=>delete d[k]); Object.assign(d,st); }); await h.as('u_owner');
    const t=await p.textContent('.proj-card .pc-total'); if(tot===null) tot=t; else eq(t,tot,'the '+name+' app shows the same total as 3.2');
    await h.openProject(); await h.tab('building'); await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(600); await h.tab('boq'); await p.waitForTimeout(600);
    eq(h.errs.length,0,'the '+name+' app: no page errors: '+h.errs.join(' | ')); await h.done('w7_views ('+name+' app)'); }
}catch(e){ console.log('FAIL w7_views: '+e.message); await h.b.close(); process.exit(1); } })();
