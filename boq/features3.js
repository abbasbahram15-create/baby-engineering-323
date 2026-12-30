//@{full
/* ============================================================
   v8 SITE CONTROL — work structure, daily reports, cost tree,
   materials & labour used, purchases, tasks
   ------------------------------------------------------------
   Roles:  manager (owner of the project, or member)  — everything
           buyer       — sees prices; purchases & material prices
           accountant  — sees prices; wages, labour payments, certificates, actual costs
           engineer    — NO prices; daily progress, materials used, workers, photos
           storekeeper — NO prices; deliveries and materials handed out
   Price-free roles never receive the priced project: they open a separate
   "site copy" (w/<key>) that the manager's app publishes without any rates,
   and their reports are written to w/<key>/x/r, which the manager reads.
   ============================================================ */
const ROLES={manager:"Project manager",buyer:"Buyer",accountant:"Accountant",engineer:"Site engineer",storekeeper:"Storekeeper"};
const PRICE_ROLES=new Set(["manager","buyer","accountant"]);
let myRole="manager", members=[], siteReports=[], siteBindings=[], siteLoaded=false, scView="cost";
let purchases=[], labourPay=[], tasks=[];
let wk=null; // worker (site-copy) state

/* ---------- small helpers ---------- */
function newCode(){ const a=new Uint32Array(1); crypto.getRandomValues(a); return String(100000+(a[0]%900000)); }
async function codeHash(memberId, username, code){
  const d=new TextEncoder().encode(memberId+":"+String(username).toLowerCase()+":"+String(code).trim());
  const b=await crypto.subtle.digest("SHA-256",d); return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
}
function workHash(){ const m=(location.hash||"").match(/^#w-([a-z0-9]{12,40})$/); return m?m[1]:null; }
const siteUrl=k=>APP_URL+"#w-"+k;
const isPriceRole=()=>hasPerm("prices");
const canManage=()=>!sharedMode&&!adminViewing&&baseCanWrite&&hasPerm("planEdit");
const canMoneyEdit=()=>!sharedMode&&!adminViewing&&baseCanWrite&&(hasPerm("cashEdit")||hasPerm("payrollEdit"));
const canBuy=()=>!sharedMode&&!adminViewing&&baseCanWrite&&hasPerm("buy");
const canReport=()=>!sharedMode&&!adminViewing&&baseCanWrite;
//@}
function bar(pct,cls){ pct=Math.max(0,Math.min(100,num(pct))); return "<span class='pbar "+(cls||"")+"' role='img' aria-label='"+fmt(pct,0)+"%'><i style='width:"+pct.toFixed(1)+"%'></i></span>"; }
//@{full

/* ---------- locations ----------
   report locations (where work is reported):  r:<room>  ug:<unit>  fg:<floor>  pg
   tree nodes (for totals):                    p  f:<floor>  fc:<floor common>  u:<unit>  r:<room>  + the report locations */
function liLoc(li){ if(li.roomId) return "r:"+li.roomId; if(li.unitId) return "ug:"+li.unitId; if(li.floorId) return "fg:"+li.floorId; return "pg"; }
function locAnc(rl, src){
  const S=src||{F,U,R}; const [t,id]=rl.split(":");
  if(t==="r"){ const r=S.R(id); return r?{floorId:r.floorId,unitId:r.unitId||null,roomId:id}:{}; }
  if(t==="ug"){ const u=S.U(id); return u?{floorId:u.floorId,unitId:id,general:true}:{}; }
  if(t==="fg") return {floorId:id,general:true};
  return {general:true};
}
function inSub(rl, sub, src){
  if(sub==="p") return true; if(sub===rl) return true;
  const [t,id]=sub.split(":"); if(!id) return false; const a=locAnc(rl,src);
  if(t==="f") return a.floorId===id; if(t==="fc") return a.floorId===id&&!a.unitId; if(t==="u") return a.unitId===id; if(t==="r") return a.roomId===id;
  return false;
}
function itemsIn(sub){ return items.filter(li=>inSub(liLoc(li),sub)); }
function locName(rl, src, en){ const T_=en?x=>x:T;   // en: the fixed words in English, for what is stored
  const S=src||{F,U,R}; const [t,id]=rl.split(":");
  if(t==="r"){ const r=S.R(id); if(!r) return "?"; const f=S.F(r.floorId), u=r.unitId?S.U(r.unitId):null; return [f&&f.name,u&&u.name,r.name].filter(Boolean).join(" › "); }
  if(t==="ug"){ const u=S.U(id); const f=u&&S.F(u.floorId); return [f&&f.name,u&&u.name].filter(Boolean).join(" › ")+" · "+T_("general"); }
  if(t==="u"){ const u=S.U(id); const f=u&&S.F(u.floorId); return [f&&f.name,u&&u.name].filter(Boolean).join(" › "); }
  if(t==="fg") { const f=S.F(id); return (f?f.name:"?")+" · "+T_("general"); }
  if(t==="f") { const f=S.F(id); return f?f.name:"?"; }
  if(t==="fc") { const f=S.F(id); return (f?f.name:"?")+" · "+T_("common areas"); }
  return T_("Whole building");
}
// the place of a record: worked out from its loc in the reader's language; what was stored with it (in the sender's, up to 3.2.1) only when the place is gone
const placeSrc=()=>view==="worker"&&wk?wk.S:{F,U,R}, placeEn=rl=>rl?locName(rl,placeSrc(),true):"";
function placeOf(x, en){ const S=placeSrc(), [t,id]=String(x&&x.loc||"").split(":"); return t==="pg"||t==="p"||(t==="r"?S.R(id):t==="u"||t==="ug"?S.U(id):/^f[gc]?$/.test(t)?S.F(id):null)?locName(x.loc,S,en):x&&x.locName||""; }
function reportLocs(){ // in tree order, only places that have items
  const out=[]; const has=k=>items.some(li=>liLoc(li)===k);
  if(has("pg")) out.push("pg");
  floors.forEach(f=>{ if(has("fg:"+f.id)) out.push("fg:"+f.id);
    units.filter(u=>u.floorId===f.id).forEach(u=>{ if(has("ug:"+u.id)) out.push("ug:"+u.id); rooms.filter(r=>r.unitId===u.id).forEach(r=>{ if(has("r:"+r.id)) out.push("r:"+r.id); }); });
    rooms.filter(r=>r.floorId===f.id&&!r.unitId).forEach(r=>{ if(has("r:"+r.id)) out.push("r:"+r.id); }); });
  return out;
}
function matKey(m,u){ return m+"|"+u; }
// what a place needs, by trade: concrete stands apart as volumes (concAt), the list with it in its ways is estMatsAt; both for the office and the site app
// A place that stands for several equal ones counts all of them, as the order list does. Only the copy for the phones holds one of them (oneMatsAt): a phone multiplies by itself.
const concAt=rl=>concParts(true).filter(r=>r.loc===rl);
const concKof=g=>concSite()?concWk().k(g):concK(g);
const matSum=L=>{ const M=new Map(); L.forEach(x=>{ const k=x.trade+"|"+matKey(x.mat,x.unit), e=M.get(k); if(e) e.qty+=num(x.qty); else M.set(k,Object.assign({},x,{qty:num(x.qty)})); }); return [...M.values()]; };
const concMats=(r,lines)=>lines.map(b=>({trade:r.trade,mat:b[0],unit:b[1],qty:b[2]}));
const estMatsAt=rl=>matSum(plainMatsAt(rl).concat(...concAt(rl).map(r=>concMats(r,concRowLines(r,concWay(),concKof)))));
// every material concrete can be bought or asked for in, for the grades of these rows
const concBoth=rows=>matSum([].concat(...[...new Set(rows.map(r=>r.g))].map(g=>["ready","site"].map(w=>concMats({trade:""},concLines(w,g,0,concKof(g))))).flat()));
function plainMatsAt(rl){ const n=repAt(rl,concSite()?wk.S:undefined), L=oneMatsAt(rl); return n>1?L.map(m=>Object.assign({},m,{qty:m.qty*n})):L; }
function oneMatsAt(rl){ if(concSite()) return concWk().mats[rl]||[]; const map=new Map(); items.filter(li=>liLoc(li)===rl).forEach(li=>{ const tr=li.category||"Other"; liBreakdown(li,liGross(li)).forEach(b=>{ if(concOpen(b[0])!=null) return; const k=tr+"|"+matKey(b[0],b[1]); const e=map.get(k)||{trade:tr,mat:b[0],unit:b[1],qty:0}; e.qty+=b[2]; map.set(k,e); }); }); return [...map.values()]; }
function tradesAt(rl){ const map=new Map(); items.filter(li=>liLoc(li)===rl).forEach(li=>{ const t=li.category||"Other"; const e=map.get(t)||{trade:t,amt:0,n:0,lines:[]}; e.amt+=liTotal(li); e.n+=liMult(li); e.lines.push({desc:li.item,unit:li.unit,qty:r2(liQty(li))}); map.set(t,e); }); return [...map.values()]; }

/* ---------- reports → progress, materials used, labour ---------- */
let aggCache=null, aggKey="";
// the reader's clock, or the later time that two others agree on: a phone or office computer that is behind still reads the reports of today
const repCopies=()=>placeCopies(view==="worker"&&wk?wk.data:{floors,units,rooms});   // places made by "Expand repeats"
const repSaved=()=>view==="worker"&&wk?wk.at:num(P&&P.updatedAt), repNow=()=>Math.max(Date.now(),repSure(repList(),repSaved()));
function siteAgg(list){
  list=list||siteReports; const now=repNow(), key=siteDay(now)+":"+floors.length+","+units.length+","+rooms.length+":"+list.length+":"+list.reduce((a,r)=>a+(r.status==="rejected"?1:0)+(r.createdAt||0)+(r.corrAt||0)+(r.clk||0)+(repBad(r,now)?0.5:0),0);
  if(list===siteReports && aggCache && aggKey===key) return aggCache;
  const prog={}, used={}, labour=[], deliveries=[], C=repCopies();
  repOrder(list,now).forEach(r=>{ const date=repDay(r,now), L=standsFor(r.loc,repTime(r,now),C), n=L.length;
    L.forEach(loc=>{
      (r.progress||[]).forEach(p=>{ prog[loc+"|"+p.trade]={pct:num(p.pct),date,by:r.by,id:r.id}; });
      (r.materials||[]).forEach(m=>{ if(!num(m.qty)) return; const k=loc+"|"+matKey(m.mat,m.unit); used[k]=(used[k]||0)+num(m.qty)/n; });
      (r.labour||[]).forEach(l=>{ if(num(l.workers)&&num(l.days)) labour.push({loc,trade:l.trade,workers:num(l.workers),days:num(l.days)/n,date,by:r.by,id:r.id}); }); });
    (r.deliveries||[]).forEach(d=>{ if(num(d.qty)) deliveries.push(Object.assign({date,by:r.by},d)); });
  });
  const res={prog,used,labour,deliveries};
  if(list===siteReports){ aggCache=res; aggKey=key; }
  return res;
}
function progOf(rl,trade,agg){ const p=(agg||siteAgg()).prog[rl+"|"+trade]; return p?p.pct:0; }
// the % of a list of bill items, by value; a repeated place counts as many times as it is built (its report is read as the average of all its copies)
function progOfItems(list,agg){ return progShare(list.map(li=>({w:liTotal(li),n:liMult(li),pct:progOf(liLoc(li),li.category||"Other",agg)}))); }
const tradeItems=t=>items.filter(li=>(li.category||"Other")===t);
// "how far is the project" for every headline: the site's reports once one of them holds progress, before that the schedule
const repHasPct=L=>L.some(r=>r.status!=="rejected"&&(r.progress||[]).length), siteProgOn=()=>!!(P&&P.siteKey&&siteLoaded&&repHasPct(siteReports));
function projProgress(){ return siteProgOn()?nodeStats("p").progress:workStatus(schedTrades()).done; }
// how many equal places a report on rl stands for (S = the site copy on a phone)
function repAt(rl,S){ const [t,id]=rl.split(":"), a=t==="u"?locAnc("ug:"+id,S):t==="f"||t==="fc"?{floorId:id}:locAnc(rl,S), f=a.floorId&&(S||{F}).F(a.floorId), u=a.unitId&&(S||{U}).U(a.unitId); return (f?rep(f):1)*(u?rep(u):1); }
function innerMult(li,sub){ if(sub==="p") return liMult(li); if(/^f(c)?:/.test(sub)){ const u=U(liUnitId(li)); return u?rep(u):1; } return 1; }
function nodeStats(sub){
  const agg=siteAgg(), C=repCopies(), part=x=>{ const L=standsFor(x.loc||"pg",x.createdAt,C); return L.filter(l=>inSub(l,sub)).length/L.length; }; const its=itemsIn(sub);   // part: the share of a payment that belongs to this place
  let est=0, earned=0, rp=false; its.forEach(li=>{ const a=liAmount(li)*innerMult(li,sub), pc=progOf(liLoc(li),li.category||"Other",agg); est+=a; earned+=a*pc/100; if(pc>0&&liMult(li)>1) rp=true; });
  rp=rp&&/^(p$|f:|fc:|u:)/.test(sub);   // a repeated place has a report: one report cannot be valued for several identical places, so no verdict on the budget (line 13)
  const progress=progOfItems(its,agg);
  let mat=0, missing=0; Object.keys(agg.used).forEach(k=>{ const i=k.indexOf("|"); const rl=k.slice(0,i), mk=k.slice(i+1); if(!inSub(rl,sub)) return; const pr=matPrice(mk); if(pr==null) missing++; mat+=agg.used[k]*(pr||0); });
  let lab=0; agg.labour.forEach(l=>{ if(inSub(l.loc,sub)) lab+=l.workers*l.days*wageOf(l.trade); });
  labourPay.forEach(x=>{ if(x.status!=="void") lab+=dvx(x.amount,x.cur,x.fx)*part(x); });
  subPays.forEach(x=>{ lab+=dvx(x.amount,x.cur,x.fx)*part(x); });
  let eq=0; equipLog.forEach(x=>{ const k=part(x); if(!k) return; const m=equip.find(e=>e.id===x.equipId); if(m) eq+=dvx(num(x.qty)*num(m.rate),m.cur,x.fx)*k; eq+=dvx(num(x.fuelL)*num(x.fuelPrice),x.fuelCur,x.fx)*k; });
  const actual=mat+lab+eq;
  return {est,progress,rep:rp,earned,mat,lab,eq,actual,variance:earned-actual,missing,n:its.length};
}
function wageOf(trade){ const w=P&&P.wages||{}, wc=P&&P.wagesCur||{}; const k=w[trade]!=null?trade:"_default"; return dv(w[k],wc[k]); }
function wageP(trade){ const w=P&&P.wages||{}, wc=P&&P.wagesCur||{}; const k=w[trade]!=null?trade:"_default"; return pOf(w[k],wc[k]); }
function matPrice(mk){ const m=P&&P.matPrices||{}, mc=P&&P.matPricesCur||{}; return m[mk]!=null?dv(m[mk],mc[mk]):null; }

/* ---------- loading ---------- */
async function loadMembers(){ const on=here(); let L; try{ L=(await getAll("members")).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)); }catch(e){ L=[]; L.failed=true; } if(on()) members=L; }
let siteFail=false;   // the reports could not be read: no figure is worked out, kept or sent on from an empty list
async function loadSiteReports(){
  // without an answer the reports of this project stay as they are (openProject empties them first); siteFail then keeps every figure from being worked out
  const on=here(); siteFail=false; if(!(P&&P.siteKey)){ siteReports=[]; siteBindings=[]; }
  else { const w="w/"+P.siteKey+"/x/"; let L=siteReports, B=siteBindings, bad=false; try{ L=(await db.collection(w+"r").get()).docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ bad=true; if(!netErr(e)) L=[]; }
    try{ B=(await db.collection(w+"b").get()).docs.map(d=>Object.assign({uid:d.id},d.data())); }catch(e){ if(!netErr(e)) B=[]; } if(!on()) return; siteReports=L; siteBindings=B; siteFail=bad; }
  aggCache=null; siteLoaded=true; if(!siteFail) markClocks();
}
// a report from the future: the phone's clock was ahead. The first office screen that sees it notes when that was, once (rule and guard in rules_core)
function markClocks(){ if(!P||!P.siteKey||!canReport()) return; const now=Date.now(), L=repMark(siteReports,now,P.updatedAt); if(!L.length) return; const base="w/"+P.siteKey+"/x/r/";
  L.forEach(r=>{ r.clk=now; db.doc(base+r.id).update({clk:now}).catch(()=>{}); }); }
async function loadSiteMoney(){ const on=here(), g=async n=>{ try{ return await getAll(n); }catch(e){ return []; } }, [A,B]=await Promise.all([g("purchases"),g("labourPay")]); if(!on()) return; purchases=A.sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.createdAt-a.createdAt)); labourPay=B.sort((a,b)=>(b.date||"").localeCompare(a.date||"")); }
async function loadTasks(){ const on=here(); let L=[]; try{ L=(await getAll("tasks")).sort((a,b)=>(a.start||"").localeCompare(b.start||"")); }catch(e){} if(on()) tasks=L; }
async function ensureSiteLoaded(){ if(P.__siteLoading) return; P.__siteLoading=true; await Promise.all([loadMembers(),loadSiteReports(),loadSiteMoney(),loadTasks()]); render(); }

/* ---------- role of the current user in this project ---------- */
async function resolveRole(){
  myRole="manager"; members=[];
  if(adminViewing||sharedMode) return;
  if(P&&P.teamKey){
    await loadMembers();
    const m=members.find(x=>x.uid===uid);
    myRole = P.teamOwner===uid ? "manager" : m ? m.role : (members.some(x=>x.uid) ? "none" : "manager");
  }
  canWrite = baseCanWrite && myRole==="manager"; canExport = baseCanWrite && isPriceRole();
}
{ const _lpd=loadProjectData; loadProjectData=async function(){ await resolveRole(); await _lpd(); }; }

/* ---------- publish the price-free site copy ---------- */
// v3.2: the site's Plan & 3D need the walls, doors and windows too (shapes only; a wall's Revit name is left out)
function sitePlanCopy(pl){ if(!pl||!(pl.walls||Array.isArray(pl.wl))) return null; const o={}; if(pl.walls) o.walls=pl.walls;
  if(Array.isArray(pl.wl)){ o.wl=pl.wl.map(w=>{ const c=Object.assign({},w); delete c.name; return c; }); o.op=(pl.op||[]).map(x=>Object.assign({},x)); o.v=pl.v||32; } return o; }
