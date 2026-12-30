const A=require('../../audit33/lib.js');
(async()=>{
  const out={};
  let h=await A.open({user:'u_buy',lang:'en'});
  try{
    out.buyHome=await h.p.evaluate(()=>({co:[...document.querySelectorAll('.co-k>div')].map(d=>d.innerText.replace(/\s+/g,' ')),
      tblHead:[...document.querySelectorAll('.co-tbl th')].map(x=>x.innerText), row:[...document.querySelectorAll('.co-tbl tbody td')].map(x=>x.innerText.replace(/\s+/g,' ')),
      btns:[...document.querySelectorAll('.co-h button')].map(b=>b.innerText), card:(document.querySelector('.pc-total')||{}).innerText}));
    await h.p.click('[data-act=dailySum]'); await h.p.waitForTimeout(2500);
    out.buyDaily=await h.p.evaluate(()=>(document.querySelector('#dsOut')||{}).innerText);
    await h.closeModals();
    await h.p.click('[data-act=guarAll]'); await h.p.waitForTimeout(2000);
    out.buyGuar=await h.p.evaluate(()=>(document.querySelector('#gaOut')||{}).innerText);
    await h.closeModals();
    await h.openProject();
    out.buyProj=await h.p.evaluate(()=>({kpis:[...document.querySelectorAll('.ph-kpis>*')].map(x=>x.innerText.replace(/\s+/g,' ')),tabs:[...document.querySelectorAll('.tab')].map(x=>x.innerText)}));
  }catch(e){ out.err1=String(e); }
  await h.b.close();
  // owner: schedule
  h=await A.open({user:'u_owner',lang:'en',project:true});
  try{ await h.tab('schedule');
    out.sched=await h.p.evaluate(()=>{ const r=document.querySelector('.gantt .g-row'), hd=document.querySelector('.gantt .g-head'); const cs=getComputedStyle(r);
      return {hero:(document.querySelector('.status-hero')||{}).innerText.replace(/\s+/g,' '), heroChip:(document.querySelector('.status-hero .chip')||{}).className, rowCols:cs.gridTemplateColumns, headCols:getComputedStyle(hd).gridTemplateColumns, rowH:r.getBoundingClientRect().height, nameW:r.querySelector('.g-l').getBoundingClientRect().width,
        rows:[...document.querySelectorAll('.gantt .g-row')].map(x=>x.querySelector('b').innerText+' | '+x.querySelector('.chip').innerText+' | '+x.querySelector('input[data-k=pct]').value), months:[...document.querySelectorAll('.g-head .g-r span')].map(s=>s.innerText+'@'+Math.round(s.getBoundingClientRect().left)+'-'+Math.round(s.getBoundingClientRect().right))}; });
    await h.tab('cash'); await h.p.waitForTimeout(1200);
    out.cash=await h.p.evaluate(()=>[...document.querySelectorAll('.sum-strip>div, .kpi, .cash-k>div')].slice(0,8).map(x=>x.innerText.replace(/\s+/g,' ')));
  }catch(e){ out.err2=String(e); }
  await h.b.close();
  // engineer phone: my reports
  h=await A.open({user:'u_eng',lang:'en',phone:true});
  try{ await h.p.click('.proj-card'); await h.p.waitForTimeout(2200); await h.idle();
    out.engTabs=await h.p.evaluate(()=>[...document.querySelectorAll('[data-act=wkTab]')].map(b=>b.dataset.v+':'+b.innerText));
    const mine=out.engTabs.find(t=>/mine|report/i.test(t)); if(mine){ await h.wkTab(mine.split(':')[0]); }
    out.engWorkers=await h.p.evaluate(()=>[...document.querySelectorAll('.rep-sec')].filter(s=>/Workers/.test(s.querySelector('b').innerText)).map(s=>s.innerText.replace(/\s+/g,' ')).slice(0,3));
  }catch(e){ out.err3=String(e); }
  // dates: what the browser supports
  out.intl=await h.p.evaluate(()=>({sup:Intl.DateTimeFormat.supportedLocalesOf(['ckb-IQ','ckb','ar-IQ','tr-TR','en-US','en-GB']), ckb:new Date(2026,11,3).toLocaleDateString('ckb-IQ-u-nu-latn',{year:'numeric',month:'short',day:'numeric'}), ar:new Date(2026,11,3).toLocaleDateString('ar-IQ-u-nu-latn',{year:'numeric',month:'short',day:'numeric'}), def:Intl.DateTimeFormat().resolvedOptions().locale}));
  const ctx=await h.b.newContext({locale:'ar-IQ'}); const p2=await ctx.newPage(); await p2.goto('about:blank');
  out.intlArDevice=await p2.evaluate(()=>({def:Intl.DateTimeFormat().resolvedOptions().locale, ckb:new Date(2026,11,3).toLocaleDateString('ckb-IQ-u-nu-latn',{year:'numeric',month:'short',day:'numeric'}), ckbWk:new Date(2026,10,28).toLocaleDateString('ckb-IQ-u-nu-latn',{weekday:'short',day:'numeric'}), en:new Date(2026,11,3).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'}), n:(1234567.5).toLocaleString(undefined,{maximumFractionDigits:2}), nEn:(1234567.5).toLocaleString('en-US',{maximumFractionDigits:2})}));
  const ctx3=await h.b.newContext({locale:'tr-TR'}); const p3=await ctx3.newPage(); await p3.goto('about:blank');
  out.intlTrDevice=await p3.evaluate(()=>({ckb:new Date(2026,11,3).toLocaleDateString('ckb-IQ-u-nu-latn',{year:'numeric',month:'short',day:'numeric'}), n:(1234567.5).toLocaleString(undefined,{maximumFractionDigits:2}), nEn:(1234567.5).toLocaleString('en-US',{maximumFractionDigits:2}), d:new Date(2026,11,3).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'})}));
  await h.b.close();
  require('fs').writeFileSync(__dirname+'/probe2.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
})().catch(e=>{ console.error(e); process.exit(1); });
