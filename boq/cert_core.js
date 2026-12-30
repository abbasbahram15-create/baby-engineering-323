/* ============================================================
   v3.2.2 — CERTIFICATES, PAYMENTS AND VARIATIONS: the sums and
   the small decisions, without screen or database.
   "Pair" = money per slot: {IQD, USD}. The slot names are only
   names; curs says which real currency stands in each slot.
   ============================================================ */
const {contractSum,certSum,payTol,certPay,certStates,stillToCome,pctMove,voRev,voSt,voNow,voAsk,voEdit,voWas,ansFits}=(()=>{
const S=["IQD","USD"], other=c=>c==="IQD"?"USD":"IQD";
const n=v=>{ v=typeof v==="number"?v:parseFloat(v); return isFinite(v)?v:0; };
const rd=(v,d)=>{ const k=10**d, x=Math.round((v+Math.sign(v)*Number.EPSILON*Math.abs(v))*k)/k; return x===0?0:x; }, r2=v=>rd(v,2);
const pair=f=>({IQD:f("IQD"),USD:f("USD")});
const slotIn=(v,from,to,fx)=>from===to?v:to==="IQD"?v*fx:v/fx;       // fx = how many of slot IQD for one of slot USD

/* The contract: lines [{a:pair, vo:true for an approved addition}] less approved omissions (pair).
   An omission larger than what the contract has in its currency takes the rest from the other one. */
function contractSum(lines,om,fx){
  const have=pair(()=>0), original=pair(()=>0), cut={}, rest={};
  lines.forEach(l=>S.forEach(c=>{ const a=n((l.a||{})[c]); have[c]+=a; if(!l.vo) original[c]+=a; }));
  S.forEach(c=>{ const o=Math.max(0,n((om||{})[c])); cut[c]=Math.min(o,Math.max(0,have[c])); rest[c]=o-cut[c]; });
  S.forEach(c=>{ const o=other(c); if(rest[c]>0&&n(fx)>0) cut[o]+=Math.min(slotIn(rest[c],c,o,n(fx)),have[o]-cut[o]); });
  return {original,add:pair(c=>have[c]-original[c]),om:pair(c=>n((om||{})[c])),contract:pair(c=>have[c]-cut[c])};
}

/* One payment certificate. Every term is "to date".
   x = {lines:[{a:pair, pc:%, vo}], om:pair, fx, ret, adv, rec, tax (%), mos:pair, pen:pair, prevNet:pair, taxBefore:pair, old}
   work = value of the lines at their %; less = the part above the revised contract; gross = work + mos - less.
   old:true gives the figures of 3.2.1 (no limit, no tax given back), only to compare with what it stored. */
function certSum(x){
  const fx=n(x.fx)>0?n(x.fx):1, C=contractSum(x.lines,x.om,fx), all=p=>p.IQD+p.USD*fx, q=x.old?v=>v:r2;
  const work=pair(()=>0); x.lines.forEach(l=>{ const k=Math.min(100,Math.max(0,n(l.pc)))/100; S.forEach(c=>work[c]+=n((l.a||{})[c])*k); });
  const mos=pair(c=>n((x.mos||{})[c])), less=pair(c=>x.old?0:Math.max(0,work[c]-C.contract[c]));
  const counted=pair(c=>work[c]-less[c]), contract=x.old?pair(c=>C.original[c]+C.add[c]-C.om[c]):C.contract;
  if(!x.old){ const m=all(mos), over=all(counted)+m-all(contract); if(m>0&&over>0) S.forEach(c=>less[c]+=mos[c]*Math.min(1,over/m)); }
  // gross is the exact value rounded once; "less" takes up the rounding, so that the printed rows add up
  const o={work:pair(c=>q(work[c])),mos:pair(c=>q(mos[c])),less:null,gross:pair(c=>q(work[c]+mos[c]-less[c]))};
  o.less=pair(c=>less[c]>0?r2(o.work[c]+o.mos[c]-o.gross[c]):0);
  o.retention=pair(c=>q(o.gross[c]*n(x.ret)/100)); o.advance=pair(c=>q(C.original[c]*n(x.adv)/100));
  o.advRec=pair(c=>Math.min(o.advance[c],q(o.gross[c]*n(x.rec)/100))); o.penalties=pair(c=>q(n((x.pen||{})[c])));
  // rounded before the previous net is taken off, so that no new work gives exactly 0
  o.netToDate=pair(c=>r2(o.gross[c]-o.retention[c]-o.advRec[c]-o.penalties[c])); o.prevNet=pair(c=>n((x.prevNet||{})[c]));
  o.due=pair(c=>r2(o.netToDate[c]-o.prevNet[c]));
  o.tax=pair(c=>o.due[c]>=0?r2(o.due[c]*n(x.tax)/100):x.old?0:r2(-Math.min(Math.max(0,n((x.taxBefore||{})[c])),-o.due[c]*n(x.tax)/100)));
  o.payable=pair(c=>r2(o.due[c]-o.tax[c]));
  o.original=pair(c=>q(C.original[c])); o.add=pair(c=>q(C.add[c])); o.om=pair(c=>q(C.om[c])); o.contract=pair(c=>q(contract[c]));
  o.ov=all(contract)>0?all(counted)/all(contract)*100:0;
  return o;
}

/* What is too small to pay: below the smallest dinar note, or below a cent. The one rule for certificates, suppliers and subcontractors.
   rate > 0: a debt in another currency that was paid with dinars, rate dinars for 1 of it. Then the note decides there too. */
const payTol=(real,rate)=>real==="IQD"?250:n(rate)>0?Math.max(0.01,250/n(rate)):0.01;

/* What one certificate still waits for. receipts: [{amount, cur (slot), fx (its own rate), date, createdAt}]
   A receipt pays its own currency first, the rest pays the other one at the receipt's own rate (never today's).
   st: "none" exactly 0 · "open" · "part" · "paid" · "credit" the certificate is in the client's favour
   left = still owed · over = received above it · credit = over + the client's favour · noRate = could not be counted · used = the receipts whose rate paid the other currency · day = when it was paid in full */
function certPay(payP,receipts,curs){
  const real=pair(c=>(curs||S)[c==="USD"?1:0]), dec=pair(c=>real[c]==="IQD"?0:2), tol=pair(c=>payTol(real[c]));
  const ask=pair(c=>rd(n((payP||{})[c]),dec[c])), left=pair(c=>Math.max(0,ask[c])), favour=pair(c=>Math.max(0,-ask[c]));
  const got=pair(()=>0), over=pair(()=>0), noRate=pair(()=>0), done=()=>S.every(c=>left[c]<tol[c]), used=[]; let day=null;
  const L=(receipts||[]).slice().sort((a,b)=>String(a.date||"").localeCompare(String(b.date||""))||n(a.createdAt)-n(b.createdAt));
  L.forEach(r=>{ const c=r.cur==="USD"?"USD":"IQD", o=other(c), fx=n(r.fx), was=done(); let v=n(r.amount); got[c]+=v; tol[c]=Math.max(tol[c],n(r.tol));   // tol: it was paid in a currency that is gone (money_core.js)
    const u=Math.min(v,left[c]); left[c]-=u; v-=u;
    if(v>0&&left[o]>=tol[o]){
      if(!(fx>0)){ noRate[c]+=v; v=0; }
      else{ const to=r2(slotIn(v,c,o,fx)), w=Math.min(to,left[o]); left[o]-=w; used.push(r.id); v=to>w?r2(slotIn(to-w,o,c,fx)):0;
        if(real[c]==="IQD") tol[o]=Math.max(tol[o],payTol(real[o],c==="IQD"?fx:1/fx)); } }
    over[c]+=v; if(!was&&done()) day=r.date||null; });
  S.forEach(c=>{ left[c]=left[c]<tol[c]?0:rd(left[c],dec[c]); over[c]=over[c]<tol[c]?0:rd(over[c],dec[c]); got[c]=rd(got[c],dec[c]); noRate[c]=rd(noRate[c],dec[c]); });
  const owed=S.some(c=>ask[c]>0), st=owed?(S.every(c=>!left[c])?"paid":L.length?"part":"open"):S.some(c=>ask[c]<0)?"credit":"none";
  return {st,left,got,over,credit:pair(c=>rd(over[c]+favour[c],dec[c])),noRate,used,day};
}

/* How all issued certificates of a project stand: {by:{id: state}, n, p}. certs: [{id, no, payP, paidAt, paidBy}]
   state = certPay plus  hand: marked as paid by hand, without a receipt: paid in full, as before 3.2.2
     at: when it was paid (ms) or null · was: marked as paid by an earlier version although the receipts do not reach
     lost: marked as paid by an earlier version, but the mark says "receipt" and there is none
     cov: what another certificate in the client's favour (or paid above its amount) takes off this one, oldest first
     rest: what the client still owes for it, less that. Nothing left to pay = "paid"
   n, p = how many certificates still wait for money and how much. A mark that says "receipt" without a receipt counts for nothing. */
function certStates(certs,receipts,curs){
  const by={}, L=(certs||[]).slice().sort((a,b)=>n(a.no)-n(b.no)), real=pair(c=>(curs||S)[c==="USD"?1:0]), fav=pair(()=>0), open=k=>k.st==="open"||k.st==="part"; let cnt=0, p=pair(()=>0);
  L.forEach(c=>{ const R=(receipts||[]).filter(r=>r.certId===c.id), k=by[c.id]=certPay(c.payP,R,curs); k.cov=pair(()=>0); k.last=R.reduce((a,r)=>String(r.date||"")>a?String(r.date):a,"");
    k.hand=!R.length&&!!c.paidAt&&c.paidBy!=="receipt"; if(k.hand){ k.st="paid"; k.left=pair(()=>0); k.credit=pair(()=>0); }
    k.at=k.hand?c.paidAt:Date.parse(k.day||"")||null; k.was=!!c.paidAt&&k.st==="part"; k.lost=!!c.paidAt&&!R.length&&!k.hand&&k.st==="open"; S.forEach(c=>fav[c]=r2(fav[c]+k.credit[c])); });
  L.forEach(c=>{ const k=by[c.id]; k.rest=pair(s=>{ const u=Math.min(fav[s],k.left[s]); if(!(u>0)) return k.left[s]; fav[s]=r2(fav[s]-u); k.cov[s]=u; const v=r2(k.left[s]-u); return v<payTol(real[s])?0:v; });
    if(!open(k)) return; if(S.every(s=>!k.rest[s])){ k.st="paid"; k.at=Date.parse(k.last)||null; k.was=k.lost=false; } else { cnt++; p=pair(s=>r2(p[s]+k.rest[s])); } });
  return {by,n:cnt,p}; }

/* What the contract still brings: rev (pair) less what the client's money settled. by = certStates(…).by
   A receipt of a certificate takes off what it settled there, in the currency it settled. Other money (an advance) pays its own currency first,
   the rest the other one at its own rate. Money above the contract, or without a rate, stays visible below 0 in its own currency.
   held (pair) = what the client keeps for good, tax and penalties: it never comes. Retention does come, at the end. */
function stillToCome(rev,certs,by,receipts,curs,held){
  const to=pair(c=>r2(n((rev||{})[c])-Math.max(0,n((held||{})[c])))), rest=(receipts||[]).filter(r=>!r.workerId&&!by[r.certId]);
  (certs||[]).forEach(c=>{ const k=by[c.id]; if(k) S.forEach(s=>{ to[s]=r2(to[s]-Math.max(0,Math.max(0,n((c.payP||{})[s]))-k.left[s])); if(k.over[s]+k.noRate[s]>0) rest.push({cur:s,amount:k.over[s]+k.noRate[s]}); }); });
  const k=certPay(to,rest,curs); return pair(s=>r2(k.left[s]-k.over[s]-k.noRate[s]-Math.max(0,-to[s])));
}

/* The % of a draft follows its work when a bill line gets another key (a swapped material, a new name, a new unit).
   was = {item id: line key before}, rows = [{id, key, amt}] of the bill now, pct = {line key: %}.
   Works that come together in one line share the % by amount, to 0.1. Returns the new pct, or null when nothing certified moved.
   A % whose work left the bill stays in the record under its old key. */
function pctMove(was,rows,pct){ const p=pct||{}, left=new Set(rows.map(r=>r.key)), L={}, out=Object.assign({},p); let hit=false;
  rows.forEach(r=>{ if(was[r.id]!=null) (L[r.key]=L[r.key]||[]).push({a:Math.max(0,n(r.amt)),p:n(p[was[r.id]]),from:was[r.id]}); });
  Object.keys(L).forEach(k=>{ const x=L[k], mv=x.filter(e=>e.from!==k); if(!mv.length||!x.some(e=>e.p>0)) return; hit=true;
    const same=x.every(e=>e.p===x[0].p), A=x.reduce((s,e)=>s+e.a,0); out[k]=same?x[0].p:rd(A>0?x.reduce((s,e)=>s+e.a*e.p,0)/A:x.reduce((s,e)=>s+e.p,0)/x.length,1);
    mv.forEach(e=>{ if(!left.has(e.from)) delete out[e.from]; }); });
  return hit?out:null; }

/* Variations. v.ok = the last approved version {rev,title,kind,amount,cur,at,by,client:1 when he approved it himself};
   v.hist = the earlier versions that were approved, refused or answered: the same fields and status, note.
   Opened again after the client answered, by a version that did not count them: that is version 2.
   The version that is stored as approved, but with other money than ok: a phone with an older version changed it. That is a new version. */
const kindOf=v=>v&&v.kind==="omit"?"omit":"add", curOf2=v=>v&&v.cur==="USD"?"USD":"IQD";
const sameMoney=(a,b)=>r2(n(a.amount))===r2(n(b.amount))&&curOf2(a)===curOf2(b)&&kindOf(a)===kindOf(b);
function voRev(v){ const r=n(v&&v.rev)>0?n(v.rev):v&&v.status==="pending"&&v.clientAt?2:1; return v&&v.ok&&(n(v.ok.rev)||1)===r&&!sameMoney(v,v.ok)?r+1:r; }
const voSt=v=>v.status==="approved"&&v.ok&&!sameMoney(v,v.ok)?"pending":v.status;
// the version that counts in the contract, or null
function voNow(v){ if(!v) return null; const ok=v.ok, own=Object.assign({},v,{rev:voRev(v)});
  if(v.status==="approved"&&(!ok||sameMoney(v,ok))) return own;
  if(!ok||(v.status!=="approved"&&n(ok.rev)===voRev(v)&&sameMoney(v,ok))) return null;          // approval taken back by hand
  return Object.assign({},v,{rev:n(ok.rev)||1,title:ok.title!=null?ok.title:v.title,kind:kindOf(ok),amount:n(ok.amount),cur:curOf2(ok)}); }
// does this change need a new version? answered: the client already answered it
function voAsk(v,d,answered){ if(!v||!(answered||v.status==="approved"||v.status==="rejected"||v.clientAt)) return false;
  return String(v.title||"").trim()!==String(d.title||"").trim()||!sameMoney(v,d); }
/* What is stored when v becomes d {title,kind,amount,cur,status}. v = null: a new variation.
   o = {by, at, ans: the client's answer to v as it stands, sent: the client can read v, again: ask once more without a change}
   A changed variation gets a new number also when the client only could read it: an answer to the old one that comes late does not fit then. */
function voEdit(v,d,o){ o=o||{}; const snap=(x,r,m)=>Object.assign({rev:r,title:String(x.title||""),kind:kindOf(x),amount:n(x.amount),cur:curOf2(x)},m);
  if(!v) return Object.assign({},d,{rev:1},d.status==="approved"?{ok:snap(d,1,{by:o.by||"",at:o.at||0})}:null);
  const ans=o.ans||null, st=voSt(v), r0=voRev(v), ask=!!o.again||voAsk(v,d,!!ans), up=ask||(!!o.sent&&voAsk(v,d,true)), r=up?r0+1:r0, who={by:v.clientBy||"",at:v.clientAt||0,client:1};
  const had=voNow(v); let ok=!had?null:v.ok&&(n(v.ok.rev)||1)===had.rev?v.ok:snap(had,had.rev,v.clientAt?who:{by:"",at:0});
  if(d.status==="approved"&&(up||st!=="approved")) ok=snap(d,r,{by:o.by||"",at:o.at||0}); else if(!up&&st==="approved"&&d.status!=="approved") ok=null;
  const out=Object.assign({},d,{rev:r,ok}); if(!up) return out;
  out.clientBy=null; out.clientAt=null;
  if(ask){ const h=ans?{status:ans.decision==="approved"?"approved":"rejected",by:ans.name||"",at:ans.at||0,note:ans.note||"",client:1}:st!=="pending"?Object.assign({status:st,note:""},v.clientAt?who:{by:(v.ok&&v.ok.by)||"",at:(v.ok&&v.ok.at)||0}):null;
    if(h) out.hist=(v.hist||[]).concat([snap(v,r0,h)]); }
  return out; }
// the last earlier version with its answer, or null
function voWas(v){ const L=(v.hist||[]).filter(x=>x.status!=="pending"); if(v.ok&&(n(v.ok.rev)||1)<voRev(v)&&!L.some(x=>x.rev===v.ok.rev)) L.push(Object.assign({},v.ok,{status:"approved"})); return L.sort((a,b)=>n(b.rev)-n(a.rev))[0]||null; }
// does the client's answer belong to the variation as it stands now?
function ansFits(ans,v){ if(!ans||!v||ans.curs||(n(ans.rev)||1)!==voRev(v)) return false;   // curs: slotsNow left it, his amount is in a currency that is gone
  return !(n(ans.rev)>0)||(ans.amount!=null&&sameMoney(ans,v)); }
return {contractSum,certSum,payTol,certPay,certStates,stillToCome,pctMove,voRev,voSt,voNow,voAsk,voEdit,voWas,ansFits};
})();
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{contractSum,certSum,payTol,certPay,certStates,stillToCome,pctMove,voRev,voSt,voNow,voAsk,voEdit,voWas,ansFits});
