/* ============================================================
   v30 — material requests: pure logic (no page, no database).
   Also loadable by Node for the unit tests (tests/mreq_core.test.js).
   ============================================================ */
const mr2=x=>Math.round((Number(x)||0)*1e6)/1e6;
function mrIso(ts){ if(!ts) return ""; const d=new Date(ts); return isNaN(d.getTime())?"":d.toISOString().slice(0,10); }

// suppliers typed slightly differently still group together
function mrSupKey(name){ return String(name||"").trim().replace(/\s+/g," ").toLowerCase(); }

// option C: needed today (or earlier) goes straight out; a later day waits for a manager — unless the requester can approve
function mrNeedsApproval(needBy,today,canApprove){ return !canApprove&&!!needBy&&String(needBy)>String(today); }

// share what is in the store (and what is on the way) between request lines:
// lines marked "ready to collect" first, then the earliest "needed by", then the oldest request
function mrAllocate(lines,stockByKey,onWayByKey){
  const out={}, avail={}, way={}; const live=[];
  Object.keys(stockByKey||{}).forEach(k=>{ avail[k]=Math.max(0,Number(stockByKey[k])||0); });
  Object.keys(onWayByKey||{}).forEach(k=>{ way[k]=Math.max(0,Number(onWayByKey[k])||0); });
  (lines||[]).forEach(l=>{ const active=l.status!=="cancelled"&&l.appr!=="pending"&&l.appr!=="rejected";
    const rem=active?Math.max(0,(Number(l.qty)||0)-(Number(l.issued)||0)):0;
    out[l.id]={rem:mr2(rem),fromStore:0,onWay:0,toBuy:0}; if(active&&rem>1e-9) live.push(l); });
  live.sort((a,b)=>((b.readyAt?1:0)-(a.readyAt?1:0))||String(a.needBy||"").localeCompare(String(b.needBy||""))||((a.createdAt||0)-(b.createdAt||0)));
  live.forEach(l=>{ const o=out[l.id], k=l.k; const s=Math.min(o.rem,avail[k]||0); avail[k]=(avail[k]||0)-s;
    const need=o.rem-s; const w=Math.min(need,way[k]||0); way[k]=(way[k]||0)-w;
    o.fromStore=mr2(s); o.onWay=mr2(w); o.toBuy=mr2(need-w); });
  return out;
}

// where a request line is now
function mrLineStatus(l,a){ a=a||{rem:0,fromStore:0,onWay:0,toBuy:0};
  if(l.status==="cancelled") return "cancelled";
  if(l.appr==="pending") return "pending";
  if(l.appr==="rejected") return "rejected";
  const qty=Number(l.qty)||0, iss=Number(l.issued)||0;
  if(qty>0&&iss>=qty-1e-9) return "issued";
  if(iss>1e-9) return "partly";
  if(l.readyAt) return "ready";
  if(a.rem>0&&a.fromStore>=a.rem-1e-9) return "instore";
  if(a.onWay>1e-9) return "bought";
  return "tobuy";
}
const MR_OPEN=new Set(["pending","tobuy","bought","instore","ready","partly"]);
function mrIsLate(st,needBy,today){ return !!needBy&&String(needBy)<String(today)&&MR_OPEN.has(st); }

