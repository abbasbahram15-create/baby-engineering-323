a=open('app.js').read()
def ra(o,n,c=1):
    global a
    assert a.count(o)==c,(o[:80],a.count(o)); a=a.replace(o,n)
# render with signup/admin and topbar
ra('''  if(view==="dashboard"){
    crumb.textContent="My projects";
    tb.innerHTML=baseCanWrite?"<button class='btn' data-act='newProject'>New project</button>":"";
    main.innerHTML=renderDashboard();
  } else {
    crumb.textContent=(sharedMode?"Shared · ":"")+P.name;
    tb.innerHTML=(sharedMode?"":"<button class='btn ghost' data-act='share'>"+(P.shareKey?"Shared ✓":"Share")+"</button> ")+"<button class='btn ghost' data-act='home'>My projects</button>";
    main.innerHTML=renderProject();
    if(tab==="building" && tracer) mountTracer();
  }
  applyReadOnly();''','''  const adminBtn = isOwnerUser && !sharedMode ? "<button class='btn ghost' data-act='admin'>Admin</button> " : "";
  if(view==="admin"){
    crumb.textContent="Admin";
    tb.innerHTML="<button class='btn ghost' data-act='home'>My projects</button>";
    main.innerHTML=renderAdmin();
  } else if(view==="dashboard"){
    crumb.textContent="My projects";
    tb.innerHTML=adminBtn+(baseCanWrite?"<button class='btn' data-act='newProject'>New project</button>":"");
    main.innerHTML=renderDashboard();
  } else {
    crumb.textContent=(sharedMode?"Shared · ":adminViewing?"@"+adminViewing.username+" · ":"")+P.name;
    tb.innerHTML=(sharedMode||adminViewing?"":"<button class='btn ghost' data-act='share'>"+(P.shareKey||P.teamKey?"Shared ✓":"Share")+"</button> ")+"<button class='btn ghost' data-act='home'>"+(adminViewing?"Admin":"My projects")+"</button>";
    main.innerHTML=renderProject();
    if(tab==="building" && tracer) mountTracer();
  }
  applyReadOnly();
  countUp();''')
# KPIs with tender
ra('''    "<div class='ph-kpis'>"+kpi("Total",money(gt),"≈ "+altMoney(gt))+''','''    "<div class='ph-kpis'>"+kpiCount("Tender price",tenderOf(gt).total,"direct "+money(gt))+''')
ra('''function kpi(l,v,sub){''','''function kpiCount(l,v,sub){ const first=!P.__counted; P.__counted=true; return "<div class='kpi hero-kpi'><span>"+l+"</span><b class='num'"+(first?" data-count='"+v+"'":"")+">"+h(money(v))+"</b>"+(sub?"<em class='num'>"+h(sub)+"</em>":"")+"</div>"; }
function kpi(l,v,sub){''')
ra('''  let s=(sharedMode?"<div class='ro-note'>''','''  let s=(adminViewing?"<div class='ro-note'><b>Admin view.</b> You are looking at @"+h(adminViewing.username)+"'s project, read-only.</div>":"")+(P.teamKey&&!adminViewing?"<div class='team-note'>Team project · everyone with the invite link can edit</div>":"")+(sharedMode?"<div class='ro-note'>''')
ra('''tabBtn("purchase","Purchase list")+(sharedMode?"":tabBtn("rates","Rate library"))+"</nav>";''','''tabBtn("purchase","Purchase list")+(sharedMode?"":tabBtn("versions","Versions & what-if")+tabBtn("site","Progress & payments")+tabBtn("rates","Rate library"))+"</nav>";''')
ra('''  else if(tab==="purchase") s+=renderPurchase();
  else s+=renderRates();''','''  else if(tab==="purchase") s+=renderPurchase();
  else if(tab==="versions") s+=renderVersions();
  else if(tab==="site") s+=renderSite();
  else s+=renderRates();''')
# refreshTotals with tender
ra('''  P.grandTotal=gt; P.totalArea=area;
  if(!canWrite) return;
  await touch({grandTotal:gt, totalArea:area,''','''  const tender=tenderOf(gt).total; P.grandTotal=tender; P.directTotal=gt; P.totalArea=area;
  if(!canWrite) return;
  await touch({grandTotal:tender, directTotal:gt, totalArea:area,''')
