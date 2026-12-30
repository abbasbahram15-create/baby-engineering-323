// v3.1 Task 3: Edit mode — drag a room next to another (snaps to a 10 cm wall), type a temporary dimension (the shared wall moves,
// the neighbour shrinks), add your own dimension between two walls and type it, Undo, and drag on a phone
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg', BED2='ow82eghn4c43ueahb';
const near=(a,b,msg)=>assert(Math.abs(a-b)<1e-6,msg+': expected '+b+', got '+a);
async function openPlan(h,p){ await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); }
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
async function drag(p,from,to){ const a=await scr(p,...from), b=await scr(p,...to); await p.mouse.move(a[0],a[1]); await p.mouse.down(); await p.mouse.move(b[0],b[1],{steps:10}); await p.mouse.up(); await p.waitForTimeout(900); }
const room=async(h,id)=>(await h.store())[TEAM+'/rooms/'+id];
(async()=>{ let h=await start(); let p=h.p; try{
  await openPlan(h,p);
  assert(await p.locator('[data-act=plEdit]').count()===1,'the owner can edit'); await p.click('[data-act=plEdit]'); await p.waitForTimeout(400);
  // Kitchen (shown at x 6.5–10.5) dragged to about 10 cm from the living room (5.5) snaps to x = 5.60
  await drag(p,[8.5,1.6],[7.62,1.6]);
  const k1=await room(h,KIT); near(k1.plan.x,5.6,'kitchen snapped 10 cm from the living room'); near(k1.plan.y,0,'kitchen lined up with the living room');
  assert((await room(h,LIV)).plan,'the other rooms were saved where they were shown');
  assert(await p.locator('svg.pl-svg .pl-wall.inside').count()>=1,'a shared inside wall appears');
  // select the living room: temporary dimensions; type its length 6 → the shared wall moves, the kitchen gets smaller
  await p.click(`.pl-room[data-room="${LIV}"]`,{position:{x:20,y:20}}); await p.waitForTimeout(500);
  assert(await p.locator('.pl-dim.tmp').count()>=2,'temporary dimensions shown');
  eq((await p.textContent('.pl-dim.tmp[data-i="0"] text')).trim(),'5.50','length 5.50 shown');
  await p.click('.pl-dim.tmp[data-i="0"]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="0"]','6'); await h.modalOk(); await p.waitForTimeout(800);
  near((await room(h,LIV)).lengthM,6,'living room length 6'); const k2=await room(h,KIT); near(k2.lengthM,3.5,'kitchen 4 → 3.5'); near(k2.plan.x,6.1,'kitchen starts at 6.10');
  near((await room(h,LIV)).floorAreaM2,27,'living room area follows (6 × 4.5)');
  // your own dimension: living room's left wall to the kitchen's right wall (9.60), typed 9.80 → the kitchen grows to 3.70
  await p.click('[data-act=plTool][data-v=dim]'); await p.waitForTimeout(300);
  await p.click(`rect[data-wall="${LIV}:3:o0"]`); await p.waitForTimeout(400); await p.click(`rect[data-wall="${KIT}:1:o0"]`); await p.waitForTimeout(800);
  eq((await h.store())[TEAM+'/units/'+UNIT].plan.dims.length,1,'dimension saved with the apartment');
  eq((await p.textContent('.pl-dim.own text')).trim(),'9.60','own dimension 9.60');
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(300); await p.click('[data-act=plEdit]'); await p.waitForTimeout(300);   // leave and come back to Edit
  await p.click('.pl-dim.own'); await p.waitForTimeout(300); await p.fill('.modal [data-f="0"]','9.8'); await h.modalOk(); await p.waitForTimeout(800);
  near((await room(h,KIT)).lengthM,3.7,'kitchen grew to 3.70'); eq((await p.textContent('.pl-dim.own text')).trim(),'9.80','own dimension now 9.80');
  // Undo goes back one step
  await p.waitForTimeout(700); await p.click('[data-act=undo]'); await p.waitForTimeout(2500); await h.idle();
  near((await room(h,KIT)).lengthM,3.5,'undo: kitchen back to 3.5'); assert(await p.locator('svg.pl-svg').count()===1,'still on the plan after undo');
  await h.done('p2_edit (desktop)');
  // phone: drag a room with the finger-sized screen
  h=await start({phone:true}); p=h.p; await openPlan(h,p); await p.click('[data-act=plEdit]'); await p.waitForTimeout(400);
  const b0=await room(h,BED2); await drag(p,[18,1.75],[18,4.75]);
  const b1=await room(h,BED2); assert(b1&&b1.plan&&Math.abs(b1.plan.y-3)<0.3,'phone: bedroom 2 moved up about 3 m (got '+(b1&&b1.plan&&b1.plan.y)+')');
  await h.done('p2_edit (phone)');
}catch(e){ console.log('FAIL p2_edit: '+e.message); await h.b.close(); process.exit(1); } })();
