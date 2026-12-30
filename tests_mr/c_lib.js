// Shared steps of the contract and certificate tests (OF-2, OF-3, OF-7, the whole job). Everything a person would press is pressed.
const G=require('./s_lib.js'); const {startGate,assert,eq,lastFile}=G;
const sp=s=>String(s).replace(/[\u00a0\u202f]/g,' ').replace(/−/g,'-').replace(/\s+/g,' ').trim();
const n0=s=>Number(String(s).replace(/[−]/g,'-').replace(/[^\d.\-]/g,'').replace(/^-+/,'-'));
const cf=k=>`[data-chg=certField][data-k=${k}]`, TERMS=['retentionPct','advancePct','recoveryPct','mos','penalties','taxPct'];
async function job(state,o={}){ const h=await startGate(o); await h.restore(state,o.ls,db=>{ if(o.mut) o.mut(db); }); await h.as(o.user||'u_owner'); if(!o.home) await h.openProject(); return use(h); }
function use(h){ const p=h.p, S={h,p};
  S.ev=x=>p.evaluate(x=>window.__ev(x),x); S.text=async q=>sp(await h.text(q));
  S.set=async(sel,v)=>{ const l=p.locator(sel).first(); await l.fill(String(v)); await l.press('Tab'); await p.waitForTimeout(350); await h.idle(); };
  S.site=async()=>{ await h.tab('site'); await p.waitForSelector('.sum-strip,.con-bad'); };
  S.strip=async()=>(await p.locator('.sum-strip').first().locator('b.num').allTextContents()).map(n0);
  S.row=async l=>{ const r=p.locator('.cert-sum .tg-row',{hasText:l}).first(); return await r.count()?n0(sp(await r.locator('b.num').textContent())):null; };
  S.fresh=async()=>{ await p.click('[data-act=newCert]'); await p.waitForSelector('[data-act=issueCert]'); await h.idle(); };
  S.terms=async()=>{ const r={}; for(const k of TERMS) r[k]=Number(await p.locator(cf(k)).inputValue()); return r; };
  S.pct=async(i,v)=>{ const l=typeof i==='number'?p.locator('[data-chg=certPct]').nth(i):p.locator('table.cert tbody tr',{hasText:i}).locator('[data-chg=certPct]').first(); await l.fill(String(v)); await l.press('Tab'); await p.waitForTimeout(300); await h.idle(); };
  S.all=async v=>{ const n=await p.locator('[data-chg=certPct]').count(); for(let i=0;i<n;i++) if(Number(await p.locator('[data-chg=certPct]').nth(i).inputValue())!==v) await S.pct(i,v); };
  S.ask=async()=>{ await p.click('[data-act=issueCert]'); await p.waitForSelector('.modal'); return sp(await p.locator('.modal').last().textContent()); };
  S.issue=async()=>{ const q=await S.ask(); await h.modalOk(); await p.waitForFunction(()=>!document.querySelector('[data-act=issueCert]')); return q; };
  S.form=async o=>{ await p.waitForSelector('.modal'); for(const k in o){ const lab=p.locator('.modal label.fld').filter({has:p.locator('span',{hasText:k})}).first(); const s=lab.locator('select').first(); if(await s.count()&&!(await lab.locator('input').count())) await s.selectOption(o[k]); else await lab.locator('input,textarea').first().fill(String(o[k])); } await p.locator('.modal [data-ok]').last().click(); await p.waitForTimeout(600); await h.idle(); };
  S.vo=async(title,kind,amount,status)=>{ await S.site(); await p.click('[data-act=newVO]'); await S.form({Title:title,Type:kind,Amount:amount,Status:status||'approved'}); };
  S.vo2=async a=>{ await S.ev("(async()=>{ const d={no:9,title:'AC',kind:'omit',amount:"+a+",cur:'IQD',status:'approved',date:'2026-12-04'}; const r=await pcol('variations').add(d); variations.push(Object.assign({id:r.id},d)); render(); })()"); await p.waitForTimeout(400); };   // without the window, for pages in another language
  // the window "Alternatives" on the Versions tab
  S.swap=async(from,to,mat,lab)=>{ await h.tab('versions'); await p.selectOption('[data-chg=wiFrom]',from); await p.waitForTimeout(300); await p.selectOption('[data-chg=wiTo]',to); await p.waitForTimeout(300); if(mat!=null) await S.set('[data-chg=wiMat]',mat); if(lab!=null) await S.set('[data-chg=wiLab]',lab); await p.click('[data-act=wiApply]'); await h.modalOk(); await p.waitForTimeout(500); await h.idle(); };
  S.villa=async()=>{ await p.locator('[data-act=newProject]').first().click(); await p.waitForSelector('#npName'); await p.fill('#npName','Audit Villa'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); await h.idle();
    for(const [n,t,L,W] of [['Living','living',5,4],['Kitchen','kitchen',4,3],['Bathroom','bathroom',2,2]]){ await p.locator('#main [data-act=addRoom]').first().click(); await S.form({'Room name':n,'Room type':t,'Length':L,'Width':W}); await p.locator('[data-act=select][data-type=unit]').first().click(); await p.waitForTimeout(400); }
    await h.tab('boq'); await S.set('[data-chg=markup][data-k=ohPct]',7); await S.set('[data-chg=markup][data-k=profitPct]',10); };
  // a paper: the newest saved file of this kind after pressing act
  S.paper=async(act,re)=>{ const n=(await h.downloads()).length; await p.click('[data-act='+act+']'); await p.waitForFunction(n=>JSON.parse(localStorage.getItem('__dl')||'[]').length>n,n,{timeout:20000}); return lastFile(h,re); };
  S.cell=(html,l)=>{ const m=sp(html).match(new RegExp('<tr[^>]*><td>'+l+'</td><td class=.n.>([^<]*)</td>')); return m?n0(m[1]):null; };
  S.xrow=(f,l)=>{ const r=f.rows().find(r=>r&&String(r[1]||'').startsWith(l)); return r?r[9]:null; };
  S.wa=async()=>{ await p.click('[data-act=waCert]'); await p.waitForSelector('.modal textarea,.modal pre'); const t=await p.locator('.modal').evaluate(m=>m.innerText+[...m.querySelectorAll('textarea')].map(x=>x.value).join('\n')); await h.closeModals(); return sp(t); };
  return S; }
async function run(name,parts){ const bad=[], pick=process.argv.slice(2).filter(x=>parts[x]);
  for(const k of pick.length?pick:Object.keys(parts)){ let S=null; try{ S=await parts[k](x=>S=x); assert(!S||!S.h.errs.length,'page errors: '+(S&&S.h.errs.join(' | '))); console.log('  ok '+k); }catch(e){ bad.push(k); console.log('  FAIL '+k+': '+(process.env.MR_LONG?String(e.message):String(e.message).split('\n')[0].slice(0,420))); } finally{ if(S) await S.h.b.close().catch(()=>{}); } }
  console.log(bad.length?'FAIL '+name+': '+bad.join(', '):'PASS '+name); process.exit(bad.length?1:0); }
module.exports=Object.assign({},G,{sp,n0,cf,job,use,run,TERMS});
