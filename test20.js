const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(400);
 for(const lg of ['en','ar']){ await p.selectOption('#langSel',lg); await p.waitForTimeout(400);
   console.log(lg,'page scrollWidth',await p.evaluate(()=>document.documentElement.scrollWidth)); await p.screenshot({path:'s20_'+lg+'.png',clip:{x:0,y:0,width:390,height:130}}); }
 console.log('errors',errs); await b.close(); })();
