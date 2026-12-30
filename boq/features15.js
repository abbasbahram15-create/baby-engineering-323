/* ============================================================
   v27 — RFIs (questions to the PM / consultant) and material
   approvals (submittals). Raised from the site app or the office,
   answered by the office or by the client / consultant through the
   client portal. Stored in the site space (no prices).
   ============================================================ */
const RS0=()=>({rfi:[],sub:[]}); let RSm=RS0(); let rfiView="rfi";
const RS=()=>view==="worker"&&wk?(wk.RS||(wk.RS=RS0())):RSm;
async function loadRS(){ const b=siteBase(), was=view==="worker"&&wk&&wk.RS||{}; if(/undefined|null/.test(b)) return RS0(); const o=RS0(); await Promise.all(["rfi","sub"].map(async k=>{ try{ const s=await db.collection(b+k).get(); o[k]=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,c)=>(c.no||0)-(a.no||0)); }catch(e){ o[k]=siteKept(e,was[k]); } })); return o; }
const canRaise=()=>view==="worker"&&wk?(wkCan("siteReport")||wkCan("qc")||wkCan("safety")):(hasPerm("plan")&&baseCanWrite&&!sharedMode&&!adminViewing);
const canAnswer=()=>view!=="worker"&&hasPerm("planEdit")&&baseCanWrite&&!sharedMode&&!adminViewing;
const SUB_ST={submitted:["warn","Waiting for approval"],approved:["ok","Approved"],approvedNotes:["ok","Approved with comments"],rejected:["bad","Rejected"],resubmit:["bad","Revise and resubmit"]};
const toLabel=t=>T(t==="client"?"Client / consultant":"Project manager");
function rfiBody(){
  const R=RS(); const today=today_();
  const rOpen=R.rfi.filter(x=>x.status==="open"), sOpen=R.sub.filter(x=>x.status==="submitted");
  let s="<div class='toolbar'><div class='seg'><button class='"+(rfiView==="rfi"?"on":"")+"' data-act='rfiView' data-v='rfi'>"+h(T("RFIs"))+" <span class='num'>"+(rOpen.length?"("+rOpen.length+")":"")+"</span></button><button class='"+(rfiView==="sub"?"on":"")+"' data-act='rfiView' data-v='sub'>"+h(T("Material approvals"))+" <span class='num'>"+(sOpen.length?"("+sOpen.length+")":"")+"</span></button></div><span class='grow'></span>"+
    (canRaise()?(rfiView==="rfi"?"<button class='btn' data-act='rfiNew'>＋ "+h(T("Ask a question (RFI)"))+"</button>":"<button class='btn' data-act='subNew'>＋ "+h(T("Submit a material for approval"))+"</button>"):"")+(view!=="worker"&&downloadsCap?"<button class='btn ghost' data-act='rfiPrint'>"+ICO.print+h(T("Print register"))+"</button>":"")+(view==="worker"?"<button class='btn ghost' data-act='rfiRefresh' aria-label='Refresh'>↻</button>":"")+"</div>";
  if(rfiView==="rfi"){
    if(!R.rfi.length) return s+"<div class='empty-card'><h3>"+h(T("No RFIs yet"))+"</h3><p>"+h(T("When a drawing is unclear or two drawings disagree, ask here with a photo. The answer is kept with the question as a record."))+"</p></div>";
    return s+R.rfi.map(x=>{ const late=x.status==="open"&&x.due&&x.due<today;
      return "<div class='rfi "+oneOf(x.status,["open","answered","closed"],"closed")+(late?" late":"")+"'><div class='rfi-h'><b class='num'>RFI-"+h(String(x.no).padStart(3,"0"))+"</b><b>"+h(x.subject)+"</b><span class='chip "+(x.status==="open"?(late?"bad":"warn"):x.status==="answered"?"ok":"muted")+"'>"+h(T(x.status==="open"?(late?"Late":"Waiting for answer"):x.status==="answered"?"Answered":"Closed"))+"</span></div>"+
        "<p class='rfi-q'>"+h(x.question)+"</p><span class='muted small'>"+h([placeOf(x),T(x.trade||""),x.ref?T("Drawing")+": "+x.ref:"","@"+x.by,fmtDate(x.createdAt),T("to")+" "+toLabel(x.to),x.due?T("answer by")+" "+fmtDate(Date.parse(x.due)):""].filter(Boolean).join(" · "))+"</span>"+photoGrid(x.photos)+
        (x.answer?"<div class='rfi-a'><b>"+h(T("Answer"))+"</b> <span class='muted small'>"+h((x.answeredBy||"")+" · "+fmtDate(x.answeredAt))+"</span><p>"+h(x.answer)+"</p></div>":"")+
        "<div class='btn-row'>"+(x.status==="open"&&canAnswer()?"<button class='btn small' data-act='rfiAnswer' data-id='"+h(x.id)+"'>"+h(T("Answer"))+"</button>":"")+(x.status==="answered"&&(canAnswer()||x.uid===uid)?"<button class='btn small ghost' data-act='rfiClose' data-id='"+h(x.id)+"'>"+h(T("Close"))+"</button>":"")+(x.status==="open"&&x.to!=="client"&&canAnswer()&&P&&P.clientKey?"<button class='btn small ghost' data-act='rfiToClient' data-id='"+h(x.id)+"'>"+h(T("Send to client / consultant"))+"</button>":"")+"</div></div>"; }).join("");
  }
  if(!R.sub.length) return s+"<div class='empty-card'><h3>"+h(T("No material approvals yet"))+"</h3><p>"+h(T("Before buying tiles, paint, doors or any finish, submit the sample or catalogue with photos. Buy only after it is approved."))+"</p></div>";
  return s+R.sub.map(x=>{ const st=SUB_ST[x.status]||SUB_ST.submitted; const late=x.status==="submitted"&&x.due&&x.due<today;
    return "<div class='rfi "+oneOf(x.status,Object.keys(SUB_ST),"submitted")+(late?" late":"")+"'><div class='rfi-h'><b class='num'>MA-"+h(String(x.no).padStart(3,"0")+(x.rev?" rev "+x.rev:""))+"</b><b>"+h(x.title)+"</b><span class='chip "+(late?"bad":st[0])+"'>"+h(T(late?"Late":st[1]))+"</span></div>"+
      "<span class='muted small'>"+h([T(x.trade||""),x.maker?T("Supplier / maker")+": "+x.maker:"",x.spec?T("Spec / drawing")+": "+x.spec:"","@"+x.by,fmtDate(x.createdAt),T("to")+" "+toLabel(x.to),x.due?T("answer by")+" "+fmtDate(Date.parse(x.due)):""].filter(Boolean).join(" · "))+"</span>"+(x.note?"<p class='rfi-q'>"+h(x.note)+"</p>":"")+photoGrid(x.photos)+
      (x.response||x.status!=="submitted"?"<div class='rfi-a'><b>"+h(T(st[1]))+"</b> <span class='muted small'>"+h((x.respondedBy||"")+" · "+fmtDate(x.respondedAt))+"</span>"+(x.response?"<p>"+h(x.response)+"</p>":"")+"</div>":"")+
      "<div class='btn-row'>"+(x.status==="submitted"&&canAnswer()?"<button class='btn small' data-act='subAnswer' data-id='"+h(x.id)+"'>"+h(T("Approve or reject"))+"</button>":"")+((x.status==="rejected"||x.status==="resubmit")&&canRaise()&&!R.sub.some(y=>y.prevId===x.id)?"<button class='btn small' data-act='subResub' data-id='"+h(x.id)+"'>"+h(T("Resubmit"))+"</button>":"")+(x.status==="submitted"&&x.to!=="client"&&canAnswer()&&P&&P.clientKey?"<button class='btn small ghost' data-act='subToClient' data-id='"+h(x.id)+"'>"+h(T("Send to client / consultant"))+"</button>":"")+"</div></div>"; }).join("");
}
async function ensureSiteForRfi(){ if(view==="worker") return true; if(!P.siteKey){ if(!hasPerm("planEdit")&&!hasPerm("team")) return false; await ensureSiteKey(); await publishSite().catch(()=>{}); } return true; }
const nextNo=list=>list.reduce((a,x)=>Math.max(a,num(x.no)),0)+1;
function rfiForm(kind,prev){
  const locs=[{value:"p",label:T("Whole building")}].concat(qLocs().filter(o=>o.value!=="p")); const trades=["General"].concat(Object.keys(QC_TPL));
  const sub=kind==="sub"; const clientOk=view!=="worker"&&P&&P.clientKey;
  const body=(sub?"<label class='fld'><span>"+h(T("Material"))+"</span><input id='rTitle' value='"+h(prev?prev.title:"")+"' placeholder='"+h(T("e.g. Porcelain 60x60 Ankara Grey, brand X"))+"'></label><div class='row-fields'><label class='fld'><span>"+h(T("Supplier / maker"))+"</span><input id='rMaker' value='"+h(prev?prev.maker||"":"")+"'></label><label class='fld'><span>"+h(T("Spec / drawing"))+"</span><input id='rSpec' value='"+h(prev?prev.spec||"":"")+"' placeholder='"+h(T("e.g. Spec section 09 30 00"))+"'></label></div>"
      :"<label class='fld'><span>"+h(T("Subject"))+"</span><input id='rTitle' placeholder='"+h(T("e.g. Beam B12 level differs between drawings"))+"'></label><label class='fld'><span>"+h(T("Question"))+"</span><textarea id='rQ' rows='3'></textarea></label><label class='fld'><span>"+h(T("Drawing / reference (optional)"))+"</span><input id='rRef' placeholder='"+h(T("e.g. S-104 rev B"))+"'></label>")+
    "<div class='row-fields'>"+(sub?"":"<label class='fld'><span>"+h(T("Place"))+"</span><select id='rLoc'>"+locs.map(o=>"<option value='"+h(o.value)+"'>"+h(o.label)+"</option>").join("")+"</select></label>")+"<label class='fld'><span>"+h(T("Work"))+"</span><select id='rTrade'>"+trades.map(k=>"<option value='"+h(k)+"'"+(prev&&prev.trade===k?" selected":"")+">"+h(T(k))+"</option>").join("")+"</select></label><label class='fld w-sm'><span>"+h(T("Answer needed by"))+"</span><input type='date' id='rDue' value='"+addDays(today_(),sub?5:3)+"'></label>"+
    (clientOk?"<label class='fld'><span>"+h(T("Ask"))+"</span><select id='rTo'><option value='pm'>"+h(T("Project manager"))+"</option><option value='client'>"+h(T("Client / consultant"))+"</option></select></label>":"")+"</div>"+
    (sub?"<label class='fld'><span>"+h(T("Notes (optional)"))+"</span><input id='rNote' value='"+h(prev?"":"")+"' placeholder='"+h(prev?T("What changed since the last submission"):"")+"'></label>":"")+photoInput("rPh");
  const m=modalShell(T(sub?(prev?"Resubmit material":"Submit a material for approval"):"Ask a question (RFI)"),body,{ok:T(sub?"Submit":"Send question"),wide:true}); const $=q=>m.box.querySelector(q);
  let files=[]; if($("#rPh")) $("#rPh").onchange=e=>{ files=[...e.target.files]; $("#rPhN").textContent=files.length+" "+T("photos"); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); $("#rTitle").focus();
  $("[data-ok]").onclick=()=>{ const title=$("#rTitle").value.trim(); if(!title) return toast(T(sub?"Write the material":"Write the subject")); if(!sub&&!$("#rQ").value.trim()) return toast(T("Write the question"));
    const d=sub?{title,maker:$("#rMaker").value.trim(),spec:$("#rSpec").value.trim(),note:$("#rNote").value.trim(),trade:$("#rTrade").value,due:$("#rDue").value,to:$("#rTo")?$("#rTo").value:"pm",status:"submitted"}
      :{subject:title,question:$("#rQ").value.trim(),ref:$("#rRef").value.trim(),loc:$("#rLoc").value,trade:$("#rTrade").value,due:$("#rDue").value,to:$("#rTo")?$("#rTo").value:"pm",status:"open"};
    if(!sub) d.locName=placeEn(d.loc);
    if(prev){ d.prevId=prev.id; d.rev=num(prev.rev)+1; d.no=prev.no; }
    m.close(); guard(async()=>{ if(!await ensureSiteForRfi()) return toast(T("Site tracking is not started yet. Ask the project manager."));
      if(files.length){ toast(T("Uploading photos…")); d.photos=await uploadPhotos(files); }
      const col=sub?"sub":"rfi"; if(!d.no) d.no=nextNo(RS()[col]); const rec=Object.assign({},d,who_(),{createdAt:Date.now()}); const r=await db.collection(siteBase()+col).add(rec); rec.id=r.id; RS()[col].unshift(rec);
      if(P&&view!=="worker"){ logAct(sub?"Material submitted":"RFI raised",(sub?"MA-":"RFI-")+d.no+" · "+title); if(d.to==="client") publishClient().catch(()=>{}); }
      render(); toast(T(sub?"Submitted for approval":"Question sent")); }); };
}
async function rfiAnswer(id){ const x=RSm.rfi.find(y=>y.id===id); if(!x) return;
  const f=await openModal({title:"RFI-"+String(x.no).padStart(3,"0")+" — "+x.subject,ok:T("Send answer"),message:"<p>"+h(x.question)+"</p>",fields:[{name:"a",label:"Answer"}]});
  if(!f||!f.a.trim()) return; await db.doc(siteBase()+"rfi/"+x.id).update({answer:f.a.trim(),answeredBy:profile?profile.name:"",answeredAt:Date.now(),status:"answered"}); Object.assign(x,{answer:f.a.trim(),answeredBy:profile?profile.name:"",answeredAt:Date.now(),status:"answered"}); logAct("RFI answered","RFI-"+x.no); render(); }
