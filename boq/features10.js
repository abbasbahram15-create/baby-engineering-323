/* ============================================================
   v26 — access per person: every person gets exactly the access the
   person who adds them chooses — never more than that person has.
   People who see prices open the office (team) link; people without
   prices use the site app, which never receives prices.
   ============================================================ */
const PERMS=[
  ["prices","Sees prices and money","office"],
  ["buy","Purchases and supplier prices","office"],["priceCheck","Check prices for the buyer","office"],
  ["certs","Progress & payments (certificates, variations)","office"],["certsEdit","Make and issue certificates and variations","office","certs"],
  ["cash","Cash book, subcontractors, equipment","office"],["cashEdit","Record money in and out","office","cash"],["supPay","Pay suppliers","office","cashEdit"],
  ["payroll","Workers and payroll","office"],["payrollEdit","Attendance, advances, paying wages","office","payroll"],
  ["boq","Building, bill of quantities, versions, rate library","eng"],["boqEdit","Edit rooms, materials and rates","eng","boq"],
  ["plan","Site control, schedule, site diary, quality and safety reports","eng"],["planEdit","Manage tasks and schedule, approve reports, client link","eng","plan"],["mrApprove","Approve material requests","eng"],
  ["docs","Documents","eng"],["docsEdit","Upload and manage documents","eng","docs"],
  ["siteReport","Daily reports (progress, materials used)","site"],["store","Store: hand out, receive, stock count","site"],["storeReq","Request materials and ask to buy","site"],
  ["attend","Mark attendance","site"],["qc","Quality control: inspections and defects","site"],["safety","Safety: daily checks and incidents","site"],["drawings","See drawings shared with the site","site"],
  ["team","Add people under them and give them tasks","people"]
];
const PK=PERMS.map(p=>p[0]);
const NEED_PRICES=new Set(["mrApprove","priceCheck","supPay","buy","certs","certsEdit","cash","cashEdit","payroll","payrollEdit","boq","boqEdit","plan","planEdit","docs","docsEdit"]);
const PERM_GROUPS=[["office","Money and office (sees prices)"],["eng","Engineering (sees prices)"],["site","Site app on the phone (no prices)"],["people","People"]];
const JOBS={
  pm:["Project manager",PK],
  engMgr:["Engineering manager",["prices","boq","boqEdit","plan","planEdit","mrApprove","docs","docsEdit","buy","certs","certsEdit","qc","safety","siteReport","store","storeReq","attend","drawings","team"]],
  accMgr:["Accounting manager",["prices","certs","certsEdit","cash","cashEdit","supPay","payroll","payrollEdit","buy","docs","team"]],
  accountant:["Accountant",["prices","certs","cash","cashEdit","supPay","payroll","payrollEdit","team"]],
  cashier:["Cashier (vault)",["prices","cash","cashEdit","supPay","payroll","payrollEdit","team"]],
  costCtl:["Cost control",["prices","priceCheck","boq","plan","certs","cash","payroll","docs","team"]],
  buyer:["Buyer",["prices","buy","plan","docs","storeReq","team"]],
  qc:["Quality control engineer",["qc","siteReport","storeReq","drawings","team"]],
  safety:["Safety officer",["safety","storeReq","drawings","team"]],
  engineer:["Site engineer",["siteReport","storeReq","attend","drawings","team"]],
  storekeeper:["Storekeeper",["store","storeReq","drawings","team"]],
  assistant:["Assistant",null],
  custom:["Other job",[]]
};
const LEGACY={manager:PK,buyer:["prices","boq","plan","buy","docs","certs","storeReq"],accountant:["prices","boq","plan","certs","certsEdit","cash","cashEdit","payroll","payrollEdit","docs"],engineer:["siteReport","storeReq","attend","drawings"],storekeeper:["store","storeReq","drawings"]};
// v30: people added before version 30 also get the new permissions their job has by default (until their access is saved again)
const MR_JOB_DEF={engMgr:["mrApprove"],costCtl:["priceCheck"],accountant:["supPay"],accMgr:["supPay"],cashier:["supPay"]};
function permsOf(m){ if(!m) return []; const base=Array.isArray(m.perms)?m.perms:(LEGACY[m.role]||[]); return mrPermsV30({job:m.job||m.role,perms:base,pv:m.pv},MR_JOB_DEF); }
function memberIsSite(m){ return !permsOf(m).includes("prices"); }
function jobLabel(m){ if(!m) return ""; if(m.jobTitle) return m.jobTitle; if(m.job&&JOBS[m.job]) return T(JOBS[m.job][0]); return T(ROLES[m.role]||"Team member"); }
let myPerms=new Set(PK), meMem=null, siteExtra=[], otasks=[];
function hasPerm(p){ if(adminViewing) return !/Edit$/.test(p)&&p!=="team"; if(sharedMode) return p==="prices"||p==="boq"; return myPerms.has(p); }
function wkCan(p){ return !!(wk&&wk.mem&&permsOf(wk.mem).includes(p)); }
function wkFormRole(){ return wkCan("store")&&!wkCan("siteReport")?"storekeeper":wkCan("store")?"manager":"engineer"; }
function fixPerms(list,cap){ const s=new Set(list.filter(p=>!cap||cap.has(p))); if(!s.has("prices")) NEED_PRICES.forEach(p=>s.delete(p)); PERMS.forEach(p=>{ if(p[3]&&s.has(p[0])&&!s.has(p[3])) s.add(p[3]); }); if(cap) [...s].forEach(p=>{ if(!cap.has(p)) s.delete(p); }); return PK.filter(p=>s.has(p)); }