async function publishSite(){
  if(!P||!P.siteKey||sharedMode||adminViewing||!(hasPerm("team")||hasPerm("planEdit"))) return;
  const p=P, root=projRoot, pd=projDoc();   // the project may be left while this is being sent
  const tot=items.reduce((a,li)=>a+liTotal(li),0)||1;
  const gr=new Set(), locs={}; reportLocs().forEach(rl=>{ locs[rl]={trades:tradesAt(rl).map(t=>({trade:t.trade,w:r2(t.amt/tot*10000)/10000,n:t.n,lines:t.lines})),mats:oneMatsAt(rl).map(m=>({trade:m.trade,mat:m.mat,unit:m.unit,qty:r2(m.qty)}))};
    const C=concParts(false).filter(r=>r.loc===rl); if(!C.length) return; const by=new Map(); C.forEach(r=>{ const k=r.trade+"|"+r.g, e=by.get(k)||{trade:r.trade,grade:r.g,vol:0}; e.vol+=r.vol; by.set(k,e); gr.add(r.g); });
    locs[rl].conc=[...by.values()].map(e=>Object.assign(e,{vol:r2(e.vol)}));
    // a phone that still runs 3.2.1 reads only the names: it gets one way, never both (c marks them for the new app, which reads conc)
    locs[rl].mats.push(...matSum([].concat(...C.map(r=>concMats(r,concLines(concWay()||"ready",r.g,r.vol,concK(r.g)))))).map(m=>Object.assign(m,{qty:r2(m.qty),c:1}))); });
  const k0=concK(""), conc={way:concWay(),bag:k0.bag,sand:k0.sand,gravel:k0.gravel,kg:{}}; gr.forEach(g=>{ conc.kg[g]=concK(g).kg; });
  const payload={name:P.name,location:P.location||"",startDate:P.startDate||"",
    floors:floors.map(f=>({id:f.id,cp:f.cp,name:f.name,repeat:f.repeat||1,sortOrder:f.sortOrder||0,plan:sitePlanCopy(f.plan)})),units:units.map(u=>({id:u.id,cp:u.cp,floorId:u.floorId,name:u.name,repeat:u.repeat||1,sortOrder:u.sortOrder||0,planInst:u.planInst||null,plan:sitePlanCopy(u.plan)})),
    rooms:rooms.map(r=>({id:r.id,cp:r.cp,name:r.name,floorId:r.floorId,unitId:r.unitId||null,type:r.type,floorAreaM2:r2(r.floorAreaM2),wallPerimeterM:r2(r.wallPerimeterM),wallHeightM:r.wallHeightM,lengthM:r.lengthM||null,widthM:r.widthM||null,openings:r.openings||[],shape:r.shape||null,polygon:r.polygon||null,plan:r.plan||null,sortOrder:r.sortOrder||0})),
    locs,conc,tasks:tasks.map(t=>({id:t.id,name:t.name,loc:t.loc,trade:t.trade,start:t.start,end:t.end,assignee:t.assignee||""})),
    workers:workers.filter(w=>w.active!==false).map(w=>({id:w.id,name:w.name,trade:w.trade||""})),docs:docLatest().filter(d=>d.site).map(d=>({id:d.id,name:d.name,folder:d.folder,url:d.url,mime:d.mime||"",ver:d.ver||1,at:d.at||0})),
    members:members.filter(memberIsSite).map(m=>({id:m.id,name:m.name,username:m.username,role:m.role,job:m.job||null,jobTitle:m.jobTitle||"",perms:permsOf(m),parent:m.parent||null,codeHash:m.codeHash,phone:m.phone||""})),
    sched:siteLoaded?r2(workStatus(schedTrades()).done):0,contacts:mrContacts(),mrTab:mrTabOn(),mrSteps:mrStepsOn(),partyDouble:P.partyDouble!==false,wallThk:P.wallThk||null,wallHeightDefault:P.wallHeightDefault||2.8};   // v3.1: room shapes and positions for the site's Plan & 3D (no prices)
  const json=JSON.stringify(payload); const CH=600000; const n=Math.max(1,Math.ceil(json.length/CH)); const recs=[]; for(let i=0;i<n;i++) recs.push(["c"+i,{s:json.slice(i*CH,(i+1)*CH)}]);
  const key=await linkCopy(p,root,"siteKey",recs.concat([["meta",{kind:"site",v:1,n,name:p.name,updatedAt:Date.now()}]])); if(!key) return; const base="w/"+key+"/x/";
  const old=num(p.siteChunks,0); for(let i=n;i<old;i++) await db.doc(base+"c"+i).delete().catch(()=>{});
  if(old!==n){ p.siteChunks=n; await pd.update({siteChunks:n}); }
  if(p.siteV!==322){ p.siteV=322; ugMute++; try{ await pd.update({siteV:322}); } finally{ ugMute--; } }   // the site copy carries the weights of 3.2.2
}
function scheduleShareSync(){
  if(!P||sharedMode||adminViewing) return;
  if(P.shareKey) sendLater("share",2500,publishShare);
  if(P.siteKey&&(hasPerm("team")||hasPerm("planEdit"))) sendLater("site",2500,()=>publishSite());
}
async function startSite(){
  if(!await confirmBox("Start site tracking?","B.A.B.Y Engineering creates a site link for your engineers and storekeepers. It contains rooms, tasks and quantities but no prices. Their daily reports come back here.","Start")) return;
  P.siteKey=newKey(); P.siteChunks=0; await projDoc().update({siteKey:P.siteKey,siteChunks:0});
  if(!P.startDate){ P.startDate=new Date().toISOString().slice(0,10); await projDoc().update({startDate:P.startDate}); }
  await publishSite(); await loadSiteReports(); logAct("Started site tracking",""); render(); toast("Site tracking started");
}

/* ---------- repeated floors/apartments → real copies (needed for site tracking) ---------- */
function hasRepeats(){ return floors.some(f=>rep(f)>1)||units.some(u=>rep(u)>1); }
async function expandRepeats(){
  if(!await confirmBox("Expand repeated floors and apartments?",T("Each repeat becomes its own floor or apartment, so progress and costs can be tracked separately on site. The total estimate stays the same.")+" "+T("Reports sent so far count for every copy."),"Expand")) return;
  toast(T("Expanding…")); expAt=repStamp(siteReports,repNow(),0); try{
  for(const u of units.slice()){ const n=rep(u), at=u.planInst||[]; if(n>1){ const one=Object.assign({repeat:1},at.length>1?{planInst:at.slice(0,1)}:{}); await pdoc("units",u.id).update(one); Object.assign(u,one); for(let i=2;i<=n;i++) await copyUnit(u,u.floorId,u.name+" ("+i+")",at[i-1]?[at[i-1]]:null); } }
  for(const f of floors.slice()){ const n=rep(f); if(n>1){ await pdoc("floors",f.id).update({repeat:1}); f.repeat=1;
    for(let i=2;i<=n;i++){ const d=copyOf(f); d.name=f.name+" ("+i+")"; d.repeat=1; d.sortOrder=floors.length; d.createdAt=Date.now(); const ref=await pcol("floors").add(d); floors.push(Object.assign({id:ref.id},d));
      for(const u of units.filter(x=>x.floorId===f.id)) await copyUnit(u,ref.id,u.name,u.planInst);
      for(const r of rooms.filter(x=>x.floorId===f.id&&!x.unitId)) await copyRoom(r,ref.id,null,"");
      for(const li of items.filter(x=>x.floorId===f.id&&!x.roomId&&!x.unitId)){ const c=stripId(li); c.floorId=ref.id; const lr=await pcol("lineItems").add(c); items.push(Object.assign({id:lr.id},c)); } } } }
  } finally{ expAt=0; }
  await loadChanged(); await refreshTotals(); render(); toast("Repeats expanded");
}

/* ============================================================
   SITE CONTROL TAB (manager, buyer, accountant)
   ============================================================ */
function renderSiteControl(){
  if(!P.__siteLoading) ensureSiteLoaded();
  const views=[["cost","Cost & progress"],["reports","Daily reports"],["tasks","Tasks"],["store","Store"],["materials","Materials"],["labour","Labour"],["purchases","Purchases"]].concat(hasPerm("cash")?[["subs","Subcontractors"],["equip","Equipment"]]:[]).concat(hasPerm("plan")?[["qc","Quality"],["safety","Safety"],["rfi","RFIs & approvals"],["meet","Meetings"]]:[]).filter(v=>hasPerm("plan")||v[0]==="store"||v[0]==="purchases"||(hasPerm("cash")&&(v[0]==="subs"||v[0]==="equip")));
  if(!views.some(v=>v[0]===scView)) scView=views[0][0];
  let s="<div class='toolbar'><div class='seg sc-seg' role='tablist'>"+views.map(v=>"<button class='"+(scView===v[0]?"on":"")+"' data-act='scView' data-v='"+v[0]+"'>"+h(v[1])+"</button>").join("")+"</div><div class='grow'></div>"+(P.siteKey?"<button class='btn small ghost' data-act='scRefresh'>↻ Refresh</button>":"")+"</div>";
  if(!P.siteKey){
    return s+"<div class='empty-card sc-start'><h3>Track the work on site</h3><p>Engineers report progress per trade in each room, the materials they used and the workers on site. You see cost and progress for every room, apartment, floor and the whole building, against the estimate.</p>"+
      (canManage()?"<button class='btn' data-act='startSite'>Start site tracking</button>":"<p class='hint'>Only the project manager can start site tracking.</p>")+"</div>";
  }
  if(!siteLoaded) return s+"<div class='loading'><div class='spinner'></div> "+h(T("Loading site data…"))+"</div>";
  if(scView==="reports") return s+scReports();
  if(scView==="tasks") return s+scTasks();
  if(scView==="store") return s+storeBody();
  if(scView==="subs") return s+scSubs();
  if(scView==="equip") return s+scEquip();
  if(scView==="materials") return s+scMaterials();
  if(scView==="labour") return s+scLabour();
  if(scView==="purchases") return s+scPurchases();
  if(scView==="team") scView="cost";
  if(scView==="qc") return s+qcBody();
  if(scView==="safety") return s+sfBody();
  if(scView==="rfi") return s+rfiBody();
  if(scView==="meet") return s+meetBody();
  return s+scCost();
}

/* ---------- cost & progress tree ---------- */
function scCost(){
  const b=nodeStats("p"); const BP=pots(()=>nodeStats("p")); const vr=pk(BP,"variance"); const vTxt=(vr.IQD<-0.5?T("Over budget")+" "+moneyIn("IQD",-vr.IQD):vr.IQD>0.5?T("Under budget")+" "+moneyIn("IQD",vr.IQD):"")+(Math.abs(vr.IQD)>0.5&&Math.abs(vr.USD)>0.005?" · ":"")+(vr.USD<-0.005?T("Over budget")+" "+moneyIn("USD",-vr.USD):vr.USD>0.005?T("Under budget")+" "+moneyIn("USD",vr.USD):"");
  let s="";
  if(hasRepeats()) s+="<div class='ro-note'>"+h(T("This project uses repeated floors or apartments. On site each one is a separate place, so expand them to track them separately.")+(b.rep?" "+T("Until you expand them, the value of work done and over / under are not shown for repeated places, because one report cannot be valued for several identical places."):""))+" "+(canManage()?"<button class='btn small ghost' data-act='expandRepeats'>Expand repeats</button>":"")+"</div>";
  s+="<div class='status-hero sc-hero'><div class='ring' style='--p:"+b.progress.toFixed(1)+"'><b class='num'>"+fmt(b.progress,0)+"%</b><span>"+h(T("done"))+"</span></div>"+
    "<div class='sc-kpis'><div><span>Estimate</span><b class='num'>"+fmtPair(pk(BP,"est"))+"</b></div><div><span>Work done (value)</span><b class='num'>"+(b.rep?"—":fmtPair(pk(BP,"earned")))+"</b></div><div><span>Spent so far</span><b class='num'>"+fmtPair(pk(BP,"actual"))+"</b><em class='num'>"+h(T("materials"))+" "+h(fmtPair(pk(BP,"mat")))+" · "+h(T("labour"))+" "+h(fmtPair(pk(BP,"lab")))+(pZero(pk(BP,"eq"))?"":" · "+h(T("equipment"))+" "+h(fmtPair(pk(BP,"eq"))))+"</em></div><div class='"+(b.rep?"":b.variance<0?"up":"down")+"'><span>"+h(T("Over / under"))+"</span><b class='num'>"+h(b.rep?"—":vTxt||moneyIn(curCode(),0))+"</b>"+(b.rep?"<em>"+h(T("Not shown while floors or apartments are repeated"))+"</em>":"")+"</div></div></div>";
  if(!siteProgOn()) s+=schedLine(projProgress());
  if(b.missing) s+="<p class='hint warn-t'>"+h(T("Some materials used have no price yet, so they count as zero. Add prices under Materials or Purchases."))+"</p>";
  const row=(sub,label,depth,kind)=>{ const st=nodeStats(sub); if(!st.n) return ""; const SP=pots(()=>nodeStats(sub));
    const spentPct=st.est>0?st.actual/st.est*100:0; const over=!st.rep&&st.actual>st.earned*1.1&&st.actual>0;
    return "<tr class='ct d"+depth+" "+kind+"'><td><span class='ct-n'>"+h(label)+"</span></td><td class='r num'>"+cellPair(pk(SP,"est"))+"</td>"+
      "<td class='ct-bar'><div class='ct-b'>"+bar(st.progress)+"<span class='num'>"+fmt(st.progress,0)+"%</span></div></td>"+
      "<td class='ct-bar'><div class='ct-b'>"+bar(spentPct,over?"over":"spent")+"<span class='num'>"+cellPair(pk(SP,"actual"))+"</span></div></td>"+
      "<td class='r num'>"+(st.rep?"—":cellPair(pk(SP,"earned")))+"</td><td class='r num"+(st.rep?"'>—":(st.variance<0?" up":" down")+"'>"+cellPair(pk(SP,"variance")))+"</td></tr>"; };
  let t="<div class='card'><div class='card-h'><h3>Cost and progress by place</h3><span class='legend'><i class='lg-m'></i>"+h(T("Work done"))+" <i class='lg-w'></i>"+h(T("Money spent (of estimate)"))+"</span></div><div class='tbl-wrap'><table class='ctree'><thead><tr><th>Place</th><th class='r'>Estimate</th><th>Progress</th><th>Spent</th><th class='r'>Value of work done</th><th class='r'>Over / under</th></tr></thead><tbody>";
  t+=row("p",T("Whole building"),0,"ct-all")+row("pg",T("Building-wide items"),1,"gen");
  floors.forEach(f=>{ t+=row("f:"+f.id,f.name,1,"flr")+row("fg:"+f.id,T("Floor items"),2,"gen");
    units.filter(u=>u.floorId===f.id).forEach(u=>{ t+=row("u:"+u.id,u.name,2,"apt")+row("ug:"+u.id,T("Apartment items"),3,"gen"); rooms.filter(r=>r.unitId===u.id).forEach(r=>{ t+=row("r:"+r.id,r.name,3,"rm"); }); });
    rooms.filter(r=>r.floorId===f.id&&!r.unitId).forEach(r=>{ t+=row("r:"+r.id,r.name,2,"rm"); }); });
  t+="</tbody></table></div><p class='hint'>"+h(T("Value of work done = estimate × progress. Over / under compares it with what was actually spent on materials and labour."))+"</p></div>";
  return s+t+trProgressCard();
}
// Site control and the phone count the reports only. While none of them holds a percentage, the other screens show the schedule: say so
const schedLine=v=>num(v)>=0.5?"<p class='hint'>"+h(T("No site report holds a percentage yet. The schedule says {0}%.").replace("{0}",fmt(v,0)))+"</p>":"";
function trProgressCard(){
  const tp=tradeProgress(), list=Object.keys(tp).map(t=>({t,p:tp[t]}));
  return "<div class='card'><div class='card-h'><h3>Progress by trade</h3></div><div class='bars'>"+list.map(x=>"<div class='bar-row'><span class='bar-l'>"+h(x.t)+"</span>"+bar(x.p)+"<span class='bar-v num'>"+fmt(x.p,0)+"%</span></div>").join("")+"</div></div>";
}

/* ---------- daily reports ---------- */
const repDate=(r,now)=>fmtDate(Date.parse(repDay(r,now)));
// what a report holds (also an earlier version of it); pay = the wage money behind a line of workers
function repSecs(r,pay){ let s="";
  if((r.progress||[]).length) s+="<div class='rep-sec'><b>Progress</b><ul>"+r.progress.map(p=>"<li>"+h(p.trade)+": <span class='num'>"+(p.prev!=null?fmt(p.prev,0)+"% → ":"")+fmt(p.pct,0)+"%</span></li>").join("")+"</ul></div>";
  if((r.materials||[]).filter(m=>num(m.qty)).length) s+="<div class='rep-sec'><b>Materials used</b><ul>"+r.materials.filter(m=>num(m.qty)).map(m=>"<li>"+h(T(m.mat))+": <span class='num'>"+qtyOut(m.qty,m.unit)+" "+h(T(m.unit))+"</span>"+(m.rec!=null?" <span class='muted small'>("+h(T("suggested"))+" "+qtyOut(m.rec,m.unit)+")</span>":"")+"</li>").join("")+"</ul></div>";
  if((r.labour||[]).filter(l=>num(l.workers)).length) s+="<div class='rep-sec'><b>Workers</b><ul>"+r.labour.filter(l=>num(l.workers)).map(l=>"<li>"+h(l.trade)+": <span class='num'>"+num(l.workers)+" × "+num(l.days)+" "+h(T("day(s)"))+"</span>"+(pay?pay(l):"")+"</li>").join("")+"</ul></div>";
  if((r.deliveries||[]).length) s+="<div class='rep-sec'><b>Deliveries received</b><ul>"+r.deliveries.map(d=>"<li>"+h(T(d.mat))+": <span class='num'>"+qtyOut(d.qty,d.unit)+" "+h(T(d.unit))+"</span>"+(d.supplier?" · "+h(d.supplier):"")+"</li>").join("")+"</ul></div>";
  return s+(r.note?"<p class='notr d-txt'>"+h(r.note)+"</p>":""); }
const repList=()=>view==="worker"?wk.reports:siteReports;
// the sender corrects or withdraws his own report for 3 days; nobody rewrites another person's numbers
const repMine=r=>!!uid&&r.uid===uid&&repFixable(r,repNow())&&(view==="worker"?wkCan("siteReport")||wkCan("store"):canReport());
// why a report does not do what its sender expects: a wrong clock, a day that had not come, a newer day already reported
function repNote(r,now){ if(r.status==="rejected") return "";
  if(repClk(r)||repBad(r,now)&&!repBehind(repList(),r,Date.now(),repSaved())) return T("The clock of this phone was wrong. Check this report.");
  const L=[], day=repDay(r,now), pr=(r.progress||[]).map(p=>p.trade), o=pr.length&&repOver(repList(),r,now,pr,repCopies());
  if(r.date>day) L.push(T("Dated {0}. Counted on the day it was sent, {1}.").replace("{0}",fmtDate(Date.parse(r.date))||r.date).replace("{1}",repDate(r,now)));
  if(o&&repTime(o,now)<repTime(r,now)) L.push(T("Progress stays at the report of {0}.").replace("{0}",repDate(o,now)));
  return L.join(" "); }
