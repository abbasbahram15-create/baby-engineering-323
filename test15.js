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
 await p.goto(url); await p.evaluate(()=>{localStorage.clear(); localStorage.setItem('__uid','u_owner');}); await p.goto(url); await p.waitForTimeout(800);
 await p.fill('#suName','Owner Name'); await p.fill('#suUser','owner.x'); await p.fill('#suAge','30'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1200);
 const idle=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'));
 const tree=async()=>(await p.locator('.tr').allTextContents()).map(t=>t.replace(/\s+/g,' ').trim()).join(' | ');
 const fields=async()=>(await p.locator('#npBody .fld>span, #npBody .np-n>span, #npBody .np-head').allTextContents()).map(t=>t.trim()).join(' / ');
 // ROOM
 await p.click('[data-act=newProject]'); await p.fill('#npName','Room job'); await p.click('[data-scope=room]'); console.log('ROOM fields:', await fields());
 await p.fill('#npRoom','Master Bedroom'); await p.fill('#npL','5'); await p.fill('#npW','4'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(800);
 console.log('  tree:', await tree(), '| crumb', await p.textContent('#tbCrumb'));
 await p.click('[data-act=home]'); await p.waitForTimeout(600);
 // APARTMENT
 await p.click('[data-act=newProject]'); await p.fill('#npName','Apt job'); console.log('APARTMENT fields:', await fields()); await p.fill('#npApt','3-bedroom'); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(800);
 console.log('  tree:', await tree()); await p.click('[data-act=home]'); await p.waitForTimeout(600);
 // FLOOR
 await p.click('[data-act=newProject]'); await p.fill('#npName','Floor job'); await p.click('[data-scope=floor]'); await p.fill('#npTypes','2'); await p.locator('#npTypes').dispatchEvent('change'); await p.waitForTimeout(100);
 console.log('FLOOR fields:', await fields());
 await p.locator('[data-path="aptTypes.0.count"]').fill('3'); await p.locator('[data-path="aptTypes.1.name"]').fill('Type B (2-bed)'); await p.locator('[data-path="aptTypes.1.count"]').fill('2');
 console.log('  total line:', await p.textContent('.np-total')); await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(800);
 console.log('  tree:', await tree()); await p.click('[data-act=home]'); await p.waitForTimeout(600);
 // BUILDING
 await p.click('[data-act=newProject]'); await p.fill('#npName','Tower job'); await p.click('[data-scope=building]'); await p.fill('#npFtypes','3'); await p.locator('#npFtypes').dispatchEvent('change'); await p.waitForTimeout(100);
 await p.locator('[data-path="floorTypes.2.name"]').fill('Penthouse'); await p.locator('[data-path="floorTypes.1.count"]').fill('6');
 await p.locator('[data-ftypes="2"]').fill('1'); await p.locator('[data-ftypes="2"]').dispatchEvent('change'); await p.waitForTimeout(100); await p.locator('[data-path="floorTypes.2.apts.0.name"]').fill('Penthouse 4-bed');
 console.log('BUILDING total:', await p.textContent('.np-total'));
 await p.screenshot({path:'s15_building.png'});
 await p.click('.modal [data-ok]'); await idle(); await p.waitForTimeout(1000);
 console.log('  tree:', await tree()); console.log('  kpi rooms/area:', (await p.textContent('.ph-kpis')).replace(/\s+/g,' '));
 // Arabic view of the form
 await p.click('[data-act=home]'); await p.selectOption('#langSel','ar'); await p.waitForTimeout(300); await p.click('[data-act=newProject]'); await p.click('[data-scope=building]'); await p.waitForTimeout(200);
 await p.screenshot({path:'s15_building_ar.png'});
 const eng=await p.evaluate(()=>{ const o=[]; const w=document.createTreeWalker(document.querySelector('.modal'),NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const t=n.nodeValue.trim(); if(/[A-Za-z]{4}/.test(t)) o.push(t);} return o; });
 console.log('AR english left in form:', eng);
 console.log('errors',[...new Set(errs.filter(e=>!/localStorage/.test(e)))]); await b.close(); })();
