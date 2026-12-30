// Shared helpers for the v30 material-request end-to-end tests.
// Uses the same window.claude mock as the older tests, plus a record of uploads and downloads.
const {chromium}=require('playwright'); const fs=require('fs'); const {lib}=require('./libs.js'), {moneyUnknown}=require('../boq/money_core.js');
const SP=process.env.MR_SP||require('path').resolve(__dirname,'..');   // the work folder this copy of the tests belongs to
const base=fs.readFileSync(SP+'/test13.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1];
// uploads and downloads are kept in localStorage so they survive page reloads
const mock=base.replace("name==='assets'?{upload:async b=>({id:'a1',url:'data:image/gif;base64,R0lGODlhAQABAAAAACw=' })}",
  "name==='assets'?{upload:async b=>{if(!navigator.onLine)throw new Error('Failed to fetch');const u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));const L=JSON.parse(localStorage.getItem('__up')||'[]');L.push({type:b.type,size:b.size,b64:btoa(s)});localStorage.setItem('__up',JSON.stringify(L));return {id:'a'+L.length,url:'https://assets.test/a'+L.length};}}")
  .replace("name==='downloads'?{save:async()=>{}}","name==='downloads'?{save:async o=>{let b64='';try{const u=new Uint8Array(await o.data.arrayBuffer());let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));b64=btoa(s);}catch(e){}const L=JSON.parse(localStorage.getItem('__dl')||'[]');L.push({filename:o.filename,type:o.data&&o.data.type,size:o.data&&o.data.size,b64});localStorage.setItem('__dl',JSON.stringify(L));}}")
  // two tabs have one server: what the other tab saved is seen here too
  .replace("const save=()=>{","addEventListener('storage',e=>{if(e.key==='__db'&&e.newValue){for(const k in store)delete store[k];Object.assign(store,JSON.parse(e.newValue));}});const save=()=>{");
if(mock===base) throw new Error('mock patch did not apply');
const URL=process.env.MR_URL||'http://127.0.0.1:8765/page.html';
function assert(c,msg){ if(!c) throw new Error('ASSERT FAILED: '+msg); }
function eq(a,b,msg){ if(JSON.stringify(a)!==JSON.stringify(b)) throw new Error('ASSERT FAILED: '+msg+' — expected '+JSON.stringify(b)+', got '+JSON.stringify(a)); }
function loadState(name){ const st=JSON.parse(fs.readFileSync(SP+'/guide/state/'+name+'.json','utf8')); const db=JSON.parse(st.__db);
  for(const k in db) if(/^u\/[^/]+$/.test(k)) db[k].termsVersion=2; st.__db=JSON.stringify(db); return st; }
async function start(o={}){
  const b=await chromium.launch(); const ctx=await b.newContext({reducedMotion:o.motion?'no-preference':'reduce',viewport:o.phone?{width:390,height:844}:{width:1300,height:900},...(o.locale?{locale:o.locale}:{}),...(o.tz?{timezoneId:o.tz}:{})});
  const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>{ if(!/Access is denied/.test(e.message)) errs.push(e.message); });
  await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{ if(!lib(r)) r.abort(); }); /* the libraries are served from local copies: libs.js */ await p.addInitScript(mock);
  await p.addInitScript(()=>{ try{ localStorage.setItem('bios_theme','light'); localStorage.setItem('babyVerSeen','99'); if(!localStorage.getItem('bios_lang')) localStorage.setItem('bios_lang','en'); }catch(e){} });
  const h={b,ctx,p,errs}; const U=o.url||URL; /* o.url: test another build, e.g. the v29 page */
  // mut(db) may add records to the saved state before it is loaded (test set-up)
  h.restore=async(name,extra,mut)=>{ const st=loadState(name); if(mut){ const db=JSON.parse(st.__db); mut(db); st.__db=JSON.stringify(db); } await p.goto(U); await p.evaluate(([s,x])=>{ localStorage.clear(); for(const k in s) localStorage.setItem(k,s[k]); for(const k in (x||{})) localStorage.setItem(k,x[k]); },[st,extra||{}]); };
  h.as=async(u,hash,wait)=>{ await p.evaluate(u=>localStorage.setItem('__uid',u),u); await p.goto('about:blank'); await p.goto(U+(hash||'')); await p.waitForTimeout(wait||1800); };
  const calm=()=>p.waitForFunction(()=>!document.body.classList.contains('busy'),null,{timeout:20000}).catch(()=>{});
  h.idle=async()=>{ await calm(); await p.evaluate(()=>new Promise(r=>setTimeout(r,30))).catch(()=>{}); await calm(); };   // the page redraws a moment after the key: a fast machine would read before that
  // before a test writes a record by hand: the app sends first what it would send later, else it overwrites the record when the page is left
  h.sent=async()=>{ await h.idle(); await p.evaluate(()=>window.__ev?window.__ev('typeof sendWaiting==="function"?sendWaiting():0'):0); await h.idle(); };
  h.store=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__db')||'{}'));
  h.find=async(re,pred)=>{ const db=await h.store(); return Object.keys(db).filter(k=>re.test(k)&&(!pred||pred(db[k]))).map(k=>Object.assign({_k:k},db[k])); };
  h.uploads=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__up')||'[]'));
  h.downloads=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('__dl')||'[]'));
  h.text=async sel=>(await p.textContent(sel||'#main').catch(()=>'')||'').replace(/\s+/g,' ').trim();
  h.openProject=async()=>{ await p.click('.proj-card'); await p.waitForTimeout(1800); await h.idle(); };
  h.tab=async k=>{ await p.click(`.tab[data-tab="${k}"]`); await p.waitForTimeout(900); await h.idle(); };
  h.wkTab=async v=>{ await p.click(`[data-act=wkTab][data-v="${v}"]`); await p.waitForTimeout(800); await h.idle(); };
  h.modalOk=async()=>{ await p.click('.modal [data-ok]'); await p.waitForTimeout(700); await h.idle(); };
  h.closeModals=async()=>{ for(let i=0;i<4&&await p.locator('.modal [data-x]').count();i++){ await p.locator('.modal [data-x]').first().click(); await p.waitForTimeout(250);} };
  h.toast=async()=>(await p.locator('.toast').last().textContent().catch(()=>''))||'';
  // the wall lengths the bill remembers (features29.js plLenMemo) are the ones a fresh measuring gives, whatever this test did to the plans
  const measured=()=>p.evaluate(()=>{ try{ return window.__ev?window.__ev("(()=>{ if(typeof plLenMemo==='undefined'||!P) return ''; const K=['all','outside','inside','party'], C=[{}].concat(floors.map(f=>({floorId:f.id})),units.map(u=>({unitId:u.id}))), g=()=>JSON.stringify(C.map(c=>K.map(k=>plPlanLength(c,k)))); const a=g(); plLenMemo.clear(); const b=g(); return a===b?'':'the remembered wall lengths are old: '+a.slice(0,300)+' but fresh '+b.slice(0,300); })()"):''; }catch(e){ return ''; } }).catch(()=>'');
  // every number and currency that this test left in a project is one that a change of the currencies knows (boq/money_core.js): a new money field goes into
  // MONEY, a new number that is no money into PLAIN. h.moneyOk=true: the test planted an unknown field on purpose
  h.money=async()=>{ if(h.moneyOk||h.moneySeen) return ''; const db=await h.store().catch(()=>({})), bad=new Set(); for(const k in db){ const m=/^(?:t\/[^/]+\/x\/meta|u\/[^/]+\/p\/[^/]+)(?:\/([A-Za-z]+)\/[^/]+)?$/.exec(k); if(m&&db[k]) moneyUnknown(m[1]||'_project',db[k],true).forEach(f=>bad.add((m[1]||'project')+'.'+f)); }
    return bad.size?'money_core.js does not know: '+[...bad].slice(0,20).join(', '):''; };
  { const close=b.close.bind(b); b.close=async()=>{ const m=await h.money().catch(()=>''); if(m){ console.log('FAIL money guard: '+m); process.exitCode=1; const ex=process.exit.bind(process); process.exit=c=>ex(c||1); } return close(); }; }
  h.done=async name=>{ const m=await h.money(); h.moneySeen=true; assert(!m,m); const old=await measured(); assert(!old,old); assert(!errs.length,'page errors: '+errs.join(' | ')); console.log('PASS '+name); await b.close(); };
  return h;
}
const TEAM='t/ezzc42c43qpg8iud29c7/x/meta', SITE='w/jgqvirqq5u74m5f9xjpi/x';
module.exports={start,assert,eq,SP,URL,TEAM,SITE,loadState,mock};
