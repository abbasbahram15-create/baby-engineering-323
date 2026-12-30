// screenshots of a realistic apartment in plan and 3D (visual check, not a test)
const {start,TEAM}=require('./mr_lib.js'); const OUT=__dirname+'/../p3d_shots/';
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3';
const P={oha9fc88q9rnifnr4:[0,0],oez9inmvi27bqsqcg:[5.6,0],oiz57543s4tzkzwwg:[0,4.6],o94k4piybt88pj9pa:[0,6.1],ow82eghn4c43ueahb:[4.6,6.1],om26au5rrnb7csp42:[8.7,6.1],oppistrp8samnuq4e:[6.1,3.3],o7ij4d6csdcpbb79u:[8.8,3.3]};
const lay=db=>{ Object.entries(P).forEach(([id,[x,y]])=>{ db[TEAM+'/rooms/'+id].plan={x,y,rot:0}; }); db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:12.55,y:0,rot:0}]; };
const url=process.env.MR_URL;
(async()=>{ const h=await start(); const p=h.p;
  await h.restore('s8',null,lay); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(700);
  await p.locator('.pl-card').screenshot({path:OUT+'d_unit_laid.png'});
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(700); await p.locator('.pl-card').screenshot({path:OUT+'d_floor_laid.png'});
  await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await p.waitForTimeout(800);
  await p.locator('.pl-card').screenshot({path:OUT+'d_3d_floor.png'});
  await p.click('.tr[data-type=project]'); await p.waitForTimeout(500); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await p.waitForTimeout(800);
  await p.locator('.pl-card').screenshot({path:OUT+'d_3d_building.png'});
  console.log(JSON.stringify(await p.evaluate(()=>window.__pl3d))); await h.b.close(); })();
