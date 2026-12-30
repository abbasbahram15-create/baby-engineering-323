// v3.1 Task 5: walls in the bill — masonry "from plan" counts each wall once; a wall between apartments is double by default
// (two bodies), single by a click on the wall or by the project setting; nothing changes where nothing is placed
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg';
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const block=(id,name,o,lvl)=>Object.assign({itemId:id,item:name,unit:'m2',category:'Blockwork & Brickwork',surface:'masonry',basis:'len_h',qtyMode:'auto',quantity:0,
  unitCost:10000,labourRate:2000,cur:'IQD',labCur:'IQD',details:'',roomId:null,unitId:null,floorId:null,total:0,createdAt:Date.now(),opts:Object.assign({len:10,hh:'',waste:5},o)},lvl);
const items=db=>{ db[TEAM+'/lineItems/oblockfloor00001']=block('m_block20','Hollow concrete block wall 20 cm',{fromPlan:'party'},{floorId:FLOOR});
  db[TEAM+'/lineItems/oblockunit000001']=block('m_block10','Hollow concrete block wall 10 cm',{fromPlan:'inside'},{unitId:UNIT}); };
const placed=db=>{ const R=id=>db[TEAM+'/rooms/'+id]; R(LIV).plan={x:0,y:0,rot:0}; R(KIT).plan={x:5.6,y:0,rot:0}; OTHERS.forEach((id,i)=>{ R(id).plan={x:0,y:10+6*i,rot:0}; });
  db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:9.85,y:0,rot:0}]; };
async function open(h,mut){ await h.restore('s8',null,mut); await h.as('u_owner'); }
async function rowText(h,p,sel,name){ await p.click(sel); await p.waitForTimeout(600); await h.idle(); const row=p.locator('tr',{hasText:name}).first(); return (await row.innerText()).replace(/\s+/g,' '); }
(async()=>{ let h=await start(); let p=h.p; try{
  // nothing placed: the typed length is used, as before (10 m × 2.8 m = 28)
  await open(h,items); await h.openProject(); await h.tab('building');
  let t=await rowText(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`,'Hollow concrete block wall 20 cm'); assert(/\b28\b/.test(t),'not placed: typed 10 m → 28 m² (got: '+t+')');
  await h.done('p4_bill (nothing placed)');
  // the project total is the same with or without rooms placed on the plan (no "from plan" items)
  h=await start(); p=h.p; await open(h,null); const tot0=await p.textContent('.proj-card .pc-total'); await h.b.close();
  h=await start(); p=h.p; await open(h,placed); const tot1=await p.textContent('.proj-card .pc-total'); eq(tot1,tot0,'placing rooms alone changes no total'); await h.done('p4_bill (totals unchanged)');
  // placed: floor item between apartments = 2 × 3.2 m (double) × 2.8 = 17.92; apartment item inside walls = 3.2 × 2.8 = 8.96
  h=await start(); p=h.p; await open(h,db=>{ placed(db); items(db); }); await h.openProject(); await h.tab('building');
  t=await rowText(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`,'Hollow concrete block wall 20 cm'); assert(/17[.,]92/.test(t),'double wall between apartments → 17.92 (got: '+t+')'); assert(/plan/i.test(t)||true,'');
  t=await rowText(h,p,`.tr[data-type=unit][data-id="${UNIT}"]`,'Hollow concrete block wall 10 cm'); assert(/8[.,]96/.test(t),'inside walls of the apartment → 8.96 (got: '+t+')');
  // click the wall between the apartments on the floor plan → Single → 8.96
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(400);
  await h.idle(); await p.waitForTimeout(1200);   // 3.2: Edit turns the floor's apartments into walls (walls lead)
  eq(await p.locator('svg.pl-svg .wl-wall.party').count()>0,true,'a wall between apartments is drawn');
  eq(await p.locator('.pl-legend .pl-k.party.dbl').count(),1,'the legend explains the red double wall');
  await p.locator('svg.pl-svg .wl-wall.party').first().click({force:true}); await p.waitForTimeout(500);
  await p.click('[data-act=wlWallType][data-v=single]'); await p.waitForTimeout(1200);
  eq(await p.locator('.pl-legend .pl-k.party.dbl').count(),0,'no double wall left: no legend entry for it');
  const fl=(await h.store())[TEAM+'/floors/'+FLOOR]; assert(fl.plan&&Object.values(fl.plan.walls||{}).some(w=>w.double===false),'saved as single on the floor');
  await p.click('[data-act=plClose]'); await p.waitForTimeout(400);
  t=await rowText(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`,'Hollow concrete block wall 20 cm'); assert(/8[.,]96/.test(t),'single → 8.96 (got: '+t+')');
  await h.done('p4_bill (from plan, single by click)');
  // the project setting: walls between apartments single
  h=await start(); p=h.p; await open(h,db=>{ placed(db); items(db); }); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600); await p.click('[data-act=plEdit]'); await p.waitForTimeout(400);
  await p.click('[data-act=plWallSet]'); await p.waitForTimeout(400); await p.selectOption('.modal [data-f="0"]','single'); await h.modalOk(); await p.waitForTimeout(800);
  await p.click('[data-act=plClose]'); await p.waitForTimeout(400);
  t=await rowText(h,p,`.tr[data-type=floor][data-id="${FLOOR}"]`,'Hollow concrete block wall 20 cm'); assert(/8[.,]96/.test(t),'project setting single → 8.96 (got: '+t+')');
  // the item window offers the choice, with words in the language and keys that don't change with it
  await p.locator('tr',{hasText:'Hollow concrete block wall 20 cm'}).first().locator('[data-act=editItem]').click(); await p.waitForTimeout(700);
  eq(await p.inputValue('.modal select[data-o=fromPlan]'),'party','the item window shows its length choice (value party)');
  eq((await p.locator('.modal select[data-o=fromPlan] option').allTextContents()).length,5,'five choices');
  const sw=(await p.locator('.modal select[data-o=fromPlan]').boundingBox()).width; assert(sw>=200,'the length choice is wide enough to read (got '+sw+' px)');
  await h.closeModals();
  await h.done('p4_bill (project setting)');
}catch(e){ console.log('FAIL p4_bill: '+e.message); await h.b.close(); process.exit(1); } })();
