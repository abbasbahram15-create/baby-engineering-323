a=open('app.js').read()
def ra(o,n):
    global a
    assert a.count(o)==1,(o[:70],a.count(o)); a=a.replace(o,n)
ra('let canWrite=true, canExport=true, userCap=null, rateView="prices";',
'''let canWrite=true, canExport=true, userCap=null, rateView="prices";
let uid=null, isOwnerUser=false, baseCanWrite=true, sharedMode=null;
const APP_URL="https://claude.ai/artifact/LdQ6JzTF1SZ7ACy39EHCrY";''')
ra('''    try{ const w=await userCap.can("data.write"); canWrite = (w!==false); }catch(e){ canWrite=true; }
    try{ canExport = !!(await userCap.canEdit()); }catch(e){ canExport=false; }
  } else { canWrite=false; canExport=false; }''','''    try{ const w=await userCap.can("data.write"); canWrite = (w!==false); }catch(e){ canWrite=true; }
    try{ uid = await userCap.id(); }catch(e){ uid=null; }
    try{ isOwnerUser = !!(await userCap.isOwner()); }catch(e){ isOwnerUser=false; }
  } else { canWrite=false; }
  baseCanWrite=canWrite; canExport=canWrite;''')
ra('''const pcol = n => db.collection("projects/"+P.id+"/"+n);
const pdoc = (n,id) => db.doc("projects/"+P.id+"/"+n+"/"+id);''','''// every user's projects live in their own private space: data/users/<id>/<projectId>/...
const B = () => "data/users/"+uid;
const pcol = n => db.collection(B()+"/"+P.id+"/"+n);
const pdoc = (n,id) => db.doc(B()+"/"+P.id+"/"+n+"/"+id);
const projDoc = id => db.doc(B()+"/"+id);''')
ra('''  const s = await db.collection("projects").orderBy("updatedAt","desc").limit(200).get();
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data()));''','''  const s = await db.collection(B()).get();
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project").sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));''')
ra('''    const s=await db.collection("materials").get();''','''    const s=await db.collection(B()+"/_lib/materials").get();''')
ra('''  await db.doc("materials/r_"+itemId).set(''','''  await db.doc(B()+"/_lib/materials/r_"+itemId).set(''')
ra('''  try{ const s=await db.doc("settings/consumption").get(); consOverride = (s.exists && s.data().values) || {}; }catch(e){ consOverride={}; }''',
'''  try{ const s=await db.doc(B()+"/_cons").get(); consOverride = (s.exists && s.data().values) || {}; }catch(e){ consOverride={}; }''')
ra('''async function saveCons(){ await db.doc("settings/consumption").set({values:consOverride, updatedAt:Date.now()}); }''',
'''async function saveCons(){ await db.doc(B()+"/_cons").set({kind:"settings",values:consOverride, updatedAt:Date.now()}); }''')
ra('''async function touch(patch){ await db.doc("projects/"+P.id).update(Object.assign({updatedAt:Date.now()},patch||{})); }''',
'''async function touch(patch){ if(sharedMode) return; await projDoc(P.id).update(Object.assign({updatedAt:Date.now()},patch||{})); scheduleShareSync(); }''')
ra('''    crumb.textContent="Projects";
    tb.innerHTML="<button class='btn' data-act='newProject'>New project</button>";''','''    crumb.textContent="My projects";
    tb.innerHTML=baseCanWrite?"<button class='btn' data-act='newProject'>New project</button>":"";''')
ra('''    crumb.textContent=P.name;
    tb.innerHTML="<button class='btn ghost' data-act='home'>All projects</button>";''','''    crumb.textContent=(sharedMode?"Shared · ":"")+P.name;
    tb.innerHTML=(sharedMode?"":"<button class='btn ghost' data-act='share'>"+(P.shareKey?"Shared ✓":"Share")+"</button> ")+"<button class='btn ghost' data-act='home'>My projects</button>";''')
