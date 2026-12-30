const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await p.fill('#suName','Kawa Owner'); await p.fill('#suUser','kawa.pm'); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 await p.click('[data-act=newProject]'); await p.waitForTimeout(300); await p.fill('#npName','Width check'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 // does the longest currency name fit in each box? (text width measured with the select's own font)
 const fit=()=>p.evaluate(()=>['#ccA','#ccB'].map(q=>{ const s=document.querySelector(q); const cs=getComputedStyle(s); const c=document.createElement('canvas').getContext('2d'); c.font=cs.fontWeight+' '+cs.fontSize+' '+cs.fontFamily;
   const longest=Math.max(...[...s.options].map(o=>c.measureText(o.text).width)); const room=s.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
   return q+' box '+Math.round(s.clientWidth)+'px, longest name '+Math.round(longest)+'px → '+(longest<=room?'fits':'CUT OFF'); }));
 for(const [w,h,lang] of [[1300,900,'en'],[1300,900,'ar'],[390,820,'en'],[390,820,'tr'],[390,820,'ckb'],[390,820,'ar']]){
   await p.setViewportSize({width:w,height:h}); await p.evaluate(l=>{ localStorage.setItem('bios_lang',l); },lang); await p.reload(); await p.waitForTimeout(1500);
   if(!(await p.locator('.cur-chg').count())){ await p.click('.proj-card:has-text("Width check")'); await p.waitForTimeout(1500); }
   await p.click('.cur-chg'); await p.waitForTimeout(1200); await p.selectOption('#ccA','GBP'); await p.selectOption('#ccB','TRY'); await p.waitForTimeout(400);
   console.log(w+'px '+lang+':', (await fit()).join(' | '), '| page sw', await p.evaluate(()=>document.documentElement.scrollWidth));
   await p.locator('.modal .modal-b').screenshot({path:'s39_'+w+'_'+lang+'.png'}); await p.locator('.modal [data-x]').first().click(); await p.waitForTimeout(300);
 }
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