/* who am I in this project */
let noAcc="";   // why this person may see nothing of the project: "gone" = no member record, "unread" = the member list could not be read
resolveRole=async function(){
  myRole="manager"; noAcc=""; members=[]; meMem=null; myPerms=new Set(PK);
  if(adminViewing||sharedMode) return;
  if(P&&P.teamKey){ await loadMembers(); const m=members.find(x=>x.uid===uid);
    if(P.teamOwner!==uid){ if(m){ meMem=m; myPerms=new Set(permsOf(m)); myRole=m.role||m.job||"member"; } else { myRole="none"; myPerms=new Set(); noAcc=members.failed?"unread":"gone"; } } }   // no member record: no access, also when the list is empty (the last member was removed)
  canWrite=baseCanWrite&&myPerms.has("boqEdit")&&!(P&&P.convJob); canExport=baseCanWrite&&myPerms.has("prices");
};
const allPeople=()=>members.concat(siteExtra);
const myId=()=>meMem?meMem.id:"owner";
function parentOf(m){ return m&&m.parent?allPeople().find(x=>x.id===m.parent):null; }
function isUnder(m,ancestorId){ let x=m, n=0; while(x&&n++<30){ if((x.parent||"owner")===ancestorId) return true; x=parentOf(x); } return false; }
function canManagePerson(m){ if(sharedMode||adminViewing||!baseCanWrite) return false; if(!meMem) return !P.teamKey||P.teamOwner===uid; return hasPerm("team")&&isUnder(m,meMem.id); }
function capFor(parentId){ if(parentId==="owner") return new Set(PK); const p=allPeople().find(x=>x.id===parentId); return new Set(p?permsOf(p):[]); }
function subtree(id){ return allPeople().filter(m=>isUnder(m,id)); }

/* tabs by access */
function tabAllowed(k){ if(sharedMode) return ["building","boq","purchase"].indexOf(k)>=0;
  return !!({building:hasPerm("boq"),boq:hasPerm("boq"),purchase:hasPerm("boq")||hasPerm("buy"),control:hasPerm("plan")||hasPerm("buy")||hasPerm("cash"),team:true,versions:hasPerm("boq"),schedule:hasPerm("plan"),site:hasPerm("certs"),diary:hasPerm("plan"),cash:hasPerm("cash")||hasPerm("payroll"),docs:hasPerm("docs"),rates:hasPerm("boq")})[k]; }
// a person who is not in the team (any more) sees no part of the project: no figures, team list, office tasks or share link
function noAccHtml(){ return "<div class='empty-card no-acc'><h3>"+h(T("You have no access to this project"))+"</h3><p>"+h(T(noAcc==="unread"?"The team list could not be read. Check the internet and open the project again.":"You are not in the team of this project. If you need it, ask the project owner to add you."))+"</p><button class='btn' data-act='home'>"+h(T("My projects"))+"</button></div>"; }
const TAB_ORDER=[["building","Building & rooms"],["boq","Bill of quantities"],["purchase","Purchase list"],["control","Site control"],["team","Team"],["versions","Versions & what-if"],["schedule","Schedule & status"],["site","Progress & payments"],["diary","Site diary"],["cash","Cash book & payroll"],["docs","Documents"],["rates","Rate library"]];
function navTabs(){ return TAB_ORDER.filter(t=>tabAllowed(t[0])).map(t=>tabBtn(t[0],T(t[1]))).join(""); }

