// v3.1 Task 4: "Make a room here" — click the closed space between rooms → a hall exactly filling it, its walls shared with the
// rooms around (no new outside wall); an open space → a clear message; drag a rectangle → a room of that size
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', MAS='o94k4piybt88pj9pa', BED2='ow82eghn4c43ueahb', BED3='om26au5rrnb7csp42';
const ring=open=>db=>{ const R=id=>db[TEAM+'/rooms/'+id], set=(id,L,W,x,y)=>Object.assign(R(id),{lengthM:L,widthM:W,floorAreaM2:L*W,wallPerimeterM:2*(L+W),plan:{x,y,rot:0}});
  set(LIV,10,3,0,0); set(MAS,10,3,0,7); set(BED2,3,3.8,0,3.1); if(open) set(BED3,3,3.8,30,30); else set(BED3,3,3.8,7,3.1);
  ['oez9inmvi27bqsqcg','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'].forEach((id,i)=>Object.assign(R(id),{plan:{x:14+i*6,y:14,rot:0}})); };
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
async function openPlan(h,p,open){ await h.restore('s8',null,ring(open)); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(400); }
const newRooms=async(h,before)=>Object.entries(await h.store()).filter(([k,v])=>/\/rooms\/[^/]+$/.test(k)&&!before.has(k)).map(([k,v])=>Object.assign({id:k.split('/').pop()},v));
(async()=>{ let h=await start(); let p=h.p; try{
  await openPlan(h,p,false); const before=new Set(Object.keys(await h.store()));
  await p.click('[data-act=plTool][data-v=hall]'); await p.waitForTimeout(300);
  const c=await scr(p,5,5); await p.mouse.click(c[0],c[1]); await p.waitForTimeout(600);
  assert(await p.locator('.modal').count()===1,'asks for the name and type'); await p.fill('.modal [data-f="0"]','Hall');
  await h.modalOk(); await p.waitForTimeout(1200);
  const made=await newRooms(h,before); eq(made.length,1,'one room made');
  const hall=made[0]; assert(Math.abs(hall.floorAreaM2-14.44)<0.15,'hall area ≈ 3.8 × 3.8 (got '+hall.floorAreaM2+')'); eq(hall.unitId,UNIT,'in the apartment'); eq(hall.type,'corridor','type corridor / lobby');
  assert(hall.plan&&Array.isArray(hall.polygon),'placed with its outline');
  eq(await p.locator(`rect.pl-wall.outside[data-wall^="${hall.id}:"]`).count(),0,'no outside wall around the hall');
  assert(await p.locator(`rect.pl-wall.inside[data-wall*="${hall.id}:"]`).count()>=4,'its four sides are shared walls');
  const items=Object.entries(await h.store()).filter(([k,v])=>/\/lineItems\//.test(k)&&v.roomId===hall.id).length; assert(items>0,'typical items added for a corridor');
  await h.done('p3_hall (closed space)');
  // an open space: a clear message, nothing made
  h=await start(); p=h.p; await openPlan(h,p,true); const b2=new Set(Object.keys(await h.store()));
  await p.click('[data-act=plTool][data-v=hall]'); await p.waitForTimeout(300); const c2=await scr(p,5,5); await p.mouse.click(c2[0],c2[1]); await p.waitForTimeout(700);
  assert(/isn.t closed/i.test(await h.toast()),'message: the space isn\'t closed'); eq((await newRooms(h,b2)).length,0,'nothing made');
  // a rectangle dragged where there is no room: a 2 × 1 m room
  const a=await scr(p,15,25), b=await scr(p,17,26); await p.mouse.move(a[0],a[1]); await p.mouse.down(); await p.mouse.move(b[0],b[1],{steps:8}); await p.mouse.up(); await p.waitForTimeout(600);
  assert(await p.locator('.modal').count()===1,'asks for the name'); await p.fill('.modal [data-f="0"]','Lobby'); await h.modalOk(); await p.waitForTimeout(1200);
  const m2=await newRooms(h,b2); eq(m2.length,1,'one room from the rectangle'); assert(Math.abs(m2[0].floorAreaM2-2)<0.01,'2 × 1 m (got '+m2[0].floorAreaM2+')');
  await h.done('p3_hall (open space, rectangle)');
}catch(e){ console.log('FAIL p3_hall: '+e.message); await h.b.close(); process.exit(1); } })();
