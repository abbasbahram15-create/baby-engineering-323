// 3.2.1, line 32: a text or a fixed-choice value that arrives through the client link or the site link
// must never run as code and never add an attribute to the page. Design: docs/2026-12-06-v321-design.md, "Line 32".
//   (a) the client's own comment box   (b) made-up decision values   (c) made-up number / status / checklist values
//   (d) the same for values written by signed-in team members (office task, guarantee)
process.env.MR_URL=process.env.MR_URL||'http://127.0.0.1:8767/page.html';
const {open,T}=require('../audit33/engine-verify/vlib.js'); const {assert,eq}=require('./mr_lib.js');
const CK='sh/jb8wmngu64sxpsb563bf/x', SITE='w/jgqvirqq5u74m5f9xjpi/x';
const key=(db,pre)=>Object.keys(db).find(k=>k.startsWith(pre));
// the demo's variation order becomes pending again and the client's earlier decisions are removed, so the portal shows its buttons
const mutC=db=>{ for(const k of Object.keys(db)) if(k.startsWith(CK+'/a/')) delete db[k]; const m=db[CK+'/meta']; if(m&&m.vos&&m.vos[0]) m.vos[0].status='pending'; const vk=key(db,T+'/variations/'); if(vk) db[vk].status='pending'; };
const noAttr=p=>p.evaluate(()=>document.querySelectorAll('[data-x],[onmouseover]').length);
let h;
(async()=>{ try{
  // ---------- (a) the client types code into the portal's Comment box
  const PAY='<img src=x onerror="window.__xss=1">';
  h=await open({client:true,phone:true,mut:mutC}); let p=h.p;
  await p.click('[data-act=clDecide][data-v=rejected]'); await p.waitForTimeout(500); await p.fill('.modal [data-f="0"]',PAY); await h.modalOk(); await p.waitForTimeout(600);
  const recs=await h.find(new RegExp('^'+CK+'/a/')); eq(recs.map(r=>r.note),[PAY],'the portal stored the comment as it was typed');
  const keep={}; recs.forEach(r=>{ const o=Object.assign({},r); delete o._k; keep[r._k]=o; }); await h.b.close();
  for(const u of ['u_owner','u_acc']){
    h=await open({user:u,project:true,mut:db=>{ mutC(db); Object.assign(db,keep); }}); p=h.p; await h.tab('site'); await p.waitForTimeout(1500);
    assert(await p.locator('.cl-d').count()>=1,u+': the client decision is listed');
    eq(await p.evaluate(()=>window.__xss===undefined),true,u+': the client comment did not run as code');
    eq(await p.evaluate(()=>!!document.querySelector('.cl-d img')),false,u+': no picture element was made from the comment');
    assert((await h.text('.cl-d')).includes('<img'),u+': the comment is shown as plain text');
    await h.b.close(); }
  console.log('PASS a: a comment typed in the client link is shown as plain text (manager and accountant)');

  // ---------- (b) decision records with a made-up decision value, for a variation order and for a material approval
  const BAD="x' onmouseover='window.__xss=2"; let subKey='';
  h=await open({user:'u_owner',project:true,mut:db=>{ mutC(db);
    const vid=key(db,T+'/variations/').split('/').pop(); db[CK+'/a/vo_'+vid]={type:'vo',ref:vid,no:1,decision:BAD,note:'n',name:'X',username:'x',uid:'u_client',at:1796281207655};
    subKey=key(db,SITE+'/sub/'); db[subKey].status='submitted'; const sid=subKey.split('/').pop();
    db[CK+'/a/sub_'+sid]={type:'sub',ref:sid,no:1,decision:BAD,note:'n',name:'X',username:'x',uid:'u_client',at:1796281207656}; }}); p=h.p;
  await h.tab('site'); await p.waitForTimeout(1500);
  const cl=await p.$$eval('.cl-d',a=>a.map(e=>({n:e.attributes.length,c:e.className})));
  eq(cl,[{n:1,c:'cl-d rejected'},{n:1,c:'cl-d rejected'}],'a made-up decision is drawn as rejected and adds no attribute');
  await h.tab('control'); await p.click('[data-act=scView][data-v=rfi]'); await p.waitForTimeout(900); await h.idle();
  eq((await h.store())[subKey].status,'submitted','a made-up decision is not copied into the material approval');
  eq(await noAttr(p),0,'no attribute was added on the RFIs & approvals screen');
  await h.b.close();
  console.log('PASS b: a made-up decision value is drawn as rejected and is not copied to the site record');

  // ---------- (c) site-link records with made-up number, revision, status and checklist result
  const mutS=db=>{ const r=db[key(db,SITE+'/rfi/')]; r.no='<b id=xn>'; r.status="open' data-x='1";
    const s=db[key(db,SITE+'/sub/')]; s.no='<b id=xm>'; s.rev='<b id=xr>'; s.status="approved' data-x='2";
    const q=db[key(db,SITE+'/qc/')]; q.items[0].r="p' data-x='3"; };
  const clean=async who=>{ eq(await p.evaluate(()=>['xn','xm','xr'].filter(i=>document.getElementById(i)).length),0,who+': no element was made from a number or revision');
    eq(await noAttr(p),0,who+': no attribute was added from a status or a checklist result'); };
  h=await open({user:'u_owner',project:true,mut:mutS}); p=h.p; await h.tab('control');
  await p.click('[data-act=scView][data-v=rfi]'); await p.waitForTimeout(900); await h.idle(); assert(await p.locator('.rfi').count()>=1,'office: the RFI is listed'); await clean('office, RFIs');
  await p.click('[data-act=rfiView][data-v=sub]'); await p.waitForTimeout(700); assert(await p.locator('.rfi').count()>=1,'office: the material approval is listed'); await clean('office, material approvals');
  await p.click('[data-act=scView][data-v=qc]'); await p.waitForTimeout(900); await h.idle(); assert(await p.locator('.qc-l li').count()>=1,'office: the inspection checklist is listed'); await clean('office, quality');
  await h.b.close();
  h=await open({user:'u_eng',project:true,mut:mutS}); p=h.p; await p.waitForTimeout(800);
  if(!await p.locator('[data-act=wkTab][data-v=rfi]').count()) throw new Error('site app: no RFI tab; acts on the page: '+(await p.$$eval('[data-act]',a=>[...new Set(a.map(e=>e.dataset.act+(e.dataset.v?':'+e.dataset.v:'')))].join(',').slice(0,500))));
  await p.click('[data-act=wkTab][data-v=rfi]'); await p.waitForTimeout(900); await h.idle(); assert(await p.locator('.rfi').count()>=1,'site app: the RFI is listed'); await clean('site app, RFIs');
  await p.click('[data-act=rfiView][data-v=sub]'); await p.waitForTimeout(700); await clean('site app, material approvals');
  await h.b.close();
  console.log('PASS c: made-up numbers, statuses and checklist results from the site link add nothing to the page');

  // ---------- (d) values written by signed-in team members: office task status, guarantee status
  h=await open({user:'u_owner',project:true,mut:db=>{ db[key(db,T+'/otasks/')].status="todo' data-x='4"; db[key(db,T+'/guar/')].status="active' data-x='5"; }}); p=h.p;
  await h.tab('site'); await p.waitForTimeout(1200); assert(await p.locator('.gu-row').count()>=1,'the guarantees are listed'); eq(await noAttr(p),0,'guarantee status adds no attribute');
  await h.tab('team'); await p.click('[data-act=teamView][data-v=tasks]'); await p.waitForTimeout(900); await h.idle(); assert(await p.locator('.ot').count()>=1,'the office task is listed'); eq(await noAttr(p),0,'office task status adds no attribute');
  // (the helper oneOf lives inside the app's own scope; its two outcomes are proven by parts b, c and d: a listed value keeps its look, any other gets the fallback)
  eq((await p.$$eval('.ot',a=>a.map(e=>e.className))).map(c=>c.replace(/ late$/,'')),['ot todo'],'the office task keeps the look of a task to do');
  await h.done('s1_portal_xss');
}catch(e){ console.log('FAIL s1_portal_xss: '+e.message.split('\n').slice(0,3).join(' | ')); try{ await h.b.close(); }catch(_){} process.exit(1); } })();