async function subAnswer(id){ const x=RSm.sub.find(y=>y.id===id); if(!x) return;
  const f=await openModal({title:"MA-"+String(x.no).padStart(3,"0")+" — "+x.title,ok:T("Save decision"),fields:[{name:"st",label:"Decision",type:"select",value:"approved",options:["approved","approvedNotes","resubmit","rejected"].map(k=>({value:k,label:T(SUB_ST[k][1])}))},{name:"c",label:"Comments (optional)"}]});
  if(!f) return; const upd={status:f.st,response:f.c.trim(),respondedBy:profile?profile.name:"",respondedAt:Date.now()}; await db.doc(siteBase()+"sub/"+x.id).update(upd); Object.assign(x,upd); logAct("Material decision","MA-"+x.no+" · "+T(SUB_ST[f.st][1])); render(); }
async function rfiSet(col,id,upd){ const x=RS()[col].find(y=>y.id===id); if(!x) return; await db.doc(siteBase()+col+"/"+x.id).update(upd); Object.assign(x,upd); if(upd.to==="client") await publishClient().catch(()=>{}); render(); }
function rfiRegister(){ const rtl=isRTL(); const R=RSm; const row=(c)=>"<td>"+c.map(h).join("</td><td>")+"</td>";
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+h(T("RFI and material approval register"))+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:24px 30px}@page{size:A4 landscape;margin:12mm}"+LH_CSS+"h1{font-size:19px}h2{font-size:15px;margin-top:20px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #c9d2dc;padding:5px 7px;text-align:start;vertical-align:top}th{background:#eef3f8}</style></head><body>"+letterheadHtml()+
    "<h1>"+h(T("RFI and material approval register"))+" — "+h(P.name)+"</h1><h2>"+h(T("RFIs"))+"</h2><table><thead><tr>"+thNo()+"<th>"+h(T("Subject"))+"</th><th>"+h(T("Question"))+"</th><th>"+h(T("Raised"))+"</th><th>"+h(T("Answer"))+"</th><th>"+h(T("Status"))+"</th></tr></thead><tbody>"+
    R.rfi.slice().reverse().map(x=>"<tr>"+row(["RFI-"+String(x.no).padStart(3,"0"),x.subject,x.question,"@"+x.by+" · "+fmtDate(x.createdAt),(x.answer||"—")+(x.answeredAt?" ("+(x.answeredBy||"")+", "+fmtDate(x.answeredAt)+")":""),T(x.status==="open"?"Waiting for answer":x.status==="answered"?"Answered":"Closed")])+"</tr>").join("")+"</tbody></table>"+
    "<h2>"+h(T("Material approvals"))+"</h2><table><thead><tr>"+thNo()+"<th>"+h(T("Material"))+"</th><th>"+h(T("Supplier / maker"))+"</th><th>"+h(T("Submitted"))+"</th><th>"+h(T("Decision"))+"</th><th>"+h(T("Comments"))+"</th></tr></thead><tbody>"+
    R.sub.slice().reverse().map(x=>"<tr>"+row(["MA-"+String(x.no).padStart(3,"0")+(x.rev?" rev "+x.rev:""),x.title,x.maker||"","@"+x.by+" · "+fmtDate(x.createdAt),T((SUB_ST[x.status]||SUB_ST.submitted)[1])+(x.respondedAt?" ("+(x.respondedBy||"")+", "+fmtDate(x.respondedAt)+")":""),x.response||""])+"</tr>").join("")+"</tbody></table></body></html>"; }

