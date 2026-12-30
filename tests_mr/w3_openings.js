// v3.2 Task 5: doors and windows on walls — conversion keeps every room's wall area; a window placed on the living room's outside
// wall is deducted from the living room only; a door in a shared wall is deducted from both rooms' walls but counted once as
// a door; a window slides along its wall and stops at its end; its size can be changed; deleting it gives the area back
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const doorItem={itemId:'d_solid',item:'Solid-core wooden door (frame + leaf)',unit:'No.',category:'Doors & Windows',surface:'openings',basis:'doors_count',qtyMode:'auto',quantity:0,
  unitCost:100000,labourRate:0,cur:'IQD',labCur:'IQD',details:'',roomId:KIT,unitId:null,floorId:null,total:0,createdAt:Date.now(),opts:{}};
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/lineItems/owldoorkit0001']=Object.assign({},doorItem); };
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<70||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function click(p,x,y){ const A=await scr(p,x,y); await p.mouse.click(A[0],A[1]); await p.waitForTimeout(700); }
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); await p.waitForTimeout(1500); }
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=(e||0.011),m+' (expected '+b+', got '+a+')');
// the rooms table of the apartment: wall net m² of a room, and the door count of the kitchen's door item
async function wallNet(h,p,name){ const tab=p.locator('table',{hasText:'Living room'}).filter({has:p.locator('th')}).first();
  const heads=(await tab.locator('th').allTextContents()).map(t=>t.trim()); const k=heads.findIndex(t=>/wall net/i.test(t));
  const cells=await tab.locator('tr',{hasText:name}).first().locator('td').allTextContents(); return parseFloat(cells[k].replace(/,/g,'')); }
async function list(h,p){ if(await p.locator('svg.pl-svg').count()){ await p.click('[data-act=plClose]'); await p.waitForTimeout(400); } await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(700); await h.idle();
  return {L:await wallNet(h,p,'Living room'),K:await wallNet(h,p,'Kitchen')}; }
async function doorsOfKitchen(h,p){ await p.click(`.tr[data-type=room][data-id="${KIT}"]`); await p.waitForTimeout(700); await h.idle();
  const t=(await p.locator('tr',{hasText:'Solid-core wooden door'}).first().locator('td.r.num').first().innerText()).split('\n')[0]; return parseFloat(t); }
async function plan(h,p){ await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(1500); await h.idle(); }
const ops=async h=>(await h.store())[TEAM+'/units/'+UNIT].plan.op||[];
(async()=>{ let h=await start(); let p=h.p; try{
  await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  const w0=await list(h,p); const d0=await doorsOfKitchen(h,p); eq(d0,1,'the kitchen has 1 door');
  await plan(h,p);   // converts: the rooms' doors and windows go onto the walls
  eq((await ops(h)).filter(o=>o.owner===LIV||o.owner===KIT).length,5,'5 openings on their walls (living: door + 2 windows, kitchen: door + window)'); const n0=(await ops(h)).length;
  let w=await list(h,p); near(w.L,w0.L,0.011,'conversion: living wall area unchanged'); near(w.K,w0.K,0.011,'conversion: kitchen wall area unchanged');
  // a window on the living room's south wall at x = 4.9 (its outside wall): living −1.44; now each room also deducts the
  // door its neighbour has in their shared wall (0.9 × 2.1 = 1.89)
  await plan(h,p); await p.click('[data-act=wlTool][data-v=window]'); await p.waitForTimeout(300); await click(p,4.9,-0.1);
  eq((await ops(h)).length,n0+1,'a window added');
  w=await list(h,p); near(w.L,w0.L-1.44-1.89,0.011,'living: the new window and the kitchen’s door in the shared wall'); near(w.K,w0.K-1.89,0.011,'kitchen: the living room’s door in the shared wall');
  eq(await doorsOfKitchen(h,p),1,'the kitchen still counts 1 door (the living room’s door is not counted again)');
  // slide the window far to the right: it stops at the end of the wall
  await plan(h,p); const win=(await ops(h)).find(o=>o.kind==='window'&&Math.abs(o.w-1.2)<1e-9&&o.owner===LIV&&o.s>3.9);
  await drag(p,[4.9,-0.1],[9,-0.1]); const win2=(await ops(h)).find(o=>o.id===win.id); const wl=(await h.store())[TEAM+'/units/'+UNIT].plan.wl.find(x=>x.id===win2.wall);
  const L=Math.hypot(wl.b[0]-wl.a[0],wl.b[1]-wl.a[1]); assert(win2.s<=L-0.6+1e-6&&win2.s>win.s,'slid right, stopped at the wall end ('+win2.s+' of '+L+')');
  // select it, change its width to 1.5 → living −0.36 more
  const at=[wl.a[0]+(wl.b[0]-wl.a[0])/L*win2.s,wl.a[1]+(wl.b[1]-wl.a[1])/L*win2.s]; await click(p,at[0],at[1]);
  await p.click('[data-act=wlOpSize]'); await p.waitForTimeout(400); await p.fill('.modal [data-f="0"]','1.5'); await h.modalOk(); await p.waitForTimeout(1500);
  w=await list(h,p); near(w.L,w0.L-1.5*1.2-1.89,0.011,'living: the wider window');
  // delete it → back to before it was placed
  await plan(h,p); await click(p,at[0],at[1]); await p.click('[data-act=wlOpDel]'); await p.waitForTimeout(1500);
  w=await list(h,p); near(w.L,w0.L-1.89,0.011,'living: the window removed');
  eq(h.errs.length,0,'no page errors: '+h.errs.join(' | '));
  await h.done('w3_openings');
}catch(e){ console.log('FAIL w3_openings: '+e.message); await h.b.close(); process.exit(1); } })();