ra('''  let s=(!canWrite?"<div class='ro-note'>View only. Ask the owner for edit access to change this project.</div>":"")+"<section class='proj-head'>"+''',
'''  let s=(sharedMode?"<div class='ro-note'><b>Shared with you.</b> You are seeing exactly what the owner shared, view only. It updates when they change the project.</div>":!canWrite?"<div class='ro-note'>View only.</div>":"")+"<section class='proj-head'>"+''')
ra('''function exportBtn(){ return canExport ? "<button class='btn' data-act='export'>Export to Excel</button>" : "<span class='muted small'>Excel export is for the project owner and editors.</span>"; }''',
'''function exportBtn(){ return canExport ? "<button class='btn' data-act='export'>Export to Excel</button>" : "<span class='muted small'>Download is turned off for shared projects.</span>"; }''')
ra('''tabBtn("purchase","Purchase list")+tabBtn("rates","Rate library")''','''tabBtn("purchase","Purchase list")+(sharedMode?"":tabBtn("rates","Rate library"))''')
ra('''      "<div class='pc-top'><span class='chip'>"+h(SCOPES[p.scope]||"Project")+"</span>"+''','''      "<div class='pc-top'><span class='btn-row'><span class='chip'>"+h(SCOPES[p.scope]||"Project")+"</span>"+(p.shareKey?"<span class='chip ok'>Shared</span>":"")+"</span>"+''')
ra('''  if(!projects.length){
    return s+''','''  if(!baseCanWrite) s+="<div class='ro-note'>Your access to BIOS BOQ is view-only, so you can't create projects yet. Ask the app owner to give you Contributor access. Projects shared with you open from their link.</div>";
  if(!projects.length){
    return s+''')
ra('''<p>Measure rooms from a CAD file, a plan image or typed dimensions, then price every finish, fixture and structural item down to the last bag of cement.</p></section>";''',
'''<p>Measure rooms from a CAD file, a plan image or typed dimensions, then price every finish, fixture and structural item down to the last bag of cement. Your projects are private to you until you share one.</p></section>";''')
open('app.js','w').write(a)

s=open('actions.js').read()
def rs(o,n):
    global s
    assert s.count(o)==1,(o[:70],s.count(o)); s=s.replace(o,n)
rs('''  const ref=await db.collection("projects").add({name:''','''  const ref=await db.collection(B()).add({kind:"project",name:''')
rs('''  const snap=await db.doc("projects/"+id).get();''','''  const snap=await projDoc(id).get();''')
rs('''  for(const n of ["lineItems","rooms","units","floors"]){ const s=await db.collection("projects/"+id+"/"+n).get(); for(const d of s.docs) await db.doc("projects/"+id+"/"+n+"/"+d.id).delete(); }
  await db.doc("projects/"+id).delete();''','''  if(p && p.shareKey) await deleteShare(p.shareKey, p.shareChunks);
  for(const n of ["lineItems","rooms","units","floors"]){ const s=await db.collection(B()+"/"+id+"/"+n).get(); for(const d of s.docs) await db.doc(B()+"/"+id+"/"+n+"/"+d.id).delete(); }
  await projDoc(id).delete();''')
rs('''    if(!mat && !lab){ delete lib[id]; await db.doc("materials/r_"+id).delete().catch(()=>{}); }''','''    if(!mat && !lab){ delete lib[id]; await db.doc(B()+"/_lib/materials/r_"+id).delete().catch(()=>{}); }''')
rs('''  home:async()=>{ view="dashboard"; P=null; tracer=null; await loadProjects(); render(); },''',
'''  home:async()=>{ const wasShared=!!sharedMode; sharedMode=null; canWrite=baseCanWrite; canExport=baseCanWrite; if(wasShared){ try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){} await loadCons(); }
    view="dashboard"; P=null; tracer=null; if(uid) await loadProjects(); render(); },
  share:()=>shareDialog(),''')
rs('''const RO_ACTS=new Set(["home","openProject","tab","select","export","rateView"]);''','''const RO_ACTS=new Set(["home","openProject","tab","select","export","rateView","share"]);''')