/* ---- client portal: the client / consultant answers ---- */
{ const _cd=clientData; clientData=async function(){ const d=await _cd(); try{ if(!RSm.rfi.length&&!RSm.sub.length&&P.siteKey) RSm=await loadRS(); const pick=o=>Object.fromEntries(Object.entries(o).filter(([k])=>["id","no","subject","question","ref","locName","trade","due","createdAt","status","answer","answeredAt","title","maker","spec","note","rev","response","respondedAt","photos"].indexOf(k)>=0));
  d.rfis=RSm.rfi.filter(x=>x.to==="client").slice(0,40).map(x=>Object.assign(pick(x),{locName:placeOf(x,true)})); d.subs=RSm.sub.filter(x=>x.to==="client").slice(0,40).map(pick); }catch(e){} return d; }; }
{ const _rc=renderClient; renderClient=function(){ let s=_rc(); const d=cl.d; const dec=(t,id)=>cl.dec.find(x=>x.type===t&&x.ref===id); const can=baseCanWrite;
  let add="";
  if((d.rfis||[]).length) add+="<div class='card'><div class='card-h'><h3>"+h(T("Questions for you (RFIs)"))+"</h3></div>"+d.rfis.map(x=>{ const k=dec("rfi",x.id); return "<div class='rfi'><div class='rfi-h'><b class='num'>RFI-"+h(String(x.no).padStart(3,"0"))+"</b><b>"+h(x.subject)+"</b></div><p class='rfi-q'>"+h(x.question)+"</p><span class='muted small'>"+h([x.locName,x.ref,x.due?T("answer by")+" "+fmtDate(Date.parse(x.due)):""].filter(Boolean).join(" · "))+"</span>"+photoGrid(x.photos)+
    (x.answer||k?"<div class='rfi-a'><b>"+h(T("Answer"))+"</b><p>"+h(x.answer||k.answer)+"</p></div>":can?"<button class='btn small' data-act='clAnswer' data-id='"+h(x.id)+"'>"+h(T("Answer"))+"</button>":"")+"</div>"; }).join("")+"</div>";
  if((d.subs||[]).length) add+="<div class='card'><div class='card-h'><h3>"+h(T(d.subs.some(x=>x.status==="submitted"&&!dec("sub",x.id))?"Materials waiting for your approval":"Material approvals"))+"</h3></div>"+d.subs.map(x=>{ const k=dec("sub",x.id); const done=x.status!=="submitted"||k; const st=SUB_ST[k?k.decision:x.status]||SUB_ST.submitted; return "<div class='rfi'><div class='rfi-h'><b class='num'>MA-"+h(String(x.no).padStart(3,"0"))+"</b><b>"+h(x.title)+"</b>"+(done?"<span class='chip "+st[0]+"'>"+h(T(st[1]))+"</span>":"")+"</div><span class='muted small'>"+h([x.maker,x.spec].filter(Boolean).join(" · "))+"</span>"+(x.note?"<p class='rfi-q'>"+h(x.note)+"</p>":"")+photoGrid(x.photos)+((k&&k.note)||x.response?"<div class='rfi-a'><b>"+h(T("Comments"))+"</b><p>"+h((k&&k.note)||x.response)+"</p></div>":"")+
    (!done&&can?"<div class='btn-row'><button class='btn small' data-act='clSub' data-id='"+h(x.id)+"' data-v='approved'>"+h(T("Approve"))+"</button><button class='btn small ghost' data-act='clSub' data-id='"+h(x.id)+"' data-v='approvedNotes'>"+h(T("Approve with comments"))+"</button><button class='btn small danger-ghost' data-act='clSub' data-id='"+h(x.id)+"' data-v='resubmit'>"+h(T("Revise and resubmit"))+"</button></div>":"")+"</div>"; }).join("")+"</div>";
  if(!add) return s; const i=s.lastIndexOf("<p class='hint cl-foot'>"); return i>0?s.slice(0,i)+add+s.slice(i):s+add; }; }