// "2026-12-03 Erbil Cement Co — Portland cement.pdf"
function mrInvoiceName(date,sup,mat){ const c=s=>String(s||"").replace(/[\\/:*?"<>|]/g,"-").replace(/\s+/g," ").trim();
  const s=c(sup), m=c(mat); return (c(date)+(s?" "+s:"")+" — "+(m||"Invoice")).slice(0,120)+".pdf"; }

// what is owed: every "pay later" purchase (amount from its invoice if the accountant set one),
// and every invoice without a purchase once its amount is entered
function mrPayables(purchases,invoices){
  const byId={}, byPid={}; (invoices||[]).forEach(i=>{ byId[i.id]=i; if(i.pid) byPid[i.pid]=i; });
  const set=v=>v!=null&&v!==""&&!isNaN(Number(v));
  const out=[];
  (purchases||[]).forEach(p=>{ if(p.pay!=="later") return; const i=(p.inv&&byId[p.inv])||byPid[p.id]||null; const tot=Number(p.total)||0;
    const amt=i&&set(i.amount)?Number(i.amount):tot; const sup=(i&&i.sup)||p.sup||p.supplier||"";
    out.push({id:"p:"+p.id,pid:p.id,invId:i?i.id:null,sup,supKey:mrSupKey(sup),cur:(i&&set(i.amount)&&i.cur)||p.cur||"IQD",fx:Number(p.fx)||0,amount:mr2(amt),
      date:p.date||mrIso(p.createdAt),due:(i&&i.due)||p.due||"",differs:!!(i&&set(i.amount)&&Math.abs(Number(i.amount)-tot)>0.004)}); });
  (invoices||[]).forEach(i=>{ if(i.pid||!set(i.amount)||!(Number(i.amount)>0)) return;
    out.push({id:"i:"+i.id,pid:null,invId:i.id,sup:i.sup||"",supKey:mrSupKey(i.sup),cur:i.cur||"IQD",fx:Number(i.fx)||0,amount:mr2(i.amount),date:i.date||mrIso(i.at),due:i.due||"",differs:false}); });
  return out.sort((a,b)=>String(a.date).localeCompare(String(b.date))||String(a.id).localeCompare(String(b.id)));
}

// one rule for money paid in the other currency: it takes off a debt what it is worth at the rate stored with it (1 of the second currency = fx of the first), in two decimals.
// No rate stored: nothing is converted (ok:false), never today's rate. The rate itself is not rounded
function mrSettle(amount,from,to,fx){ const a=Number(amount)||0, r=Number(fx); if(from===to) return {amount:a,ok:true}; if(!(r>0)) return {amount:0,ok:false};
  return {amount:Math.round((to==="IQD"?a*r:a/r)*100)/100,ok:true}; }
// what a supplier payment settles. The debt's currency (to): that of the chosen invoice, else that of the row the payment was made from (forCur).
// conv = paid in the other currency; without a stored rate it stays in its own currency, as a credit
function mrPaySettle(pm,payables){ const cur=pm.cur||"IQD", t=pm.target?(payables||[]).find(x=>x.id===pm.target):null, to=(t&&t.cur)||pm.forCur||cur, s=mrSettle(pm.amount,cur,to,pm.fx);
  return {cur:s.ok?to:cur,amount:s.ok?s.amount:Number(pm.amount)||0,to,conv:to!==cur,ok:s.ok}; }

const mrTol=typeof payTol==="function"?payTol:require("./cert_core.js").payTol;   // too small to pay: one rule with the certificates
// dinars for 1 of the debt's currency when a payment in dinars paid it, else 0. curs = the real currencies that stand in the two slots
const mrDinarRate=(from,to,fx,curs)=>{ const R=c=>(curs||["IQD","USD"])[c==="USD"?1:0], v=Number(fx)||0; return from!==to&&R(from)==="IQD"&&v>0?(from==="IQD"?v:1/v):0; };
// what is too small to pay after this payment: it was made in the other currency, or in one that the project has dropped since (tol, money_core.js)
const mrPmTol=(pm,cur,conv,curs)=>conv?mrTol((curs||["IQD","USD"])[cur==="USD"?1:0],mrDinarRate(pm.cur||"IQD",cur,pm.fx,curs)):Number(pm.tol)||0;
// a payment pays its chosen invoice first; the rest goes to the oldest invoices of that supplier in the currency it settles
// paid = what was really paid on each, open = what is still owed. A rest that is too small to pay counts as settled when money of the other currency paid the invoice; one that would be written as 0 always does
function mrSettleAll(payables,payments,curs){ const open={}, paid={}, tol={}, R=c=>(curs||["IQD","USD"])[c==="USD"?1:0]; (payables||[]).forEach(p=>{ open[p.id]=p.amount; paid[p.id]=0; });
  (payments||[]).forEach(pm=>{ const st=mrPaySettle(pm,payables), key=mrSupKey(pm.sup), cur=st.cur, conv=st.conv&&st.ok; let left=st.amount;
    const take=p=>{ if(left<=1e-9) return; const t=Math.min(left,open[p.id]); if(t>0){ open[p.id]=mr2(open[p.id]-t); paid[p.id]=mr2(paid[p.id]+t); left=mr2(left-t);
      if(conv||pm.tol) tol[p.id]=Math.max(tol[p.id]||0,mrPmTol(pm,cur,conv,curs)); if(open[p.id]<Math.max(tol[p.id]||0,R(cur)==="IQD"?0.5:0.005)) open[p.id]=0; } };
    if(pm.target){ const p=(payables||[]).find(x=>x.id===pm.target&&x.cur===cur); if(p) take(p); }
    (payables||[]).forEach(p=>{ if(p.supKey===key&&p.cur===cur) take(p); }); });
  return {paid,open}; }
const mrAllocatePayments=(payables,payments,curs)=>mrSettleAll(payables,payments,curs).paid;

// one row per supplier and currency; "credit" = paid more than is owed (only when payments are given); open = what mrSettleAll leaves
function mrSupplierBalances(payables,paid,today,payments,open,curs){ const G=new Map();
  const g=(supKey,sup,cur)=>{ const k=supKey+"|"+cur; let e=G.get(k); if(!e){ e={sup:String(sup||"").trim(),supKey,cur,invoiced:0,paid:0,owed:0,oldest:"",overdue:false,credit:0,items:[]}; G.set(k,e); } return e; };
  (payables||[]).forEach(p=>{ const e=g(p.supKey,p.sup,p.cur); const pd=(paid&&paid[p.id])||0; const ow=open?open[p.id]||0:mr2(p.amount-pd);
    e.invoiced=mr2(e.invoiced+p.amount); e.paid=mr2(e.paid+pd); e.owed=mr2(e.owed+ow); e.items.push(p.id);
    if(ow>0.004){ if(!e.oldest||p.date<e.oldest) e.oldest=p.date; if(p.due&&today&&p.due<today) e.overdue=true; } });
  if(payments){ const tot={}, tol={}; payments.forEach(pm=>{ const st=mrPaySettle(pm,payables), cur=st.cur, key=mrSupKey(pm.sup), k=key+"|"+cur; if(open&&(st.conv&&st.ok||pm.tol)) tol[k]=Math.max(tol[k]||0,mrPmTol(pm,cur,st.conv&&st.ok,curs)); tot[key+"|"+cur]=(tot[key+"|"+cur]||0)+st.amount; g(key,pm.sup,cur); });
    G.forEach((e,k)=>{ e.credit=mr2(Math.max(0,(tot[k]||0)-e.paid)); if(e.credit<(tol[k]||0)) e.credit=0; }); }
  return [...G.values()].sort((a,b)=>(b.owed-a.owed)||a.sup.localeCompare(b.sup));
}

// one-tap WhatsApp: the number in international form, the message ready
function mrWaUrl(phone,text){ let d=String(phone||"").replace(/\D+/g,""); if(d.startsWith("00")) d=d.slice(2); return "https://wa.me/"+d+"?text="+encodeURIComponent(text||""); }

// people added before v30 get the new permissions their job has by default; once saved in v30 (pv:30) their choice stands
function mrPermsV30(m,D){ const base=Array.isArray(m&&m.perms)?m.perms.slice():[]; if(!m||Number(m.pv)>=30) return base;
  ((D&&D[m.job])||[]).forEach(p=>{ if(!base.includes(p)) base.push(p); }); return base; }

// ---- invoice photos → one PDF (one page per photo), made here, no outside service ----
function mrJpegInfo(b){ if(!b||b[0]!==0xFF||b[1]!==0xD8) throw new Error("not a JPEG"); let i=2;
  while(i+9<b.length){ if(b[i]!==0xFF){ i++; continue; } const m=b[i+1]; if(m===0xFF){ i++; continue; }
    if(m===0xD8||m===0x01||(m>=0xD0&&m<=0xD7)){ i+=2; continue; } const len=(b[i+2]<<8)|b[i+3];
    if(m>=0xC0&&m<=0xCF&&m!==0xC4&&m!==0xC8&&m!==0xCC) return {w:(b[i+7]<<8)|b[i+8],h:(b[i+5]<<8)|b[i+6],c:b[i+9]||3};
    i+=2+len; }
  throw new Error("JPEG size not found"); }
function mrJpegSize(b){ const x=mrJpegInfo(b); return {w:x.w,h:x.h}; }
function mrPdfFromJpegs(pages){
  const A=s=>{ const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i)&255; return u; };
  const parts=[], offs=[]; let len=0; const put=u=>{ parts.push(u); len+=u.length; };
  const n=pages.length, objCount=2+3*n; const kids=[];
  put(A("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
  const obj=(id,body,stream)=>{ offs[id]=len; put(A(id+" 0 obj\n"+body+(stream?"\nstream\n":"\nendobj\n"))); if(stream){ put(stream); put(A("\nendstream\nendobj\n")); } };
  obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
  for(let j=0;j<n;j++) kids.push((3+3*j)+" 0 R");
  obj(2,"<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>");
  pages.forEach((pg,j)=>{ const id=3+3*j, info=mrJpegInfo(pg.bytes); const w=pg.w||info.w, h=pg.h||info.h;
    const W=w>h?842:595, H=w>h?595:842, M=24; const sc=Math.min((W-2*M)/w,(H-2*M)/h); const dw=w*sc, dh=h*sc, x=(W-dw)/2, y=(H-dh)/2;
    const cs=info.c===1?"/DeviceGray":info.c===4?"/DeviceCMYK":"/DeviceRGB";
    obj(id,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /XObject << /Im0 "+(id+1)+" 0 R >> >> /Contents "+(id+2)+" 0 R >>");
    obj(id+1,"<< /Type /XObject /Subtype /Image /Width "+info.w+" /Height "+info.h+" /ColorSpace "+cs+" /BitsPerComponent 8 /Filter /DCTDecode /Length "+pg.bytes.length+" >>",pg.bytes);
    const c="q "+dw.toFixed(2)+" 0 0 "+dh.toFixed(2)+" "+x.toFixed(2)+" "+y.toFixed(2)+" cm /Im0 Do Q";
    obj(id+2,"<< /Length "+c.length+" >>",A(c)); });
  const xref=len; let t="xref\n0 "+(objCount+1)+"\n0000000000 65535 f \n";
  for(let i=1;i<=objCount;i++) t+=String(offs[i]).padStart(10,"0")+" 00000 n \n";
  t+="trailer\n<< /Size "+(objCount+1)+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n"; put(A(t));
  const out=new Uint8Array(len); let p=0; parts.forEach(u=>{ out.set(u,p); p+=u.length; }); return out;
}

if(typeof module==="object"&&module&&module.exports) module.exports={mrSupKey,mrNeedsApproval,mrAllocate,mrLineStatus,mrIsLate,mrInvoiceName,mrPayables,mrSettle,mrPaySettle,mrSettleAll,mrDinarRate,mrAllocatePayments,mrSupplierBalances,mrWaUrl,mrPermsV30,mrJpegSize,mrPdfFromJpegs};
