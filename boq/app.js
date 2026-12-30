/* ============================================================
   UTIL
   ============================================================ */
function h(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }
// a stored value used as a class name is printed only when it is on the fixed list; anything else becomes the fallback (3.2.1)
function oneOf(v,list,fb){ return list.indexOf(v)>=0?v:fb; }
function r2(n){ return Math.round(((+n)||0)*100+Number.EPSILON)/100; }
function num(v,d){ const x=parseFloat(v); return isFinite(x)?x:(d==null?0:d); }
function fmt(n,d){ d=(d==null)?2:d; return nf(n,0,d); }
// every text cell of an Excel file in 1, 2, 3 (money cells are numbers and stay as they are)
function latinBook(wb){ wb.SheetNames.forEach(n=>{ const ws=wb.Sheets[n]; for(const k in ws) if(ws[k]&&ws[k].t==="s") ws[k].v=latinDigits(ws[k].v); }); return wb; }
function curCode(){ return (P&&P.currency==="IQD")?"IQD":"USD"; }
function fxRate(){ return num(P&&P.fx,1310)||1310; }
/* Each project has a pair of currencies (e.g. IQD + USD, EUR + GBP, TRY + USD).
   Internally the two "slots" keep the names "IQD" (the weaker currency, A) and
   "USD" (the stronger currency, B) so all stored amounts keep working; the
   project's `curs` = [A, B] says which real currencies they are, and fx means
   1 B = fx A. Old projects have no `curs` and are IQD + USD. */
const CUR_INFO={IQD:{sym:"IQD",dec:0,min:0.5,name:"Iraqi dinar"},TRY:{sym:"₺",dec:2,min:0.005,name:"Turkish lira"},USD:{sym:"$",dec:2,min:0.005,name:"US dollar"},EUR:{sym:"€",dec:2,min:0.005,name:"Euro"},GBP:{sym:"£",dec:2,min:0.005,name:"British pound"}};
const CUR_ORDER=["IQD","TRY","USD","EUR","GBP"];
const CUR_PER_USD={IQD:1310,TRY:42,USD:1,EUR:0.86,GBP:0.75}; // only to pre-fill a new project's rate; the user sets the real rate
let CUR_CTX=null;
function projCurs(p){ const c=p&&p.curs; return Array.isArray(c)&&c.length===2&&CUR_INFO[c[0]]&&CUR_INFO[c[1]]&&c[0]!==c[1]?c:["IQD","USD"]; }
function cursNow(){ return CUR_CTX||projCurs(P); }
function curOf(slot){ const c=cursNow(); return slot==="USD"?c[1]:c[0]; }
function slotOf(real){ const c=cursNow(); return real===c[0]?"IQD":real===c[1]?"USD":null; }
function withCurs(curs,fn){ const o=CUR_CTX; CUR_CTX=Array.isArray(curs)?curs:null; try{ return fn(); } finally{ CUR_CTX=o; } }
function curPair(a,b){ return CUR_ORDER.indexOf(a)<=CUR_ORDER.indexOf(b)?[a,b]:[b,a]; }
function defaultFx(curs){ return r2(CUR_PER_USD[curs[0]]/CUR_PER_USD[curs[1]]); }
function fxFmt(v){ v=num(v); return fmt(v,rateDec(v)); }
// approximate value of a project's main-currency amount in IQD (admin statistics only)
function approxIQD(amount,p){ const cs=projCurs(p), main=cs[p&&p.currency==="USD"?1:0]; if(main==="IQD") return num(amount); if(cs[0]==="IQD"&&cs[1]===main) return num(amount)*num(p.fx,1310); return num(amount)*CUR_PER_USD.IQD/CUR_PER_USD[main]; }
// money from several projects (each with its own pair) as {CODE: amount}
function mOf(pot,p){ const m={}; if(!pot) return m; const cs=projCurs(p); m[cs[0]]=num(pot.IQD); m[cs[1]]=(m[cs[1]]||0)+num(pot.USD); return m; }
function mAdd(a,b){ const o=Object.assign({},a); Object.keys(b||{}).forEach(k=>o[k]=num(o[k])+num(b[k])); return o; }
function mNeg(m){ return Object.keys(m).some(c=>num(m[c])<-CUR_INFO[c].min); }
function mUSD(m){ return Object.keys(m).reduce((s,c)=>s+num(m[c])/CUR_PER_USD[c],0); }
function fmtM(m){ const nb=x=>x.replace(/ /g,"\u00A0"); const a=CUR_ORDER.filter(c=>Math.abs(num(m[c]))>=CUR_INFO[c].min).map(c=>nb(moneyReal(c,m[c]))); return a.length?a.join(" + "):"0"; }
function fxLabel(){ return "1 "+curOf("USD")+" = … "+curOf("IQD"); }
function moneyReal(code,n){ const i=CUR_INFO[code]||CUR_INFO.USD; return i.sym+" "+nf(n,i.dec,i.dec); }
function cur(){ return CUR_INFO[curOf(curCode())].sym; }
function moneyIn(code,n){ return moneyReal(curOf(code==="USD"?"USD":"IQD"),n); }
function money(n){ return moneyIn(curCode(),n); }
function conv(v,from,to){ v=num(v); if(from===to) return v; return to==="IQD"? v*fxRate() : v/fxRate(); }
function baseCur(){ return (P&&(P.baseCur==="IQD"||P.baseCur==="USD"))?P.baseCur:curCode(); }
function normCur(c){ return c==="IQD"||c==="USD"?c:baseCur(); }
/* Money never mixes currencies in totals. Every total is computed once per
   currency ("pot"): with POT="IQD" only dinar prices count, with POT="USD" only
   dollar prices. POT=null converts (only for charts and progress weighting). */
let POT=null;
function dv(v,c){ if(POT) return normCur(c)===POT?num(v):0; return conv(num(v),normCur(c),curCode()); }
function dvx(v,c,fx){ c=normCur(c); v=num(v); if(POT) return c===POT?v:0; const to=curCode(); if(c===to) return v; const r=num(fx,0)>0?num(fx):fxRate(); return to==="IQD"?v*r:v/r; }
function inPot(c,fn){ const o=POT; POT=c; try{ return fn(); } finally{ POT=o; } }
function pots(fn){ return {IQD:inPot("IQD",fn), USD:inPot("USD",fn)}; }
function pk(S,k){ return {IQD:num(S.IQD[k]),USD:num(S.USD[k])}; }
function pZ(){ return {IQD:0,USD:0}; }
function pAdd(a,b){ return {IQD:num(a.IQD)+num(b.IQD),USD:num(a.USD)+num(b.USD)}; }
function pMul(a,k){ return {IQD:num(a.IQD)*k,USD:num(a.USD)*k}; }
function pZero(p){ return Math.abs(num(p.IQD))<CUR_INFO[curOf("IQD")].min && Math.abs(num(p.USD))<CUR_INFO[curOf("USD")].min; }
function fmtPair(p){ const a=[]; const nb=x=>x.replace(/ /g,"\u00A0"); if(Math.abs(num(p.IQD))>=CUR_INFO[curOf("IQD")].min) a.push(nb(moneyIn("IQD",p.IQD))); if(Math.abs(num(p.USD))>=CUR_INFO[curOf("USD")].min) a.push(nb(moneyIn("USD",p.USD))); return a.length?a.join(" + "):moneyIn(curCode(),0); }
function fmtNeg(p){ const s=fmtPair(p); return "− "+(s.indexOf(" + ")>0?"("+s+")":s); }
function M(fn){ return fmtPair(pots(fn)); }
function cellPair(p){ const a=[]; const A=CUR_INFO[curOf("IQD")], B=CUR_INFO[curOf("USD")]; if(Math.abs(num(p.IQD))>=A.min) a.push("<span class='cp'>"+fmt(p.IQD,A.dec)+" "+curTag("IQD")+"</span>"); if(Math.abs(num(p.USD))>=B.min) a.push("<span class='cp'>"+fmt(p.USD,B.dec)+" "+curTag("USD")+"</span>"); return a.length?a.join(""):"0"; }
function cellM(fn){ return cellPair(pots(fn)); }
// conv = dinars whose own rate settled a debt in the second currency
function fxNote(x){ return (normCur(x.cur)==="USD"||x.conv)&&num(x.fx)>0?"<div class='muted small'>@ "+fxFmt(x.fx)+"</div>":""; }
function fxField(v){ return {name:"fx",label:"Exchange rate that day: "+fxLabel(),type:"number",step:"any",value:v||fxRate()}; }
function pv(p){ p=p||{}; return POT? num(p[POT]) : dv(p.IQD,"IQD")+dv(p.USD,"USD"); }
function pOf(v,c){ const p=pZ(); p[normCur(c)]=num(v); return p; }
function pR(p){ return {IQD:r2(p.IQD),USD:r2(p.USD)}; }
function liCur(li){ return normCur(li&&li.cur); }
function liLabCur(li){ return normCur(li&&(li.labCur||li.cur)); }
function liUC(li){ return dv(li.unitCost,liCur(li)); }
function liLR(li){ return dv(li.labourRate,liLabCur(li)); }
function curTag(c){ return "<span class='cur-tag notr'>"+CUR_INFO[curOf(c==="USD"?"USD":"IQD")].sym+"</span>"; }
function nat(v,c){ c=normCur(c); return fmt(v,CUR_INFO[curOf(c)].dec)+" "+curTag(c); }
const curOptLabel=slot=>{ const r=curOf(slot); return r==="IQD"?"IQD":r+" "+CUR_INFO[r].sym; };
function curSel(id,val,extra){ val=normCur(val||curCode()); return "<select class='cur-sel notr'"+(id?" id='"+id+"'":"")+(extra||"")+" aria-label='Currency'><option value='IQD'"+(val==="IQD"?" selected":"")+">"+curOptLabel("IQD")+"</option><option value='USD'"+(val==="USD"?" selected":"")+">"+curOptLabel("USD")+"</option></select>"; }
function curField(v,label){ return {name:"cur",label:label||"Currency",type:"select",value:normCur(v||curCode()),options:[{value:"IQD",label:curOptLabel("IQD")},{value:"USD",label:curOptLabel("USD")}]}; }
function altMoney(n){ const o=curCode()==="IQD"?"USD":"IQD"; return moneyIn(o,conv(n,curCode(),o)); }
// a day that is stored as text ("2026-12-01") is written like every other day; other texts stay as they are
function dayTx(s){ s=String(s||""); const t=/^\d{4}-\d\d-\d\d$/.test(s)?Date.parse(s+"T12:00:00"):NaN; return isNaN(t)?s:fmtDate(t); }
// the same for the days inside a stored line ("Azad · 2026-11-28 → 2026-12-04"), also when the translator has already turned its digits into Arabic ones; the name of a file stays as it is
const daysIn=s=>String(s==null?"":s).replace(/[٠-٩]{4}-[٠-٩]{2}-[٠-٩]{2}(?!\.\w)/g,d=>d.replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632)).replace(/\b(20\d\d-\d\d-\d\d) → (20\d\d-\d\d-\d\d)\b/g,(m,a,b)=>datePair(dayTx(a),dayTx(b))).replace(/\b20\d\d-\d\d-\d\d\b(?!\.\w)/g,d=>dayTx(d));
function fmtDate(ts){ return ts?dayMark(dFmt(ts,{year:"numeric",month:"short",day:"numeric"})):""; }
function toast(msg,ms){
  const el=document.createElement("div"); el.className="toast"; el.textContent=msg;
  document.body.appendChild(el); document.body.style.setProperty("--tst",Math.max(...[...document.querySelectorAll("body>.toast")].map(x=>x.offsetHeight))+"px");   // the red message stands above it (shell.html)
  setTimeout(()=>{ el.classList.add("out"); setTimeout(()=>el.remove(),400); },ms||2000);
}
const UNIT_INT = {pcs:1,bag:1,roll:1,"No.":1,set:1};
function qtyOut(q,unit){ return UNIT_INT[unit] ? fmt(Math.ceil(q-1e-9),0) : fmt(q,2); }

