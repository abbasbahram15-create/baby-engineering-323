// v3.2 Task 4: editing like Revit on a walled apartment plan — drag a wall (rooms on both sides resize, joined walls stretch),
// pick up a room and move it (it docks, nothing opens), draw a wall (masonry counts it once), make a room in the new space,
// delete the wall (asks to join the rooms), Undo, type a temporary dimension; phone: drag a wall
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const block={itemId:'m_block10',item:'Hollow concrete block wall 10 cm',unit:'m2',category:'Blockwork & Brickwork',surface:'masonry',basis:'len_h',qtyMode:'auto',quantity:0,
  unitCost:10000,labourRate:2000,cur:'IQD',labCur:'IQD',details:'',roomId:null,unitId:UNIT,floorId:null,total:0,createdAt:Date.now(),opts:{len:10,hh:'',waste:0,fromPlan:'inside'}};
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/lineItems/owlblock000001']=Object.assign({},block); };
// a plan point on the screen (scrolled into view first when it is off the screen)
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<70||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); await p.waitForTimeout(1500); }
async function click(p,x,y,n){ const A=await scr(p,x,y); await p.mouse.click(A[0],A[1],{clickCount:n||1}); await p.waitForTimeout(500); }
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=(e||0.011),m+' (expected '+b+', got '+a+')');
async function openPlan(h,p){ await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(1800); await h.idle(); }
const room=async(h,id)=>(await h.store())[TEAM+'/rooms/'+id];
const walls=async h=>(await h.store())[TEAM+'/units/'+UNIT].plan.wl;
// the blockwork quantity as the bill shows it (closes the plan, reads the row, opens the plan again in Edit)
const qtyOf=async(h,p)=>{ await p.click('[data-act=plClose]'); await p.waitForTimeout(400); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(700); await h.idle();
  const t=(await p.locator('tr',{hasText:'Hollow concrete block wall 10 cm'}).first().locator('td.r.num').first().innerText()).split('\n')[0]; const m=t.match(/(\d[\d,]*\.?\d*)/);
  await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(900); return m?parseFloat(m[1].replace(/,/g,'')):NaN; };
