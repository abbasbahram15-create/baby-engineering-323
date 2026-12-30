/* ============================================================
   v3.2.2 — ONE LIST OF ALL THE MONEY IN A PROJECT
   and what a change of the project's currencies does to each record.
   Without screen or database. A new money field goes into MONEY,
   a new number that is no money into PLAIN; every browser test
   (tests_mr/mr_lib.js) fails on a field that is in neither list.

   Slots "IQD" / "USD" = first / second currency of the pair.
   job = {id, from:[a,b], to:[c,d], map:{dropped: {to, r}}, fx, main, base}
   r = how many of "to" for one of the dropped currency · fx = how many
   c for one d · main = the new main currency · base = slot of entries
   that name no currency, before the change
   ============================================================ */
const {MONEY,PLAIN,moneyUnknown,moneyPatch,moneyFx,moneyDrops,moneyCon,moneyBlock,slotsNow}=(()=>{
const S=["IQD","USD"], isSlot=c=>c==="IQD"||c==="USD", slotAt=i=>i===1?"USD":"IQD", at=c=>c==="USD"?1:0;
const n=v=>{ v=typeof v==="number"?v:parseFloat(v); return isFinite(v)?v:0; }, some=v=>Math.abs(n(v))>=0.005;
const rd=(v,d)=>{ const k=10**d, x=Math.round((v+Math.sign(v)*Number.EPSILON*Math.abs(v))*k)/k; return x===0?0:x; }, dec=c=>c==="IQD"?0:2;
const copy=v=>JSON.parse(JSON.stringify(v));

/* [field, its currency field, kind] · "x[]" = every entry of a list, "x.*" = every key
   kinds: amount · rate (a price for one unit: more decimals) · pot ({IQD,USD}) · cur (a currency without an amount)
          own (a frozen copy: it names its pair itself in curs and is never converted) */
const A=(f,c)=>[f,c,"amount"], R=(f,c)=>[f,c,"rate"], P=f=>[f,null,"pot"], C=c=>[null,c,"cur"], O=f=>[f,null,"own"];
const pots=(f,L)=>L.map(x=>P(f+x)), SUM=["work","less","mos","gross","retention","advance","advRec","penalties","netToDate","prevNet","due","tax","payable","original","add","om","contract"];
const MONEY={
  lineItems:[R("unitCost","cur"),A("total","cur"),R("labourRate","labCur")],
  variations:[A("amount","cur"),A("ok.amount","ok.cur"),O("hist[]")],
  certs:[A("mos","mosCur"),A("penalties","penCur"),A("netToDate","cur"),A("toDate","cur"),A("due","cur"),A("payable","cur"),P("netP"),P("payP"),...pots("sum.",SUM),A("vos[].amount","vos[].cur"),P("vos[].pvP")],
  contract:[P("lines[].amtP"),P("lines[].rateP"),P("old.*.gross"),P("old.*.retention"),C("currency")],
  receipts:[A("amount","cur"),A("tol","cur")], expenses:[A("amount","cur")], actuals:[A("amount","cur")], labourPay:[A("amount","cur")],
  purchases:[R("price","cur"),A("total","cur")], invoices:[A("amount","cur")], supPays:[A("amount","cur"),A("tol","cur"),C("forCur")], pchecks:[R("quotes[].price","quotes[].cur")], quotes:[R("price","cur")],
  subs:[A("amount","cur")], subPays:[A("amount","cur"),A("tol","cur")], equip:[R("rate","cur")], equipLog:[R("fuelPrice","fuelCur")],
  workers:[R("wage","cur"),R("otRate","cur"),A("closedAdv","cur")], advances:[A("amount","cur")], wagePays:[R("otRate","cur"),A("gross","cur"),A("deduct","cur"),A("net","cur")], guar:[A("amount","cur"),A("fee","cur")],
  versions:[O("")],
  _project:[R("fuelPrice","fuelCur"),R("matPrices.*","matPricesCur.*"),R("wages.*","wagesCur.*"),P("grandPair"),...pots("sum.",["contract","direct","recv","back","spent","unpaid.p"]),A("grandTotal","currency"),A("directTotal","currency")] };
// records that keep the exchange rate of their day
const FX=["receipts","expenses","actuals","labourPay","purchases","invoices","supPays","subPays","equipLog","advances","wagePays"];
// numbers that are no money, by collection. _any: names that are none anywhere
const PLAIN={
  _any:/^(no|v|ver|rev|at|.*At|sortOrder|size|pages|uid)$/,
  lineItems:/^(quantity|opts\..*|manualQty|wastePct)$/, floors:/^(repeat|cp\[\]|plan\..*|walls\[\]\..*|openings\[\]\..*)$/, units:/^(repeat|cp\[\]|planInst\[\]\..*|plan\..*|walls\[\]\..*|openings\[\]\..*)$/,
  rooms:/^(cp\[\]|wallHeightM|lengthM|widthM|floorAreaM2|ifcAreaM2|wallPerimeterM|openings\[\]\..*|polygon.*|plan\..*|shape.*)$/,
  certs:/^(retentionPct|advancePct|recoveryPct|taxPct|pct\..*|pp\..*|ov|vos\[\]\.(pc|pp))$/, contract:/^(certNo|fx|markups\..*|factor|terms\..*Pct|parts|part|lines\[\]\.q|old\.[^.]+\.ov)$/, variations:/^ok\.client$/,
  actuals:/^$/, receipts:/^$/, expenses:/^$/, labourPay:/^$/, advances:/^$/, supPays:/^$/, invoices:/^$/, quotes:/^$/, equip:/^$/, workers:/^closedWeeks\..+$/,
  purchases:/^qty$/, pchecks:/^qty$/, subs:/^(retPct|pct)$/, subPays:/^$/, equipLog:/^(qty|fuelL)$/, wagePays:/^(days|ot)$/, guar:/^(commPct|margin)$/,
  imports:/^rows$/, diary:/^workers$/, deliveries:/^qty$/, docs:/^$/, log:/^$/, members:/^pv$/, tasks:/^pct$/, otasks:/^$/, meet:/^$/, att:/^$/,
  _project:/^(fx|wallHeightDefault|totalArea|roomCount|floorCount|unitCount|contPct|ohPct|profitPct|siteChunks|siteV|concChk|teamSince|progressPct|progNote(\..*)?|shareChunks\..*|wallThk.*|sched\..*|convJob\..*|sum\.(unpaid\.n|prog|plan|bad|warn|workers|docs))$/ };
const IS_CUR=/^(cur|[a-z][A-Za-z]*Cur|currency)$/, SOUNDS=/price|amount|cost|rate|total|wage|fee|gross|net|value|deposit|budget|paid|fine|penalt|balance|owed/i;

function leaves(o,pre,out){ for(const k in o){ const v=o[k], p=pre?pre+"."+k:k; if(typeof v==="number") out.push([p,k,false]); else if(Array.isArray(v)) v.forEach(x=>{ if(typeof x==="number") out.push([p+"[]",k,false]); else if(x&&typeof x==="object") leaves(x,p+"[]",out); });
  else if(v&&typeof v==="object") leaves(v,p,out); else if(isSlot(v)&&IS_CUR.test(k)) out.push([p,k,true]); } return out; }
const rx=s=>s.replace(/[.\[\]]/g,"\\$&").replace(/\*/g,".+"), KNOWN={};
function known(col){ if(KNOWN[col]) return KNOWN[col]; const L=[]; (MONEY[col]||[]).forEach(([f,c,k])=>{ if(k==="pot") L.push(rx(f)+"\\.(IQD|USD)"); else if(f) L.push(rx(f)); if(c) L.push(rx(c)); }); if(FX.includes(col)) L.push("fx"); if(col==="_project") L.push("baseCur"); return KNOWN[col]=L.length?new RegExp("^("+L.join("|")+")$"):/^$/; }
/* The fields of a record that hold a number or a currency and are in neither list. A collection in neither list: itself.
   On a person's screen (all = false) only what must be money counts: a currency, a pot, a number with a name like "price". A forgotten
   counter must not stop him; the tests ask for all = true. */
function moneyUnknown(col,d,all){ if(!MONEY[col]&&!PLAIN[col]) return ["*"]; const own=(MONEY[col]||[]).filter(e=>e[2]==="own").map(e=>e[0]); if(own.includes("")) return [];
  return [...new Set(leaves(d,"",[]).filter(([p,k,cur])=>!known(col).test(p)&&!own.some(f=>p.indexOf(f+".")===0)&&!(cur?false:PLAIN._any.test(k)||PLAIN[col]&&PLAIN[col].test(p))&&(all||cur||isSlot(k)||SOUNDS.test(k))).map(x=>x[0]))]; }

// every place of a registry path in a record: [{o, k, c}], c = the keys and numbers that stood for * and []
function places(d,path){ let L=[{o:{"":d},k:"",c:[]}]; path.split(".").forEach(seg=>{ const list=/\[\]$/.test(seg), key=list?seg.slice(0,-2):seg; const N=[];
    L.forEach(x=>{ const v=x.o[x.k]; if(!v||typeof v!=="object") return; if(key==="*") Object.keys(v).forEach(k=>N.push({o:v,k,c:x.c.concat(k)})); else if(!list) N.push({o:v,k:key,c:x.c}); else if(Array.isArray(v[key])) v[key].forEach((y,i)=>N.push({o:v[key],k:i,c:x.c.concat(i)})); }); L=N; }); return L; }
// the place of the currency that belongs to it. With make the way to it is opened when it is missing
function sib(d,path,c,make){ const segs=path.split("."); let v=d, i=0; for(let s=0;s<segs.length;s++){ const list=/\[\]$/.test(segs[s]), key=segs[s]==="*"?c[i++]:list?segs[s].slice(0,-2):segs[s]; if(s===segs.length-1&&!list) return {o:v,k:key}; if(v[key]==null){ if(!make) return null; v[key]={}; } v=v[key]; if(list) v=v[c[i++]]; } return null; }
const curAt=(d,path,c)=>{ const x=path&&sib(d,path,c); return x&&isSlot(x.o[x.k])?x.o[x.k]:null; };
const srcOf=(d,path,c,base)=>curAt(d,path,c)||(path==="labCur"?curAt(d,"cur",c):null)||base;
const issued=(col,d)=>col==="certs"&&d.status==="issued"||col==="contract";

// where a slot goes: the currency stays (k = 1, the same value) or becomes another one at the rate of the job
function goes(job,slot){ const real=job.from[at(slot)], stay=job.to.includes(real), m=stay?null:job.map[real]; const to=stay?real:m.to; return {real,stay,to,k:stay?1:n(m.r),slot:slotAt(job.to.indexOf(to))}; }
const conv=(v,g,kind)=>g.stay?v:rd(n(v)*g.k,kind==="rate"?(dec(g.to)?4:2):dec(g.to));
/* The rate stored with a payment follows the pair: r = how many of the old first currency for one of the old second one.
   Both old currencies become the same one: there is nothing left to convert (null). Never rounded. */
function moneyFx(r,job){ r=n(r); if(!(r>0)) return null; const a=goes(job,"IQD"), b=goes(job,"USD"); if(a.to===b.to) return null; const x=r*a.k/b.k; return a.slot==="IQD"?x:1/x; }

/* Money paid in the dropped currency src that joins the currency of what it was paid for (acc): it keeps the value it had there, at the rate stored
   with the payment. Otherwise a paid certificate, invoice or advance would open again, or be paid too much, by the difference to the rate of the job.
   acc = the slot of that account (convAcc in features21.js). None: only when the other currency of the project stays, for that is what the rate stands for.
   The rate of the job: no rate stored, a new currency, or an account in the dropped currency itself, which is converted at that rate too. */
const TOL=typeof payTol==="function"?payTol:require("./cert_core.js").payTol;
function ownRate(job,src,acc,fx){ const g=goes(job,src); if(g.stay||acc===src||!(n(fx)>0)) return g; const o=src==="USD"?"IQD":"USD", h=goes(job,o); return h.to===g.to&&(h.stay||acc)?Object.assign({},g,{k:(src==="USD"?n(fx):1/n(fx))*h.k,own:true}):g; }
// what was too small to pay on that account stays too small: tol is stored with the payment, because the payment no longer says that it was made in another currency
const tolOwn=(job,src,fx)=>{ const o=src==="USD"?"IQD":"USD", h=goes(job,o), t=rd(TOL(job.from[at(o)],job.from[at(src)]==="IQD"?(src==="IQD"?n(fx):1/n(fx)):0)*h.k,dec(h.to)); return t>(dec(h.to)?0.01:0.5)?t:0; };

const same=(a,b)=>{ if(a===b) return true; if(!a||!b||typeof a!=="object"||typeof b!=="object") return false; const K=Object.keys(a), L=Object.keys(b); return K.length===L.length&&K.every(k=>same(a[k],b[k])); };
/* What has to be written into a record, or null when nothing in it changes.
   An issued certificate and its contract are never valued again (moneyBlock): there only the slot names follow a currency that stays. */
function moneyPatch(col,d0,job,acc){ const reg=MONEY[col]; if(!reg||col==="contract"&&d0.curs&&d0.curs.join()!==job.from.join()) return null;
  const d=copy(d0), fixed=issued(col,d0), base=isSlot(job.base)?job.base:"IQD", main=slotAt(job.to.indexOf(job.main)), scalar=c=>c==="cur"&&!!d0.netP; let tol=0;
  reg.forEach(([f,c,kind])=>{
    if(kind==="own"){ (f?places(d,f):[{o:{d},k:"d"}]).forEach(x=>{ const v=x.o[x.k]; if(v&&typeof v==="object"&&!Array.isArray(v.curs)) v.curs=job.from.slice(); }); return; }
    if(kind==="pot"){ places(d,f).forEach(x=>{ const p=x.o[x.k]; if(!p||typeof p!=="object"||S.every(s=>!n(p[s])||goes(job,s).stay&&goes(job,s).slot===s)) return; const q={IQD:0,USD:0}, hit={};
        S.forEach(s=>{ const g=goes(job,s); if(!n(p[s])||fixed&&!g.stay) return; const v=conv(p[s],g,kind); q[g.slot]=hit[g.slot]?rd(q[g.slot]+n(v),2):v; hit[g.slot]=true; }); x.o[x.k]=q; }); return; }
    places(d0,f||c).forEach(x=>{ const was=curAt(d0,c,x.c), src=srcOf(d0,c,x.c,base), g=FX.includes(col)?ownRate(job,src,acc,d0.fx):goes(job,src); if(g.own&&acc&&f==="amount"&&reg.some(e=>e[0]==="tol")) tol=tolOwn(job,src,d0.fx); if(fixed&&!g.stay&&!scalar(c)&&col!=="contract") return;
      if(f){ const v=x.o[x.k]; if(v!=null&&v!==""){ const t=sib(d,f,x.c); t.o[t.k]=conv(v,g,kind); if(!was&&c!=="labCur"&&g.slot!==main) { const y=sib(d,c,x.c,true); y.o[y.k]=g.slot; } } }
      if(was){ const y=sib(d,c,x.c); y.o[y.k]=g.slot; } }); });
  if(tol) d.tol=tol;
  if(FX.includes(col)&&n(d0.fx)>0) d.fx=moneyFx(d0.fx,job);
  if(col==="contract"&&d0.curs) Object.assign(d,{curs:job.to.slice(),fx:moneyFx(d0.fx,job)||n(job.fx)});
  if(col==="_project"){ // the two totals are in the main currency of their time, the pots say it exactly
    const g=goes(job,isSlot(d0.currency)?d0.currency:"USD"); if(g.to!==job.main) ["grandTotal","directTotal"].forEach(k=>{ if(n(d[k])) d[k]=rd(main==="IQD"?n(d[k])*n(job.fx):n(d[k])/n(job.fx),2); });
    Object.assign(d,{curs:job.to.slice(),fx:n(job.fx),currency:main,baseCur:main}); }
  const out={}; Object.keys(d).forEach(k=>{ if(!same(d[k],d0[k])) out[k]=d[k]; }); return Object.keys(out).length?out:null; }

// the currencies of the list drop in which a record holds money
function heldIn(col,d,from,drop,base){ const hit=new Set(), add=(slot,v)=>{ const r=from[at(slot)]; if(some(v)&&drop.includes(r)) hit.add(r); };
  (MONEY[col]||[]).forEach(([f,c,kind])=>{ if(!f||kind==="own"||issued(col,d)&&c==="cur"&&d.netP) return; places(d,f).forEach(x=>{ const v=x.o[x.k]; if(v==null) return; if(kind==="pot") S.forEach(s=>add(s,v[s])); else add(srcOf(d,c,x.c,base),v); }); }); return hit; }
// how many amounts the change converts: records of a collection; of the project its stored prices and wages
function moneyDrops(col,L,from,to,base){ const drop=from.filter(c=>!to.includes(c)); if(col==="_project"){ let k=0; const d=L[0]||{}; MONEY._project.filter(e=>e[2]==="rate").forEach(([f,c])=>places(d,f).forEach(x=>{ if(some(x.o[x.k])&&drop.includes(from[at(srcOf(d,c,x.c,base))])) k++; })); return k; }
  return L.filter(d=>!issued(col,d)&&heldIn(col,d,from,drop,base).size).length; }

// the stored contract that counts (conCounts in features2.js) with all its pieces, or nothing
function moneyCon(L,certs){ const c=(L||[]).find(x=>x.id==="c1"), I=(certs||[]).filter(x=>x.status==="issued"); return c&&I.length&&(c.src!=="cert"||I.some(x=>x.ct))?L.filter(x=>x===c||x.key===c.key):[]; }
/* Papers that somebody else already holds keep their currency. Null, or what stands in the way: {ipc: no} / {vo: no, client: true} and cur.
   D = {certs, contract (all its pieces), variations, lineItems, answers (of the client)}; now = voNow, fits = ansFits (cert_core.js).
   Without a stored contract today's bill is the contract of the issued certificates. */
function moneyBlock(D,from,to,base,now,fits){ const drop=from.filter(c=>!to.includes(c)), L=(D.certs||[]).filter(c=>c.status==="issued").sort((a,b)=>n(a.no)-n(b.no)); if(!drop.length) return null;
  const first=(col,d,o)=>{ const h=[...heldIn(col,d,from,drop,base)]; return h.length?Object.assign({cur:h[0]},o):null; }, any=(col,list,o)=>{ for(const d of list){ const y=first(col,d,o); if(y) return y; } return null; };
  for(const c of L){ const x=first("certs",c,{ipc:c.no}); if(x) return x; }
  if(L.length){ const con=moneyCon(D.contract,D.certs), y=con.length?any("contract",con,{ipc:con.find(x=>x.id==="c1").certNo||L[0].no}):any("lineItems",D.lineItems||[],{ipc:L[0].no}); if(y) return y; }
  for(const v of D.variations||[]){ const w=now(v), one=x=>first("variations",{amount:x.amount,cur:x.cur},{vo:v.no,client:true}), ok=v.ok?v.ok.client===1&&v.ok:v.status==="approved"&&v.clientAt&&v, a=(D.answers||[]).find(a=>a.type==="vo"&&a.ref===v.id&&a.decision==="approved"&&v.status!=="rejected"&&fits(a,v));
    const y=ok&&one(ok)||a&&one(v)||(L.length&&w?first("variations",{amount:w.amount,cur:w.cur},{vo:v.no}):null); if(y) return y; }
  return null; }

/* A frozen copy {amount, cur, curs} (an earlier version of a variation, an answer of the client) beside today's pair:
   its currency still belongs to the project = its slot of today, without curs; otherwise it stays as it is and is shown in its own pair. */
function slotsNow(x,curs){ if(!x||!Array.isArray(x.curs)) return x; const i=curs.indexOf(x.curs[at(x.cur)]); if(i<0) return x; const o=Object.assign({},x,{cur:slotAt(i)}); delete o.curs; return o; }
return {MONEY,PLAIN,moneyUnknown,moneyPatch,moneyFx,moneyDrops,moneyCon,moneyBlock,slotsNow};
})();
if(typeof module==="object"&&module&&module.exports) Object.assign(module.exports,{MONEY,PLAIN,moneyUnknown,moneyPatch,moneyFx,moneyDrops,moneyCon,moneyBlock,slotsNow});
