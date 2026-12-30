const {chromium}=require('playwright'); const fs=require('fs');
let mock=fs.readFileSync('test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
// db throws a network error while the browser is offline
mock=mock.replace("const db={collection:col,doc:dc};","const off=()=>!navigator.onLine||window.__off; const wrapF=o=>new Proxy(o,{get:(t,k)=>{const v=t[k]; if(typeof v!=='function') return v; return (...a)=>{ const r=v.apply(t,a); if(r&&typeof r.then==='function') return off()?Promise.reject(new Error('Failed to fetch')):r; return (r&&typeof r==='object')?wrapF(r):r; };}}); const db=wrapF({collection:col,doc:dc});");
const T=s=>(s||'').replace(/\s+/g,' ').trim();
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8766/page2.html'; const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1100); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 const tab=async k=>{ await p.click(`.tab[data-tab="${k}"]`); await p.waitForTimeout(900); };
 const addPerson=async(name,un,job)=>{ await p.click('[data-act=personAdd]'); await p.waitForTimeout(300); await p.fill('#pnName',name); await p.fill('#pnUser',un); await p.selectOption('#pnJob',job); await p.waitForTimeout(150); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big'); const c=(await p.textContent('.code-big')).trim(); const msg=await p.inputValue('#codeMsg'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(400); return {c,link:msg.match(/https:\S+/)[0]}; };
 const join=async(u,link,name,un,code)=>{ await as(u,'#'+link.split('#')[1]); await signup(name,un+'x'); await p.waitForTimeout(400); if(await p.locator('#jnForm').count()){ await p.fill('#jnUser',un); await p.fill('#jnCode',code); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(2200); } };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Kawa Owner','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Tower B'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Hall'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','4'); await p.selectOption('.modal [data-f="9"]','no'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=addMaterial]'); await p.fill('#mRate','20000'); await p.selectOption('#mCur','IQD'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 // site engineer
 await tab('team'); const eng=await addPerson('Hemn Site','hemn.site','engineer');
 // client link
 await tab('site'); await p.click('[data-act=clientMake]'); await p.waitForTimeout(900); const clientLink=await p.inputValue('#clientLinkIn'); console.log('1 client link ok', /#c-/.test(clientLink));
 // engineer raises an RFI from the phone
 await join('u_eng',eng.link,'Hemn','hemn.site',eng.c); await p.setViewportSize({width:390,height:820});
 console.log('2 eng tabs:', T(await p.textContent('.wk .seg')));
 await p.click('[data-act=wkTab][data-v=rfi]'); await p.waitForTimeout(300); console.log('  rfi tab:', T(await p.textContent('.wk')).slice(0,300));
 await p.click('[data-act=rfiNew]'); await p.waitForTimeout(300); await p.fill('#rTitle','Beam B12 level differs'); await p.fill('#rQ','S-104 shows +3.20, A-201 shows +3.05. Which one?'); await p.fill('#rRef','S-104 rev B'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 await p.click('[data-act=rfiView][data-v=sub]'); await p.click('[data-act=subNew]'); await p.waitForTimeout(300); await p.fill('#rTitle','Porcelain 60x60 Ankara Grey'); await p.fill('#rMaker','Kale'); await p.click('.modal [data-ok]'); await p.waitForTimeout(900);
 console.log('3 eng sub list:', T(await p.textContent('.rfi')).slice(0,140)); await p.screenshot({path:'s31_phone.png'});
 // offline on the phone: a site report queued and sent later
 await ctx.setOffline(true); await p.evaluate(()=>window.dispatchEvent(new Event('offline'))); await p.waitForTimeout(400);
 await p.click('[data-act=rfiView][data-v=rfi]'); await p.click('[data-act=rfiNew]'); await p.waitForTimeout(300); await p.fill('#rTitle','Offline question'); await p.fill('#rQ','Door D3 swing?'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 console.log('4 offline badge:', T(await p.textContent('#netBtn').catch(()=>'none')), '| list has it:', /Offline question/.test(await p.textContent('#main')));
 const inStore=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('__db'))).some(d=>d.subject==='Offline question'));
 console.log('  in db while offline?', await inStore());
 await p.click('#netBtn'); await p.waitForTimeout(300); console.log('  net modal:', T(await p.textContent('.modal')).slice(0,200)); await p.screenshot({path:'s31_offline.png'}); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
 await ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online'))); await p.waitForTimeout(2500);
 console.log('5 after online in db?', await inStore(), '| badge hidden:', await p.evaluate(()=>{const b=document.getElementById('netBtn'); return !b||b.hidden;}));
 // owner answers and sends the material to the client
 await p.setViewportSize({width:1300,height:900}); await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2200);
 console.log('6 owner alerts:', await p.textContent('#bellBtn .bell-n').catch(()=>'-'));
 await tab('control'); await p.click('[data-act=scView][data-v=rfi]'); await p.waitForTimeout(500);
 console.log('  rfi list:', T(await p.textContent('#main')).match(/RFI-\d+[^R]*/g));
 await p.locator('[data-act=rfiAnswer]').last().click(); await p.waitForTimeout(300); await p.fill('.modal [data-f="0"]','Use +3.20 as per structural drawing.'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.locator('[data-act=rfiToClient]').first().click(); await p.waitForTimeout(800);
 await p.click('[data-act=rfiView][data-v=sub]'); await p.waitForTimeout(300); await p.click('[data-act=subToClient]'); await p.waitForTimeout(900);
 console.log('7 sub after send:', T(await p.textContent('.rfi')).slice(0,200));
 await p.screenshot({path:'s31_owner.png',fullPage:true});
 // client approves
 await as('u_client','#'+clientLink.split('#')[1]); await signup('Mr Client','client.one'); await p.waitForTimeout(1500);
 console.log('8 client sees:', T(await p.textContent('#main')).match(/(Questions for you[^.]{0,80}|Materials waiting[^.]{0,80})/g));
 await p.click('[data-act=clSub][data-v=approvedNotes]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="0"]','Use matt finish only'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.click('[data-act=clAnswer]'); await p.waitForTimeout(300); await p.fill('.modal [data-f="0"]','Door opens inward.'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.screenshot({path:'s31_client.png',fullPage:true});
 // owner: decisions applied
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(2500); await tab('control'); await p.click('[data-act=scView][data-v=rfi]'); await p.waitForTimeout(500);
 console.log('9 rfis:', T(await p.textContent('#main')).match(/(Answered|Waiting for answer|Closed|Late)/g), '| client answer:', /Door opens inward/.test(await p.textContent('#main')));
 await p.click('[data-act=rfiView][data-v=sub]'); await p.waitForTimeout(300); console.log('  sub:', T(await p.textContent('.rfi')).slice(0,220));
 await tab('site'); console.log('  client decisions:', T(await p.textContent('.cl-dec').catch(()=>'')).slice(0,200));
 // daily summary
 await p.click('[data-act=home]'); await p.waitForTimeout(1500); await p.click('[data-act=dailySum]'); await p.waitForTimeout(2500);
 console.log('10 daily:', T(await p.textContent('.ds-out')).slice(0,500)); await p.screenshot({path:'s31_daily.png'});
 await p.selectOption('#langSel','ckb').catch(()=>{}); await p.waitForTimeout(500); await p.click('[data-ds="0"]'); await p.waitForTimeout(2000); console.log('  ckb:', T(await p.textContent('.modal')).slice(0,200));
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
