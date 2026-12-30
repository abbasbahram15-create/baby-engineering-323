/* ============================================================
   v30 — material requests: data, switches, phone numbers
   Site data (never prices) under w/<siteKey>/x/:
     s   request lines = store moves type "req" (+ grp, job, appr, readyAt …)
     in  purchases on the way {pid,k,mat,unit,qty,sup,date,by,reqIds,recvQty}
     iv  invoice photos sent from the site app (the office collects them)
   Office data (prices): pchecks, invoices, supPays (+ purchases with pay/inv)
   Screens are in features23–25.
   ============================================================ */
let MR={inc:[],drops:[],checks:[],invs:[],pays:[],at:0};
const mrSiteKey=()=>view==="worker"&&wk?wk.key:(P&&P.siteKey);
const mrSiteCol=n=>"w/"+mrSiteKey()+"/x/"+n;
async function mrSiteGet(n){ if(!mrSiteKey()) return []; try{ const s=await db.collection(mrSiteCol(n)).get(); return s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ const w=view==="worker"&&wk; return siteKept(e,w?w[{in:"inc",iv:"drops"}[n]]:null); } }
async function loadMR(){
  if(!P||view==="worker") return; /* runs while a project opens, before the screen switches to it */ const g=async n=>{ try{ return await getAll(n); }catch(e){ return []; } }; const money=isPriceRole();
  const [inc,drops,checks,invs,pays]=await Promise.all([mrSiteGet("in"),mrSiteGet("iv"),money?g("pchecks"):[],money?g("invoices"):[],money?g("supPays"):[]]);
  if(P.siteKey){ try{ storeMoves=await loadStore(); }catch(e){} }
  if(money){ try{ await loadSiteMoney(); }catch(e){} }
  MR={inc,drops,checks,invs,pays,at:Date.now()};
  try{ await mrCollectDrops(); }catch(e){ console.warn("collect invoices",e); }
}
async function wkLoadMR(){ if(!(view==="worker"&&wk)) return; wk.inc=await mrSiteGet("in"); wk.drops=await mrSiteGet("iv"); }
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); try{ await loadMR(); }catch(e){ console.warn("loadMR",e); } }; }
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ await wkLoadMR(); render(); } }; }

// a place named in the viewer's language; the stored name if the place no longer exists
const mrLocLabel=m=>placeOf(m);
// every request line with where it is now (shared by both ways of showing requests)
/* a request line counts as bought once any purchase lists it (the "Bought" step); the engineer may then no longer cancel it or change it */
function mrIsBought(id){ const inc=view==="worker"&&wk?(wk.inc||[]):MR.inc; return inc.some(x=>(x.reqIds||[]).includes(id)); }
function mrState(){
  const st=storeState(); const today=today_();
  const lines=st.moves.filter(m=>m.type==="req").map(m=>({id:m.id,k:m.k,mat:m.mat,unit:m.unit,qty:num(m.qty),qty0:m.qty0,issued:st.issued[m.id]||0,needBy:m.needBy||"",createdAt:m.createdAt||0,
    status:m.status||"open",appr:m.appr,readyAt:m.readyAt||0,readyBy:m.readyBy||"",apprBy:m.apprBy||"",apprAt:m.apprAt||0,rejNote:m.rejNote||"",by:m.by||"",uid:m.uid||"",
    loc:m.loc||"",locName:mrLocLabel(m),job:m.job||null,grp:m.grp||m.id,note:m.note||"",role:m.role||""}));
  const stock={}; st.M.forEach(e=>{ stock[e.k]=e.stock; });
  const inc=view==="worker"&&wk?(wk.inc||[]):MR.inc; const way={}; inc.forEach(x=>{ const r=num(x.qty)-num(x.recvQty); if(r>1e-9) way[x.k]=(way[x.k]||0)+r; });
  const alloc=mrAllocate(lines,stock,way); const status={}, late=new Set(), byGrp=new Map();
  lines.forEach(l=>{ const s=mrLineStatus(l,alloc[l.id]); status[l.id]=s; if(mrIsLate(s,l.needBy,today)) late.add(l.id);
    let g=byGrp.get(l.grp); if(!g){ g={grp:l.grp,lines:[],needBy:l.needBy,by:l.by,uid:l.uid,createdAt:l.createdAt,job:l.job,locName:l.locName,note:l.note}; byGrp.set(l.grp,g); } g.lines.push(l); });
  return {lines,alloc,status,late,byGrp,stock,way,inc,st};
}

