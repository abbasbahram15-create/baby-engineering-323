// Line 8: a restored backup copy is a project of its own. It never holds the client link of the original,
// and copies restored by an older version give the borrowed link back once, when a manager opens them.
//   MR_ONLY=restore|repair|both|member runs one part
const {startGate,assert,eq,TEAM}=require('./s_lib.js'); const fs=require('fs'), os=require('os'), path=require('path');
const CK='jb8wmngu64sxpsb563bf', SH='sh/'+CK+'/x', NAME='Ankawa Residence – Block A', COPY='rcopy1';
const MSG='The client link was removed from this restored copy. The original project keeps it. Open the original project and press Update now, so the client sees the right project again.';
const menu=async(p,a)=>{ await p.click('[data-act=account]'); await p.locator('[data-am='+a+']').first().waitFor(); await p.locator('[data-am='+a+']').first().click(); };
const clone=x=>JSON.parse(JSON.stringify(x));
// puts a restored copy of the demo project into the list of u_owner, as 3.2.1 made it (with the link of the original)
const addCopy=(db,root)=>{ const m=clone(db[TEAM]); ['teamKey','teamOwner','siteKey','siteChunks'].forEach(k=>delete m[k]); m.name=NAME+' (restored)'; m.restoredAt=1796281290000; m.updatedAt=1796281290000; db[root]=m;
  for(const k of Object.keys(db)) if(/^\/(floors|units|rooms)\//.test(k.slice(TEAM.length))&&k.startsWith(TEAM+'/')) db[root+k.slice(TEAM.length)]=clone(db[k]); return m; };
const openCard=async(h,id)=>{ await h.p.click('.proj-card[data-id="'+id+'"]'); await h.p.waitForFunction(()=>document.querySelectorAll('.tab').length>3&&!document.body.classList.contains('busy'),null,{timeout:30000}); };
const sameAnswers=(a,b)=>eq(Object.keys(b).filter(k=>k.startsWith(SH+'/a/')).sort(),Object.keys(a).filter(k=>k.startsWith(SH+'/a/')).sort(),'the answers of the client are all still there');
const cardId=(h,re)=>h.p.locator('.proj-card').filter({hasText:re}).first().getAttribute('data-id');
const parts={
 // backup, restore, rename the copy: the page of the client stays the page of the original
 restore:async()=>{ const h=await startGate(), p=h.p; try{
  await h.restore('s8'); await h.as('u_owner'); await h.openProject();
  const db0=await h.store(); const grand=await p.evaluate(()=>document.querySelector('.ph-kpis .kpi b').textContent.trim());
  await menu(p,'backup'); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').length>0,null,{timeout:20000});
  const dl=await h.downloads(), f=path.join(os.tmpdir(),'s3_restore_'+process.pid+'.json'); const bk=JSON.parse(Buffer.from(dl[dl.length-1].b64,'base64').toString('utf8')); fs.writeFileSync(f,JSON.stringify(bk));
  await p.waitForFunction(()=>!document.body.classList.contains('busy')); await p.click('[data-act=home]'); await p.waitForSelector('.proj-card');
  await p.waitForTimeout(800); const [fc]=await Promise.all([p.waitForEvent('filechooser'),menu(p,'restore')]); await fc.setFiles(f); await p.click('.modal [data-ok]');
  await p.waitForFunction(()=>/restored/.test(document.getElementById('tbCrumb').textContent)&&!document.body.classList.contains('busy'),null,{timeout:60000}); fs.unlinkSync(f);
  const db1=await h.store(), root=Object.keys(db1).find(k=>/^u\/u_owner\/p\/[^/]+$/.test(k)&&db1[k].restoredAt), r=db1[root];
  eq(Object.keys(r).filter(k=>/Key$/.test(k)&&r[k]),[],'no key of the original in the copy'); assert(r.progressPct===undefined,'the progress of the original is not copied');
  for(const c of ['floors','units','rooms','lineItems','certs','variations']) eq(Object.keys(db1).filter(k=>k.startsWith(root+'/'+c+'/')).length,(bk.cols[c]||[]).length,'restored '+c);
  eq(await p.evaluate(()=>document.querySelector('.ph-kpis .kpi b').textContent.trim()),grand,'same total as the original');
  const before=db1[SH+'/meta']; await p.fill('#pName','TRIAL COPY - DO NOT SHOW'); await p.locator('#pName').dispatchEvent('change'); await p.waitForTimeout(4500);
  const db2=await h.store(); eq(db2[root].name,'TRIAL COPY - DO NOT SHOW','the copy is renamed'); eq(db2[SH+'/meta'],before,'the page of the client is not touched by the copy'); sameAnswers(db0,db2);
  await h.tab('site'); await p.waitForSelector('[data-act=clientMake]'); eq(await p.locator('#clientLinkIn,[data-act=clientStop]').count(),0,'the copy offers a new link and no old one');
  assert(!await p.locator('.cl-d').count(),'no answers of the client in the copy');
  await h.done('s3_restore restore'); }catch(e){ await h.b.close(); throw e; } },
 // a copy made by an older version gives the link back; the original publishes again on "Update now"
 repair:async()=>{ const h=await startGate(), p=h.p; try{
  const root='u/u_owner/p/'+COPY; await h.restore('s8',null,db=>{ addCopy(db,root); db[SH+'/meta'].name='TRIAL COPY'; });
  await h.as('u_owner'); const db0=await h.store(); await openCard(h,COPY);
  await p.waitForSelector('.modal .modal-msg',{timeout:8000}).catch(()=>{ throw new Error('ASSERT FAILED: no message about the client link'); });
  eq((await h.text('.modal .modal-msg')),MSG,'the message'); eq(await p.locator('.modal .modal-f button').count(),1,'one OK button'); await p.waitForTimeout(2500); assert(await p.locator('.modal').count()===1,'the message stays until it is closed'); await p.click('.modal [data-ok]');
  const db1=await h.store(); eq(db1[root].clientKey,null,'the copy has no link any more'); eq(db1[TEAM].clientKey,CK,'the original keeps its link'); eq(db1[SH+'/meta'],db0[SH+'/meta'],'the page of the client is left as it is'); sameAnswers(db0,db1);
  await p.fill('#pName','Copy B'); await p.locator('#pName').dispatchEvent('change'); await p.waitForTimeout(4500); eq((await h.store())[SH+'/meta'].name,'TRIAL COPY','the copy does not publish any more');
  await h.tab('site'); await p.waitForSelector('[data-act=clientMake]'); eq(await p.locator('.cl-d,[data-act=clientStop]').count(),0,'nothing of the original in the copy');
  // undo must not bring the borrowed link back
  await p.keyboard.press('Control+z'); await p.waitForFunction(()=>!document.body.classList.contains('busy')); await p.waitForTimeout(800); eq((await h.store())[root].clientKey,null,'Undo does not bring the link back');
  await p.click('[data-act=home]'); await p.waitForSelector('.proj-card'); await openCard(h,COPY); await p.waitForTimeout(600); eq(await p.locator('.modal').count(),0,'the message comes once');
  await p.click('[data-act=home]'); await p.waitForSelector('.proj-card'); await openCard(h,'o3wzgg2f9icga35v8'); await p.waitForTimeout(600); eq(await p.locator('.modal').count(),0,'nothing happens in the original');
  await h.tab('site'); await p.waitForSelector('#clientLinkIn'); assert((await p.inputValue('#clientLinkIn')).includes(CK),'the original shows its link'); await p.click('[data-act=clientSync]'); await p.waitForTimeout(1500);
  eq((await h.store())[SH+'/meta'].name,NAME,'after Update now the client sees the original');
  await h.done('s3_restore repair'); }catch(e){ await h.b.close(); throw e; } },
 // both holders were restored once: the app cannot tell, so nothing is changed and nothing is said
 both:async()=>{ const h=await startGate(), p=h.p; try{
  const root='u/u_owner/p/'+COPY; await h.restore('s8',null,db=>{ addCopy(db,root); db[TEAM].restoredAt=1796281280000; });
  await h.as('u_owner'); await openCard(h,COPY); await p.waitForTimeout(1200); eq(await p.locator('.modal').count(),0,'no message in the copy');
  await p.click('[data-act=home]'); await p.waitForSelector('.proj-card'); await openCard(h,'o3wzgg2f9icga35v8'); await p.waitForTimeout(1200); eq(await p.locator('.modal').count(),0,'no message in the team project');
  const db=await h.store(); eq([db[root].clientKey,db[TEAM].clientKey],[CK,CK],'both keep the link');
  eq(await p.evaluate(()=>window.__ev('projects.map(x=>[x.id,!!x.restoredAt,x.clientKey])')).then(a=>a.sort()),[['o3wzgg2f9icga35v8',true,CK],[COPY,true,CK]],'the list knows that both were restored');
  await h.done('s3_restore both'); }catch(e){ await h.b.close(); throw e; } },
 // the accountant may not manage the project: opening a copy changes nothing
 member:async()=>{ const h=await startGate(), p=h.p; try{
  const T2='t/rteam1/x/meta'; await h.restore('s8',null,db=>{ addCopy(db,T2); Object.assign(db[T2],{teamKey:'rteam1',teamOwner:'u_owner'}); for(const k of Object.keys(db)) if(k.startsWith(TEAM+'/members/')) db[T2+k.slice(TEAM.length)]=clone(db[k]); db['u/u_acc/p/'+COPY]={kind:'teamref',key:'rteam1',name:'copy',joinedAt:1}; });
  await h.as('u_acc'); await openCard(h,COPY); await p.waitForTimeout(1200); eq(await p.evaluate(()=>window.__ev('[canManage(),!!P.restoredAt,P.clientKey]')),[false,true,CK],'a copy opened by a person who may not manage it');
  eq(await p.locator('.modal').count(),0,'no message'); eq((await h.store())[T2].clientKey,CK,'nothing is written'); await h.done('s3_restore member'); }catch(e){ await h.b.close(); throw e; } }
};
(async()=>{ let bad=0; for(const k in parts){ if(process.env.MR_ONLY&&process.env.MR_ONLY!==k) continue; try{ await parts[k](); }catch(e){ bad=1; console.log('FAIL s3_restore '+k+': '+e.message.split('\n')[0]); } } process.exit(bad); })();