/* geometry */
function polyArea(p){ let a=0; for(let i=0;i<p.length;i++){ const A=p[i],B=p[(i+1)%p.length]; a+=A[0]*B[1]-B[0]*A[1]; } return Math.abs(a)/2; }
function polyPerim(p){ let s=0; for(let i=0;i<p.length;i++){ const A=p[i],B=p[(i+1)%p.length]; s+=Math.hypot(B[0]-A[0],B[1]-A[1]); } return s; }
function centroid(p){ let x=0,y=0; p.forEach(q=>{x+=q[0];y+=q[1];}); return [x/p.length,y/p.length]; }
function pip(pt,poly){ let ins=false; const x=pt[0],y=pt[1];
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){ const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
    if(((yi>y)!==(yj>y)) && (x<(xj-xi)*(y-yi)/(yj-yi)+xi)) ins=!ins; } return ins; }

/* ============================================================
   CAPABILITIES & STATE
   ============================================================ */
let db=null, downloadsCap=null, sampleCap=null, sampleImages=false;
let view="dashboard", tab="building";
let P=null, floors=[], units=[], rooms=[], items=[];
let projects=[], lib={};           // lib: itemId -> {mat, lab, cur}
let canWrite=true, canExport=true, userCap=null, rateView="prices";
let uid=null, isOwnerUser=false, baseCanWrite=true, sharedMode=null;
const APP_URL="https://claude.ai/artifact/LdQ6JzTF1SZ7ACy39EHCrY";
let sel={type:"project", id:null};
let tracer=null, tracerTarget=null, aiReview=null;
let boqScope="all", boqGroup="trade";

async function initCaps(){
  if(typeof claude==="undefined" || !claude.use) return false;
  const [d,dl,sm,us] = await Promise.all([claude.use("db"), claude.use("downloads"), claude.use("sample"), claude.use("user")]);
  db=d; downloadsCap=dl; sampleCap=sm; userCap=us;
  if(userCap){
    try{ const w=await userCap.can("data.write"); canWrite = (w!==false); }catch(e){ canWrite=true; }
    try{ uid = await userCap.id(); }catch(e){ uid=null; }
    try{ isOwnerUser = !!(await userCap.isOwner()); }catch(e){ isOwnerUser=false; }
  } else { canWrite=false; }
  baseCanWrite=canWrite; canExport=canWrite;
  if(sampleCap && sampleCap.limits){
    try{ const lim=await sampleCap.limits(); sampleImages=!!(lim&&lim.images); }catch(e){ sampleImages=false; }
  }
  return !!db;
}

/* ============================================================
   DB HELPERS
   ============================================================ */
/* Storage layout
   u/<userId>                 profile (name, username, age, terms)  — readable by the user and the app owner (admin)
   u/<userId>/p/<projectId>   the user's projects, with floors / units / rooms / lineItems / versions / certs / actuals below
   u/<userId>/lib             the user's rate library;  u/<userId>/s/cons  consumption figures
   t/<key>/x/meta             a team project (editable by everyone who joined with its invite link)
   sh/<key>/x/...             a read-only shared copy                                                   */
let viewUid=null;              // set while the admin is looking at another user's space
let projRoot=null;             // document path of the open project
let profile=null;
const SPACE = () => "u/"+(viewUid||uid);
const B = SPACE;
const ownRoot = pid => SPACE()+"/p/"+pid;
function rootOf(p){ return p && p.kind==="teamref" ? "t/"+p.key+"/x/meta" : ownRoot(p.id); }
const pcol = n => db.collection(projRoot+"/"+n);
let shareDirty=false;
const pdoc = (n,id) => { shareDirty=true; return db.doc(projRoot+"/"+n+"/"+id); };
const projDoc = () => db.doc(projRoot);
// what is asked for belongs to the place that is open now. On a weak line the answer can come after the person opened another project: such a list is dropped (3.2.2)
let visit=0; const here=()=>{ const v=visit; return ()=>v===visit; };
async function getAll(n){ const s=await pcol(n).get(); return s.docs.map(d=>Object.assign({id:d.id},d.data())); }
const bySort = (a,b)=>(a.sortOrder||0)-(b.sortOrder||0) || (a.createdAt||0)-(b.createdAt||0);

// The record of a team project on the list. Three answers: p.gone alone = the server says it is not there any more; p.noAcc = the server refuses this person;
// p.off = no answer that counts (no signal, a part of the record from the waiting list, any other fault). For the last two the card shows what was seen
// last on this device: babyT_<key>, without money, because who may see prices cannot be read then either. Both also carry p.gone, so no total counts them.
async function readTeam(p){ const K="babyT_"+p.key; let d=null, no=false; p.gone=p.off=p.noAcc=false;
  try{ const m=await db.doc(rootOf(p)).get(); if(!m.queueOnly){ if(!m.exists){ p.gone=true; try{ localStorage.removeItem(K); }catch(e){} return; } d=m.data(); } }catch(e){ no=saveErr(e)==="refused"&&/permission|denied|not_granted|forbidden|unauthori/i.test((e&&e.code||"")+" "+(e&&e.message||e)); }
  if(d&&d.name){ Object.assign(p,{name:d.name,grandTotal:d.grandTotal,grandPair:d.grandPair,totalArea:d.totalArea,roomCount:d.roomCount,currency:d.currency,updatedAt:d.updatedAt,scope:d.scope,teamOwner:d.teamOwner,progressPct:d.progressPct,sum:d.sum,client:d.client,location:d.location,clientKey:d.clientKey,restoredAt:d.restoredAt}); Object.assign(p,{curs:d.curs,fx:d.fx,fxAt:d.fxAt});
    try{ localStorage.setItem(K,JSON.stringify({name:d.name,totalArea:d.totalArea,roomCount:d.roomCount,progressPct:d.progressPct,updatedAt:d.updatedAt,scope:d.scope,client:d.client,location:d.location})); }catch(e){} return; }
  p.gone=true; if(no) p.noAcc=true; else p.off=true; try{ Object.assign(p,JSON.parse(localStorage.getItem(K)||"{}")); }catch(e){} }
const teamOff=()=>infoBox("No connection","This team project cannot be opened without a connection. It is still in your list. Try again when the signal returns.");
let listOff=false;   // the list itself could not be read and nothing is stored: that is not "No projects yet"
async function loadProjects(){
  listOff=true; const s = await db.collection(SPACE()+"/p").get(); if(s.queueOnly) throw noAnswer(); listOff=false;
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref"); projects.forEach(p=>{ if(p.restoring) p.gone=true; });   // half a project counts in no total
  // team projects: show their live name and totals
  await Promise.all(projects.filter(p=>p.kind==="teamref").map(readTeam));
  projects.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
}
async function loadLibrary(){
  lib={};
  try{
    const s=await db.collection(SPACE()+"/lib").get();
    s.docs.forEach(d=>{ const x=d.data(); const id=x.itemId;
      if(id && (x.mats||x.labs)) lib[id]={mat:curMap(x.mats),lab:curMap(x.labs)};
      else if(id && (x.rate!=null||x.labour!=null)){ const e=lib[id]||(lib[id]={mat:{},lab:{}}); const c=CUR_INFO[x.cur]?x.cur:"USD", l=CUR_INFO[x.labCur||x.cur]?(x.labCur||x.cur):"USD"; if(num(x.rate)>0) e.mat[c]=num(x.rate); if(num(x.labour)>0) e.lab[l]=num(x.labour); }
      else if(x.item && x.defaultUnitCost!=null){ const m=CATALOG.find(c=>c.name.toLowerCase()===String(x.item).toLowerCase()); if(m && !lib[m.id] && num(x.defaultUnitCost)>0) lib[m.id]={mat:{USD:num(x.defaultUnitCost)},lab:{}}; }
    });
  }catch(e){ console.warn(e); }
}
function curMap(m){ const o={}; Object.keys(m||{}).forEach(k=>{ if(CUR_INFO[k]&&num(m[k])>0) o[k]=num(m[k]); }); return o; }
/* Library prices are kept per real currency: lib[itemId] = {mat:{IQD:…,EUR:…}, lab:{…}}.
   A project sees the prices saved in its own two currencies (main currency first). */
function libNative(itemId){ const x=lib[itemId]; if(!x) return null; const cs=cursNow(), main=curOf(curCode()), other=cs[0]===main?cs[1]:cs[0];
  const pick=m=>m&&m[main]!=null?main:m&&m[other]!=null?other:null; const mc=pick(x.mat), lc=pick(x.lab); if(!mc&&!lc) return null;
  return {mat:mc?num(x.mat[mc]):0,lab:lc?num(x.lab[lc]):0,cur:slotOf(mc||lc),labCur:slotOf(lc||mc)}; }
function libGet(itemId){ const x=libNative(itemId); if(!x) return null; return {mat:conv(x.mat,x.cur,curCode()), lab:conv(x.lab,x.labCur,curCode())}; }
// prices of an item saved only in currencies this project does not use
function libOther(itemId){ const x=lib[itemId]; if(!x) return null; const cs=cursNow(); const pick=m=>Object.keys(m||{}).filter(c=>cs.indexOf(c)<0).map(c=>[c,num(m[c])]);
  const o={mat:pick(x.mat),lab:pick(x.lab)}; return o.mat.length||o.lab.length?o:null; }
async function libWrite(itemId){ const e=lib[itemId]; const it=CAT_BY_ID[itemId];
  if(!e||(!Object.keys(e.mat||{}).length&&!Object.keys(e.lab||{}).length)){ delete lib[itemId]; await db.doc(SPACE()+"/lib/r_"+itemId).delete().catch(()=>{}); return; }
  await db.doc(SPACE()+"/lib/r_"+itemId).set({itemId, item:it?it.name:itemId, unit:it?it.unit:"", mats:e.mat||{}, labs:e.lab||{}, updatedAt:Date.now()}); }
async function saveLibRate(itemId, mat, lab, cc, lc){
  const c=curOf(cc==='IQD'||cc==='USD'?cc:curCode()); const l=lc==='IQD'||lc==='USD'?curOf(lc):c;
  const e=lib[itemId]||(lib[itemId]={mat:{},lab:{}}); e.mat=e.mat||{}; e.lab=e.lab||{};
  if(num(mat)>0) e.mat[c]=num(mat); else delete e.mat[c];
  if(num(lab)>0) e.lab[l]=num(lab); else delete e.lab[l];
  await libWrite(itemId);
}
async function loadCons(){
  const sp=SPACE(); try{ const s=await db.doc(sp+"/s/cons").get(); if(s.queueOnly&&!s.exists) throw noAnswer(); consOverride = (s.exists && s.data().values) || {}; consMine={sp,v:Object.assign({},consOverride)}; }
  catch(e){ consOverride=consMine&&consMine.sp===sp?Object.assign({},consMine.v):{}; }
}
// the rates as last read or saved. Not read yet = the list on the server is not known and must not be written over by the one rate just typed (all: every rate goes back on purpose)
let consMine=null;
async function saveCons(all){ const sp=SPACE(); if(!all&&!(consMine&&consMine.sp===sp)){ const mine=consOverride; await loadCons(); if(!consMine||consMine.sp!==sp){ consOverride={}; throw Object.assign(noAnswer(),{__op:"write"}); } Object.assign(consOverride,mine); }
  await db.doc(sp+"/s/cons").set({kind:"settings",values:consOverride, updatedAt:Date.now()}); consMine={sp,v:Object.assign({},consOverride)}; }
