// v3.2 Task 6: a floor with apartments, walls lead — Edit on the floor plan turns its apartments into walls; the two copies'
// facing outside walls are the two leaves of the wall between apartments (double: both counted → 17.92; single: one → 8.96);
// corridor walls drawn on the floor + Room tool → a corridor closed by its own walls and the apartment's wall (not counted
// again); moving the apartment copy away leaves the corridor open (it keeps its area and says so)
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const block=(id,name,o,lvl)=>Object.assign({itemId:id,item:name,unit:'m2',category:'Blockwork & Brickwork',surface:'masonry',basis:'len_h',qtyMode:'auto',quantity:0,
  unitCost:10000,labourRate:2000,cur:'IQD',labCur:'IQD',details:'',roomId:null,unitId:null,floorId:null,total:0,createdAt:Date.now(),opts:Object.assign({len:10,hh:'',waste:0},o)},lvl);
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:9.85,y:0,rot:0}];
  db[TEAM+'/lineItems/owlpartyfloor1']=block('m_block20','Hollow concrete block wall 20 cm',{fromPlan:'party'},{floorId:FLOOR}); };
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<70||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function click(p,x,y,n){ const A=await scr(p,x,y); await p.mouse.click(A[0],A[1],{clickCount:n||1}); await p.waitForTimeout(600); }
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); await p.waitForTimeout(1500); }
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=(e||0.011),m+' (expected '+b+', got '+a+')');
async function floorQty(h,p){ if(await p.locator('svg.pl-svg').count()){ await p.click('[data-act=plClose]'); await p.waitForTimeout(400); }
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(700); await h.idle();
  const t=(await p.locator('tr',{hasText:'Hollow concrete block wall 20 cm'}).first().locator('td.r.num').first().innerText()).split('\n')[0]; return parseFloat(t.replace(/,/g,'')); }
async function floorPlan(h,p,edit){ await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(700);
  if(edit){ await p.click('[data-act=plEdit]'); await p.waitForTimeout(2000); await h.idle(); } }
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await floorPlan(h,p,true);
  const st=await h.store(); assert(Array.isArray((st[TEAM+'/units/'+UNIT].plan||{}).wl),'Edit on the floor plan turned the apartment into walls');
  assert(await p.locator('svg.pl-svg.walled').isVisible(),'the floor is drawn from walls');
  assert(await p.locator('svg.pl-svg .wl-wall.party').count()>=2,'two leaves of the wall between the apartments');
  near(await floorQty(h,p),17.92,0.011,'between apartments, double: 2 × 3.2 × 2.8');
  // one click on a leaf → Single → 8.96
  await floorPlan(h,p,true); const leaf=await p.locator('svg.pl-svg .wl-wall.party').first().getAttribute('data-wall');
  await p.locator(`svg.pl-svg .wl-wall[data-wall="${leaf}"]`).click({force:true}); await p.waitForTimeout(500);
  await p.click('[data-act=wlWallType][data-v=single]'); await p.waitForTimeout(1200);
  near(await floorQty(h,p),8.96,0.011,'single: 3.2 × 2.8');
  // a corridor under the first apartment: three floor walls + the apartment's south wall
  await floorPlan(h,p,true); await p.click('[data-act=wlTool][data-v=wall]'); await p.waitForTimeout(300);
  await click(p,0.5,-0.1); await click(p,0.5,-1.8); await click(p,5,-1.8); await click(p,5,-0.1,2); await p.waitForTimeout(1500);
  const fl=(await h.store())[TEAM+'/floors/'+FLOOR]; eq(((fl.plan||{}).wl||[]).length,3,'three corridor walls saved on the floor');
  const before=new Set(Object.keys(await h.store()));
  await p.click('[data-act=wlTool][data-v=room]'); await p.waitForTimeout(300); await click(p,2.75,-1); await p.waitForTimeout(600);
  await p.fill('.modal [data-f="0"]','Corridor'); await h.modalOk(); await p.waitForTimeout(1800);
  const made=Object.entries(await h.store()).filter(([k,v])=>/\/rooms\/[^/]+$/.test(k)&&!before.has(k)).map(([k,v])=>Object.assign({id:k.split('/').pop()},v));
  eq(made.length,1,'a corridor room'); eq(made[0].unitId||null,null,'on the floor, not in an apartment'); near(made[0].floorAreaM2,4.4*1.55,0.011,'corridor 4.40 × 1.55 (to the apartment wall face)');
  // move the first apartment copy 3 m up: the corridor is left open, keeps its area and is shown open
  await drag(p,[2.75,2.25],[2.75,5.25]); const r=(await h.store())[TEAM+'/rooms/'+made[0].id];
  near(r.floorAreaM2,4.4*1.55,0.011,'the corridor keeps its area'); assert(await p.locator(`svg.pl-svg .pl-room.open[data-room="${made[0].id}"]`).count()===1,'the corridor shows it is not closed');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w4_floor');
}catch(e){ console.log('FAIL w4_floor: '+e.message); await h.b.close(); process.exit(1); } })();
