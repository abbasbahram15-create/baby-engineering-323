// v3.2 Task 7: 3D from walls — once Edit has turned the floor and its apartments into walls, the 3D view is built from the walls:
// one block per wall piece (walls joined at corners, cut at doors and windows: beside, below the window, above the opening) and a
// floor slab per room; the floor shows both apartment copies, the whole building stacks the typical floor 4 times; the whole model
// fits the picture on a computer and on a phone; the living room highlighted in every copy on every floor
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:9.85,y:0,rot:0}]; };
const st=p=>p.evaluate(()=>window.__pl3d?Object.assign({},window.__pl3d):null);
async function waitReady(p){ await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await p.waitForTimeout(300); return st(p); }
async function pick(h,p,sel){ await p.click(sel); await p.waitForTimeout(500); await h.idle(); return waitReady(p); }
async function convert(h,p,kind,id){ await p.click(`.tr[data-type=${kind}][data-id="${id}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600);
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(2000); await h.idle(); await p.click('[data-act=plClose]'); await p.waitForTimeout(400); }
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await convert(h,p,'floor',FLOOR);   // Edit on the floor plan turns the floor and its apartments into walls
  const U=(await h.store())[TEAM+'/units/'+UNIT].plan; assert(Array.isArray(U.wl),'the apartment has walls');
  const nWalls=U.wl.filter(w=>!w.c).length, nOps=(U.op||[]).length; assert(nOps>0,'doors and windows sit on its walls');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400);
  await p.click('[data-act=plTab][data-v="3d"]'); const sU=await waitReady(p);
  eq(sU.walled,true,'the apartment in 3D is built from its walls'); eq(sU.holes,nOps,'every door and window is cut out of its wall');
  assert(sU.shown>=nWalls+nOps,'wall pieces: every wall, plus pieces around each opening ('+sU.shown+' ≥ '+(nWalls+nOps)+')');
  eq(sU.floors,1,'one storey'); eq(sU.inView,true,'computer: the whole apartment is in the picture');
  const sR=await pick(h,p,`.tr[data-type=room][data-id="${LIV}"]`); assert(sR.walled&&sR.shown>0&&sR.shown<sU.shown,'the living room alone: its own walls ('+sR.shown+' < '+sU.shown+')');
  const sF=await pick(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`); eq(sF.walled,true,'the floor is built from walls'); eq(sF.shown,2*sU.shown,'the floor: both copies of the apartment'); eq(sF.holes,2*nOps,'their doors and windows');
  const sP=await pick(h,p,'.tr[data-type=project]'); eq(sP.floors,4,'the whole building: the typical floor 4 times'); eq(sP.shown,4*sF.shown,'4 × the floor'); eq(sP.inView,true,'the building fits the picture');
  await pick(h,p,`.tr[data-type=room][data-id="${LIV}"]`); await p.click('[data-act=pl3dAll][data-v=all]'); const sA=await waitReady(p);
  eq(sA.shown,sP.shown,'whole building shown'); eq(sA.hl,8*sR.shown,'the living room highlighted in 2 apartments × 4 floors');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w5_3d (desktop)');
  h=await start({phone:true}); p=h.p; await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await convert(h,p,'unit',UNIT); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400);
  await p.click('[data-act=plTab][data-v="3d"]'); const sM=await waitReady(p); eq(sM.walled,true,'phone: built from walls'); eq(sM.inView,true,'phone: the whole apartment is in the picture');
  eq(h.errs.length,0,'phone: no page errors: '+h.errs.join(' | '));
  await h.done('w5_3d (phone)');
}catch(e){ console.log('FAIL w5_3d: '+e.message); await h.b.close(); process.exit(1); } })();
