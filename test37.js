const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 const db=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__db')));
 const setDb=fn=>p.evaluate(fn);
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await p.fill('#suName','Kawa Owner'); await p.fill('#suUser','kawa.pm'); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 const newProj=async(name,a,b2,fx)=>{ await p.click('[data-act=newProject]'); await p.waitForTimeout(300); await p.fill('#npName',name); if(a){ await p.selectOption('#npCur',a); await p.selectOption('#npCur2',b2); } if(fx) await p.fill('#npFx',fx); await p.click('.modal [data-ok]'); await p.waitForTimeout(1000); };
 const addRoom=async(name)=>{ await p.locator('[data-act=addRoom]').first().click(); await p.fill('.modal [data-f="0"]',name); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800); };
 const tab=async k=>{ await p.click(`.tab[data-tab="${k}"]`); await p.waitForTimeout(800); };
 // 1. IQD + USD project: a tile at IQD 20,000 saved to the library
 await newProj('Erbil Tower'); await addRoom('Hall');
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); const item=await p.inputValue('#mItem'); await p.fill('#mRate','20000'); await p.selectOption('#mCur','IQD'); await p.check('#mSaveRate'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 let d=await db(); console.log('1 item', item, '| library doc:', JSON.stringify(d['u/u_owner/lib/r_'+item]&&{mats:d['u/u_owner/lib/r_'+item].mats,labs:d['u/u_owner/lib/r_'+item].labs}));
 await tab('rates'); console.log('  rate table head:', T(await p.locator('.lib-tbl thead').first().textContent()));
 const labUSD=p.locator(`.lib-tbl [data-id="${item}"][data-k=lab][data-c=USD]`); await labUSD.fill('2.5'); await labUSD.dispatchEvent('change'); await p.waitForTimeout(500);
 d=await db(); console.log('  after labour USD:', JSON.stringify(d['u/u_owner/lib/r_'+item].labs));
 // 2. EUR + GBP project: the same tile has no EUR price — the form offers the other currencies
 await p.click('[data-act=home]'); await p.waitForTimeout(700); await newProj('Berlin Office','EUR','GBP','1.17'); await addRoom('Office');
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300); await p.selectOption('#mItem',item).catch(()=>{}); await p.waitForTimeout(900);
 console.log('2 rate field:', JSON.stringify(await p.inputValue('#mRate')), '| hint:', T(await p.textContent('#mLibHint').catch(()=>'-')));
 await p.screenshot({path:'s37_hint.png'});
 await p.click('#mLibHint [data-uselib]'); await p.waitForTimeout(300); console.log('  after Use:', await p.inputValue('#mRate'), await p.inputValue('#mCur'), '| lab', await p.inputValue('#mLab'));
 await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await tab('rates'); console.log('  Berlin table head:', T(await p.locator('.lib-tbl thead').first().textContent()), '| also saved:', T(await p.locator('.lib-oth').first().textContent().catch(()=>'-')));
 await p.click('[data-act=libFill]'); await p.waitForTimeout(500); console.log('  fill modal:', T(await p.textContent('.modal')).slice(0,330)); await p.screenshot({path:'s37_fill.png'});
 await p.fill('.modal [data-lfr="IQD"]','1612.9'); await p.waitForTimeout(150); console.log('  converted:', T(await p.locator('.modal [data-lfo="0"]').textContent()));
 await p.click('.modal [data-ok]'); await p.waitForTimeout(800); d=await db(); console.log('  library now:', JSON.stringify(d['u/u_owner/lib/r_'+item].mats), JSON.stringify(d['u/u_owner/lib/r_'+item].labs));
 // 3. reminder: the Erbil rate is 40 days old
 const erbil=Object.entries(d).find(([k,v])=>/^u\/u_owner\/p\/[^/]+$/.test(k)&&v.name==='Erbil Tower')[0];
 await p.evaluate(k=>{ const x=JSON.parse(localStorage.getItem('__db')); x[k].fxAt=Date.now()-40*864e5; localStorage.setItem('__db',JSON.stringify(x)); },erbil);
 await p.goto('about:blank'); await p.goto(url); await p.waitForTimeout(1500); await p.click('.proj-card:has-text("Erbil Tower")'); await p.waitForTimeout(1800);
 console.log('3 banner:', T(await p.textContent('.fx-stale').catch(()=>'none')), '| bell:', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 await p.click('.fx-stale [data-act=fxUpdate]'); await p.waitForTimeout(400); console.log('  modal:', T(await p.textContent('.modal')).slice(0,240)); await p.fill('#fxNewIn','1450'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1000);
 console.log('  banner after:', await p.locator('.fx-stale').count(), '| rate field:', await p.inputValue('#pFx'));
 d=await db(); console.log('  tracker fx entries:', Object.values(d).filter(v=>v.key==='fx'||/^fx_/.test(v.key||'')).map(v=>v.key+'='+v.price+'/'+v.src).join(', '));
 await tab('rates'); await p.click('[data-act=rateView][data-v=track]'); await p.waitForTimeout(900); console.log('  tracker rows:', (await p.locator('.ph-tbl tbody tr td:first-child').allTextContents()).map(T).filter(x=>/Exchange|rate/i.test(x)).join(' | '));
 // 4. records in both currencies, then convert IQD + USD → USD + EUR
 await tab('cash'); await p.click('[data-act=addReceipt]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="2"]','1000'); await p.selectOption('.modal [data-f="3"]','USD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.click('[data-act=addReceipt]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="2"]','2900000'); await p.selectOption('.modal [data-f="3"]','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 console.log('4 cash before:', T(await p.textContent('.cash-hero').catch(()=>'-')).slice(0,80));
 await p.click('.cur-chg'); await p.waitForTimeout(1200); await p.selectOption('#ccA','USD'); await p.selectOption('#ccB','EUR'); await p.waitForTimeout(300);
 await p.fill('#ccFx','1.16'); await p.selectOption('.modal [data-cct="IQD"]','USD').catch(()=>{}); await p.waitForTimeout(300); console.log('  IQD row:', T(await p.locator('.modal .cc-row').first().textContent())); await p.fill('.modal [data-ccr="IQD"]','1450'); await p.waitForTimeout(300);
 console.log('  convert modal:', T(await p.textContent('.modal')).slice(0,520)); await p.screenshot({path:'s37_convert.png'});
 await p.click('.modal [data-ok]'); await p.waitForTimeout(3500);
 d=await db(); const proj=d[erbil]; console.log('  project now:', JSON.stringify({curs:proj.curs,fx:proj.fx,currency:proj.currency}));
 const li=Object.entries(d).filter(([k])=>k.startsWith(erbil+'/lineItems/')).map(([k,v])=>v.unitCost+' '+v.cur); const rc=Object.entries(d).filter(([k])=>k.startsWith(erbil+'/receipts/')).map(([k,v])=>v.amount+' '+v.cur+' fx='+v.fx);
 console.log('  items:', li.join(', '), '| receipts:', rc.join(', '), '| versions:', Object.entries(d).filter(([k])=>k.startsWith(erbil+'/versions/')).map(([k,v])=>v.name+' '+JSON.stringify(v.curs)).join(' ; '));
 console.log('  header:', T(await p.textContent('.kpi')).slice(0,90), '| cash:', T(await p.textContent('.cash-hero').catch(()=>'-')).slice(0,90));
 await tab('versions'); console.log('  versions table:', T(await p.locator('table').first().textContent()).slice(0,200));
 // 5. combined total
 await p.click('[data-act=home]'); await p.waitForTimeout(1500); for(const n of ['Berlin Office']){ await p.click(`.proj-card:has-text("${n}")`); await p.waitForTimeout(1500); await p.click('[data-act=home]'); await p.waitForTimeout(1200); }
 await p.click('[data-act=coAllOn]'); await p.waitForTimeout(800); await p.selectOption('[data-chg=coCur]','USD'); await p.waitForTimeout(900);
 console.log('5 combined:', T(await p.textContent('.co-all')).slice(0,360)); await p.screenshot({path:'s37_overview.png',fullPage:true});
 await p.setViewportSize({width:390,height:820}); await p.waitForTimeout(400); console.log('  phone sw', await p.evaluate(()=>document.documentElement.scrollWidth));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
