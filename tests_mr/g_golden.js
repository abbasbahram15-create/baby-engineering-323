// Golden totals: the bill of every demo project must stay exactly as it was in 3.2.1 (docs/2026-12-06-v321-design.md, section 13).
//   (the page must be made with: mkpage.py <built> <page> open)
//   MR_URL=<page> node tests_mr/g_golden.js          compares with tests_mr/golden321.json
//   MR_URL=<3.2.1 page> node tests_mr/g_golden.js save   writes that file (only ever from the 3.2.1 build)
const fs=require('fs'), path=require('path'); const {start,assert}=require('./mr_lib.js'); const F=path.join(__dirname,'golden321.json');
(async()=>{ const h=await start(); const p=h.p; const out={}; try{
  for(const st of ['s8','s11','x1']){
    await h.restore(st); await h.as('u_owner'); const n=await p.locator('.proj-card').count();
    for(let i=0;i<n;i++){ if(i) await h.as('u_owner'); await p.locator('.proj-card').nth(i).click(); await p.waitForTimeout(1800); await h.idle();
      const g=await p.evaluate(()=>window.__ev("P?Object.assign({name:P.name},snapshotNow()):null")); if(g) out[st+'/'+i+' '+g.name]=g; } }
  const keys=Object.keys(out); assert(keys.length>=2,'demo projects read: '+keys.length);
  if(process.argv[2]==='save'){ fs.writeFileSync(F,JSON.stringify(out,null,1)); console.log('saved',keys.map(k=>k+': '+out[k].lines.length+' lines, tender '+JSON.stringify(out[k].tenderP)).join('\n      ')); await h.b.close(); return; }
  const old=JSON.parse(fs.readFileSync(F,'utf8')); const bad=[];
  for(const k of Object.keys(old)){ const a=old[k], b=out[k]; if(!b){ bad.push(k+': missing'); continue; }
    if(JSON.stringify(a)===JSON.stringify(b)) continue;
    if(JSON.stringify(a.tenderP)!==JSON.stringify(b.tenderP)) bad.push(k+': tender '+JSON.stringify(a.tenderP)+' -> '+JSON.stringify(b.tenderP));
    const key=l=>l.trade+'|'+l.desc+'|'+l.unit, A=new Map(a.lines.map(l=>[key(l),l])), B=new Map(b.lines.map(l=>[key(l),l]));
    for(const [q,l] of A) if(JSON.stringify(l)!==JSON.stringify(B.get(q))) bad.push(k+': '+q+' '+l.q+' / '+l.amt+' -> '+(B.get(q)?B.get(q).q+' / '+B.get(q).amt:'gone'));
    for(const q of B.keys()) if(!A.has(q)) bad.push(k+': new line '+q);
    if(!bad.length) bad.push(k+': something else changed (markups, currency or order)'); }
  assert(!bad.length,'bills differ from 3.2.1:\n  '+bad.slice(0,20).join('\n  ')); await h.done('g_golden ('+keys.length+' projects)');
}catch(e){ console.log('FAIL g_golden: '+e.message); await h.b.close(); process.exit(1); } })();
