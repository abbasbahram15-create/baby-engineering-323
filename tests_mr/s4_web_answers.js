// The online version tells the server's answers apart: a busy server or no signal keeps the change on the device and sends it later;
// a sign-in that has run out and a refusal each get their own sentence. Runs against web_mock.js only, never a real server.
//   WEB_URL=http://127.0.0.1:8765/wt/NAME/page_web.html node tests_mr/s4_web_answers.js      (MR_ONLY=busy|many|safari|signin|refused)
const {M,start,login,seed,uuid}=require('./web_mock.js'); const {assert,eq}=require('./mr_lib.js');
const K=uuid('a')+'|u/'+uuid('a')+'/p/P1/rooms/R0', NAME='#main input[data-field=name][data-id=R0]', DEN={code:'42501',message:'permission denied for table documents'};
const saved=()=>M.docs.get(K).data.name, wait=async(f,ms)=>{ const t=Date.now(); while(!f()&&Date.now()-t<ms) await new Promise(r=>setTimeout(r,250)); return f(); };
const rename=async(p,v)=>{ await p.fill(NAME,v); await p.locator(NAME).press('Enter'); await p.waitForTimeout(800); await p.waitForFunction(()=>!document.body.classList.contains('busy'),null,{timeout:20000}); };
const err=p=>p.evaluate(()=>{ const e=document.querySelector('.err-toast'); return e?e.querySelector('b').textContent+' | '+(e.querySelector('.et-t>span')||{}).textContent:null; });
const waiting=p=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/^babyQe_/.test(k)).length);
const keeps=async(p,on,off)=>{ await on(); await rename(p,'Diwan'); eq([await err(p),saved()],[null,'Room 0'],'no message, not on the server yet'); assert(await waiting(p)>0,'the change waits on the device'); eq(await p.inputValue(NAME),'Diwan','the screen keeps it');
  await off(); await p.click('#netBtn'); await p.locator('.modal [data-ok]').click(); eq(await wait(()=>saved()==='Diwan',20000),true,'sent when the server answers again'); };
const parts={
 busy:p=>keeps(p,()=>{ M.fail={on:'/doc_merge',status:503,body:{code:'PGRST002',message:'Could not query the database for the schema cache. Retrying.'}}; },()=>{ M.fail=null; }),
 many:p=>keeps(p,()=>{ M.fail={on:'/doc_merge',status:429,body:{message:'Too many requests'}}; },()=>{ M.fail=null; }),
 safari:p=>keeps(p,()=>p.evaluate(()=>{ const f=window.fetch; window.__f=f; window.fetch=(u,o)=>/doc_merge/.test(String(u&&u.url||u))?Promise.reject(new TypeError('Load failed')):f(u,o); }),()=>p.evaluate(()=>{ window.fetch=window.__f; })),
 signin:async p=>{ M.fail={on:'/doc_merge',status:401,body:DEN}; await rename(p,'Diwan'); await p.waitForSelector('#wgAgainForm'); assert(/Your sign-in has run out\. Your work is kept on this computer/.test(await p.textContent('.modal')),'sentence for 401'); eq(await p.locator('.err-toast').count(),0,'not "Not saved"'); assert(await waiting(p)>0,'kept'); },
 refused:async p=>{ M.fail={on:'/doc_merge',status:403,body:DEN}; await rename(p,'Diwan'); await p.waitForSelector('.err-toast .et-n'); eq(await err(p),'Not saved | You do not have permission for this change. Contact the owner of the app.','sentence for 403'); eq(await p.inputValue(NAME),'Room 0','the screen shows what is saved'); } };
(async()=>{ let bad=0; for(const k in parts){ if(process.env.MR_ONLY&&process.env.MR_ONLY!==k) continue; M.docs.clear(); M.fail=null; seed('a'); const h=await start(); try{
  const p=await h.page(); await login(p,'a'); await p.click('.proj-card'); await p.locator('.tr[data-type=room][data-id=R0]').click(); await p.waitForSelector(NAME); await parts[k](p); console.log('PASS s4_web_answers '+k); }catch(e){ bad=1; console.log('FAIL s4_web_answers '+k+': '+e.message.split('\n')[0]); } await h.b.close(); } process.exit(bad); })();