/* ---------------- the Team tab ---------------- */
let teamView="people";
function personRow(m,depth){
  const joined=!!m.uid||siteBindings.some(b=>b.memberId===m.id)||m.extra&&m.joined; const ini=(m.name||m.username||"?").trim().split(/\s+/).map(w=>w[0]).slice(0,2).join("").toUpperCase();
  const man=canManagePerson(m); const site=memberIsSite(m); const pc=permsOf(m).length;
  return "<div class='tp d"+Math.min(depth,5)+"' style='--d:"+Math.min(depth,6)+"'><span class='tp-av"+(site?" site":"")+"' aria-hidden='true'>"+h(ini)+"</span><div class='tp-m'><b>"+h(m.name||m.username)+"</b><span class='muted small'>@"+h(m.username)+" · "+h(jobLabel(m))+"</span>"+
    "<span class='tp-c'><span class='chip "+(site?"":"ok")+"'>"+h(T(site?"Site app · no prices":"Office · sees prices"))+"</span><span class='chip muted'>"+pc+" "+h(T("permissions"))+"</span>"+(joined?"<span class='chip ok'>"+h(T("Joined"))+"</span>":"<span class='chip warn'>"+h(T("Not joined yet"))+"</span>")+"</span></div>"+
    "<div class='tp-a'>"+(man?"<button class='btn small ghost' data-act='personAdd' data-parent='"+h(m.id)+"' title='"+h(T("Add someone under this person"))+"'>+ "+h(T("Under"))+"</button><button class='btn small ghost' data-act='personEdit' data-id='"+h(m.id)+"'>"+h(T("Access"))+"</button><button class='btn small ghost' data-act='personCode' data-id='"+h(m.id)+"'>"+h(T("New code"))+"</button><button class='icon-btn danger' data-act='personDel' data-id='"+h(m.id)+"' aria-label='"+h(T("Remove"))+"'>×</button>":"")+"</div></div>";
}
function treeHtml(rootId,depth){ const kids=allPeople().filter(m=>(m.parent||"owner")===rootId).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)); return kids.map(m=>personRow(m,depth)+treeHtml(m.id,depth+1)).join(""); }
renderTeamTab=function(){
  if(!P.__siteLoading) ensureSiteLoaded();
  const isOwner=!meMem; const add=!sharedMode&&!adminViewing&&baseCanWrite&&(isOwner||hasPerm("team"));
  let s="<section class='team-hero'><div class='th-t'><h2>"+h(T("Team and access"))+"</h2><p>"+h(T("Everyone you add gets exactly the access you choose — never more than you have. Each person can add their own staff and assistants under them, the same way."))+"</p></div>"+
    "<div class='seg'><button class='"+(teamView==="people"?"on":"")+"' data-act='teamView' data-v='people'>"+h(T("People"))+"</button><button class='"+(teamView==="tasks"?"on":"")+"' data-act='teamView' data-v='tasks'>"+h(T("Office tasks"))+" "+(otasks.filter(t=>t.assignee===myId()&&t.status!=="done").length?"<span class='chip warn num'>"+otasks.filter(t=>t.assignee===myId()&&t.status!=="done").length+"</span>":"")+"</button></div></section>";
  if(teamView==="tasks") return s+tasksCard();
  if(meMem) s+="<div class='card my-acc'><div class='card-h'><h3>"+h(T("Your access"))+"</h3><span class='chip'>"+h(jobLabel(meMem))+"</span></div><div class='acc-chips'>"+PERMS.filter(p=>myPerms.has(p[0])).map(p=>"<span class='chip ok'>"+h(T(p[1]))+"</span>").join("")+"</div></div>";
  const ownerName=P.teamOwner&&P.teamOwner!==uid?T("Project owner"):(profile?profile.name:T("Project owner"));
  s+="<div class='card'><div class='card-h'><h3>"+h(T("People"))+"</h3>"+(add?"<button class='btn' data-act='personAdd' data-parent='"+h(myId())+"'>+ "+h(T("Add a person"))+"</button>":"")+"</div>"+
    "<div class='tree'><div class='tp root'><span class='tp-av pm' aria-hidden='true'>PM</span><div class='tp-m'><b>"+h(ownerName)+"</b><span class='muted small'>"+h(T("Project manager · sees everything"))+"</span></div></div>"+(treeHtml("owner",1)||"<p class='hint'>"+h(T("No one added yet. Add your engineering manager, accounting manager, engineers, QC, safety, storekeeper or anyone else."))+"</p>")+"</div></div>";
  // links
  const lk=[]; if(P.teamKey&&hasPerm("team")) lk.push(["Office link — people who see prices","teamLinkIn",APP_URL+"#t-"+P.teamKey]); if(P.siteKey&&hasPerm("team")) lk.push(["Site link — phone app, no prices","siteLinkIn",siteUrl(P.siteKey)]);
  if(lk.length) s+="<div class='card'><div class='card-h'><h3>"+h(T("Links to send"))+"</h3></div>"+lk.map(l=>"<div class='share-sec'><h4>"+h(T(l[0]))+"</h4><div class='copy-row'><input readonly value='"+h(l[2])+"' id='"+l[1]+"'><button class='btn' data-act='copyIn' data-for='"+l[1]+"'>"+h(T("Copy"))+"</button></div></div>").join("")+(P.siteKey&&canManage()?"<button class='btn small danger-ghost' data-act='resetSite'>"+h(T("Reset site link (everyone must join again)"))+"</button>":"")+"</div>";
  return s;
};
function permPicker(sel,cap,lockSite){
  return PERM_GROUPS.map(g=>{ const list=PERMS.filter(p=>p[2]===g[0]); return "<fieldset class='pp-g'><legend>"+h(T(g[1]))+"</legend>"+list.map(p=>{ const can=cap.has(p[0]); const on=sel.has(p[0]);
    return "<label class='pp"+(can?"":" off")+(p[3]?" sub":"")+"'><input type='checkbox' data-pp='"+p[0]+"'"+(on?" checked":"")+(can?"":" disabled")+"> <span>"+h(T(p[1]))+"</span>"+(can?"":"<em>"+h(T("you can't give this"))+"</em>")+"</label>"; }).join("")+"</fieldset>"; }).join(""); }