// whole lists only: what the waiting list alone could answer is not the project (features13.js)
async function getWhole(n){ const s=await pcol(n).get(); if(s.queueOnly) throw noAnswer(); return s.docs.map(d=>Object.assign({id:d.id},d.data())); }
async function loadProjectData(){
  [floors,units,rooms,items] = await Promise.all(["floors","units","rooms","lineItems"].map(getWhole));
  floors.sort(bySort); units.sort(bySort); rooms.sort(bySort);
  // migrate v1 projects (rooms with no floor)
  const orphans = rooms.filter(r=>!r.floorId || !floors.find(f=>f.id===r.floorId));
  if((orphans.length || !floors.length) && !canWrite){ const f0=floors[0]||{id:"_g",name:"Ground Floor",repeat:1}; if(!floors.length) floors.push(f0); orphans.forEach(r=>{ r.floorId=f0.id; r.unitId=null; r.type=r.type||guessRoomType(r.name); }); return; }
  if(orphans.length || !floors.length){
    let f0=floors[0];
    if(!f0){ const ref=await pcol("floors").add({name:"Ground Floor",repeat:1,sortOrder:0,createdAt:Date.now()}); f0={id:ref.id,name:"Ground Floor",repeat:1,sortOrder:0}; floors.push(f0); }
    for(const r of orphans){ r.floorId=f0.id; r.unitId=r.unitId||null; if(!r.type) r.type=guessRoomType(r.name); await pdoc("rooms",r.id).update({floorId:f0.id, unitId:null, type:r.type}); }
  }
}
async function touch(patch){ if(sharedMode||P.convJob) return; await projDoc().update(Object.assign({updatedAt:Date.now()},patch||{})); scheduleShareSync(); }
async function refreshTotals(){
  const gt = items.reduce((s,li)=>s+liTotal(li),0);
  const area = rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0);
  const tender=tenderOf(gt).total; P.grandTotal=tender; P.directTotal=gt; P.totalArea=area;
  const gp=pots(()=>tenderOf(items.reduce((s,li)=>s+liTotal(li),0)).total); P.grandPair={IQD:r2(gp.IQD),USD:r2(gp.USD)};
  if(!canWrite||P.convJob) return;
  await touch({grandPair:P.grandPair, grandTotal:tender, directTotal:gt, totalArea:area, roomCount:rooms.reduce((a,r)=>a+roomMult(r),0), floorCount:floors.length, unitCount:units.length});
}

/* ============================================================
   MODEL LOOKUPS
   ============================================================ */
const F = finder(()=>floors), U = finder(()=>units), R = finder(()=>rooms);
function rep(x){ return Math.max(1, parseInt(x&&x.repeat,10)||1); }
function roomMult(r){ return rep(F(r.floorId)) * (r.unitId?rep(U(r.unitId)):1); }
function roomsOf(scope){ // scope {type,id}
  if(scope.type==="floor") return rooms.filter(r=>r.floorId===scope.id);
  if(scope.type==="unit") return rooms.filter(r=>r.unitId===scope.id);
  if(scope.type==="room") return rooms.filter(r=>r.id===scope.id);
  return rooms.slice();
}
function liFloorId(li){ if(li.roomId){ const r=R(li.roomId); return r?r.floorId:null; } if(li.unitId){ const u=U(li.unitId); return u?u.floorId:null; } return li.floorId||null; }
function liUnitId(li){ if(li.roomId){ const r=R(li.roomId); return r?r.unitId:null; } return li.unitId||null; }
function liMult(li){ const f=F(liFloorId(li)); const u=U(liUnitId(li)); return (f?rep(f):1)*(u?rep(u):1); }
function liLevel(li){ return li.roomId?"room":(li.unitId?"unit":(li.floorId?"floor":"project")); }
function locLabel(li){
  const f=F(liFloorId(li)), u=U(liUnitId(li)), r=li.roomId?R(li.roomId):null;
  return [f&&f.name, u&&u.name, r&&r.name].filter(Boolean).join(" › ") || (P&&P.name) || "Project";
}

/* room geometry */
function geo(r){
  const all=r.openings||[], ops=all.filter(o=>o.side!=="other");   // side "other": a neighbour's door/window in a shared wall (v3.2)
  const doors=ops.filter(o=>o.kind==="door"), wins=ops.filter(o=>o.kind!=="door"), cut=all.filter(o=>!o.noDeduct);   // noDeduct: in a wall inside the room, no part of its wall finish (3.2.2)
  return { A:num(r.floorAreaM2), P:num(r.wallPerimeterM), H:num(r.wallHeightM, num(P&&P.wallHeightDefault,2.8)),
    doors, wins, fDoors:cut.filter(o=>o.kind==="door"), fWins:cut.filter(o=>o.kind!=="door"), corners: (r.polygon&&r.polygon.length>=3)?r.polygon.length:4 };
}
function sumOp(list,fn){ return list.reduce((s,o)=>s+fn(o)*(parseInt(o.count,10)||1),0); }
function levelArea(li){
  // area of the rooms that a floor/unit/project-level item covers (one instance; floor/unit multiplier is applied by liMult)
  if(li.unitId) return rooms.filter(r=>r.unitId===li.unitId).reduce((s,r)=>s+num(r.floorAreaM2),0);
  if(li.floorId) return rooms.filter(r=>r.floorId===li.floorId).reduce((s,r)=>s+num(r.floorAreaM2)*(r.unitId?rep(U(r.unitId)):1),0);
  return rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0);
}

/* option values with defaults */
function optVal(o,k){ const v=o?o[k]:undefined; if(v===undefined||v===null) return OPT_DEFS[k]?OPT_DEFS[k].def:undefined; return v; }
function mergedOpts(it, o){ const out={}; Object.keys(it.opts||{}).forEach(k=>{ out[k]=(o&&o[k]!==undefined&&o[k]!=="")?o[k]:it.opts[k]; }); if(o) Object.keys(o).forEach(k=>{ if(out[k]===undefined) out[k]=o[k]; }); return out; }

/* quantity engine -> {q, f(formula text)} */
function computeBasis(basis, ctx, o){
  const g=ctx.room?geo(ctx.room):null;
  const n2=x=>fmt(x,2);
  switch(basis){
    case "floor_area": case "ceiling_area": return {q:g.A, f:"Floor area "+n2(g.A)+" m²"};
    case "floor_upturn": { const hh=num(o.h,0.15); return {q:g.A+g.P*hh, f:"Area "+n2(g.A)+" + perimeter "+n2(g.P)+" × upturn "+n2(hh)+" m"}; }
    case "wall_gross": return {q:g.P*g.H, f:"Perimeter "+n2(g.P)+" × height "+n2(g.H)};
    case "wall_net": { const op=sumOp(g.fDoors,x=>num(x.widthM)*num(x.heightM))+sumOp(g.fWins,x=>num(x.widthM)*num(x.heightM));
      return {q:Math.max(0,g.P*g.H-op), f:"Perimeter "+n2(g.P)+" × height "+n2(g.H)+" − openings "+n2(op)+" m²"}; }
    case "wall_partial": { const hh=Math.min(num(o.h,2.4), g.H||99);
      const d=sumOp(g.fDoors,x=>num(x.widthM)*Math.min(hh,num(x.heightM)));
      const w=sumOp(g.fWins,x=>{ const s=num(x.sillM,0.9); return num(x.widthM)*Math.max(0,Math.min(hh,s+num(x.heightM))-s); });
      return {q:Math.max(0,g.P*hh-d-w), f:"Perimeter "+n2(g.P)+" × "+n2(hh)+" m high − openings "+n2(d+w)+" m²"}; }
    case "perimeter": return {q:g.P, f:"Room perimeter "+n2(g.P)+" m"};
    case "skirting": { const dw=sumOp(g.fDoors,x=>num(x.widthM)); return {q:Math.max(0,g.P-dw), f:"Perimeter "+n2(g.P)+" − door widths "+n2(dw)}; }
    case "corners_h": return {q:g.corners*g.H, f:g.corners+" corners × height "+n2(g.H)};
    case "len": { const L=num(o.len,0); return {q:L, f:"Length "+n2(L)+" m"}; }
    case "len_h": { const L=num(o.len,0); const hh=(o.hh===""||o.hh==null)?(g?g.H:num(P.wallHeightDefault,2.8)):num(o.hh); return {q:L*hh, f:"Length "+n2(L)+" × height "+n2(hh)+" m"}; }
    case "doors_count": { const c=sumOp(g.doors,()=>1); return {q:c, f:c+" door(s) in this room"}; }
    case "doors_count_min1": { const c=Math.max(1,sumOp(g.doors,()=>1)); return {q:c, f:"One per door (min. 1)"}; }
    case "window_area": { const a=sumOp(g.wins,x=>num(x.widthM)*num(x.heightM)); return {q:a, f:"Window area "+n2(a)+" m²"}; }
    case "window_width": { const a=sumOp(g.wins,x=>num(x.widthM)); return {q:a, f:"Total window width"}; }
    case "door_arch": { const a=sumOp(g.doors,x=>2*num(x.heightM)+num(x.widthM))*2; return {q:a, f:"(2 × height + width) × 2 sides, per door"}; }
    case "opening_perimeter": { const a=sumOp(g.doors.concat(g.wins),x=>2*(num(x.widthM)+num(x.heightM))); return {q:a, f:"Perimeter of all doors and windows"}; }
    case "lintel": { const a=sumOp(g.doors.concat(g.wins),x=>num(x.widthM)+0.3); return {q:a, f:"Opening width + 0.3 m bearing"}; }
    case "per_area": { const per=Math.max(0.1,num(o.per,5)); const c=g.A>0?Math.max(1,Math.ceil(g.A/per)):0; return {q:c, f:"1 per "+n2(per)+" m² of "+n2(g.A)+" m² (rounded up)"}; }
    case "area_factor": { const fct=num(o.f,1); return {q:g.A*fct, f:n2(fct)+" m per m² × "+n2(g.A)+" m²"}; }
    case "count": { const c=num(o.count,1); return {q:c, f:"Fixed number"}; }
    case "level_area": { const a=ctx.levelArea||0; return {q:a, f:"Total room area covered "+n2(a)+" m²"}; }
    case "level_area_thk": { const a=ctx.levelArea||0, t=num(o.thk,200); return {q:a*t/1000, f:n2(a)+" m² × "+t+" mm thick"}; }
    default: return {q:null, f:"Entered manually"};
  }
}
function liCtx(li){ return li.roomId ? {room:R(li.roomId)} : {levelArea:levelArea(li),floorId:liFloorId(li),unitId:liUnitId(li)}; }
function liQty(li){
  if(li.qtyMode==="auto" && li.basis && li.basis!=="manual"){
    const ctx=liCtx(li); if(li.roomId && !ctx.room) return 0;
    const it=CAT_BY_ID[li.itemId]; const o=it?mergedOpts(it,li.opts):(li.opts||{});
    const r=computeBasis(li.basis,ctx,o); if(r.q!=null) return r2(r.q);
  }
  return num(li.quantity);
}
function liWastePct(li){ const it=CAT_BY_ID[li.itemId]; const o=it?mergedOpts(it,li.opts):(li.opts||{}); return Math.max(0,num(o.waste,0)); }
function liGross(li){ return liQty(li)*(1+liWastePct(li)/100); }
// material is bought on the gross quantity (net + wastage); labour is paid on the net quantity
function liMat(li){ return liGross(li)*liUC(li); }
function liLab(li){ return liQty(li)*liLR(li); }
function liWasteCost(li){ return liQty(li)*liWastePct(li)/100*liUC(li); }
function liAmount(li){ return liMat(li)+liLab(li); }
function liTotal(li){ return liAmount(li)*liMult(li); }
function liBreakdown(li, q){
  const it=CAT_BY_ID[li.itemId]; if(!it||!it.bd||!BD[it.bd]) return [];
  const o=mergedOpts(it,li.opts); const g=li.roomId&&R(li.roomId)?geo(R(li.roomId)):null;
  try{ return BD[it.bd](q==null?liGross(li):q, o, it.name, it.unit, g) || []; }catch(e){ return []; }
}
function optsDesc(it,o){
  if(!it) return "";
  const parts=[];
  if(o.grade) parts.push(o.grade);
  if(o.dia) parts.push("Ø"+o.dia+" mm");
  if(o.thk && it.basis!=="level_area_thk" && /mortar|selflevel|sandfill|gypplaster/.test(it.bd||"")) parts.push(o.thk+" mm thick");
  if(it.basis==="level_area_thk") parts.push(o.thk+" mm");
  if(o.coats && /paint|putty|liquidwp|epoxy/.test(it.bd||"")) parts.push(o.coats+" coat"+(o.coats>1?"s":""));
  if(o.ratio && it.bd==="mortar") parts.push("mix 1:"+o.ratio);
  if(it.basis==="wall_partial") parts.push("to "+o.h+" m height");
  if(o.tile && !/\d+x\d+ cm/.test(it.name)) parts.push(o.tile+" cm");
  return parts.join(", ");
}