function reportCard(r, canReject){
  const rej=r.status==="rejected", now=repNow(), nt=repNote(r,now), old=(r.hist||[]).slice().reverse(), corr=r.corrAt?T("Corrected {0}").replace("{0}",fmtDate(r.corrAt)):"";
  // wage money: only in the office (the site app has no wages and no prices), and only when the trade has a wage
  const pay=l=>{ if(view==="worker"||!isPriceRole()) return ""; const w=pMul(wageP(l.trade),l.workers*l.days); return num(w.IQD)||num(w.USD)?" <span class='muted small num'>"+h(fmtPair(w))+"</span>":""; };
  let s="<article class='card rep "+(rej?"rejected":"")+"'><div class='card-h'><div><h3 class='num'>"+h(repDate(r,now))+" · "+h(placeOf(r))+"</h3><p class='muted small'>@"+h(r.by||"")+" · "+h(T(ROLES[r.role]||r.role||""))+(rej?" · <b class='warn-t'>"+h(r.wdAt?T("Withdrawn {0}").replace("{0}",fmtDate(r.wdAt)):T("Rejected"))+"</b>":"")+(corr&&view==="worker"?" · "+h(corr):"")+"</p></div>"+
    (canReject?"<button class='btn small "+(rej?"ghost":"danger-ghost")+"' data-act='repStatus' data-id='"+h(r.id)+"'>"+h(T(rej?"Restore":"Reject"))+"</button>":"")+"</div>";
  if(nt) s+="<p class='hint warn-t'>"+h(nt)+"</p>"+(canReject&&repTimeCan(r)?"<div class='btn-row rep-act'><button class='btn ghost' data-act='repTimeOk' data-id='"+h(r.id)+"'>"+h(T("The time is right"))+"</button></div>":"");
  s+=repSecs(r,pay);
  if((r.photos||[]).length) s+="<div class='ph-grid'>"+r.photos.map(p=>"<button class='ph' data-act='photo' data-url='"+h(p.url)+"'><img src='"+h(p.url)+"' alt='' loading='lazy'></button>").join("")+"</div>";
  if(corr&&view!=="worker") s+="<details class='rep-old'><summary>"+h(corr)+" · "+h(T("earlier versions"))+" <span class='num'>"+old.length+"</span></summary>"+old.map(v=>"<div class='rep-v'><b>"+h(fmtDate(Date.parse(v.date)))+" · "+h(placeOf(v))+"</b> <span class='muted small'>"+h(dFmt(v.at,{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}))+"</span>"+repSecs(v)+"</div>").join("")+"</details>";
  if(repMine(r)) s+="<div class='btn-row rep-act'><button class='btn ghost' data-act='repFix' data-id='"+h(r.id)+"'>"+h(T("Correct"))+"</button><button class='btn danger-ghost' data-act='repWd' data-id='"+h(r.id)+"'>"+h(T("Withdraw"))+"</button></div>";
  return s+"</article>";
}
const repNewFirst=(list,now)=>list.slice().sort((a,b)=>repDay(b,now).localeCompare(repDay(a,now))||repTime(b,now)-repTime(a,now)||(b.createdAt-a.createdAt));
function scReports(){
  let s="<div class='toolbar'><p class='hint grow'>"+h(T("Reports count as soon as they are sent. The sender can correct or withdraw a report for 3 days. Reject a report to take it out of progress, materials and labour."))+"</p>"+(canReport()?"<button class='btn' data-act='mgrReport'>+ Daily report</button>":"")+"</div>";
  const now=repNow(), list=repNewFirst(siteReports,now);
  if(!list.length) return s+"<div class='empty-card'><h3>No reports yet</h3><p>Send the site link to your engineers from the Team view. Their daily reports appear here.</p></div>";
  const days=new Map(); list.forEach(r=>{ const d=repDay(r,now); if(!days.has(d)) days.set(d,[]); days.get(d).push(r); });
  days.forEach((dl,d)=>{ s+="<h4 class='sub-h'>"+h(fmtDate(Date.parse(d)))+" <span class='muted small'>· "+dl.length+" "+h(T("reports"))+"</span></h4><div class='diary'>"+dl.map(r=>reportCard(r,canManage())).join("")+"</div>"; });
  return s;
}
// a mark can be wrong too: the office computer that wrote it was behind. The office takes it away here or with Restore, once the sending time has come
const repTimeCan=r=>!!repClk(r)&&r.createdAt<=Date.now();
async function repTimeOk(id){ const r=siteReports.find(x=>x.id===id); if(!r||!repTimeCan(r)) return render(); await db.doc("w/"+P.siteKey+"/x/r/"+id).update({clk:0}); r.clk=0; aggCache=null; logAct("Confirmed report time",placeOf(r,true)+" · "+r.date+" · @"+r.by); render(); toast("Saved"); }
async function setRepStatus(id){
  const r=siteReports.find(x=>x.id===id); const st=r.status==="rejected"?"ok":"rejected";
  const u=Object.assign({status:st,reviewedBy:profile?profile.username:"",reviewedAt:Date.now()},r.wdAt?{wdAt:null,wdBy:null}:null,st==="ok"&&repTimeCan(r)?{clk:0}:null);
  await db.doc("w/"+P.siteKey+"/x/r/"+id).update(u); Object.assign(r,u); aggCache=null;
  logAct(st==="rejected"?"Rejected report":"Restored report",placeOf(r,true)+" · "+r.date+" · @"+r.by); render();
}
/* ---- sending, correcting and withdrawing (office and site app) ---- */
const REP_KEEP=["by","date","loc","locName","progress","materials","labour","deliveries","conc","note"];   // what an earlier version keeps; photos only ever grow
const repCol=()=>"w/"+(view==="worker"?wk.key:P.siteKey)+"/x/r";
// the reports that counted before r: a correction starts from their figures
const repBefore=(list,r)=>{ const L=repOrder(list,Date.now()), i=L.findIndex(x=>x.id===r.id); return i<0?L:L.slice(0,i); };
// the clock of his phone was ahead and is right now: a correction puts the sending time right too. Not when his clock is the one that is behind now
const repHeal=(r,now)=>!!repClk(r)||repBad(r,now)&&!repBehind(repList(),r,now,repSaved());
const repSent=r=>{ const now=Date.now(), L=repList(); if(r&&!repHeal(r,now)) return r.createdAt; const t=repStamp(L.filter(x=>x!==r),now,repSure(L,repSaved())); return r?Math.min(r.createdAt,Math.max(t,repClk(r))):t; };
// The report as the server has it now: the office may have rejected it, or another phone of its sender corrected it, since this page read it. Its history goes on from there. No answer = as this page knows it
async function repRead(r){ const d=await db.doc(repCol()+"/"+r.id).old(); if(d) Object.assign(r,d); if(r.status==="rejected") throw Object.assign(new Error("the report is rejected"),{code:"rejected",__op:"write"}); }
async function repPut(rep,who,r){ if(r) await repRead(r); const now=Date.now(), list=repList();
  if(!r){ rep=Object.assign({},rep,who); const x=await db.collection(repCol()).add(rep); rep=Object.assign({id:x.id},rep); list.push(rep); }
  else{ const v={at:r.corrAt||r.createdAt}; REP_KEEP.forEach(k=>{ if(r[k]!=null) v[k]=r[k]; });
    const u={rev:num(r.rev)+1,corrAt:now,hist:(r.hist||[]).concat([v])}; REP_KEEP.concat(["photos"]).forEach(k=>{ if(rep[k]!=null) u[k]=rep[k]; });
    if(repHeal(r,now)) Object.assign(u,{createdAt:repSent(r),clk:null});
    await db.doc(repCol()+"/"+r.id).update(u); rep=Object.assign(r,u); }
  aggCache=null; return rep; }
async function repWithdraw(id){ const r=repList().find(x=>x.id===id); if(!r||!repMine(r)) return render();
  if(!await confirmBox("Withdraw this report?",h(T("It stays in the list but no longer counts.")),"Withdraw")) return; await repRead(r);
  const u={status:"rejected",wdAt:Date.now(),wdBy:r.by||"",rev:num(r.rev)+1}; await db.doc(repCol()+"/"+id).update(u); Object.assign(r,u); aggCache=null; if(view!=="worker") logAct("Withdrew report",placeOf(r,true)+" · "+r.date); render(); toast("Report withdrawn");
}
function repCorrect(id){ const r=repList().find(x=>x.id===id); if(!r||!repMine(r)) return render(); reportForm(view==="worker"?wkCtx(r):mgrReportCtx(r),r); }

