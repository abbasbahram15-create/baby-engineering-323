// Run a browser test "on another day":
//   MR_NOW=2026-12-02T10:30:00Z node -r ./tests_mr/shiftdate.js tests_mr/t6_alerts.js
// Date is shifted by one constant in the test process and in every browser page it opens; timers are untouched, so time still flows.
// Why: several suites read the demo's fixed dates against today's date (late requests, overdue tasks), so their result changes as days pass.
const NOW=process.env.MR_NOW;
if(NOW){
  const off=Date.now()-new Date(NOW).getTime();
  if(!isFinite(off)) throw new Error('MR_NOW is not a date: '+NOW);
  const install=(off)=>{ const RD=Date; if(RD.__shifted) return;
    const P=new Proxy(RD,{
      construct(t,a,nt){ return Reflect.construct(t,a.length?a:[t.now()-off],nt===P?t:nt); },
      apply(t){ return new t(t.now()-off).toString(); },
      get(t,k){ if(k==='now') return ()=>t.now()-off; if(k==='__shifted') return true; return Reflect.get(t,k,t); } });
    try{ RD.prototype.constructor=P; }catch(e){}
    globalThis.Date=P; };
  install(off);
  const pw=require('playwright'); const L=pw.chromium.launch.bind(pw.chromium);
  pw.chromium.launch=async(...a)=>{ const b=await L(...a); const NC=b.newContext.bind(b);
    b.newContext=async(...x)=>{ const c=await NC(...x); await c.addInitScript(`(${install.toString()})(${off})`); return c; };
    b.newPage=async(...x)=>{ const c=await b.newContext(...x); return c.newPage(); };
    return b; };
}