async function clAnswer(id){ const x=(cl.d.rfis||[]).find(y=>y.id===id); if(!x) return; const f=await openModal({title:"RFI-"+String(x.no).padStart(3,"0"),ok:T("Send answer"),message:"<p>"+h(x.question)+"</p><p class='hint'>"+h(T("Your name and today's date are recorded with your decision."))+"</p>",fields:[{name:"a",label:"Answer"}]});
  if(!f||!f.a.trim()) return; const d={type:"rfi",ref:id,no:x.no,answer:f.a.trim().slice(0,2000),decision:"answered",name:profile?profile.name:"",username:profile?profile.username:"",uid,at:Date.now()};
  await db.doc("sh/"+cl.key+"/x/a/rfi_"+id).set(d); cl.dec=cl.dec.filter(y=>!(y.type==="rfi"&&y.ref===id)).concat([Object.assign({id:"rfi_"+id},d)]); render(); toast(T("Answer sent")); }
async function clSub(dset){ const x=(cl.d.subs||[]).find(y=>y.id===dset.id); if(!x) return; const v=dset.v;
  const f=await openModal({title:"MA-"+String(x.no).padStart(3,"0")+" — "+x.title,ok:T(SUB_ST[v][1]),danger:v==="resubmit",message:"<p class='hint'>"+h(T("Your name and today's date are recorded with your decision."))+"</p>",fields:[{name:"c",label:v==="approved"?"Comment (optional)":"Comments"}]});
  if(!f) return; if(v!=="approved"&&!f.c.trim()) return toast(T("Write your comments"));
  const d={type:"sub",ref:x.id,no:x.no,decision:v,note:f.c.trim().slice(0,1000),name:profile?profile.name:"",username:profile?profile.username:"",uid,at:Date.now()};
  await db.doc("sh/"+cl.key+"/x/a/sub_"+x.id).set(d); cl.dec=cl.dec.filter(y=>!(y.type==="sub"&&y.ref===x.id)).concat([Object.assign({id:"sub_"+x.id},d)]); render(); toast(T("Saved")); }