/* ---------- the daily report form (manager and workers share it) ---------- */
// ctx: {locs:[rl], name(rl), rep(rl), trades(rl)->[{trade,lines}], mats(rl)->[{mat,unit,qty}] without concrete, conc(rl)->its volumes, prog(rl,trade), used(rl,mk), role, allMats:[{mat,unit}], list, known, submit(report)}
// r = a report its sender corrects: the same form with everything filled in
function reportForm(ctx,r){
  const role=ctx.role; const showWork=role!=="storekeeper", showDel=role==="storekeeper"||role==="manager"; const locs=r&&ctx.locs.indexOf(r.loc)<0?[r.loc].concat(ctx.locs):ctx.locs;
  const m=modalShell(r?"Correct the report":"Daily report","<div class='row-fields'><label class='fld w-sm'><span>Date</span><input type='date' id='rfDate' max='"+siteDay(Date.now())+"' value='"+h(r?r.date:siteDay(Date.now()))+"' aria-describedby='rfErr'></label><label class='fld'><span>Place</span><select id='rfLoc'>"+locs.map(l=>"<option value='"+h(l)+"'"+(r&&r.loc===l?" selected":"")+">"+h(r&&r.loc===l&&r.locName&&ctx.locs.indexOf(l)<0?r.locName:ctx.name(l))+"</option>").join("")+"</select></label></div><p class='su-err rf-err' id='rfErr' role='alert'></p><p class='hint warn-t' id='rfWarn' hidden></p><div id='rfBody'></div>"+
    "<label class='fld'><span>Notes (problems, instructions, weather)</span><textarea id='rfNote' rows='2'>"+h(r&&r.note||"")+"</textarea></label><label class='btn ghost'>"+h(T("Add photos"))+"<input type='file' id='rfPh' accept='image/*' capture='environment' multiple hidden></label><div class='ph-grid' id='rfPrev'></div>",{ok:r?"Save correction":"Send report",wide:true});
  const $=q=>m.box.querySelector(q); let files=[]; let extra=[], dels=[]; const had=new Set(r?(r.progress||[]).map(p=>p.trade):[]);
  // what is typed so far, by trade and by material: it survives a redraw and, in a correction, a change of place
  let st={p:{},m:{},l:{},c:{},f:{}}, was={}, sh={rl:"",tr:[],ms:[],lt:[]};
  if(r){ (r.progress||[]).forEach(p=>{ st.p[p.trade]=num(p.pct); }); (r.labour||[]).forEach(l=>{ st.l[l.trade]={w:l.workers,d:l.days}; }); (r.materials||[]).forEach(x=>{ st.m[matKey(x.mat,x.unit)]={q:x.qty,rec:x.rec,mat:x.mat,unit:x.unit,d:1}; });
    dels=(r.deliveries||[]).map(d=>({k:matKey(d.mat,d.unit),mat:d.mat,unit:d.unit,qty:d.qty,supplier:d.supplier||""}));
    (r.materials||[]).forEach(x=>{ const o=concOf(x.mat); if(o) (was[o.g]=was[o.g]||new Set()).add(o.way); }); (r.conc||[]).forEach(c=>{ if(c.way!=="both") st.c[c.t+"|"+(c.g||"")]=c.way||""; }); }
  // concrete of a place, for each grade: the ways it was asked for, and for the rest that nobody asked for yet the way pressed here (in a correction, the way that was sent)
  const concHere=rl=>{ const C=ctx.conc(rl), WY=["ready","site"]; return [...new Set(C.map(x=>x.trade))].map(t=>{ const R=C.filter(x=>x.trade===t), G=[...new Set(R.map(x=>x.g))].map(g=>{
      const v=w=>R.reduce((a,x)=>a+(x.g===g?x[w]:0),0), key=t+"|"+g, vol={ready:v("ready"),site:v("site")}, rest=v("left")+v("both"), ask=WY.filter(w=>vol[w]>1e-9), p0=st.c[key]||"";
      const miss=WY.filter(w=>was[g]&&was[g].has(w)&&!st.f[key]&&!ask.includes(w)&&w!==p0), pick=miss.length?(p0||miss.length>1?"both":miss[0]):p0;
      return {t,g,key,ask,rest,pick,open:!ask.length||rest>0.0051,lines:[].concat(...WY.map(w=>{ const on=pick===w||pick==="both"; return on||ask.includes(w)?concLines(w,g,vol[w]+(on?rest:0),concKof(g)):[]; }))}; });
    return {trade:t,G,lines:matSum([].concat(...G.map(c=>concMats({trade:t},c.lines)))).map(x=>Object.assign(x,{cc:1}))}; }); };
  const allMats=ctx.allMats.concat(dels.filter((d,i)=>!ctx.allMats.some(a=>matKey(a.mat,a.unit)===d.k)&&dels.findIndex(x=>x.k===d.k)===i));
  const val=q=>{ const el=$(q); return el?el.value:null; };
  const moved=()=>sh.tr.filter((t,i)=>{ const v=val("[data-pn='"+i+"']"); return v!=null&&(had.has(t.trade)||num(v)!==Math.round(ctx.prog(sh.rl,t.trade))); }).map(t=>t.trade);
  const draft=()=>({id:r&&r.id,loc:$("#rfLoc").value,date:$("#rfDate").value,createdAt:repSent(r)});
  // under the date: the project knows a later day than this phone; a newer day is already reported here, so the progress will not move
  const warn=()=>{ const my=Date.now(), now=Math.max(my,repNow()), late=!r&&siteDay(ctx.known)>siteDay(my)&&ctx.known>my+REP_OFF, d=draft(), tr=moved(), o=showWork&&d.date&&d.date<=siteDay(now)?repOver(ctx.list,d,now,tr.length?tr:null,repCopies()):null; $("#rfWarn").hidden=!o&&!late;
    $("#rfWarn").textContent=(late?T("The date on this phone seems to be wrong ({0}). Set it right in the phone's settings before you send, or this report may not count.").replace("{0}",fmtDate(my))+" ":"")+(o?T("A newer report for this place exists: {0}, @{1}. This one is kept, but the progress stays at the newer figure.").replace("{0}",repDate(o,now)).replace("{1}",o.by||""):""); };
  const err=t=>{ $("#rfErr").textContent=t; $("#rfDate").setAttribute("aria-invalid",String(!!t)); };
  const keep=()=>{ if(!sh.rl) return;
    sh.tr.forEach((t,i)=>{ const v=val("[data-pn='"+i+"']"); if(v!=null&&(t.trade in st.p||num(v)!==Math.round(ctx.prog(sh.rl,t.trade)))) st.p[t.trade]=num(v); });
    sh.ms.forEach((x,i)=>{ const el=$("[data-mq='"+i+"']"); if(el&&el.dataset.dirty) st.m[matKey(x.mat,x.unit)]={q:num(el.value),rec:el.dataset.rec===""?undefined:num(el.dataset.rec),mat:x.mat,unit:x.unit,d:1}; });
    sh.lt.forEach((t,i)=>{ const w=num(val("[data-lw='"+i+"']")); if(w||t in st.l) st.l[t]={w,d:num(val("[data-ld='"+i+"']"),1)||1}; });
    extra=extra.map((x,i)=>({mat:val("[data-xm='"+i+"']")||"",qty:val("[data-xq='"+i+"']")||"",unit:val("[data-xu='"+i+"']")||""}));
    dels=dels.map((d,i)=>Object.assign({},d,{k:val("[data-dm='"+i+"']")||d.k,qty:val("[data-dq='"+i+"']")||"",supplier:val("[data-ds='"+i+"']")||""})); };
  // a correction at another place: a material that is not estimated there moves to "Other material" and back
  const settle=rl=>{ const has=new Set(ctx.mats(rl).concat(concBoth(ctx.conc(rl))).map(x=>matKey(x.mat,x.unit)));
    Object.keys(st.m).forEach(k=>{ if(has.has(k)) return; const x=st.m[k]; delete st.m[k]; if(num(x.q)) extra.push({mat:x.mat,qty:x.q,unit:x.unit}); });
    extra=extra.filter(x=>{ const k=matKey(x.mat.trim(),x.unit.trim()); if(!has.has(k)||st.m[k]&&num(st.m[k].q)) return true; st.m[k]={q:x.qty,mat:x.mat,unit:x.unit,d:1}; return false; }); };
  function body(){
    const rl=$("#rfLoc").value; let s="";
    const tr=!showWork?[]:ctx.trades(rl).concat(r&&r.loc===rl?[...had].filter(t=>!ctx.trades(rl).some(x=>x.trade===t)).map(t=>({trade:t,lines:[]})):[]);
    if(showWork){
      const eqn=ctx.rep(rl);
      s+="<h4 class='sub-h'>"+h(T("Work progress"))+"</h4>"+(eqn>1&&tr.length?"<p class='hint'>"+h(T("This place stands for {0} equal ones. Enter the average of all of them.").replace("{0}",eqn))+"</p>":"")+(tr.length?tr.map((t,i)=>{ const cur=ctx.prog(rl,t.trade), v=t.trade in st.p?st.p[t.trade]:Math.round(cur); return "<div class='rf-trade'><div><b>"+h(t.trade)+"</b><div class='muted small'>"+h(t.lines.slice(0,3).map(x=>x.desc+" "+fmt(x.qty,2)+" "+x.unit).join(" · "))+"</div></div><div class='rf-pct'><span class='muted small'>"+h(T(r?"before":"now"))+" <b class='num'>"+fmt(cur,0)+"%</b></span><input type='range' min='0' max='100' step='5' value='"+v+"' data-pt='"+i+"'><input type='number' min='0' max='100' step='5' value='"+v+"' data-pn='"+i+"' aria-label='%'><span>%</span></div></div>"; }).join(""):"<p class='hint'>"+h(T("Nothing to report here."))+"</p>");
    }
    const cc=concHere(rl), ms=[].concat(...cc.map(c=>c.lines)).concat(ctx.mats(rl)), first=cc.map(c=>c.lines[0]);
    s+="<h4 class='sub-h'>"+h(T(role==="storekeeper"?"Materials handed out to this place":"Materials used today"))+"</h4>"+(r?"":"<p class='hint'>"+h(T(role==="storekeeper"?"Enter what you handed out today. The estimate and what was already used are shown for each material.":"Each box suggests what the estimate expects for the progress you entered above. Change it to the real amount."))+"</p>");
    const plan=concWay(), ask=c=>c.G.filter(x=>x.open).map(x=>"<div class='cc'><b>"+h(x.ask.length?T("Concrete {0} · {1} m³ · ready-mix or mixed on site?").replace("{0}",x.g).replace("{1}",fmt(x.rest,2)).replace(/  +/g," "):T(concName(x.g)))+"</b>"+concBtns(x.pick,T(x.t)+(x.g?" "+x.g:"")+": "+T("Ready-mix or mixed on site?")).replace(/data-act='concMix'/g,"data-ct='"+h(x.key)+"'")+(plan?"<p class='muted small'>"+h(T("The office plans: {0}.").replace("{0}",concWayName(plan)))+"</p>":"")+"</div>").join("");
    s+=cc.filter(c=>!c.lines.length).map(ask).join("");
    s+=ms.length?ms.map((x,i)=>{ const ci=first.indexOf(x), top=ci>=0?ask(cc[ci]):"", nw=x.cc&&st.f[matKey(x.mat,x.unit)]; const u=ctx.used(rl,matKey(x.mat,x.unit)), v=st.m[matKey(x.mat,x.unit)];
      return top+"<div class='rf-mat'><div><b>"+h(T(x.mat))+"</b> <span class='muted small'>"+h(x.trade||"")+"</span><div class='muted small num'>"+h(T("estimate"))+" "+qtyOut(x.qty,x.unit)+" "+h(T(x.unit))+" · "+h(T("used so far"))+" "+qtyOut(u,x.unit)+"</div></div><div class='rf-q'><input type='number' min='0' step='any' value='"+h(v?v.q:0)+"' data-mq='"+i+"' data-rec='"+(v?h(v.rec==null?"":v.rec):r&&!nw?"":"0")+"'"+(v||r&&!nw?" data-dirty='1'":"")+" aria-label='"+h(T(x.mat))+"'><span>"+h(x.unit)+"</span></div></div>"; }).join(""):cc.length?"":"<p class='hint'>"+h(T("No estimated materials here."))+"</p>";
    s+="<div id='rfExtra'>"+extra.map((x,i)=>"<div class='rf-mat'><input placeholder='"+h(T("Other material"))+"' data-xm='"+i+"' value='"+h(x.mat)+"'><div class='rf-q'><input type='number' min='0' step='any' data-xq='"+i+"' value='"+h(x.qty)+"'><input class='u' data-xu='"+i+"' value='"+h(x.unit)+"' placeholder='"+h(T("unit"))+"'></div></div>").join("")+"</div><button type='button' class='btn small ghost' id='rfAddM'>+ "+h(T("Other material"))+"</button>";
    const lt=!showWork?[]:[...new Set(tr.map(t=>t.trade).concat(["General labour"],Object.keys(st.l).filter(t=>num(st.l[t].w))))];
    if(showWork) s+="<h4 class='sub-h'>"+h(T("Workers on site"))+"</h4><div class='rf-lab'>"+lt.map((t,i)=>{ const v=st.l[t]||{}; return "<div class='rf-l'><span>"+h(t)+"</span><input type='number' min='0' step='1' placeholder='0' value='"+h(num(v.w)||"")+"' data-lw='"+i+"' aria-label='"+h(T("workers"))+"'><span class='muted small'>"+h(T("workers"))+" ×</span><input type='number' min='0' step='0.5' value='"+h(num(v.d,1)||1)+"' data-ld='"+i+"' aria-label='"+h(T("days"))+"'><span class='muted small'>"+h(T("days"))+"</span></div>"; }).join("")+"</div>";
    if(showDel){
      s+="<h4 class='sub-h'>"+h(T("Deliveries received"))+"</h4><div id='rfDel'>"+dels.map((d,i)=>"<div class='rf-mat'><select data-dm='"+i+"'>"+allMats.map(a=>"<option value='"+h(matKey(a.mat,a.unit))+"'"+(matKey(a.mat,a.unit)===d.k?" selected":"")+">"+h(T(a.mat))+" ("+h(T(a.unit))+")</option>").join("")+"</select><div class='rf-q'><input type='number' min='0' step='any' data-dq='"+i+"' value='"+h(d.qty)+"'><input data-ds='"+i+"' value='"+h(d.supplier)+"' placeholder='"+h(T("Supplier"))+"'></div></div>").join("")+"</div><button type='button' class='btn small ghost' id='rfAddD'>+ "+h(T("Delivery"))+"</button>";
    }
    $("#rfBody").innerHTML=s; sh={rl,tr,ms,lt,cc};
    // another way for the rest: the lines of the old and the new way come with a fresh suggestion, everything else that was typed stays
    $("#rfBody").querySelectorAll("[data-ct]").forEach(b=>b.onclick=()=>{ const k=b.dataset.ct, w=b.dataset.way, c=[].concat(...cc.map(x=>x.G)).find(x=>x.key===k); if(c.pick===w) return; keep(); ["ready","site"].filter(y=>y===w||y===c.pick||c.pick==="both").forEach(y=>concLines(y,c.g,0,concKof(c.g)).forEach(x=>{ const q=matKey(x[0],x[1]); delete st.m[q]; st.f[q]=1; })); st.c[k]=w; st.f[k]=1; body(); const n=[...$("#rfBody").querySelectorAll("[data-ct]")].find(x=>x.dataset.ct===k&&x.dataset.way===w); if(n) n.focus(); });
    const recalc=()=>{ ms.forEach((x,i)=>{ const el=$("[data-mq='"+i+"']"); if(!el||el.dataset.dirty) return; const ti=tr.findIndex(t=>t.trade===x.trade); if(ti<0) return;
        const now=num(val("[data-pn='"+ti+"']")), cur=ctx.prog(rl,x.trade); const q=Math.max(0,x.qty*(now-cur)/100); const rec=UNIT_INT[x.unit]?Math.ceil(q-1e-9):r2(q); el.value=rec; el.dataset.rec=rec; }); warn(); };
    $("#rfBody").querySelectorAll("[data-mq]").forEach(el=>el.addEventListener("input",()=>{ el.dataset.dirty="1"; }));
    $("#rfBody").querySelectorAll("[data-pt]").forEach(x=>x.addEventListener("input",()=>{ $("[data-pn='"+x.dataset.pt+"']").value=x.value; recalc(); }));
    $("#rfBody").querySelectorAll("[data-pn]").forEach(x=>x.addEventListener("input",()=>{ $("[data-pt='"+x.dataset.pn+"']").value=x.value; recalc(); }));
    $("#rfAddM").onclick=()=>{ keep(); extra.push({mat:"",qty:"",unit:""}); body(); };
    if($("#rfAddD")) $("#rfAddD").onclick=()=>{ keep(); dels.push({k:allMats[0]?matKey(allMats[0].mat,allMats[0].unit):"",qty:"",supplier:""}); body(); };
    if(Object.keys(st.p).length) recalc(); else warn();
  }
  const prev=()=>{ $("#rfPrev").innerHTML=(r&&r.photos||[]).map(p=>"<div class='ph'><img src='"+h(p.url)+"' alt=''></div>").join("")+files.map(f=>"<div class='ph pend'><span>"+h(f.name.slice(0,14))+"</span></div>").join(""); };
  $("#rfDate").addEventListener("change",()=>{ err(""); warn(); });
  $("#rfLoc").addEventListener("change",()=>{ if(r){ keep(); settle($("#rfLoc").value); } else{ extra=[]; st={p:{},m:{},l:{},c:{},f:{}}; } body(); });
  $("#rfPh").addEventListener("change",e=>{ files=files.concat([...e.target.files]); prev(); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  if(r) settle(r.loc); body(); prev();
  m.box.querySelector("[data-ok]").onclick=()=>{
    const now=Date.now(), rl=$("#rfLoc").value; if(!$("#rfDate").value) $("#rfDate").value=siteDay(now); const date=$("#rfDate").value, why=repDateErr(date,r&&date===r.date&&now>=REP_C0?Math.max(now,ctx.known):now,ctx.known);   // a correction keeps its day, also on a phone that is behind
    if(why){ $("#rfWarn").hidden=true; err(why==="clock"?T("The date on this phone is wrong ({0}). Set it in the phone's settings, then press Send again.").replace("{0}",fmtDate(now)):T("This date has not come yet. Choose today or an earlier day.")); $("#rfDate").focus(); $("#rfDate").scrollIntoView({block:"center"}); return; }
    keep();
    const progress=showWork?[]:r&&r.progress||[]; if(showWork) sh.tr.forEach((t,i)=>{ const v=num(val("[data-pn='"+i+"']")); const cur=ctx.prog(rl,t.trade); if(v!==cur||had.has(t.trade)) progress.push({trade:t.trade,pct:Math.min(100,Math.max(0,v)),prev:cur}); });
    const materials=sh.ms.map((x,i)=>{ const el=$("[data-mq='"+i+"']"), o={mat:x.mat,unit:x.unit,qty:num(el.value)}; if(el.dataset.rec!=="") o.rec=num(el.dataset.rec); return o; }).filter(x=>x.qty>0)
      .concat(extra.filter(x=>x.mat.trim()&&num(x.qty)>0).map(x=>({mat:x.mat.trim(),unit:x.unit.trim()||"-",qty:num(x.qty),extra:true})));
    const labour=showWork?sh.lt.filter(t=>st.l[t]&&num(st.l[t].w)>0).map(t=>({trade:t,workers:num(st.l[t].w),days:st.l[t].d})):r&&r.labour||[];
    const deliveries=showDel?dels.filter(d=>num(d.qty)>0&&d.k).map(d=>{ const [mat,unit]=d.k.split("|"), a=allMats.find(x=>matKey(x.mat,x.unit)===d.k); return {mat:a?a.mat:mat,unit:a?a.unit:unit,qty:num(d.qty),supplier:d.supplier}; }):r&&r.deliveries||[];
    const note=$("#rfNote").value.trim(), kept=r&&r.photos||[];
    if(!progress.length&&!materials.length&&!labour.length&&!deliveries.length&&!note&&!files.length&&!kept.length) return toast("Nothing to send yet");
    const sum=x=>JSON.stringify([x.date,x.loc,x.note||"",(x.progress||[]).map(p=>[p.trade,num(p.pct)]),(x.materials||[]).map(y=>[y.mat,y.unit,num(y.qty)]).sort(),(x.labour||[]).map(l=>[l.trade,num(l.workers),num(l.days)]).sort(),(x.deliveries||[]).map(d=>[d.mat,d.unit,num(d.qty),d.supplier||""])]);
    const rep={date,loc:rl,locName:ctx.locs.indexOf(rl)<0?placeOf(r,true):placeEn(rl),progress,materials,labour,deliveries,note}; if(sh.cc.length) rep.conc=[].concat(...sh.cc.map(c=>c.G.map(x=>({t:x.t,g:x.g,way:x.open?x.pick:x.ask.length>1?"both":x.ask[0]})))); if(r&&!files.length&&sum(rep)===sum(r)&&!repHeal(r,now)) return toast("Nothing was changed");
    m.close();
    guard(async()=>{ let photos=kept; if(files.length){ toast(T("Uploading photos…")); photos=kept.concat(await uploadPhotos(files)); }
      const x=await ctx.submit(r?Object.assign(rep,{photos}):Object.assign({kind:"daily"},rep,{photos,status:"ok",createdAt:repSent()}));
      const o=progress.length&&repOver(repList(),x,repNow(),progress.map(p=>p.trade),repCopies()), d=o?repDate(o,repNow()):"";
      toast(o?T(r?"Correction saved. Progress stays at the report of {0}.":"Report sent. Progress stays at the report of {0}.").replace("{0}",d):r?"Correction saved":"Report sent"); });
  };
}
// what the form says about a place. A correction of a report that was sent before "Expand repeats" still speaks for every copy (standsFor): need and use of all of them together
function repSums(r,agg,S){ const at=r&&repTime(r,repNow()), C=r&&repCopies(), L=rl=>r?standsFor(rl,at,C):[rl], all=(rl,f)=>[].concat(...L(rl).map(f));
  return {rep:rl=>L(rl).reduce((n,l)=>n+repAt(l,S),0),mats:rl=>L(rl).length>1?matSum(all(rl,plainMatsAt)):plainMatsAt(rl),conc:rl=>all(rl,concAt),used:(rl,mk)=>L(rl).reduce((a,l)=>a+(agg.used[l+"|"+mk]||0),0)}; }
function mgrReportCtx(r){
  const agg=siteAgg(r?repBefore(siteReports,r):siteReports); const all=new Map(); concBoth(concParts(false)).concat(...reportLocs().map(plainMatsAt)).forEach(x=>all.set(matKey(x.mat,x.unit),{mat:x.mat,unit:x.unit}));
  return {role:hasPerm("planEdit")||hasPerm("store")?"manager":"engineer",locs:reportLocs(),name:rl=>locName(rl),...repSums(r,agg),trades:rl=>tradesAt(rl),prog:(rl,t)=>progOf(rl,t,agg),allMats:[...all.values()],
    list:siteReports,known:Math.max(num(P.updatedAt),repSure(siteReports,0)),
    submit:async rep=>{ const x=await repPut(rep,{by:profile?profile.username:"",uid,role:myRole},r); logAct(r?"Corrected report":"Daily report",x.locName); render(); return x; }};
}

/* ---------- materials: estimate vs used (real wastage), prices ---------- */
function scMaterials(){
  const agg=siteAgg(); const est=new Map();
  reportLocs().forEach(rl=>estMatsAt(rl).forEach(x=>{ const k=matKey(x.mat,x.unit); const e=est.get(k)||{mat:x.mat,unit:x.unit,est:0,used:0,estDone:0}; e.est+=x.qty; est.set(k,e); }));
  Object.keys(agg.used).forEach(k=>{ const i=k.indexOf("|"); const mk=k.slice(i+1); const [mat,unit]=mk.split("|"); const e=est.get(mk)||{mat,unit,est:0,used:0,estDone:0,extra:true}; e.used+=agg.used[k]; est.set(mk,e); });
  // expected use so far = estimate at each place × progress of the work there
  reportLocs().forEach(rl=>{ estMatsAt(rl).forEach(x=>{ const e=est.get(matKey(x.mat,x.unit)); e.estDone+=x.qty*progOf(rl,x.trade,agg)/100; }); });
  const open=[...est.values()].some(e=>concOpen(e.mat)!=null); const showPrice=isPriceRole(); const list=[...est.values()].sort((a,b)=>a.mat.localeCompare(b.mat));
  let s="<div class='card'><div class='card-h'><h3>Materials: estimate against real use</h3></div><p class='hint'>"+h(T("Expected by now = the estimate for the work already done. Real wastage shows when more is used than expected."))+"</p><div class='tbl-wrap'><table><thead><tr><th>Material</th><th>Unit</th><th class='r'>Estimate (total)</th><th class='r'>Expected by now</th><th class='r'>Used</th><th class='r'>Difference</th>"+(showPrice?"<th class='r'>Price / unit</th><th class='r'>Cost of difference</th>":"")+"</tr></thead><tbody>";
  list.forEach(e=>{ const d=e.used-e.estDone; const pct=e.estDone>0?d/e.estDone*100:0; const pr=matPrice(matKey(e.mat,e.unit));
    s+="<tr><td><b>"+h(T(e.mat))+"</b>"+(e.extra&&!(open&&(concOf(e.mat)||CONC_AGG.includes(e.mat)))?" <span class='chip warn'>"+h(T("not in estimate"))+"</span>":"")+"</td><td>"+h(e.unit)+"</td><td class='r num'>"+qtyOut(e.est,e.unit)+"</td><td class='r num'>"+fmt(e.estDone,1)+"</td><td class='r num strong'>"+fmt(e.used,1)+"</td>"+(concOpen(e.mat)!=null?"<td class='r'>—</td>":"<td class='r num "+(d>0.01?"up":d<-0.01?"down":"")+"'>"+(d>0?"+":"")+fmt(d,1)+(e.estDone>0&&Math.abs(pct)>=1?" <span class='small'>("+(pct>0?"+":"")+fmt(pct,0)+"%)</span>":"")+"</td>")+
      (showPrice&&concOpen(e.mat)!=null?"<td colspan='2'>"+concAsk()+"</td>":showPrice?"<td class='r'>"+(canBuy()?"<span class='cur-pair'><input class='rate-in num' type='number' step='any' min='0' value='"+((P.matPrices||{})[matKey(e.mat,e.unit)]!=null?h((P.matPrices||{})[matKey(e.mat,e.unit)]):"")+"' placeholder='—' data-chg='matPrice' data-k='"+h(matKey(e.mat,e.unit))+"' aria-label='Price'>"+curSel(null,(P.matPricesCur||{})[matKey(e.mat,e.unit)]," data-chg='matPriceCur' data-k='"+h(matKey(e.mat,e.unit))+"'")+"</span>":"<span class='num'>"+(pr!=null?nat((P.matPrices||{})[matKey(e.mat,e.unit)],(P.matPricesCur||{})[matKey(e.mat,e.unit)]):"—")+"</span>")+"</td><td class='r num "+(d>0?"up":"")+"'>"+(pr!=null?nat(d*num((P.matPrices||{})[matKey(e.mat,e.unit)]),(P.matPricesCur||{})[matKey(e.mat,e.unit)]):"—")+"</td>":"")+"</tr>"; });
  return s+"</tbody></table></div></div>";
}

/* ---------- labour: wages, attendance from reports, piece-work ---------- */
function scLabour(){
  const agg=siteAgg(); const trades=[...new Set(items.map(li=>li.category||"Other"))].concat(["General labour"]);
  const ed=canMoneyEdit(); const w=P.wages||{}, wc=P.wagesCur||{};
  let s="<div class='card'><div class='card-h'><h3>Daily wages per trade</h3></div><p class='hint'>"+h(T("Engineers report how many workers and days. The cost is workers × days × the daily wage here. Engineers never see these wages."))+"</p><div class='wage-grid'>"+
    trades.map(t=>"<label class='fld w-sm'><span>"+h(t)+"</span><span class='cur-pair'><input type='number' step='any' min='0' value='"+(w[t]!=null?h(w[t]):"")+"' placeholder='"+h(w._default!=null?w._default:"—")+"' data-chg='wage' data-k='"+h(t)+"'"+(ed?"":" disabled")+">"+curSel(null,wc[t]||wc._default," data-chg='wageCur' data-k='"+h(t)+"'"+(ed?"":" disabled"))+"</span></label>").join("")+
    "<label class='fld w-sm'><span>"+h(T("Default (any trade)"))+"</span><span class='cur-pair'><input type='number' step='any' min='0' value='"+(w._default!=null?h(w._default):"")+"' data-chg='wage' data-k='_default'"+(ed?"":" disabled")+">"+curSel(null,wc._default," data-chg='wageCur' data-k='_default'"+(ed?"":" disabled"))+"</span></label></div></div>";
  // attendance summary per trade
  const by=new Map(); agg.labour.forEach(l=>{ const e=by.get(l.trade)||{md:0,cost:0}; e.md+=l.workers*l.days; e.cost+=l.workers*l.days*wageOf(l.trade); by.set(l.trade,e); }); by.forEach((e,t)=>e.costP=pMul(wageP(t),e.md));
  s+="<div class='card'><div class='card-h'><h3>Workers reported</h3></div>";
  if(!agg.labour.length) s+="<p class='hint'>"+h(T("No workers reported yet."))+"</p>";
  else{ s+="<div class='tbl-wrap'><table><thead><tr><th>Trade</th><th class='r'>Man-days</th><th class='r'>Daily wage</th><th class='r'>Cost</th></tr></thead><tbody>"+[...by.entries()].map(([t,e])=>"<tr><td>"+h(t)+"</td><td class='r num'>"+fmt(e.md,1)+"</td><td class='r num'>"+cellPair(wageP(t))+"</td><td class='r num'>"+cellPair(e.costP)+"</td></tr>").join("")+"</tbody></table></div>"; }
  s+="</div>";
  const tp=labourPay.filter(x=>x.status!=="void");
  s+="<div class='card'><div class='card-h'><h3>Piece-work and subcontract payments</h3>"+(ed?"<button class='btn small' data-act='addLabourPay'>+ Payment</button>":"")+"</div>";
  if(!tp.length) s+="<p class='hint'>"+h(T("Record work paid as a job, e.g. tiling Apartment A for a fixed amount."))+"</p>";
  else s+="<div class='tbl-wrap'><table><thead><tr><th>Date</th><th>Place</th><th>Trade</th><th>Description</th><th>Paid to</th><th class='r'>Amount</th><th></th></tr></thead><tbody>"+tp.map(x=>"<tr><td class='num small'>"+h(dayTx(x.date))+"</td><td>"+h(locName(x.loc||"pg"))+"</td><td>"+h(x.trade||"")+"</td><td>"+h(x.desc||"")+"</td><td>"+h(x.payee||"")+"</td><td class='r num'>"+nat(x.amount,x.cur)+fxNote(x)+"</td><td class='acts'>"+(ed?"<button class='icon-btn danger' data-act='delLabourPay' data-id='"+h(x.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>").join("")+"</tbody></table></div>";
  return s+"</div>";
}
async function addLabourPay(){
  const locs=["pg"]; floors.forEach(fl=>{ locs.push("fg:"+fl.id); units.filter(u=>u.floorId===fl.id).forEach(u=>{ locs.push("ug:"+u.id); rooms.filter(r=>r.unitId===u.id).forEach(r=>locs.push("r:"+r.id)); }); rooms.filter(r=>r.floorId===fl.id&&!r.unitId).forEach(r=>locs.push("r:"+r.id)); });
  const trades=[...new Set(items.map(li=>li.category||"Other"))];
  const f=await openModal({title:"Piece-work payment", ok:"Save", fields:[
    {name:"date",label:"Date",type:"date",value:new Date().toISOString().slice(0,10)},
    {name:"loc",label:"Place",type:"select",value:"pg",options:locs.map(l=>({value:l,label:locName(l)}))},
    {name:"trade",label:"Trade",type:"select",value:trades[0]||"",options:trades.concat(["General labour"])},
    {name:"desc",label:"Description",placeholder:"e.g. Tiling, floors and walls"},{name:"payee",label:"Paid to (optional)"},
    {name:"amount",label:"Amount",type:"number",step:"any"},curField(),fxField()]});
  if(!f||!num(f.amount)) return;
  const d={date:f.date,loc:f.loc,trade:f.trade,desc:f.desc,payee:f.payee,amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("labourPay").add(d); labourPay.unshift(Object.assign({id:r.id},d)); logAct("Labour payment",d.desc+" · "+moneyIn(d.cur,d.amount)); render();
}

/* ---------- purchases (buyer) ---------- */
function scPurchases(){
  const pl=purchaseList(items); const bought={}; purchases.forEach(p=>{ bought[p.k]=(bought[p.k]||0)+num(p.qty); });
  const today=new Date().toISOString().slice(0,10); const tp=purchases.filter(p=>p.date===today); const tot=tp.reduce((a,p)=>pAdd(a,pOf(p.total,p.cur)),pZ());
  let s="<div class='sum-strip'><div><span>Bought today</span><b class='num'>"+fmtPair(tot)+"</b><em>"+tp.length+" "+h(T("purchases"))+"</em></div><div><span>Bought in total</span><b class='num'>"+fmtPair(purchases.reduce((a,p)=>pAdd(a,pOf(p.total,p.cur)),pZ()))+"</b></div><div><span>Materials fully bought</span><b class='num'>"+pl.filter(e=>(bought[matKey(e.mat,e.unit)]||0)>=e.qty-1e-6).length+" / "+pl.length+"</b></div><div><span>Prices known</span><b class='num'>"+pl.filter(e=>matPrice(matKey(e.mat,e.unit))!=null).length+" / "+pl.length+"</b></div></div>";
  s+="<div class='card'><div class='card-h'><h3>What to buy</h3>"+(canBuy()?"<button class='btn small' data-act='addPurchase'>+ Record a purchase</button>":"")+"</div><div class='tbl-wrap'><table><thead><tr><th>Material</th><th class='r'>Needed</th><th class='r'>Bought</th><th class='r'>Still to buy</th><th></th><th class='r'>Last price</th></tr></thead><tbody>";
  pl.forEach(e=>{ const k=matKey(e.mat,e.unit); const need=UNIT_INT[e.unit]?Math.ceil(e.qty-1e-9):e.qty; const b=bought[k]||0; const pr=matPrice(k);
    s+="<tr><td><b>"+h(T(e.mat))+"</b> <span class='muted small'>"+h(e.unit)+"</span></td><td class='r num'>"+qtyOut(need,e.unit)+"</td>"+(concOpen(e.mat)!=null?"<td colspan='4'>"+concAsk()+"</td></tr>":"<td class='r num'>"+(b?qtyOut(b,e.unit):"—")+"</td><td class='r num "+(need-b<=0?"down":"")+"'>"+(need-b>0?qtyOut(need-b,e.unit):"✓")+"</td><td>"+bar(need>0?b/need*100:0)+"</td><td class='r num'>"+(pr!=null?fmt(pr,2):"—")+"</td></tr>"); });
  s+="</tbody></table></div></div>";
  s+="<div class='card'><div class='card-h'><h3>Daily purchase report</h3></div>";
  if(!purchases.length) s+="<p class='hint'>"+h(T("Each purchase updates the material's price, so the cost of materials used on site becomes exact."))+"</p>";
  else{ const days=[...new Set(purchases.map(p=>p.date))];
    days.forEach(d=>{ const dl=purchases.filter(p=>p.date===d); s+="<h4 class='sub-h'>"+h(fmtDate(Date.parse(d)))+" <span class='muted small num'>· "+h(fmtPair(dl.reduce((a,p)=>pAdd(a,pOf(p.total,p.cur)),pZ())))+"</span></h4><div class='tbl-wrap'><table><thead><tr><th>Material</th><th class='r'>Qty</th><th class='r'>Unit price</th><th class='r'>Total</th><th>Supplier</th><th>Invoice / note</th><th>By</th><th></th></tr></thead><tbody>"+
      dl.map(p=>"<tr><td>"+h(T(p.mat))+"</td><td class='r num'>"+qtyOut(p.qty,p.unit)+" "+h(T(p.unit))+"</td><td class='r num'>"+nat(p.price,p.cur)+"</td><td class='r num strong'>"+nat(p.total,p.cur)+fxNote(p)+"</td><td>"+h(p.supplier||"")+"</td><td class='small'>"+h(p.note||"")+mrPurInvCell(p)+"</td><td class='small'>@"+h(p.by||"")+"</td><td class='acts'>"+(canBuy()?"<button class='icon-btn danger' data-act='delPurchase' data-id='"+h(p.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>").join("")+"</tbody></table></div>"; }); }
  return s+"</div>";
}
async function addPurchase(){
  const pl=purchaseList(items);
  const f=await openModal({title:"Record a purchase", ok:"Save", fields:[
    {name:"k",label:"Material",type:"select",value:pl[0]?matKey(pl[0].mat,pl[0].unit):"_other",options:pl.map(e=>({value:matKey(e.mat,e.unit),label:T(e.mat)+" ("+T(e.unit)+")"})).concat([{value:"_other",label:T("Other material")+"…"}])},
    {name:"other",label:"Other material name (if not in the list)"},{name:"ounit",label:"Unit (other material)",value:"pcs"},
    {name:"qty",label:"Quantity",type:"number",step:"any"},{name:"price",label:"Unit price",type:"number",step:"any"},curField(),fxField(),
    {name:"supplier",label:"Supplier (optional)"},{name:"date",label:"Date",type:"date",value:new Date().toISOString().slice(0,10)},{name:"note",label:"Invoice no. / note (optional)"}]});
  if(!f||!num(f.qty)) return;
  let mat,unit; if(f.k==="_other"){ mat=f.other.trim()||"Other"; unit=f.ounit.trim()||"-"; } else [mat,unit]=f.k.split("|");
  const d={k:matKey(mat,unit),mat,unit,qty:num(f.qty),price:num(f.price),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),total:r2(num(f.qty)*num(f.price)),supplier:f.supplier,date:f.date,note:f.note,by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("purchases").add(d); purchases.unshift(Object.assign({id:r.id},d));
  if(num(f.price)>0){ P.matPrices=Object.assign({},P.matPrices||{},{[d.k]:num(f.price)}); P.matPricesCur=Object.assign({},P.matPricesCur||{},{[d.k]:d.cur}); await projDoc().update({matPrices:P.matPrices,matPricesCur:P.matPricesCur}); }
  aggCache=null; logAct("Purchase",fmt(d.qty,2)+" "+unit+" "+mat+" · "+moneyIn(d.cur,d.total)); render(); toast("Saved");
}

/* ---------- tasks with start and end dates ---------- */
function taskProgress(t,agg){
  const its=itemsIn(t.loc).filter(li=>!t.trade||(li.category||"Other")===t.trade); if(!its.length) return num(t.pct);
  return progOfItems(its,agg);
}
function taskStatus(pct,end,start){ const now=Date.now(); if(pct>=100) return "done"; if(end&&now>Date.parse(end)+864e5) return "late"; if(pct>0||(start&&now>=Date.parse(start))) return "progress"; return "notstarted"; }
// month names above a schedule chart; a name that would lie on its neighbour is left out (the cut-off first month gives way to the next)
function gMonths(months,pos){ const L=months.map(m=>[+Math.max(0,pos(m)).toFixed(2),dFmt(m,{month:"short",year:"2-digit"})]); return "<div class='g-r' data-gm='"+h(JSON.stringify(L))+"'>"+gNames(L)+"</div>"; }
function gNames(L){ const px=innerWidth<=560?360:Math.max(380,Math.min(innerWidth,1320)-408);
  return roomyLabels(L.map(x=>x[0]),L.map(x=>(x[1].length*6.4+4)/px*100)).map(i=>"<span style='inset-inline-start:"+L[i][0]+"%'>"+h(L[i][1])+"</span>").join(""); }
// a turned tablet or a narrower window: only the names are chosen again, the screen is not drawn again
{ let w=innerWidth, t=0; addEventListener("resize",()=>{ if(innerWidth===w) return; w=innerWidth; clearTimeout(t); t=setTimeout(()=>document.querySelectorAll("[data-gm]").forEach(e=>{ e.innerHTML=gNames(JSON.parse(e.dataset.gm)); }),150); }); }
function taskGantt(list,pctOf,nameOf,editable){
  if(!list.length) return "";
  const t0=Math.min(...list.map(t=>Date.parse(t.start))), t1=Math.max(...list.map(t=>Date.parse(t.end)+864e5)); const span=Math.max(864e5,t1-t0); const pos=t=>((t-t0)/span*100);
  const months=[]; { const d=new Date(t0); d.setDate(1); while(d.getTime()<=t1){ months.push(d.getTime()); d.setMonth(d.getMonth()+1); } }
  const now=Date.now();
  let s="<div class='gantt'><div class='g-head'><div class='g-l'></div>"+gMonths(months,pos)+"</div>";
  list.forEach(t=>{ const pct=pctOf(t); const st=taskStatus(pct,t.end,t.start); const s0=Date.parse(t.start), e0=Date.parse(t.end)+864e5;
    const loc=nameOf(t.loc), sub=[String(t.name).indexOf(loc)<0?loc:"",t.assignee?"@"+t.assignee:""].filter(Boolean).join(" · ");   // the place once: a task made from the bill already carries it in its name
    s+="<div class='g-row'><div class='g-l'><b>"+h(t.name)+"</b><div class='g-ctl'>"+(sub?"<span class='muted small'>"+h(sub)+"</span>":"")+"<span class='chip "+({done:"ok",progress:"",late:"bad",notstarted:"muted"}[st])+"'>"+h(T({done:"Done",progress:"In progress",late:"Late",notstarted:"Not started"}[st]))+" · "+fmt(pct,0)+"%</span>"+
      (editable?"<button class='icon-btn' data-act='editTask' data-id='"+h(t.id)+"' aria-label='Edit'>✎</button>":"")+"</div></div>"+
      "<div class='g-r'><div class='g-bar "+(st==="late"?"late":"")+"' style='inset-inline-start:"+pos(s0).toFixed(2)+"%;width:"+Math.max(0.8,(e0-s0)/span*100).toFixed(2)+"%' data-tip='"+h(t.name+" · "+datePair(dayTx(t.start),dayTx(t.end))+" · "+fmt(pct,0)+"%")+"'><i style='width:"+Math.min(100,pct).toFixed(1)+"%'></i></div>"+(now>=t0&&now<=t1?"<div class='g-today' style='inset-inline-start:"+pos(now).toFixed(2)+"%'></div>":"")+"</div></div>"; });
  return s+"</div>";
}
function scTasks(){
  const agg=siteAgg(); const ed=canManage();
  let s="<div class='toolbar'><p class='hint grow'>"+h(T("Every task has a start and end date. Its progress comes from the daily reports for that place and trade."))+"</p>"+(ed?"<button class='btn ghost' data-act='genTasks'>Create tasks from the bill</button><button class='btn' data-act='addTask'>+ Task</button>":"")+"</div>";
  if(!tasks.length) return s+"<div class='empty-card'><h3>No tasks yet</h3><p>Create them from the bill (one task per trade for each apartment and floor) or add them one by one.</p></div>";
  const late=tasks.filter(t=>taskStatus(taskProgress(t,agg),t.end,t.start)==="late").length; const done=tasks.filter(t=>taskProgress(t,agg)>=100).length;
  s+="<div class='sum-strip'><div><span>Tasks</span><b class='num'>"+tasks.length+"</b></div><div><span>Done</span><b class='num'>"+done+"</b></div><div class='"+(late?"up":"")+"'><span>Late</span><b class='num'>"+late+"</b></div><div><span>Finish</span><b class='num'>"+h(fmtDate(Math.max(...tasks.map(t=>Date.parse(t.end)))))+"</b></div></div>";
  return s+"<div class='card'>"+taskGantt(tasks,t=>taskProgress(t,agg),l=>locName(l),ed)+"</div>";
}
function taskLocOptions(){ const o=[{value:"p",label:T("Whole building")}]; floors.forEach(f=>{ o.push({value:"f:"+f.id,label:f.name}); units.filter(u=>u.floorId===f.id).forEach(u=>o.push({value:"u:"+u.id,label:"— "+u.name})); rooms.filter(r=>r.floorId===f.id).forEach(r=>o.push({value:"r:"+r.id,label:"— — "+r.name})); }); return o; }
async function editTask(id){
  const t=id?tasks.find(x=>x.id===id):null; const today=new Date().toISOString().slice(0,10);
  const trades=[...new Set(items.map(li=>li.category||"Other"))];
  const eng=members.filter(m=>m.role==="engineer");
  const f=await openModal({title:t?"Edit task":"New task", ok:"Save", fields:[
    {name:"name",label:"Task",value:t?t.name:"",placeholder:"e.g. Tiling, Apartment A"},
    {name:"loc",label:"Place",type:"select",value:t?t.loc:"p",options:taskLocOptions()},
    {name:"trade",label:"Trade (progress comes from reports for this trade)",type:"select",value:t?t.trade||"":"",options:[{value:"",label:"—"}].concat(trades.map(x=>({value:x,label:x})))},
    {name:"start",label:"Start",type:"date",value:t?t.start:today},{name:"end",label:"End",type:"date",value:t?t.end:new Date(Date.now()+7*864e5).toISOString().slice(0,10)},
    {name:"assignee",label:"Assigned to",type:"select",value:t?t.assignee||"":"",options:[{value:"",label:"—"}].concat(eng.map(m=>({value:m.username,label:m.name+" (@"+m.username+")"})))}].concat(t?[{name:"del",label:"Delete this task?",type:"select",value:"no",options:[{value:"no",label:"No"},{value:"yes",label:"Yes, delete"}]}]:[])});
  if(!f) return;
  if(t&&f.del==="yes"){ await pdoc("tasks",t.id).delete(); tasks=tasks.filter(x=>x.id!==t.id); scheduleShareSync(); render(); return; }
  if(!f.name.trim()) return; if(f.end<f.start) return toast("The end date is before the start date");
  const d={name:f.name.trim(),loc:f.loc,trade:f.trade,start:f.start,end:f.end,assignee:f.assignee};
  if(t){ await pdoc("tasks",t.id).update(d); Object.assign(t,d); } else { d.createdAt=Date.now(); const r=await pcol("tasks").add(d); tasks.push(Object.assign({id:r.id},d)); }
  tasks.sort((a,b)=>(a.start||"").localeCompare(b.start||"")); logAct(t?"Edited task":"Added task",d.name); scheduleShareSync(); render();
}
async function genTasks(){
  if(tasks.length && !await confirmBox("Create tasks from the bill?","Adds one task per trade for each apartment, floor and the building. Existing tasks are kept.","Create tasks")) return;
  const start=Date.parse(P.startDate||new Date().toISOString().slice(0,10)); const day=864e5; const iso=t=>new Date(t).toISOString().slice(0,10);
  const groups=[]; if(itemsIn("pg").length) groups.push({loc:"pg",dur:7});
  floors.forEach(f=>{ if(itemsIn("fc:"+f.id).length) groups.push({loc:"fc:"+f.id,dur:5}); units.filter(u=>u.floorId===f.id).forEach(u=>{ if(itemsIn("u:"+u.id).length) groups.push({loc:"u:"+u.id,dur:4}); }); });
  let off=0, n=0;
  for(const g of groups){
    const tr=[...new Set(itemsIn(g.loc).map(li=>li.category||"Other"))].sort((a,b)=>{ const sa=(items.find(li=>li.category===a)||{}).surface, sb=(items.find(li=>li.category===b)||{}).surface; return PHASE_ORDER.indexOf(sa)-PHASE_ORDER.indexOf(sb); });
    let t=start+off*day;
    for(const trade of tr){ if(tasks.some(x=>x.loc===g.loc&&x.trade===trade)) continue;
      const d={name:trade+" — "+placeEn(g.loc).replace(" · common areas",""),loc:g.loc,trade,start:iso(t),end:iso(t+(g.dur-1)*day),assignee:"",createdAt:Date.now()};
      const r=await pcol("tasks").add(d); tasks.push(Object.assign({id:r.id},d)); t+=Math.ceil(g.dur*0.6)*day; n++; }
    off+=3;
  }
  tasks.sort((a,b)=>(a.start||"").localeCompare(b.start||"")); logAct("Created tasks from the bill",n+""); scheduleShareSync(); render(); toast(n+" "+T("tasks created"));
}

/* ---------- team: members, access codes, links ---------- */
/* ---------- Team tab: the work structure and the people in it ---------- */
function orgChart(){
  const R=(ic,role,txt)=>"<div class='org-r'><i aria-hidden='true'>"+ic+"</i><div><b>"+h(T(ROLES[role]))+"</b><span>"+h(T(txt))+"</span></div></div>";
  return "<div class='org' aria-label='"+h(T("Work structure"))+"'>"+
    "<div class='org-n top'><b>B.A.B.Y Engineering</b><span>"+h(T("Developer · the app and all accounts"))+"</span></div><div class='org-v'></div>"+
    "<div class='org-n pm'><b>"+h(T(ROLES.manager))+"</b><span>"+h(T("Owns the project, adds the team, sees everything"))+"</span></div><div class='org-v'></div>"+
    "<div class='org-groups'>"+
      "<div class='org-g'><h4>"+h(T("Office"))+" <span class='chip ok'>"+h(T("Sees prices"))+"</span></h4>"+R("🛒","buyer","Buys materials, records prices and daily purchases")+R("🧾","accountant","Wages, labour payments and certificates")+"</div>"+
      "<div class='org-g'><h4>"+h(T("Site"))+" <span class='chip'>"+h(T("No prices"))+"</span></h4>"+R("👷","engineer","Daily reports: progress, materials used, workers")+R("📦","storekeeper","Materials handed out to each place")+"</div>"+
    "</div></div>";
}
function renderTeamTab(){
  let s="<section class='team-hero'><h2>"+h(T("Work structure"))+"</h2><p>"+h(T("The project manager creates an account for each person with a username and a 6-digit access code. Engineers and storekeepers never see prices."))+"</p>"+orgChart();
  if(!P.siteKey){
    s+="<div class='team-cta'><div><p><b>"+h(T("Your team is not set up yet."))+"</b></p><ol class='team-steps'><li>"+h(T("Press “Set up team”."))+"</li><li>"+h(T("Add each person: name, username and role."))+"</li><li>"+h(T("Give them their link and access code."))+"</li></ol></div>"+
      (canManage()?"<button class='btn' data-act='setupTeam'>"+h(T("Set up team"))+"</button>":"<p class='hint'>"+h(T("Only the project manager can set up the team."))+"</p>")+"</div></section>";
    return s;
  }
  s+="</section>";
  if(!P.__siteLoading) ensureSiteLoaded();
  if(!siteLoaded) return s+"<div class='loading'><div class='spinner'></div> "+h(T("Loading site data…"))+"</div>";
  return s+scTeam();
}
function scTeam(){
  const ed=canManage(); const joined=id=>siteBindings.some(b=>b.memberId===id)||members.some(m=>m.id===id&&m.uid);
  let s="<div class='card'><div class='card-h'><h3>Project team</h3>"+(ed?"<button class='btn small' data-act='addMember'>+ Team member</button>":"")+"</div>"+
    "<p class='hint'>"+h(T("Create each person with a username and role. They sign in to B.A.B.Y Engineering, open their link and enter the username and the 6-digit access code you give them."))+"</p>";
  s+="<div class='role-grid'>"+Object.keys(ROLES).map(r=>"<div class='role-c'><b>"+h(T(ROLES[r]))+"</b><span>"+h(T({manager:"Everything, including prices and the team.",buyer:"Purchases, material prices and daily purchase report. Sees prices.",accountant:"Wages, labour payments, certificates and costs. Sees prices.",engineer:"Daily progress, materials used, workers and photos. No prices.",storekeeper:"Deliveries and materials handed out. No prices."}[r]))+"</span></div>").join("")+"</div>";
  if(members.length){ s+="<div class='tbl-wrap'><table><thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Link</th><th>Status</th><th></th></tr></thead><tbody>"+
    members.map(m=>"<tr><td><b>"+h(m.name)+"</b></td><td>@"+h(m.username)+"</td><td>"+h(T(ROLES[m.role]||m.role))+"</td><td class='small'>"+h(T(PRICE_ROLES.has(m.role)?"Team link":"Site link"))+"</td><td>"+(joined(m.id)?"<span class='chip ok'>"+h(T("Joined"))+"</span>":"<span class='chip muted'>"+h(T("Not joined yet"))+"</span>")+"</td><td class='acts'>"+(ed?"<button class='btn small ghost' data-act='resetCode' data-id='"+h(m.id)+"'>New code</button><button class='icon-btn danger' data-act='delMember' data-id='"+h(m.id)+"' aria-label='Remove'>×</button>":"")+"</td></tr>").join("")+"</tbody></table></div>"; }
  s+="</div>";
  s+="<div class='card'><div class='card-h'><h3>Links to send</h3></div><div class='share-sec'><h4>Site link — engineers and storekeepers (no prices)</h4><div class='copy-row'><input readonly value='"+h(siteUrl(P.siteKey))+"' id='siteLinkIn'><button class='btn' data-act='copyIn' data-for='siteLinkIn'>Copy</button></div>"+(ed?"<button class='btn small danger-ghost' data-act='resetSite'>Reset site link (everyone must join again)</button>":"")+"</div>"+
    "<div class='share-sec'><h4>Team link — buyer and accountant (with prices)</h4>"+(P.teamKey?"<div class='copy-row'><input readonly value='"+h(APP_URL+"#t-"+P.teamKey)+"' id='teamLinkIn'><button class='btn' data-act='copyIn' data-for='teamLinkIn'>Copy</button></div>":"<p class='hint'>"+h(T("Created automatically when you add a buyer or accountant."))+"</p>")+"</div></div>";
  return s;
}
async function addMember(){
  const f=await openModal({title:"New team member", ok:"Create", fields:[{name:"name",label:"Full name"},{name:"username",label:"Username",placeholder:"e.g. eng.ali"},{name:"role",label:"Role",type:"select",value:"engineer",options:Object.keys(ROLES).filter(r=>r!=="manager").map(r=>({value:r,label:T(ROLES[r])}))}]});
  if(!f) return; const un=f.username.trim().toLowerCase();
  if(!/^[a-z0-9._]{3,20}$/.test(un)) return toast("Username must be 3–20 characters: letters, numbers, dot or underscore.");
  if(members.some(m=>m.username===un)) return toast("That username is taken. Try another.");
  if(PRICE_ROLES.has(f.role) && !P.teamKey){ toast(T("Setting up team project…")); await makeTeam(true); }
  const code=newCode(); const d={name:f.name.trim()||un,username:un,role:f.role,createdAt:Date.now(),by:profile?profile.username:""};
  const r=await pcol("members").add(d); d.codeHash=await codeHash(r.id,un,code); await pdoc("members",r.id).update({codeHash:d.codeHash}); members.push(Object.assign({id:r.id},d));
  logAct("Added team member","@"+un+" · "+T(ROLES[f.role])); await publishSite(); render(); showCode(Object.assign({id:r.id},d),code);
}
function showCode(m,code){
  const link=PRICE_ROLES.has(m.role)?APP_URL+"#t-"+P.teamKey:siteUrl(P.siteKey);
  const msg=T("B.A.B.Y Engineering — {0}").replace("{0}",P.name)+"\n"+T("Link")+": "+link+"\n"+T("Username")+": "+m.username+"\n"+T("Access code")+": "+code;
  const mm=modalShell("Access for @"+m.username,"<p class='hint'>"+h(T("Send these details to the person. The code is shown only now; you can create a new one later."))+"</p><div class='code-big num'>"+h(code)+"</div><textarea id='codeMsg' class='notr' rows='5' readonly>"+h(msg)+"</textarea><button class='btn' id='codeCopy'>Copy message</button>",{ok:"Done",cancel:false});
  mm.box.querySelector("[data-ok]").onclick=mm.close; mm.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=mm.close);
  mm.box.querySelector("#codeCopy").onclick=()=>{ const ta=mm.box.querySelector("#codeMsg"); try{ navigator.clipboard.writeText(ta.value).then(()=>toast("Copied"),()=>{ ta.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ ta.select(); } };
}
async function resetCode(id){ const m=members.find(x=>x.id===id); if(!await confirmBox("Create a new access code?","The old code stops working. If the person already joined, they stay joined.","New code")) return;
  const code=newCode(); m.codeHash=await codeHash(m.id,m.username,code); await pdoc("members",m.id).update({codeHash:m.codeHash}); await publishSite(); showCode(m,code); }
async function delMember(id){ const m=members.find(x=>x.id===id); if(!await confirmBox("Remove team member?","@"+h(m.username)+" "+h(T("loses access to this project.")),"Remove")) return;
  await pdoc("members",id).delete(); members=members.filter(x=>x.id!==id);
  if(P.siteKey) for(const b of siteBindings.filter(x=>x.memberId===id)) await db.doc("w/"+P.siteKey+"/x/b/"+b.uid).delete().catch(()=>{});
  siteBindings=siteBindings.filter(x=>x.memberId!==id); logAct("Removed team member","@"+m.username); await publishSite(); render(); }
// everything that is entered under the site link, besides the published copy (meta, c0…) and who joined (b): a new link takes all of it along (unit test: site_cols)
const SITE_COLS=["r","s","att","m","ma","in","iv","qc","df","sf","bq","rfi","sub"];
async function siteAll(key){ const L=[]; for(const c of SITE_COLS){ const q=await db.collection("w/"+key+"/x/"+c).get(); if(q.queueOnly||q.kept) throw noAnswer(); q.docs.forEach(d=>L.push({p:c+"/"+d.id,data:d.data()})); } return L; }
// First everything stands at the new link, then the project points there, and only then the old link is emptied. A signal that drops in between loses nothing
async function resetSite(){
  if(!await confirmBox("Reset the site link?","The old link stops working. Everything entered on the site is kept. First ask everyone to send their work and close the site app. Then send the new link to your engineers and storekeepers; they join again with their codes.","Reset link")) return;
  if(OQ.length||!navigator.onLine||!netOnline) throw noAnswer(); const p=P; toast(T("Moving the site records…"));
  // The project as the server has it now: another device may have reset the link since this page was opened, and the records stand there. What an earlier reset left over goes first:
  // the project remembers one old link only
  const s=await projDoc().get(), d=s.exists?s.data():{}; if(P!==p) return; if(d.siteKey!==P.siteKey) return movedOn(); P.siteOld=d.siteOld||null; await siteClear(); if(P!==p) return; if(P.siteOld) throw noAnswer(); const old=P.siteKey, nk=newKey();
  const to="w/"+nk+"/x/", L=await siteAll(old); for(const x of L) await db.doc(to+x.p).set(x.data);
  if(OQ.length||(await siteAll(nk)).length<L.length) throw noAnswer();
  // What a person deleted there while it was being copied does not come along. Only now can that be told: once the project points to the new link, other devices empty the old one too (restClear)
  const left=new Set((await siteAll(old)).map(x=>x.p)); for(const x of L) if(!left.has(x.p)) await db.doc(to+x.p).delete(); if(OQ.length) throw noAnswer();
  siteHad={old,m:new Map(L.map(x=>[x.p,x.data]))}; const u={siteKey:nk,siteChunks:0,siteOld:old}; ugMute++; try{ await projDoc().update(u); }finally{ ugMute--; } Object.assign(P,u); if(OQ.length) throw noAnswer();   // the old link is emptied only after the server knows the new one
  await publishSite(); await siteClear(); await loadSiteReports(); render(); toast("New site link created");
}
// what a dropped signal left over in the old places of the open project. Asked for when the project is opened and when the waiting list was sent
function restClear(){ if(!P||sharedMode||adminViewing||view!=="project"&&view!=="sitemode") return; if(P.siteOld) siteClear().catch(()=>{});
  const pl=projects.find(x=>x.id===P.id); if(pl&&(pl.clear||[]).length) teamClear(P.id).then(ok=>{ if(ok) pl.clear=null; }).catch(e=>console.warn("old place",e)); }
// the old link: nobody gets in any more, then it is emptied. What came in there meanwhile, or was changed after it was copied, goes along (siteLate in oq_core.js). What is missing there says
// nothing: another device may be clearing it as well. If the signal drops, the rest follows when the project is opened again
let siteHad=null; const siteRuns=new Map();   // siteHad = {old, m: the records as they were copied}; siteRuns: the clearing under way, by old link
function siteClear(){ const old=P&&P.siteOld; if(!old) return Promise.resolve(); if(!siteRuns.has(old)) siteRuns.set(old,siteEmpty(old,P.siteKey,projDoc()).finally(()=>siteRuns.delete(old))); return siteRuns.get(old); }
async function siteEmpty(old,key,doc){ if(!key||old===key||!canManage()||OQ.length||!navigator.onLine||!netOnline) return; const had=siteHad&&siteHad.old===old&&siteHad.m;
  try{ const b="w/"+old+"/x/", to="w/"+key+"/x/"; await db.doc(b+"meta").delete(); for(let i=0;i<20;i++){ if(!(await db.doc(b+"c"+i).get()).exists) break; await db.doc(b+"c"+i).delete(); }
    for(const d of (await db.collection(b+"b").get()).docs) await db.doc(b+"b/"+d.id).delete();
    const now=new Map((await siteAll(key)).map(x=>[x.p,x.data])); for(const x of await siteAll(old)){ const u=siteLate(x.data,now.get(x.p),had&&had.get(x.p)), to1=db.doc(to+x.p); if(u) await (u.set?to1.set(u.set):to1.update(u.update)); if(OQ.length) return; await db.doc(b+x.p).delete(); }
    if(OQ.length) return; const s=await doc.get(); if(s.exists&&s.data().siteOld===old){ ugMute++; try{ await doc.update({siteOld:null}); }finally{ ugMute--; } }   // another device may have reset the link again: its old link is not forgotten
    if(P&&P.siteOld===old) P.siteOld=null; }catch(e){ if(!netErr(e)) throw e; } }

/* ============================================================
   JOINING — team link (price roles) and site link (no prices)
   ============================================================ */
function renderJoin(title, sub, onSubmit){
  document.getElementById("tbCrumb").textContent=title;
  document.getElementById("tbActions").innerHTML="<button class='btn ghost' data-act='home'>My projects</button>";
  document.getElementById("main").innerHTML="<section class='signup join'><div class='su-art' aria-hidden='true'><div class='bp'></div><div class='su-mark'>B.A.B.Y<br>Engineering</div></div><form class='su-card' id='jnForm' novalidate><h1>"+h(T("Join {0}").replace("{0}",title))+"</h1><p class='muted'>"+h(sub)+"</p>"+
    "<label class='fld'><span>Username</span><input id='jnUser' autocomplete='off' required></label><label class='fld'><span>Access code</span><input id='jnCode' inputmode='numeric' autocomplete='one-time-code' maxlength='6' required></label><p class='su-err' id='jnErr' role='alert'></p><button class='btn big' type='submit'>Join</button></form></section>";
  document.getElementById("jnForm").addEventListener("submit",e=>{ e.preventDefault(); guard(async()=>{ const err=await onSubmit(document.getElementById("jnUser").value.trim().toLowerCase(),document.getElementById("jnCode").value.trim()); if(err) document.getElementById("jnErr").textContent=T(err); }); });
}
async function joinTeam(key){
  const root="t/"+key+"/x/meta"; const m=await db.doc(root).get();
  if(m.queueOnly) throw noAnswer();
  if(!m.exists){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>This invite link doesn't work any more</h3><p>Ask the project owner for a new invite link.</p><button class='btn' data-act='home'>Go to my projects</button></div>"; return; }
  const meta=m.data(); let mem=[]; try{ mem=(await db.collection(root+"/members").get()).docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ if(saveErr(e)==="net") throw e; }
  const finish=async()=>{ await loadProjects(); let ref=projects.find(p=>p.kind==="teamref"&&p.key===key);
    if(!ref){ const r=await db.collection(SPACE()+"/p").add({kind:"teamref",key,name:meta.name,joinedAt:Date.now()}); await loadProjects(); ref=projects.find(p=>p.id===r.id); toast(T("You joined {0}").replace("{0}",meta.name)); }
    try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){}
    await openProject(ref.id); };
  if(meta.teamOwner===uid || mem.some(x=>x.uid===uid)) return finish();
  renderJoin(meta.name, T("Enter the username and access code your project manager gave you."), async (un,code)=>{
    const x=mem.find(y=>y.username===un); if(!x) return "Unknown username. Check with your project manager.";
    if(memberIsSite(x)) return "Your role uses the site link. Ask your project manager for it.";
    if(await codeHash(x.id,un,code)!==x.codeHash) return "Wrong access code.";
    if(x.uid && x.uid!==uid) return "This username is already used by another account. Ask your project manager for a new code.";
    await db.doc(root+"/members/"+x.id).update({uid,joinedAt:Date.now()}); await finish(); });
}

/* ---------- worker (site copy) ---------- */
let wkShown=null;   // told when the first page of a site stands
async function openWorker(key){
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> "+h(T("Opening site…"))+"</div>";
  const base="w/"+key+"/x/"; const mt=await db.doc(base+"meta").get();
  if(!mt.exists){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>This site link doesn't work any more</h3><p>Ask your project manager for the new site link.</p><button class='btn' data-act='home'>Go to my projects</button></div>"; return; }
  let json=""; for(let i=0;i<(mt.data().n||1);i++){ const c=await db.doc(base+"c"+i).get(); if(c.exists) json+=c.data().s||""; }
  const data=JSON.parse(json||"{}"); try{ const ex=await db.collection(base+"m").get(); data.members=(data.members||[]).concat(ex.docs.map(d=>Object.assign({id:d.id,extra:true},d.data()))); }catch(e){}
  const bd=await db.doc(base+"b/"+uid).get(); const bind=bd.exists?bd.data():null; const mem=(data.members||[]).find(x=>bind&&x.id===bind.memberId);
  if(!mem){
    return renderJoin(data.name, T("Enter the username and access code your project manager gave you."), async (un,code)=>{
      const x=(data.members||[]).find(y=>y.username===un); if(!x) return "Unknown username. Check with your project manager.";
      if(await codeHash(x.id,un,code)!==x.codeHash) return "Wrong access code.";
      await db.doc(base+"b/"+uid).set({memberId:x.id,username:x.username,role:x.role,at:Date.now()});
      await loadProjects(); if(!projects.some(p=>p.kind==="siteref"&&p.key===key)) await db.collection(SPACE()+"/p").add({kind:"siteref",key,name:data.name,role:x.role,joinedAt:Date.now()});
      try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){}
      toast(T("You joined {0}").replace("{0}",data.name)); await openWorker(key); });
  }
  const r=await db.collection(base+"r").get();
  const S={F:id=>data.floors.find(x=>x.id===id),U:id=>data.units.find(x=>x.id===id),R:id=>data.rooms.find(x=>x.id===id)};
  wk={key,data,mem,S,at:num(mt.data().updatedAt),reports:r.docs.map(d=>Object.assign({id:d.id},d.data())),tab:wk&&wk.key===key?wk.tab:"today"};
  await loadProjects(); if(!projects.some(p=>p.kind==="siteref"&&p.key===key)) await db.collection(SPACE()+"/p").add({kind:"siteref",key,name:data.name,role:mem.role,joinedAt:Date.now()});
  view="worker"; P=null; render(); window.scrollTo(0,0); if(wkShown){ wkShown(); wkShown=null; }
}
function wkAgg(){ return siteAgg(wk.reports); }
function wkCtx(r){
  const agg=r?siteAgg(repBefore(wk.reports,r)):wkAgg(); const d=wk.data; const all=new Map(); concBoth(concParts(false)).concat(...Object.keys(d.locs).map(plainMatsAt)).forEach(x=>all.set(matKey(x.mat,x.unit),{mat:x.mat,unit:x.unit}));
  return {role:wkFormRole(),locs:Object.keys(d.locs),name:rl=>locName(rl,wk.S),...repSums(r,agg,wk.S),trades:rl=>(d.locs[rl]||{trades:[]}).trades,prog:(rl,t)=>{ const p=agg.prog[rl+"|"+t]; return p?p.pct:0; },allMats:[...all.values()],
    list:wk.reports,known:Math.max(wk.at,repSure(wk.reports,0)),
    submit:async rep=>{ const x=await repPut(rep,{by:wk.mem.username,uid,role:wk.mem.role},r); render(); return x; }};
}
function wkNodeProg(sub){ return wkTaskProg({loc:sub},wkAgg()); }
function renderWorker(){
  const d=wk.data, me=wk.mem; const role=wkFormRole(); const tabs=wkTabs();
  let s="<div class='wk'><div class='wk-head'><div class='ring' style='--p:"+wkNodeProg("p").toFixed(1)+"'><b class='num'>"+fmt(wkNodeProg("p"),0)+"%</b><span>"+h(T("done"))+"</span></div><div><h2>"+h(d.name)+"</h2><p class='muted'>"+h(me.name)+" · @"+h(me.username)+" · "+h(jobLabel(me))+"</p>"+(repHasPct(wk.reports)?"":schedLine(d.sched))+"</div></div>";
  s+="<div class='seg' role='tablist'>"+tabs.map(t=>"<button class='"+(wk.tab===t[0]?"on":"")+"' data-act='wkTab' data-v='"+t[0]+"'>"+h(t[1])+"</button>").join("")+"</div>";
  const now=Date.now(), today=siteDay(now);
  if(wk.tab==="today"){
    const mine=wk.reports.filter(r=>r.uid===uid&&!r.wdAt&&repDay(r,now)===today);
    const myTasks=(d.tasks||[]).filter(t=>t.assignee===me.username&&t.start<=today&&t.end>=today);
    s+="<button class='sm-photo wk-big' data-act='wkReport'><span>✎</span><b>"+h(T(role==="storekeeper"?"Record deliveries and materials":"Send today's report"))+"</b></button>";
    s+="<p class='hint'>"+h(T("Reports sent today"))+": <b class='num'>"+mine.length+"</b></p>";
    if(myTasks.length){ const agg=wkAgg(); s+="<h3 class='sm-h'>My tasks today</h3><div class='sm-trades'>"+myTasks.map(t=>{ const p=wkTaskProg(t,agg); return "<div class='sm-t'><div class='sm-tn'><b>"+h(t.name)+"</b><span class='num'>"+fmt(p,0)+"%</span></div>"+bar(p)+"<p class='muted small'>"+h(locName(t.loc,wk.S))+" · "+h(datePair(dayTx(t.start),dayTx(t.end)))+"</p></div>"; }).join("")+"</div>"; }
  } else if(wk.tab==="store"){
    s+=storeBody();
  } else if(wk.tab==="att"){
    s+=wkAttendance();
  } else if(wk.tab==="docs"){
    s+=wkDocs();
  } else if(wk.tab==="qc"){
    s+=qcBody();
  } else if(wk.tab==="rfi"){
    s+=rfiBody();
  } else if(wk.tab==="safety"){
    s+=sfBody();
  } else if(wk.tab==="team"){
    s+=wkTeam();
  } else if(wk.tab==="progress"){
    const row=(sub,label,depth)=>"<div class='wk-row d"+depth+"'><span>"+h(label)+"</span>"+bar(wkNodeProg(sub))+"<b class='num'>"+fmt(wkNodeProg(sub),0)+"%</b></div>";
    s+="<div class='card'>"+row("p",T("Whole building"),0);
    d.floors.forEach(f=>{ s+=row("f:"+f.id,f.name,1); d.units.filter(u=>u.floorId===f.id).forEach(u=>{ s+=row("u:"+u.id,u.name,2); d.rooms.filter(r=>r.unitId===u.id).forEach(r=>{ if(d.locs["r:"+r.id]) s+=row("r:"+r.id,r.name,3); }); }); d.rooms.filter(r=>r.floorId===f.id&&!r.unitId).forEach(r=>{ if(d.locs["r:"+r.id]) s+=row("r:"+r.id,r.name,2); }); });
    s+="</div>";
  } else if(wk.tab==="tasks"){
    const agg=wkAgg(); const list=(d.tasks||[]).slice().sort((a,b)=>a.start.localeCompare(b.start));
    s+=wkMeetActs()+mrStartList(list)+(list.length?"<div class='card'>"+taskGantt(list,t=>wkTaskProg(t,agg),l=>locName(l,wk.S),false)+"</div>":"<div class='empty-card'><h3>No tasks yet</h3><p>Your project manager hasn't planned tasks yet.</p></div>");
  } else if(wk.tab==="mreq"){
    s+=wkRenderMR();
  } else {
    const mine=repNewFirst(wk.reports.filter(r=>r.uid===uid),now);
    s+=mine.length?"<p class='hint'>"+h(T("You can correct or withdraw a report for 3 days after you send it."))+"</p><div class='diary'>"+mine.map(r=>reportCard(r,false)).join("")+"</div>":"<div class='empty-card'><h3>No reports yet</h3><p>Your daily reports appear here.</p></div>";
  }
  return s+"</div>";
}
function wkTaskProg(t,agg){ const L=[]; Object.keys(wk.data.locs).forEach(rl=>{ if(!inSub(rl,t.loc,wk.S)) return; wk.data.locs[rl].trades.forEach(x=>{ if(!t.trade||x.trade===t.trade) L.push({w:x.w,n:x.n,pct:(agg.prog[rl+"|"+x.trade]||{}).pct||0}); }); }); return progShare(L); }

/* ============================================================
   WIRING
   ============================================================ */
{ const _render=render; render=function(){
    if(view==="worker"&&wk){ document.getElementById("tbCrumb").textContent=wk.data.name; document.getElementById("tbActions").innerHTML="<button class='btn ghost' data-act='home'>My projects</button>"; document.getElementById("main").innerHTML=renderWorker(); applyReadOnly(); return; }
    _render(); }; }
{ const _op=openProject; openProject=async function(id){ const p=projects.find(x=>x.id===id); if(p&&p.kind==="siteref") return openWorker(p.key); siteLoaded=false; siteReports=[]; siteBindings=[]; members=[]; purchases=[]; labourPay=[]; tasks=[]; scView="cost"; aggCache=null; await _op(id); }; }
{ const _dp=deleteProject; deleteProject=async function(id){ const p=projects.find(x=>x.id===id); if(p&&p.kind==="siteref"){ if(!await confirmBox("Remove from your list?","You can join again with the site link and your code.","Remove")) return; await db.doc(ownRoot(id)).delete(); await loadProjects(); render(); return; } return _dp(id); }; }
//@}
async function loadProjects(){
  listOff=true; const s = await db.collection(SPACE()+"/p").get(); if(s.queueOnly) throw noAnswer(); listOff=false;
//@{full
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref"||p.kind==="siteref");
//@}
//@{boq
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref");
//@}
  await Promise.all(projects.filter(p=>p.kind==="teamref").map(readTeam));
//@{full
  // what this person may see of each team project (Home shows no more); no member record = nothing, also when the last member was removed; a member list that cannot be read leaves p.my unset = nothing
  await Promise.all(projects.filter(p=>p.kind==="teamref"&&!p.gone).map(async p=>{ if(p.teamOwner===uid){ p.my=PK; return; } try{ const L=(await db.collection(rootOf(p)+"/members").get()).docs.map(d=>d.data()), me=L.find(x=>x.uid===uid); p.my=permsOf(me); }catch(e){} }));
  await Promise.all(projects.filter(p=>p.kind==="siteref").map(async p=>{ try{ const m=await db.doc("w/"+p.key+"/x/meta").get(); if(m.exists){ p.name=m.data().name; p.updatedAt=m.data().updatedAt; } else p.gone=true; }catch(e){ p.gone=true; } }));
//@}
  projects.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));
}
//@{full
// keep a progress figure on the project for the dashboard
{ const _rt=refreshTotals; refreshTotals=async function(){ await _rt(); if(P&&P.siteKey&&siteLoaded&&!siteFail&&canWrite){ const pr=r2(projProgress()); if(pr!==P.progressPct){ P.progressPct=pr; projDoc().update({progressPct:pr}).catch(()=>{}); } } }; }

Object.assign(ACT,{
  setupTeam:async()=>{ await startSite(); if(P.siteKey){ tab="team"; render(); } },
  scView:d=>{ scView=d.v; render(); }, scRefresh:async()=>{ P.__siteLoading=false; siteLoaded=false; render(); await ensureSiteLoaded(); },
  startSite, expandRepeats, mgrReport:()=>reportForm(mgrReportCtx()), repStatus:d=>setRepStatus(d.id), repTimeOk:d=>repTimeOk(d.id), repFix:d=>repCorrect(d.id), repWd:d=>repWithdraw(d.id),
  addLabourPay, delLabourPay:async d=>{ await pdoc("labourPay",d.id).delete(); labourPay=labourPay.filter(x=>x.id!==d.id); render(); },
  addPurchase, delPurchase:async d=>{ if(!await confirmBox("Delete purchase?","","Delete")) return; await pdoc("purchases",d.id).delete(); purchases=purchases.filter(x=>x.id!==d.id); render(); },
  addTask:()=>editTask(null), editTask:d=>editTask(d.id), genTasks,
  addMember, resetCode:d=>resetCode(d.id), delMember:d=>delMember(d.id), resetSite,
  copyIn:d=>{ const inp=document.getElementById(d.for); try{ navigator.clipboard.writeText(inp.value).then(()=>toast("Link copied"),()=>{ inp.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ inp.select(); } },
  wkTab:d=>{ wk.tab=d.v; render(); }, wkReport:()=>reportForm(wkCtx())
});
Object.assign(CHG,{
  wage:async el=>{ const k=el.dataset.k; P.wages=Object.assign({},P.wages||{}); P.wagesCur=Object.assign({},P.wagesCur||{}); const cs=el.parentNode&&el.parentNode.querySelector("[data-chg='wageCur']"); if(el.value===""){ delete P.wages[k]; delete P.wagesCur[k]; } else { P.wages[k]=num(el.value); P.wagesCur[k]=normCur(cs?cs.value:curCode()); } await projDoc().update({wages:P.wages,wagesCur:P.wagesCur,updatedAt:Date.now()}); aggCache=null; render(); toast("Saved"); },
  matPrice:async el=>{ const k=el.dataset.k; P.matPrices=Object.assign({},P.matPrices||{}); P.matPricesCur=Object.assign({},P.matPricesCur||{}); const cs=el.parentNode&&el.parentNode.querySelector("[data-chg='matPriceCur']"); if(el.value===""){ delete P.matPrices[k]; delete P.matPricesCur[k]; } else { P.matPrices[k]=num(el.value); P.matPricesCur[k]=normCur(cs?cs.value:curCode()); } await projDoc().update({matPrices:P.matPrices,matPricesCur:P.matPricesCur}); aggCache=null; render(); toast("Saved"); },
  matPriceCur:async el=>{ const k=el.dataset.k; P.matPricesCur=Object.assign({},P.matPricesCur||{},{[k]:normCur(el.value)}); await projDoc().update({matPricesCur:P.matPricesCur}); aggCache=null; render(); toast("Saved"); },
  wageCur:async el=>{ const k=el.dataset.k; P.wagesCur=Object.assign({},P.wagesCur||{},{[k]:normCur(el.value)}); await projDoc().update({wagesCur:P.wagesCur,updatedAt:Date.now()}); aggCache=null; render(); toast("Saved"); }
});
["scView","scRefresh","mgrReport","repStatus","repTimeOk","repFix","repWd","addLabourPay","delLabourPay","addPurchase","delPurchase","copyIn","wkTab","wkReport","conRetry","newCert","issueCert","delCert","certLost","newVO","editVO","addActual","delActual"].forEach(a=>RO_ACTS.add(a));
["wage","matPrice","certField","certCur","certPct","wageCur","matPriceCur"].forEach(c=>RO_CHG.add(c));
window.addEventListener("hashchange",()=>{ if(!uid||needsSignup()) return; const w=workHash(); if(w&&baseCanWrite) guard(()=>openWorker(w)); });

// money edits for accountant in Progress & payments (certificates, variations, actual costs)
{ const _rs=renderSite; renderSite=function(){ const cw=siteCanWrite=canWrite; if(hasPerm("certsEdit")&&baseCanWrite&&!adminViewing&&!sharedMode&&!P.convJob) canWrite=true; try{ return _rs(); } finally{ canWrite=cw; } }; }

async function continueBoot(){
  if(!isOwnerUser && await checkSuspended()){ document.getElementById("tbActions").innerHTML=""; document.getElementById("main").innerHTML="<div class='empty-card'><h3>Your account is suspended</h3><p>Contact the owner of B.A.B.Y Engineering to have it reactivated.</p></div>"; return; }
  loadTemplates();
  try{ await db.doc("u/"+uid).update({lastSeenAt:Date.now(),lang:LANG}); }catch(e){}
  const k=hashKey(); if(k){ await guard(()=>openShared(k)); return; }
  try{ await migrateLegacy(); }catch(e){ console.error(e); }
  const t=teamHash(); if(t){ await guard(()=>joinTeam(t)); return; }
  const w=workHash(); if(w){ await guard(()=>openWorker(w)); return; }
  try{ await loadProjects(); await loadCons(); }catch(e){ console.error(e); }
  view="dashboard"; render();
}

// the trade schedule uses the site reports once one of them holds a percentage; a report without one ("rain, no work") changes nothing
{ const _st=schedTrades; schedTrades=function(){ const st=_st();
    if(P&&P.siteKey&&!P.__siteLoading&&!sharedMode) ensureSiteLoaded();
    if(siteProgOn()){ const agg=siteAgg(); const now=Date.now();
      return st.filter(x=>!x.only).map(x=>{ x.w=null; x.pct=progOfItems(tradeItems(x.trade),agg); x.fromCert=false;
        x.status = x.pct>=100?"done": x.pct>0||now>=x.start ? (isLate(x.pct,x.planned)?"late":"progress") : "notstarted"; return x; }); }
    return st; }; }

//@}
/* ============================================================
   NEW PROJECT — the questions follow what is being measured
   room:      room name, type and size
   apartment: apartment name / type
   floor:     apartment types and how many of each on the floor
   building:  floor types; per floor type: how many floors, its apartment types and how many of each
   ============================================================ */
async function actNewProject(){
  const tpls=templates.filter(t=>t.kind==="project");
  const st={scope:"apartment",aptTypes:[{name:"Type A",count:1}],floorTypes:[{name:"Ground floor",count:1,apts:[{name:"Type A",count:2}]},{name:"Typical floor",count:4,apts:[{name:"Type A",count:2},{name:"Type B",count:2}]}]};
  const L=i=>String.fromCharCode(65+i);
  const scopes=[["room","A single room"],["apartment","One apartment"],["floor","One floor"],["building","A whole building"]];
  const m=modalShell("New project",
    "<label class='fld'><span>Project name</span><input id='npName' placeholder='"+h(T("e.g. Al-Mansour Residence"))+"'></label>"+
    "<div class='fld'><span class='lbl'>"+h(T("What are you measuring?"))+"</span><div class='surf-pick' id='npScope'>"+scopes.map(s=>"<button type='button' class='sp"+(s[0]===st.scope?" on":"")+"' data-scope='"+s[0]+"'>"+h(T(s[1]))+"</button>").join("")+"</div></div>"+
    "<div id='npBody' class='np-body'></div>"+
    "<div class='np-cur'><span class='lbl'>"+h(T("Currencies for this project"))+"</span><div class='row-fields'><label class='fld'><span>"+h(T("Main currency"))+"</span><select id='npCur' class='notr'>"+CUR_ORDER.map(c=>"<option value='"+c+"'"+(c==="IQD"?" selected":"")+">"+c+" — "+h(T(CUR_INFO[c].name))+"</option>").join("")+"</select></label>"+
      "<label class='fld'><span>"+h(T("Second currency"))+"</span><select id='npCur2' class='notr'>"+CUR_ORDER.map(c=>"<option value='"+c+"'"+(c==="USD"?" selected":"")+">"+c+" — "+h(T(CUR_INFO[c].name))+"</option>").join("")+"</select></label>"+
      "<label class='fld w-sm'><span id='npFxL'>1 USD = … IQD</span><input id='npFx' type='number' step='any' value='1310'></label></div><p class='hint' id='npCurH'></p></div>"+
    "<details class='apply'><summary>"+h(T("Client and template"))+"</summary><div class='row-fields' style='margin-top:10px'><label class='fld'><span>Client (optional)</span><input id='npClient'></label><label class='fld'><span>Location (optional)</span><input id='npLoc'></label></div>"+
    "<div class='row-fields'>"+
    (tpls.length?"<label class='fld'><span>Start from</span><select id='npTpl'><option value=''>"+h(T("Empty project"))+"</option>"+tpls.map(t=>"<option value='"+h(t.id)+"'>"+h(T("Template")+": "+t.name)+"</option>").join("")+"</select></label>":"")+"</div></details>",
    {ok:"Create project",wide:true});
  const $=q=>m.box.querySelector(q);
  { const sec={IQD:"USD",TRY:"USD",USD:"IQD",EUR:"USD",GBP:"USD"}; let fxTouched=false;
    const upd=()=>{ const a=$("#npCur").value, b=$("#npCur2").value; if(a===b){ $("#npCurH").textContent=T("Choose two different currencies."); return; } const pr=curPair(a,b); $("#npFxL").textContent="1 "+pr[1]+" = … "+pr[0]; if(!fxTouched) $("#npFx").value=defaultFx(pr);
      $("#npCurH").textContent=T("Prices can be entered in either currency; totals keep them apart. Totals are shown in the main currency. Check the exchange rate — it is only a starting value."); };
    $("#npCur").addEventListener("change",()=>{ const a=$("#npCur").value; if($("#npCur2").value===a) $("#npCur2").value=sec[a]; fxTouched=false; upd(); });
    $("#npCur2").addEventListener("change",()=>{ fxTouched=false; upd(); }); $("#npFx").addEventListener("input",()=>{ fxTouched=true; }); upd(); }
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,parseInt(v,10)||a));
  const aptRows=(list,path)=>list.map((a,i)=>"<div class='np-row'><input data-path='"+path+"."+i+".name' value='"+h(a.name)+"' aria-label='"+h(T("Apartment type"))+"'><label class='np-n'><span>"+h(T("how many"))+"</span><input type='number' min='1' max='60' data-path='"+path+"."+i+".count' value='"+a.count+"'></label></div>").join("");
  function resize(list,n,make){ while(list.length<n) list.push(make(list.length)); list.length=n; }
  function draw(){
    let s="";
    if(st.scope==="room"){
      s="<div class='row-fields'><label class='fld'><span>Room name</span><input id='npRoom' placeholder='"+h(T("e.g. Master Bedroom"))+"'></label><label class='fld w-sm'><span>Room type</span><select id='npRtype'><option value='auto'>"+h(T("Detect from name"))+"</option>"+Object.keys(ROOM_TYPES).map(k=>"<option value='"+k+"'>"+h(T(ROOM_TYPES[k].label))+"</option>").join("")+"</select></label></div>"+
        "<div class='row-fields'><label class='fld w-sm'><span>Length (m)</span><input id='npL' type='number' step='0.01'></label><label class='fld w-sm'><span>Width (m)</span><input id='npW' type='number' step='0.01'></label><label class='fld w-sm'><span>Wall height (m)</span><input id='npH' type='number' step='0.05' value='2.8'></label></div><p class='hint'>"+h(T("You can add doors, windows and materials after creating it."))+"</p>";
    } else if(st.scope==="apartment"){
      s="<label class='fld'><span>Apartment name or type</span><input id='npApt' value='"+h(st.aptTypes[0].name)+"' placeholder='"+h(T("e.g. 3-bedroom, Type A"))+"'></label><p class='hint'>"+h(T("Next you add its rooms: by dimensions, from a CAD file, or from a plan image."))+"</p>";
    } else if(st.scope==="floor"){
      s="<label class='fld w-sm'><span>How many apartment types on this floor?</span><input type='number' min='0' max='10' id='npTypes' value='"+st.aptTypes.length+"'></label>"+
        (st.aptTypes.length?"<div class='np-head'><span>"+h(T("Apartment type"))+"</span><span>"+h(T("Number on this floor"))+"</span></div>"+aptRows(st.aptTypes,"aptTypes"):"<p class='hint'>"+h(T("No apartments: rooms will sit directly on the floor (offices, shops, corridors)."))+"</p>")+
        "<p class='hint np-total'>"+h(T("Total apartments"))+": <b class='num'>"+st.aptTypes.reduce((a,x)=>a+x.count,0)+"</b></p>";
    } else {
      s="<label class='fld w-sm'><span>How many floor types?</span><input type='number' min='1' max='10' id='npFtypes' value='"+st.floorTypes.length+"'></label><p class='hint'>"+h(T("Floors that are the same (same size and same apartments) are one type. For example: ground floor, typical floor, roof."))+"</p>";
      st.floorTypes.forEach((f,i)=>{
        s+="<div class='np-ftype'><div class='np-row'><input data-path='floorTypes."+i+".name' value='"+h(f.name)+"' aria-label='"+h(T("Floor type"))+"' class='np-fname'><label class='np-n'><span>"+h(T("Number of floors like this"))+"</span><input type='number' min='1' max='80' data-path='floorTypes."+i+".count' value='"+f.count+"'></label></div>"+
          "<label class='np-n np-tn'><span>"+h(T("Apartment types on this floor"))+"</span><input type='number' min='0' max='10' data-ftypes='"+i+"' value='"+f.apts.length+"'></label>"+
          (f.apts.length?aptRows(f.apts,"floorTypes."+i+".apts"):"<p class='hint'>"+h(T("No apartments on this floor (parking, shops, services)."))+"</p>")+"</div>";
      });
      const floorsN=st.floorTypes.reduce((a,f)=>a+f.count,0), aptsN=st.floorTypes.reduce((a,f)=>a+f.count*f.apts.reduce((b,x)=>b+x.count,0),0);
      s+="<p class='hint np-total'>"+h(T("Total"))+": <b class='num'>"+floorsN+"</b> "+h(T("floors"))+" · <b class='num'>"+aptsN+"</b> "+h(T("apartments"))+"</p>";
    }
    $("#npBody").innerHTML=s; bind();
  }
  function setPath(path,val){ const k=path.split("."); let o=st; for(let i=0;i<k.length-1;i++) o=o[k[i]]; const last=k[k.length-1]; o[last]= last==="count"?clamp(val,1,80):val; }
  function bind(){
    $("#npBody").querySelectorAll("[data-path]").forEach(el=>el.addEventListener("input",()=>{ setPath(el.dataset.path,el.value); if(el.dataset.path.endsWith("count")) drawTotalsOnly(); }));
    const t=$("#npTypes"); if(t) t.addEventListener("change",()=>{ resize(st.aptTypes,clamp(t.value,0,10)||0,i=>({name:"Type "+L(i),count:1})); if(t.value==="0") st.aptTypes.length=0; draw(); });
    const ft=$("#npFtypes"); if(ft) ft.addEventListener("change",()=>{ resize(st.floorTypes,clamp(ft.value,1,10),i=>({name:T("Floor type")+" "+(i+1),count:1,apts:[{name:"Type A",count:1}]})); draw(); });
    $("#npBody").querySelectorAll("[data-ftypes]").forEach(el=>el.addEventListener("change",()=>{ const f=st.floorTypes[+el.dataset.ftypes]; const n=Math.max(0,Math.min(10,parseInt(el.value,10)||0)); resize(f.apts,n,i=>({name:"Type "+L(i),count:1})); draw(); }));
  }
  function drawTotalsOnly(){ const el=$(".np-total"); if(!el) return;
    if(st.scope==="floor") el.innerHTML=h(T("Total apartments"))+": <b class='num'>"+st.aptTypes.reduce((a,x)=>a+x.count,0)+"</b>";
    else if(st.scope==="building"){ const floorsN=st.floorTypes.reduce((a,f)=>a+f.count,0), aptsN=st.floorTypes.reduce((a,f)=>a+f.count*f.apts.reduce((b,x)=>b+x.count,0),0); el.innerHTML=h(T("Total"))+": <b class='num'>"+floorsN+"</b> "+h(T("floors"))+" · <b class='num'>"+aptsN+"</b> "+h(T("apartments")); } }
  m.box.querySelectorAll("[data-scope]").forEach(b=>b.addEventListener("click",()=>{ st.scope=b.dataset.scope; m.box.querySelectorAll("[data-scope]").forEach(x=>x.classList.toggle("on",x===b)); draw(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  draw(); setTimeout(()=>$("#npName").focus(),50);
  m.box.querySelector("[data-ok]").onclick=()=>{
    const name=$("#npName").value.trim(); if(!name){ $("#npName").focus(); return toast("Please enter a project name"); }
    const room = st.scope==="room" ? {name:($("#npRoom").value.trim()||T("Room")),type:$("#npRtype").value,L:num($("#npL").value),W:num($("#npW").value),H:num($("#npH").value,2.8)||2.8} : null;
    const aptName = st.scope==="apartment" ? ($("#npApt").value.trim()||"Apartment A") : null;
    const tplId=$("#npTpl")?$("#npTpl").value:"";
    const ca=$("#npCur").value, cb=$("#npCur2").value; if(ca===cb){ toast(T("Choose two different currencies.")); return; } const curs=curPair(ca,cb);
    const opts={client:$("#npClient").value,location:$("#npLoc").value,currency:ca===curs[0]?"IQD":"USD",curs,fx:num($("#npFx").value,defaultFx(curs))||defaultFx(curs)};
    m.close();
    guard(async()=>{
      const now=Date.now();
      const ref=await db.collection(SPACE()+"/p").add({kind:"project",name,client:opts.client||"",location:opts.location||"",currency:opts.currency==="USD"?"USD":"IQD",curs:opts.curs,fx:opts.fx,fxAt:Date.now(),scope:st.scope,concChk:322,wallHeightDefault:room?room.H:2.8,wallMeasure:"centre",grandTotal:0,totalArea:0,roomCount:0,createdAt:now,updatedAt:now});
      P={id:ref.id,name,wallHeightDefault:room?room.H:2.8,wallMeasure:"centre",currency:opts.currency,curs:opts.curs,fx:opts.fx,fxAt:Date.now()}; projRoot=ownRoot(ref.id); floors=[]; units=[]; rooms=[]; items=[];
      const tplSel=tplId?templates.find(t=>t.id===tplId):null;
      if(tplSel){ await applyProjectTemplate(tplSel); }
      else if(st.scope==="room"){
        const fr=await pcol("floors").add({name:ordinal(0),repeat:1,sortOrder:0,createdAt:now}); floors.push({id:fr.id,name:ordinal(0),repeat:1});
        const d={name:room.name,type:room.type==="auto"?guessRoomType(room.name):room.type,floorId:fr.id,unitId:null,wallHeightM:room.H,source:"manual",openings:[]};
        if(room.L>0&&room.W>0) Object.assign(d,{shape:"rect",lengthM:room.L,widthM:room.W,floorAreaM2:r2(room.L*room.W),wallPerimeterM:r2(2*(room.L+room.W))}); else Object.assign(d,{shape:"rect",lengthM:0,widthM:0,floorAreaM2:0,wallPerimeterM:0});
        await createRoom(pickedType(d));
      } else if(st.scope==="apartment"){
        const fr=await pcol("floors").add({name:ordinal(0),repeat:1,sortOrder:0,createdAt:now});
        await pcol("units").add({floorId:fr.id,name:aptName,utype:aptName,repeat:1,sortOrder:0,createdAt:now});
      } else if(st.scope==="floor"){
        const fr=await pcol("floors").add({name:ordinal(0),repeat:1,sortOrder:0,createdAt:now});
        for(let j=0;j<st.aptTypes.length;j++){ const a=st.aptTypes[j]; await pcol("units").add({floorId:fr.id,name:a.name||("Type "+L(j)),utype:a.name||"",repeat:Math.max(1,a.count),sortOrder:j,createdAt:now+j}); }
      } else {
        for(let i=0;i<st.floorTypes.length;i++){ const f=st.floorTypes[i];
          const fr=await pcol("floors").add({name:f.name||(T("Floor type")+" "+(i+1)),repeat:Math.max(1,f.count),sortOrder:i,createdAt:now+i});
          for(let j=0;j<f.apts.length;j++){ const a=f.apts[j]; await pcol("units").add({floorId:fr.id,name:a.name||("Type "+L(j)),utype:a.name||"",repeat:Math.max(1,a.count),sortOrder:j,createdAt:now+i*100+j}); } }
      }
      toast("Project created");
      await loadProjects(); await openProject(ref.id);
      if(st.scope==="room" && rooms[0]){ sel={type:"room",id:rooms[0].id}; render(); }
      else if(st.scope!=="room" && units[0] && (st.scope==="apartment")){ sel={type:"unit",id:units[0].id}; render(); }
    });
  };
}

/* ============================================================
   ACCOUNT MENU + SIGN OUT
   Sign-in is the person's Claude account, so the app cannot end that
   session itself. "Sign out" explains how and opens Claude for them.
   ============================================================ */
function closeAccountMenu(){ const m=document.getElementById("accMenu"); if(!m) return; m.classList.add("out"); setTimeout(()=>m.remove(),160); document.querySelectorAll("[data-act=account]").forEach(b=>b.setAttribute("aria-expanded","false")); }
function openAccountMenu(btn){
  if(document.getElementById("accMenu")){ closeAccountMenu(); return; }
  if(typeof closeAlerts==="function") closeAlerts();
  const m=document.createElement("div"); m.id="accMenu"; m.className="acc-menu"; m.setAttribute("role","menu");
  const nm=profile&&profile.name||"", un=profile&&profile.username?"@"+profile.username:"";
  const ini=(nm||un||"?").replace("@","").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
  m.innerHTML="<div class='am-head'><span class='am-av' aria-hidden='true'>"+h(ini)+"</span><div><b>"+h(nm||T("My account"))+"</b><span>"+h(un)+(isOwnerUser?" · "+h(T("Admin")):"")+"</span></div></div>"+
    (profile?"<button role='menuitem' data-am='edit'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><circle cx='12' cy='8' r='4'/><path d='M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6'/></svg>"+h(T("My account"))+"</button>":"")+
    "<button role='menuitem' data-am='terms'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><path d='M6 3h9l3 3v15H6z'/><path d='M9 9h6M9 13h6M9 17h4'/></svg>"+h(T("Terms & Agreement"))+"</button>"+
    (baseCanWrite&&!sharedMode&&profile?"<button role='menuitem' data-am='brand'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2'><rect x='3' y='4' width='18' height='16' rx='2'/><path d='M7 9h4v4H7zM14 9h3M14 13h3M7 17h10'/></svg>"+h(T("Company letterhead"))+"</button>":"")+
    (typeof backupAllowed==="function"&&backupAllowed()?"<button role='menuitem' data-am='backup'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'><path d='M12 4v11M7.5 10.5L12 15l4.5-4.5'/><path d='M4 17v3h16v-3'/></svg>"+h(T("Download project backup"))+"</button>":"")+
    (baseCanWrite&&!sharedMode&&profile?"<button role='menuitem' data-am='restore'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'><path d='M12 20V9M7.5 13.5L12 9l4.5 4.5'/><path d='M4 7V4h16v3'/></svg>"+h(T("Restore from backup"))+"</button>":"")+
    "<div class='am-sep'></div><button role='menuitem' class='am-out' data-am='out'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round'><path d='M15 4h4v16h-4'/><path d='M10 8l-4 4 4 4M6 12h10'/></svg>"+h(T("Sign out"))+"</button>";
  document.body.appendChild(m);
  const r=btn.getBoundingClientRect(); const rtl=document.documentElement.dir==="rtl";
  m.style.top=(r.bottom+8)+"px";
  if(rtl) m.style.left=Math.max(8,r.left)+"px"; else m.style.right=Math.max(8,innerWidth-r.right)+"px";
  { const mb=m.getBoundingClientRect(); if(mb.right>innerWidth-8){ m.style.right="8px"; m.style.left="auto"; } if(mb.left<8){ m.style.left="8px"; m.style.right="auto"; } }
  btn.setAttribute("aria-expanded","true");
  const first=m.querySelector("button"); if(first) first.focus();
  m.addEventListener("click",async e=>{ const b=e.target.closest("[data-am]"); if(!b) return; const k=b.dataset.am; closeAccountMenu();
    if(k==="edit") guard(editAccount); else if(k==="terms") showTerms(); else if(k==="brand") editBrand(); else if(k==="backup") guard(backupProject); else if(k==="restore") pickBackup(); else signOutDialog(); });
  m.addEventListener("keydown",e=>{ const its=[...m.querySelectorAll("button")]; const i=its.indexOf(document.activeElement);
    if(e.key==="ArrowDown"){ e.preventDefault(); its[(i+1)%its.length].focus(); } else if(e.key==="ArrowUp"){ e.preventDefault(); its[(i+its.length-1)%its.length].focus(); } else if(e.key==="Escape"){ closeAccountMenu(); btn.focus(); } });
  setTimeout(()=>{ const away=e=>{ if(!m.contains(e.target)&&!e.target.closest("[data-act=account]")){ closeAccountMenu(); document.removeEventListener("pointerdown",away,true); } }; document.addEventListener("pointerdown",away,true); },0);
}
function signOutDialog(){
  const body="<div class='so-art' aria-hidden='true'><svg width='54' height='54' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.6' stroke-linecap='round'><path d='M15 4h4v16h-4'/><path class='so-arrow' d='M10 8l-4 4 4 4M6 12h10'/></svg></div>"+
    "<p>"+h(T("You sign in to B.A.B.Y Engineering with your Claude account. To sign out, sign out of Claude:"))+"</p>"+
    "<ol class='so-steps'><li>"+h(T("Open claude.ai (the button below opens it)."))+"</li><li>"+h(T("Click your name or initials in the bottom-left corner."))+"</li><li>"+h(T("Choose “Log out”."))+"</li></ol>"+
    "<p class='hint'>"+h(T("Closing this tab does not sign you out. On a shared computer, always sign out so nobody else can open your projects."))+"</p>";
  const m=modalShell(T("Sign out"),body,{ok:T("Open Claude to sign out"),cancel:T("Stay signed in")});
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  // a real link (not window.open) so it also works inside the claude.ai page sandbox
  const ok=m.box.querySelector("[data-ok]"); const a=document.createElement("a"); a.className=ok.className; a.href="https://claude.ai/"; a.target="_blank"; a.rel="noopener noreferrer"; a.textContent=ok.textContent; a.setAttribute("data-ok",""); ok.replaceWith(a);
  a.addEventListener("click",()=>{ setTimeout(()=>{ m.close(); toast(T("Claude opened in a new tab. Sign out there.")); },50); });
}
Object.assign(ACT,{ account:(d,el)=>openAccountMenu(el||document.querySelector("[data-act=account]")) });
window.addEventListener("resize",()=>closeAccountMenu());
