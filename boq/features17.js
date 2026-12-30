//@{full
/* ============================================================
   v28 — GUARANTEES & DEADLINES
   Bank letters of guarantee, bonds, insurance, permits, licences
   and retention release, with expiry alerts and what they cost.
   Lives in the project (priced data) — shown in Progress & payments
   and across all projects from the company overview.
   ============================================================ */
let guar=[];
const GK=[["bid","Bid bond (initial guarantee)","🏦"],["advance","Advance payment guarantee","🏦"],["perf","Performance guarantee","🏦"],["maint","Maintenance guarantee","🏦"],["retention","Retention release","💰"],["insurance","Insurance (contractor's all risks)","🛡"],["permit","Building permit","📄"],["license","Contractor classification ID","📄"],["other","Other deadline","📌"]];
const GKL=k=>(GK.find(x=>x[0]===k)||GK[GK.length-1]);
const G_ST={active:["warn","Active"],released:["ok","Released / returned"],called:["bad","Called by the client"],done:["ok","Done"]};
const gIsBank=k=>["bid","advance","perf","maint"].indexOf(k)>=0;
const canSeeG=()=>(hasPerm("certs")||hasPerm("cash"))&&hasPerm("prices");
const canEditG=()=>(hasPerm("certsEdit")||hasPerm("cashEdit"))&&baseCanWrite&&!sharedMode&&!adminViewing;
//@}
const dayN=s=>Math.floor((Date.parse(s+"T12:00:00")||0)/864e5);
//@{full
const daysLeft=x=>x.exp?dayN(x.exp)-dayN(today_()):null;
function gCost(x){ const from=x.issue||x.exp; if(!gIsBank(x.kind)||!from) return num(x.fee); const end=x.status==="active"?today_():(x.closedOn||today_()); const days=Math.max(0,dayN(end)-dayN(from)); return num(x.amount)*num(x.commPct)/100*days/365+num(x.fee); }
function gMargin(x){ return x.status==="active"&&gIsBank(x.kind)?num(x.amount)*num(x.margin)/100:0; }
function retentionHeld(){ try{ const last=certs.filter(c=>c.status==="issued").sort((a,b)=>b.no-a.no)[0]; if(!last) return null; const p=certPairs(last).S.retention; return p&&!conBad()?{no:last.no,p:pR(p)}:null; }catch(e){ return null; } }
function gChip(x){ if(x.status!=="active") { const s=G_ST[x.status]||G_ST.done; return "<span class='chip "+s[0]+"'>"+h(T(s[1]))+"</span>"; }
  const d=daysLeft(x); if(d==null) return "<span class='chip muted'>"+h(T("No date"))+"</span>";
  if(d<0) return "<span class='chip bad'>"+h(x.kind==="retention"?T("Due — ask the client"):T("Expired {0} days ago").replace("{0}",-d))+"</span>";
  return "<span class='chip "+(d<=30?"warn":"ok")+"'>"+h(d===0?T("Today"):T("{0} days left").replace("{0}",d))+"</span>"; }