/* ============================================================
   RENDER ROOT
   ============================================================ */
function render(){
  const main=document.getElementById("main");
  const tb=document.getElementById("tbActions"), crumb=document.getElementById("tbCrumb");
  const adminBtn = isOwnerUser && !sharedMode ? "<button class='btn ghost' data-act='admin'>Admin</button> " : "";
//@{full
  if(view==="sitemode"){
    crumb.textContent=P.name;
    tb.innerHTML="";
    main.innerHTML=renderSiteMode();
//@}
//@{full
  } else if(view==="admin"){
//@}
//@{boq
  if(view==="admin"){
//@}
    crumb.textContent="Admin";
    tb.innerHTML="<button class='btn ghost' data-act='home'>My projects</button>";
    main.innerHTML=renderAdmin();
  } else if(view==="dashboard"){
    crumb.textContent="My projects";
    tb.innerHTML=adminBtn+(baseCanWrite?"<button class='btn ghost' data-act='templates'>My templates</button> <button class='btn' data-act='newProject'>New project</button>":"");
    main.innerHTML=renderDashboard();
  } else {
    crumb.textContent=(sharedMode?"Shared · ":adminViewing?"@"+adminViewing.username+" · ":"")+P.name;
//@{full
    tb.innerHTML=(noAcc?"":"<button class='btn ghost' data-act='siteMode' title='Big-button mode for phones on site'>Site mode</button> "+(sharedMode||adminViewing?"":"<button class='btn ghost' data-act='share'>"+(P.shareKey||P.teamKey?"Shared ✓":"Share")+"</button> "))+"<button class='btn ghost' data-act='home'>"+(adminViewing?"Admin":"My projects")+"</button>";
//@}
//@{boq
    tb.innerHTML="<button class='btn ghost' data-act='home'>"+(adminViewing?"Admin":"My projects")+"</button>";
//@}
    main.innerHTML=renderProject();
    if(tab==="building" && tracer) mountTracer();
  }
  applyReadOnly();
  countUp();
}

/* ---------------- DASHBOARD ---------------- */
const SCOPES={room:"Single room",apartment:"Apartment",floor:"Floor",building:"Building"};
//@{full
const HOME_OWN="Your projects are private to you until you share one.";
//@}
//@{boq
const HOME_OWN="Your projects are private to you.";
//@}
function renderDashboard(){
  let s="<section class='intro hero'><div class='bp' aria-hidden='true'></div>"+(profile?"<p class='hello'>"+h(T("Welcome back"))+", "+h(profile.name.split(" ")[0])+"</p>":"")+"<h1>Bills of quantities</h1><p>Measure rooms from a CAD file, a plan image or typed dimensions, then price every finish, fixture and structural item down to the last bag of cement. "+HOME_OWN+"</p></section>";
  if(!baseCanWrite) s+="<div class='ro-note'>Your access to B.A.B.Y Engineering is view-only, so you can't create projects yet. Ask the app owner to give you Contributor access. Projects shared with you open from their link.</div>";
  if(!projects.length&&listOff) return s+"<div class='empty-card'><h3>No connection</h3><p>This could not be opened. Try again when the signal returns.</p><button class='btn' data-act='home'>Try again</button></div>";
  if(!projects.length){
    return s+"<div class='empty-card'><h3>No projects yet</h3><p>Start with a single room, a whole apartment, one floor or a full building.</p><button class='btn' data-act='newProject'>Create your first project</button></div>";
  }
  s+="<div class='proj-grid'>";
  projects.forEach(p=>{
//@{full
    if(p.kind==="siteref"){ s+="<article class='proj-card site-card' data-act='openProject' data-id='"+h(p.id)+"' tabindex='0'><div class='pc-top'><span class='btn-row'><span class='chip team'>Site</span><span class='chip'>"+h(T(ROLES[p.role]||p.role||""))+"</span></span><button class='icon-btn danger' title='Remove' data-act='deleteProject' data-id='"+h(p.id)+"'>×</button></div><h3>"+h(p.name||"—")+"</h3><div class='meta'>"+h(T("Daily reports, progress and tasks"))+"</div><div class='meta small'>Updated "+fmtDate(p.updatedAt)+"</div></article>"; return; }
//@}
//@{full
    const shut=p.off||p.noAcc||p.restoring, price=!shut&&homeSees(p,"price"), unread=shut||!homePerms(p);
//@}
//@{boq
    const shut=p.off||p.noAcc||p.restoring, price=!shut, unread=shut;
//@}
    const code=p.currency==="IQD"?"IQD":"USD"; const a=num(p.totalArea); CUR_CTX=projCurs(p);
    s+="<article class='proj-card' data-act='openProject' data-id='"+h(p.id)+"' tabindex='0'>"+
      "<div class='pc-top'><span class='btn-row'><span class='chip'>"+h(SCOPES[p.scope]||"Project")+"</span>"+(p.shareKey?"<span class='chip ok'>Shared</span>":"")+(p.kind==="teamref"?"<span class='chip team'>Team</span>":"")+(shut?"<span class='chip "+(p.restoring?"warn'>Restore not finished":p.off?"warn'>No connection":"bad'>No access")+"</span>":"")+"</span>"+
      (canWrite&&!shut?"<button class='icon-btn danger' title='Delete project' data-act='deleteProject' data-id='"+h(p.id)+"'>×</button>":"")+"</div>"+
      "<h3>"+h(p.name)+"</h3><div class='meta'>"+h([p.client,p.location].filter(Boolean).join(" · ")||"—")+"</div>"+
      (price||unread?(unread?"":"<div class='pc-cap'>"+h(T("Tender price"))+"</div>")+"<div class='pc-total num'>"+h(unread?"—":p.grandPair?fmtPair(p.grandPair):moneyIn(code,p.grandTotal||0))+"</div>":"")+
      "<div class='pc-stats'><span>"+fmt(a,1)+" m²</span><span>"+(p.roomCount||0)+" rooms</span>"+(price&&a>0&&p.grandTotal?"<span>"+h(p.grandPair?fmtPair(pMul(p.grandPair,1/a)):moneyIn(code,p.grandTotal/a))+"/m²</span>":"")+"</div>"+
      (num(p.progressPct)>0?"<div class='pc-prog'>"+bar(p.progressPct)+"<span class='num small'>"+fmt(p.progressPct,0)+"% "+h(T("done"))+"</span></div>":"")+
      "<div class='meta small'>Updated "+fmtDate(p.updatedAt)+"</div></article>"; CUR_CTX=null;
  });
  return s+"</div>";
}

/* ---------------- PROJECT ---------------- */
function renderProject(){
//@{full
  if(noAcc) return noAccHtml();
//@}
  const gt=items.reduce((s,li)=>s+liTotal(li),0);
  const area=rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0);
  const HS=pots(()=>{ const g=items.reduce((s,li)=>s+liTotal(li),0); return {gt:g, t:tenderOf(g).total, lab:items.reduce((s,li)=>s+liLab(li)*liMult(li),0), wst:items.reduce((s,li)=>s+liWasteCost(li)*liMult(li),0)}; });
//@{full
  let s=(adminViewing?"<div class='ro-note'><b>Admin view.</b> You are looking at @"+h(adminViewing.username)+"'s project, read-only.</div>":"")+(P.teamKey&&!adminViewing&&!sharedMode?"<div class='team-note'>Team project · "+h(meMem?jobLabel(meMem):T("Project manager"))+"</div>":"")+(sharedMode?"<div class='ro-note'><b>Shared with you.</b> You are seeing exactly what the owner shared, view only. It updates when they change the project.</div>":!canWrite&&!adminViewing&&![...myPerms].some(p=>/Edit$/.test(p)||p==="buy"||p==="team")?"<div class='ro-note'>View only.</div>":"")+"<section class='proj-head'>"+
//@}
//@{boq
  let s=(adminViewing?"<div class='ro-note'><b>Admin view.</b> You are looking at @"+h(adminViewing.username)+"'s project, read-only.</div>":"")+(sharedMode?"<div class='ro-note'><b>Shared with you.</b> You are seeing exactly what the owner shared, view only. It updates when they change the project.</div>":!canWrite&&!adminViewing?"<div class='ro-note'>View only.</div>":"")+"<section class='proj-head'>"+
//@}
    "<div class='ph-fields'>"+
      fld("Project","pName",P.name,"text","w-lg")+fld("Client","pClient",P.client||"","text")+fld("Location","pLoc",P.location||"","text")+
      "<label class='fld w-xs'><span>Main currency</span><select id='pCur' data-chg='projCurrency' class='notr'><option value='IQD'"+(curCode()==="IQD"?" selected":"")+">"+curOptLabel("IQD")+"</option><option value='USD'"+(curCode()==="USD"?" selected":"")+">"+curOptLabel("USD")+"</option></select></label>"+
      "<label class='fld w-sm'><span>"+h(T("Today's rate"))+": "+h(fxLabel())+"</span><input id='pFx' type='number' step='any' value='"+h(fxRate())+"' data-chg='projFx'></label>"+
      fld("Default wall height (m)","pWallH",P.wallHeightDefault||2.8,"number","w-sm")+
    "</div>"+
    "<div class='ph-kpis'>"+kpiCount("Tender price",pk(HS,"t"),"direct "+fmtPair(pk(HS,"gt")))+kpi("Built area",fmt(area,1)+" m²",(n=>n+(n===1?" room":" rooms"))(rooms.reduce((s,r)=>s+roomMult(r),0)))+kpi("Tender price / m²",area>0?fmtPair(pMul(pk(HS,"t"),1/area)):"—",area>0?"direct "+fmtPair(pMul(pk(HS,"gt"),1/area)):"")+kpi("Labour · Waste",fmtPair(pk(HS,"lab")),"waste "+fmtPair(pk(HS,"wst")))+"</div>"+
  "</section>";
//@{full
  s+="<nav class='tabs' role='tablist'>"+navTabs()+"</nav>";
//@}
//@{boq
  s+="<nav class='tabs' role='tablist'>"+[["building","Building & rooms"],["boq","Bill of quantities"],["purchase","Purchase list"],["versions","Versions & what-if"],["rates","Rate library"]].filter(t=>!sharedMode||["building","boq","purchase"].indexOf(t[0])>=0).map(t=>tabBtn(t[0],T(t[1]))).join("")+"</nav>";
//@}
  if(tab==="building") s+=renderBuilding();
  else if(tab==="boq") s+=renderBOQ();
  else if(tab==="purchase") s+=renderPurchase();
  else if(tab==="versions") s+=renderVersions();
//@{full
  else if(tab==="site") s+=renderSite();
  else if(tab==="schedule") s+=renderSchedule();
  else if(tab==="control") s+=renderSiteControl();
  else if(tab==="team") s+=renderTeamTab();
  else if(tab==="diary") s+=renderDiary();
  else if(tab==="cash") s+=renderCash();
  else if(tab==="docs") s+=renderDocs();
  else if(tab==="mreq") s+=renderMR();
//@}
  else s+=renderRates();
  return s;
}
function fld(label,id,val,type,cls){ return "<label class='fld "+(cls||"")+"'><span>"+label+"</span><input id='"+id+"' type='"+type+"' step='0.1' value='"+h(val)+"' data-chg='projField'></label>"; }
function kpiCount(l,v,sub){ const first=!P.__counted; P.__counted=true; const one=Math.abs(v.USD)<0.005?"IQD":Math.abs(v.IQD)<0.5?"USD":null; return "<div class='kpi hero-kpi'><span>"+l+"</span><b class='num'"+(first&&one?" data-count='"+v[one]+"' data-cc='"+one+"'":"")+">"+h(fmtPair(v))+"</b>"+(sub?"<em class='num'>"+h(sub)+"</em>":"")+"</div>"; }
function kpi(l,v,sub){ return "<div class='kpi'><span>"+l+"</span><b class='num'>"+h(v)+"</b>"+(sub?"<em class='num'>"+h(sub)+"</em>":"")+"</div>"; }
function tabBtn(k,l){ return "<button role='tab' class='tab"+(tab===k?" on":"")+"' data-act='tab' data-tab='"+k+"'>"+l+"</button>"; }

