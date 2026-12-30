// Line 54: the schedule chart keeps its own columns (name 260-330 px, bars under their months); the Guarantees list has its own class;
// month labels never lie on top of each other (English and Arabic, desktop and phone)
const {start,assert,eq}=require('./mr_lib.js');
const geo=p=>p.evaluate(()=>{ const r=e=>e.getBoundingClientRect(), c=e=>getComputedStyle(e).gridTemplateColumns; const G=document.querySelector('.gantt'); if(!G) return null;
  const rows=[...G.querySelectorAll('.g-row')], hd=G.querySelector('.g-head'), r0=rows[0];
  return {n:rows.length,rowCols:c(r0),headCols:c(hd),name:r(r0.children[0]).width,maxH:Math.max(...rows.map(x=>r(x).height)),
    dl:Math.abs(r(r0.children[1]).left-r(hd.children[1]).left),dr:Math.abs(r(r0.children[1]).right-r(hd.children[1]).right),page:document.documentElement.scrollHeight,over:document.documentElement.scrollWidth-innerWidth,
    lab:[...hd.querySelectorAll('span')].map(s=>({t:s.textContent,a:r(s).left,b:r(s).right}))}; });
const apart=(g,rtl,m)=>{ assert(g.lab.length>=2,m+': month labels shown '+g.lab.length); for(let i=1;i<g.lab.length;i++){ const a=g.lab[i-1], b=g.lab[i]; assert(rtl?b.b<=a.a+0.5:b.a>=a.b-0.5,m+': label "'+b.t+'" lies on "'+a.t+'"'); } };
const cols=(g,m)=>{ eq(g.rowCols,g.headCols,m+': rows and head have the same columns'); assert(g.dl<=1&&g.dr<=1,m+': bars and months share one track ('+g.dl+', '+g.dr+')'); };
(async()=>{ const h=await start(); const p=h.p; let h2; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('schedule'); let g=await geo(p);
  eq(g.n,19,'one row per trade'); assert(g.name>=260,'name column at least 260 px: '+g.name); assert(g.maxH<=80,'row height at most 80 px: '+g.maxH); cols(g,'schedule'); eq(g.rowCols,'330px 892px','columns');
  assert(g.page<2600,'page height under 2,600 (3.2.1: about 6,000): '+g.page); apart(g,false,'schedule');
  await h.tab('control'); await p.click('[data-act=scView][data-v=tasks]'); await p.waitForSelector('.gantt'); g=await geo(p); assert(g.name>=260,'tasks: name column '+g.name); cols(g,'tasks'); apart(g,false,'tasks');
  // the Guarantees list keeps its look under its own class
  await h.tab('site'); await p.waitForSelector('.gu-row',{timeout:8000}).catch(()=>{}); const G=await p.evaluate(()=>[...document.querySelectorAll('.g-list > *')].map(e=>({c:e.className.split(' ')[0],k:getComputedStyle(e).gridTemplateColumns.split(' ')[0],r:getComputedStyle(e).borderTopLeftRadius})));
  eq(G.length,2,'two guarantees'); G.forEach(x=>eq(x,{c:'gu-row',k:'34px',r:'12px'},'guarantee row'));
  // Arabic: right to left, longer month names
  await p.evaluate(()=>localStorage.setItem('bios_lang','ar')); await h.as('u_owner'); await h.openProject(); await h.tab('schedule'); g=await geo(p); cols(g,'Arabic'); apart(g,true,'Arabic');
  // phone
  h2=await start({phone:true}); const q=h2.p; await h2.restore('s8'); await h2.as('u_owner'); await h2.openProject(); await h2.tab('schedule'); g=await geo(q); eq(g.rowCols,'200px 360px','phone columns'); cols(g,'phone'); apart(g,false,'phone'); assert(g.over<=0,'phone: the page does not scroll sideways');
  await h2.as('u_eng'); await h2.openProject(); await h2.wkTab('tasks'); g=await geo(q); assert(g.maxH<=110,'site app: row height at most 110 px: '+g.maxH); assert(g.page<4400,'site app: page height under 4,400 (3.2.1: 9,596): '+g.page); cols(g,'site app'); apart(g,false,'site app');
  await q.evaluate(()=>localStorage.setItem('bios_lang','ar')); await h2.as('u_owner'); await h2.openProject(); await h2.tab('schedule'); g=await geo(q); apart(g,true,'Arabic phone');
  // a long programme on a phone: some months go unnamed rather than on top of each other
  await q.evaluate(()=>window.__ev("(()=>{ P.sched=P.sched||{}; const t=schedTrades().slice(-1)[0].trade; P.sched[t]=Object.assign({},P.sched[t],{weeks:90}); render(); })()")); await q.waitForTimeout(400); g=await geo(q); apart(g,true,'Arabic phone, two years');
  assert(!h2.errs.length,'page errors: '+h2.errs.join(' | ')); await h2.b.close(); await h.done('r3_schedule_layout');
}catch(e){ console.log('FAIL r3_schedule_layout: '+e.message); await h.b.close(); if(h2) await h2.b.close(); process.exit(1); } })();
