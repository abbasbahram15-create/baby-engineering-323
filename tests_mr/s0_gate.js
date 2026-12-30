// The gate itself: slow, down, refuse and a second tab do what the tests of part A rely on.
const {startGate,lastFile,assert,eq}=require('./s_lib.js');
(async()=>{ const h=await startGate(); const p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject();
  const rd=re=>p.evaluate(async re=>{ const db=await window.claude.use('db'); const k=Object.keys(JSON.parse(localStorage.getItem('__db'))).find(k=>new RegExp(re).test(k)); const t=performance.now(); try{ const s=await db.doc(k).get(); return {ok:!!(s&&(s.exists===undefined||s.exists)),ms:performance.now()-t}; }catch(e){ return {err:e.message,ms:performance.now()-t}; } },re);
  assert((await rd('/rooms/')).ok,'a plain read works');
  await h.slow(700); const a=await rd('/rooms/'); assert(a.ok&&a.ms>=690,'slow: the read takes longer ('+Math.round(a.ms)+' ms)'); await h.slow(0);
  await h.down(true); eq((await rd('/rooms/')).err,'Failed to fetch','down: the read fails like a lost connection'); await h.down(false);
  await h.refuseRead(/\/rooms\//); assert(/PERMISSION_DENIED/.test((await rd('/rooms/')).err),'refused read'); assert((await rd('/floors/')).ok,'other reads still work'); await h.refuseRead(null);
  await h.clearCalls(); await rd('/rooms/'); eq((await h.calls(/\/rooms\//)).map(c=>c.k),['get'],'calls are recorded');
  const p2=await h.tab2(); await p2.waitForSelector('.proj-card'); assert(await p2.locator('.proj-card').count()>0,'a second tab opens with the same data');
  await h.done('s0_gate');
}catch(e){ console.log('FAIL s0_gate: '+e.message); await h.b.close(); process.exit(1); } })();
