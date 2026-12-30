const {chromium}=require('playwright'); const fs=require('fs');
let mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
mock=mock.replace('window.__saved=(window.__saved||[]).concat(x.filename);','window.__saved=(window.__saved||[]).concat(x.filename); window.__blobs=(window.__blobs||[]).concat(x.data);');
const T=s=>s.replace(/\s+/g,' ').trim();
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:\/\/(?!127)/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.goto('http://127.0.0.1:8765/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 const lastBlob=()=>p.evaluate(async()=>{ const b=window.__blobs[window.__blobs.length-1]; return b.text?await b.text():String(b); });
 // ---- letterhead
 await p.click('[data-act=account]'); await p.waitForTimeout(300); console.log('menu:', T(await p.textContent('#accMenu')));
 await p.screenshot({path:'s23_menu.png'}); console.log('brand box', JSON.stringify(await p.locator('[data-am=brand]').boundingBox()), await p.evaluate(()=>{ const b=document.querySelector('[data-am=brand]').getBoundingClientRect(); const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2); return e?(e.className+'|'+e.tagName+'|'+e.textContent.slice(0,40)):'none'; })); await p.click('[data-am=brand]'); await p.waitForTimeout(300);
 await p.fill('[data-bk=name]','Baran Construction Co.'); await p.fill('[data-bk=address]','60m Street, Erbil'); await p.fill('[data-bk=phone]','+964 750 123 4567');
 await p.setInputFiles('#lhFile','s22_menu.png'); await p.waitForTimeout(600);
 console.log('logo preview:', await p.locator('#lhPrev img').count(), 'logo len', await p.evaluate(()=>document.querySelector('#lhPrev img').src.length));
 await p.screenshot({path:'s23_brand.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(500);
 // ---- project + item
 await p.click('[data-act=newProject]'); await p.fill('#npName','Villa 7'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 console.log('undo btn present:', await p.locator('[data-act=undo]').count(), 'disabled:', await p.locator('[data-act=undo]').isDisabled());
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Store'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','2');
 await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','10'); await p.selectOption('#mCur','USD'); await p.fill('#mLab','5000'); await p.selectOption('#mLabCur','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1300);
 const kp=async()=>T(await p.textContent('.ph-kpis'));
 const cnt=()=>p.evaluate(()=>Object.keys(window.__store).filter(k=>/lineItems\//.test(k)).length);
 console.log('after add:', await cnt(), 'items |', await kp());
 await p.click('[data-act=undo]'); await p.waitForTimeout(1500); console.log('after undo:', await cnt(), 'items |', await kp(), '| redo enabled', !(await p.locator('[data-act=redo]').isDisabled()));
 await p.click('[data-act=redo]'); await p.waitForTimeout(1500); console.log('after redo:', await cnt(), 'items |', await kp());
 await p.click('body',{position:{x:5,y:600}}); await p.keyboard.press('Control+z'); await p.waitForTimeout(1500); console.log('after Ctrl+Z:', await cnt(), 'items');
 await p.keyboard.press('Control+y'); await p.waitForTimeout(1500); console.log('after Ctrl+Y:', await cnt(), 'items');
 console.log('room still selected:', T(await p.textContent('#main h2, #main .sec-h').catch(()=>'' )).slice(0,60));
 // ---- BOQ WhatsApp + tender letterhead
 await p.click('.tab:has-text("Bill of quantities")'); await p.waitForTimeout(400);
 await p.click('[data-act=waBoq]'); await p.waitForTimeout(300); console.log('wa text:\n'+await p.inputValue('#waText')); console.log('wa href:', (await p.getAttribute('.modal a.wa','href')).slice(0,60));
 await p.screenshot({path:'s23_wa.png'}); await p.click('.modal [data-x]'); await p.waitForTimeout(200);
 await p.click('[data-act=tender]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600); const td=await lastBlob(); console.log('tender has company:', td.includes('Baran Construction Co.'), 'logo:', /<img src='data:image/.test(td), 'phone:', td.includes('+964 750 123 4567'));
 fs.writeFileSync('t23_tender.html',td);
 // ---- certificate: issue, alerts, paid, print, WhatsApp
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(600); await p.click('[data-act=newCert]'); await p.waitForTimeout(400);
 const pin=p.locator('input[data-chg=certPct]').first(); await pin.fill('50'); await pin.press('Tab'); await p.waitForTimeout(400);
 await p.click('[data-act=issueCert]'); await p.waitForTimeout(400); if(await p.locator('.modal [data-ok]').count()) { await p.click('.modal [data-ok]'); await p.waitForTimeout(600); }
 console.log('cert buttons:', T(await p.textContent('.card-h .btn-row')));
 await p.waitForTimeout(400); console.log('bell hidden:', await p.locator('#bellBtn').isHidden(), 'badge:', await p.textContent('#bellBtn .bell-n'));
 await p.click('#bellBtn'); await p.waitForTimeout(500); console.log('alerts:', T(await p.textContent('#alMenu')));
 await p.screenshot({path:'s23_alerts.png'});
 await p.keyboard.press('Escape'); await p.waitForTimeout(200);
 await p.click('[data-act=printCert]'); await p.waitForTimeout(500); const cd=await lastBlob(); fs.writeFileSync('t23_cert.html',cd); console.log('cert doc company:', cd.includes('Baran Construction Co.'), 'payable row:', /Amount payable this certificate<\/td><td class='n'>([^<]+)/.exec(cd)[1]);
 await p.click('[data-act=waCert]'); await p.waitForTimeout(300); console.log('cert wa:\n'+await p.inputValue('#waText')); await p.click('.modal [data-x]');
 await p.click('[data-act=certPaid]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="7"]','Transfer 445'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700); if(await p.locator('.modal [data-ok]').count()){ await p.click('.modal [data-ok]'); await p.waitForTimeout(700); }   // 3.2.2: a receipt for each currency
 console.log('after paid:', T(await p.textContent('.card-h .btn-row')), '| badge:', await p.textContent('#bellBtn .bell-n'), 'hidden', await p.locator('#bellBtn .bell-n').isHidden());
 await p.click('[data-act=undo]'); await p.waitForTimeout(1500); console.log('undo paid ->', T(await p.textContent('.card-h .btn-row')).slice(0,60));
 await p.click('[data-act=redo]'); await p.waitForTimeout(1500);
 // ---- backup + restore
 await p.click('[data-act=account]'); await p.waitForTimeout(300); await p.click('[data-am=backup]'); await p.waitForTimeout(1200);
 const bk=await lastBlob(); const J=JSON.parse(bk); console.log('backup:', J.kind, 'records', J.records, Object.keys(J.cols).map(k=>k+':'+J.cols[k].length).join(','), 'name', (await p.evaluate(()=>window.__saved.slice(-1)[0])));
 fs.writeFileSync('t23_backup.json',bk);
 await p.click('[data-act=home]'); await p.waitForTimeout(600);
 await p.click('[data-act=account]'); await p.waitForTimeout(300);
 const [fc]=await Promise.all([p.waitForEvent('filechooser'), p.click('[data-am=restore]')]); await fc.setFiles('t23_backup.json'); await p.waitForTimeout(600);
 console.log('restore confirm:', T(await p.textContent('.modal')).slice(0,200)); await p.click('.modal [data-ok]'); await p.waitForTimeout(2500);
 console.log('restored crumb:', await p.textContent('#tbCrumb'), '| kpis', await kp());
 await p.click('.tab:has-text("Progress")'); await p.waitForTimeout(800); console.log('restored cert:', T(await p.textContent('.card-h .btn-row')).slice(0,80));
 // bad file
 await p.click('[data-act=home]'); await p.waitForTimeout(500); console.log('projects:', (await p.locator('.proj-card h3').allTextContents()).join(' | '));
 fs.writeFileSync('t23_bad.json','{"hello":1}'); await p.click('[data-act=account]'); await p.waitForTimeout(300);
 const [fc2]=await Promise.all([p.waitForEvent('filechooser'), p.click('[data-am=restore]')]); await fc2.setFiles('t23_bad.json'); await p.waitForTimeout(500); console.log('bad file toast:', await p.locator('.toast').last().textContent().catch(()=>'-'));
 // ---- team links: QR + WhatsApp
 await p.click('.proj-card >> nth=0'); await p.waitForTimeout(900); await p.click('.tab:has-text("Team")'); await p.waitForTimeout(400);
 const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy')); const addP=async(name,un,job)=>{ await p.click('.tab:has-text("Team")'); await p.waitForTimeout(700); await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 await addP('Ali Hassan','eng.ali','engineer'); await p.waitForTimeout(1500);
 console.log('copy rows enhanced:', await p.locator('.copy-row[data-enh] .sq').count());
 await p.locator('.copy-row[data-enh] .sq').first().click(); await p.waitForTimeout(600); console.log('qr modal:', T(await p.textContent('.modal h3')), '| url', await p.inputValue('.qr-box input'));
 await p.locator('.qr-img').screenshot({path:'s23_qr.png'}); await p.screenshot({path:'s23_qrmodal.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(800); console.log('qr saved:', await p.evaluate(()=>window.__saved.slice(-1)[0]));
 await p.click('.modal [data-x]'); await p.waitForTimeout(200);
 // ---- Arabic + phone
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(500); await p.click('#bellBtn'); await p.waitForTimeout(400); console.log('ar alerts:', T(await p.textContent('#alMenu')).slice(0,160)); await p.keyboard.press('Escape');
 await p.setViewportSize({width:390,height:800}); await p.waitForTimeout(400); console.log('phone scrollWidth', await p.evaluate(()=>document.documentElement.scrollWidth));
 await p.click('#bellBtn'); await p.waitForTimeout(400); const bb=await p.locator('#alMenu').boundingBox(); console.log('phone alerts box', Math.round(bb.x), Math.round(bb.x+bb.width)); await p.screenshot({path:'s23_phone.png'});
 console.log('errors',errs); await b.close(); })();
