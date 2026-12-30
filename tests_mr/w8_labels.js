// v3.2 final checks: the area written on each room of a walled plan is the room's own area (the number the bill uses), on the
// apartment plan and on the floor plan alike (the guide's apartment: the living room is 24.75 m² → 24.8 on both)
const {start,assert,eq}=require('./mr_lib.js');
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s10a'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  const st=await h.store(), recs=k=>Object.entries(st).filter(([x])=>x.split('/').slice(-2)[0]===k).map(([x,v])=>Object.assign({id:x.split('/').pop()},v));
  const unit=recs('units').find(u=>/^Type A/.test(u.name)), rooms=recs('rooms').filter(r=>r.unitId===unit.id);
  const label=async id=>parseFloat((await p.locator(`svg.pl-svg .pl-ar[data-room="${id}"]`).first().textContent()).replace(/,/g,''));
  await p.click(`.tr[data-type=unit][data-id="${unit.id}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(2200); await h.idle();
  const st2=await h.store(); for(const r of rooms){ const a=st2[Object.keys(st2).find(k=>k.endsWith('/rooms/'+r.id))].floorAreaM2; eq(await label(r.id),Math.round(a*10)/10,'apartment plan: '+r.name+' shows its own area'); }
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(300); await p.click(`.tr[data-type=floor][data-id="${unit.floorId}"]`); await p.waitForTimeout(700);
  if(!(await p.locator('svg.pl-svg').count())){ await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); }
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(2200); await h.idle();
  const st3=await h.store(); for(const r of rooms){ const a=st3[Object.keys(st3).find(k=>k.endsWith('/rooms/'+r.id))].floorAreaM2; eq(await label(r.id),Math.round(a*10)/10,'floor plan: '+r.name+' shows its own area'); }
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w8_labels');
}catch(e){ console.log('FAIL w8_labels: '+e.message); await h.b.close(); process.exit(1); } })();
