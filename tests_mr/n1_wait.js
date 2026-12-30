// NC-1, second part: a library address that gives no answer at all (a blocked or broken line, not a quick refusal) must not hold the app
// back: the page opens, a PDF goes to the second reader, and the person gets a clear message instead of waiting for ever.
// And the dates of an Excel file are the dates written in it. In the browser used here 3.2.1 reads them right too; where a browser gives the
// time difference of the year 1899 in whole minutes (Node.js does: Baghdad 177 instead of 177.6), library 0.18.5 made them a day earlier.
//   MR_URL=<full app> WEB_URL=<online page> node tests_mr/n1_wait.js      WEB_URL default: boq/baby-boq-web.html beside MR_URL
const {start,assert,eq,URL:FULL}=require('./mr_lib.js'); const {open}=require('./n1_web.js'); const {lib,which}=require('./libs.js');
const {chromium}=require('playwright'); const path=require('path');
const WEB=process.env.WEB_URL||new URL('boq/baby-boq-web.html',FULL).href, OUT=/^https?:\/\/(?!127\.0\.0\.1)/, INPUT='input[data-chg=img][data-floor]';
let bad=0; const check=async(name,fn)=>{ try{ const r=await fn(); console.log('PASS '+name+(r?' ('+r+')':'')); }catch(e){ bad++; console.log('FAIL '+name+': '+String(e.message).replace(/^ASSERT FAILED: /,'').split('\n')[0]); } };
// addresses that keep the caller waiting; answer() lets them all answer late
function quiet(...ks){ const held=[]; let on=true; return {held,route:r=>{ if(!on||!ks.includes(which(r.request().url()))) return false; held.push(r); return true; },answer:async()=>{ on=false; for(const r of held.splice(0)) lib(r); }}; }
const EXCEL=['xlsx','xlsxOld'], NEW=['pdfW','pdf'], OLD=['pdfOldW','pdfOld'];
async function page(q,o={}){ const h=await start(o), p=h.p; if(o.init) await p.addInitScript(o.init); await h.restore('s8'); await p.evaluate(()=>localStorage.setItem('__uid','u_owner')); await p.goto('about:blank'); await p.clock.install({time:new Date('2026-12-02T10:30:00Z')});
  await p.addInitScript(()=>{ window.__toasts=[]; new MutationObserver(L=>L.forEach(m=>m.addedNodes.forEach(n=>{ if(n.classList&&n.classList.contains('toast')) window.__toasts.push(n.textContent); }))).observe(document,{childList:true,subtree:true}); });
  await p.unroute(OUT); await p.route(OUT,r=>{ if(q&&q.route(r)) return; if(!lib(r)) r.abort(); });
  await p.goto(FULL,{waitUntil:'commit'}); await p.waitForSelector('.proj-card',{timeout:15000}).catch(()=>{ throw new Error('the app does not open while the address is silent'); }); return h; }
