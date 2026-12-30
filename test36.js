const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner'); localStorage.setItem('bios_lang','tr');}); await p.goto(url); await p.waitForTimeout(800);
 const eng=async(where)=>{ const r=await p.evaluate(()=>{ const out=[]; const root=document.querySelector('.modal')||document.body; const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n;
   const ST=/\b(the|and|of|to|is|are|for|with|your|this|that|from|on|by|not|all|add|new|save|delete|edit|open|yet|here|each|per|total|cost|rate|work|site|room|floor|wall|price|items?|report|date|name|people|money|daily|tasks?|team|store|done|week|today|plan|start|close|send|back|view|cancel|currency|main|second)\b/i;
   while((n=tw.nextNode())){ const t=n.nodeValue.trim(); if(!t||n.parentNode.closest('script,style,.notr')) continue; if(!/[çğıöşüÇĞİÖŞÜâ]/.test(t)&&ST.test(t)) out.push(t.slice(0,90)); }
   document.querySelectorAll('.modal [placeholder]').forEach(e=>{ const t=e.getAttribute('placeholder'); if(t&&!/[çğıöşüÇĞİÖŞÜ]/.test(t)&&ST.test(t)) out.push('ph: '+t); });
   return [...new Set(out)]; }); console.log(where+':', r.length?r.join(' | '):'OK'); };
 await p.fill('#suName','Kawa Owner'); await p.fill('#suUser','kawa.pm'); await p.fill('#suAge','30'); await p.check('#suTerms'); await eng('signup'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 await p.click('[data-act=newProject]'); await p.waitForTimeout(400); await eng('new project'); await p.screenshot({path:'s36_newproj_tr.png'});
 await p.fill('#npName','İstanbul Villa'); await p.selectOption('#npCur','TRY'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('[data-act=addRoom]'); await p.waitForTimeout(300); await eng('add room'); await p.fill('.modal [data-f="0"]','Salon'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(400); await eng('add material'); await p.fill('#mRate','900'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 { const sel=p.locator('[data-act=select]'); for(let i=0;i<await sel.count()&&!(await p.locator('[data-act=elec][data-level=project]').count());i++){ await sel.nth(i).click(); await p.waitForTimeout(300); } }
 await p.locator('[data-act=elec]').first().click(); await p.waitForTimeout(400); await eng('electrical'); await p.screenshot({path:'s36_elec_tr.png'}); await p.locator('.modal [data-x]').first().click(); await p.waitForTimeout(200);
 await p.locator('[data-act=plumb]').first().click(); await p.waitForTimeout(400); await eng('plumbing'); await p.locator('.modal [data-x]').first().click(); await p.waitForTimeout(200);
 await p.click('.tab[data-tab="site"]'); await p.waitForTimeout(800); await p.click('[data-act=guarAdd]'); await p.waitForTimeout(300); await eng('guarantee form'); await p.locator('.modal [data-x]').first().click();
 await p.click('[data-act=newCert]').catch(()=>{}); await p.waitForTimeout(800); await eng('certificate');
 await p.click('.tab[data-tab="cash"]'); await p.waitForTimeout(1200); await p.click('[data-act=addReceipt]').catch(()=>{}); await p.waitForTimeout(300); await eng('receipt'); await p.locator('.modal [data-x]').first().click().catch(()=>{});
 await p.click('.tab[data-tab="rates"]'); await p.waitForTimeout(500); await p.click('[data-act=rateView][data-v=track]'); await p.waitForTimeout(800); await eng('price tracker'); await p.click('[data-act=phRecord]'); await p.waitForTimeout(300); await eng('record prices'); await p.locator('.modal [data-x]').first().click();
 await p.click('.tab[data-tab="control"]'); await p.waitForTimeout(800); await p.click('[data-act=startSite]').catch(()=>{}); await p.waitForTimeout(300); if(await p.locator('.modal [data-ok]').count()){ await p.click('.modal [data-ok]'); await p.waitForTimeout(1500); }
 await p.click('[data-act=scView][data-v=meet]'); await p.waitForTimeout(400); await p.click('[data-act=meetNew]'); await p.waitForTimeout(400); await eng('meeting form'); await p.locator('.modal [data-x]').first().click();
 await p.click('[data-act=scView][data-v=rfi]'); await p.waitForTimeout(400); await p.click('[data-act=rfiNew]'); await p.waitForTimeout(300); await eng('rfi form'); await p.locator('.modal [data-x]').first().click();
 await p.click('[data-act=account]'); await p.waitForTimeout(300); await eng('account menu'); await p.click('[data-am2=report]'); await p.waitForTimeout(300); await eng('report form'); await p.screenshot({path:'s36_report_tr.png'}); await p.locator('.modal [data-x]').first().click();
 await p.click('[data-act=whatsNew]'); await p.waitForTimeout(300); await eng('whats new'); await p.screenshot({path:'s36_new_tr.png'}); await p.click('.modal [data-ok]');
 await p.click('[data-act=terms]').catch(()=>{}); await p.waitForTimeout(300); console.log('terms:', T(await p.textContent('.modal').catch(()=>'-')).slice(0,120)); await p.click('.modal [data-ok]').catch(()=>{});
 console.log('html dir:', await p.evaluate(()=>document.documentElement.dir), '| lang', await p.evaluate(()=>document.documentElement.lang), '| date sample:', T(await p.textContent('footer').catch(()=>'')).slice(-40));
 await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(400); console.log('phone sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