/* ============================================================
   BUILDING TAB  (tree + detail panel)
   ============================================================ */
function renderBuilding(){
  return "<div class='bld'><aside class='tree' aria-label='Building structure'>"+renderTree()+"</aside><section class='panel'>"+renderPanel()+"</section></div>";
}
function treeRow(type,id,label,meta,depth,extra){
  const on = sel.type===type && sel.id===id;
  return "<button class='tr d"+depth+(on?" on":"")+"' data-act='select' data-type='"+type+"' data-id='"+h(id||"")+"'><span class='tr-k'>"+(extra||"")+"</span><span class='tr-l'>"+h(label)+"</span><span class='tr-m num'>"+h(meta)+"</span></button>";
}
function renderTree(){
  let s=treeRow("project",null,P.name,"",0,"<i class='k k-p'>PRJ</i>");
  floors.forEach(f=>{
    const fa=rooms.filter(r=>r.floorId===f.id).reduce((a,r)=>a+num(r.floorAreaM2)*(r.unitId?rep(U(r.unitId)):1),0);
    s+=treeRow("floor",f.id,f.name,(rep(f)>1?"×"+rep(f)+" · ":"")+fmt(fa,1)+" m²",1,"<i class='k k-f'>FL</i>");
    units.filter(u=>u.floorId===f.id).forEach(u=>{
      const ua=rooms.filter(r=>r.unitId===u.id).reduce((a,r)=>a+num(r.floorAreaM2),0);
      s+=treeRow("unit",u.id,u.name,(rep(u)>1?"×"+rep(u)+" · ":"")+fmt(ua,1)+" m²",2,"<i class='k k-u'>APT</i>");
      rooms.filter(r=>r.unitId===u.id).forEach(r=>{ s+=treeRow("room",r.id,r.name,fmt(r.floorAreaM2,1)+" m²",3,""); });
    });
    rooms.filter(r=>r.floorId===f.id && !r.unitId).forEach(r=>{ s+=treeRow("room",r.id,r.name,fmt(r.floorAreaM2,1)+" m²",2,""); });
  });
  s+="<div class='tree-actions'><button class='btn small ghost' data-act='addFloor'>+ Floor</button></div>";
  return s;
}
function renderPanel(){
  if(sel.type==="room" && R(sel.id)) return panelRoom(R(sel.id));
  if(sel.type==="unit" && U(sel.id)) return panelUnit(U(sel.id));
  if(sel.type==="floor" && F(sel.id)) return panelFloor(F(sel.id));
  return panelProject();
}
function importBar(floorId, unitId){
  const tgt = (tracerTarget && tracerTarget.floorId===floorId && (tracerTarget.unitId||null)===(unitId||null));
  return "<div class='card'><div class='card-h'><h3>Add rooms</h3><span class='muted small'>Into "+h([F(floorId)&&F(floorId).name, unitId&&U(unitId)&&U(unitId).name].filter(Boolean).join(" › "))+"</span></div>"+
    "<div class='btn-row'>"+
      "<button class='btn' data-act='addRoom' data-floor='"+h(floorId)+"' data-unit='"+h(unitId||"")+"'>+ Room by dimensions</button>"+
      "<label class='btn ghost'>Upload CAD (DXF / DWG)<input type='file' accept='.dxf,.dwg' hidden data-chg='dxf' data-floor='"+h(floorId)+"' data-unit='"+h(unitId||"")+"'></label>"+
      "<label class='btn ghost'>Upload plan image or PDF<input type='file' accept='image/*,.pdf,application/pdf' hidden data-chg='img' data-floor='"+h(floorId)+"' data-unit='"+h(unitId||"")+"'></label>"+
    "</div>"+
    "<p class='hint'>"+(sampleImages?"CAD: closed polylines become rooms and the text inside each one becomes its name. Image or PDF: Claude reads the written dimensions, or you set the scale and trace corners.":"CAD: closed polylines become rooms and the text inside each one becomes its name. Image or PDF: set the scale, then trace the corners of each room.")+"</p>"+
    (tgt && (tracer||aiReview) ? "<div id='tracerHost'></div>" : "")+
  "</div>";
}
function generalItemsCard(level, floorId, unitId){
  const list=items.filter(li=>!li.roomId && (level==="project"?(!li.floorId&&!li.unitId):level==="floor"?(li.floorId===floorId&&!li.unitId):(li.unitId===unitId)));
  let s="<div class='card'><div class='card-h'><h3>"+(level==="project"?"Building-wide items":level==="floor"?"Floor items":"Apartment items")+"</h3>"+
    "<div class='btn-row'><button class='btn small' data-act='addGeneral' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>+ Structure, roof, MEP or site item</button>"+
    "<button class='btn small ghost' data-act='bulkMaterial' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>+ Finish to many rooms</button>"+
    "<button class='btn small ghost' data-act='rebar' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>Rebar calculator</button><button class='btn small ghost' data-act='plumb' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>"+h(T("Water & pipes calculator"))+"</button><button class='btn small ghost' data-act='elec' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>"+h(T("Electrical calculator"))+"</button></div></div>";
  s+= list.length ? itemsTable(list,false) : "<p class='hint'>"+(level==="project"?"Excavation, foundations, lifts, external works and anything that belongs to the whole building.":level==="floor"?"Slab concrete, formwork, rebar, block walls by length, floor networks.":"Apartment distribution board, internal walls by length, and similar.")+"</p>";
  return s+"</div>";
}
function panelProject(){
  let s="<div class='card'><div class='card-h'><h3>Floors</h3><button class='btn small' data-act='addFloor'>+ Add floor</button></div>";
  if(!floors.length) s+="<p class='hint'>Add a floor to start.</p>";
  else{
    s+="<div class='tbl-wrap'><table><thead><tr><th>Floor</th><th class='r'>Repeat</th><th class='r'>Apartments</th><th class='r'>Rooms</th><th class='r'>Area (one)</th><th class='r'>Cost</th></tr></thead><tbody>";
    floors.forEach(f=>{
      const fr=rooms.filter(r=>r.floorId===f.id);
      const fa=fr.reduce((a,r)=>a+num(r.floorAreaM2)*(r.unitId?rep(U(r.unitId)):1),0);
      const fc=pots(()=>items.filter(li=>liFloorId(li)===f.id).reduce((a,li)=>a+liTotal(li),0));
      s+="<tr class='click' data-act='select' data-type='floor' data-id='"+h(f.id)+"'><td><b>"+h(f.name)+"</b></td><td class='r num'>×"+rep(f)+"</td><td class='r num'>"+units.filter(u=>u.floorId===f.id).length+"</td><td class='r num'>"+fr.length+"</td><td class='r num'>"+fmt(fa,2)+" m²</td><td class='r num'>"+fmtPair(fc)+"</td></tr>";
    });
    s+="</tbody></table></div>";
  }
  s+="</div>";
  if(canWrite) s+="<div class='btn-row tpl-row'><button class='btn small ghost' data-act='saveTplProj'>Save project as template</button></div>";
  return s+generalItemsCard("project")+activityCard();
}
function panelFloor(f){
  let s="<div class='card'><div class='card-h'><div class='title-edit'><span class='k k-f'>FL</span><input class='h-input' value='"+h(f.name)+"' data-chg='floorName' data-id='"+h(f.id)+"' aria-label='Floor name'></div>"+
    "<div class='btn-row'><button class='btn small ghost' data-act='dupFloor' data-id='"+h(f.id)+"'>Duplicate floor</button><button class='btn small danger-ghost' data-act='delFloor' data-id='"+h(f.id)+"'>Delete</button></div></div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>Identical floors (repeat)</span><input type='number' min='1' step='1' value='"+rep(f)+"' data-chg='floorRepeat' data-id='"+h(f.id)+"'></label>"+
    "<p class='hint grow'>A typical floor that occurs 6 times? Set repeat to 6 and every quantity on this floor is multiplied by 6.</p></div></div>";
  const us=units.filter(u=>u.floorId===f.id);
  s+="<div class='card'><div class='card-h'><h3>Apartments ("+us.length+")</h3><div class='btn-row'><button class='btn small ghost' data-act='addUnitTpl' data-floor='"+h(f.id)+"'>+ From template</button><button class='btn small' data-act='addUnit' data-floor='"+h(f.id)+"'>+ Apartment</button></div></div>";
  if(us.length){
    s+="<div class='unit-grid'>";
    us.forEach(u=>{ const ur=rooms.filter(r=>r.unitId===u.id); const ua=ur.reduce((a,r)=>a+num(r.floorAreaM2),0); const uc=pots(()=>items.filter(li=>liUnitId(li)===u.id).reduce((a,li)=>a+liAmount(li),0));
      s+="<button class='unit-card' data-act='select' data-type='unit' data-id='"+h(u.id)+"'><b>"+h(u.name)+"</b><span class='muted small'>"+h(u.utype||"")+(rep(u)>1?" · ×"+rep(u):"")+"</span><span class='num'>"+ur.length+" rooms · "+fmt(ua,1)+" m²</span><span class='num strong'>"+fmtPair(uc)+" each</span></button>"; });
    s+="</div>";
  } else s+="<p class='hint'>No apartments. Rooms can also sit directly on the floor (corridors, lobby, shops).</p>";
  s+="</div>";
  const common=rooms.filter(r=>r.floorId===f.id && !r.unitId);
  s+="<div class='card'><div class='card-h'><h3>Common areas on this floor ("+common.length+")</h3></div>"+roomList(common)+"</div>";
  s+=importBar(f.id,null);
  return s+generalItemsCard("floor",f.id);
}
function panelUnit(u){
  const f=F(u.floorId);
  let s="<div class='card'><div class='card-h'><div class='title-edit'><span class='k k-u'>APT</span><input class='h-input' value='"+h(u.name)+"' data-chg='unitName' data-id='"+h(u.id)+"' aria-label='Apartment name'></div>"+
    "<div class='btn-row'><button class='btn small ghost' data-act='saveTplUnit' data-id='"+h(u.id)+"'>Save as template</button><button class='btn small ghost' data-act='dupUnit' data-id='"+h(u.id)+"'>Duplicate apartment</button><button class='btn small danger-ghost' data-act='delUnit' data-id='"+h(u.id)+"'>Delete</button></div></div>"+
    "<div class='row-fields'><label class='fld'><span>Type</span><input value='"+h(u.utype||"")+"' placeholder='e.g. 2-bedroom, Type A' data-chg='unitType' data-id='"+h(u.id)+"'></label>"+
    "<label class='fld w-sm'><span>Identical apartments on this floor</span><input type='number' min='1' step='1' value='"+rep(u)+"' data-chg='unitRepeat' data-id='"+h(u.id)+"'></label>"+
    "<p class='hint grow'>On "+h(f?f.name:"")+(f&&rep(f)>1?" (×"+rep(f)+")":"")+". Total instances: "+(rep(u)*(f?rep(f):1))+"</p></div></div>";
  const ur=rooms.filter(r=>r.unitId===u.id);
  s+="<div class='card'><div class='card-h'><h3>Rooms ("+ur.length+")</h3></div>"+roomList(ur)+"</div>";
  s+=importBar(u.floorId,u.id);
  return s+generalItemsCard("unit",u.floorId,u.id);
}
function roomList(list){
  if(!list.length) return "<p class='hint'>No rooms yet. Use “Add rooms” below.</p>";
  let s="<div class='tbl-wrap'><table><thead><tr><th>Room</th><th>Type</th><th class='r'>Floor m²</th><th class='r'>Perimeter m</th><th class='r'>Wall net m²</th><th class='r'>Items</th><th class='r'>Cost</th></tr></thead><tbody>";
  list.forEach(r=>{ const its=items.filter(li=>li.roomId===r.id); const w=computeBasis("wall_net",{room:r},{}).q;
    s+="<tr class='click' data-act='select' data-type='room' data-id='"+h(r.id)+"'><td><b>"+h(r.name)+"</b></td><td>"+h((ROOM_TYPES[r.type]||ROOM_TYPES.other).label)+(canWrite&&typeHint(r)?" <button class='chip-btn chk-t' data-act='typeCheck' data-id='"+h(r.id)+"'>Check type</button>":"")+"</td><td class='r num'>"+fmt(r.floorAreaM2,2)+"</td><td class='r num'>"+fmt(r.wallPerimeterM,2)+"</td><td class='r num'>"+fmt(w,2)+"</td><td class='r num'>"+its.length+"</td><td class='r num'>"+M(()=>its.reduce((a,li)=>a+liAmount(li),0))+"</td></tr>"; });
  return s+"</tbody></table></div>";
}
function panelRoom(r){
  const g=geo(r); const f=F(r.floorId), u=r.unitId?U(r.unitId):null;
  const wn=computeBasis("wall_net",{room:r},{}).q;
  const typeOpts=Object.keys(ROOM_TYPES).map(k=>"<option value='"+k+"'"+(r.type===k?" selected":"")+">"+ROOM_TYPES[k].label+"</option>").join("");
  const rect = r.shape==="rect";
  let s="<div class='card'><div class='card-h'><div class='title-edit'><input class='h-input' value='"+h(r.name)+"' data-chg='roomField' data-field='name' data-id='"+h(r.id)+"' aria-label='Room name'></div>"+
    "<div class='btn-row'><button class='btn small ghost' data-act='dupRoom' data-id='"+h(r.id)+"'>Duplicate</button><button class='btn small danger-ghost' data-act='delRoom' data-id='"+h(r.id)+"'>Delete</button></div></div>"+
    "<p class='muted small crumbline'>"+h([f&&f.name,u&&u.name].filter(Boolean).join(" › "))+(roomMult(r)>1?" · counted ×"+roomMult(r):"")+" · source: "+h(r.source||"manual")+"</p>"+
    "<div class='row-fields'>"+
      "<label class='fld'><span>Room type</span><select data-chg='roomField' data-field='type' data-id='"+h(r.id)+"'>"+typeOpts+"</select></label>"+
      (rect ? "<label class='fld w-sm'><span>Length (m)</span><input type='number' step='0.01' value='"+h(r.lengthM||"")+"' data-chg='roomDim' data-field='lengthM' data-id='"+h(r.id)+"'></label>"+
              "<label class='fld w-sm'><span>Width (m)</span><input type='number' step='0.01' value='"+h(r.widthM||"")+"' data-chg='roomDim' data-field='widthM' data-id='"+h(r.id)+"'></label>"
            : "<label class='fld w-sm'><span>Floor area (m²)</span><input type='number' step='0.01' value='"+h(r2(r.floorAreaM2))+"' data-chg='roomDim' data-field='floorAreaM2' data-id='"+h(r.id)+"'></label>"+
              "<label class='fld w-sm'><span>Perimeter (m)</span><input type='number' step='0.01' value='"+h(r2(r.wallPerimeterM))+"' data-chg='roomDim' data-field='wallPerimeterM' data-id='"+h(r.id)+"'></label>")+
      "<label class='fld w-sm'><span>Wall height (m)</span><input type='number' step='0.05' value='"+h(g.H)+"' data-chg='roomDim' data-field='wallHeightM' data-id='"+h(r.id)+"'></label>"+
    "</div>"+
    "<div class='geo-strip'><div><span>Floor</span><b class='num'>"+fmt(g.A,2)+" m²</b></div><div><span>Ceiling</span><b class='num'>"+fmt(g.A,2)+" m²</b></div><div><span>Walls (net)</span><b class='num'>"+fmt(wn,2)+" m²</b></div><div><span>Perimeter</span><b class='num'>"+fmt(g.P,2)+" m</b></div><div><span>Volume</span><b class='num'>"+fmt(g.A*g.H,2)+" m³</b></div></div>"+
    "<div class='openings'><span class='lbl'>Doors & windows</span>"+
      (r.openings||[]).map((o,i)=>"<span class='op-chip'>"+(parseInt(o.count,10)||1)+"× "+(o.kind==="door"?"Door":"Window")+" "+fmt(o.widthM,2)+" × "+fmt(o.heightM,2)+" m<button aria-label='Remove' data-act='rmOpening' data-id='"+h(r.id)+"' data-i='"+i+"'>×</button></span>").join("")+
      "<button class='btn small ghost' data-act='addOpening' data-id='"+h(r.id)+"'>+ Door / window</button></div>"+
  "</div>";
  const its=items.filter(li=>li.roomId===r.id);
  s+="<div class='card'><div class='card-h'><h3>Materials <span class='muted'>· "+M(()=>its.reduce((a,li)=>a+liAmount(li),0))+"</span></h3>"+
    "<div class='btn-row'><button class='btn small' data-act='addMaterial' data-id='"+h(r.id)+"'>+ Add material</button>"+
    ((ROOM_TYPES[r.type]||{}).tpl&&(ROOM_TYPES[r.type].tpl.length)?"<button class='btn small ghost' data-act='applyTemplate' data-id='"+h(r.id)+"'>Fill typical "+h(ROOM_TYPES[r.type].label.toLowerCase())+" items</button>":"")+
    "</div></div>";
  if(!its.length) s+="<p class='hint'>Pick a surface (floor, walls, ceiling…) and only the materials that belong to it are offered. Quantities are measured from the room and update when you change its size.</p>";
  else{
    ROOM_SURFACES.concat(["other"]).forEach(sf=>{
      const grp=its.filter(li=>(li.surface||"other")===sf || (sf==="other" && !SURF[li.surface]));
      if(!grp.length) return;
      s+="<div class='surf-h'><span>"+h((SURF[sf]||{label:"Other"}).label)+"</span><span class='num'>"+M(()=>grp.reduce((a,li)=>a+liAmount(li),0))+"</span></div>"+itemsTable(grp,true);
    });
  }
  return s+"</div>";
}
function itemsTable(list, inRoom){
  let s="<div class='tbl-wrap'><table class='items'><thead><tr><th>Item</th><th class='r'>Net qty</th><th class='r'>Waste</th><th>Unit</th><th class='r'>Material</th><th class='r'>Labour</th><th class='r'>Amount</th><th></th></tr></thead><tbody>";
  list.forEach(li=>{
    const it=CAT_BY_ID[li.itemId]; const o=it?mergedOpts(it,li.opts):{};
    const q=liQty(li); const wp=liWastePct(li); const bd=concFill(liBreakdown(li,liGross(li)),concWay(),concK);
    const desc=optsDesc(it,o);
    const m=liMult(li);
    s+="<tr><td><div class='it-name'>"+h(li.item)+(li.qtyMode==="auto"?"<span class='auto' title='Measured automatically'>AUTO</span>":"")+"</div>"+
      (desc?"<div class='muted small'>"+h(desc)+"</div>":"")+
      (bd.length?"<div class='bd'>"+bd.slice(0,4).map(b=>"<span>"+qtyOut(b[2],b[1])+" "+h(b[1])+" "+h(T(b[0]))+"</span>").join("")+(bd.length>4?"<span>+"+(bd.length-4)+" more</span>":"")+"</div>":"")+
      (li.details?"<div class='muted small'>"+h(li.details)+"</div>":"")+
      "</td><td class='r num'>"+fmt(q,2)+(!inRoom&&m>1?"<div class='muted small'>×"+m+"</div>":"")+"</td><td class='r num'>"+(wp?fmt(wp,1)+"%<div class='muted small'>+"+fmt(q*wp/100,2)+"</div>":"—")+"</td><td>"+h(li.unit)+"</td><td class='r num'>"+nat(li.unitCost,liCur(li))+"</td><td class='r num'>"+nat(li.labourRate,liLabCur(li))+"</td><td class='r num strong'>"+cellM(()=>liAmount(li))+"</td>"+
      "<td class='acts'><button class='icon-btn' title='Edit' data-act='editItem' data-id='"+h(li.id)+"'>✎</button><button class='icon-btn danger' title='Delete' data-act='delItem' data-id='"+h(li.id)+"'>×</button></td></tr>";
  });
  return s+"</tbody></table></div>";
}