function guarCard(){
  if(!P||!canSeeG()) return "";
  const act=guar.filter(x=>x.status==="active"); const ed=canEditG();
  const tot=act.filter(x=>gIsBank(x.kind)).reduce((a,x)=>pAdd(a,pOf(x.amount,x.cur)),pZ()), mg=act.reduce((a,x)=>pAdd(a,pOf(gMargin(x),x.cur)),pZ()), cost=guar.reduce((a,x)=>pAdd(a,pOf(gCost(x),x.cur)),pZ());
  const next=act.filter(x=>x.exp).sort((a,b)=>a.exp<b.exp?-1:1)[0]; const rh=retentionHeld();
  let s="<div class='card g-card'><div class='card-h'><h3>"+h(T("Guarantees & deadlines"))+"</h3><span class='grow'></span>"+(guar.length&&downloadsCap?"<button class='btn small ghost' data-act='guarPrint'>"+ICO.print+h(T("Print register"))+"</button>":"")+(ed?"<button class='btn small' data-act='guarAdd'>＋ "+h(T("Add guarantee or deadline"))+"</button>":"")+"</div>";
  if(!guar.length&&!rh) return s+"<p class='hint'>"+h(T("Keep your bank letters of guarantee (bid, advance payment, performance), insurance, building permit and retention release dates here. You get a warning 30 days before anything expires, and you see what the guarantees cost you."))+"</p></div>";
  s+="<div class='sum-strip'><div><span>"+h(T("Active bank guarantees"))+"</span><b class='num'>"+fmtPair(tot)+"</b><em>"+act.filter(x=>gIsBank(x.kind)).length+" "+h(T("open"))+"</em></div>"+
    "<div><span>"+h(T("Cash margin held by banks"))+"</span><b class='num'>"+fmtPair(mg)+"</b></div><div><span>"+h(T("Bank charges so far"))+"</span><b class='num'>"+fmtPair(cost)+"</b></div>"+
    "<div><span>"+h(T("Next to expire"))+"</span><b class='num'>"+(next?h(fmtDate(Date.parse(next.exp))):"—")+"</b><em>"+(next?h(T(GKL(next.kind)[1])):"")+"</em></div></div>";
  if(rh&&!pZero(rh.p)) s+="<p class='hint'>💰 "+h(T("Retention held by the client so far (IPC {0})").replace("{0}",rh.no))+": <b class='num'>"+fmtPair(rh.p)+"</b>"+(guar.some(x=>x.kind==="retention")?"":" — "+h(T("add a “Retention release” date so you are reminded to ask for it.")))+"</p>";
  const list=guar.slice().sort((a,b)=>(a.status==="active"?0:1)-(b.status==="active"?0:1)||String(a.exp||"9").localeCompare(String(b.exp||"9")));
  s+="<div class='g-list'>"+list.map(x=>{ const k=GKL(x.kind); return "<div class='gu-row "+oneOf(x.status,Object.keys(G_ST),"active")+"'><div class='g-ic'>"+k[2]+"</div><div class='g-main'><b>"+h(T(k[1]))+"</b>"+(x.ref?" <span class='num muted'>"+h(x.ref)+"</span>":"")+
      "<span class='muted small'>"+h([x.bank,x.benef?T("for")+" "+x.benef:"",x.issue?T("issued")+" "+fmtDate(Date.parse(x.issue)):"",x.exp?(x.kind==="retention"?T("release on"):T("expires"))+" "+fmtDate(Date.parse(x.exp)):"",(x.hist||[]).length?T("extended {0}×").replace("{0}",x.hist.length):""].filter(Boolean).join(" · "))+"</span>"+(x.note?"<span class='small'>"+h(x.note)+"</span>":"")+"</div>"+
      "<div class='g-amt'>"+(num(x.amount)?"<b class='num'>"+fmtPair(pOf(x.amount,x.cur))+"</b>":"")+(gIsBank(x.kind)&&(num(x.commPct)||num(x.fee))?"<span class='muted small'>"+h(T("cost"))+" "+fmtPair(pOf(gCost(x),x.cur))+"</span>":"")+(gMargin(x)?"<span class='muted small'>"+h(T("margin"))+" "+fmtPair(pOf(gMargin(x),x.cur))+"</span>":"")+"</div>"+
      "<div class='g-st'>"+gChip(x)+(ed?"<div class='btn-row'>"+(x.status==="active"?"<button class='btn small ghost' data-act='guarExt' data-id='"+h(x.id)+"'>"+h(T(x.kind==="retention"?"Change date":"Extend"))+"</button><button class='btn small ghost' data-act='guarClose' data-id='"+h(x.id)+"'>"+h(T(gIsBank(x.kind)?"Released":"Done"))+"</button>":"")+"<button class='icon-btn' data-act='guarEdit' data-id='"+h(x.id)+"' aria-label='Edit'>✎</button></div>":"")+"</div></div>"; }).join("")+"</div></div>";
  return s;
}
function guarForm(x){
  const e=x||{kind:"perf",cur:baseCur(),status:"active",issue:today_(),commPct:2,margin:10};
  const curOpts=["IQD","USD"].map(c=>"<option value='"+c+"'"+(normCur(e.cur)===c?" selected":"")+">"+curOptLabel(c)+"</option>").join("");
  const body="<div class='row-fields'><label class='fld'><span>"+h(T("Type"))+"</span><select id='gK'>"+GK.map(k=>"<option value='"+k[0]+"'"+(e.kind===k[0]?" selected":"")+">"+h(T(k[1]))+"</option>").join("")+"</select></label><label class='fld w-sm'><span>"+h(T("Reference no."))+"</span><input id='gRef' value='"+h(e.ref||"")+"'></label></div>"+
    "<div class='row-fields'><label class='fld'><span id='gBankL'>"+h(T("Bank / issuer"))+"</span><input id='gBank' value='"+h(e.bank||"")+"' placeholder='"+h(T("e.g. Rafidain Bank, Erbil branch"))+"'></label><label class='fld'><span>"+h(T("In favour of"))+"</span><input id='gBen' value='"+h(e.benef||P.client||"")+"'></label></div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Amount"))+"</span><input type='number' step='any' id='gAmt' value='"+h(e.amount||"")+"'></label><label class='fld w-sm'><span>"+h(T("Currency"))+"</span><select id='gCur'>"+curOpts+"</select></label><label class='fld w-sm'><span>"+h(T("Issue date"))+"</span><input type='date' id='gIss' value='"+h(e.issue||"")+"'></label><label class='fld w-sm'><span id='gExpL'>"+h(T("Expiry date"))+"</span><input type='date' id='gExp' value='"+h(e.exp||"")+"'></label></div>"+
    "<div class='row-fields' id='gBankF'><label class='fld w-sm'><span>"+h(T("Bank commission % per year"))+"</span><input type='number' step='any' id='gCom' value='"+h(e.commPct||0)+"'></label><label class='fld w-sm'><span>"+h(T("Fixed fees"))+"</span><input type='number' step='any' id='gFee' value='"+h(e.fee||0)+"'></label><label class='fld w-sm'><span>"+h(T("Cash margin %"))+"</span><input type='number' step='any' id='gMar' value='"+h(e.margin||0)+"'></label></div>"+
    "<label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='gNote' value='"+h(e.note||"")+"'></label>"+
    (x?"<label class='fld w-sm'><span>"+h(T("Status"))+"</span><select id='gSt'>"+Object.keys(G_ST).map(k=>"<option value='"+k+"'"+(e.status===k?" selected":"")+">"+h(T(G_ST[k][1]))+"</option>").join("")+"</select></label>":"");
  const m=modalShell(T(x?"Edit":"Add guarantee or deadline"),body,{ok:T("Save"),wide:true}); const $=q=>m.box.querySelector(q);
  if(x){ const f=m.box.querySelector(".modal-f"); if(f) f.insertAdjacentHTML("afterbegin","<button class='btn danger-ghost' data-del style='margin-inline-end:auto'>"+h(T("Delete"))+"</button>"); }
  const sync=()=>{ const k=$("#gK").value, bank=gIsBank(k); $("#gBankF").hidden=!bank; $("#gBankL").textContent=T(k==="insurance"?"Insurance company":k==="permit"||k==="license"?"Issued by":"Bank / issuer"); $("#gExpL").textContent=T(k==="retention"?"Release date":"Expiry date"); };
  $("#gK").onchange=sync; sync(); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  const del=m.box.querySelector("[data-del]"); if(del) del.onclick=async()=>{ m.close(); if(!await confirmBox(T("Delete this record?"),"<p>"+h(T(GKL(x.kind)[1]))+" "+h(x.ref||"")+"</p>",T("Delete"))) return; guard(async()=>{ await pdoc("guar",x.id).delete(); guar=guar.filter(y=>y.id!==x.id); logAct("Deleted guarantee",T(GKL(x.kind)[1])+" "+(x.ref||"")); render(); }); };
  $("[data-ok]").onclick=()=>{ const d={kind:$("#gK").value,ref:$("#gRef").value.trim(),bank:$("#gBank").value.trim(),benef:$("#gBen").value.trim(),amount:num($("#gAmt").value),cur:normCur($("#gCur").value),issue:$("#gIss").value,exp:$("#gExp").value,note:$("#gNote").value.trim()};
    if(gIsBank(d.kind)){ d.commPct=num($("#gCom").value); d.fee=num($("#gFee").value); d.margin=num($("#gMar").value); } else { d.commPct=0; d.margin=0; d.fee=0; }
    if(!d.exp&&d.kind!=="other") return toast(T("Enter the date"));
    if(x){ d.status=$("#gSt").value; if(d.status!=="active"&&x.status==="active") d.closedOn=today_(); }
    m.close(); guard(async()=>{ if(x){ await pdoc("guar",x.id).update(d); Object.assign(x,d); } else { Object.assign(d,{status:"active",hist:[],by:profile?profile.username:"",createdAt:Date.now()}); const r=await pcol("guar").add(d); guar.push(Object.assign({id:r.id},d)); }
      logAct(x?"Edited guarantee":"Added guarantee",T(GKL(d.kind)[1])+" "+(d.ref||"")+(d.exp?" · "+d.exp:"")); render(); toast(T("Saved")); }); };
}
async function guarExt(id){ const x=guar.find(y=>y.id===id); if(!x) return;
  const f=await openModal({title:T(x.kind==="retention"?"Change date":"Extend")+" — "+T(GKL(x.kind)[1]),ok:T("Save"),fields:[{name:"exp",label:x.kind==="retention"?"Release date":"New expiry date",type:"date",value:x.exp?addDays(x.exp,x.kind==="retention"?30:90):addDays(today_(),90)},{name:"fee",label:gIsBank(x.kind)?"Extension fee (optional)":"Note (optional)",type:gIsBank(x.kind)?"number":"text",step:"any"}]});
  if(!f||!f.exp) return; const hist=(x.hist||[]).concat([{from:x.exp||"",to:f.exp,at:Date.now(),by:profile?profile.username:""}]); const upd={exp:f.exp,hist};
  if(gIsBank(x.kind)) upd.fee=num(x.fee)+num(f.fee); else if(f.fee) upd.note=f.fee;
  await pdoc("guar",x.id).update(upd); Object.assign(x,upd); logAct("Extended guarantee",T(GKL(x.kind)[1])+" "+(x.ref||"")+" → "+f.exp); render(); toast(T("Saved")); }
