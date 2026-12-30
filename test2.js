const {chromium}=require('playwright'); const fs=require('fs');
const RO=process.argv[2]==='ro';
const mock=fs.readFileSync('test.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1]
 .replace("window.claude={use:async name=>name==='db'?db:", "window.claude={use:async name=>name==='user'?{can:async()=>"+(!RO)+",canEdit:async()=>"+(!RO)+"}:name==='downloads'?{save:async x=>{window.__saved=x.filename}}:name==='db'?db:");
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:/,r=>{ const u=r.request().url(); const m=u.match(/pdf\.js\/3\.11\.174\/(pdf(?:\.worker)?\.min\.js)/); if(m) return r.fulfill({body:fs.readFileSync('pdfjs/package/build/'+m[1]),contentType:'text/javascript'}); if(/xlsx/.test(u)) return r.fulfill({body:'window.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:a=>({a}),book_append_sheet:(w,s,n)=>{(w.S=w.S||[]).push(n)}},write:()=>new Uint8Array(4)}',contentType:'text/javascript'}); r.abort(); });
 await p.addInitScript(mock);
 if(RO){ await p.addInitScript(()=>{ window.__seed=true; }); }
 await p.goto('file://'+process.cwd()+'/page.html'); await p.waitForTimeout(700);
 if(RO){ console.log('RO new-project button visible:', await p.locator('#tbActions [data-act=newProject]').isVisible()); console.log('watermark', await p.locator('.wm').count(), 'footer', await p.textContent('.foot-mark')); await b.close(); return; }
 await p.click('text=Create your first project');
 await p.fill('.modal [data-f="0"]','Bios Tower'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('text=+ Room by dimensions');
 await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3');
 await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 await p.click('text=+ Add material'); await p.waitForTimeout(200);
 await p.fill('#mRate','25000'); await p.fill('#mLab','8000'); await p.check('#mSaveRate');
 console.log('modal calc:', (await p.textContent('#mBd')).replace(/\s+/g,' ').slice(0,200));
 await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('room row:', (await p.locator('table.items tbody tr').first().textContent()).replace(/\s+/g,' '));
 await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(300);
 console.log('sum strip:', (await p.textContent('.sum-strip')).replace(/\s+/g,' '));
 console.log('bill line:', (await p.locator('table.bill tbody tr').nth(1).textContent()).replace(/\s+/g,' '));
 await p.screenshot({path:'s2_bill.png'});
 await p.click('[data-act=export]'); await p.waitForTimeout(300); console.log('saved file:', await p.evaluate(()=>window.__saved));
 await p.selectOption('#pCur','USD'); await p.waitForTimeout(300); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('after USD:', (await p.textContent('.sum-strip')).replace(/\s+/g,' '));
 await p.click('.tab:has-text("Rate library")'); await p.click('text=Consumption rates'); await p.waitForTimeout(200);
 await p.fill('input[data-k="tile_adh"]','6'); await p.press('input[data-k="tile_adh"]','Tab'); await p.waitForTimeout(300);
 console.log('cons saved:', JSON.stringify(await p.evaluate(()=>Object.entries(window.__store).filter(([k])=>k.startsWith('settings')))));
 await p.click('.tab:has-text("Purchase list")'); await p.waitForTimeout(200);
 console.log('purchase:', (await p.locator('tbody tr').allTextContents()).map(t=>t.replace(/\s+/g,' ')).slice(0,3));
 // PDF
 const p2=await ctx.newPage(); await p2.setContent('<h1 style="font:40px sans-serif">PLAN</h1><div style="width:400px;height:300px;border:4px solid #000"></div>'); const pdf=await p2.pdf(); await p2.close();
 await p.click('.tab:has-text("Building")'); await p.click('.tr.d1'); await p.waitForTimeout(200);
 await p.setInputFiles('input[data-chg="img"]',{name:'plan.pdf',mimeType:'application/pdf',buffer:pdf}); await p.waitForTimeout(3000);
 console.log('pdf canvas:', await p.locator('#trc').count(), await p.locator('text=Read dimensions with AI').count());
 await p.screenshot({path:'s2_pdf.png'});
 console.log('errors',errs); await b.close();
})();