// the office copies the client's answers into the RFI / approval records
{ const _ld=loadDecisions; loadDecisions=async function(){ const on=here(); await _ld(); if(!on()||!P||!P.siteKey||!hasPerm("plan")) return; try{ if(!RSm.rfi.length&&!RSm.sub.length){ const o=await loadRS(); if(!on()) return; RSm=o; } let ch=0; const base="w/"+P.siteKey+"/x/";
  for(const d of clientDecisions.slice()){ if(!on()) return; if(d.type==="rfi"){ const x=RSm.rfi.find(y=>y.id===d.ref); if(x&&x.status==="open"){ const u={answer:d.answer,answeredBy:d.name+" ("+T("client")+")",answeredAt:d.at,status:"answered"}; await db.doc(base+"rfi/"+x.id).update(u); Object.assign(x,u); ch++; } }
    if(d.type==="sub"){ const x=RSm.sub.find(y=>y.id===d.ref); if(x&&x.status==="submitted"&&["approved","approvedNotes","resubmit","rejected"].indexOf(d.decision)>=0){ const u={status:d.decision,response:d.note||"",respondedBy:d.name+" ("+T("client")+")",respondedAt:d.at}; await db.doc(base+"sub/"+x.id).update(u); Object.assign(x,u); ch++; } } }
  if(ch&&on()) publishClient().catch(()=>{}); }catch(e){} }; }