/* ============================================================
   BOQ TAB
   ============================================================ */
function scopeOptions(val){
  let s="<option value='all'"+(val==="all"?" selected":"")+">Whole project</option>";
  floors.forEach(f=>{ s+="<option value='f:"+h(f.id)+"'"+(val==="f:"+f.id?" selected":"")+">"+h(f.name)+"</option>";
    units.filter(u=>u.floorId===f.id).forEach(u=>{ s+="<option value='u:"+h(u.id)+"'"+(val==="u:"+u.id?" selected":"")+">— "+h(u.name)+"</option>"; }); });
  return s;
}
function scopedItems(){
  if(boqScope.startsWith("f:")){ const id=boqScope.slice(2); return items.filter(li=>liFloorId(li)===id); }
  if(boqScope.startsWith("u:")){ const id=boqScope.slice(2); return items.filter(li=>liUnitId(li)===id); }
  return items.slice();
}
function boqRows(list){
  return list.map(li=>{ const it=CAT_BY_ID[li.itemId]; const o=it?mergedOpts(it,li.opts):{}; const q=liQty(li), m=liMult(li);
    const wp=liWastePct(li);
    return {li, it, trade:li.category||(it&&it.trade)||"Other", surface:li.surface, desc:li.item+(optsDesc(it,o)?" — "+optsDesc(it,o):""), unit:li.unit, q, m, wp,
      tq:q*m, wq:q*m*wp/100, gq:q*m*(1+wp/100), rate:liUC(li), lab:liLR(li), rateN:num(li.unitCost), rc:liCur(li), labN:num(li.labourRate), lc:liLabCur(li), amtP:pots(()=>liAmount(li)*m), wP:pots(()=>liWasteCost(li)*m),
      mat:liMat(li)*m, labAmt:liLab(li)*m, wcost:liWasteCost(li)*m, amt:liAmount(li)*m, loc:locLabel(li)}; });
}
const PHASE_ORDER=["site","structure","masonry","roof","floor","wall","ceiling","openings","facade","mep","services","joinery","external","prelims","other"];
function aggregateByTrade(rows){
  const map=new Map();
  rows.forEach(x=>{ const k=x.trade+"|"+x.desc+"|"+x.unit+"|"+x.rateN+x.rc+"|"+x.labN+x.lc+"|"+x.wp; const e=map.get(k)||{trade:x.trade,surface:x.surface,desc:x.desc,unit:x.unit,rate:x.rate,lab:x.lab,rateN:x.rateN,rc:x.rc,labN:x.labN,lc:x.lc,wp:x.wp,tq:0,wq:0,gq:0,mat:0,labAmt:0,wcost:0,amt:0,amtP:pZ(),wP:pZ(),ids:[]}; if(x.li) e.ids.push(x.li.id);
    ["tq","wq","gq","mat","labAmt","wcost","amt"].forEach(f=>e[f]+=x[f]); if(x.amtP){ e.amtP=pAdd(e.amtP,x.amtP); e.wP=pAdd(e.wP,x.wP); } map.set(k,e); });
  const trades=new Map();
  [...map.values()].forEach(e=>{ if(!trades.has(e.trade)) trades.set(e.trade,{trade:e.trade,surface:e.surface,lines:[],amt:0,mat:0,labAmt:0,wcost:0,amtP:pZ(),wP:pZ()}); const t=trades.get(e.trade); t.lines.push(e); t.amt+=e.amt; t.mat+=e.mat; t.labAmt+=e.labAmt; t.wcost+=e.wcost; t.amtP=pAdd(t.amtP,e.amtP); t.wP=pAdd(t.wP,e.wP); });
  return [...trades.values()].sort((a,b)=>PHASE_ORDER.indexOf(a.surface)-PHASE_ORDER.indexOf(b.surface));
}
function renderBOQ(){
  const rows=boqRows(scopedItems());
  const total=rows.reduce((a,x)=>a+x.amt,0);
  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label>"+
    "<label class='fld'><span>Group by</span><select data-chg='boqGroup'><option value='trade'"+(boqGroup==="trade"?" selected":"")+">Trade (bill format)</option><option value='location'"+(boqGroup==="location"?" selected":"")+">Location (floor › apartment › room)</option></select></label>"+
//@{full
    "<div class='grow'></div>"+(canWrite&&sampleCap?"<button class='btn ai-btn' data-act='aiCheck'>✦ Check with AI</button>":"")+(canWrite?"<label class='btn ghost'>Import Excel BOQ<input type='file' accept='.xlsx,.xls,.csv' hidden data-chg='xlsImport'></label><button class='btn ghost' data-act='adjustRates'>Update prices %</button>":"")+(canWrite&&isPriceRole()?"<button class='btn ghost wa-b' data-act='waBoq'>"+ICO.wa+"WhatsApp</button>":"")+(canExport?"<button class='btn ghost' data-act='tender'>Tender document</button>":"")+exportBtn()+"</div>";
//@}
//@{boq
    "<div class='grow'></div>"+(canWrite&&sampleCap?"<button class='btn ai-btn' data-act='aiCheck'>✦ Check with AI</button>":"")+(canWrite?"<label class='btn ghost'>Import Excel BOQ<input type='file' accept='.xlsx,.xls,.csv' hidden data-chg='xlsImport'></label><button class='btn ghost' data-act='adjustRates'>Update prices %</button>":"")+(canWrite?"<button class='btn ghost wa-b' data-act='waBoq'>"+ICO.wa+"WhatsApp</button>":"")+(canExport?"<button class='btn ghost' data-act='tender'>Tender document</button>":"")+exportBtn()+"</div>";
//@}
  s+=aiCheckCard();
  if(!rows.length) return s+"<div class='empty-card'><h3>Nothing priced yet</h3><p>Add rooms and materials in “Building & rooms”. The bill builds itself here.</p></div>";
  if(boqGroup==="trade"){
    const trades=aggregateByTrade(rows);
    const BS=pots(()=>{ const r=boqRows(scopedItems()); return {tw:r.reduce((a,x)=>a+x.wcost,0), tl:r.reduce((a,x)=>a+x.labAmt,0), tm:r.reduce((a,x)=>a+x.mat,0), total:r.reduce((a,x)=>a+x.amt,0)}; });
    s+="<div class='sum-strip'><div><span>Materials</span><b class='num'>"+fmtPair(pk(BS,"tm"))+"</b></div><div><span>of which wastage</span><b class='num warn-t'>"+fmtPair(pk(BS,"tw"))+"</b></div><div><span>Labour</span><b class='num'>"+fmtPair(pk(BS,"tl"))+"</b></div><div><span>Grand total</span><b class='num'>"+fmtPair(pk(BS,"total"))+"</b></div></div>";
    s+=renderMarkups(pk(BS,"total"));
    s+="<div class='card'><div class='tbl-wrap'><table class='bill'><thead><tr><th class='w-no'>#</th><th>Description</th><th>Unit</th><th class='r'>Net qty</th><th class='r'>Waste %</th><th class='r'>Waste qty</th><th class='r'>Total qty</th><th class='r'>Material rate</th><th class='r'>Labour rate</th><th class='r'>Amount</th></tr></thead><tbody>";
    trades.forEach((t,ti)=>{
      s+="<tr class='bill-h'><td>"+(ti+1)+"</td><td colspan='8'>"+h(t.trade)+(!pZero(t.wP)?" <span class='w-note'>waste "+h(fmtPair(t.wP))+"</span>":"")+"</td><td class='r num'>"+cellPair(t.amtP)+"</td></tr>";
      t.lines.forEach((e,i)=>{ s+="<tr><td class='muted num'>"+(ti+1)+"."+(i+1)+"</td><td>"+h(e.desc)+"</td><td>"+h(e.unit)+"</td><td class='r num'>"+fmt(e.tq,2)+"</td><td class='r num'>"+(e.wp?fmt(e.wp,1)+"%":"—")+"</td><td class='r num warn-t'>"+(e.wq?fmt(e.wq,2):"—")+"</td><td class='r num strong'>"+fmt(e.gq,2)+"</td><td class='r num'>"+nat(e.rateN,e.rc)+"</td><td class='r num'>"+nat(e.labN,e.lc)+"</td><td class='r num'>"+cellPair(e.amtP)+"</td></tr>"; });
    });
    s+="</tbody><tfoot><tr><td></td><td colspan='8'>Grand total</td><td class='r num'>"+cellPair(pk(BS,"total"))+"</td></tr></tfoot></table></div></div>";
    // summary bars
    s+="<div class='card'><div class='card-h'><h3>Cost by trade</h3><span class='legend'><i class='lg-m'></i>Material <i class='lg-w'></i>Wastage <i class='lg-l'></i>Labour</span></div><div class='bars'>";
    const mx=Math.max(1,...trades.map(t=>t.amt));
    trades.slice().sort((a,b)=>b.amt-a.amt).forEach(t=>{ const pct=total>0?t.amt/total*100:0; const sc=v=>(v/mx*100).toFixed(2)+"%";
      s+="<div class='bar-row'><span class='bar-l'>"+h(t.trade)+"</span><span class='bar-t'><i class='b-m' style='width:"+sc(t.mat-t.wcost)+"'></i><i class='b-w' style='width:"+sc(t.wcost)+"'></i><i class='b-l' style='width:"+sc(t.labAmt)+"'></i></span><span class='bar-v num'>"+fmt(pct,1)+"%</span></div>"; });
    s+="</div></div>";
  } else {
    s+="<div class='card'><div class='tbl-wrap'><table><thead><tr><th>Location</th><th>Surface</th><th>Item</th><th>Unit</th><th class='r'>Net qty</th><th class='r'>×</th><th class='r'>Waste qty</th><th class='r'>Total qty</th><th class='r'>Material</th><th class='r'>Labour</th><th class='r'>Amount</th></tr></thead><tbody>";
    rows.sort((a,b)=>a.loc.localeCompare(b.loc)).forEach(x=>{ s+="<tr><td>"+h(x.loc)+"</td><td>"+h((SURF[x.surface]||{label:"Other"}).label)+"</td><td>"+h(x.desc)+"</td><td>"+h(x.unit)+"</td><td class='r num'>"+fmt(x.q,2)+"</td><td class='r num'>"+x.m+"</td><td class='r num warn-t'>"+(x.wq?fmt(x.wq,2):"—")+"</td><td class='r num'>"+fmt(x.gq,2)+"</td><td class='r num'>"+nat(x.rateN,x.rc)+"</td><td class='r num'>"+nat(x.labN,x.lc)+"</td><td class='r num'>"+cellPair(x.amtP)+"</td></tr>"; });
    s+="</tbody><tfoot><tr><td colspan='10'>Grand total</td><td class='r num'>"+M(()=>boqRows(scopedItems()).reduce((a,x)=>a+x.amt,0))+"</td></tr></tfoot></table></div></div>";
  }
  return s;
}

