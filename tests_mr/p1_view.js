// v3.1 Task 2: the Plan view (look only) for an apartment, a floor and a room; a traced room keeps its outline; viewing writes nothing
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', TR='otraced000000001';
function traced(db){ db[TEAM+'/rooms/'+TR]={name:'Store (traced)',type:'store',floorId:FLOOR,unitId:UNIT,shape:'polygon',source:'cad-trace',wallHeightM:2.8,openings:[],
  polygon:[[512300,7100],[512302.5,7100],[512302.5,7102],[512301,7102],[512301,7103],[512300,7103]],lengthM:2.5,widthM:3,floorAreaM2:6,wallPerimeterM:11,sortOrder:9,createdAt:Date.now()}; }
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8',null,traced); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await h.idle();
  // opening a project of an older version renews the copies for the phones and the client page once, a few seconds later: wait until nothing more is written
  let before=JSON.stringify(await h.store()); for(let i=0,calm=0;i<30&&calm<3;i++){ await p.waitForTimeout(2000); const now=JSON.stringify(await h.store()); calm=now===before?calm+1:0; before=now; }
  await p.click('[data-act=plOpen]'); await p.waitForTimeout(700);
  assert(await p.locator('svg.pl-svg').isVisible(),'plan drawn');
  eq(await p.locator('svg.pl-svg .pl-room').count(),9,'apartment plan: its 9 rooms');
  const pts=(await p.getAttribute(`.pl-room[data-room="${TR}"]`,'points')).trim().split(/\s+/).length; eq(pts,6,'traced room keeps its 6-corner outline');
  assert(await p.locator('svg.pl-svg .pl-wall').count()>0,'walls drawn');
  // the floor: two instances of the apartment (×2)
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(600); await h.idle();
  eq(await p.locator('svg.pl-svg .pl-room').count(),18,'floor plan: 2 apartments × 9 rooms');
  // a room: its apartment, with the room highlighted
  await p.locator('.tr[data-type=room]').first().click(); await p.waitForTimeout(600); await h.idle();
  eq(await p.locator('svg.pl-svg .pl-room').count(),9,'room: shown in its apartment'); eq(await p.locator('svg.pl-svg .pl-room.on').count(),1,'the room is highlighted');
  // the project: pick a floor or apartment
  await p.click('.tr[data-type=project]'); await p.waitForTimeout(500); await h.idle();
  assert(await p.locator('.pl-pick').count()===1,'project: asks to pick a floor or apartment');
  eq(JSON.stringify(await h.store()),before,'looking at the plan writes nothing');
  await p.click('[data-act=plClose]'); await p.waitForTimeout(400); eq(await p.locator('svg.pl-svg').count(),0,'back to the list');
  await h.done('p1_view');
}catch(e){ console.log('FAIL p1_view: '+e.message); await h.b.close(); process.exit(1); } })();
