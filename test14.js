const {chromium}=require('playwright');
const mock=`(()=>{const store=JSON.parse(localStorage.getItem('__db')||'{}');let n=+(localStorage.getItem('__n')||0);
const save=()=>{localStorage.setItem('__db',JSON.stringify(store));localStorage.setItem('__n',String(n));};
function docs(path){const depth=path.split('/').length;return Object.keys(store).filter(k=>k.startsWith(path+'/')&&k.split('/').length===depth+1).map(k=>({id:k.split('/').pop(),data:()=>JSON.parse(JSON.stringify(store[k])),exists:true}));}
function col(path){const q={add:async d=>{const id='d'+(++n);store[path+'/'+id]=JSON.parse(JSON.stringify(d));save();return {id};},get:async()=>({docs:docs(path)}),orderBy:()=>q,limit:()=>q,doc:id=>dc(path+'/'+id)};return q;}
function dc(p){return {get:async()=>({exists:!!store[p],data:()=>JSON.parse(JSON.stringify(store[p]||{}))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d));save();},update:async d=>{store[p]=Object.assign(store[p]||{},JSON.parse(JSON.stringify(d)));save();},delete:async()=>{delete store[p];save();}};}
const db={collection:col,doc:dc};window.__store=store; const UID=localStorage.getItem('__uid')||'u_owner';
window.claude={use:async name=>name==='user'?{can:async()=>true,canEdit:async()=>UID==='u_owner',isOwner:async()=>UID==='u_owner',id:async()=>UID}:name==='db'?db:name==='assets'?{upload:async b=>({id:'a1',url:'data:image/gif;base64,R0lGODlhAQABAAAAACw=' })}:name==='downloads'?{save:async()=>{}}:null};})();`;
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({viewport:{width:1280,height:900}}); const p=await ctx.newPage();
 const errs=[]; p.on('pageerror',e=>errs.push(e.message)); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort()); await p.addInitScript(mock);
 const url='http://127.0.0.1:8765/page.html';
 const as=async(u,hash)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(url+(hash||'')); await p.waitForTimeout(1000); };
 const signup=async(name,user)=>{ if(await p.locator('#suForm').count()){ await p.fill('#suName',name); await p.fill('#suUser',user); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);} };
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await signup('Owner Name','owner.x');
 await p.click('[data-act=newProject]'); await p.fill('#npName','Client Villa'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Kitchen'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1200);
 await p.click('[data-act=share]'); await p.click('#mkShare'); await p.waitForFunction(()=>!document.body.classList.contains('busy')); await p.waitForSelector('#shareUrl');
 const link=await p.inputValue('#shareUrl'); console.log('1 share link:', link.split('#')[1]); await p.click('.modal [data-ok]');
 await p.click('.tr.d2 >> nth=0').catch(()=>{}); await p.waitForTimeout(200);
 await p.locator('.h-input').first().fill('Kitchen Main'); await p.locator('.h-input').first().press('Tab'); await p.waitForTimeout(3500);
 await as('u_client','#'+link.split('#')[1]); await signup('Client Person','client.p'); await p.waitForTimeout(1500);
 console.log('2 client sees:', await p.textContent('#tbCrumb'), '| note:', (await p.textContent('.ro-note').catch(()=>'')).slice(0,40));
 console.log('  tabs:', (await p.locator('.tab').allTextContents()).join(', '));
 console.log('  export button:', await p.locator('[data-act=export]:visible').count(), '| edit buttons:', await p.locator('[data-act=addMaterial]:visible,[data-act=addRoom]:visible,[data-act=delRoom]:visible').count());
 console.log('  room renamed visible:', (await p.textContent('#main')).includes('Kitchen Main'));
 await p.click('[data-act=home]'); await p.waitForTimeout(800); console.log('3 client own projects:', await p.locator('.proj-card').count());
 await as('u_owner'); await p.click('.proj-card'); await p.waitForTimeout(1200); await p.click('[data-act=share]'); await p.click('#stopShare'); await p.click('.modal [data-ok]'); await p.waitForTimeout(1500);
 await as('u_client','#'+link.split('#')[1]); await p.waitForTimeout(800); console.log('4 after stop:', (await p.textContent('#main')).replace(/\s+/g,' ').slice(0,60));
 console.log('errors',[...new Set(errs.filter(e=>!/localStorage/.test(e)))]); await b.close(); })();
