const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1]
 .replace("window.claude={use:async name=>name==='db'?db:", "window.__uid='u_owner'; window.claude={use:async name=>name==='user'?{can:async()=>true,canEdit:async()=>true,isOwner:async()=>window.__uid==='u_owner',id:async()=>window.__uid}:name==='downloads'?{save:async x=>{window.__saved=(window.__saved||[]).concat(x.filename); if(x.filename.endsWith('.html')) x.data.text().then(t=>window.__tender=t)}}:name==='db'?db:")
 .replace("const db={collection:col,doc:dc};window.__store=store;","const db={collection:col,doc:dc};window.__store=store; store['data/users/u_owner/old1']={kind:'project',name:'Tower A1',currency:'USD',grandTotal:465,updatedAt:1}; store['data/users/u_owner/old1/rooms/r1']={name:'Hall',floorAreaM2:20,wallPerimeterM:18,wallHeightM:3};");
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>{ const u=r.request().url(); if(/xlsx/.test(u)) return r.fulfill({body:'window.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:a=>({a}),book_append_sheet:()=>{}},write:()=>new Uint8Array(4)}',contentType:'text/javascript'}); r.abort(); });
 await p.addInitScript(mock); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(900);
 console.log('1 signup shown:', await p.locator('#suForm').count());
 await p.screenshot({path:'s5_signup.png'});
 await p.click('button[type=submit]'); await p.waitForTimeout(200); console.log('  error:', await p.textContent('#suErr'));
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms');
 await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 console.log('2 dashboard projects (migrated):', await p.locator('.proj-card h3').allTextContents(), '| profile:', await p.evaluate(()=>JSON.stringify(window.__store['u/u_owner']).slice(0,90)));
 await p.screenshot({path:'s5_dash.png'});
 await p.click('[data-act=newProject]'); await p.fill('#npName','Bios Tower'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 // set rate for porcelain via library + apply
 await p.evaluate(async()=>{});
 await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(300);
 for(const [k,v] of [['contPct','5'],['ohPct','10'],['profitPct','15']]){ await p.fill(`input[data-k=${k}]`,v); await p.press(`input[data-k=${k}]`,'Tab'); await p.waitForTimeout(250); }
 console.log('3 tender card:', (await p.textContent('.card.tender')).replace(/\s+/g,' ').slice(0,260));
 await p.click('[data-act=adjustRates]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);
 await p.click('[data-act=tender]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(400); console.log('4 tender doc chars:', (await p.evaluate(()=>window.__tender||'')).length);
 await p.click('.tab:has-text("Versions")'); await p.waitForTimeout(400);
 await p.click('[data-act=saveVersion]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 console.log('5 versions rows:', await p.locator('text=Tender v1').count(), '| what-if:', (await p.textContent('.cmp-sum >> nth=-1')).replace(/\s+/g,' '));
 await p.screenshot({path:'s5_versions.png'});
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(400);
 await p.click('[data-act=newCert]'); await p.waitForTimeout(400);
 const pin=p.locator('input[data-chg=certPct]').first(); await pin.fill('50'); await pin.press('Tab'); await p.waitForTimeout(300);
 console.log('6 cert progress:', await p.textContent('.progress-bar span'), '|', (await p.textContent('.cert-sum')).replace(/\s+/g,' ').slice(0,200));
 await p.click('[data-act=addActual]'); await p.fill('.modal [data-f="2"]','Tiles'); await p.fill('.modal [data-f="4"]','150000'); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);
 await p.screenshot({path:'s5_site.png',fullPage:true});
 await p.click('.tab:has-text("Building")'); await p.click('.tr.d1'); await p.waitForTimeout(200);
 await p.click('[data-act=rebar] >> nth=0'); await p.waitForTimeout(200); console.log('7 rebar:', (await p.textContent('#rbOut tfoot')).replace(/\s+/g,' ')); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 // DXF with doors/windows/walls
 const dxf=["0","SECTION","2","HEADER","9","$INSUNITS","70","4","0","ENDSEC","0","SECTION","2","ENTITIES",
  "0","LWPOLYLINE","8","ROOMS","90","4","70","1","10","0","20","0","10","4000","20","0","10","4000","20","3000","10","0","20","3000",
  "0","TEXT","8","TXT","10","1500","20","1500","1","KITCHEN H=3000",
  "0","INSERT","8","A-DOOR","2","DOOR-900","10","2000","20","0",
  "0","INSERT","8","A-GLAZ","2","WIN1200","10","4000","20","1500",
  "0","LINE","8","A-WALL","10","0","20","-100","11","8000","21","-100",
  "0","LINE","8","A-WALL","10","0","20","100","11","8000","21","100","0","ENDSEC","0","EOF"].join("\n");
 await p.setInputFiles('input[data-chg="dxf"]',{name:'plan.dxf',mimeType:'application/dxf',buffer:Buffer.from(dxf)}); await p.waitForTimeout(400); await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 console.log('8 detected:', await p.locator('.det-i').allTextContents(), '| walls:', await p.locator('.walls-box').count());
 await p.click('[data-act=cadWalls]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(400);
 await p.click('[data-act=acceptPoly]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 console.log('  room openings/height:', await p.evaluate(()=>{ const r=Object.entries(window.__store).find(([k,v])=>k.includes('/rooms/')&&v.name==='KITCHEN H=3000'); return r?JSON.stringify([r[1].openings.length,r[1].wallHeightM]):'none'; }));
 await p.click('.tab:has-text("Purchase")'); await p.waitForTimeout(300); await p.check('input[data-chg=rfqPick] >> nth=0'); await p.waitForTimeout(200);
 await p.click('[data-act=rfq]'); await p.fill('.modal [data-f="0"]','Rafidain'); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);
 console.log('9 rfq:', (await p.inputValue('#rfqText')).split('\n').slice(0,4).join(' / ')); await p.click('.modal [data-ok]');
 await p.click('[data-act=share]'); await p.click('#teamMake'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 const turl=await p.inputValue('#teamUrl').catch(()=>'none'); console.log('10 team url:', turl);
 await p.click('.modal [data-ok]').catch(()=>{});
 await p.click('[data-act=home]'); await p.waitForTimeout(500); console.log('  dashboard chips:', await p.locator('.chip.team').count());
 await p.click('[data-act=admin]'); await p.waitForTimeout(800); console.log('11 admin users:', (await p.locator('tbody tr').allTextContents()).map(t=>t.replace(/\s+/g,' ')));
 await p.click('tbody tr >> nth=0'); await p.waitForTimeout(500); await p.click('tbody tr >> nth=0'); await p.waitForTimeout(800);
 console.log('  admin view note:', (await p.textContent('.ro-note').catch(()=>'')).slice(0,60), '| crumb:', await p.textContent('#tbCrumb'));
 await p.click('[data-theme-v=dark]'); await p.waitForTimeout(800); await p.waitForTimeout(200); console.log('12 theme:', await p.getAttribute('html','data-theme'));
 await p.screenshot({path:'s5_dark.png'});
 console.log('errors',errs); await b.close();
})();