function personModal(opts){ // opts: {parent, edit}
  const edit=opts.edit||null; let parent=edit?(edit.parent||"owner"):(opts.parent||myId());
  const opts_=[{id:myId(),name:meMem?meMem.name:T("Me (project manager)")}].concat(subtree(myId()).filter(m=>!m.extra).map(m=>({id:m.id,name:m.name+" — "+jobLabel(m)})));
  let job=edit?edit.job||"custom":"engineer"; let sel=new Set(edit?permsOf(edit):[]);
  const cap=()=>{ const c=capFor(parent); if(meMem){ const mine=new Set(myPerms); [...c].forEach(p=>{ if(!mine.has(p)) c.delete(p); }); } return c; };
  const applyJob=()=>{ const c=cap(); sel=new Set(job==="assistant"?[...c]:fixPerms((JOBS[job]||JOBS.custom)[1]||[],c)); };
  if(!edit) applyJob();
  const body=(edit?"":"<div class='row-fields'><label class='fld'><span>"+h(T("Full name"))+"</span><input id='pnName'></label><label class='fld w-sm'><span>"+h(T("Username"))+"</span><input id='pnUser' placeholder='"+h(T("e.g. eng.ali"))+"' autocomplete='off'></label></div>")+
    "<div class='row-fields'><label class='fld'><span>"+h(T("Job"))+"</span><select id='pnJob'>"+Object.keys(JOBS).filter(k=>k!=="pm"||!meMem).map(k=>"<option value='"+k+"'"+(k===job?" selected":"")+">"+h(T(JOBS[k][0]))+(k==="assistant"?" — "+h(T("same access as the person above")):"")+"</option>").join("")+"</select></label>"+
    "<label class='fld' id='pnTitleW'"+(job==="custom"?"":" hidden")+"><span>"+h(T("Job title"))+"</span><input id='pnTitle' value='"+h(edit&&edit.jobTitle||"")+"' placeholder='"+h(T("e.g. Planning engineer"))+"'></label>"+
    (edit?"":"<label class='fld'><span>"+h(T("Reports to"))+"</span><select id='pnParent'>"+opts_.map(o=>"<option value='"+h(o.id)+"'"+(o.id===parent?" selected":"")+">"+h(o.name)+"</option>").join("")+"</select></label>")+"</div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Phone (with country code)"))+"</span><input id='pnPhone' type='tel' inputmode='tel' class='notr' dir='ltr' value='"+h(edit&&edit.phone||"")+"' placeholder='+964 750 123 4567'></label></div>"+
    "<p class='hint'>"+h(T("The recommended access for the job is ticked. Change anything; you can only give what the person they report to has."))+"</p><div id='pnPerms' class='pp-wrap'></div><div id='pnType' class='pn-type'></div>";
  const m=modalShell(edit?T("Access for {0}").replace("{0}",edit.name||edit.username):T("Add a person"),body,{ok:edit?T("Save"):T("Add"),wide:true}); const $=q=>m.box.querySelector(q);
  const paint=()=>{ const c=cap(); sel=new Set(fixPerms([...sel],c)); $("#pnPerms").innerHTML=permPicker(sel,c);
    $("#pnPerms").querySelectorAll("[data-pp]").forEach(cb=>cb.addEventListener("change",()=>{ const k=cb.dataset.pp; if(cb.checked){ sel.add(k); const d=PERMS.find(p=>p[0]===k)[3]; if(d) sel.add(d); if(NEED_PRICES.has(k)) sel.add("prices"); } else { sel.delete(k); PERMS.forEach(p=>{ if(p[3]===k) sel.delete(p[0]); }); } paint(); }));
    const site=!sel.has("prices"); $("#pnType").innerHTML="<span class='chip "+(site?"":"ok")+"'>"+h(T(site?"Uses the site app on the phone — never sees prices":"Uses the office link — sees prices"))+"</span>"; };
  $("#pnJob").addEventListener("change",e=>{ job=e.target.value; $("#pnTitleW").hidden=job!=="custom"; applyJob(); paint(); });
  if($("#pnParent")) $("#pnParent").addEventListener("change",e=>{ parent=e.target.value; applyJob(); paint(); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  paint(); if($("#pnName")) $("#pnName").focus();
  $("[data-ok]").onclick=()=>{ const perms=fixPerms([...sel],cap()); const title=job==="custom"?$("#pnTitle").value.trim():"";
    const phone=$("#pnPhone").value.trim(); if(!mrPhoneOk(phone)) return toast(T("Add the country code, for example +964 750 123 4567"));
    if(edit){ m.close(); guard(()=>savePersonAccess(edit,perms,job,title,phone)); return; }
    const name=$("#pnName").value.trim(), un=$("#pnUser").value.trim().toLowerCase();
    if(!/^[a-z0-9._]{3,20}$/.test(un)) return toast(T("Username must be 3–20 characters: letters, numbers, dot or underscore."));
    if(allPeople().some(x=>x.username===un)) return toast(T("That username is taken. Try another."));
    if(!perms.length) return toast(T("Tick at least one permission"));
    m.close(); guard(()=>createPerson({name:name||un,username:un,job,jobTitle:title,perms,parent,phone}));
  };
}
async function ensureSiteKey(){ if(P.siteKey) return; P.siteKey=newKey(); P.siteChunks=0; await projDoc().update({siteKey:P.siteKey,siteChunks:0}); if(!P.startDate){ P.startDate=new Date().toISOString().slice(0,10); await projDoc().update({startDate:P.startDate}); } await loadSiteReports(); }
async function createPerson(d){
  const site=!d.perms.includes("prices");
  if(!site&&!P.teamKey){ toast(T("Setting up team project…")); await makeTeam(true); }
  if(site) await ensureSiteKey();
  const code=newCode(); const rec={name:d.name,username:d.username,job:d.job,jobTitle:d.jobTitle||"",perms:d.perms,phone:d.phone||"",pv:30,parent:d.parent==="owner"?null:d.parent,role:site?(d.perms.includes("store")&&!d.perms.includes("siteReport")?"storekeeper":"engineer"):(d.perms.includes("payroll")||d.perms.includes("cash")?"accountant":"buyer"),createdAt:Date.now(),by:profile?profile.username:""};
  const r=await pcol("members").add(rec); rec.codeHash=await codeHash(r.id,d.username,code); await pdoc("members",r.id).update({codeHash:rec.codeHash}); const mm=Object.assign({id:r.id},rec); members.push(mm);
  logAct("Added team member","@"+d.username+" · "+jobLabel(mm)); await publishSite().catch(()=>{}); render(); showAccess(mm,code);
}
function showAccess(m,code){ const link=memberIsSite(m)?siteUrl(P.siteKey):APP_URL+"#t-"+P.teamKey;
  const msg=T("B.A.B.Y Engineering — {0}").replace("{0}",P.name)+"\n"+T("Link")+": "+link+"\n"+T("Username")+": "+m.username+"\n"+T("Access code")+": "+code;
  const mm=modalShell(T("Access for @{0}").replace("{0}",m.username),"<p class='hint'>"+h(T("Send these details to the person. The code is shown only now; you can create a new one later."))+"</p><div class='code-big num'>"+h(code)+"</div><textarea id='codeMsg' class='notr' rows='5' readonly>"+h(msg)+"</textarea><button class='btn' id='codeCopy'>"+h(T("Copy message"))+"</button>",{ok:T("Done"),cancel:false});
  mm.box.querySelector("[data-ok]").onclick=mm.close; mm.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=mm.close);
  mm.box.querySelector("#codeCopy").onclick=()=>copyText(mm.box.querySelector("#codeMsg").value,mm.box.querySelector("#codeMsg")); }
