const A=require('../../audit33/lib.js');
(async()=>{
  const out={};
  // 1. buyer home
  let h=await A.open({user:'u_buy',lang:'en'});
  try{
    out.buyHome=await h.p.evaluate(()=>({co:[...document.querySelectorAll('.co-k>div')].map(d=>d.innerText.replace(/\s+/g,' ')),
      coAll:(document.querySelector('.co-all')||{}).innerText, tblHead:[...document.querySelectorAll('.co-tbl th')].map(x=>x.innerText), row:[...document.querySelectorAll('.co-tbl tbody td')].map(x=>x.innerText.replace(/\s+/g,' ')),
      btns:[...document.querySelectorAll('.co-h button')].map(b=>b.innerText), card:(document.querySelector('.pc-total')||{}).innerText,
      lp:loadProjects.toString().includes('fxAt'), pfx:projects.map(p=>({kind:p.kind,fx:p.fx,curs:p.curs,teamOwner:p.teamOwner,hasSum:!!p.sum})), myPerms:[...myPerms].length, uid:uid, baseCanWrite}));
    await h.p.click('[data-act=dailySum]'); await h.p.waitForTimeout(2500);
    out.buyDaily=await h.p.evaluate(()=>(document.querySelector('#dsOut')||{}).innerText);
    await h.closeModals();
    await h.p.click('[data-act=guarAll]'); await h.p.waitForTimeout(2000);
    out.buyGuar=await h.p.evaluate(()=>(document.querySelector('#gaOut')||{}).innerText);
    await h.closeModals();
    // inside project header as buyer
    await h.openProject();
    out.buyProj=await h.p.evaluate(()=>({kpis:[...document.querySelectorAll('.ph-kpis>*')].map(x=>x.innerText.replace(/\s+/g,' ')),tabs:[...document.querySelectorAll('.tab')].map(x=>x.innerText)}));
  }catch(e){ out.err1=String(e); }
  await h.b.close();
  // 1b. accountant + owner home one-currency line
  for(const u of ['u_acc','u_owner']){ h=await A.open({user:u,lang:'en'}); try{ out['coAll_'+u]=await h.p.evaluate(()=>((document.querySelector('.co-all')||{}).innerText||'').replace(/\s+/g,' ')); out['PH_'+u]=await h.p.evaluate(()=>PH&&PH.filter(x=>x.key==='fx').length); }catch(e){ out['err_'+u]=String(e); } await h.b.close(); }
  // 2. TRY+USD team project seen on Home
  h=await A.open({user:'u_acc',lang:'en',mut:db=>{ db[A.TEAM].curs=['TRY','USD']; }});
  try{ out.tryHome=await h.p.evaluate(()=>({card:(document.querySelector('.pc-total')||{}).innerText, tile:[...document.querySelectorAll('.co-k>div')].slice(0,1).map(d=>d.innerText.replace(/\s+/g,' '))}));
    await h.openProject(); out.tryProj=await h.p.evaluate(()=>[...document.querySelectorAll('.ph-kpis>*')].slice(0,1).map(x=>x.innerText.replace(/\s+/g,' '))); }catch(e){ out.err2=String(e); }
  await h.b.close();
  require('fs').writeFileSync(__dirname+'/probe1.json',JSON.stringify(out,null,1)); console.log(JSON.stringify(out,null,1));
})().catch(e=>{ console.error(e); process.exit(1); });
