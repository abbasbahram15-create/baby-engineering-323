a=open('app.js').read()
def ra(o,n,c=1):
    global a
    assert a.count(o)==c,(o[:80],a.count(o)); a=a.replace(o,n)
ra('''// every user's projects live in their own private space: data/users/<id>/<projectId>/...
const B = () => "data/users/"+uid;
const pcol = n => db.collection(B()+"/"+P.id+"/"+n);
let shareDirty=false;
const pdoc = (n,id) => { shareDirty=true; return db.doc(B()+"/"+P.id+"/"+n+"/"+id); };
const projDoc = id => db.doc(B()+"/"+id);''','''/* Storage layout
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
const projDoc = () => db.doc(projRoot);''')
ra('''  const s = await db.collection(B()).get();
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project").sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));''',
'''  const s = await db.collection(SPACE()+"/p").get();
  projects = s.docs.map(d=>Object.assign({id:d.id},d.data())).filter(p=>p.kind==="project"||p.kind==="teamref");
  // team projects: show their live name and totals
  await Promise.all(projects.filter(p=>p.kind==="teamref").map(async p=>{ try{ const m=await db.doc(rootOf(p)).get(); if(m.exists){ const d=m.data(); Object.assign(p,{name:d.name,grandTotal:d.grandTotal,totalArea:d.totalArea,roomCount:d.roomCount,currency:d.currency,updatedAt:d.updatedAt,scope:d.scope,teamOwner:d.teamOwner}); } else p.gone=true; }catch(e){ p.gone=true; } }));
  projects.sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));''')
ra('''    const s=await db.collection(B()+"/_lib/materials").get();''','''    const s=await db.collection(SPACE()+"/lib").get();''')
ra('''  await db.doc(B()+"/_lib/materials/r_"+itemId).set(''','''  await db.doc(SPACE()+"/lib/r_"+itemId).set(''')
ra('''  try{ const s=await db.doc(B()+"/_cons").get();''','''  try{ const s=await db.doc(SPACE()+"/s/cons").get();''')
ra('''async function saveCons(){ await db.doc(B()+"/_cons").set(''','''async function saveCons(){ await db.doc(SPACE()+"/s/cons").set(''')
ra('''await projDoc(P.id).update(Object.assign({updatedAt:Date.now()},patch||{})); scheduleShareSync(); }''','''await projDoc().update(Object.assign({updatedAt:Date.now()},patch||{})); scheduleShareSync(); }''')
open('app.js','w').write(a)

s=open('actions.js').read()
def rs(o,n,c=1):
    global s
    assert s.count(o)==c,(o[:80],s.count(o)); s=s.replace(o,n)
rs('''  const ref=await db.collection(B()).add({kind:"project",''','''  const ref=await db.collection(SPACE()+"/p").add({kind:"project",''')
rs('''  P={id:ref.id};''','''  P={id:ref.id}; projRoot=ownRoot(ref.id);''')
rs('''  const snap=await projDoc(id).get();''','''  const pl=projects.find(x=>x.id===id); projRoot = pl ? rootOf(pl) : ownRoot(id);
  if(pl && pl.gone){ if(await confirmBox("Team project no longer available","The owner removed this team project or changed its invite link. Remove it from your list?","Remove")){ await db.doc(ownRoot(id)).delete(); await loadProjects(); render(); } return; }
  const snap=await projDoc().get();''')
rs('''  P=Object.assign({id},snap.data());''','''  P=Object.assign({},snap.data(),{id}); if(pl&&pl.kind==="teamref"){ P.teamKey=pl.key; }''')
rs('''  if(p && p.shareKey) await deleteShare(p.shareKey, p.shareChunks);
  for(const n of ["lineItems","rooms","units","floors"]){ const s=await db.collection(B()+"/"+id+"/"+n).get(); for(const d of s.docs) await db.doc(B()+"/"+id+"/"+n+"/"+d.id).delete(); }
  await projDoc(id).delete();''','''  if(p && p.kind==="teamref"){ await db.doc(ownRoot(id)).delete(); if(p.teamOwner===uid) await wipeProject(rootOf(p), p.shareKey); toast("Removed from your list"); await loadProjects(); render(); return; }
  if(p && p.shareKey) await deleteShare(p.shareKey, p.shareChunks);
  await wipeProject(ownRoot(id));''')