async function savePersonAccess(m,perms,job,title,phone){
  const cap=capFor(m.parent||"owner"); perms=fixPerms(perms,cap);
  const upd={perms,job,jobTitle:title||"",pv:30}; if(phone!=null) upd.phone=phone; await personUpdate(m,upd); Object.assign(m,upd);
  // nobody under this person may keep more than this person now has
  const walk=async pid=>{ const p=allPeople().find(x=>x.id===pid)||m; const c=new Set(permsOf(p)); for(const k of allPeople().filter(x=>x.parent===pid)){ const np=fixPerms(permsOf(k),c); if(np.join()!==permsOf(k).join()){ await personUpdate(k,{perms:np}); k.perms=np; } await walk(k.id); } };
  await walk(m.id); logAct("Changed access","@"+m.username); await publishSite().catch(()=>{}); render(); toast(T("Access saved")); }
async function personUpdate(m,upd){ if(m.extra) await db.doc("w/"+P.siteKey+"/x/m/"+m.id).update(upd); else await pdoc("members",m.id).update(upd); }
async function personCode(id){ const m=allPeople().find(x=>x.id===id); if(!m||!await confirmBox(T("Create a new access code?"),h(T("The old code stops working. If the person already joined, they stay joined.")),T("New code"))) return;
  const code=newCode(); const hsh=await codeHash(m.id,m.username,code); await personUpdate(m,{codeHash:hsh}); m.codeHash=hsh; await publishSite().catch(()=>{}); showAccess(m,code); }
