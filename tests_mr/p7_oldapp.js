// v3.1 Task 7: the 3.0 app (someone who hasn't reloaded yet) opens a project that 3.1 has saved plan positions into: no errors, same total
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3';
const withPlan=db=>{ Object.keys(db).filter(k=>/\/rooms\/[^/]+$/.test(k)).forEach((k,i)=>{ db[k].plan={x:i*6,y:0,rot:0}; }); db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:60,y:0,rot:0}];
  db[TEAM+'/floors/'+FLOOR].plan={walls:{'a:1|b:3':{double:false}},dims:[{a:'a:1',b:'b:3'}]}; Object.assign(db[TEAM],{partyDouble:false,wallThk:{outside:0.25,inside:0.1,leaf:0.1,gap:0.05}}); };
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); const t0=await p.textContent('.proj-card .pc-total'); await h.b.close();
  h=await start(); p=h.p; await h.restore('s8',null,withPlan); await h.as('u_owner'); eq(await p.textContent('.proj-card .pc-total'),t0,'same total with 3.1 plan data');
  await h.openProject(); await h.tab('building'); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await h.tab('boq');
  await h.done('p7_oldapp');
}catch(e){ console.log('FAIL p7_oldapp: '+e.message); await h.b.close(); process.exit(1); } })();