/* ---- wiring ---- */
{ const _l=loadSiteReports; loadSiteReports=async function(){ const on=here(); await _l(); if(!on()) return; const o=await loadRS(); if(on()) RSm=o; }; }
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ wk.RS=await loadRS(); render(); } }; }
{ const _op=openProject; openProject=async function(id){ RSm=RS0(); return _op(id); }; }
{ const _wt=wkTabs; wkTabs=function(){ const keep=wk.tab; const t=_wt(); wk.tab=keep; if(canRaise()){ const i=t.findIndex(x=>x[0]==="docs"); t.splice(i>=0?i+1:t.length,0,["rfi","RFIs & approvals"]); } if(!t.some(x=>x[0]===wk.tab)) wk.tab=t[0][0]; return t; }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project"||!P.siteKey) return A; try{ const d=today_();
  const ro=RSm.rfi.filter(x=>x.status==="open"), so=RSm.sub.filter(x=>x.status==="submitted");
  if(hasPerm("planEdit")){ const late=ro.filter(x=>x.due&&x.due<d).length+so.filter(x=>x.due&&x.due<d).length;
    if(ro.length+so.length) A.push({lvl:"warn",t:T("Waiting for your answer")+": "+ro.length+" "+T("RFIs")+" · "+so.length+" "+T("material approvals"),d:late?late+" "+T("late"):[...ro.map(x=>x.subject),...so.map(x=>x.title)].slice(0,3).join(" · "),go:{tab:"control",sc:"rfi"}}); }
  }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
