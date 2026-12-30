// The page with the frame of the live file (page_rel) against the test page with the short frame (page_pub): the same screens, picture by picture.
//   node build321/frame_look.js PAGE OUTDIR    (then frame_diff.py)
process.env.MR_URL='http://127.0.0.1:8766/wt/j/'+process.argv[2]; const A=require('../audit33/lib.js'); const out=process.argv[3];
(async()=>{ for(const [lang,phone] of [['en',false],['ckb',false],['en',true],['ckb',true]]){
    const h=await A.open({user:'u_owner',lang,phone,state:'s11'}); const p=h.p; const n=(phone?'ph':'pc')+'-'+lang;
    await A.shot(h,out,n+'-home'); await h.openProject();
    const tabs=await p.evaluate(()=>[...new Set([...document.querySelectorAll('[data-act=tab]')].map(e=>e.dataset.tab||e.dataset.id||e.dataset.k).filter(Boolean))]);
    for(const t of tabs){ try{ await h.tab(t); await p.waitForTimeout(500); await A.shot(h,out,n+'-'+t); }catch(e){ console.log('no picture',n,t,e.message.split('\n')[0]); } }
    console.log(n,tabs.join(' '),'errors:',h.errs.length?h.errs.join(' ; ').slice(0,300):0); await h.b.close(); } process.exit(0); })().catch(e=>{ console.log('FAIL',e.message.split('\n')[0]); process.exit(1); });