async function personDel(id){ const m=allPeople().find(x=>x.id===id); if(!m) return; const kids=allPeople().filter(x=>x.parent===id);
  if(!await confirmBox(T("Remove {0}?").replace("{0}",m.name||m.username),h(T("They lose access to this project."))+(kids.length?"<br>"+h(T("The people under them move up to the person above."))+" ("+kids.length+")":""),T("Remove"))) return;
  for(const k of kids){ await personUpdate(k,{parent:m.parent||null}); k.parent=m.parent||null; }
  if(m.extra) await db.doc("w/"+P.siteKey+"/x/m/"+m.id).delete(); else await pdoc("members",m.id).delete();
  if(P.siteKey) for(const b of siteBindings.filter(x=>x.memberId===id)) await db.doc("w/"+P.siteKey+"/x/b/"+b.uid).delete().catch(()=>{});
  members=members.filter(x=>x.id!==id); siteExtra=siteExtra.filter(x=>x.id!==id); logAct("Removed team member","@"+m.username); await publishSite().catch(()=>{}); render(); }

/* ---------------- office tasks ---------------- */
let otFilter="mine";
function personName(id){ if(id==="owner") return T("Project manager"); const m=allPeople().find(x=>x.id===id); return m?(m.name||m.username):"—"; }
function visibleTasks(){ const me=myId(); if(!meMem) return otasks; const under=new Set(subtree(me).map(m=>m.id)); return otasks.filter(t=>t.assignee===me||t.by===me||under.has(t.assignee)); }
function tasksCard(){
  const me=myId(); const canGive=!sharedMode&&!adminViewing&&baseCanWrite&&(!meMem||hasPerm("team")); const all=visibleTasks();
  const list=all.filter(t=>otFilter==="mine"?t.assignee===me:otFilter==="given"?t.by===me:true).sort((a,b)=>(a.status==="done")-(b.status==="done")||(a.due||"9").localeCompare(b.due||"9"));
  const late=t=>t.status!=="done"&&t.due&&t.due<today_();
  let s="<div class='card'><div class='card-h'><h3>"+h(T("Office tasks"))+"</h3>"+(canGive?"<button class='btn' data-act='otAdd'>+ "+h(T("Give a task"))+"</button>":"")+"</div><div class='seg'>"+[["mine","For me"],["given","I gave"],["all","All I can see"]].map(f=>"<button class='"+(otFilter===f[0]?"on":"")+"' data-act='otFilter' data-v='"+f[0]+"'>"+h(T(f[1]))+"</button>").join("")+"</div>";
  if(!list.length) return s+"<p class='hint'>"+h(T("No tasks here. Managers give tasks to the people under them, for example: “Enter last month's invoices”, “Pay the tiling subcontractor”."))+"</p></div>";
  s+="<div class='ot-list'>"+list.map(t=>{ const mine=t.assignee===me, gave=t.by===me||!meMem; return "<div class='ot "+oneOf(t.status,["todo","doing","done"],"todo")+(late(t)?" late":"")+"'><div class='ot-m'><b>"+h(t.title)+"</b><span class='muted small'>"+h(T("For"))+" "+h(personName(t.assignee))+" · "+h(T("from"))+" "+h(personName(t.by))+(t.due?" · "+h(T("due"))+" "+h(fmtDate(Date.parse(t.due))):"")+"</span>"+(t.note?"<span class='small'>"+h(t.note)+"</span>":"")+(late(t)?"<span class='chip bad'>"+h(T("Late"))+"</span>":"")+"</div>"+
    "<div class='ot-a'>"+(mine||gave?"<select data-chg='otStatus' data-id='"+h(t.id)+"' aria-label='"+h(T("Status"))+"'>"+[["todo","To do"],["doing","In progress"],["done","Done"]].map(o=>"<option value='"+o[0]+"'"+((t.status||"todo")===o[0]?" selected":"")+">"+h(T(o[1]))+"</option>").join("")+"</select>":"<span class='chip'>"+h(T({todo:"To do",doing:"In progress",done:"Done"}[t.status||"todo"]))+"</span>")+(gave?"<button class='icon-btn danger' data-act='otDel' data-id='"+h(t.id)+"' aria-label='Delete'>×</button>":"")+"</div></div>"; }).join("")+"</div></div>";
  return s;
}
async function otAdd(){ const me=myId(); const ppl=(meMem?subtree(me):allPeople()).filter(m=>!m.extra&&!memberIsSite(m));
  if(!ppl.length) return toast(T("Add people under you first (office people who see prices)."));
  const f=await openModal({title:T("Give a task"),ok:T("Save"),fields:[{name:"title",label:"Task",placeholder:"e.g. Enter last month's fuel receipts"},{name:"who",label:"For",type:"select",value:ppl[0].id,options:ppl.map(m=>({value:m.id,label:m.name+" — "+jobLabel(m)}))},{name:"due",label:"Due date",type:"date",value:addDays(today_(),3)},{name:"note",label:"Note (optional)"}]});
  if(!f||!f.title.trim()) return; const d={title:f.title.trim().slice(0,200),assignee:f.who,by:me,due:f.due,note:f.note||"",status:"todo",createdAt:Date.now()};
  const r=await pcol("otasks").add(d); otasks.push(Object.assign({id:r.id},d)); logAct("Gave a task",d.title+" → "+personName(d.assignee)); render(); toast(T("Task given")); }
