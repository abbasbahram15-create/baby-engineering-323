const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1100,height:700}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8766/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('#npName','Tabs'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 const st=async l=>console.log(l, await p.evaluate(()=>{ const w=document.querySelector('nav.tabs').parentNode; const n=document.querySelector('nav.tabs'); return w.className+' sl='+Math.round(n.scrollLeft)+' sw='+n.scrollWidth+' cw='+n.clientWidth; }));
 await st('1100 start:'); await p.waitForTimeout(400); await p.locator('nav.tabs').screenshot({path:'s30_tabs.png'}); await p.screenshot({path:'s30_top.png',clip:{x:0,y:250,width:1100,height:120}});
 await p.click('.hs-b.r'); await p.waitForTimeout(600); await st('after right arrow:');
 await p.mouse.move(500,300); const box=await p.locator('nav.tabs').boundingBox(); await p.mouse.move(box.x+box.width/2,box.y+box.height/2); await p.mouse.wheel(0,-600); await p.waitForTimeout(400); await st('after wheel back:');
 // drag
 await p.mouse.move(box.x+box.width-100,box.y+20); await p.mouse.down(); await p.mouse.move(box.x+200,box.y+20,{steps:8}); await p.mouse.up(); await p.waitForTimeout(300); await st('after drag:'); console.log('tab still', await p.evaluate(()=>document.querySelector('.tab.on').dataset.tab));
 await p.click('.tab[data-tab=rates]'); await p.waitForTimeout(500); await st('rates open (centered):');
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(600); await st('ar:'); await p.screenshot({path:'s30_ar.png',clip:{x:0,y:250,width:1100,height:120}});
 await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(500); await st('phone ar:'); console.log('page sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 const nb=await p.locator('nav.tabs').boundingBox(); await p.screenshot({path:'s30_phone.png',clip:{x:0,y:Math.max(0,nb.y-20),width:390,height:90}});
 console.log('errors',errs); await b.close(); })();