(async()=>{ let h=await start(); let p=h.p; try{
  await openPlan(h,p);
  const shared=(await walls(h)).find(w=>Math.abs(w.t-0.1)<1e-9&&Math.abs(w.a[0]-5.55)<1e-6&&Math.abs(w.b[0]-5.55)<1e-6); assert(shared,'the 0.10 m wall between living room and kitchen');
  // 1. drag that wall 0.5 m to the right: living room grows (L-shape: the wall above the kitchen stays), kitchen shrinks
  await drag(p,[5.55,0.4],[6.05,0.4]);   // grabbed below the doors that now sit in this wall
  near((await room(h,LIV)).floorAreaM2,24.75+0.5*3.2,0.011,'living room 24.75 + 0.5 × 3.2'); near((await room(h,KIT)).floorAreaM2,3.5*3.2,0.011,'kitchen 3.5 × 3.2');
  // 2. pick up the kitchen and move it 1 m up: it keeps its size, the living room is unchanged, both closed
  await drag(p,[8,0.6],[8,1.6]);   // grabbed below the temporary dimension of the wall moved in step 1
  near((await room(h,KIT)).floorAreaM2,3.5*3.2,0.011,'kitchen keeps its size'); near((await room(h,LIV)).floorAreaM2,26.35,0.011,'living room unchanged');
  near((await room(h,KIT)).plan.pt[1],2.6,0.011,'the kitchen moved 1 m up');
  eq(await p.locator('svg.pl-svg .pl-room.open').count(),0,'no room left open');
  // 3. draw a wall across the living room at x = 2: masonry "inside walls" counts it once (4.5 m × 2.8 m more)
  const q0=await qtyOf(h,p);
  await p.click('[data-act=wlTool][data-v=wall]'); await p.waitForTimeout(300); await click(p,2,-0.05); await click(p,2,4.55,2); await p.waitForTimeout(1200);
  near((await room(h,LIV)).floorAreaM2,26.35-(1.95*4.5)-0.1*4.5,0.011,'the living room keeps the part with its point');
  near(await qtyOf(h,p)-q0,4.5*2.8,0.06,'masonry from the plan grew by the new wall (4.5 m × 2.8 m)');
  // 4. Room tool in the new space: a room of 1.95 × 4.5
  const before=new Set(Object.keys(await h.store()));
  await p.click('[data-act=wlTool][data-v=room]'); await p.waitForTimeout(300); await click(p,1,2); await p.waitForTimeout(700);
  assert(await p.locator('.modal').count()===1,'asks for the name and type'); await p.fill('.modal [data-f="0"]','Study'); await h.modalOk(); await p.waitForTimeout(1500);
  const made=Object.entries(await h.store()).filter(([k,v])=>/\/rooms\/[^/]+$/.test(k)&&!before.has(k)).map(([k,v])=>Object.assign({id:k.split('/').pop()},v));
  eq(made.length,1,'one room made'); near(made[0].floorAreaM2,1.95*4.5,0.011,'Study 1.95 × 4.5'); assert(made[0].plan&&Array.isArray(made[0].plan.pt),'with a room point');
  // 5. delete the drawn wall: asks to join; Join → one room, the Study's items under the living room
  const drawn=(await walls(h)).find(w=>Math.abs(w.a[0]-2)<1e-6&&Math.abs(w.b[0]-2)<1e-6); assert(drawn,'the drawn wall is saved');
  await click(p,2,2.25); await p.click('[data-act=wlDel]'); await p.waitForTimeout(600);
  assert(/join/i.test(await p.textContent('.modal')),'asks to join the two rooms'); await h.modalOk(); await p.waitForTimeout(1800);
  assert(!(await room(h,made[0].id)),'the Study is joined into the living room'); near((await room(h,LIV)).floorAreaM2,26.35,0.011,'living room back to 26.35');
  // 6. Undo brings the wall and the Study back
  await p.waitForTimeout(1000); await p.click('[data-act=undo]'); await p.waitForTimeout(2500); await h.idle();
  assert((await walls(h)).some(w=>Math.abs(w.a[0]-2)<1e-6&&Math.abs(w.b[0]-2)<1e-6),'undo: the wall is back'); assert(await room(h,made[0].id),'undo: the Study is back');
  // 7. a temporary dimension: select the kitchen's right wall, type the kitchen width 4.0 → the wall moves out
  const kitRight=(await walls(h)).filter(w=>Math.abs(w.a[0]-w.b[0])<1e-6&&w.a[0]>8).sort((a,b)=>b.a[0]-a.a[0])[0]; assert(kitRight,'the kitchen right wall');
  await click(p,kitRight.a[0],(kitRight.a[1]+kitRight.b[1])/2); assert(await p.locator('.pl-dim.tmp').count()>=1,'temporary dimension shown');
  await p.locator('.pl-dim.tmp').first().click(); await p.waitForTimeout(300); const cur=+(await p.inputValue('.modal [data-f="0"]')).replace(',','.');
  near(cur,3.5,0.011,'the kitchen is 3.50 wide'); await p.fill('.modal [data-f="0"]','4'); await h.modalOk(); await p.waitForTimeout(1500);
  near((await room(h,KIT)).floorAreaM2,4*3.2,0.011,'kitchen 4.0 × 3.2 after typing');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w2_edit (desktop)');
  // phone: drag the shared wall with a finger-sized screen
  h=await start({phone:true}); p=h.p; await openPlan(h,p);
  await drag(p,[5.55,0.4],[6.05,0.4]);   // grabbed below the doors that now sit in this wall near((await room(h,KIT)).floorAreaM2,3.5*3.2,0.011,'phone: kitchen 3.5 × 3.2');
  await h.done('w2_edit (phone)');
}catch(e){ console.log('FAIL w2_edit: '+e.message); await h.b.close(); process.exit(1); } })();
