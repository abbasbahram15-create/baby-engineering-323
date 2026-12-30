// OF-8 and SI-7: an approval belongs to one version of a variation. A changed one is asked again, the last approved version counts
// until then; a refused one can be corrected and asked again. The demo's VO 1 is 4,500,000, approved by the client.
//   node tests_mr/c6_vo.js [part ...]
const {assert,eq,job,run,sp,n0,TEAM,URL}=Object.assign({},require('./mr_lib.js'),require('./c_lib.js'));
const K='jb8wmngu64sxpsb563bf', CL='sh/'+K+'/x', META=CL+'/meta', V1='ocq3s6wst8wesua57', VO=TEAM+'/variations/', A1=CL+'/a/vo_'+V1, REV=277652287, OLD=process.env.MR_OLD||URL.replace(/^(https?:\/\/[^/]+\/).*$/,'$1page_321x.html');
const has=(t,x,m)=>assert(t.includes(x),m+': "'+x+'" is missing in: '+t.slice(0,360)), no=(t,x,m)=>assert(!t.includes(x),m+': "'+x+'" is there: '+t.slice(0,360));
const T1='The client answered an earlier version. After this change VO 1 waits for approval again.', T3='The contractor changed this variation. Please check the new amount.', T6='No connection. Your answer was not saved.';
const vo2=(o,ans)=>db=>{ db[VO+'v2']=Object.assign({no:2,title:'Extra guard house',kind:'add',amount:9000000,cur:'IQD',ref:'',date:'2026-12-04',status:'pending',createdAt:1796281260000},o); if(ans) db[CL+'/a/vo_v2']=Object.assign({type:'vo',ref:'v2',no:2,decision:'rejected',note:'Too expensive',name:'Karwan Aziz',username:'karwan.aziz',uid:'u_client',at:1796381209181},ans); };
function on(S){ const {h,p}=S, A={};
  A.row=async t=>sp(await p.locator('.tbl-wrap tbody tr',{hasText:t||'VO 1'}).first().innerText());
  A.db=async id=>(await h.store())[VO+(id||V1)];
  A.quiet=()=>p.waitForFunction(()=>!document.querySelector('.modal')&&!document.body.classList.contains('busy'),null,{timeout:15000});
  // the window of the variation, then Save. Returns the question that follows, or '' when the app asks nothing
  A.edit=async(no,o,ok)=>{ await S.site(); await p.locator('tr',{hasText:'VO '+no}).locator('[data-act=editVO]').first().click(); await S.form(o);
    const m=p.locator('.modal').last(), q=await p.locator('.modal').count()?sp(await m.innerText()):''; if(q){ await m.locator(ok===false?'[data-x]':'[data-ok]').last().click(); } await A.quiet(); return q; };
  A.rev=async()=>{ await S.site(); return (await S.strip())[3]; };
  // the client has his own window; both windows have one server
  A.client=async o=>{ await p.evaluate(()=>localStorage.setItem('__uid','u_client')); const c=await h.tab2('#c-'+K); await c.waitForSelector('.cl',{timeout:20000}); await p.evaluate(()=>localStorage.setItem('__uid','u_owner')); return A.see(c); };
  A.see=c=>({c, card:async()=>sp(await c.locator('.card',{hasText:'Variation orders'}).first().innerText()), row:async t=>sp(await c.locator('.cl-row',{hasText:t}).first().innerText()), btns:t=>c.locator('.cl-row',{hasText:t}).locator('[data-act=clDecide]').count(),
    say:async(t,v,note)=>{ await c.locator('.cl-row',{hasText:t}).locator('[data-act=clDecide][data-v='+v+']').first().click(); await c.waitForSelector('.modal'); if(note) await c.fill('.modal [data-f="0"]',note); await c.click('.modal [data-ok]'); await c.waitForFunction(()=>!document.querySelector('.modal [data-f]')&&(document.querySelector('.modal')||!document.body.classList.contains('busy')),null,{timeout:20000}); await c.waitForTimeout(300); },
    again:async()=>{ await c.reload(); await c.waitForSelector('.cl',{timeout:20000}); } });
  // what the client may read has this in it (the app sends it 3 seconds after a change)
  A.sent=async(f,m)=>{ for(let i=0;i<60;i++){ const d=(await h.store())[META]; if(d&&f(d)) return d; await p.waitForTimeout(250); } throw new Error('the client page did not get '+m+': '+JSON.stringify((await h.store())[META].vos)); };
  A.amount=(no,t)=>A.sent(d=>d.vos.some(v=>v.no===no&&sp(v.amount).includes(t)),'VO '+no+' with '+t);
  A.answers=async()=>{ await S.site(); await p.click('[data-act=clientSync]'); await h.idle(); await p.waitForTimeout(400); return sp(await p.locator('.cl-dec').innerText()); };
  A.apply=()=>p.locator('.cl-dec [data-act=clientApply]').count();
  A.mark=async()=>{ await p.locator('.cl-dec [data-act=clientApply]').first().click(); await A.quiet(); await p.waitForTimeout(300); };
  A.bell=async()=>JSON.parse(await S.ev("JSON.stringify(computeAlerts().filter(a=>/VO \\d/.test(a.t+a.d)).map(a=>a.t+' | '+a.d))")).map(sp);
  return A; }