/* ---------------- CONCRETE: ONE VOLUME, READY-MIX OR MIXED ON SITE (rules in rules_core.js) ---------------- */
const concK=g=>({bag:C("bag_kg"),kg:C("c_"+g)||350,sand:C("conc_sand"),gravel:C("conc_gravel")});
const concWayName=w=>T(w==="ready"?"Ready-mix":"Mixed on site");
//@{full
const concWk=()=>{ if(!wk.cc||wk.cc.d!==wk.data) wk.cc=Object.assign({d:wk.data},concCopy(wk.data,concK)); return wk.cc; };   // the site app reads the volumes from its price-free copy
const concSite=()=>view==="worker"&&!!wk;
function concWay(){ const w=concSite()?concWk().way:P&&P.concMix; return w==="ready"||w==="site"?w:""; }
const concCan=()=>!concSite()&&baseCanWrite&&!sharedMode&&!adminViewing&&hasPerm("boqEdit");
//@}
//@{boq
function concWay(){ const w=P&&P.concMix; return w==="ready"||w==="site"?w:""; }
const concCan=()=>canWrite&&!sharedMode;
//@}
// every concrete item with its volume (with waste; mult = all copies of a repeated floor or apartment), shared out over what was asked for and what was not
let concMemo=null;
function concParts(mult){ if(!concMemo){ concMemo={}; Promise.resolve().then(()=>{ concMemo=null; }); } const key=mult?1:0; if(concMemo[key]) return concMemo[key]; let rows=[], out;
//@{full
  if(concSite()) rows=concWk().rows.map(r=>mult?Object.assign({},r,{vol:r.vol*repAt(r.loc,wk.S)}):r); else
//@}
  items.forEach(li=>{ const m=mult?liMult(li):1; liBreakdown(li,liGross(li)).forEach(b=>{ const g=concOpen(b[0]); if(g!=null&&b[2]>0) rows.push({loc:"",trade:li.category||"Other",g,vol:b[2]*m,li}); }); });
//@{full
  if(!concSite()) rows.forEach(r=>{ r.loc=liLoc(r.li); });
  const C=repCopies(); out=concShare(rows,sharedMode?[]:concAsks(concSite()?wk.store:storeMoves,concSite()?concWk().k:concK).map(a=>Object.assign(a,{locs:standsFor(a.loc,a.at,C)})),(rl,sub)=>inSub(rl,sub,concSite()?wk.S:undefined));
//@}
//@{boq
  out=concShare(rows,[],()=>false);
//@}
  return concMemo[key]=out; }