async function otStatus(el){ const t=otasks.find(x=>x.id===el.dataset.id); if(!t) return; const st=el.value; await pdoc("otasks",t.id).update({status:st,doneAt:st==="done"?Date.now():null}); t.status=st; logAct("Task "+st,t.title); render(); }
async function otDel(id){ if(!await confirmBox(T("Delete this task?"),"",T("Delete"))) return; await pdoc("otasks",id).delete(); otasks=otasks.filter(x=>x.id!==id); render(); }

/* ---------------- site people adding their own assistants (phone app) ---------------- */
function wkTabs(){ const t=[]; if(wkCan("siteReport")||wkCan("store")) t.push(["today","Today"]); if(wkCan("store")||wkCan("storeReq")) t.push(["store","Store"]); if(wkCan("qc")) t.push(["qc","Quality"]); if(wkCan("safety")) t.push(["safety","Safety"]); if(wkCan("attend")) t.push(["att","Attendance"]); if(wkCan("drawings")) t.push(["docs","Drawings"]); t.push(["progress","Progress"],["tasks","Tasks"]); if(wkCan("siteReport")||wkCan("store")) t.push(["mine","My reports"]); if(wkCan("team")) t.push(["team","My team"]); if(!t.some(x=>x[0]===wk.tab)) wk.tab=t[0][0]; return t; }
function wkTeam(){ const mine=(wk.data.members||[]).filter(m=>m.parent===wk.mem.id);
  return "<div class='card'><div class='card-h'><h3>"+h(T("My team"))+"</h3><button class='btn' data-act='wkAddAsst'>+ "+h(T("Add an assistant"))+"</button></div><p class='hint'>"+h(T("Your assistants use this same site link. They get only the access you choose — never more than yours."))+"</p>"+
    (mine.length?mine.map(m=>"<div class='tp'><span class='tp-av site'>"+h((m.name||"?").slice(0,2).toUpperCase())+"</span><div class='tp-m'><b>"+h(m.name)+"</b><span class='muted small'>@"+h(m.username)+" · "+h(jobLabel(m))+"</span></div><div class='tp-a'>"+(m.extra?"<button class='icon-btn danger' data-act='wkDelAsst' data-id='"+h(m.id)+"' aria-label='Remove'>×</button>":"")+"</div></div>").join(""):"<p class='muted small'>"+h(T("No assistants yet."))+"</p>")+"</div>"; }
