// Line 31: people who may not change the paid state of a certificate still see it, with its date, and can print the certificate.
const {start,assert,eq,lastFile}=require('./s_lib.js');
const CERT=/^t\/ezzc42c43qpg8iud29c7\/x\/meta\/certs\//, REC=/^t\/ezzc42c43qpg8iud29c7\/x\/meta\/receipts\//, ACC=/^t\/ezzc42c43qpg8iud29c7\/x\/meta\/members\//;
const VIS=':not([hidden])';
(async()=>{ let h; const open=async(user,mut,o)=>{ h=await start(o); await h.restore('s8',null,db=>{ if(mut) for(const k in db) mut(k,db[k]); }); await h.as(user); await h.openProject(); await h.tab('site'); await h.p.waitForSelector('[data-act=exportCert]'); };
  const done=async m=>{ assert(!h.errs.length,m+': page errors '+h.errs.join(' | ')); await h.b.close(); };
  const accMgr=(k,v)=>{ if(ACC.test(k)&&v.uid==='u_acc'){ v.job='accMgr'; v.role='accountant'; v.perms=['prices','certs','certsEdit','cash','cashEdit','supPay','payroll','payrollEdit','buy','docs','team']; } };
  const unpaid=(k,v)=>{ if(CERT.test(k)) v.paidAt=null; if(REC.test(k)) v.certId=null; };   // 3.2.2: paid is what the receipts say
  const byHand=(k,v)=>{ if(REC.test(k)) v.certId=null; };   // a mark from before, without its receipt: only that one can be taken back
  const head=()=>h.p.locator('.card-h',{hasText:'Interim payment certificate No. 1'});
  // the paid state as a person sees it who may not change it: visible, with its date, no button; the paper is saved
  const sees=async m=>{ const p=h.p, chip=head().locator('.chip'+VIS,{hasText:'Paid'}); eq(await chip.count(),1,m+': one visible paid chip'); assert(await chip.isVisible(),m+': the paid chip is visible'); eq((await chip.textContent()).trim(),'✓ Paid Dec 3, 2026',m+': the paid chip'); eq(await chip.getAttribute('data-act'),null,m+': no action on the chip');
    await chip.click(); await p.waitForTimeout(300); eq(await p.locator('.modal').count(),0,m+': the chip opens nothing');
    const pr=head().locator('[data-act=printCert]'); assert(await pr.isVisible(),m+': Print / PDF is visible'); await pr.click(); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').length>0,null,{timeout:8000});
    const f=await lastFile(h); assert(/ - IPC 1\.html$/.test(f.filename),m+': file '+f.filename); eq(f.type,'text/html',m+': file type'); assert(f.text.includes('Paid Dec 3, 2026'),m+': the paper says it is paid'); };
  const waits=async m=>{ const w=head().locator('.chip.warn',{hasText:'Waiting for payment'}); eq(await w.count(),1,m+': waiting chip'); assert(await w.isVisible(),m+': the waiting chip is visible'); eq(await head().locator('[data-act=certPaid]').count(),0,m+': no button for the paid state'); };
  try{
    await open('u_acc'); await sees('accountant'); await done('accountant');
    await open('u_acc',accMgr); await sees('accounting manager'); await done('accounting manager');
    await open('u_acc',unpaid); await waits('accountant'); await done('accountant, unpaid');
    await open('u_acc',(k,v)=>{ accMgr(k,v); unpaid(k,v); },{phone:true}); await waits('accounting manager'); await done('accounting manager, unpaid');
    await open('u_owner',byHand); const b=head().locator('button.paid-chip'); assert(await b.isVisible(),'owner: the paid chip is a button'); await b.click(); await h.p.waitForSelector('.modal'); await h.modalOk(); const up=head().locator('button[data-act=certPaid]'); await up.waitFor(); eq((await up.textContent()).trim(),'Mark as paid','owner: after Mark as not paid'); eq((await h.find(CERT))[0].paidAt,null,'owner: stored'); await done('owner');
    console.log('PASS d5_cert_acc');
  }catch(e){ console.log('FAIL d5_cert_acc: '+e.message); if(h) await h.b.close(); process.exit(1); } })();
