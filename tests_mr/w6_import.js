// v3.2 Task 9: Import from Revit (IFC) — Building & rooms → Import from Revit (IFC): the window explains the Revit export, reads
// the file in the background (the page keeps drawing), previews levels with rooms, walls, doors, windows and what is skipped;
// Import makes a floor per level with its walls, doors and windows and its rooms (number + name, source ifc); Undo takes it back
const {start,assert,eq,TEAM}=require('./mr_lib.js'); const path=require('path'), fs=require('fs');
const MINI=path.join(__dirname,'../boq/tests/fixtures/mini.ifc'), SAMPLE=path.join(__dirname,'../ifc_sample_in/Pacific Continental Residence Sample.ifc');
const lvl=async(p,name)=>p.evaluate(n=>{ const r=[...document.querySelectorAll('.modal .ifc-lvl')].find(x=>x.dataset.level===n); return r?Object.assign({},r.dataset):null; },name);
async function openImport(h,p){ await p.click('.tr[data-type=project]'); await p.waitForTimeout(400); await p.click('[data-act=ifcImport]'); await p.waitForTimeout(400); }
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await openImport(h,p); assert(/File\s*→\s*Export\s*→\s*IFC/.test(await p.textContent('.modal')),'the window says how to export from Revit');
  await p.setInputFiles('.modal input[type=file]',MINI); await p.waitForSelector('.modal .ifc-preview',{timeout:20000});
  const g=await lvl(p,'Ground'); assert(g,'level Ground in the preview'); eq([g.rooms,g.walls,g.doors,g.windows].join(),'1,4,1,0','1 room, 4 walls, 1 door, 0 windows');
  const keys0=new Set(Object.keys(await h.store()));
  await p.click('.modal [data-ok]'); await p.waitForTimeout(3000); await h.idle();
  const st=await h.store(), added=Object.keys(st).filter(k=>!keys0.has(k));
  const fk=added.find(k=>/\/floors\/[^/]+$/.test(k)); assert(fk,'a floor made'); const fl=st[fk], fid=fk.split('/').pop(); eq(fl.name,'Ground','named after the level');
  eq(fl.plan.wl.filter(w=>!w.c).length,4,'its plan has the 4 walls'); eq(fl.plan.op.length,1,'and the door');
  const rk=added.filter(k=>/\/rooms\/[^/]+$/.test(k)); eq(rk.length,1,'one room'); const r=st[rk[0]];
  eq(r.floorId,fid,'on the floor'); eq(r.unitId||null,null,'not in an apartment'); eq(r.name,'01 Living','number and name'); eq(r.source,'ifc','marked as imported');
  assert(Math.abs(r.floorAreaM2-22.04)<0.005,'22.04 m² (got '+r.floorAreaM2+')'); assert(r.plan&&Array.isArray(r.plan.pt),'a room point');
  assert((r.openings||[]).some(o=>o.kind==='door'),'the door is in the room’s list');
  await p.waitForTimeout(800); await p.click('[data-act=undo]'); await p.waitForTimeout(3000); await h.idle();
  const st2=await h.store(); assert(!st2[fk]&&!st2[rk[0]],'Undo removes the import');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w6_import (mini)');
  if(fs.existsSync(SAMPLE)){ h=await start(); p=h.p; await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
    await openImport(h,p);
    await p.evaluate(()=>{ window.__ticks=[]; (function f(){ window.__ticks.push(performance.now()); requestAnimationFrame(f); })(); });
    await p.setInputFiles('.modal input[type=file]',SAMPLE); await p.waitForSelector('.modal .ifc-preview',{timeout:90000});
    const gap=await p.evaluate(()=>{ const t=window.__ticks; let m=0; for(let i=1;i<t.length;i++) m=Math.max(m,t[i]-t[i-1]); return m; });
    assert(gap<=500,'the page kept drawing while reading (longest pause '+Math.round(gap)+' ms)');
    const L1=await lvl(p,'L1'); eq([L1.rooms,L1.walls,L1.doors,L1.windows].join(),'26,68,24,23','L1: 26 rooms, 68 walls, 24 doors, 23 windows');
    const sk=await p.textContent('.modal .ifc-skipped'); assert(/curtain wall[^\n]*2|2[^\n]*curtain wall/i.test(sk),'skipped: 2 curtain walls ('+sk.slice(0,200)+')');
    await p.uncheck('.modal [data-ifc-lv="Roof"]');   // a level can be left out (the Roof level has only parapet walls)
    const keys1=new Set(Object.keys(await h.store())); await p.click('.modal [data-ok]'); await p.waitForTimeout(6000); await h.idle();
    const st3=await h.store(), add3=Object.keys(st3).filter(k=>!keys1.has(k));
    const f3=add3.filter(k=>/\/floors\/[^/]+$/.test(k)).map(k=>Object.assign({id:k.split('/').pop()},st3[k])), l1=f3.find(f=>f.name==='L1'); assert(l1,'floor L1 made');
    assert(!f3.some(f=>f.name==='Roof'),'the level left out is not imported'); eq(f3.length,1,'one floor');
    const rs=add3.filter(k=>/\/rooms\/[^/]+$/.test(k)).map(k=>st3[k]).filter(r=>r.floorId===l1.id); eq(rs.length,26,'26 rooms on L1');
    assert(rs.some(r=>r.name==='04 Kitchen'),'04 Kitchen');
    await p.click(`.tr[data-type=floor][data-id="${l1.id}"]`); await p.waitForTimeout(600); await p.click('[data-act=plOpen]'); await p.waitForTimeout(1500);
    assert(await p.locator('svg.pl-svg.walled').isVisible(),'the L1 plan is drawn from its walls'); eq(await p.locator('svg.pl-svg .pl-room').count(),26,'26 rooms drawn');
    eq(await p.locator('svg.pl-svg .pl-room.open').count(),0,'every room closed by its walls');
    eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
    await h.done('w6_import (Revit sample)'); }
}catch(e){ console.log('FAIL w6_import: '+e.message); await h.b.close(); process.exit(1); } })();