# BOQ toolbar + markups
ra('''    "<div class='grow'></div>"+exportBtn()+"</div>";''','''    "<div class='grow'></div>"+(canWrite?"<button class='btn ghost' data-act='adjustRates'>Update prices %</button>":"")+(canExport?"<button class='btn ghost' data-act='tender'>Tender document</button>":"")+exportBtn()+"</div>";''')
ra('''    s+="<div class='card'><div class='tbl-wrap'><table class='bill'>''','''    s+=renderMarkups(total);
    s+="<div class='card'><div class='tbl-wrap'><table class='bill'>''')
# purchase with RFQ
ra('''  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label><div class='grow'></div>"+exportBtn()+"</div>";
  s+="<p class='hint'>What to order''','''  let s="<div class='toolbar'><label class='fld'><span>Scope</span><select data-chg='boqScope'>"+scopeOptions(boqScope)+"</select></label><div class='grow'></div>"+(canWrite&&pl.length?"<button class='btn ghost' data-act='rfq'>Request quotation"+(rfqSel.size?" ("+rfqSel.size+")":"")+"</button>":"")+exportBtn()+"</div>";
  s+="<p class='hint'>What to order''')
ra('''<table><thead><tr><th>Material</th><th class='r'>Quantity</th><th>Unit</th><th>Used for</th></tr></thead><tbody>";
  pl.forEach(e=>{ s+="<tr><td><b>"+h(e.mat)+"</b></td>''','''<table><thead><tr>"+(canWrite?"<th></th>":"")+"<th>Material</th><th class='r'>Quantity</th><th>Unit</th><th>Used for</th></tr></thead><tbody>";
  pl.forEach(e=>{ const k=e.mat+"|"+e.unit; s+="<tr>"+(canWrite?"<td><input type='checkbox' data-chg='rfqPick' data-k='"+h(k)+"'"+(rfqSel.has(k)?" checked":"")+" aria-label='Select'></td>":"")+"<td><b>"+h(e.mat)+"</b></td>''')
# general items: rebar
ra('''    "<button class='btn small ghost' data-act='bulkMaterial' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>+ Finish to many rooms</button></div></div>";''',
'''    "<button class='btn small ghost' data-act='bulkMaterial' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>+ Finish to many rooms</button>"+
    "<button class='btn small ghost' data-act='rebar' data-level='"+level+"' data-floor='"+h(floorId||"")+"' data-unit='"+h(unitId||"")+"'>Rebar calculator</button></div></div>";''')
# rates tab adjust button
ra('''    "<button class='btn ghost' data-act='applyRates'>Apply library rates to this project</button></div>"+''','''    "<button class='btn ghost' data-act='adjustRates'>Update prices %</button><button class='btn ghost' data-act='applyRates'>Apply library rates to this project</button></div>"+''')
# dashboard: team chip + hero
ra('''(p.shareKey?"<span class='chip ok'>Shared</span>":"")''','''(p.shareKey?"<span class='chip ok'>Shared</span>":"")+(p.kind==="teamref"?"<span class='chip team'>Team</span>":"")''')
ra('''  let s="<section class='intro'><h1>Bills of quantities</h1>''','''  let s="<section class='intro hero'><div class='bp' aria-hidden='true'></div>"+(profile?"<p class='hello'>"+h(T("Welcome back"))+", "+h(profile.name.split(" ")[0])+"</p>":"")+"<h1>Bills of quantities</h1>''')
open('app.js','w').write(a)

