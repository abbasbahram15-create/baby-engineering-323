// Task 3: request for a job (with own typed materials), approval rule C, approve with changes, reject, both views and their switches
const {start,assert,eq,TEAM,SITE,SP}=require('./mr_lib.js'); const fs=require('fs');
const TASK='ozyjvqy976hbq6f69', PLACE='u:o982g4hyzyqzajntu';
const iso=d=>d.toISOString().slice(0,10); const today=iso(new Date()); const later=iso(new Date(Date.now()+3*864e5));
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8');
  const reqs=async()=>(await h.find(new RegExp('^'+SITE+'/s/'),d=>d.type==='req'&&d.v===30));
  // ---- engineer (site app): start work on the tiling job ----
  await h.as('u_eng'); await h.openProject(); await h.wkTab('tasks');
  await p.click(`[data-act=mrStartWork][data-id="${TASK}"]`); await p.waitForTimeout(600);
  const rows=p.locator('.modal .mr-l'); const n=await rows.count(); assert(n>=3,'job materials listed: '+n);
  const names=await rows.locator('.mr-n').allTextContents(); assert(names.some(x=>/tile/i.test(x)),'tiling materials: '+names.join(', '));
  await rows.nth(1).locator('.mr-on').uncheck(); await rows.nth(0).locator('.mr-q').fill('50');
  await p.fill('.modal #mrNewName','Tile spacers 3 mm'); await p.fill('.modal #mrNewUnit','bag'); await p.fill('.modal #mrNewQty','4'); await p.click('.modal #mrNewAdd');
  eq(await p.inputValue('.modal #mrNeed'),today,'needed by defaults to today');
  await p.fill('.modal #mrNote','Start tiling Monday'); await h.modalOk();
  let R=await reqs(); eq(R.length,n,'one line per ticked material plus the typed one');
  assert(R.every(r=>r.appr==='approved'&&r.grp===R[0].grp&&r.job&&r.job.taskId===TASK&&r.loc===PLACE),'today → approved, one group, tied to the job');
  assert(R.some(r=>r.mat==='Tile spacers 3 mm'&&r.unit==='bag'&&r.qty===4),'typed line saved'); assert(R.some(r=>r.qty===50),'changed quantity saved');
  await h.wkTab('mreq'); let t=await h.text(); assert(/Tile spacers 3 mm/.test(t)&&/(To buy|In store)/.test(t),'card shows lines with where they are');
  // ---- a request for a later day waits for a manager ----
  const newReq=async(need,qty0)=>{ await p.click('[data-act=mrNew]'); await p.waitForTimeout(500); await p.selectOption('.modal #mrPlace',PLACE); await p.waitForTimeout(150); await p.selectOption('.modal #mrTrade','Floor Tiling'); await p.waitForTimeout(250);
    const r=p.locator('.modal .mr-l'); const k=await r.count(); for(let i=2;i<k;i++) await r.nth(i).locator('.mr-on').uncheck();
    // what was already requested here starts unticked: tick the two lines this test wants
    await r.nth(0).locator('.mr-on').check(); await r.nth(0).locator('.mr-q').fill(String(qty0)); await r.nth(1).locator('.mr-on').check(); await r.nth(1).locator('.mr-q').fill('1'); await p.fill('.modal #mrNeed',need); await h.modalOk(); };
  await newReq(later,9); await newReq(later,2);
  R=await reqs(); const pend=R.filter(r=>r.appr==='pending'); eq(pend.length,4,'two later requests × two lines are waiting'); const g2=pend.find(r=>r.qty===9).grp, g3=pend.find(r=>r.qty===2).grp;
  t=await h.text(); assert(/Awaiting approval/.test(t),'engineer sees "Awaiting approval"');
  // ---- engineering manager joins the office link and approves / rejects ----
  const people=JSON.parse(fs.readFileSync(SP+'/guide/state/people.json','utf8')); const dara=people['dara.eng'];
  await h.as('u_dara','#'+dara.link.split('#')[1]); await p.fill('#suName','Dara Rasul'); await p.fill('#suUser','dara.eng'); await p.fill('#suAge','40'); await p.check('#suTerms'); await p.click('#suForm button[type=submit]'); await p.waitForTimeout(1500);
  await p.fill('#jnUser','dara.eng'); await p.fill('#jnCode',dara.code); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(2500);
  if(await p.locator('.proj-card').count()) await h.openProject();
  await h.tab('mreq'); t=await h.text(); assert(/Awaiting your approval|Needs me/.test(t),'manager sees what needs him');
  await p.click(`[data-act=mrApproveOpen][data-grp="${g2}"]`); await p.waitForTimeout(500);
  const l9=pend.find(r=>r.qty===9); await p.fill(`.modal .mr-aq[data-id="${l9._k.split('/').pop()}"]`,'7'); await h.modalOk();
  R=await reqs(); const a9=R.find(r=>r._k===l9._k); eq([a9.appr,a9.qty,a9.qty0,a9.apprBy],['approved',7,9,'dara.eng'],'approved with a changed quantity');
  assert(R.filter(r=>r.grp===g2).every(r=>r.appr==='approved'),'whole request approved');
  await p.click(`[data-act=mrApproveOpen][data-grp="${g3}"]`); await p.waitForTimeout(500); await p.click('.modal #mrRejBtn'); await p.fill('.modal #mrRejNote','Use stock from block B'); await p.click('.modal #mrRejGo'); await p.waitForTimeout(800); await h.idle();
  R=await reqs(); assert(R.filter(r=>r.grp===g3).every(r=>r.appr==='rejected'&&r.rejNote==='Use stock from block B'),'rejected with the reason');
  // a manager's own request for a later day needs no approval
  await newReq(later,3); R=await reqs(); assert(R.filter(r=>r.by==='dara.eng').length>=2&&R.filter(r=>r.by==='dara.eng').every(r=>r.appr==='approved'),'manager request approved at once');
  // ---- engineer sees the change and the rejection ----
  await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq'); t=await h.text();
  assert(/9\s*→\s*7/.test(t)&&/@dara\.eng/.test(t),'engineer sees 9 → 7 by @dara.eng'); assert(/Rejected/.test(t)&&/Use stock from block B/.test(t),'engineer sees the rejection and why');
  // ---- the two switches (project manager) ----
  const storeHas=async()=>{ await h.tab('control'); await p.click('[data-act=scView][data-v=store]'); await p.waitForTimeout(700); return await p.locator('#main [data-act=mrNew]').count(); };
  await h.as('u_owner'); await h.openProject(); assert(await storeHas()>0,'store shows the request button (steps on)');
  await h.tab('team'); await p.uncheck('[data-chg=mrSwitch][data-k=mrSteps]'); await p.waitForTimeout(700);
  eq(await storeHas(),0,'steps off: no request button inside Store'); assert(await p.locator('.tab[data-tab=mreq]').count()===1,'tab still there');
  await h.tab('team'); await p.check('[data-chg=mrSwitch][data-k=mrSteps]'); await p.waitForTimeout(500); await p.uncheck('[data-chg=mrSwitch][data-k=mrTab]'); await p.waitForTimeout(700);
  eq(await p.locator('.tab[data-tab=mreq]').count(),0,'tab off: no Material requests tab'); assert(await storeHas()>0,'Store button back');
  await h.as('u_eng'); await h.openProject(); eq(await p.locator('[data-act=wkTab][data-v=mreq]').count(),0,'site app follows the tab switch');
  await h.wkTab('tasks'); assert(await p.locator('[data-act=mrStartWork]').count()>0,'start-work buttons stay with steps on');
  await h.done('t2_request');
}catch(e){ console.log('FAIL t2_request: '+e.message); await h.b.close(); process.exit(1); } })();
