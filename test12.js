const {chromium}=require('playwright');
const mock=`(()=>{const store=JSON.parse(localStorage.getItem('__db')||'{}');let n=+(localStorage.getItem('__n')||0);
const save=()=>{localStorage.setItem('__db',JSON.stringify(store));localStorage.setItem('__n',String(n));};
function docs(path){const depth=path.split('/').length;return Object.keys(store).filter(k=>k.startsWith(path+'/')&&k.split('/').length===depth+1).map(k=>({id:k.split('/').pop(),data:()=>JSON.parse(JSON.stringify(store[k])),exists:true}));}
function col(path){const q={add:async d=>{const id='d'+(++n);store[path+'/'+id]=JSON.parse(JSON.stringify(d));save();return {id};},get:async()=>({docs:docs(path)}),orderBy:()=>q,limit:()=>q,doc:id=>dc(path+'/'+id)};return q;}
function dc(p){return {get:async()=>({exists:!!store[p],data:()=>JSON.parse(JSON.stringify(store[p]||{}))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d));save();},update:async d=>{store[p]=Object.assign(store[p]||{},JSON.parse(JSON.stringify(d)));save();},delete:async()=>{delete store[p];save();}};}
const db={collection:col,doc:dc};window.__store=store; const UID=localStorage.getItem('__uid')||'u_owner';
window.claude={use:async name=>name==='user'?{can:async()=>true,canEdit:async()=>UID==='u_owner',isOwner:async()=>UID==='u_owner',id:async()=>UID}:name==='db'?db:name==='assets'?{upload:async b=>({id:'a1',url:'data:image/gif;base64,R0lGODlhAQABAAAAACw=' })}:name==='downloads'?{save:async()=>{}}:null};})();`;
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1300,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(900); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Manager Kawa','kawa.pm');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Site Test'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(400); await p.click('[data-act=startSite]'); await p.click('.modal [data-ok]'); await p.waitForFunction(()=>!document.body.classList.contains('busy')); await p.waitForTimeout(500);
 await p.click('[data-act=scView][data-v=team]'); await p.waitForTimeout(300);
 await p.click('[data-act=addMember]'); await p.fill('.modal [data-f="0"]','Ali Hassan'); await p.fill('.modal [data-f="1"]','eng.ali'); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big');
 const engCode=(await p.textContent('.code-big')).trim(); await p.click('.modal [data-ok]'); await p.waitForFunction(()=>!document.body.classList.contains('busy'));
 await p.click('[data-act=addMember]'); await p.fill('.modal [data-f="0"]','Saman Buyer'); await p.fill('.modal [data-f="1"]','saman.buy'); await p.selectOption('.modal [data-f="2"]','buyer'); await p.click('.modal [data-ok]'); await p.waitForSelector('.code-big');
 const buyCode=(await p.textContent('.code-big')).trim(); await p.click('.modal [data-ok]'); await p.waitForFunction(()=>!document.body.classList.contains('busy')); await p.waitForTimeout(300);
 const siteLink=await p.inputValue('#siteLinkIn'), teamLink=await p.inputValue('#teamLinkIn').catch(()=>'');
 console.log('1 codes', engCode, buyCode, '| links', siteLink.split('#')[1], teamLink.split('#')[1]);
 await p.click('[data-act=scView][data-v=tasks]'); await p.click('[data-act=genTasks]'); await p.waitForTimeout(1500); console.log('2 tasks:', await p.locator('.g-row').count());
 await p.click('[data-act=scView][data-v=labour]'); await p.fill('input[data-k=_default]','30000'); await p.press('input[data-k=_default]','Tab'); await p.waitForTimeout(500);
 await p.waitForTimeout(3000); // let the site copy publish
 // ENGINEER
 await as('u_eng','#'+siteLink.split('#')[1]); await signup('Ali Hassan','ali.h'); await p.waitForTimeout(500);
 console.log('3 join form:', await p.locator('#jnForm').count());
 await p.fill('#jnUser','eng.ali'); await p.fill('#jnCode','000000'); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(400); console.log('  wrong code msg:', await p.textContent('#jnErr'));
 await p.fill('#jnCode',engCode); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(1500);
 console.log('4 worker view:', (await p.textContent('.wk-head')).replace(/\s+/g,' '), '| prices visible?', /IQD/.test(await p.textContent('#main')));
 const priv=await p.evaluate(()=>{ const k=Object.keys(window.__store).filter(k=>k.startsWith('w/')&&/\/c\d+$/.test(k)); return k.map(x=>window.__store[x].s).join('').match(/unitCost|labourRate|grandTotal|rate"|"amt"/g); });
 console.log('  price fields in site copy:', priv);
 await p.click('[data-act=wkReport]'); await p.waitForTimeout(400);
 console.log('5 before:', (await p.locator('[data-mq]').evaluateAll(els=>els.map(e=>e.value))).slice(0,5).join(','));
 const pn=p.locator('[data-pn]').first(); await pn.fill('50'); await pn.dispatchEvent('input'); console.log('  after tiling 50%:', (await p.locator('[data-mq]').evaluateAll(els=>els.map(e=>e.value))).slice(0,6).join(',')); const mq=p.locator('[data-mq]').first(); const v=+(await mq.inputValue()); await mq.fill(String(v+3));
 await p.locator('[data-lw]').first().fill('2'); await p.fill('#rfNote','Tiling started'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.click('[data-act=wkTab][data-v=progress]'); await p.waitForTimeout(200); console.log('6 worker progress:', (await p.locator('.wk-row').allTextContents()).map(t=>t.replace(/\s+/g,' ')).join(' | '));
 await p.screenshot({path:'s11_worker.png',fullPage:true});
 // MANAGER
 await as('u_owner'); console.log('dash:', (await p.textContent('#main')).replace(/\s+/g,' ').slice(0,300)); await p.click('.proj-card'); await p.waitForTimeout(1500); console.log('after:', (await p.textContent('#main')).replace(/\s+/g,' ').slice(0,200)); await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(1500);
 console.log('7 cost tree:', (await p.locator('.ctree tbody tr').allTextContents()).map(t=>t.replace(/\s+/g,' ')).join(' | '));
 console.log('  hero:', (await p.textContent('.sc-kpis')).replace(/\s+/g,' '));
 await p.screenshot({path:'s11_cost.png',fullPage:true});
 await p.click('[data-act=scView][data-v=materials]'); await p.waitForTimeout(300); console.log('8 materials row:', (await p.locator('tbody tr').first().textContent()).replace(/\s+/g,' '));
 await p.click('[data-act=scView][data-v=reports]'); await p.waitForTimeout(300); await p.click('[data-act=repStatus]'); await p.waitForTimeout(500);
 await p.click('[data-act=scView][data-v=cost]'); await p.waitForTimeout(300); console.log('9 after reject:', (await p.textContent('.sc-hero .ring b')));
 await p.click('[data-act=scView][data-v=reports]'); await p.click('[data-act=repStatus]'); await p.waitForTimeout(500);
 // BUYER
 await as('u_buy','#'+teamLink.split('#')[1]); await signup('Saman','saman'); await p.waitForTimeout(500);
 await p.fill('#jnUser','saman.buy'); await p.fill('#jnCode',buyCode); await p.click('#jnForm button[type=submit]'); await p.waitForTimeout(2000);
 console.log('10 buyer in project:', await p.textContent('#tbCrumb'), '| edit buttons:', await p.locator('[data-act=addMaterial]:visible, [data-act=addRoom]:visible').count());
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(1500); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(300);
 await p.click('[data-act=addPurchase]'); await p.fill('.modal [data-f="3"]','40'); await p.fill('.modal [data-f="4"]','3500'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 console.log('11 buyer purchases strip:', (await p.textContent('.sum-strip')).replace(/\s+/g,' '));
 await p.click('[data-act=scView][data-v=cost]'); await p.waitForTimeout(300); console.log('12 spent after price:', (await p.textContent('.sc-kpis')).replace(/\s+/g,' '));

 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(1500);
 await p.click('.tab:has-text("Rate library")'); await p.waitForTimeout(400);
 for(const [id,m,l] of [['f_porc60',25000,8000],['f_skirt_tile',6000,2000],['w_plaster',4000,3000],['w_matt',2500,1500],['c_gyp_std',22000,6000]]){ const el=p.locator(`input[data-k=mat][data-id=${id}]`); await el.fill(String(m)); await el.press('Tab'); await p.waitForTimeout(200); const e2=p.locator(`input[data-k=lab][data-id=${id}]`); await e2.fill(String(l)); await e2.press('Tab'); await p.waitForTimeout(200); }
 await p.click('[data-act=applyRates]'); await p.waitForTimeout(1500);
 await p.click('.tab:has-text("Site control")'); await p.waitForTimeout(1500);
 await p.click('[data-act=scView][data-v=materials]'); await p.waitForTimeout(300);
 const pi=p.locator('tr:has-text("Porcelain floor tile 60x60") input[data-chg=matPrice]'); await pi.fill('1300'); await pi.press('Tab'); await p.waitForTimeout(400);
 await p.click('[data-act=scView][data-v=cost]'); await p.waitForTimeout(500);
 console.log('13 priced hero:', (await p.textContent('.sc-kpis')).replace(/\s+/g,' '));
 await p.screenshot({path:'s12_cost.png',fullPage:true});
 await as('u_eng'); await p.setViewportSize({width:400,height:860}); await p.click('.proj-card'); await p.waitForTimeout(1500); await p.click('[data-act=wkReport]'); await p.waitForTimeout(400);
 const pn2=p.locator('[data-pn]').first(); await pn2.fill('100'); await pn2.dispatchEvent('input'); await p.waitForTimeout(200);
 await p.screenshot({path:'s12_worker_form.png'});
 console.log('errors',errs.filter(e=>!/localStorage/.test(e))); await b.close(); })();