s=open('actions.js').read()
def rs(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:80],s.count(o)); s=s.replace(o,n)
# share dialog rewrite
i=s.index("async function shareDialog(){"); j=s.index("async function openShared(key){")
s=s[:i]+'''async function shareDialog(){
  const body="<div class='share-sec'><h4>View-only link</h4>"+(P.shareKey?
      "<p class='hint'>Opens <b>"+h(P.name)+"</b> view-only. Shared "+h(fmtDate(P.sharedAt))+"; your changes reach it within seconds.</p><div class='copy-row'><input id='shareUrl' readonly value='"+h(shareUrl(P.shareKey))+"'><button class='btn' id='copyBtn'>Copy</button></div><button class='btn small danger-ghost' id='stopShare'>Stop sharing</button>"
     :"<p class='hint'>Anyone you send it to sees this project only: rooms, bill and purchase list. They can't edit, copy or download it, or see your other projects or rates.</p><button class='btn small' id='mkShare'>Create view-only link</button>")+"</div>"+teamSection();
  const m=modalShell("Share this project",body,{ok:"Done",cancel:false,wide:true});
  const $=q=>m.box.querySelector(q);
  m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  const copy=(inp)=>{ try{ navigator.clipboard.writeText(inp.value).then(()=>toast("Link copied"),()=>{ inp.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ inp.select(); toast("Press Ctrl+C to copy"); } };
  if($("#copyBtn")) $("#copyBtn").onclick=()=>copy($("#shareUrl"));
  if($("#teamCopy")) $("#teamCopy").onclick=()=>copy($("#teamUrl"));
  if($("#mkShare")) $("#mkShare").onclick=()=>{ m.close(); guard(async()=>{ P.shareKey=newKey(); P.shareChunks={rc:0,ic:0}; P.sharedAt=Date.now();
    await projDoc().update({shareKey:P.shareKey,shareChunks:P.shareChunks,sharedAt:P.sharedAt}); toast("Creating link…"); await publishShare(); render(); shareDialog(); }); };
  if($("#stopShare")) $("#stopShare").onclick=()=>{ m.close(); guard(async()=>{
    if(!await confirmBox("Stop sharing?","The link stops working for everyone who has it. You can share again later with a new link.","Stop sharing")) return;
    await deleteShare(P.shareKey,P.shareChunks); P.shareKey=null; P.shareChunks=null;
    await projDoc().update({shareKey:null,shareChunks:null}); render(); toast("Sharing stopped"); }); };
  if($("#teamMake")) $("#teamMake").onclick=()=>{ m.close(); guard(async()=>{ await makeTeam(); render(); shareDialog(); }); };
  if($("#teamReset")) $("#teamReset").onclick=()=>{ m.close(); guard(async()=>{ await resetTeam(); render(); shareDialog(); }); };
}
'''+s[j:]
# home / admin acts
rs('''  home:async()=>{ const wasShared=!!sharedMode; sharedMode=null; canWrite=baseCanWrite; canExport=baseCanWrite;''','''  home:async()=>{ if(adminViewing){ adminViewing=null; viewUid=null; canWrite=baseCanWrite; canExport=baseCanWrite; view="admin"; P=null; tracer=null; await loadProjects(); render(); return; }
    const wasShared=!!sharedMode; sharedMode=null; canWrite=baseCanWrite; canExport=baseCanWrite; viewUid=null;''')
rs('''  share:()=>shareDialog(),''','''  share:()=>shareDialog(),
  admin:()=>openAdmin(), adminUser:d=>adminUser(d.id), adminBack:()=>{ adminSel=null; render(); }, adminOpen:d=>adminOpen(d.id),
  theme:()=>cycleTheme(), account:()=>editAccount(), terms:()=>showTerms(),
  saveVersion, delVersion:async d=>{ if(!await confirmBox("Delete version?","","Delete")) return; await pdoc("versions",d.id).delete(); versions=versions.filter(v=>v.id!==d.id); if(cmpB===d.id) cmpB=null; if(cmpA===d.id) cmpA="current"; render(); },
  wiApply, adjustRates, newCert, certSel:d=>{ certSel=d.id; render(); }, issueCert:d=>issueCert(d.id),
  delCert:async d=>{ if(!await confirmBox("Delete draft certificate?","","Delete")) return; await pdoc("certs",d.id).delete(); certs=certs.filter(c=>c.id!==d.id); certSel=certs.length?certs[certs.length-1].id:null; render(); },
  exportCert:d=>exportCert(d.id), addActual, delActual:async d=>{ await pdoc("actuals",d.id).delete(); actuals=actuals.filter(a=>a.id!==d.id); render(); },
  rebar:d=>rebarModal({roomId:null,floorId:d.level==="project"?null:d.floor,unitId:d.level==="unit"?d.unit:null}),
  tender:()=>exportTender(), rfq:()=>rfqDialog(),''')
