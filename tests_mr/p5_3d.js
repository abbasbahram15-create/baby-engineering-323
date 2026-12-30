// v3.1 Task 6: the 3D view — loads the 3D library only when opened; shows the part chosen in the list (room < apartment < floor <
// whole building with the floor repeated), "whole building" fades the rest; phone size; no internet → a message, the plan still works
const {start,assert,eq}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4';
const st=p=>p.evaluate(()=>window.__pl3d?Object.assign({},window.__pl3d):null);
async function waitReady(p){ await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await p.waitForTimeout(300); return st(p); }
async function pick(h,p,sel){ await p.click(sel); await p.waitForTimeout(500); await h.idle(); return waitReady(p); }
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  eq(await p.evaluate(()=>typeof THREE),'undefined','the 3D library is not loaded before the 3D view is opened');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400);
  await p.click('[data-act=plTab][data-v="3d"]'); const sU=await waitReady(p);
  assert(await p.locator('canvas.pl-3d').isVisible(),'3D drawn'); eq(sU.inView,true,'computer: the whole apartment is in the picture'); assert(sU.shown>0,'walls shown for the apartment'); eq(sU.floors,1,'one storey');
  const sR=await pick(h,p,`.tr[data-type=room][data-id="${LIV}"]`); assert(sR.shown>0&&sR.shown<sU.shown,'a room shows fewer walls than its apartment ('+sR.shown+' < '+sU.shown+')');
  const sF=await pick(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`); assert(sF.shown>sU.shown,'the floor (two apartments) shows more than one apartment');
  const sP=await pick(h,p,'.tr[data-type=project]'); eq(sP.floors,4,'the whole building: the typical floor stacked 4 times'); eq(sP.shown,4*sF.shown,'4 × the floor');
  // whole building with the living room highlighted (in every copy of the apartment, on every floor), the rest faded
  await pick(h,p,`.tr[data-type=room][data-id="${LIV}"]`); await p.click('[data-act=pl3dAll][data-v=all]'); const sA=await waitReady(p);
  eq(sA.shown,sP.shown,'whole building shown'); assert(sA.hl>0&&sA.hl<sA.shown,'the room highlighted, the rest faded ('+sA.hl+' of '+sA.shown+')');
  eq(sA.hl,8*sR.shown,'the room in 2 apartments × 4 floors');
  await h.done('p5_3d (desktop)');
  // phone
  h=await start({phone:true}); p=h.p; await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400); await p.click('[data-act=plTab][data-v="3d"]'); await waitReady(p);
  const bb=await p.locator('canvas.pl-3d').boundingBox(); assert(bb.width>=300&&bb.height>=250,'phone: 3D fills the width ('+bb.width+'×'+bb.height+')');
  eq((await st(p)).inView,true,'phone: the whole apartment is in the picture (narrow screen)');
  await h.done('p5_3d (phone)');
  // no internet for the 3D library: a clear message; the plan still works
  h=await start(); p=h.p; await p.route(/three\.min\.js/,r=>r.abort()); await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(400); await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForTimeout(2500);
  assert(/internet/i.test(await p.textContent('.pl-3d-msg')),'message about the internet');
  await p.click('[data-act=plTab][data-v=plan]'); await p.waitForTimeout(500); assert(await p.locator('svg.pl-svg').isVisible(),'the plan still works');
  await h.done('p5_3d (offline)');
}catch(e){ console.log('FAIL p5_3d: '+e.message); await h.b.close(); process.exit(1); } })();