rs('''async function deleteProject(id){''','''const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","actuals"];
async function wipeProject(root){
  for(const n of SUBCOLS){ const q=await db.collection(root+"/"+n).get(); for(const d of q.docs) await db.doc(root+"/"+n+"/"+d.id).delete(); }
  await db.doc(root).delete();
}
async function copyProject(fromRoot, toRoot, extra){
  const m=await db.doc(fromRoot).get(); const data=Object.assign({},m.exists?m.data():{},extra||{});
  await db.doc(toRoot).set(data);
  for(const n of SUBCOLS){ const q=await db.collection(fromRoot+"/"+n).get(); for(const d of q.docs) await db.doc(toRoot+"/"+n+"/"+d.id).set(d.data()); }
}
async function deleteProject(id){''')
rs('''    if(!mat && !lab){ delete lib[id]; await db.doc(B()+"/_lib/materials/r_"+id).delete().catch(()=>{}); }''','''    if(!mat && !lab){ delete lib[id]; await db.doc(SPACE()+"/lib/r_"+id).delete().catch(()=>{}); }''')
s=s.replace("await projDoc(P.id).update(","await projDoc().update(")
# migration rewrite
i=s.index("/* move projects saved by the first version")
j=s.index("/* ============================================================\n   BOOT")
s=s[:i]+'''/* move data saved by earlier versions into the user's space u/<id>/..., once */
async function moveTree(fromDoc, toDoc, subs){
  const m=await db.doc(fromDoc).get(); if(!m.exists) return false;
  await db.doc(toDoc).set(m.data());
  for(const n of subs){ const q=await db.collection(fromDoc+"/"+n).get(); for(const d of q.docs){ await db.doc(toDoc+"/"+n+"/"+d.id).set(d.data()); await db.doc(fromDoc+"/"+n+"/"+d.id).delete(); } }
  await db.doc(fromDoc).delete(); return true;
}
async function migrateLegacy(){
  if(!uid) return;
  const say=t=>{ document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> "+h(t)+"</div>"; };
  // v4/v5: data/users/<id>
  try{
    const old="data/users/"+uid; const q=await db.collection(old).get();
    const projs=q.docs.filter(d=>d.data().kind==="project");
    if(projs.length) say("Updating your projects to the new version…");
    for(const d of projs) await moveTree(old+"/"+d.id, ownRoot(d.id), ["floors","units","rooms","lineItems"]);
    const c=await db.doc(old+"/_cons").get(); if(c.exists){ await db.doc(SPACE()+"/s/cons").set(c.data()); await db.doc(old+"/_cons").delete(); }
    const l=await db.collection(old+"/_lib/materials").get(); for(const x of l.docs){ await db.doc(SPACE()+"/lib/"+x.id).set(x.data()); await db.doc(old+"/_lib/materials/"+x.id).delete(); }
  }catch(e){ console.warn("migrate v5",e); }
  // v1–v3: shared folder, owner only
  if(!isOwnerUser) return;
  let legacy; try{ legacy=await db.collection("projects").get(); }catch(e){ return; }
  if(!legacy.docs.length) return;
  say("Moving your "+legacy.docs.length+" projects into your private space…");
  for(const d of legacy.docs){ const pid=d.id; await db.doc(ownRoot(pid)).set(Object.assign({kind:"project"},d.data()));
    for(const n of ["floors","units","rooms","lineItems"]){ const q=await db.collection("projects/"+pid+"/"+n).get(); for(const x of q.docs){ await db.doc(ownRoot(pid)+"/"+n+"/"+x.id).set(x.data()); await db.doc("projects/"+pid+"/"+n+"/"+x.id).delete(); } }
    await db.doc("projects/"+pid).delete(); }
  try{ const mt=await db.collection("materials").get(); for(const x of mt.docs){ await db.doc(SPACE()+"/lib/"+x.id).set(x.data()); await db.doc("materials/"+x.id).delete(); } }catch(e){}
  try{ const c=await db.doc("settings/consumption").get(); if(c.exists){ await db.doc(SPACE()+"/s/cons").set(Object.assign({kind:"settings"},c.data())); await db.doc("settings/consumption").delete(); } }catch(e){}
  toast("Your projects are now private to you");
}

'''+s[j:]
open('actions.js','w').write(s)