rs('''const RO_ACTS=new Set(["home","openProject","tab","select","export","rateView","share"]);''','''const RO_ACTS=new Set(["home","openProject","tab","select","export","rateView","share","admin","adminUser","adminBack","adminOpen","theme","account","terms","certSel","exportCert","tender"]);''')
rs('''const RO_CHG=new Set(["boqScope","boqGroup","rateSearch"]);''','''const RO_CHG=new Set(["boqScope","boqGroup","rateSearch","cmpA","cmpB","wiFrom","wiTo","wiMat","wiLab"]);''')
# CHG
rs('''  boqScope:el=>{ boqScope=el.value; render(); },''','''  boqScope:el=>{ boqScope=el.value; render(); },
  markup:async el=>{ const v=Math.max(0,num(el.value)); P[el.dataset.k]=v; await touch({[el.dataset.k]:v}); await refreshTotals(); render(); },
  cmpA:el=>{ cmpA=el.value; render(); }, cmpB:el=>{ cmpB=el.value; render(); },
  wiFrom:el=>{ wiFrom=el.value; wiTo=null; wiMat=""; wiLab=""; render(); }, wiTo:el=>{ wiTo=el.value; wiMat=""; wiLab=""; render(); },
  wiMat:el=>{ wiMat=el.value; render(); }, wiLab:el=>{ wiLab=el.value; render(); },
  certField:async el=>{ const c=certs.find(x=>x.id===el.dataset.id); const k=el.dataset.k; const v=k==="date"?el.value:num(el.value,5); c[k]=v; await pdoc("certs",c.id).update({[k]:v}); render(); },
  certPct:async el=>{ const c=certs.find(x=>x.id===el.dataset.id); c.pct=c.pct||{}; c.pct[el.dataset.key]=Math.min(100,Math.max(0,num(el.value))); await pdoc("certs",c.id).update({pct:c.pct}); render(); },
  rfqPick:el=>{ el.checked?rfqSel.add(el.dataset.k):rfqSel.delete(el.dataset.k); render(); },''')
# openProject reset per-project state
rs('''  tracer=null; aiReview=null; tracerTarget=null; boqScope="all";
  view="project"; tab="building";''','''  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; versions=[]; certs=[]; actuals=[]; cmpA="current"; cmpB=null; wiFrom=null; wiTo=null; rfqSel=new Set();
  view="project"; tab="building";''')
# hash routing for team links
rs('''window.addEventListener("hashchange",()=>{ const k=hashKey(); if(k && (!sharedMode||sharedMode.key!==k)) guard(()=>openShared(k)); });''',
'''function teamHash(){ const m=(location.hash||"").match(/^#t-([a-z0-9]{12,40})$/); return m?m[1]:null; }
window.addEventListener("hashchange",()=>{ if(!uid || needsSignup()) return; const k=hashKey(); if(k && (!sharedMode||sharedMode.key!==k)) guard(()=>openShared(k)); const t=teamHash(); if(t && baseCanWrite) guard(()=>joinTeam(t)); });''')
# boot
i=s.index("async function boot(){"); j=s.index("boot();",i)
s=s[:i]+'''async function boot(){
  applyTheme(); startTranslator(); initShield();
  const ls=document.getElementById("langSel"); if(ls){ ls.value=LANG; ls.addEventListener("change",()=>{ setLang(ls.value); applyTheme(); }); }
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> Loading your projects…</div>";
  const ok=await initCaps();
  if(!ok || !uid){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>Sign in to use BIOS BOQ</h3><p>BIOS BOQ needs a Claude account. You can create one with Google. Then open this page again from its link.</p></div>"; return; }
  await loadProfile(); updateWatermark();
  if(!baseCanWrite){
    // view-only access to the app: can only open projects shared with them
    const k=hashKey(); if(k){ await guard(()=>openShared(k)); return; }
    document.getElementById("main").innerHTML="<div class='empty-card'><h3>Your access is view-only</h3><p>Ask the owner of BIOS BOQ for Contributor access to create your account. Projects shared with you open from their link.</p></div>"; return;
  }
  if(needsSignup()){ afterSignup=()=>{ document.body.classList.remove("gate"); updateWatermark(); continueBoot(); }; document.body.classList.add("gate"); renderSignup(); return; }
  continueBoot();
}
async function continueBoot(){
  try{ await db.doc("u/"+uid).update({lastSeenAt:Date.now(),lang:LANG}); }catch(e){}
  const k=hashKey(); if(k){ await guard(()=>openShared(k)); return; }
  try{ await migrateLegacy(); }catch(e){ console.error(e); }
  const t=teamHash(); if(t){ await guard(()=>joinTeam(t)); return; }
  try{ await loadProjects(); await loadCons(); }catch(e){ console.error(e); }
  view="dashboard"; render();
}
'''+s[j:]
open('actions.js','w').write(s)