async function guarClose(id){ const x=guar.find(y=>y.id===id); if(!x) return; const bank=gIsBank(x.kind);
  if(!await confirmBox(T(bank?"Mark as released?":"Mark as done?"),"<p>"+h(T(GKL(x.kind)[1]))+" "+h(x.ref||"")+"</p><p class='hint'>"+h(T(bank?"Use this when the client returns the letter or the bank cancels it. Its cash margin is no longer counted.":"It stays in the register as done."))+"</p>",T(bank?"Released":"Done"))) return;
  const upd={status:bank?"released":"done",closedOn:today_()}; await pdoc("guar",x.id).update(upd); Object.assign(x,upd); logAct("Guarantee closed",T(GKL(x.kind)[1])+" "+(x.ref||"")); render(); }
function guarRows(list,withProj){ return list.map(x=>withCurs(x.__curs||null,()=>"<tr>"+(withProj?"<td>"+h(x.__p||"")+"</td>":"")+"<td>"+h(T(GKL(x.kind)[1]))+"</td><td>"+h(x.ref||"")+"</td><td>"+h(x.bank||"")+"</td><td class='r'>"+(num(x.amount)?h(fmtPair(pOf(x.amount,x.cur))):"")+"</td><td>"+h(dayTx(x.issue))+"</td><td>"+h(dayTx(x.exp))+"</td><td>"+h(T((G_ST[x.status]||G_ST.done)[1]))+"</td><td class='r'>"+(gIsBank(x.kind)?h(fmtPair(pOf(gCost(x),x.cur))):"")+"</td></tr>")).join(""); }
function guarDoc(list,title,withProj){ const rtl=isRTL();
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+h(title)+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:24px 30px}@page{size:A4 landscape;margin:12mm}"+LH_CSS+"h1{font-size:19px}table{width:100%;border-collapse:collapse;font-size:11.5px}th,td{border:1px solid #c9d2dc;padding:5px 7px;text-align:start}th{background:#eef3f8}.r{text-align:end}</style></head><body>"+letterheadHtml()+
    "<h1>"+h(title)+"</h1><p>"+h(fmtDate(Date.now()))+"</p><table><thead><tr>"+(withProj?"<th>"+h(T("Project"))+"</th>":"")+"<th>"+h(T("Type"))+"</th><th>"+h(T("Reference no."))+"</th><th>"+h(T("Bank / issuer"))+"</th><th class='r'>"+h(T("Amount"))+"</th><th>"+h(T("Issue date"))+"</th><th>"+h(T("Expiry date"))+"</th><th>"+h(T("Status"))+"</th><th class='r'>"+h(T("Bank charges"))+"</th></tr></thead><tbody>"+guarRows(list,withProj)+"</tbody></table></body></html>"; }
