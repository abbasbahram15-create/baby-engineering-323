// B.A.B.Y BOQ web edition, test group (c): the web build in a real browser against the real Supabase project.
// Two phases with one SQL step between them (approval "by the owner"):
//   PHASE=1 node tests_mr/web3_flow.js   sign-up screen → sign in as a new, unapproved account → waiting screen (also after reload)
//   SQL: update public.profiles set approved=true where id='b0000000-0000-4000-8000-00000000000c';
//   PHASE=2 node tests_mr/web3_flow.js   approved → app → project → reload → still there → second browser → same data;
//                                        the admin approves, closes for maintenance, blocks — in the Accounts panel
// Needs a local server: python3 -m http.server 8767 --bind 127.0.0.1 (from the scratchpad), the accounts of web_testusers.sql.
// The one call that is NOT real: the sign-up request itself (its answer is stubbed), because the project's built-in mailer
// refuses every address outside the owner's team and the tests must not depend on e-mail.
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path');
const URL=process.env.WEB_URL||'http://127.0.0.1:8767/boq/baby-boq-web.html';
const PW='Boq-test-pass-2026', mail=t=>'boqt-'+t+'@'+'example.com';
const ID={c:'b0000000-0000-4000-8000-00000000000c',d:'b0000000-0000-4000-8000-00000000000d',m:'b0000000-0000-4000-8000-000000000001'};
const STATE=path.join(__dirname,'..','web3_state_c.json');
let pass=0, fail=0, errs=[];
function ok(c,msg){ if(c){ pass++; console.log('PASS '+msg); } else { fail++; console.log('FAIL '+msg); } }
const proxy=process.env.HTTPS_PROXY?{server:process.env.HTTPS_PROXY,bypass:'127.0.0.1'}:undefined;
async function ctx(b,o={}){ const c=await b.newContext(Object.assign({viewport:{width:1300,height:900}},o)); const p=await c.newPage();
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource/.test(m.text())) errs.push('console: '+m.text()); });
  // the spreadsheet and 3D libraries come from public CDNs in every build; serve the local copies as the other suites do
  await p.route(/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/,r=>{ if(!require('./libs.js').lib(r)) r.continue(); });
  await p.addInitScript(()=>{ try{ if(!localStorage.getItem('bios_theme')) localStorage.setItem('bios_theme','light'); localStorage.setItem('babyVerSeen','99'); }catch(e){} });
  return {c,p}; }
const gate=async p=>{ await p.waitForFunction(()=>window.WEB_GATE&&WEB_GATE.mode&&WEB_GATE.mode!=='loading'&&(WEB_GATE.open||document.querySelector('#suForm,.proj-card,#main [data-act=newProject],.tabs .tab')),null,{timeout:30000}); await p.waitForTimeout(600);
  return p.evaluate(()=>({mode:WEB_GATE.open?WEB_GATE.mode:'app',kind:(document.getElementById('wgWait')||{}).dataset?.kind||null,text:document.getElementById('main').innerText})); };
async function signIn(p,t){ await p.goto(URL); await gate(p); await p.fill('#wgMail',mail(t)); await p.fill('#wgPass',PW); await p.click('#wgGo'); await p.waitForTimeout(2500); return gate(p); }
async function appSignup(p,user){ if(!await p.locator('#suForm').count()) return; await p.fill('#suUser',user); await p.fill('#suAge','35'); await p.check('#suTerms'); await p.click('#suForm button[type=submit]'); await p.waitForTimeout(3000); }
const myPaths=p=>p.evaluate(async()=>{ const r=await WEB_GATE.sb.from('documents').select('path,data'); return r.error?'ERR '+r.error.message:r.data.map(x=>x.path+'='+JSON.stringify(x.data)).sort(); });