# share + boot
i=s.index("/* ============================================================\n   BOOT")
s=s[:i]+'''/* ============================================================
   SHARING — a project is private until its owner shares it.
   Sharing publishes a read-only copy at a secret path (sh/<key>/x/...).
   The copy can't be found by listing; only someone holding the link can
   open it, and it refreshes automatically when the owner edits the project.
   ============================================================ */
function newKey(){ const a=new Uint8Array(20); crypto.getRandomValues(a); const c="abcdefghijkmnpqrstuvwxyz23456789"; return Array.from(a,b=>c[b%c.length]).join(""); }
function shareUrl(k){ return APP_URL+"#s-"+k; }
const CHUNK=500;
async function publishShare(){
  if(!P||!P.shareKey||sharedMode) return;
  const base="sh/"+P.shareKey+"/x/";
  const proj=Object.assign({},P); delete proj.shareKey; delete proj.shareChunks; delete proj.id;
  const rc=Math.max(1,Math.ceil(rooms.length/CHUNK)), ic=Math.max(1,Math.ceil(items.length/CHUNK));
  for(let i=0;i<rc;i++) await db.doc(base+"r"+i).set({list:rooms.slice(i*CHUNK,(i+1)*CHUNK)});
  for(let i=0;i<ic;i++) await db.doc(base+"i"+i).set({list:items.slice(i*CHUNK,(i+1)*CHUNK)});
  const old=P.shareChunks||{rc:0,ic:0};
  for(let i=rc;i<old.rc;i++) await db.doc(base+"r"+i).delete().catch(()=>{});
  for(let i=ic;i<old.ic;i++) await db.doc(base+"i"+i).delete().catch(()=>{});
  await db.doc(base+"meta").set({kind:"share",v:1,project:proj,floors,units,cons:consOverride,rc,ic,updatedAt:Date.now()});
  if(old.rc!==rc||old.ic!==ic){ P.shareChunks={rc,ic}; await projDoc(P.id).update({shareChunks:P.shareChunks}); }
}
let shareTimer=null;
function scheduleShareSync(){ if(!P||!P.shareKey||sharedMode) return; clearTimeout(shareTimer); shareTimer=setTimeout(()=>{ publishShare().catch(e=>console.error("share sync",e)); },2500); }
async function deleteShare(key, chunks){
  const base="sh/"+key+"/x/"; const c=chunks||{rc:1,ic:1};
  await db.doc(base+"meta").delete().catch(()=>{});
  for(let i=0;i<Math.max(1,c.rc);i++) await db.doc(base+"r"+i).delete().catch(()=>{});
  for(let i=0;i<Math.max(1,c.ic);i++) await db.doc(base+"i"+i).delete().catch(()=>{});
}
async function shareDialog(){
  if(!P.shareKey){
    const ok=await openModal({title:"Share this project", ok:"Create share link", message:"Anyone you send the link to opens BIOS BOQ on <b>this project only</b>, view only: rooms, bill of quantities and purchase list. They can't edit, copy or download it, and they can't see your other projects or your rate library.<br><br>The shared copy updates automatically when you change the project. You can stop sharing at any time."});
    if(!ok) return;
    P.shareKey=newKey(); P.shareChunks={rc:0,ic:0}; P.sharedAt=Date.now();
    await projDoc(P.id).update({shareKey:P.shareKey,shareChunks:P.shareChunks,sharedAt:P.sharedAt});
    toast("Creating link…"); await publishShare(); render();
  }
  const url=shareUrl(P.shareKey);
  const m=modalShell("Share link","<p class='modal-msg'>Send this link. It opens <b>"+h(P.name)+"</b> in BIOS BOQ, view only. The person needs to be signed in to Claude.</p><div class='copy-row'><input id='shareUrl' readonly value='"+h(url)+"'><button class='btn' id='copyBtn'>Copy</button></div><p class='hint'>Shared "+h(fmtDate(P.sharedAt))+". Changes you make appear for them within a few seconds.</p><button class='btn small danger-ghost' id='stopShare'>Stop sharing</button>",{ok:"Done",cancel:false});
  m.box.querySelector("[data-ok]").onclick=m.close; m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.box.querySelector("#copyBtn").onclick=()=>{ const inp=m.box.querySelector("#shareUrl");
    const done=()=>toast("Link copied");
    try{ navigator.clipboard.writeText(url).then(done,()=>{ inp.select(); toast("Press Ctrl+C to copy"); }); }catch(e){ inp.select(); toast("Press Ctrl+C to copy"); } };
  m.box.querySelector("#stopShare").onclick=()=>{ m.close(); guard(async()=>{
    if(!await confirmBox("Stop sharing?","The link stops working for everyone who has it. You can share again later with a new link.","Stop sharing")) return;
    await deleteShare(P.shareKey,P.shareChunks); P.shareKey=null; P.shareChunks=null;
    await projDoc(P.id).update({shareKey:null,shareChunks:null}); render(); toast("Sharing stopped"); }); };
}
async function openShared(key){
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> Opening shared project…</div>";
  const base="sh/"+key+"/x/";
  const m=await db.doc(base+"meta").get();
  if(!m.exists){ view="dashboard"; sharedMode=null; document.getElementById("main").innerHTML="<div class='empty-card'><h3>This share link doesn't work any more</h3><p>The owner may have stopped sharing the project. Ask them for a new link.</p><button class='btn' data-act='home'>Go to my projects</button></div>"; return; }
  const d=m.data(); let rs=[], is=[];
  for(let i=0;i<(d.rc||1);i++){ const x=await db.doc(base+"r"+i).get(); if(x.exists) rs=rs.concat(x.data().list||[]); }
  for(let i=0;i<(d.ic||1);i++){ const x=await db.doc(base+"i"+i).get(); if(x.exists) is=is.concat(x.data().list||[]); }
  sharedMode={key}; canWrite=false; canExport=false;
  P=Object.assign({id:"shared"},d.project||{}); floors=d.floors||[]; units=d.units||[]; rooms=rs; items=is; consOverride=d.cons||{}; lib={};
  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; view="project"; tab="boq"; sel={type:"project",id:null};
  render(); window.scrollTo(0,0);
}
function hashKey(){ const m=(location.hash||"").match(/^#s-([a-z0-9]{12,40})$/); return m?m[1]:null; }
window.addEventListener("hashchange",()=>{ const k=hashKey(); if(k && (!sharedMode||sharedMode.key!==k)) guard(()=>openShared(k)); });

/* move projects saved by the first version (shared folder) into the owner's private space, once */
async function migrateLegacy(){
  if(!isOwnerUser || !uid) return;
  let legacy; try{ legacy=await db.collection("projects").get(); }catch(e){ return; }
  if(!legacy.docs.length) return;
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> Moving your "+legacy.docs.length+" projects into your private space…</div>";
  for(const d of legacy.docs){
    const pid=d.id; await db.doc(B()+"/"+pid).set(Object.assign({kind:"project"},d.data()));
    for(const n of ["floors","units","rooms","lineItems"]){
      const s=await db.collection("projects/"+pid+"/"+n).get();
      for(const x of s.docs){ await db.doc(B()+"/"+pid+"/"+n+"/"+x.id).set(x.data()); await db.doc("projects/"+pid+"/"+n+"/"+x.id).delete(); }
    }
    await db.doc("projects/"+pid).delete();
  }
  try{ const mt=await db.collection("materials").get(); for(const x of mt.docs){ await db.doc(B()+"/_lib/materials/"+x.id).set(x.data()); await db.doc("materials/"+x.id).delete(); } }catch(e){}
  try{ const c=await db.doc("settings/consumption").get(); if(c.exists){ await db.doc(B()+"/_cons").set(Object.assign({kind:"settings"},c.data())); await db.doc("settings/consumption").delete(); } }catch(e){}
  toast("Your projects are now private to you");
}

'''+s[i:]
rs('''  if(!ok){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>Sign in to use BOQ Takeoff</h3><p>Projects are saved to your claude.ai account. Open this page from its own link while signed in.</p></div>"; return; }
  try{ await loadProjects(); }catch(e){ console.error(e); }
  render();''','''  if(!ok || !uid){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>Sign in to use BIOS BOQ</h3><p>Projects are saved privately to your Claude account. Open this page from its link while signed in.</p></div>"; return; }
  const k=hashKey();
  if(k){ await guard(()=>openShared(k)); return; }
  try{ await migrateLegacy(); }catch(e){ console.error(e); }
  try{ await loadProjects(); await loadCons(); }catch(e){ console.error(e); }
  render();''')
open('actions.js','w').write(s)

h=open('shell.html').read()
h=h.replace(".wq{margin-bottom:6px}",".wq{margin-bottom:6px}\n.copy-row{display:flex;gap:8px}.copy-row input{font-family:var(--f-mono);font-size:12px}",1)
open('shell.html','w').write(h)
