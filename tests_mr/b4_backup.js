// B.A.B.Y BOQ, acceptance G: a backup made in the BOQ app opens in the full app.
// MR_URL = the BOQ page, FULL_URL = the full app's page on the same server (both pages share the test storage).
const {start,assert,eq,SP}=require('./mr_lib.js'); const fs=require('fs');
const FULL=process.env.FULL_URL||'http://127.0.0.1:8767/page.html';
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s1c'); await h.as('u_owner');
  eq((await p.title()),'B.A.B.Y BOQ','made in the BOQ app'); await h.openProject();
  const before=await p.evaluate(()=>document.querySelector('.ph-kpis .kpi b').textContent.trim());
  const d0=(await h.downloads()).length;
  await p.click('[data-act=account]'); await p.waitForTimeout(300); await p.click('[data-am=backup]'); await p.waitForTimeout(1500);
  const dl=(await h.downloads()).slice(d0); eq(dl.length,1,'one backup file');
  const J=JSON.parse(Buffer.from(dl[0].b64,'base64').toString('utf8')); const n=c=>(J.cols[c]||[]).length;
  assert(n('rooms')>0&&n('lineItems')>0,'backup has rooms and items: '+n('rooms')+'/'+n('lineItems'));
  const bf=SP+'/tests_mr/out_boq_backup.json'; fs.writeFileSync(bf,JSON.stringify(J));
  // the full app, same person, same storage
  await p.goto('about:blank'); await p.goto(FULL); await p.waitForTimeout(2200); await h.idle();
  eq((await p.title()),'B.A.B.Y Engineering','now in the full app');
  await p.click('[data-act=account]'); await p.waitForTimeout(300);
  const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('[data-am=restore]')]); await fc.setFiles(bf); await p.waitForTimeout(800);
  await p.click('.modal [data-ok]'); await p.waitForTimeout(3500); await h.idle();
  const db=await h.store(); const root=Object.keys(db).find(k=>/^u\/u_owner\/p\/[^/]+$/.test(k)&&/restored/.test(db[k].name||'')); assert(root,'restored project in the full app');
  const cnt=c=>Object.keys(db).filter(k=>k.startsWith(root+'/'+c+'/')).length;
  for(const c of ['floors','units','rooms','lineItems','versions']) eq(cnt(c),n(c),'restored '+c);
  // open it in the full app: same tender price, every tab of the full app opens without an error
  assert(/restored/.test(await p.locator('#tbCrumb').textContent()),'the full app opened the restored project');
  const after=await p.evaluate(()=>document.querySelector('.ph-kpis .kpi b').textContent.trim()); eq(after,before,'tender price in the full app = in the BOQ app');
  for(const t of await p.locator('.tabs .tab').evaluateAll(a=>a.map(b=>b.dataset.tab))){ await h.tab(t); }
  await h.done('b4_backup');
}catch(e){ console.log('FAIL b4_backup: '+e.message.split('\n')[0]); await h.b.close(); process.exit(1); } })();
