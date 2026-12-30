// quick look at the protected 3.2.2 page in Arabic, Kurdish and Turkish: it opens, a project opens, no page error, the new "What's new" line is translated
process.env.MR_URL=process.env.MR_URL||'http://127.0.0.1:8767/page.html';
const A=require('../audit33/lib.js');
(async()=>{ let bad=0;
  for(const lang of ['ar','ckb','tr','en']){ const h=await A.open({user:'u_owner',lang,project:true}); const p=h.p;
    const foot=(await h.text('footer.foot')).slice(0,60); await h.tab('site'); await p.waitForTimeout(800); const cards=await p.locator('.cl-d').count(), g=await p.locator('.gu-row').count();
    await p.evaluate(()=>document.querySelector('.foot-ver [data-act=whatsNew],[data-act=whatsNew]').click()); await p.waitForTimeout(700);
    const v=(await h.text('.modal .wn-v')), li=(await p.locator('.modal .wn-l li').first().textContent()||'').trim();
    const ok=!h.errs.length&&/3\.2\.2|٣٫٢٫٢|٣\.٢\.٢/.test(foot+v)&&cards>=1&&g>=1&&(lang==='en'?/^🔁 Please close other open tabs/.test(li):!/Please close/.test(li)&&li.startsWith('🔁'));
    if(!ok) bad++; console.log((ok?'OK  ':'BAD ')+lang,'| footer:',foot.slice(0,22),'| heading:',v,'| client decisions:',cards,'guarantees:',g,'| new line:',li.slice(0,70),'| errors:',h.errs.length?h.errs.join(' ; ').slice(0,200):0);
    await h.b.close(); }
  process.exit(bad?1:0); })().catch(e=>{ console.log('FAIL smoke',e.message.split('\n')[0]); process.exit(1); });