// the two buttons; on = the pressed one ("" = none)
const concBtns=(on,label)=>"<div class='cc-b' role='radiogroup' aria-label='"+h(label||T("Ready-mix or mixed on site?"))+"'>"+["ready","site"].map(w=>"<button type='button' role='radio' aria-checked='"+(on===w)+"' data-act='concMix' data-way='"+w+"'>"+(on===w?"<span aria-hidden='true'>✓</span> ":"")+h(concWayName(w))+"</button>").join("")+"</div>";
// where the open line stands and something would be bought, recorded or priced: the choice, or who has to make it
const concAsk=()=>concCan()?concBtns(""):"<span class='muted small'>"+h(T("The office has not chosen yet: ready-mix or mixed on site."))+"</span>";
//@{full
const CONC_USE="Used for the order list and the store. The engineer still chooses for each job.";
//@}
//@{boq
const CONC_USE="Used for the order list.";
//@}
function concCard(){ if(!concParts(true).length) return ""; const w=concWay();
  return "<div class='card cc-card'><div class='cc-h'><b>"+h(T("Concrete comes as"))+(concCan()?"":w?": "+h(concWayName(w)):"")+"</b>"+(concCan()?concBtns(w,T("Concrete comes as")):w?"":concAsk())+"</div><p class='hint'>"+h(T(CONC_USE))+"</p></div>"; }
// under a list of materials to buy, hand out or price: the volume that is not in the list yet
function concNote(mult){ if(concWay()) return ""; const by=new Map(); concParts(mult!==false).forEach(r=>{ const v=r.left+r.both; if(v>1e-9) by.set(r.g,(by.get(r.g)||0)+v); }); if(!by.size) return "";
  return "<div class='cc cc-note'>"+[...by].map(([g,v])=>"<b>"+h(T("Concrete {0} · {1} m³ · ready-mix or mixed on site?").replace("{0}",g).replace("{1}",fmt(v,2)).replace(/  +/g," "))+"</b>").join("")+concAsk()+"</div>"; }
async function concSet(w){ if(!concCan()||concWay()===w) return; await touch({concMix:w,concChk:322}); concMemo=null; P.concMix=w; P.concChk=322; [...rfqSel].forEach(k=>{ const m=k.slice(0,k.lastIndexOf("|")); if(concOf(m)||concOpen(m)!=null||CONC_AGG.includes(m)) rfqSel.delete(k); });
  logAct(w==="ready"?"Concrete: ready-mix":"Concrete: mixed on site",""); render(); }
// the same inside a window: after the choice the list of materials is written again and the concrete in it picked
function concInForm(box,sel,opts){ const n=concNote(); if(!n) return; const w=document.createElement("div"); w.innerHTML=n; sel.closest(".fld").after(w); w.querySelectorAll("[data-way]").forEach(b=>b.onclick=()=>guard(async()=>{ const had=new Set([...sel.options].map(o=>o.value)); await concSet(b.dataset.way); w.remove(); if(!opts) return;
    sel.innerHTML=opts(); const neu=[...sel.options].find(o=>!had.has(o.value)); if(neu){ sel.value=neu.value; sel.dispatchEvent(new Event("input",{bubbles:true})); sel.dispatchEvent(new Event("change",{bubbles:true})); } })); }

/* ---------------- PURCHASE LIST ---------------- */
function purchaseList(list){
  const map=new Map(), put=(b,li)=>{ const k=b[0]+"|"+b[1]; const e=map.get(k)||{mat:b[0],unit:b[1],qty:0,uses:new Set()}; e.qty+=b[2]; e.uses.add(li.item); map.set(k,e); };
  list.forEach(li=>{ const m=liMult(li); liBreakdown(li,liGross(li)).forEach(b=>{ if(concOpen(b[0])==null) put([b[0],b[1],b[2]*m],li); }); });
  const S=new Set(list); concParts(true).forEach(r=>{ if(S.has(r.li)) concRowLines(r,concWay(),concK).forEach(b=>put(b,r.li)); });
  return [...map.values()].sort((a,b)=>a.mat.localeCompare(b.mat));
}
function renderPurchase(){
  const pl=purchaseList(scopedItems());
  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label><div class='grow'></div>"+(canWrite&&pl.length?"<button class='btn ghost' data-act='rfq'>Request quotation"+(rfqSel.size?" ("+rfqSel.size+")":"")+"</button>":"")+exportBtn()+"</div>";
  s+="<p class='hint'>What to order: bags of cement, tiles, boards, litres of paint and so on, worked out from the total quantity including each item's wastage, using the consumption rates in the Rate library. Counts are rounded up.</p>";
  if(!pl.length) return s+"<div class='empty-card'><h3>No materials to order yet</h3><p>Items such as tiles, plaster, paint, blockwork, gypsum ceilings and concrete produce an order list automatically.</p></div>";
  s+="<div class='card'><div class='tbl-wrap'><table><thead><tr>"+(canWrite?"<th></th>":"")+"<th>Material</th><th class='r'>Quantity</th><th>Unit</th><th>Used for</th></tr></thead><tbody>";
  pl.forEach(e=>{ const k=e.mat+"|"+e.unit; s+="<tr>"+(canWrite?"<td><input type='checkbox' data-chg='rfqPick' data-k='"+h(k)+"'"+(rfqSel.has(k)?" checked":"")+" aria-label='Select'></td>":"")+"<td><b>"+h(e.mat)+"</b></td><td class='r num strong'>"+qtyOut(e.qty,e.unit)+"</td><td>"+h(e.unit)+"</td><td class='muted small'>"+h([...e.uses].slice(0,3).join(", "))+(e.uses.size>3?" +"+(e.uses.size-3):"")+"</td></tr>"; });
  return s+"</tbody></table></div></div>";
}

/* ---------------- RATE LIBRARY ---------------- */
let rateFilter="";
function exportBtn(){ return canExport ? "<button class='btn' data-act='export'>Export to Excel</button>" : "<span class='muted small'>Download is turned off for shared projects.</span>"; }
function renderRates(){
  let s="<div class='seg' role='tablist'><button class='"+(rateView==="prices"?"on":"")+"' data-act='rateView' data-v='prices'>Prices</button><button class='"+(rateView==="cons"?"on":"")+"' data-act='rateView' data-v='cons'>Consumption rates</button></div>";
  if(rateView==="cons") return s+renderCons();
  const CC=(()=>{ const cs=cursNow(), m=curOf(curCode()); return [m, cs[0]===m?cs[1]:cs[0]]; })();
  s+="<div class='toolbar'><label class='fld grow'><span>Search</span><input id='rateSearch' value='"+h(rateFilter)+"' placeholder='e.g. porcelain, rebar, gypsum' data-chg='rateSearch'></label>"+
    "<button class='btn ghost' data-act='adjustRates'>Update prices %</button><button class='btn ghost' data-act='applyRates'>Apply library rates to this project</button><button class='btn ghost' data-act='libFill'>"+h(T("Fill from other currencies"))+"</button></div>"+
    "<p class='hint'>"+h(T("Saved rates are shared by all your projects and fill in automatically when you add an item."))+" "+h(T("Each price is kept in its own currency. This project uses {0} and {1}, so it uses the prices saved in those two.").replace("{0}",CC[0]).replace("{1}",CC[1]))+" "+h(T("Material is per unit bought (wastage included), labour is per net unit installed."))+"</p>";
  const q=rateFilter.toLowerCase();
  PHASE_ORDER.forEach(sf=>{
    const list=CATALOG.filter(c=>c.surface===sf && (!q || c.name.toLowerCase().includes(q) || c.trade.toLowerCase().includes(q)));
    if(!list.length) return;
    s+="<div class='card'><div class='card-h'><h3>"+h(SURF[sf].label)+"</h3></div><div class='tbl-wrap'><table class='lib-tbl'><thead><tr><th>Trade</th><th>Item</th><th>Unit</th><th class='r'>Waste</th>"+CC.map(c=>"<th class='r'>"+h(T("Material"))+" <span class='notr'>"+c+"</span></th>").join("")+CC.map(c=>"<th class='r'>"+h(T("Labour"))+" <span class='notr'>"+c+"</span></th>").join("")+"</tr></thead><tbody>";
    list.forEach(c=>{ const e=lib[c.id]||{mat:{},lab:{}}; const o=libOther(c.id);
      const inp=(k,cur)=>"<td class='r'><input class='rate-in num' type='number' step='any' min='0' value='"+(e[k]&&e[k][cur]!=null?h(r2(e[k][cur])):"")+"' placeholder='—' data-chg='libSet' data-k='"+k+"' data-c='"+cur+"' data-id='"+h(c.id)+"' aria-label='"+h((k==="mat"?"Material":"Labour")+" "+cur+" "+c.name)+"'></td>";
      s+="<tr><td class='muted small'>"+h(c.trade)+"</td><td>"+h(c.name)+(o?"<div class='muted small lib-oth'>"+h(T("also saved"))+": <span class='notr'>"+[...o.mat.map(x=>moneyReal(x[0],x[1])),...o.lab.map(x=>moneyReal(x[0],x[1])+" "+T("labour"))].map(h).join(" · ")+"</span></div>":"")+"</td><td>"+h(c.unit)+"</td><td class='r num muted'>"+fmt(c.opts.waste,1)+"%</td>"+
        CC.map(cur=>inp("mat",cur)).join("")+CC.map(cur=>inp("lab",cur)).join("")+"</tr>"; });
    s+="</tbody></table></div></div>";
  });
  return s;
}
function renderCons(){
  let s="<div class='toolbar'><p class='hint grow'>These figures turn quantities into the purchase list: bags, pieces, litres, rolls. They start at typical values used on Iraqi sites. Change any of them to match your suppliers; your values apply to every project.</p><button class='btn ghost' data-act='consReset'>Reset all to typical values</button></div>";
  const groups=[...new Set(CONS_DEFS.map(r=>r[0]))];
  groups.forEach(g=>{
    s+="<div class='card'><div class='card-h'><h3>"+h(g)+"</h3></div><div class='tbl-wrap'><table><thead><tr><th>Figure</th><th>Unit</th><th class='r'>Typical</th><th class='r'>Your value</th></tr></thead><tbody>";
    CONS_DEFS.filter(r=>r[0]===g).forEach(r=>{ const k=r[1]; const ov=consOverride[k];
      s+="<tr><td>"+h(r[2])+"</td><td class='muted'>"+h(r[3])+"</td><td class='r num muted'>"+fmt(r[4],3)+"</td><td class='r'><input class='rate-in num"+(ov!=null?" changed":"")+"' type='number' step='any' value='"+(ov!=null?h(ov):"")+"' placeholder='"+h(r[4])+"' data-chg='cons' data-k='"+h(k)+"' aria-label='"+h(r[2])+"'></td></tr>"; });
    s+="</tbody></table></div></div>";
  });
  return s;
}