/* ---------------- the two switches (project manager) ---------------- */
function mrTabOn(){ if(view==="worker"&&wk) return !(wk.data&&wk.data.mrTab===false); return !P||P.mrTab!==false; }
function mrStepsOn(){ if(view==="worker"&&wk) return !(wk.data&&wk.data.mrSteps===false); return !P||P.mrSteps!==false; }
async function mrSwitch(el){ if(!canManage()){ render(); return; } const k=el.dataset.k, v=!!el.checked; const otherOn=k==="mrTab"?mrStepsOn():mrTabOn();
  if(!v&&!otherOn){ el.checked=true; toast(T("Keep at least one of the two on")); return; }
  P[k]=v; await projDoc().update({[k]:v}); await publishSite().catch(()=>{}); if(k==="mrTab"&&!v&&tab==="mreq") tab="control"; render(); }

/* ---------------- phone numbers (WhatsApp) ---------------- */
function mrPhoneOk(ph){ const d=String(ph||"").replace(/[^\d+]/g,""); if(!d) return true; if(d.startsWith("+")) return d.replace(/\D/g,"").length>=8; if(d.startsWith("00")) return d.length>=10; return !d.startsWith("0")&&d.length>=11; }
function mrPhoneOf(id){ if(view==="worker"&&wk){ const d=wk.data||{}; const m=(d.members||[]).find(x=>x.id===id)||(d.contacts||[]).find(x=>x.id===id); return m&&m.phone||""; }
  if(id==="owner") return P&&P.ownerPhone||""; const m=allPeople().find(x=>x.id===id); return m&&m.phone||""; }
// office people the site app may need to message (no prices: names, jobs, phones and what they can do)
function mrContacts(){ if(!P) return []; const out=[]; const can=ps=>({approve:ps.includes("mrApprove"),buy:ps.includes("buy"),cash:ps.includes("cash")||ps.includes("supPay")});
  const ownerName=P.ownerName||((!P.teamKey||P.teamOwner===uid)&&profile?profile.name:"")||"";
  out.push({id:"owner",name:ownerName,job:"pm",phone:P.ownerPhone||"",can:{approve:true,buy:true,cash:true}});
  members.filter(m=>!memberIsSite(m)).forEach(m=>{ out.push({id:m.id,name:m.name||m.username,job:m.job||m.role||"",phone:m.phone||"",can:can(permsOf(m))}); });
  return out; }
async function mrSaveMyPhone(){ const ph=((document.getElementById("mrMyPhone")||{}).value||"").trim();
  if(!mrPhoneOk(ph)) return toast(T("Add the country code, for example +964 750 123 4567"));
  if(meMem){ await personUpdate(meMem,{phone:ph}); meMem.phone=ph; } else { P.ownerPhone=ph; P.ownerName=profile?profile.name:""; await projDoc().update({ownerPhone:ph,ownerName:P.ownerName}); }
  await publishSite().catch(()=>{}); toast(T("Saved")); render(); }

// card at the top of the Team tab: your own phone, and the two switches for the project manager
function mrTeamCard(){ if(!P||adminViewing||sharedMode||!baseCanWrite) return ""; const man=canManage(); const ph=meMem?(meMem.phone||""):(P.ownerPhone||"");
  let s="<div class='card mr-set'><div class='card-h'><h3>"+h(T("Material requests"))+"</h3></div><div class='row-fields'><label class='fld w-sm'><span>"+h(T("Your phone for WhatsApp (with country code)"))+"</span><input id='mrMyPhone' type='tel' inputmode='tel' class='notr' dir='ltr' value='"+h(ph)+"' placeholder='+964 750 123 4567'></label><button class='btn ghost' data-act='mrMyPhone'>"+h(T("Save"))+"</button></div>";
  if(man) s+="<label class='chk'><input type='checkbox' data-chg='mrSwitch' data-k='mrTab'"+(mrTabOn()?" checked":"")+"> "+h(T("Show the Material requests tab"))+"</label><label class='chk'><input type='checkbox' data-chg='mrSwitch' data-k='mrSteps'"+(mrStepsOn()?" checked":"")+"> "+h(T("Show request steps inside Store, Purchases and Tasks"))+"</label><p class='hint'>"+h(T("Both show the same requests. Switching one off hides it without losing anything."))+"</p>";
  return s+"</div>"; }
{ const _rt=renderTeamTab; renderTeamTab=function(){ return mrTeamCard()+_rt(); }; }
// the app already runs every action inside guard(); wrapping again would be refused as "busy"
Object.assign(ACT,{ mrMyPhone:()=>mrSaveMyPhone() });
Object.assign(CHG,{ mrSwitch:el=>mrSwitch(el) });
