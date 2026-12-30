// Helpers for the "nothing gets lost" tests (part A of 3.2.2): a gate around the mock database, and the last saved file.
//   const {startGate,lastFile}=require('./s_lib.js'); const h=await startGate({phone:true});
//   h.slow(ms)            every database call takes ms longer (0 = off)
//   h.slowly(re,ms)       only the calls whose path matches re take ms longer (null = off)
//   h.down(true|false)    the server cannot be reached, while the phone still says it is connected
//   h.refuse(re,msg)      the server refuses writes whose path matches re (null = off); msg default: no permission
//   h.refuseRead(re,msg)  the same for reads
//   h.calls(re,kinds)     the calls made since h.clearCalls(): [{k:'get|list|set|update|add|delete',p:path,t:ms}]
// The settings live in sessionStorage, so they hold over a reload of the page. For "no signal at all" use h.ctx.setOffline(true).
const lib=require('./mr_lib.js'); const {start,SP}=lib;
const DENIED='PERMISSION_DENIED: Missing or insufficient permissions.';
const GATE=`(()=>{ if(!window.claude||window.__gate) return; const use=window.claude.use.bind(window.claude); window.__calls=[];
 const G=window.__gate=()=>{ try{ return JSON.parse(sessionStorage.getItem('__gate')||'{}'); }catch(e){ return {}; } };
 const pass=async(k,p,write)=>{ const g=G(); window.__calls.push({k,p,t:Math.round(performance.now())}); const ms=(g.slow||0)+(g.slowRe&&new RegExp(g.slowRe.re).test(p)?g.slowRe.ms:0); if(ms) await new Promise(r=>setTimeout(r,ms));
  const n=G(); if(n.down||!navigator.onLine) throw new TypeError('Failed to fetch'); const r=write?n.refuse:n.refuseRead; if(r&&new RegExp(r.re).test(p)) throw new Error(r.msg); };
 const D=(d,p)=>({get:async()=>{await pass('get',p);return d.get();},set:async x=>{await pass('set',p,1);return d.set(x);},update:async x=>{await pass('update',p,1);return d.update(x);},delete:async()=>{await pass('delete',p,1);return d.delete();}});
 const C=(c,p)=>{ const q={get:async()=>{await pass('list',p);return c.get();},add:async x=>{await pass('add',p,1);return c.add(x);},doc:id=>D(c.doc(id),p+'/'+id),orderBy:()=>q,limit:()=>q,where:()=>q}; return q; };
 window.claude.use=async(n,...a)=>{ const v=await use(n,...a); return n==='db'?{collection:p=>C(v.collection(p),p),doc:p=>D(v.doc(p),p)}:v; }; })();`;
async function startGate(o){ const h=await start(o); await h.p.addInitScript(GATE);
  const set=(p,x)=>p.evaluate(x=>{ const g=JSON.parse(sessionStorage.getItem('__gate')||'{}'); sessionStorage.setItem('__gate',JSON.stringify(Object.assign(g,x))); },x);
  h.gate=(x,page)=>set(page||h.p,x); h.slow=(ms,page)=>set(page||h.p,{slow:ms||0}); h.down=(on,page)=>set(page||h.p,{down:!!on}); h.slowly=(re,ms,page)=>set(page||h.p,{slowRe:re?{re:re.source||re,ms}:null});
  h.refuse=(re,msg,page)=>set(page||h.p,{refuse:re?{re:re.source||re,msg:msg||DENIED}:null}); h.refuseRead=(re,msg,page)=>set(page||h.p,{refuseRead:re?{re:re.source||re,msg:msg||DENIED}:null});
  h.calls=(re,kinds,page)=>(page||h.p).evaluate(([re,ks])=>window.__calls.filter(c=>(!re||new RegExp(re).test(c.p))&&(!ks||ks.includes(c.k))),[re?(re.source||re):'',kinds||null]);
  h.clearCalls=page=>(page||h.p).evaluate(()=>{ window.__calls.length=0; });
  // a second tab of the same person on the same phone (same storage)
  h.tab2=async hash=>{ const p=await h.ctx.newPage(); p.on('pageerror',e=>{ if(!/Access is denied/.test(e.message)) h.errs.push('tab 2: '+e.message); });
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{ if(!require('./libs.js').lib(r)) r.abort(); }); await p.addInitScript(h.mock||require('./mr_lib.js').mock); await p.addInitScript(GATE); await p.goto((o&&o.url||lib.URL)+(hash||'')); return p; };
  return h; }
// the newest file the app saved: {filename,type,text} and, for Excel, wb + rows(sheet)
async function lastFile(h,re){ const L=(await h.downloads()).filter(d=>!re||re.test(d.filename)); const d=L[L.length-1]; if(!d) return null; const buf=Buffer.from(d.b64,'base64'); const f={filename:d.filename,type:d.type,buf};
  if(/\.xlsx?$/i.test(d.filename)){ const X=require(SP+'/xlsx.full.min.js'); f.wb=X.read(buf,{type:'buffer'}); f.rows=n=>X.utils.sheet_to_json(f.wb.Sheets[n||f.wb.SheetNames[0]],{header:1,raw:true,defval:null}); } else f.text=buf.toString('utf8'); return f; }
module.exports=Object.assign({},lib,{startGate,lastFile,DENIED});