run('c6_vo',{
 // the design's steps 1 and 2
 async approved(on_){ const S=await job('s8'); on_(S); const {p}=S, A=on(S); eq(await A.rev(),REV,'contract before');
  // what is no change of the work asks nothing
  eq(await A.edit(1,{Client:'Letter 14'}),'','a new reference asks nothing'); eq((await A.db()).status,'approved','a new reference keeps the approval');
  // leaving the question changes nothing
  has(await A.edit(1,{Amount:45000000},false),T1,'the question'); eq((await A.db()).amount,4500000,'cancelled: the amount');
  const q=await A.edit(1,{Amount:45000000}); has(q,T1,'the question'); has(q,'Until then the approved version counts: IQD 4,500,000','the question'); eq(await A.rev(),REV,'the contract keeps the approved version');
  let r=await A.row(); has(r,'Pending approval','list'); has(r,'45,000,000','list'); has(r,'Until then the approved version counts: IQD 4,500,000','list');
  let d=await A.db(); eq([d.status,d.rev,d.amount,d.ok.rev,d.ok.amount,d.hist.length,d.hist[0].amount,d.hist[0].status,d.hist[0].by],['pending',2,45000000,1,4500000,1,4500000,'approved','Karwan Aziz'],'stored');
  has(await A.answers(),'Answer to an earlier version (IQD 4,500,000)','his first answer'); eq(await A.apply(),0,'no button at his first answer');
  has((await A.bell()).join(),'Variation orders waiting for approval: 1','bell'); no((await A.bell()).join(),'Client approved','bell');
  await A.amount(1,'45,000,000'); const C=await A.client(); let t=await C.row('VO 1'); has(t,'IQD 45,000,000','client'); has(t,'Changed. Before: IQD 4,500,000. You approved it on Dec 3, 2026.','client'); has(await C.card(),'1 waiting for you','client'); eq(await C.btns('VO 1'),2,'client: buttons');
  await C.say('VO 1','approved','Fine'); has(await C.row('VO 1'),'You approved','client after his answer'); no(await C.card(),'waiting for you','client after his answer');
  const s=await S.h.store(); eq([s[A1].decision,s[A1].note.slice(0,9),s[A1].rev||null],['approved','Approved.',null],'his first answer is still there'); const a=s[A1+'_r2']; eq([a.rev,a.amount,a.cur,a.kind,a.title,a.decision],[2,45000000,'IQD','add','Extra waterproofing to balconies','approved'],'his answer holds what he saw');
  has(await A.answers(),'Mark VO approved','office'); eq(await A.apply(),1,'one button'); has((await A.bell()).join(),'Client approved: VO 1','bell'); await A.mark(); eq(await A.rev(),REV+40500000,'contract after the approval');
  d=await A.db(); eq([d.status,d.rev,d.ok.rev,d.ok.amount,d.ok.by],['approved',2,2,45000000,'Karwan Aziz'],'stored after the approval'); r=await A.row(); has(r,'Approved','list'); no(r,'Until then','list'); eq(await A.bell(),[],'bell is quiet'); return S; },
 // step 3: SI-7, a refused one is corrected
 async refused(on_){ const S=await job('s8',{mut:vo2({},{})}); on_(S); const {p}=S, A=on(S);
  has(await A.answers(),'Mark VO rejected','office'); await A.mark(); has(await A.row('VO 2'),'Rejected','list'); await A.sent(d=>d.vos.length===1,'the refused one taken away');
  const q=await A.edit(2,{Amount:6000000}); has(q,'After this change VO 2 waits for approval again.','the question'); no(q,'Until then','nothing counts yet'); eq((await A.db('v2')).status,'pending','stored'); eq(await A.rev(),REV,'contract');
  await A.amount(2,'6,000,000'); const C=await A.client(); has(await C.card(),'1 waiting for you','client'); eq(await C.btns('VO 2'),2,'client: buttons'); has(await C.row('VO 2'),'Changed. Before: IQD 9,000,000. You rejected it on','client');
  await C.say('VO 2','approved'); await A.answers(); eq(await A.apply(),1,'one button, not at the refusal'); await A.mark(); eq(await A.rev(),REV+6000000,'contract'); return S; },
 // a refusal that nobody applied: ask again without a change
 async again(on_){ const S=await job('s8',{mut:vo2({},{})}); on_(S); const {p}=S, A=on(S); has(await A.answers(),'Ask the client again','office'); await p.click('[data-act=voAgain]'); await A.quiet();
  has(await A.row('VO 2'),'Pending approval','list'); eq((await A.db('v2')).rev,2,'version'); no(await A.answers(),'Ask the client again','once'); await A.sent(d=>d.vos.some(v=>v.no===2&&v.rev===2),'version 2');
  const C=await A.client(); eq(await C.btns('VO 2'),2,'client: buttons'); has(await C.row('VO 2'),'You already answered this on','client'); has(await C.row('VO 2'),'The contractor asks you again.','client'); await C.say('VO 2','approved'); await A.answers(); await A.mark(); eq(await A.rev(),REV+9000000,'contract'); return S; },
 // step 4: the client's page was left open, then without a connection
 async open(on_){ const S=await job('s8',{mut:vo2()}); on_(S); const {h}=S, A=on(S); await A.sent(d=>d.vos.length===2,'VO 2'); const C=await A.client(); eq(await C.btns('VO 2'),2,'buttons'); await A.edit(2,{Amount:6000000}); await A.amount(2,'6,000,000'); has(await C.row('VO 2'),'9,000,000','the open page is the old one');
  const left=()=>h.store().then(s=>Object.keys(s).filter(k=>k.startsWith(CL+'/a/vo_v2')).length); await C.say('VO 2','approved'); eq(await left(),0,'nothing is saved'); const t=await C.row('VO 2'); has(t,'IQD 6,000,000','the new amount'); has(t,T3,'the sentence'); eq(await C.btns('VO 2'),2,'he is asked again');
  await h.ctx.setOffline(true); await C.say('VO 2','approved'); has(sp(await C.c.locator('body').innerText()),T6,'without a connection'); const ok=C.c.locator('.modal [data-ok]'); if(await ok.count()) await ok.last().click(); await C.c.waitForTimeout(500); eq(await C.btns('VO 2'),2,'still open'); await h.ctx.setOffline(false); await C.c.waitForTimeout(3000); eq(await left(),0,'nothing is sent later');
  await C.say('VO 2','approved'); eq(await left(),1,'now it is saved'); no(await C.row('VO 2'),T3,'the sentence is gone');
  return S; },
 async gone(on_){ const S=await job('s8',{mut:vo2()}); on_(S); const {h}=S, A=on(S); await A.sent(d=>d.vos.length===2,'VO 2'); const C=await A.client(); await A.edit(2,{Status:'rejected'}); await A.sent(d=>d.vos.length===1,'VO 2 taken away'); await C.say('VO 2','approved'); has(sp(await C.c.locator('body').innerText()),'This variation is not open any more. Your answer was not saved.','sentence'); eq(Object.keys(await h.store()).filter(k=>k.startsWith(CL+'/a/vo_v2')).length,0,'nothing saved'); return S; },
 // step 5: an answer of an older page says no version. It belongs to version 1
 async norev(on_){ const S=await job('s8',{mut:vo2({rev:2,amount:45000000,hist:[{rev:1,title:'Extra guard house',kind:'add',amount:9000000,cur:'IQD',status:'rejected',by:'Karwan Aziz',at:1796381209181,note:'',client:1}]},{decision:'approved'})}); on_(S); const A=on(S);
  has(await A.answers(),'Answer to an earlier version (IQD 9,000,000)','listed'); eq(await A.apply(),0,'no button'); no((await A.bell()).join(),'Client approved: VO 2','bell'); eq(await A.rev(),REV,'contract'); return S; },
 // step 6: the client gets a new variation while the project stays open in the office
 async fresh(on_){ const S=await job('s8'); on_(S); const A=on(S); await S.vo('Garden wall','add',3000000,'pending'); await A.amount(2,'3,000,000'); const C=await A.client(); eq(await C.btns('VO 2'),2,'buttons'); return S; },
 // two changes before the client answers; his answer to the version between comes late
 async twice(on_){ const S=await job('s8'); on_(S); const {h}=S, A=on(S); has(await A.edit(1,{Amount:45000000}),T1,'first change'); eq(await A.edit(1,{Amount:5200000}),'','the second change asks nothing more'); eq(await A.rev(),REV,'contract');
  await A.amount(1,'5,200,000'); await h.sent(); await h.p.evaluate(([k,a])=>{ const s=JSON.parse(localStorage.getItem('__db')); s[k]=a; localStorage.setItem('__db',JSON.stringify(s)); },[A1+'_r2',{type:'vo',ref:V1,no:1,decision:'approved',note:'',name:'Karwan Aziz',username:'karwan.aziz',uid:'u_client',at:1796481209181,rev:2,amount:45000000,cur:'IQD',kind:'add',title:'Extra waterproofing to balconies'}]);
  await h.as('u_owner'); await h.openProject(); has(await A.answers(),'Answer to an earlier version (IQD 45,000,000)','the late answer'); eq(await A.apply(),0,'no button'); eq(await A.rev(),REV,'contract');
  const C=await A.client(); has(await C.row('VO 1'),'Changed. Before: IQD 4,500,000. You approved it on','client'); has(await C.card(),'1 waiting for you','client'); await C.say('VO 1','rejected'); await A.answers(); await A.mark(); eq(await A.rev(),REV,'refused: the approved version still counts'); has(await A.row(),'The version approved before still counts: IQD 4,500,000','list');
  await A.sent(d=>d.vos.some(v=>v.no===1&&v.status==='approved'&&sp(v.amount)==='IQD 4,500,000'),'the version that counts'); return S; },
 // certified, changed, refused: the certificates do not move
 async certified(on_){ const S=await job('s8'); on_(S); const {p}=S, A=on(S); await S.site(); await S.fresh(); await S.pct('VO 1',100); const pay=await S.row('Amount payable'); await S.issue(); await A.edit(1,{Amount:45000000}); eq(await A.rev(),REV,'contract');
  await p.locator('.cert-tabs button',{hasText:'IPC 2'}).click(); await p.waitForTimeout(300); eq(await S.row('Amount payable'),pay,'IPC 2 as issued'); await S.fresh(); let r=sp(await p.locator('table.cert tbody tr',{hasText:'VO 1'}).innerText()); has(r,'4,500,000','the line of IPC 3 while it waits'); eq(await S.row('Amount due before tax'),0,'IPC 3 has no new work');
  await A.edit(1,{Status:'rejected'}); eq(await A.rev(),REV,'refused: contract'); await p.locator('.cert-tabs button',{hasText:'IPC 3'}).click(); await p.waitForTimeout(300); r=sp(await p.locator('table.cert tbody tr',{hasText:'VO 1'}).innerText()); has(r,'4,500,000','the line of IPC 3 when refused'); eq(await S.row('Amount due before tax'),0,'IPC 3 when refused'); return S; },
 // an older project: his answer was applied, then somebody opened the variation again
 async old(on_){ const S=await job('s8',{mut:db=>{ Object.assign(db[VO+V1],{status:'pending',amount:6000000}); }}); on_(S); const A=on(S); await A.sent(d=>d.vos.some(v=>v.no===1&&sp(v.amount).includes('6,000,000')),'the opened variation'); const C=await A.client(); eq(await C.btns('VO 1'),2,'he is asked'); has(await C.row('VO 1'),'You already answered this on Dec 3, 2026. The contractor asks you again.','client'); await C.say('VO 1','approved'); eq((await S.h.store())[A1+'_r2'].rev,2,'version 2');
  has(await A.answers(),'Answer to an earlier version','office'); eq(await A.apply(),1,'one button');
  // K6: the amount changes before the office applies his answer
  has(await A.edit(1,{Amount:7000000}),T1,'the question'); eq((await A.db()).rev,3,'version 3, not 2 again'); await S.site(); eq(await A.apply(),0,'his answer to 6,000,000 does not fit 7,000,000'); eq(await A.rev(),REV-4500000,'contract'); return S; },
 // by hand: approved on paper, taken back, and a phone that still has 3.2.1
 async hand(on_){ const S=await job('s8',{mut:vo2()}); on_(S); const {p}=S, A=on(S); await A.edit(2,{Status:'approved'}); eq(await A.rev(),REV+9000000,'approved by hand'); let d=await A.db('v2'); eq([d.ok.rev,d.ok.amount,!!d.ok.client],[1,9000000,false],'stored');
  await A.edit(2,{Amount:8000000}); await A.sent(x=>x.vos.some(v=>v.no===2&&v.rev===2),'version 2'); const C=await A.client(); const t=await C.row('VO 2'); has(t,'Changed. Before: IQD 9,000,000.','client'); no(t,'You approved','he did not approve it'); await A.edit(2,{Status:'approved'}); eq(await A.rev(),REV+8000000,'the changed one approved by hand');
  const q=await A.edit(2,{Status:'rejected'}); has(q,'VO 2 will no longer count in the contract. IQD 8,000,000 is taken off.','the question'); eq(await A.rev(),REV,'taken off'); no(await A.row('VO 2'),'still counts','list'); return S; },
 async phone(on_){ const S=await job('s8',{mut:db=>{ Object.assign(db[VO+V1],{rev:1,amount:45000000,ok:{rev:1,title:'Extra waterproofing to balconies',kind:'add',amount:4500000,cur:'IQD',at:1796281207655,by:'Karwan Aziz',client:1}}); }}); on_(S); const A=on(S); eq(await A.rev(),REV,'contract'); const r=await A.row(); has(r,'Pending approval','list'); has(r,'Until then the approved version counts: IQD 4,500,000','list');
  await A.sent(d=>d.vos.some(v=>v.no===1&&v.status==='pending'&&v.rev===2),'the changed one'); const C=await A.client(); has(await C.row('VO 1'),'Changed. Before: IQD 4,500,000. You approved it on Dec 3, 2026.','client'); await C.say('VO 1','approved'); await A.answers(); eq(await A.apply(),1,'button'); await A.mark(); eq(await A.rev(),REV+40500000,'contract after his answer'); return S; },
});