function wkAddAsst(){ const cap=new Set(permsOf(wk.mem)); let sel=new Set(cap);
  const m=modalShell(T("Add an assistant"),"<div class='row-fields'><label class='fld'><span>"+h(T("Full name"))+"</span><input id='waName'></label><label class='fld w-sm'><span>"+h(T("Username"))+"</span><input id='waUser' autocomplete='off'></label></div><p class='hint'>"+h(T("Untick anything the assistant should not do."))+"</p><div id='waPerms' class='pp-wrap'></div>",{ok:T("Add"),wide:true}); const $=q=>m.box.querySelector(q);
  const paint=()=>{ $("#waPerms").innerHTML=permPicker(sel,cap); $("#waPerms").querySelectorAll("[data-pp]").forEach(cb=>cb.addEventListener("change",()=>{ cb.checked?sel.add(cb.dataset.pp):sel.delete(cb.dataset.pp); })); };
  paint(); m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("[data-ok]").onclick=()=>{ const name=$("#waName").value.trim(), un=$("#waUser").value.trim().toLowerCase(); const perms=PK.filter(p=>sel.has(p)&&cap.has(p)&&!NEED_PRICES.has(p)&&p!=="prices");
    if(!/^[a-z0-9._]{3,20}$/.test(un)) return toast(T("Username must be 3–20 characters: letters, numbers, dot or underscore."));
    if((wk.data.members||[]).some(x=>x.username===un)) return toast(T("That username is taken. Try another.")); if(!perms.length) return toast(T("Tick at least one permission"));
    m.close(); guard(async()=>{ const code=newCode(); const rec={name:name||un,username:un,job:"assistant",perms,parent:wk.mem.id,role:perms.includes("store")&&!perms.includes("siteReport")?"storekeeper":"engineer",createdAt:Date.now(),by:wk.mem.username};
      const r=await db.collection("w/"+wk.key+"/x/m").add(rec); rec.codeHash=await codeHash(r.id,un,code); await db.doc("w/"+wk.key+"/x/m/"+r.id).update({codeHash:rec.codeHash});
      wk.data.members.push(Object.assign({id:r.id,extra:true},rec)); render();
      const link=siteUrl(wk.key); const msg=T("B.A.B.Y Engineering — {0}").replace("{0}",wk.data.name)+"\n"+T("Link")+": "+link+"\n"+T("Username")+": "+un+"\n"+T("Access code")+": "+code;
      const mm=modalShell(T("Access for @{0}").replace("{0}",un),"<div class='code-big num'>"+h(code)+"</div><textarea id='codeMsg' class='notr' rows='5' readonly>"+h(msg)+"</textarea><button class='btn' id='codeCopy'>"+h(T("Copy message"))+"</button>",{ok:T("Done"),cancel:false});
      mm.box.querySelector("[data-ok]").onclick=mm.close; mm.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=mm.close); mm.box.querySelector("#codeCopy").onclick=()=>copyText(msg); }); }; }
async function wkDelAsst(id){ if(!await confirmBox(T("Remove this assistant?"),"",T("Remove"))) return; await db.doc("w/"+wk.key+"/x/m/"+id).delete(); wk.data.members=wk.data.members.filter(x=>x.id!==id); render(); }

/* ---------------- wiring ---------------- */
{ const _lm=loadMembers; loadMembers=async function(){ const on=here(); await _lm(); if(!on()) return; let L=[]; if(P&&P.siteKey){ try{ const s=await db.collection("w/"+P.siteKey+"/x/m").get(); L=s.docs.map(d=>Object.assign({id:d.id,extra:true},d.data())); }catch(e){} } if(on()) siteExtra=L; }; }
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); try{ otasks=await getAll("otasks"); }catch(e){ otasks=[]; } }; }
{ const _r=render; render=function(){ if(P&&view==="project"&&!tabAllowed(tab)){ const f=TAB_ORDER.find(t=>tabAllowed(t[0])); if(f) tab=f[0]; } _r(); }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project") return A; try{ const me=myId(); otasks.filter(t=>t.assignee===me&&t.status!=="done"&&t.due&&t.due<today_()).forEach(t=>A.push({lvl:"warn",t:T("Your task is late")+": "+t.title,d:T("due")+" "+fmtDate(Date.parse(t.due))+" · "+T("from")+" "+personName(t.by),go:{tab:"team"}})); }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
Object.assign(ACT,{
  teamView:d=>{ teamView=d.v; if(d.v==="tasks") otFilter=otasks.some(t=>t.assignee===myId())?"mine":"all"; render(); },
  personAdd:d=>personModal({parent:d.parent}), personEdit:d=>{ const m=allPeople().find(x=>x.id===d.id); if(m) personModal({edit:m}); }, personCode:d=>personCode(d.id), personDel:d=>personDel(d.id),
  addMember:()=>personModal({parent:myId()}), setupTeam:()=>{ tab="team"; render(); },
  otAdd:()=>otAdd(), otDel:d=>otDel(d.id), otFilter:d=>{ otFilter=d.v; render(); },
  wkAddAsst:()=>wkAddAsst(), wkDelAsst:d=>wkDelAsst(d.id)
});
Object.assign(CHG,{ otStatus:el=>otStatus(el) });
["teamView","personAdd","personEdit","personCode","personDel","otAdd","otDel","otFilter","wkAddAsst","wkDelAsst","addMember","setupTeam"].forEach(a=>RO_ACTS.add(a)); RO_CHG.add("otStatus");