Object.assign(ACT,{ rfiView:d=>{ rfiView=d.v; render(); }, rfiNew:()=>rfiForm("rfi"), subNew:()=>rfiForm("sub"), rfiAnswer:d=>rfiAnswer(d.id), subAnswer:d=>subAnswer(d.id),
  rfiClose:d=>rfiSet("rfi",d.id,{status:"closed",closedAt:Date.now()}), rfiToClient:d=>rfiSet("rfi",d.id,{to:"client"}), subToClient:d=>rfiSet("sub",d.id,{to:"client"}),
  subResub:d=>{ const x=RS().sub.find(y=>y.id===d.id); if(x) rfiForm("sub",x); },
  rfiRefresh:async()=>{ if(view==="worker"&&wk) wk.RS=await loadRS(); else RSm=await loadRS(); render(); toast(T("Updated")); },
  rfiPrint:async()=>{ if(!downloadsCap) return; try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+P.name)+" - "+T("RFI register")+".html",data:new Blob([latinDigits(rfiRegister())],{type:"text/html"})}); toast(T("Ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } },
  clAnswer:d=>clAnswer(d.id), clSub:d=>clSub(d) });
["rfiView","rfiNew","subNew","rfiAnswer","subAnswer","rfiClose","rfiToClient","subToClient","subResub","rfiRefresh","rfiPrint","clAnswer","clSub"].forEach(a=>RO_ACTS.add(a));
