// SI-4: progress = value of the work done / value of all the work, a repeated apartment counted as many times as it is built.
// State villa1: a villa with one slab for the whole building (6,311,200, reported 100 %) and Type A twice on each of two floors; client link; a draft certificate at 0 %.
const {start,assert,eq}=require('./mr_lib.js');
const T='t/vg682jjb3xjbvir8ssu6/x/meta', CL='sh/s7iyjr68jdqu4bdpdmmq/x/meta', SITE='w/hnp8pzypmdb2tt5da4z5/x/', CLIENT='#c-s7iyjr68jdqu4bdpdmmq';
const until=async(h,f,ms)=>{ for(const t=Date.now();;){ const v=f(await h.store()); if(v||Date.now()-t>(ms||15000)) return v; await h.p.waitForTimeout(250); } };
const ring=async(h,sel)=>{ await h.p.waitForSelector(sel||'#main .ring b',{timeout:15000}); return h.text(sel||'#main .ring b'); };
const rows=h=>h.p.evaluate(()=>[...document.querySelectorAll('table.ctree tbody tr')].map(r=>[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').replace(/ IQD$/,'').trim())));
const bars=h=>h.p.evaluate(()=>[...document.querySelectorAll('#main .bars .bar-row')].map(r=>r.querySelector('.bar-l').textContent+' '+r.querySelector('.bar-v').textContent));
const siteW=db=>{ const c=db[SITE+'c0']; return c?JSON.parse(c.s).locs:null; };
(async()=>{ let h=await start(), p=h.p; let step='start';
  const fresh=async mut=>{ assert(!h.errs.length,'page errors: '+h.errs.join(' | ')); await h.b.close(); h=await start(); p=h.p; await h.restore('villa1',null,mut); await h.as('u_owner'); await h.openProject(); };
  try{
  await h.restore('villa1');
  step='client page before'; await h.as('u_client',CLIENT); eq(await ring(h),'0%','the client page of 3.2.1 is late');
  // 3: the office opens the project and presses nothing
  step='open only'; await h.as('u_owner'); await h.openProject();
  const cl=await until(h,db=>db[CL].progress>0&&db[CL]); assert(cl,'opening the project brings the client page up to date'); eq(cl.progress,16.24,'client page'); eq(cl.trades.find(x=>x.t==='Concrete').p,100,'client: concrete');
  const m=await until(h,db=>db[T].sum.prog===16.24&&db[T].progressPct===16.24&&db[T].siteV===322&&db[T]); assert(m,'figures kept for Home: '+JSON.stringify((await h.store())[T].sum.prog)+' / '+(await h.store())[T].progressPct+' / site copy '+(await h.store())[T].siteV);
  const w=siteW(await h.store()); const sum=Object.values(w).reduce((a,l)=>a+l.trades.reduce((b,t)=>b+t.w,0),0); assert(Math.abs(sum-1)<0.001,'the weights sent to the phones add up to 1: '+sum); assert(Math.abs(w.pg.trades[0].w-0.1624)<0.0002,'the slab weighs 0.1624 for the phones: '+w.pg.trades[0].w);
  // told once, in the bell
  step='bell'; await p.click('#bellBtn'); await p.waitForSelector('#alMenu .al-i'); let al=await h.text('#alMenu'); assert(al.includes('Progress was 28% and is now 16%. Repeated apartments are now counted as many times as they are built.'),'the drop is told: '+al.slice(0,300)); assert(!al.includes('Check the subcontractors'),'no subcontractor here');
  assert((await h.text('#alMenu .al-i')).includes('Progress was'),'it stands first in the list');
  await p.click('#bellBtn'); assert(await until(h,db=>db[T].progNote===322),'told once');
  // 1: site control
  step='site control'; await h.tab('control'); eq(await ring(h,'.sc-hero .ring b'),'16%','site control'); assert((await h.text('.sc-kpis')).includes('Work done (value)IQD 6,311,200'),'work done: '+await h.text('.sc-kpis'));
  const R=await rows(h); eq([R[0][0],R[0][2],R[0][4]],['Whole building','16%','6,311,200'],'whole building'); eq([R[1][0],R[1][1],R[1][2],R[1][4]],['Building-wide items','6,311,200','100%','6,311,200'],'slab');
  for(const f of ['Ground floor','First floor']){ const r=R.find(x=>x[0]===f); eq([r[2],r[4]],['0%','0'],f); }
  eq((await bars(h)).filter(x=>!/ 0%$/.test(x)),['Concrete 100%'],'trade bars');
  // 2: schedule, Home
  step='schedule'; await h.tab('schedule'); eq(await ring(h,'.status-hero .ring b'),'16%','schedule');
  // 4: the draft certificate stays as typed and says what the site reports
  step='certificate'; await h.tab('site'); await p.waitForSelector('.progress-bar'); eq(await h.text('.progress-bar .num'),'0% complete','certificate'); assert((await h.text()).includes('Site reports: 16% done.'),'grey line under the bar of a draft');
  step='Home'; await h.as('u_owner'); eq(await h.text('.proj-card .pc-prog .num'),'16% done','Home card'); eq(await h.text('.co-r .ct-b .num'),'16%','Home overview');
  // the phone and the client
  step='site phone'; await h.as('u_eng'); await h.openProject(); eq(await ring(h,'.wk-head .ring b'),'16%','site phone'); await h.wkTab('progress'); assert(/Whole building ?16%/.test(await h.text()),'phone, Progress: '+(await h.text()).slice(0,300));
  step='report form'; await h.wkTab('today'); await p.click('[data-act=wkReport]'); await p.waitForSelector('#rfLoc'); assert(!(await h.text('.modal')).includes('equal ones'),'no hint at a single place');
  const rep=await p.evaluate(()=>[...document.querySelectorAll('#rfLoc option')].find(o=>/Type A/.test(o.textContent)).value); await p.selectOption('#rfLoc',rep); assert((await h.text('.modal')).includes('This place stands for 2 equal ones. Enter the average of all of them.'),'hint at a repeated place'); await h.closeModals();
  step='client page after'; await h.as('u_client',CLIENT); eq(await ring(h),'16%','the client reads 16 %');
  // the bell does not say it again; 5: expanding the repeats does not move the figure
  step='expand'; await h.as('u_owner'); await h.openProject(); await h.tab('control'); await p.waitForSelector('[data-act=expandRepeats]'); await p.click('#bellBtn'); await p.waitForTimeout(600); al=await h.text('#alMenu'); assert(!al.includes('Progress was'),'not told twice'); await p.click('#bellBtn');
  await p.click('[data-act=expandRepeats]'); await h.modalOk(); await p.waitForFunction(()=>!document.querySelector('[data-act=expandRepeats]'),null,{timeout:20000}); eq(await ring(h,'.sc-hero .ring b'),'16%','after Expand repeats');
  // a subcontractor on automatic progress is named in the message; a bill without repeats says nothing and is noted
  step='subcontractor'; await fresh(db=>{ db[T+'/subs/s1']={name:'Tiler',trade:'Concrete',amount:1000,cur:'IQD',retPct:0,auto:true,createdAt:1}; }); assert(await until(h,db=>db[T].progNote&&db[T].progNote.now===16.24),'the message waits: '+JSON.stringify((await h.store())[T].progNote));
  await p.click('#bellBtn'); await p.waitForSelector('#alMenu .al-i'); al=await h.text('#alMenu'); assert(al.includes('Check the subcontractors that use automatic progress.'),'subcontractor sentence: '+al.slice(0,300));
  step='no repeats'; await fresh(db=>{ for(const k in db) if(k.startsWith(T+'/units/')) db[k].repeat=1; }); assert(await until(h,db=>db[T].progNote===322),'nothing to tell without repeats'); assert(await until(h,db=>db[T].sum.prog===16.24),'and the figure is that of the whole');
  // reports that hold no progress: the schedule's figure (here the draft certificate) stands on Home and on the client page
  step='no progress reported'; await fresh(db=>{ for(const k in db) if(k.startsWith(SITE+'r/')) delete db[k]; for(const k in db) if(k.startsWith(T+'/certs/')) db[k].pct={}; db[T].sched={Concrete:{pct:50}}; }); const s=await until(h,db=>db[CL].progress>0&&db[CL]); assert(s&&s.progress===8.12,'client page follows the schedule: '+(s&&s.progress));
  // no prices yet: every copy of an item counts the same, on every screen
  step='no prices'; await fresh(db=>{ for(const k in db) if(k.startsWith(T+'/lineItems/')) Object.assign(db[k],{unitCost:0,labourRate:0,total:0}); }); const z=await until(h,db=>db[CL].progress>0&&db[CL]); assert(z,'the client page'); const want=Math.round(z.progress)+'%'; await h.tab('control'); eq(await ring(h,'.sc-hero .ring b'),want,'site control without prices'); await h.tab('schedule'); eq(await ring(h,'.status-hero .ring b'),want,'the schedule without prices');
  assert(await until(h,db=>db[T].sum.prog===z.progress),'Home without prices'); await h.as('u_eng'); await h.openProject(); eq(await ring(h,'.wk-head .ring b'),want,'site phone without prices');
  await h.done('si4_progress');
}catch(e){ console.log('FAIL si4_progress ['+step+']: '+e.message); await h.b.close(); process.exit(1); } })();