// time runs on in steps, so that waits that follow each other also end
const later=async(p,done,max=200)=>{ for(let s=0;s<max;s+=10){ if(await p.evaluate(done)) return s; await p.clock.fastForward(10000); await p.waitForTimeout(250); } throw new Error('still nothing after '+max+' s'); };
const run=async(name,fn)=>{ let h=null; await check(name,async()=>{ return await fn(x=>{ h=x; return x; }); }); if(h) await h.b.close(); };
const toFloor=async h=>{ await h.openProject(); await h.tab('building'); await h.p.locator('.tr[data-type=floor]').first().click(); await h.p.waitForSelector(INPUT,{state:'attached'}); };
(async()=>{ const b=await chromium.launch(), q0=await b.newPage(); await q0.setContent('<h1>Ground floor</h1><p>Living 5.00 x 4.00 m</p>'); const plan={name:'plan.pdf',mimeType:'application/pdf',buffer:await q0.pdf({format:'A4'})}; await b.close();
  await run('online: the page opens while the Excel address is silent',async keep=>{ const w=keep(await open(WEB,{route:quiet(...EXCEL).route})); await w.p.goto(WEB,{waitUntil:'commit'}); await w.p.waitForSelector('#wgMail',{timeout:15000}); });
  await run('the app opens while the Excel address is silent; Excel says so, and works as soon as the address answers',async keep=>{ const q=quiet(...EXCEL), h=keep(await page(q)), p=h.p; await h.openProject(); await h.tab('boq');
    await p.locator('[data-act=export]').first().click(); const s=await later(p,()=>window.__toasts.some(t=>/Excel library didn't load/.test(t))); eq(await h.downloads(),[],'files');
    await p.locator('[data-act=export]').first().click(); await p.waitForTimeout(300); await q.answer(); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').length===1,null,{timeout:15000}); eq(h.errs,[],'page errors'); return 'message after about '+s+' s'; });
  await run('a PDF: the new reader is silent, the old one opens it, and a late answer changes nothing',async keep=>{ const q=quiet(...NEW,...(/321x/.test(FULL)?OLD:[])), h=keep(await page(q)), p=h.p; await toFloor(h); await p.setInputFiles(INPUT,plan);
    const s=await later(p,()=>!!document.querySelector('#tracerHost canvas')||!!document.querySelector('.modal')); assert(await p.locator('#tracerHost canvas').count(),'not opened: '+await p.textContent('.modal').catch(()=>'')); eq(await p.evaluate(()=>pdfjsLib.version),'3.11.174','reader');
    assert(await p.evaluate(()=>window.__toasts.filter(t=>/Opening PDF/.test(t)).length)>2,'the person sees nothing while he waits');
    await q.answer(); await p.waitForTimeout(1200); eq(await p.evaluate(()=>pdfjsLib.version),'3.11.174','reader after the late answer'); eq(h.errs,[],'page errors'); return 'opened after about '+s+' s'; });
  await run('a PDF: no address answers: a clear message',async keep=>{ const h=keep(await page(quiet(...NEW,...OLD))), p=h.p; await toFloor(h); await p.setInputFiles(INPUT,plan); const s=await later(p,()=>!!document.querySelector('.modal')); assert(/Couldn't open this PDF/.test(await p.textContent('.modal')),'message'); return 'after about '+s+' s'; });
  await run('the 3D view: the address is silent: a clear message',async keep=>{ const h=keep(await page(quiet('three'))), p=h.p; await toFloor(h); await p.click('[data-act=plOpen]'); await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForSelector('.pl-3d-msg'); const s=await later(p,()=>!/Loading the 3D/.test((document.querySelector('.pl-3d-msg')||{}).textContent||'')); assert(/needs the internet/.test(await p.textContent('.pl-3d-msg')),'message: '+await p.textContent('.pl-3d-msg')); return 'after about '+s+' s'; });
  const WHOLE=()=>{ const g=Date.prototype.getTimezoneOffset; Date.prototype.getTimezoneOffset=function(){ return Math.trunc(g.call(this)); }; };
  for(const [tz,init] of [['Asia/Baghdad'],['Asia/Baghdad',WHOLE],['Europe/London']]) await run('dates of an Excel cash book, '+tz+(init?', whole minutes':''),async keep=>{ const h=keep(await page(null,{tz,init})), p=h.p; await h.openProject(); await h.tab('site').catch(()=>{}); await p.evaluate(()=>window.__ev('importModal()&&0')); await p.setInputFiles('#imFile',path.join(__dirname,'n1_cash.xlsx')); await p.waitForSelector('#imPrev tbody tr');
    eq(await p.locator('#imPrev tbody tr').evaluateAll(L=>L.map(r=>r.children[1].textContent)),['2026-12-01','2026-01-01','2024-02-29'],'dates'); });
  console.log(bad?'FAIL n1_wait: '+bad+' failed':'PASS n1_wait'); process.exit(bad?1:0); })().catch(e=>{ console.log('FAIL n1_wait: '+e.stack); process.exit(1); });
