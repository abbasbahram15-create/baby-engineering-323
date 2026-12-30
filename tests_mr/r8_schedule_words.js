// Line 26: one word for work that is late; the header of the schedule never says "On plan" above a late row.
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10);
const TR=["Floor Tiling","Floor Waterproofing & Insulation","Screeds & Coatings","Plaster & Render","Paints & Coatings","Wall Tiling & Cladding","Wall Waterproofing & Insulation","Ceiling Systems","Ceiling Finishes","Cornices & Details","Ceiling-Mounted Services","Doors","Windows & Glass","Opening Accessories","Electrical Points","HVAC in Room","Plumbing Points & Sanitary","Kitchen","Built-ins & Fixtures"];
// late: trades 42% planned by today (100 weeks, 294 days gone); every other trade starts later. The demo's reports say Floor Tiling is 12% done.
const plan=late=>db=>{ const m=db[TEAM]; m.startDate=day(-294); m.sched={}; TR.forEach(t=>{ m.sched[t]=late.includes(t)?{start:day(-294),weeks:100}:{start:day(50),weeks:10}; }); };
(async()=>{ const h=await start(); const p=h.p, bad=[]; const ck=(c,m)=>{ if(!c) bad.push(m); };
  const open=async(mut,lang)=>{ await h.restore('s8',{bios_lang:lang||'en'},mut); await h.as('u_owner'); await h.openProject(); };
  const bell=async()=>{ await p.click('#bellBtn'); await p.waitForSelector('#alMenu .al-i'); const t=(await p.locator('#alMenu .al-i').allTextContents()).map(x=>x.replace(/\s+/g,' ')); await p.click('#bellBtn'); return t; };
  const head=()=>p.evaluate(()=>{ const c=document.querySelector('.status-hero .chip'); return {t:c.textContent.trim(),cls:c.className,p:document.querySelector('.status-hero').textContent.replace(/\s+/g,' ')}; });
  const rows=()=>p.evaluate(()=>[...document.querySelectorAll('.gantt .g-row')].map(r=>[r.querySelector('.g-l b').firstChild.textContent.trim(),r.querySelector('.chip').textContent.trim(),r.querySelector('.chip').className]));
  const OLD=/Behind|behind schedule|overdue|Overdue/, OLDTR=/Geride|gerisinde|Görev gecikti/;
  try{
    await open(plan(['Floor Tiling'])); const B=await bell(); ck(B.some(x=>/^Late: Floor Tiling/.test(x)&&/12% done · 42% planned by today/.test(x)),'bell: '+B.join(' | ')); ck(B.some(x=>/^Late task: /.test(x)),'bell, a task past its end: '+B.join(' | ')); B.forEach(x=>ck(!OLD.test(x),'old word in the bell: '+x));
    await h.tab('schedule'); let H=await head(); ck(H.t==='1 trade late'&&/warn/.test(H.cls)&&!/ok/.test(H.cls),'header chip: '+JSON.stringify(H)); ck(!/[-+−]\d+%/.test(H.p),'a signed figure in the header: '+H.p); ck(/Planned by today: [3-7]%/.test(H.p),'set-up: the project itself is only a little behind: '+H.p);
    const r=(await rows()).find(x=>x[0]==='Floor Tiling'); ck(r&&r[1]==='Late'&&/bad/.test(r[2]),'row: '+JSON.stringify(r)); ck(!OLD.test(await h.text('#main')),'old word on Schedule: '+((await h.text('#main')).match(/.{30}(Behind|ehind schedule|verdue).{20}/)||[''])[0]);
    // two late trades
    await open(plan(['Floor Tiling','Doors'])); await h.tab('schedule'); H=await head(); ck(H.t==='2 trades late'&&/warn/.test(H.cls),'two late trades: '+JSON.stringify(H));
    // nothing late
    await open(plan([])); await h.tab('schedule'); H=await head(); ck(H.t==='On plan'&&/ok/.test(H.cls),'nothing late: '+JSON.stringify(H));
    // the whole project late
    await open(plan(TR)); await h.tab('schedule'); H=await head(); ck(H.t==='Late'&&/bad/.test(H.cls),'whole project late: '+JSON.stringify(H));
    await p.waitForFunction(k=>{ const s=JSON.parse(localStorage.getItem('__db'))[k].sum; return s&&s.plan>40; },TEAM,{timeout:20000}); await h.as('u_owner'); await p.waitForSelector('.co-k'); const t=await h.text('.co'); ck(/Needs attention\d+1 late/.test(t),'Home tile: '+t.slice(0,300)); ck(!OLD.test(t),'old word on Home: '+(t.match(/.{40}(ehind).{20}/)||[''])[0]); ck(await p.locator('.co-tbl .small.up').first().textContent()==='Late','Home row: '+await p.locator('.co-tbl .small.up').first().textContent());
    // Turkish: the same single word
    await open(plan(['Floor Tiling']),'tr'); const BT=await bell(); BT.forEach(x=>ck(!OLDTR.test(x)&&!OLD.test(x),'Turkish bell: '+x)); await h.tab('schedule'); const S=await h.text('#main'); ck(!OLDTR.test(S)&&!OLD.test(S),'Turkish schedule: '+(S.match(/.{30}(Geride|gerisinde).{20}/)||[''])[0]);
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('r8_schedule_words');
  }catch(e){ console.log('FAIL r8_schedule_words: '+e.message+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
