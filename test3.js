const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1]
 .replace("window.claude={use:async name=>name==='db'?db:", "window.__uid='u_owner'; window.claude={use:async name=>name==='user'?{can:async()=>true,canEdit:async()=>true,isOwner:async()=>window.__uid==='u_owner',id:async()=>window.__uid}:name==='downloads'?{save:async x=>{window.__saved=x.filename}}:name==='db'?db:")
 .replace("const db={collection:col,doc:dc};window.__store=store;","const db={collection:col,doc:dc};window.__store=store; store['projects/old1']={name:'Tower A1',currency:'USD',grandTotal:465,updatedAt:1}; store['projects/old1/rooms/r1']={name:'Hall',floorAreaM2:20,wallPerimeterM:18,wallHeightM:3}; store['materials/x']={item:'Porcelain Tile',defaultUnitCost:12};");
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(mock);
 await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(1000);
 console.log('dbg', errs, await p.evaluate(()=>typeof window.claude+' '+typeof window.__store), (await p.textContent('#main')).slice(0,120)); console.log('owner dashboard:', (await p.locator('.proj-card h3').allTextContents()));
 console.log('legacy left:', await p.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('projects')||k.startsWith('materials'))));
 await p.click('.proj-card'); await p.waitForTimeout(600);
 await p.click('[data-act=share]'); await p.waitForTimeout(200); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 const url=await p.inputValue('#shareUrl'); console.log('share url:', url);
 await p.click('.modal [data-ok]');
 // owner edits room name -> share should resync
 await p.click('.tr.d2'); await p.waitForTimeout(200);
 await p.fill('.h-input','Main Hall'); await p.press('.h-input','Tab'); await p.waitForTimeout(3500);
 const key=url.split('#s-')[1];
 console.log('share meta exists:', await p.evaluate(k=>!!window.__store['sh/'+k+'/x/meta'],key), 'room name in share:', await p.evaluate(k=>window.__store['sh/'+k+'/x/r0'].list[0].name,key));
 // second user opens link
 await p.evaluate(()=>{ window.__uid='u_client'; });
 await p.evaluate(k=>{ location.hash='#s-'+k; },key); await p.waitForTimeout(1200);
 console.log('client sees:', await p.textContent('#tbCrumb'), '| note:', (await p.textContent('.ro-note')).slice(0,40), '| tabs:', await p.locator('.tab').allTextContents(), '| export:', await p.locator('[data-act=export]').count());
 await p.click('[data-act=home]'); await p.waitForTimeout(600);
 console.log('client own projects:', await p.locator('.proj-card').count());
 console.log('errors',errs); await b.close();
})();