async function saveGuarDoc(list,title,withProj){ if(!downloadsCap) return; try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+title)+".html",data:new Blob([latinDigits(guarDoc(list,title,withProj))],{type:"text/html"})}); toast(T("Ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } }
/* company-wide register */
async function guarAll(){
  const m=modalShell(T("Guarantees — all projects"),"<div id='gaOut'><div class='loading'><div class='spinner'></div> "+h(T("Loading…"))+"</div></div>",{ok:T("Close"),wide:true}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close);
  const list=projects.filter(p=>(p.kind==="project"||p.kind==="teamref")&&!p.gone); const all=[];
  for(const p of list){ try{ const root=rootOf(p); let ok=true; if(p.kind==="teamref"){ const mm=await db.doc(root).get(); const meta=mm.exists?mm.data():{}; if(meta.teamOwner!==uid){ const mem=(await db.collection(root+"/members").get()).docs.map(d=>d.data()); const me=mem.find(x=>x.uid===uid); const pr=new Set(me?permsOf(me):[]); ok=pr.has("prices")&&(pr.has("certs")||pr.has("cash")); } }
      if(!ok) continue; const s=await db.collection(root+"/guar").get(); s.docs.forEach(d=>all.push(Object.assign({id:d.id,__p:p.name||"",__curs:projCurs(p)},d.data()))); }catch(e){} }
  const act=all.filter(x=>x.status==="active"); const soon=act.filter(x=>{ const d=daysLeft(x); return d!=null&&d<=30; });
  const gm=(x,v)=>mOf(pOf(v,x.cur),{curs:x.__curs}); const tot=act.filter(x=>gIsBank(x.kind)).reduce((a,x)=>mAdd(a,gm(x,x.amount)),{}), mg=act.reduce((a,x)=>mAdd(a,gm(x,gMargin(x))),{}), cost=all.reduce((a,x)=>mAdd(a,gm(x,gCost(x))),{});
  const rows=all.slice().sort((a,b)=>(a.status==="active"?0:1)-(b.status==="active"?0:1)||String(a.exp||"9").localeCompare(String(b.exp||"9")));
  $("#gaOut").innerHTML=(all.length?"<div class='sum-strip'><div><span>"+h(T("Active bank guarantees"))+"</span><b class='num'>"+fmtM(tot)+"</b></div><div><span>"+h(T("Cash margin held by banks"))+"</span><b class='num'>"+fmtM(mg)+"</b></div><div><span>"+h(T("Bank charges so far"))+"</span><b class='num'>"+fmtM(cost)+"</b></div><div><span>"+h(T("Expiring in 30 days"))+"</span><b class='num "+(soon.length?"warn-t":"")+"'>"+soon.length+"</b></div></div>"+
    "<div class='tbl-wrap'><table><thead><tr><th>"+h(T("Project"))+"</th><th>"+h(T("Type"))+"</th><th>"+h(T("Bank / issuer"))+"</th><th class='r'>"+h(T("Amount"))+"</th><th>"+h(T("Expiry date"))+"</th><th></th></tr></thead><tbody>"+rows.map(x=>withCurs(x.__curs,()=>"<tr><td>"+h(x.__p)+"</td><td>"+h(T(GKL(x.kind)[1]))+(x.ref?" <span class='muted small num'>"+h(x.ref)+"</span>":"")+"</td><td>"+h(x.bank||"")+"</td><td class='r num'>"+(num(x.amount)?fmtPair(pOf(x.amount,x.cur)):"")+"</td><td class='num'>"+(x.exp?h(fmtDate(Date.parse(x.exp))):"")+"</td><td>"+gChip(x)+"</td></tr>")).join("")+"</tbody></table></div>"+
    (downloadsCap?"<div class='btn-row'><button class='btn small ghost' id='gaPrint'>"+ICO.print+h(T("Print register"))+"</button></div>":"")
    :"<p class='hint'>"+h(T("No guarantees recorded yet. Add them in each project under Progress & payments."))+"</p>");
  const pb=$("#gaPrint"); if(pb) pb.onclick=()=>saveGuarDoc(rows,T("Guarantees — all projects"),true);
}
/* wiring */
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); try{ guar=canSeeG()?await getAll("guar"):[]; }catch(e){ guar=[]; } }; }
{ const _op=openProject; openProject=async function(id){ guar=[]; return _op(id); }; }
{ const _rs=renderSite; renderSite=function(){ const s=_rs(); const g=guarCard(); if(!g) return s; const i=s.indexOf("<div class='card cl-card"); return i>0?s.slice(0,i)+g+s.slice(i):s+g; }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||!canSeeG()) return A; try{
  guar.filter(x=>x.status==="active"&&x.exp).forEach(x=>{ const d=daysLeft(x); const nm=T(GKL(x.kind)[1])+(x.ref?" "+x.ref:"");
    if(d<0) A.push({lvl:x.kind==="retention"?"warn":"bad",t:(x.kind==="retention"?T("Retention can be released"):T("Expired"))+": "+nm,d:fmtDate(Date.parse(x.exp))+(x.bank?" · "+x.bank:""),go:{tab:"site"}});
    else if(d<=30) A.push({lvl:"warn",t:T("Expires in {0} days").replace("{0}",d)+": "+nm,d:fmtDate(Date.parse(x.exp))+(x.bank?" · "+x.bank:""),go:{tab:"site"}}); });
  }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
{ const _ov=overviewHtml; overviewHtml=function(){ const s=_ov(); if(!s||!projects.some(p=>(p.kind==="project"||p.kind==="teamref")&&!p.gone&&homeSees(p,"guar"))) return s; return s.replace("data-act='dailySum'>","data-act='dailySum'>").replace(/(<button class='btn small' data-act='dailySum'>[^<]*<\/button>)/,"$1<button class='btn small ghost' data-act='guarAll'>🏦 "+h(T("Guarantees"))+"</button>"); }; }
Object.assign(ACT,{ guarAdd:()=>guarForm(), guarEdit:d=>{ const x=guar.find(y=>y.id===d.id); if(x) guarForm(x); }, guarExt:d=>guarExt(d.id), guarClose:d=>guarClose(d.id),
  guarPrint:()=>saveGuarDoc(guar,T("Guarantees & deadlines")+" — "+P.name,false), guarAll:()=>guarAll() });
["guarAdd","guarEdit","guarExt","guarClose","guarPrint","guarAll"].forEach(a=>RO_ACTS.add(a));

//@}