(async()=>{ const b=await chromium.launch({proxy}); try{
 if(process.env.PHASE==='1'){
  const {c,p}=await ctx(b);
  await p.goto(URL); let g=await gate(p);
  ok(g.mode==='signin','first visit: the sign-in screen');
  ok(await p.evaluate(()=>!!document.querySelector('body.gate.wg')&&!document.querySelector('.tabs .tab')),'nothing of the app is reachable behind it');
  // sign-up screen (its network answer is stubbed: see the top of this file)
  let sent=null; await p.route('**/auth/v1/signup**',async r=>{ sent=JSON.parse(r.request().postData()||'{}');
    await r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({id:'00000000-0000-4000-8000-0000000000ff',aud:'authenticated',role:'',email:sent.email,phone:'',confirmation_sent_at:new Date().toISOString(),app_metadata:{provider:'email',providers:['email']},user_metadata:sent.data||{},identities:[],created_at:new Date().toISOString(),updated_at:new Date().toISOString(),is_anonymous:false})}); });
  await p.click('#wgToUp'); await p.waitForTimeout(300);
  await p.fill('#wgName','Test C'); await p.fill('#wgMail',mail('c')); await p.fill('#wgPass','short'); await p.fill('#wgPass2','short'); await p.click('#wgGo');
  ok(/at least 8/.test(await p.locator('#wgErr').innerText()),'sign-up: a short password is refused on the page');
  await p.fill('#wgPass',PW); await p.fill('#wgPass2',PW+'x'); await p.click('#wgGo');
  ok(/not the same/.test(await p.locator('#wgErr').innerText()),'sign-up: two different passwords are refused');
  await p.fill('#wgPass2',PW); await p.click('#wgGo'); await p.waitForTimeout(1500);
  ok(sent&&sent.email===mail('c')&&sent.data&&sent.data.name==='Test C'&&sent.password===PW,'sign-up sends e-mail, password and name to Supabase Auth');
  ok(await p.locator('#wgCheck').count()===1&&/boqt-c/.test(await p.locator('#wgCheck').innerText()),'sign-up: "check your e-mail" screen');
  await p.unroute('**/auth/v1/signup**');
  // wrong password, then the real sign-in of the unapproved account
  await p.click('#wgToIn'); await p.fill('#wgMail',mail('c')); await p.fill('#wgPass','wrong-password-1'); await p.click('#wgGo'); await p.waitForTimeout(2500);
  ok(/Wrong e-mail or password/.test(await p.locator('#wgErr').innerText()),'wrong password: a clear message');
  await p.fill('#wgPass',PW); await p.click('#wgGo'); await p.waitForTimeout(3000); g=await gate(p);
  ok(g.mode==='waiting'&&g.kind==='waiting','not approved: the waiting screen');
  ok(/boqt-c/.test(g.text),'waiting screen names the account');
  await p.reload(); g=await gate(p); ok(g.kind==='waiting','after reload: still waiting (session kept, still not approved)');
  await p.click('#wgAgain'); await p.waitForTimeout(2500); g=await gate(p); ok(g.kind==='waiting','"Check again": still waiting');
  ok(JSON.stringify(await myPaths(p))==='[]','not approved: the server gives this session no documents');
  const w=await p.evaluate(async()=>{ const r=await WEB_GATE.sb.from('documents').insert({owner:WEB_GATE.user.id,path:'u/'+WEB_GATE.user.id,data:{x:1}}); return r.error?r.error.code:'written'; });
  ok(w==='42501','not approved: a write from the page console is refused by the server ('+w+')');
  const used=await p.evaluate(()=>Promise.race([window.claude.use('db').then(()=>'given'),new Promise(r=>setTimeout(()=>r('held'),1500))]));
  ok(used==='held','not approved: the app never gets its storage handle');
  // Arabic: the gate is translated and right-to-left
  await p.selectOption('#langSel','ar'); await p.waitForTimeout(600);
  const ar=await p.evaluate(()=>({dir:document.documentElement.dir,h:document.getElementById('wgWait').innerText,b:document.getElementById('wgAgain').innerText}));
  ok(ar.dir==='rtl'&&!/[A-Za-z]{3}/.test(ar.h)&&!/[A-Za-z]{3}/.test(ar.b),'Arabic: waiting screen translated, right-to-left: '+ar.h+' / '+ar.b);
  await p.selectOption('#langSel','en'); await p.waitForTimeout(300);
  await c.storageState({path:STATE});
  console.log('PHASE 1 done — now approve C by SQL, then run PHASE=2');
 } else {
  // ---- C was approved by SQL: the same browser profile now gets into the app ----
  const C1=await ctx(b,{storageState:STATE}); let p=C1.p;
  await p.goto(URL); let g=await gate(p);
  ok(g.mode==='app','approved (by SQL): the same browser now opens the app');
  ok(await p.locator('#suForm').count()===1,'first run: the app\'s own profile step');
  ok(await p.inputValue('#suName')==='Test C','the name from sign-up is already filled in');
  ok(!/Claude/.test(await p.locator('#suForm').innerText()),'the profile step does not mention a Claude account');
  await appSignup(p,'test.c');
  ok(await p.locator('#main [data-act=newProject]').count()>0,'profile saved: the first-project button');
  await p.locator('#main [data-act=newProject]').first().click(); await p.waitForTimeout(700);
  await p.fill('.modal #npName','Web test villa'); await p.click('.modal [data-ok]'); await p.waitForTimeout(4000);
  const tabs=await p.locator('.tabs .tab').evaluateAll(a=>a.map(x=>x.dataset.tab));
  ok(JSON.stringify(tabs)==='["building","boq","purchase","versions","rates"]','the new project opens with the BOQ tabs');
  const before=await myPaths(p);
  ok(Array.isArray(before)&&before.some(x=>/^u\/b0000000-0000-4000-8000-00000000000c\/p\/[^/]+=.*Web test villa/.test(x)),'the project is a row in Supabase under the account ('+(before.length)+' rows)');
  // photos: an upload goes to the account's own folder and the link opens
  const up=await p.evaluate(async()=>{ const c=document.createElement('canvas'); c.width=c.height=8; const bl=await new Promise(r=>c.toBlob(r,'image/png'));
    const a=await (await window.claude.use('assets')).upload(bl); const res=await fetch(a.url); const okk=res.ok&&(await res.blob()).size>0;
    await WEB_GATE.sb.storage.from('uploads').remove([a.id]); return {id:a.id,okk}; });
  ok(up.id.indexOf(ID.c+'/')===0&&up.okk,'photo upload: own folder, the link opens ('+up.id.split('/')[0].slice(0,8)+'…)');
  await p.reload(); g=await gate(p); await p.waitForTimeout(1500);
  ok(g.mode==='app'&&await p.locator('.proj-card',{hasText:'Web test villa'}).count()===1,'after reload: the project is still there');
  // ---- a second browser (no shared storage) signs in to the same account ----
  const C2=await ctx(b); g=await signIn(C2.p,'c'); await C2.p.waitForTimeout(1500);
  ok(g.mode==='app'&&await C2.p.locator('.proj-card',{hasText:'Web test villa'}).count()===1,'second browser: signs in and sees the project');
  const after=await myPaths(C2.p); ok(JSON.stringify(after)===JSON.stringify(await myPaths(p)),'second browser: exactly the same rows as the first ('+after.length+')');
  await C2.p.click('.proj-card'); await C2.p.waitForTimeout(2500);
  ok(await C2.p.locator('.tabs .tab').count()===5,'second browser: the project opens');
  // sign out (second browser)
  await C2.p.click('[data-act=account]'); await C2.p.waitForTimeout(300);
  ok(await C2.p.locator('#accMenu').count()===1&&await C2.p.locator('#amAccounts').count()===0,'a normal account has no Accounts panel in its menu');
  await C2.p.click('#accMenu [data-am=out]'); await C2.p.waitForTimeout(300);
  ok(/Sign out of B\.A\.B\.Y BOQ/.test(await C2.p.locator('.modal').innerText()),'Sign out asks first (no claude.ai link)');
  await C2.p.click('.modal [data-ok]'); await C2.p.waitForTimeout(3000); g=await gate(C2.p);
  ok(g.mode==='signin','signed out: back to the sign-in screen');
  ok(await C2.p.evaluate(()=>Object.keys(localStorage).filter(k=>/^babyC_|babyboq-auth/.test(k)).length)===0,'signed out: no session and no cached data left in this browser');
  // ---- the admin ----
  const MA=await ctx(b); let q=MA.p; g=await signIn(q,'m'); await appSignup(q,'test.admin');
  await q.click('[data-act=account]'); await q.waitForTimeout(300);
  ok(await q.locator('#amAccounts').count()===1,'admin: "Accounts (admin)" in the account menu');
  await q.click('#amAccounts'); await q.waitForSelector('.wadm',{timeout:15000});
  const rowD=q.locator('.wadm tr[data-acc="'+ID.d+'"]');
  ok(/Waiting/.test(await rowD.innerText()),'admin panel: D is waiting');
  ok(/Test C[\s\S]*boqt-c[\s\S]*Approved\s+1\b/.test(await q.locator('.wadm tr[data-acc="'+ID.c+'"]').innerText()),'admin panel: C approved, with 1 project');
  // D before approval
  const D=await ctx(b); g=await signIn(D.p,'d'); ok(g.kind==='waiting','D: waiting before the admin approves');
  await rowD.locator('[data-wa=approve]').click(); await q.waitForTimeout(2500);
  ok(/Approved/.test(await q.locator('.wadm tr[data-acc="'+ID.d+'"]').innerText()),'admin approves D in the panel');
  await D.p.click('#wgAgain'); await D.p.waitForTimeout(3000); g=await gate(D.p);
  ok(g.mode==='app','D: "Check again" now opens the app');
  // maintenance switch with a message
  await q.check('#wadmMaint'); await q.fill('#wadmMsg','Back at 10:00'); await q.click('#wadmSave'); await q.waitForTimeout(2000);
  await p.reload(); g=await gate(p); ok(g.kind==='maintenance'&&/Back at 10:00/.test(g.text),'maintenance on: C sees the maintenance screen with the message');
  await q.uncheck('#wadmMaint'); await q.fill('#wadmMsg',''); await q.click('#wadmSave'); await q.waitForTimeout(2000);
  await p.reload(); g=await gate(p); ok(g.mode==='app','maintenance off: C is back in the app');
  // block D
  await q.locator('.wadm tr[data-acc="'+ID.d+'"] [data-wa=block]').click(); await q.waitForTimeout(500); await q.locator('.modal [data-ok]').last().click(); await q.waitForTimeout(2500);
  ok(/Blocked/.test(await q.locator('.wadm tr[data-acc="'+ID.d+'"]').innerText()),'admin blocks D');
  await D.p.reload(); g=await gate(D.p); ok(g.kind==='blocked','D after reload: the blocked screen');
  ok(JSON.stringify(await myPaths(D.p))==='[]','D blocked: the server gives no documents');
  ok(await q.locator('.wadm tr[data-acc="'+ID.m+'"] [data-wa=block]').count()===0,'admin cannot block itself (no button)');
  await q.locator('.wadm tr[data-acc="'+ID.d+'"] [data-wa=unblock]').click(); await q.waitForTimeout(2500);
  ok(/Approved/.test(await q.locator('.wadm tr[data-acc="'+ID.d+'"]').innerText()),'admin unblocks D');
  await q.screenshot({path:path.join(__dirname,'..','web3_admin.png')});
 }
 ok(errs.length===0,'no page errors'+(errs.length?': '+errs.slice(0,3).join(' | '):''));
 console.log(fail?'FAIL web3_flow phase '+process.env.PHASE+' '+fail+' failed, '+pass+' passed':'ALL PASS web3_flow phase '+process.env.PHASE+' '+pass);
 await b.close(); process.exit(fail?1:0);
}catch(e){ console.log('FAIL web3_flow: '+e.message.split('\n')[0]); console.log(errs.slice(0,5).join('\n')); await b.close(); process.exit(1); } })();
