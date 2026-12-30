// screenshots of the plan for a visual check (not a test)
const {start}=require('./mr_lib.js'); const OUT=__dirname+'/../p3d_shots/';
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3';
(async()=>{ for(const phone of [false,true]){ const h=await start(phone?{phone:true}:{}); const p=h.p;
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(700);
  await p.locator('.pl-card').screenshot({path:OUT+(phone?'m_':'d_')+'unit.png'});
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(700);
  await p.locator('.pl-card').screenshot({path:OUT+(phone?'m_':'d_')+'floor.png'});
  console.log('errors',h.errs||''); await h.b.close(); } })();
