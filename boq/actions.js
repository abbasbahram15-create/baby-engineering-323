/* ============================================================
   GENERIC MODAL
   ============================================================ */
function modalShell(title, bodyHtml, opts){
  opts=opts||{};
  const root=document.getElementById("modal-root");
  const ov=document.createElement("div"); ov.className="modal-ov";
  ov.innerHTML="<div class='modal"+(opts.wide?" wide":"")+"' role='dialog' aria-modal='true'><div class='modal-h'><h3>"+h(title)+"</h3><button class='icon-btn' data-x aria-label='Close'>×</button></div><div class='modal-b'>"+bodyHtml+"</div>"+
    "<div class='modal-f'>"+(opts.cancel===false?"":"<button class='btn ghost' data-x>"+h(opts.cancel||"Cancel")+"</button>")+"<button class='btn"+(opts.danger?" danger":"")+"' data-ok>"+h(opts.ok||"OK")+"</button></div></div>";
  root.appendChild(ov);
  const box=ov.querySelector(".modal");
  const close=()=>{ if(ov.parentNode) ov.parentNode.removeChild(ov); };
  return {ov, box, close};
}
const optHtml=(l,v)=>l.map(o=>"<option value='"+h(o.value)+"'"+(o.value===v?" selected":"")+">"+h(o.label)+"</option>").join("");
function openModal(o){
  return new Promise(res=>{
    let body=o.message?"<div class='modal-msg'>"+o.message+"</div>":"";
    (o.fields||[]).forEach((f,i)=>{
      body+="<label class='fld'><span>"+h(f.label)+"</span>";
      if(f.type==="select") body+="<select data-f='"+i+"'>"+f.options.map(op=>{ const v=typeof op==="object"?op.value:op, l=typeof op==="object"?op.label:op; return "<option value='"+h(v)+"'"+(String(v)===String(f.value)?" selected":"")+">"+h(l)+"</option>"; }).join("")+"</select>";
      else body+="<input data-f='"+i+"' type='"+(f.type||"text")+"'"+(f.step?" step='"+f.step+"'":"")+" value='"+h(f.value==null?"":f.value)+"' placeholder='"+h(f.placeholder||"")+"'>";
      body+=(f.hint?"<em class='hint'>"+h(f.hint)+"</em>":"")+"</label>";
    });
    const m=modalShell(o.title, body, {ok:o.ok, cancel:o.cancel, danger:o.danger});
    if(o.after) o.after(m.box);
    const first=m.box.querySelector("[data-f]"); if(first) first.focus(); else m.box.querySelector("[data-ok]").focus();
    m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=()=>{ m.close(); res(null); });
    m.box.querySelector("[data-ok]").onclick=()=>{ const out={}; (o.fields||[]).forEach((f,i)=>{ out[f.name]=m.box.querySelector("[data-f='"+i+"']").value; }); m.close(); res(out); };
    m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape"){ m.close(); res(null); } if(e.key==="Enter" && e.target.tagName==="INPUT"){ m.box.querySelector("[data-ok]").click(); } });
  });
}
const confirmBox=(title,msg,ok)=>openModal({title, message:msg, ok:ok||"Delete", danger:true}).then(r=>r!==null);
const infoBox=(title,msg)=>openModal({title, message:msg, ok:"OK", cancel:false});

/* ============================================================
   PROJECT CRUD
   ============================================================ */
function ordinal(n){ if(n===0) return "Ground Floor"; const s=["th","st","nd","rd"], v=n%100; return n+(s[(v-20)%10]||s[v]||s[0])+" Floor"; }
async function actNewProject(){
  const f=await openModal({title:"New project", ok:"Create project", fields:[
    {name:"name",label:"Project name",placeholder:"e.g. Al-Mansour Residence"},
    {name:"scope",label:"What are you measuring?",type:"select",value:"apartment",options:[{value:"room",label:"A single room"},{value:"apartment",label:"One apartment"},{value:"floor",label:"One floor"},{value:"building",label:"A whole building"}]},
    {name:"floors",label:"Number of floors (building only)",type:"number",value:"3"},
    {name:"apts",label:"Apartments per floor (floor / building)",type:"number",value:"2"},
    {name:"client",label:"Client (optional)"},{name:"location",label:"Location (optional)"},
    {name:"currency",label:"Currency",type:"select",value:"IQD",options:[{value:"IQD",label:"Iraqi dinar (IQD)"},{value:"USD",label:"US dollar (USD)"}]},
    {name:"fx",label:"Exchange rate: 1 USD = … IQD",type:"number",value:"1310",hint:"Used to convert rates between IQD and USD. You can change it later."}
  ].concat(templates.filter(t=>t.kind==="project").length?[{name:"tpl",label:"Start from",type:"select",value:"",options:[{value:"",label:"Empty project"}].concat(templates.filter(t=>t.kind==="project").map(t=>({value:t.id,label:T("Template")+": "+t.name})))}]:[])});
  if(!f || !f.name.trim()) return;
  const now=Date.now();
  const ref=await db.collection(SPACE()+"/p").add({kind:"project",name:f.name.trim(),client:f.client||"",location:f.location||"",currency:f.currency==="USD"?"USD":"IQD",fx:num(f.fx,1310)||1310,scope:f.scope,concChk:322,wallHeightDefault:2.8,wallMeasure:"centre",grandTotal:0,totalArea:0,roomCount:0,createdAt:now,updatedAt:now});
  P={id:ref.id}; projRoot=ownRoot(ref.id);
  const nF = f.scope==="building" ? Math.max(1,Math.min(60,parseInt(f.floors,10)||1)) : 1;
  const nA = f.scope==="apartment" ? 1 : (f.scope==="floor"||f.scope==="building") ? Math.max(0,Math.min(40,parseInt(f.apts,10)||0)) : 0;
  const tplSel = f.tpl ? templates.find(t=>t.id===f.tpl) : null;
  if(tplSel){ P=Object.assign({},P,{name:f.name.trim()}); await applyProjectTemplate(tplSel); }
  else for(let i=0;i<nF;i++){
    const fr=await pcol("floors").add({name:ordinal(i),repeat:1,sortOrder:i,createdAt:now+i});
    for(let j=0;j<nA;j++) await pcol("units").add({floorId:fr.id,name:"Apartment "+(nF>1?(i===0?"G":i)+"-":"")+String.fromCharCode(65+j),utype:"",repeat:1,sortOrder:j,createdAt:now+j});
  }
  toast("Project created");
  await openProject(ref.id);
}
async function openProject(id){
  const pl=projects.find(x=>x.id===id); projRoot = pl ? rootOf(pl) : ownRoot(id);
  if(pl && (pl.off||pl.noAcc)){ await readTeam(pl); if(!pl.gone||!pl.off) render(); }   // tried once more
  if(pl && pl.off){ teamOff(); return; }
  if(pl && pl.noAcc){ if(await openModal({title:"No access",message:"You no longer have access to this team project. Ask its owner for a new invite link, or remove it from your list.",ok:"Remove",cancel:"Close",danger:true})!==null){ await db.doc(ownRoot(id)).delete(); await loadProjects(); render(); } return; }
  if(pl && pl.gone){ if(await confirmBox("Team project no longer available","The owner removed this team project or changed its invite link. Remove it from your list?","Remove")){ await db.doc(ownRoot(id)).delete(); await loadProjects(); render(); } return; }
  if(pl && pl.restoring){ if(await confirmBox("Restore not finished","This copy is not complete: the restore was stopped before the end. Remove it and restore the backup file again. If the restore is still running in another window, wait until it has ended.","Remove")){ await wipeProject(projRoot); await loadProjects(); render(); } return; }
  const snap=await projDoc().get();
  if(snap.queueOnly) throw noAnswer();
  if(!snap.exists){ toast("That project no longer exists"); await loadProjects(); render(); return; }
  if(snap.data().kind==="teamref"&&!(pl&&pl.kind==="teamref")){ await loadProjects(); if((projects.find(x=>x.id===id)||{}).kind==="teamref") return openProject(id); }   // its invite link was made in another window: the project stands in its new place
  P=Object.assign({},snap.data(),{id}); if(pl&&pl.kind==="teamref"){ P.teamKey=pl.key; }
//@{boq
  if(!adminViewing) canWrite=baseCanWrite&&!P.convJob;
//@}
  await Promise.all([loadProjectData(), loadLibrary(), loadCons()]);
//@{full
  aiCheck=null; variations=[]; diary=[]; deliveries=[]; actLog=[]; smRoom=null;
//@}
//@{boq
  aiCheck=null; actLog=[];
//@}
//@{full
  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; versions=[]; certs=[]; contract=null; actuals=[]; cmpA="current"; cmpB=null; wiFrom=null; wiTo=null; rfqSel=new Set();
//@}
//@{boq
  tracer=null; aiReview=null; tracerTarget=null; boqScope="all"; versions=[]; cmpA="current"; cmpB=null; wiFrom=null; wiTo=null; rfqSel=new Set();
//@}
  view="project"; tab="building";
  const firstUnit=units[0];
  sel = P.scope==="apartment"&&firstUnit ? {type:"unit",id:firstUnit.id} : (P.scope==="room"||P.scope==="floor")&&floors[0] ? {type:"floor",id:floors[0].id} : {type:"project",id:null};
  if(P.scope==="room" && rooms[0]) sel={type:"room",id:rooms[0].id};
  render(); window.scrollTo(0,0);
}
// every list of records a project can hold, the same in the full app and in the BOQ apps: a backup, a copy or a deletion must not leave out what this edition does not show
const SUBCOLS=["lineItems","rooms","units","floors","versions","certs","contract","actuals","variations","diary","deliveries","log","members","purchases","labourPay","tasks","quotes","subs","subPays","equip","equipLog","receipts","expenses","workers","advances","wagePays","docs","att","otasks","imports","guar","meet","pchecks","invoices","supPays"];
async function wipeProject(root,keepRecord){
  for(const n of SUBCOLS){ const q=await db.collection(root+"/"+n).get(); for(const d of q.docs) await db.doc(root+"/"+n+"/"+d.id).delete(); }
  if(!keepRecord) await db.doc(root).delete();
}
// a project as the server has it, complete or not at all: a copy or a backup must never be made from the part that waits on this device
async function wholeProject(root,cols){ const m=await db.doc(root).get(); if(m.queueOnly||!m.exists) throw noAnswer(); const w={data:Object.assign({},m.data()),cols:{},n:0};
  for(const c of cols){ const q=await db.collection(root+"/"+c).get(); if(q.queueOnly) throw noAnswer(); if(q.docs.length){ w.cols[c]=q.docs.map(d=>({id:d.id,data:d.data()})); w.n+=q.docs.length; } } return w; }
// Read first, then written, then counted at the new place. Whoever calls it deletes the original only after that
async function copyProject(fromRoot, toRoot, extra){
  if(OQ.length||!navigator.onLine||!netOnline) throw noAnswer(); const w=await wholeProject(fromRoot,SUBCOLS);
  await db.doc(toRoot).set(Object.assign({},w.data,extra||{}));
  for(const n in w.cols) for(const d of w.cols[n]) await db.doc(toRoot+"/"+n+"/"+d.id).set(d.data);
  if(OQ.length) throw noAnswer(); const c=await wholeProject(toRoot,SUBCOLS); if(c.n<w.n||Object.keys(w.data).some(k=>!(k in c.data))) throw noAnswer();
}
async function deleteProject(id){
  const p=projects.find(x=>x.id===id); if(p&&p.off){ teamOff(); return; }
  if(!await confirmBox("Delete project?","Delete <b>"+h(p?p.name:"")+"</b> with all its floors, rooms and items? This can't be undone.")) return;
  // a team project goes with everything when its owner deletes it, the view-only page too; the entry in his list goes last, so that he can finish what was cut in the middle
  if(p && p.kind==="teamref"){ const own=p.teamOwner===uid; if(own){ const r=rootOf(p), m=await db.doc(r).get(), d=m.exists?m.data():{}; if(d.shareKey) await deleteShare(d.shareKey,d.shareChunks); await wipeProject(r); }
    await db.doc(ownRoot(id)).delete(); toast(own?"Project deleted":"Removed from your list"); await loadProjects(); render(); return; }
  if(p && p.shareKey) await deleteShare(p.shareKey, p.shareChunks);
  await wipeProject(ownRoot(id));
  toast("Project deleted"); await loadProjects(); render();
}

/* ============================================================
   FLOORS / UNITS / ROOMS
   ============================================================ */
async function addFloor(){
  const f=await openModal({title:"Add floor", ok:"Add floor", fields:[{name:"name",label:"Floor name",value:ordinal(floors.length)},{name:"repeat",label:"Identical floors (typical floor repeat)",type:"number",value:"1"}]});
  if(!f||!f.name.trim()) return;
  const d={name:f.name.trim(),repeat:Math.max(1,parseInt(f.repeat,10)||1),sortOrder:floors.length,createdAt:Date.now()}, ref=await pcol("floors").add(d); floors.push(Object.assign({id:ref.id},d));
  await loadChanged(); sel={type:"floor",id:ref.id}; await refreshTotals(); render();
}
async function addUnit(floorId){
  const n=units.filter(u=>u.floorId===floorId).length;
  const f=await openModal({title:"Add apartment", ok:"Add apartment", fields:[{name:"name",label:"Apartment name",value:"Apartment "+String.fromCharCode(65+n)},{name:"utype",label:"Type (optional)",placeholder:"e.g. 3-bedroom"},{name:"repeat",label:"Identical apartments on this floor",type:"number",value:"1"}]});
  if(!f||!f.name.trim()) return;
  const d={floorId,name:f.name.trim(),utype:f.utype||"",repeat:Math.max(1,parseInt(f.repeat,10)||1),sortOrder:n,createdAt:Date.now()}, ref=await pcol("units").add(d); units.push(Object.assign({id:ref.id},d));
  await loadChanged(); sel={type:"unit",id:ref.id}; await refreshTotals(); render();
}
async function addRoomDialog(floorId, unitId){
  const f=await openModal({title:"Add room", ok:"Add room", fields:[
    {name:"name",label:"Room name",placeholder:"e.g. Master Bedroom"},
    {name:"type",label:"Room type",type:"select",value:"auto",options:[{value:"auto",label:"Detect from name"}].concat(Object.keys(ROOM_TYPES).map(k=>({value:k,label:ROOM_TYPES[k].label})))},
    {name:"L",label:"Length (m)",type:"number",step:"0.01",placeholder:"e.g. 4.2"},
    {name:"W",label:"Width (m)",type:"number",step:"0.01",placeholder:"e.g. 3.6"},
    {name:"A",label:"…or floor area (m²) for odd shapes",type:"number",step:"0.01"},
    {name:"Pm",label:"…and perimeter (m)",type:"number",step:"0.01"},
    {name:"H",label:"Wall height (m)",type:"number",step:"0.05",value:P.wallHeightDefault||2.8},
    {name:"doors",label:"Doors (count, 0.9 × 2.1 m)",type:"number",value:"1"},
    {name:"wins",label:"Windows (count, 1.2 × 1.2 m)",type:"number",value:"1"},
    {name:"tpl",label:"Add typical materials for this room type",type:"select",value:"yes",options:[{value:"yes",label:"Yes, fill typical items"},{value:"no",label:"No, I'll add them"}]}
  ]});
  if(!f||!f.name.trim()) return;
  const L=num(f.L), Wd=num(f.W);
  const data={name:f.name.trim(), type:f.type==="auto"?guessRoomType(f.name):f.type, floorId, unitId:unitId||null, wallHeightM:num(f.H,2.8), source:"manual", openings:[]};
  if(L>0&&Wd>0){ Object.assign(data,{shape:"rect",lengthM:L,widthM:Wd,floorAreaM2:r2(L*Wd),wallPerimeterM:r2(2*(L+Wd))}); }
  else Object.assign(data,{shape:"custom",floorAreaM2:num(f.A),wallPerimeterM:num(f.Pm)||r2(4*Math.sqrt(num(f.A)))});
  const nd=parseInt(f.doors,10)||0, nw=parseInt(f.wins,10)||0;
  if(nd) data.openings.push({kind:"door",widthM:0.9,heightM:2.1,count:nd});
  if(nw) data.openings.push({kind:"window",widthM:1.2,heightM:1.2,sillM:0.9,count:nw});
  const id=await createRoom(pickedType(data));
  if(f.tpl==="yes") await applyTemplate(id,true);
  sel={type:"room",id}; await refreshTotals(); render();
  if(f.type==="auto") toast(T("Room type detected: {0}").replace("{0}",T(ROOM_TYPES[data.type].label)));
}
// the "Check type" mark: the person changes the type or keeps it; the items stay as they are either way
async function typeCheck(id){
  const r=R(id), n=r&&typeHint(r); if(!n) return;
  const L=k=>"<b>"+h(T((ROOM_TYPES[k]||ROOM_TYPES.other).label))+"</b>";
  const ans=await new Promise(res=>{
    const m=modalShell(r.name,"<div class='modal-msg'>"+(n==="other"?h(T("The name does not clearly point to {0}. Set the type to Other or keep it.")).replace("{0}",()=>L(r.type)):h(T("The name suggests {0}. Change the type or keep it.")).replace("{0}",()=>L(n)))+"</div><p class='hint'>"+h(T("The materials of the room stay as they are. Check them after you change the type."))+"</p>",{ok:T("Change type"),cancel:T("Keep type")});
    const end=v=>{ m.close(); res(v); };
    m.box.querySelector(".modal-h [data-x]").onclick=()=>end(""); m.box.querySelector(".modal-f [data-x]").onclick=()=>end("keep"); m.box.querySelector("[data-ok]").onclick=()=>end("change");
    m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") end(""); }); m.box.querySelector("[data-ok]").focus(); });
  if(!ans) return;
  await updateRoom(id,ans==="keep"?{typeOk:true}:{type:n}); render();
}
async function createRoom(data){
  data.sortOrder=rooms.length; data.createdAt=Date.now();
  const ref=await pcol("rooms").add(data);
  rooms.push(Object.assign({id:ref.id},data));
  return ref.id;
}
async function updateRoom(id, patch){
  const r=R(id); Object.assign(r,patch);
  await pdoc("rooms",id).update(patch);
}
async function deleteRoom(id, silent){
  const r=R(id); if(!r) return;
  if(!silent && !await confirmBox("Delete room?","Delete <b>"+h(r.name)+"</b> and its materials?")) return;
  for(const li of items.filter(x=>x.roomId===id)) await pdoc("lineItems",li.id).delete();
  await pdoc("rooms",id).delete();
  items=items.filter(x=>x.roomId!==id); rooms=rooms.filter(x=>x.id!==id);
  if(!silent){ sel = r.unitId?{type:"unit",id:r.unitId}:{type:"floor",id:r.floorId}; await refreshTotals(); render(); }
}
async function deleteUnit(id, silent){
  const u=U(id); if(!u) return;
  if(!silent && !await confirmBox("Delete apartment?","Delete <b>"+h(u.name)+"</b>, its rooms and all their items?")) return;
  for(const r of rooms.filter(x=>x.unitId===id)) await deleteRoom(r.id,true);
  for(const li of items.filter(x=>x.unitId===id && !x.roomId)) await pdoc("lineItems",li.id).delete();
  items=items.filter(x=>!(x.unitId===id&&!x.roomId));
  await pdoc("units",id).delete(); units=units.filter(x=>x.id!==id);
  if(!silent){ sel={type:"floor",id:u.floorId}; await refreshTotals(); render(); }
}
async function deleteFloor(id){
  const f=F(id); if(!f) return;
  if(!await confirmBox("Delete floor?","Delete <b>"+h(f.name)+"</b> with every apartment, room and item on it?")) return;
  for(const u of units.filter(x=>x.floorId===id)) await deleteUnit(u.id,true);
  for(const r of rooms.filter(x=>x.floorId===id)) await deleteRoom(r.id,true);
  for(const li of items.filter(x=>x.floorId===id && !x.roomId && !x.unitId)) await pdoc("lineItems",li.id).delete();
  items=items.filter(x=>!(x.floorId===id&&!x.roomId&&!x.unitId));
  await pdoc("floors",id).delete(); floors=floors.filter(x=>x.id!==id);
  sel={type:"project",id:null}; await refreshTotals(); render();
}
let expAt=0;   // while "Expand repeats" runs: its time. Only then a copy remembers its original (rules_core placeCopies); a copy made by hand starts at 0 %
function stripId(o){ const c=Object.assign({},o); delete c.id; delete c.cp; return c; }
const copyOf=x=>Object.assign(stripId(x),expAt?{cp:x.cp&&x.cp[1]===expAt?x.cp:[x.id,expAt]}:null);
async function copyRoom(r, floorId, unitId, nameSuffix){
  const d=copyOf(r); d.floorId=floorId; d.unitId=unitId||null; d.name=r.name+(nameSuffix||"");
  const nid=await createRoom(d);
  for(const li of items.filter(x=>x.roomId===r.id)){ const c=stripId(li); c.roomId=nid; c.createdAt=Date.now(); const ref=await pcol("lineItems").add(c); items.push(Object.assign({id:ref.id},c)); }
  return nid;
}
async function dupRoom(id){ const r=R(id), walled=wlHas(r.unitId?{kind:"unit",id:r.unitId}:{kind:"floor",id:r.floorId}); const nid=await copyRoom(walled?wlUnplaced(r):r,r.floorId,r.unitId," (copy)"); sel={type:"room",id:nid}; await refreshTotals(); render();
  toast(walled?T("Room duplicated")+". "+T("The copy counts in the bill but does not stand on the plan."):"Room duplicated",walled?5000:0); }
// places: where it stands on its floor (the whole floor is copied, a repeat becomes real); without them the plan puts it beside the others
async function copyUnit(u, floorId, name, places){
  const d=copyOf(u); if(places) d.planInst=places; else delete d.planInst; d.floorId=floorId; d.name=name; d.sortOrder=units.filter(x=>x.floorId===floorId).length; d.createdAt=Date.now();
  const ref=await pcol("units").add(d); units.push(Object.assign({id:ref.id},d));
  for(const r of rooms.filter(x=>x.unitId===u.id)) await copyRoom(r,floorId,ref.id,"");
  for(const li of items.filter(x=>x.unitId===u.id && !x.roomId)){ const c=stripId(li); c.unitId=ref.id; c.floorId=floorId; const lr=await pcol("lineItems").add(c); items.push(Object.assign({id:lr.id},c)); }
  return ref.id;
}
async function dupUnit(id){
  const u=U(id); const f=await openModal({title:"Duplicate apartment", ok:"Duplicate", message:"Copies every room, opening and material. Tip: if the copies are identical you can instead set “Identical apartments” on the original.", fields:[{name:"name",label:"New apartment name",value:u.name+" (copy)"},{name:"floor",label:"Put it on",type:"select",value:u.floorId,options:floors.map(x=>({value:x.id,label:x.name}))}]});
  if(!f) return; toast("Copying…");
  const nid=await copyUnit(u,f.floor,f.name||u.name); sel={type:"unit",id:nid}; await refreshTotals(); render(); toast("Apartment duplicated");
}
async function dupFloor(id){
  const fl=F(id); const f=await openModal({title:"Duplicate floor", ok:"Duplicate", message:"Copies all apartments, rooms and items on this floor.", fields:[{name:"name",label:"New floor name",value:ordinal(floors.length)}]});
  if(!f) return; toast("Copying floor…");
  const d=stripId(fl); d.name=f.name||fl.name+" (copy)"; d.sortOrder=floors.length; d.createdAt=Date.now();
  const ref=await pcol("floors").add(d); floors.push(Object.assign({id:ref.id},d));
  for(const u of units.filter(x=>x.floorId===id)) await copyUnit(u,ref.id,u.name,u.planInst);
  for(const r of rooms.filter(x=>x.floorId===id && !x.unitId)) await copyRoom(r,ref.id,null,"");
  for(const li of items.filter(x=>x.floorId===id && !x.roomId && !x.unitId)){ const c=stripId(li); c.floorId=ref.id; const lr=await pcol("lineItems").add(c); items.push(Object.assign({id:lr.id},c)); }
  sel={type:"floor",id:ref.id}; await refreshTotals(); render(); toast("Floor duplicated");
}
async function addOpening(roomId){
  const fP=openModal({title:"Add door or window", ok:"Add", fields:[
    {name:"kind",label:"Type",type:"select",value:"door",options:[{value:"door",label:"Door"},{value:"window",label:"Window"}]},
    {name:"w",label:"Width (m)",type:"number",step:"0.05",value:"0.9"},{name:"hgt",label:"Height (m)",type:"number",step:"0.05",value:"2.1"},
    {name:"sill",label:"Sill height (m)",type:"number",step:"0.05",value:"0",hint:"Height from the floor to the bottom of the opening. Doors usually 0, windows usually 0.9."},{name:"c",label:"How many like this",type:"number",value:"1"}]});
  // the form is open now: a door starts at 0 m, a window at 0.9 m; a value the user typed is kept
  { const box=[...document.querySelectorAll(".modal")].pop(); const k=box&&box.querySelector("[data-f='0']"), sl=box&&box.querySelector("[data-f='3']");
    if(k&&sl) k.addEventListener("change",()=>{ const d={door:"0",window:"0.9"}; const other=k.value==="door"?"window":"door"; if(sl.value===""||sl.value===d[other]) sl.value=d[k.value]; }); }
  const f=await fP;
  if(!f) return;
  const r=R(roomId); const ops=(r.openings||[]).slice();
  ops.push({kind:f.kind,widthM:num(f.w),heightM:num(f.hgt),sillM:num(f.sill,f.kind==="door"?0:0.9),count:Math.max(1,parseInt(f.c,10)||1)});
  await updateRoom(roomId,{openings:ops}); await refreshTotals(); render();
}

/* ============================================================
   LINE ITEMS
   ============================================================ */
async function saveItem(data, id){
  if(id){ await pdoc("lineItems",id).update(data); Object.assign(items.find(x=>x.id===id),data); return id; }
  data.createdAt=Date.now(); const ref=await pcol("lineItems").add(data); items.push(Object.assign({id:ref.id},data)); return ref.id;
}
function newItemData(it, opts, target){
  const o=mergedOpts(it,opts||{});
  const data={itemId:it.id,item:it.name,unit:it.unit,category:it.trade,surface:it.surface,opts:o,basis:it.basis,
    qtyMode:it.basis==="manual"?"manual":"auto",quantity:0,unitCost:libNative(it.id)?libNative(it.id).mat:0,labourRate:libNative(it.id)?libNative(it.id).lab:0,cur:libNative(it.id)?libNative(it.id).cur:curCode(),labCur:libNative(it.id)?libNative(it.id).labCur:curCode(),details:"",
    roomId:target.roomId||null,unitId:target.unitId||null,floorId:target.floorId||null};
  const tmp=Object.assign({},data); data.quantity=liQty(tmp); data.total=r2(data.quantity*data.unitCost);
  return data;
}
async function applyTemplate(roomId, silent){
  const r=R(roomId); const t=ROOM_TYPES[r.type]; if(!t||!t.tpl.length) return;
  const existing=new Set(items.filter(x=>x.roomId===roomId).map(x=>x.itemId));
  let n=0;
  for(const [id,ov] of t.tpl){
    const it=CAT_BY_ID[id]; if(!it || existing.has(id)) continue;
    const d=newItemData(it,ov,{roomId});
    if(d.qtyMode==="auto" && liQty(d)<=0 && /count|area|width|arch|perimeter|lintel/.test(it.basis) && /^(doors|window|door_arch|opening|lintel)/.test(it.basis)) continue;
    await saveItem(d); n++;
  }
  if(!silent){ await refreshTotals(); render(); toast(n+" typical items added"); }
}
async function delItem(id){
  const li=items.find(x=>x.id===id); if(!li) return;
  if(!await confirmBox("Remove item?","Remove <b>"+h(li.item)+"</b> from "+h(locLabel(li))+"?","Remove")) return;
  await pdoc("lineItems",id).delete(); items=items.filter(x=>x.id!==id); await refreshTotals(); render();
}

/* ---------- the material picker ----------
   mode: room | bulk | general | edit
   Surface first: only that surface's trades & items are listed. */
function materialModal(cfg){
  const editing = cfg.edit || null;
  const isGeneral = cfg.mode==="general" || (editing && !editing.roomId);
  const surfaces = isGeneral ? GEN_SURFACES : ROOM_SURFACES;
  let surface = editing ? (editing.surface||surfaces[0]) : (cfg.surface||surfaces[0]);
  if(surfaces.indexOf(surface)<0) surface = surfaces[0];
  let itemId = editing ? (editing.itemId||"custom") : null;
  let opts = editing ? Object.assign({},editing.opts||{}) : {};
  let checked = new Set(cfg.roomIds||[]);
  const scopeRooms = cfg.scopeRooms || rooms;

  const body="<div class='surf-pick' role='radiogroup' aria-label='Surface'>"+surfaces.map(sf=>"<button type='button' class='sp"+(sf===surface?" on":"")+"' data-sf='"+sf+"'"+(editing?" disabled":"")+">"+h(SURF[sf].label)+"</button>").join("")+"</div>"+
    "<label class='fld'><span>Material / item</span><select id='mItem'></select></label>"+
    "<div id='mCustom' class='row-fields' hidden><label class='fld grow'><span>Item name</span><input id='mCName'></label><label class='fld w-sm'><span>Unit</span><input id='mCUnit' value='m2'></label></div>"+
    "<div id='mOpts' class='row-fields'></div>"+
    "<div class='qty-box'><div id='mAuto'></div><label class='chk'><input type='checkbox' id='mManual'> Enter quantity myself</label><label class='fld w-sm' id='mQtyWrap' hidden><span>Quantity</span><input id='mQty' type='number' step='0.01'></label></div>"+
    "<div class='row-fields'><label class='fld'><span>Material rate (per unit)</span><span class='cur-pair'><input id='mRate' type='number' step='0.01' min='0'>"+curSel('mCur')+"</span></label><label class='fld'><span>Labour rate (per unit)</span><span class='cur-pair'><input id='mLab' type='number' step='0.01' min='0'>"+curSel('mLabCur')+"</span></label><label class='chk grow'><input type='checkbox' id='mSaveRate'> Save both rates to my library</label></div>"+
    "<label class='fld'><span>Notes (optional)</span><input id='mNotes' placeholder='brand, colour, spec…'></label>"+
    "<div id='mBd' class='bd-box'></div>"+
    (cfg.mode==="room"||cfg.mode==="bulk" ? "<details class='apply'"+(cfg.mode==="bulk"?" open":"")+"><summary>Apply to rooms <b id='mCount'></b></summary><div class='btn-row'><button type='button' class='btn small ghost' data-q='same-unit'>This apartment</button><button type='button' class='btn small ghost' data-q='same-floor'>This floor</button><button type='button' class='btn small ghost' data-q='same-type'>Same room type</button><button type='button' class='btn small ghost' data-q='all'>All</button><button type='button' class='btn small ghost' data-q='none'>None</button></div><div class='room-checks' id='mRooms'></div></details>" : "");
  const title = editing ? "Edit item" : cfg.mode==="general" ? "Add item — "+cfg.label : cfg.mode==="bulk" ? "Add a material to several rooms" : "Add material — "+cfg.label;
  const m=modalShell(title, body, {ok: editing?"Save changes":"Add", wide:true});
  const $=s=>m.box.querySelector(s);

  function previewRoom(){ if(cfg.roomId) return R(cfg.roomId); const first=[...checked][0]; return first?R(first):null; }
  function curItem(){ return itemId==="custom" ? null : CAT_BY_ID[itemId]; }
  function fillItems(){
    const list=CATALOG.filter(c=>c.surface===surface);
    const trades=[...new Set(list.map(c=>c.trade))];
    let s=trades.map(t=>"<optgroup label='"+h(t)+"'>"+list.filter(c=>c.trade===t).map(c=>"<option value='"+c.id+"'>"+h(c.name)+" ("+h(c.unit)+")</option>").join("")+"</optgroup>").join("");
    s+="<option value='custom'>Custom item…</option>";
    $("#mItem").innerHTML=s;
    if(!itemId || (itemId!=="custom" && (!CAT_BY_ID[itemId] || CAT_BY_ID[itemId].surface!==surface))) itemId=list[0]?list[0].id:"custom";
    $("#mItem").value=itemId;
  }
  function fillOpts(keepRate){
    const it=curItem();
    $("#mCustom").hidden = !!it;
    if(!it){ $("#mOpts").innerHTML="<label class='fld w-sm'><span>Wastage %</span><input data-o='waste' type='number' step='0.5' value='"+h(num(opts.waste,0))+"'></label>"; $("#mManual").checked=true; $("#mManual").disabled=true;
      $("#mOpts").querySelector("[data-o]").addEventListener("input",e=>{ opts.waste=num(e.target.value); refresh(); }); }
    else{
      $("#mManual").disabled = it.basis==="manual";
      if(it.basis==="manual") $("#mManual").checked=true;
      const o=mergedOpts(it,opts);
      $("#mOpts").innerHTML=Object.keys(it.opts).map(k=>{ const d=OPT_DEFS[k]||{label:k}; const v=o[k];
        if(d.type==="select") return "<label class='fld "+(d.wide?"w-lg":"w-sm")+"'><span>"+h(d.label)+"</span><select data-o='"+k+"'>"+d.options.map(x=>{ const ov=typeof x==="object"?x.value:x, ol=typeof x==="object"?T(x.label):x; return "<option value='"+h(ov)+"'"+(String(ov)===String(v)?" selected":"")+">"+h(ol)+"</option>"; }).join("")+"</select></label>";
        return "<label class='fld w-sm'><span>"+h(d.label)+"</span><input data-o='"+k+"' type='"+(d.type==="text"?"text":"number")+"' step='0.01' value='"+h(v)+"'></label>"; }).join("");
      $("#mOpts").querySelectorAll("[data-o]").forEach(el=>el.addEventListener("input",()=>{ const k=el.dataset.o; const d=OPT_DEFS[k]||{}; opts[k]=(d.type==="text"||d.type==="select")?el.value:num(el.value); refresh(); }));
      if(!keepRate){ const g=libNative(it.id); $("#mRate").value = g?r2(g.mat):""; $("#mLab").value = g?r2(g.lab):""; if(g){ $("#mCur").value=g.cur; $("#mLabCur").value=g.labCur; } }
    }
    $("#mQtyWrap").hidden=!$("#mManual").checked;
    refresh();
  }
  function draft(){
    const it=curItem(); const o=it?mergedOpts(it,opts):Object.assign({},opts);
    const t = isGeneral ? {floorId:cfg.floorId||(editing&&editing.floorId)||null, unitId:cfg.unitId||(editing&&editing.unitId)||null} : {roomId:(previewRoom()||{}).id};
    return Object.assign({itemId:it?it.id:"custom",basis:it?it.basis:"manual",opts:o,qtyMode:$("#mManual").checked?"manual":"auto",quantity:num($("#mQty").value)},t);
  }
  function refresh(){
    const it=curItem(); const d=draft();
    let autoTxt="";
    if(it && it.basis!=="manual"){
      const ctx=d.roomId?{room:R(d.roomId)}:(isGeneral?{levelArea:levelArea(d),floorId:d.floorId||null,unitId:d.unitId||null}:null);
      if(ctx && (ctx.room||isGeneral)){ const r=computeBasis(it.basis,ctx,d.opts); autoTxt="<b class='num'>"+fmt(r.q,2)+" "+h(it.unit)+"</b> <span class='muted small'>"+h(r.f)+"</span>"+(cfg.mode==="bulk"||checked.size>1?" <span class='muted small'>(preview room; each room is measured separately)</span>":"");
        if($("#mQty").value==="" ) $("#mQty").value=r2(r.q); }
      else autoTxt="<span class='muted small'>Select at least one room to measure.</span>";
    } else autoTxt="<span class='muted small'>This item is entered manually"+(it&&it.unit?" in "+h(it.unit):"")+".</span>";
    $("#mAuto").innerHTML="<span class='lbl'>Quantity</span> "+($("#mManual").checked?"<span class='muted small'>Manual</span>":autoTxt);
    const q = $("#mManual").checked ? num($("#mQty").value) : (it && it.basis!=="manual" ? liQty(Object.assign({},d,{qtyMode:"auto"})) : num($("#mQty").value));
    const wp=Math.max(0,num(d.opts.waste,0)); const gq=q*(1+wp/100);
    const bd = it&&it.bd&&BD[it.bd] ? (()=>{ try{ return BD[it.bd](gq,d.opts,it.name,it.unit,d.roomId&&R(d.roomId)?geo(R(d.roomId)):null); }catch(e){ return []; } })() : [];
    const mP=pOf(num($("#mRate").value),$("#mCur").value), lP=pOf(num($("#mLab").value),$("#mLabCur").value);
    const u=it?it.unit:$("#mCUnit").value;
    $("#mBd").innerHTML = "<div class='wq'>Net <b class='num'>"+fmt(q,2)+"</b> + wastage "+fmt(wp,1)+"% <b class='num'>"+fmt(q*wp/100,2)+"</b> = total <b class='num'>"+fmt(gq,2)+" "+h(u)+"</b></div>"+
      (bd.length?"<span class='lbl'>To order</span><ul>"+bd.map(b=>"<li><b class='num'>"+qtyOut(b[2],b[1])+"</b> "+"<span>"+h(b[1])+"</span> · <span>"+h(b[0])+"</span>"+"</li>").join("")+"</ul>":"")+
      "<div class='amt'>Material "+fmtPair(pMul(mP,gq))+" + labour "+fmtPair(pMul(lP,q))+" = <b class='num'>"+fmtPair(pAdd(pMul(mP,gq),pMul(lP,q)))+"</b></div>";
    if($("#mCount")) $("#mCount").textContent="("+checked.size+" selected)";
  }
  function fillRooms(){
    const host=$("#mRooms"); if(!host) return;
    let s="";
    floors.forEach(f=>{ const fr=scopeRooms.filter(r=>r.floorId===f.id); if(!fr.length) return;
      s+="<div class='rc-g'><b>"+h(f.name)+"</b>"+fr.map(r=>"<label class='chk'><input type='checkbox' data-rid='"+h(r.id)+"'"+(checked.has(r.id)?" checked":"")+"> "+h((r.unitId&&U(r.unitId)?U(r.unitId).name+" › ":"")+r.name)+" <span class='muted small'>"+h((ROOM_TYPES[r.type]||ROOM_TYPES.other).label)+"</span></label>").join("")+"</div>"; });
    host.innerHTML=s||"<p class='hint'>No rooms in this scope yet.</p>";
    host.querySelectorAll("[data-rid]").forEach(cb=>cb.addEventListener("change",()=>{ cb.checked?checked.add(cb.dataset.rid):checked.delete(cb.dataset.rid); refresh(); }));
  }
  // events
  m.box.querySelectorAll("[data-sf]").forEach(b=>b.addEventListener("click",()=>{ surface=b.dataset.sf; m.box.querySelectorAll("[data-sf]").forEach(x=>x.classList.toggle("on",x===b)); opts={}; itemId=null; $("#mQty").value=""; fillItems(); fillOpts(); }));
  $("#mItem").addEventListener("change",()=>{ itemId=$("#mItem").value; opts={}; $("#mQty").value=""; fillOpts(); });
  $("#mManual").addEventListener("change",()=>{ $("#mQtyWrap").hidden=!$("#mManual").checked; refresh(); });
  ["#mQty","#mRate","#mLab","#mCUnit"].forEach(s=>$(s).addEventListener("input",refresh)); ["#mCur","#mLabCur"].forEach(s=>$(s).addEventListener("change",refresh));
  m.box.querySelectorAll("[data-q]").forEach(b=>b.addEventListener("click",()=>{
    const base=previewRoom(); const q=b.dataset.q;
    if(q==="none") checked.clear();
    else scopeRooms.forEach(r=>{ if(q==="all" || (base && ((q==="same-unit"&&base.unitId&&r.unitId===base.unitId)||(q==="same-floor"&&r.floorId===base.floorId)||(q==="same-type"&&r.type===base.type)))) checked.add(r.id); });
    fillRooms(); refresh(); }));
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });

  // init
  fillItems();
  if(editing){
    $("#mRate").value=editing.unitCost; $("#mLab").value=num(editing.labourRate); $("#mCur").value=liCur(editing); $("#mLabCur").value=liLabCur(editing); $("#mNotes").value=editing.details||"";
    if(itemId==="custom"){ $("#mCName").value=editing.item; $("#mCUnit").value=editing.unit; }
    $("#mManual").checked = editing.qtyMode!=="auto"; $("#mQty").value=num(editing.quantity)||liQty(editing);
    fillOpts(true);
  } else fillOpts();
  fillRooms();

  m.box.querySelector("[data-ok]").onclick=async ()=>{
    const it=curItem(); const manual=$("#mManual").checked;
    const rate=num($("#mRate").value), lab=num($("#mLab").value); const notes=$("#mNotes").value; const rc=$("#mCur").value, lc=$("#mLabCur").value;
    const name = it?it.name:($("#mCName").value.trim()||"Custom item"); const unit = it?it.unit:($("#mCUnit").value.trim()||"-");
    const base={itemId:it?it.id:"custom",item:name,unit,category:it?it.trade:(SURF[surface].label),surface,opts:it?mergedOpts(it,opts):{waste:num(opts.waste,0)},basis:it?it.basis:"manual",qtyMode:manual?"manual":"auto",unitCost:rate,labourRate:lab,cur:rc,labCur:lc,details:notes};
    let targets;
    if(editing) targets=[{roomId:editing.roomId||null,unitId:editing.unitId||null,floorId:editing.floorId||null}];
    else if(isGeneral) targets=[{roomId:null,unitId:cfg.unitId||null,floorId:cfg.floorId||null}];
    else{ targets=[...checked].map(id=>({roomId:id,unitId:null,floorId:null})); if(!targets.length){ toast("Tick at least one room"); return; } }
    m.close();
    if(targets.length>3) toast("Adding to "+targets.length+" rooms…");
    for(const t of targets){
      const d=Object.assign({},base,t);
      d.quantity = manual ? num($("#mQty").value) : liQty(Object.assign({},d));
      d.total=r2(d.quantity*rate);
      await saveItem(d, editing?editing.id:null);
    }
    if(it && $("#mSaveRate").checked) await saveLibRate(it.id, rate, lab, rc, lc);
    await refreshTotals(); render(); toast(editing?"Saved":targets.length>1?"Added to "+targets.length+" rooms":"Added");
  };
}

/* ============================================================
   DXF / DWG IMPORT
   ============================================================ */
function cleanMtext(s){ return (s||"").replace(/\\P/g," ").replace(/\\~/g," ").replace(/[{}]/g,"").replace(/\\[A-Za-z][^;]*;/g,"").trim(); }
function parseDXF(text){
  const L=text.split(/\r\n|\r|\n/); const pairs=[];
  for(let i=0;i+1<L.length;i+=2) pairs.push([parseInt(L[i].trim(),10),(L[i+1]||"").trim()]);
  let insunits=null;
  for(let i=0;i<pairs.length-2;i++){ if(pairs[i][0]===9 && pairs[i][1]==="$INSUNITS"){ insunits=parseInt(pairs[i+1][1],10); break; } }
  let section="", cur=null; const ents=[];
  for(let i=0;i<pairs.length;i++){
    const c=pairs[i][0], v=pairs[i][1];
    if(c===0){
      if(v==="SECTION"){ const n=pairs[i+1]; section=(n&&n[0]===2)?n[1]:""; continue; }
      if(v==="ENDSEC"){ if(cur){ents.push(cur);cur=null;} section=""; continue; }
      if(section!=="ENTITIES"){ if(cur){ents.push(cur);cur=null;} continue; }
      if(cur && cur.type==="POLYLINE" && (v==="VERTEX"||v==="SEQEND")){ if(v==="SEQEND"){ ents.push(cur); cur=null; } else cur._inVertex=true; continue; }
      if(cur) ents.push(cur);
      cur={type:v,layer:"",pts:[],text:"",flags:0,_x:null,_x2:null}; continue;
    }
    if(!cur||section!=="ENTITIES") continue;
    if(c===8 && !cur._inVertex) cur.layer=v;
    else if(c===10) cur._x=parseFloat(v);
    else if(c===20){ if(cur._x!=null){ cur.pts.push([cur._x,parseFloat(v)]); cur._x=null; } }
    else if(c===11) cur._x2=parseFloat(v);
    else if(c===21){ if(cur._x2!=null) cur.pts.push([cur._x2,parseFloat(v)]); }
    else if(c===70 && !cur._inVertex) cur.flags=parseInt(v,10)||0;
    else if((c===1||c===3) && (cur.type==="TEXT"||cur.type==="MTEXT")) cur.text+=v;
    else if(c===2 && cur.type==="INSERT") cur.block=v;
  }
  if(cur) ents.push(cur);
  const segs=[], polys=[], texts=[], inserts=[], wallLen={};
  const WALL_RE=/wall|جدار|حائط|دیوار|^a-?wal/i;
  const addSeg=(a,b,layer)=>{ segs.push([a,b]); if(WALL_RE.test(layer||"")) wallLen[layer]=(wallLen[layer]||0)+Math.hypot(b[0]-a[0],b[1]-a[1]); };
  ents.forEach(e=>{
    if(e.type==="INSERT" && e.pts.length) inserts.push({pos:e.pts[0],name:e.block||"",layer:e.layer});
    if(e.type==="LINE" && e.pts.length>=2) addSeg(e.pts[0],e.pts[1],e.layer);
    else if((e.type==="LWPOLYLINE"||e.type==="POLYLINE") && e.pts.length>=2){
      let pts=e.pts.slice(); if(e.type==="POLYLINE") pts=pts.slice(1).length>=2?pts.slice(1):pts; // first pt of POLYLINE header is 0,0
      for(let i=0;i<pts.length-1;i++) addSeg(pts[i],pts[i+1],e.layer);
      let closed=(e.flags&1)===1;
      const a=pts[0], b=pts[pts.length-1];
      if(!closed && Math.hypot(a[0]-b[0],a[1]-b[1])<1e-6*Math.max(1,Math.hypot(a[0],a[1]))){ closed=true; pts.pop(); }
      if(closed && pts.length>=3){ addSeg(pts[pts.length-1],pts[0],e.layer); if(!WALL_RE.test(e.layer)) polys.push({points:pts,layer:e.layer}); }
    } else if((e.type==="TEXT"||e.type==="MTEXT") && e.pts.length && e.text) texts.push({pos:e.pts[0],text:e.type==="MTEXT"?cleanMtext(e.text):e.text.trim()});
  });
  polys.forEach(p=>{ const c=centroid(p.points); let best=null,inside=false,bd=Infinity;
    texts.forEach(t=>{ const ins=pip(t.pos,p.points); const d=Math.hypot(t.pos[0]-c[0],t.pos[1]-c[1]);
      if(ins && (!inside||d<bd)){ best=t.text; inside=true; bd=d; } else if(!ins && !inside && d<bd){ best=t.text; bd=d; } });
    p.label = inside ? best : null;
    // room height from a label inside the room ("H=3.00", "H 3000") or the layer name ("ROOM-H3000")
    const hs=[p.layer].concat(texts.filter(t=>pip(t.pos,p.points)).map(t=>t.text)).join(" ").match(/\bH\s*[=:_-]?\s*(\d+(?:\.\d+)?)/i);
    if(hs){ const v=parseFloat(hs[1]); p.hRaw=v; }
  });
  if(!segs.length && !polys.length) throw new Error("No lines or polylines were found in the drawing's ENTITIES section. If rooms are inside blocks, explode them in AutoCAD (EXPLODE) and save as DXF again.");
  return {segs, polys, texts, insunits, inserts, wallLen};
}
async function onDxf(input){
  const file=input.files[0]; const floorId=input.dataset.floor, unitId=input.dataset.unit||null; input.value="";
  if(!file) return;
  if(/\.dwg$/i.test(file.name)){
    await infoBox("DWG needs one extra step","DWG is a closed Autodesk format that can't be read in a web page. In AutoCAD type <b>SAVEAS</b> and choose <b>AutoCAD DXF (*.dxf)</b>, or use the free Autodesk DWG TrueView to convert it, then upload the .dxf here.<br><br>Tip: draw each room as a closed polyline (BOUNDARY command) and put the room name text inside it, so names and areas come in automatically.");
    return;
  }
  let parsed;
  try{ parsed=parseDXF(await file.text()); }catch(e){ await infoBox("Couldn't read this DXF", h(e.message)); return; }
  const map={1:"in",2:"ft",4:"mm",5:"cm",6:"m"};
  const u=await openModal({title:"Drawing units", ok:"Continue", message:"Found <b>"+parsed.polys.length+"</b> closed outlines and <b>"+parsed.texts.length+"</b> text labels."+(map[parsed.insunits]?" The file says its units are <b>"+map[parsed.insunits]+"</b>.":""),
    fields:[{name:"u",label:"Drawing units",type:"select",value:map[parsed.insunits]||"mm",options:[{value:"mm",label:"Millimetres"},{value:"cm",label:"Centimetres"},{value:"m",label:"Metres"},{value:"in",label:"Inches"},{value:"ft",label:"Feet"}]}]});
  if(!u) return;
  const k={mm:0.001,cm:0.01,m:1,in:0.0254,ft:0.3048}[u.u]||1;
  tracer=makeDxfTracer(parsed,k); tracerTarget={floorId,unitId}; aiReview=null; render();
}
function makeDxfTracer(parsed,k){
  const all=[]; parsed.segs.forEach(s=>all.push(s[0],s[1]));
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  all.forEach(([x,y])=>{ if(x<minX)minX=x; if(y<minY)minY=y; if(x>maxX)maxX=x; if(y>maxY)maxY=y; });
  if(!isFinite(minX)){ minX=minY=0; maxX=maxY=1; }
  const wM=Math.max(0.1,(maxX-minX)*k), hM=Math.max(0.1,(maxY-minY)*k);
  const ppm=Math.max(1,Math.min(900/wM, 620/hM, 90));
  const DOOR_RE=/door|^dr|^d[-_ ]?\d|باب|دەرگا|دەرگە/i, WIN_RE=/win|wnd|^w[-_ ]?\d|شباك|نافذة|پەنجەرە/i;
  const ins=(parsed.inserts||[]).map(x=>{ const kind=DOOR_RE.test(x.name)||DOOR_RE.test(x.layer)?"door":WIN_RE.test(x.name)||WIN_RE.test(x.layer)?"window":null;
    const nm=(x.name.match(/(\d{2,4})/)||[])[1]; let w=nm?parseFloat(nm):0; w = w>=500?w/1000 : w>=50?w/100 : 0;
    return kind?{kind,pos:[x.pos[0]*k,x.pos[1]*k],w}:null; }).filter(Boolean);
  const distSeg=(p,a,b)=>{ const dx=b[0]-a[0],dy=b[1]-a[1]; const L=dx*dx+dy*dy; let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0; t=Math.max(0,Math.min(1,t)); return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy); };
  const polys=parsed.polys.map(p=>{ const pts=p.points.map(q=>[q[0]*k,q[1]*k]);
      const near=ins.filter(o=>pip(o.pos,pts) || pts.some((a,i)=>distSeg(o.pos,a,pts[(i+1)%pts.length])<0.4));
      const ops=[]; const grp=(kind,dw,dh)=>{ const g={}; near.filter(o=>o.kind===kind).forEach(o=>{ const w=o.w||dw; g[w]=(g[w]||0)+1; }); Object.keys(g).forEach(w=>ops.push({kind,widthM:num(w),heightM:dh,sillM:kind==="window"?0.9:0,count:g[w]})); };
      grp("door",0.9,2.1); grp("window",1.2,1.2);
      let h=null; if(p.hRaw){ h = p.hRaw>20 ? p.hRaw/1000 : p.hRaw; if(h<2||h>8) h=null; }
      return {points:pts,label:p.label,layer:p.layer,area:polyArea(pts),accepted:false,ops,h}; })
    .filter(p=>p.area>0.5 && p.area<5000).sort((a,b)=>b.area-a.area);
  const wallLen={}; Object.keys(parsed.wallLen||{}).forEach(l=>wallLen[l]=parsed.wallLen[l]*k);
  const layers=[...new Set(polys.map(p=>p.layer))];
  return {kind:"dxf",canvasW:Math.round(wM*ppm)+40,canvasH:Math.round(hM*ppm)+40,ppm,minX:minX*k,minY:minY*k,
    segs:parsed.segs.map(s=>[[s[0][0]*k,s[0][1]*k],[s[1][0]*k,s[1][1]*k]]),polys,layers,layer:"all",mode:"idle",pts:[],wallLen,nIns:ins.length};
}
// an address that gives no answer is given up after 60 s; moved to another document, the script does not run any more if it comes later
function loadScript(src,mark,mod){ return new Promise((res,rej)=>{ const sc=document.createElement("script"); if(mod) sc.type="module"; if(mark){ sc.crossOrigin="anonymous"; sc.integrity=mark; } sc.src=src;
  const no=()=>{ clearTimeout(t); rej(new Error("Couldn't load "+src)); }, t=setTimeout(()=>{ sc.onload=sc.onerror=null; document.implementation.createHTMLDocument("").adoptNode(sc); no(); },60000);
  sc.onload=()=>{ clearTimeout(t); res(); }; sc.onerror=no; document.head.appendChild(sc); }); }
function whileWaiting(msg,pr){ const t=setInterval(()=>toast(msg),5000); return pr.finally(()=>clearInterval(t)); }
// The Excel library loads beside the page (async in shell.html): a silent address must not keep the app from opening. Who needs it waits here; a failed load is tried again
let xlsxWait=null;
// the marks that keep a day or a rate together on the page are not for a sheet: some Excel versions show them as boxes
function xlsPlain(){ const U=window.XLSX&&window.XLSX.utils; if(U&&!U.__plain){ const make=U.aoa_to_sheet; U.aoa_to_sheet=(rows,o)=>make(rows.map(r=>Array.isArray(r)?r.map(c=>typeof c==="string"?c.replace(/[\u2066-\u2069]/g,""):c):r),o); U.__plain=true; } return !!U; }
function xlsxLib(){ if(window.XLSX) return Promise.resolve(xlsPlain()); if(xlsxWait) return xlsxWait; const sc=document.getElementById("xlsxLib"); toast("Loading…");
  return xlsxWait=whileWaiting("Loading…",Promise.race([loadScript(sc.src,sc.integrity),new Promise(r=>sc.addEventListener("load",r))]).catch(e=>console.warn(e)).then(()=>{ xlsxWait=null; return xlsPlain(); })); }
// the PDF reader (pdf.js), fetched when somebody opens a PDF; the mark (sha384) keeps each file exactly as tested. build.py lists the addresses too
const PDFJS=[["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.worker.min.mjs","sha384-vbNBYP03jHFPlgtK4qSXtazEmGfmpTWlSsfq9OiU20MroW/Q9TbaEXiM7PpeWg+6"],["https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/legacy/build/pdf.min.mjs","sha384-z/XbAtvhBXJoK+yvYimnFuTCF6/2wTCDSIFD09/HtIfwFtvDKOMdAe5Z3wOChkmW"]];
const PDFJS_OLD=[["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js","sha384-SnzOobpRMLXZ52iJvZm/C0fYw0OQemTXzTjIsdsfMcrCtCEe9qgzxTd3RSklO5x2"],["https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js","sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e"]];
async function pdfLib(){
  if(window.pdfjsLib&&window.pdfjsWorker) return window.pdfjsLib;
  // 4.10.38 reads scanned (JPEG 2000) pages with WebAssembly; where the page may not start it such a page would come out empty, without an error
  let wasm=false; try{ new WebAssembly.Module(Uint8Array.of(0,97,115,109,1,0,0,0)); wasm=true; }catch(e){}
  if(wasm&&"noModule" in HTMLScriptElement.prototype){ try{ for(const [u,k] of PDFJS) await loadScript(u,k,true); if(window.pdfjsLib&&window.pdfjsWorker) return window.pdfjsLib; }catch(e){ console.warn(e); } }
  delete window.pdfjsWorker; for(const [u,k] of PDFJS_OLD) await loadScript(u,k);
  window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS_OLD[0][0]; return window.pdfjsLib;
}
async function pdfToImage(file){
  // isEvalSupported:false = nothing in a PDF is ever turned into program code (CVE-2024-4367)
  const pdf=await (await whileWaiting("Opening PDF…",pdfLib())).getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  let pageNo=1;
  if(pdf.numPages>1){ const f=await openModal({title:"Which page?", ok:"Open page", message:"This PDF has <b>"+pdf.numPages+"</b> pages. Pick the floor plan.", fields:[{name:"p",label:"Page number",type:"number",value:"1"}]}); if(!f) return null; pageNo=Math.min(pdf.numPages,Math.max(1,parseInt(f.p,10)||1)); }
  const page=await pdf.getPage(pageNo); const vp0=page.getViewport({scale:1});
  const vp=page.getViewport({scale:Math.min(4,2400/Math.max(vp0.width,vp0.height))});
  const cv=document.createElement("canvas"); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
  const ctx=cv.getContext("2d"); ctx.fillStyle="#fff"; ctx.fillRect(0,0,cv.width,cv.height);
  await page.render({canvasContext:ctx,viewport:vp}).promise;
  const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
  return new File([blob],file.name.replace(/\.pdf$/i,"")+"-p"+pageNo+".png",{type:"image/png"});
}
async function onImg(input){
  let file=input.files[0]; const floorId=input.dataset.floor, unitId=input.dataset.unit||null; input.value="";
  if(!file) return;
  if(/\.pdf$/i.test(file.name) || file.type==="application/pdf"){
    toast("Opening PDF…");
    try{ file=await pdfToImage(file); }catch(e){ console.error(e); await infoBox("Couldn't open this PDF", "The PDF reader didn't load or the file is damaged ("+h(e.message||e)+"). You can export the plan page as a PNG or JPG and upload that instead."); return; }
    if(!file) return;
  }
  const img=new Image(); const url=URL.createObjectURL(file);
  img.onload=()=>{ const sc=Math.min(1,1000/img.naturalWidth);
    tracer={kind:"image",img,file,canvasW:Math.round(img.naturalWidth*sc),canvasH:Math.round(img.naturalHeight*sc),ppm:null,calibrated:false,mode:"idle",cal:[],pts:[]};
    tracerTarget={floorId,unitId}; aiReview=null; render(); };
  img.onerror=()=>toast("That image couldn't be opened");
  img.src=url;
}
function toC(t,x,y){ return t.kind==="dxf" ? [20+(x-t.minX)*t.ppm, t.canvasH-20-(y-t.minY)*t.ppm] : [x,y]; }
function fromC(t,px,py){ return t.kind==="dxf" ? [t.minX+(px-20)/t.ppm, t.minY+(t.canvasH-20-py)/t.ppm] : [px,py]; }
function visiblePolys(t){ return t.polys.filter(p=>t.layer==="all"||p.layer===t.layer); }

function mountTracer(){
  const host=document.getElementById("tracerHost"); if(!host) return;
  const t=tracer; let s="";
  if(aiReview) s+=renderAiReview();
  if(t){
    if(t.kind==="image"){
      s+="<div class='banner'><div>"+(t.mode==="cal"?"Click the two ends of a dimension you know (e.g. a wall marked 4.20 m).":t.mode==="trace"?"Click each corner of the room. Click the first point again to close it.":
        (sampleImages?(t.calibrated?"Scale set. Trace rooms, or let Claude read the dimensions.":"Let Claude read the written dimensions, or set the scale and trace rooms yourself."):t.calibrated?"Scale set. Trace the rooms.":"Set the scale, then trace the rooms."))+"</div><div class='btn-row'>"+
        (sampleImages?"<button class='btn small' data-act='aiRead'>Read dimensions with AI</button>":"")+
        (t.mode==="idle"?"<button class='btn small ghost' data-act='calStart'>"+(t.calibrated?"Reset scale":"Set scale")+"</button>"+(t.calibrated?"<button class='btn small ghost' data-act='traceStart'>Trace a room</button>":""):"")+
        (t.mode==="trace"?"<button class='btn small' data-act='traceFinish'>Finish room</button>":"")+
        (t.mode!=="idle"?"<button class='btn small ghost' data-act='traceCancel'>Cancel</button>":"")+
        "<button class='btn small danger-ghost' data-act='dropDrawing'>Close drawing</button></div></div>";
    } else {
      const vp=visiblePolys(t);
      s+="<div class='banner'><div>"+(t.mode==="trace"?"Click each corner of the room. Click the first point again to close it.":"Blue outlines are rooms found in the CAD file. Add them one by one or all at once.")+"</div><div class='btn-row'>"+
        (t.mode==="idle"?"<button class='btn small ghost' data-act='traceStart'>Trace a room</button>":"<button class='btn small' data-act='traceFinish'>Finish room</button><button class='btn small ghost' data-act='traceCancel'>Cancel</button>")+
        "<button class='btn small danger-ghost' data-act='dropDrawing'>Close drawing</button></div></div>";
      s+="<div class='canvas-wrap'><div class='canvas-scroll'><canvas id='trc' width='"+t.canvasW+"' height='"+t.canvasH+"'></canvas></div>";
      if(t.polys.length){
        s+="<div class='det'><div class='det-h'><b>Detected ("+vp.length+")</b>"+(t.layers.length>1?"<select data-chg='dxfLayer' aria-label='Layer'><option value='all'>All layers</option>"+t.layers.map(l=>"<option"+(t.layer===l?" selected":"")+">"+h(l)+"</option>").join("")+"</select>":"")+
          "<button class='btn small' data-act='acceptAll'>Add all</button></div><div class='det-list'>"+
          vp.map(p=>{ const i=t.polys.indexOf(p); const dn=p.ops.filter(o=>o.kind==="door").reduce((a,o)=>a+o.count,0), wn=p.ops.filter(o=>o.kind==="window").reduce((a,o)=>a+o.count,0);
            return "<div class='det-i'><span>"+h(p.label||"Unnamed")+" <span class='muted num'>"+fmt(p.area,2)+" m²"+(dn||wn?" · "+dn+"D "+wn+"W":"")+(p.h?" · H "+fmt(p.h,2):"")+"</span></span>"+(p.accepted?"<span class='chip ok'>Added</span>":"<button class='btn small ghost' data-act='acceptPoly' data-i='"+i+"'>Add</button>")+"</div>"; }).join("")+"</div></div>";
      }
      s+="</div>";
      const wl=Object.keys(t.wallLen||{}).filter(l=>t.wallLen[l]>1);
      if(wl.length) s+="<div class='walls-box'><b>Walls found in the CAD file</b> "+wl.map(l=>"<span class='chip'>"+h(l)+": "+fmt(t.wallLen[l],1)+" m</span>").join(" ")+" <button class='btn small' data-act='cadWalls'>Add block walls from these lines</button></div>";
      if(t.nIns) s+="<p class='hint'>"+t.nIns+" "+h(T("door and window blocks were matched to rooms."))+"</p>";
      host.innerHTML=s; bindCanvas(); return;
    }
    s+="<div class='canvas-scroll'><canvas id='trc' width='"+t.canvasW+"' height='"+t.canvasH+"'></canvas></div>";
  }
  host.innerHTML=s; if(t) bindCanvas();
}
function bindCanvas(){
  const cv=document.getElementById("trc"); if(!cv) return; const ctx=cv.getContext("2d"); draw(ctx);
  cv.addEventListener("click",ev=>{
    const t=tracer; const rc=cv.getBoundingClientRect(); const px=(ev.clientX-rc.left)*cv.width/rc.width, py=(ev.clientY-rc.top)*cv.height/rc.height;
    if(t.mode==="cal"){ t.cal.push([px,py]); draw(ctx); if(t.cal.length===2) calDone(); return; }
    if(t.mode==="trace"){
      if(t.pts.length>2){ const f=t.kind==="image"?t.pts[0]:toC(t,t.pts[0][0],t.pts[0][1]); if(Math.hypot(px-f[0],py-f[1])<12){ guard(traceFinish); return; } }
      t.pts.push(t.kind==="image"?[px,py]:fromC(t,px,py)); draw(ctx); return;
    }
    if(t.kind==="dxf"){ const pt=fromC(t,px,py); const hit=visiblePolys(t).filter(p=>!p.accepted && pip(pt,p.points)).sort((a,b)=>a.area-b.area)[0]; if(hit) guard(()=>acceptPoly(t.polys.indexOf(hit))); }
  });
}
function draw(ctx){
  const t=tracer; ctx.clearRect(0,0,t.canvasW,t.canvasH);
  if(t.kind==="image") ctx.drawImage(t.img,0,0,t.canvasW,t.canvasH);
  else{
    ctx.fillStyle="#fbfcfd"; ctx.fillRect(0,0,t.canvasW,t.canvasH);
    ctx.strokeStyle="#9aa8b6"; ctx.lineWidth=1;
    t.segs.forEach(s=>{ const a=toC(t,s[0][0],s[0][1]), b=toC(t,s[1][0],s[1][1]); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); });
    visiblePolys(t).forEach(p=>{ ctx.beginPath(); p.points.forEach((q,i)=>{ const c=toC(t,q[0],q[1]); i?ctx.lineTo(c[0],c[1]):ctx.moveTo(c[0],c[1]); }); ctx.closePath();
      ctx.fillStyle=p.accepted?"rgba(31,122,77,.20)":"rgba(11,92,173,.12)"; ctx.fill(); ctx.strokeStyle=p.accepted?"#1F7A4D":"#0B5CAD"; ctx.lineWidth=1.5; ctx.stroke();
      if(p.label){ const c=toC(t,...centroid(p.points)); ctx.fillStyle="#15202B"; ctx.font="11px sans-serif"; ctx.textAlign="center"; ctx.fillText(p.label,c[0],c[1]); } });
  }
  if(t.cal && t.cal.length){ ctx.fillStyle="#D9480F"; ctx.strokeStyle="#D9480F"; ctx.lineWidth=2; t.cal.forEach(p=>{ ctx.beginPath(); ctx.arc(p[0],p[1],4,0,7); ctx.fill(); });
    if(t.cal.length===2){ ctx.beginPath(); ctx.moveTo(t.cal[0][0],t.cal[0][1]); ctx.lineTo(t.cal[1][0],t.cal[1][1]); ctx.stroke(); } }
  if(t.mode==="trace" && t.pts.length){ ctx.strokeStyle="#D9480F"; ctx.fillStyle="rgba(217,72,15,.12)"; ctx.lineWidth=2; ctx.beginPath();
    t.pts.forEach((p,i)=>{ const c=t.kind==="image"?p:toC(t,p[0],p[1]); i?ctx.lineTo(c[0],c[1]):ctx.moveTo(c[0],c[1]); }); ctx.stroke(); if(t.pts.length>2) ctx.fill();
    t.pts.forEach(p=>{ const c=t.kind==="image"?p:toC(t,p[0],p[1]); ctx.beginPath(); ctx.arc(c[0],c[1],3.5,0,7); ctx.fillStyle="#D9480F"; ctx.fill(); }); }
}
async function calDone(){
  const t=tracer; const d=Math.hypot(t.cal[1][0]-t.cal[0][0],t.cal[1][1]-t.cal[0][1]);
  const f=await openModal({title:"Set scale", ok:"Set scale", fields:[{name:"m",label:"Real distance between the two points (m)",type:"number",step:"0.01"}]});
  if(!f||!num(f.m)){ t.cal=[]; t.mode="idle"; render(); return; }
  t.ppm=d/num(f.m); t.calibrated=true; t.mode="idle"; render(); toast("Scale set");
}
async function traceFinish(){
  const t=tracer; if(t.pts.length<3){ toast("Click at least 3 corners"); return; }
  const pts = t.kind==="image" ? t.pts.map(p=>[p[0]/t.ppm,p[1]/t.ppm]) : t.pts.slice();
  t.mode="idle"; t.pts=[];
  const f=await openModal({title:"Name this room", ok:"Add room", message:"Area <b>"+fmt(polyArea(pts),2)+" m²</b> · perimeter <b>"+fmt(polyPerim(pts),2)+" m</b>", fields:[{name:"name",label:"Room name"}]});
  if(!f||!f.name.trim()){ render(); return; }
  await roomFromPoly(f.name.trim(), pts, t.kind==="dxf"?"cad-trace":"image-trace");
  await refreshTotals(); render();
}
async function roomFromPoly(name, pts, source, poly){
  const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]);
  return createRoom({name,type:guessRoomType(name),floorId:tracerTarget.floorId,unitId:tracerTarget.unitId||null,shape:"polygon",
    floorAreaM2:r2(polyArea(pts)),wallPerimeterM:r2(polyPerim(pts)),lengthM:r2(Math.max(...xs)-Math.min(...xs)),widthM:r2(Math.max(...ys)-Math.min(...ys)),
    wallHeightM:(poly&&poly.h)||num(P.wallHeightDefault,2.8),polygon:pts.map(p=>[r2(p[0]*1000)/1000,r2(p[1]*1000)/1000]),openings:(poly&&poly.ops)?poly.ops.map(o=>Object.assign({},o)):[],source});
}
async function acceptPoly(i){
  const p=tracer.polys[i];
  const f=await openModal({title:"Add room from drawing", ok:"Add room", message:"Area <b>"+fmt(p.area,2)+" m²</b> · perimeter <b>"+fmt(polyPerim(p.points),2)+" m</b>", fields:[{name:"name",label:"Room name",value:p.label||"Room "+(rooms.length+1)}]});
  if(!f||!f.name.trim()) return;
  p.rid=await roomFromPoly(f.name.trim(),p.points,"cad",p); p.accepted=true; await refreshTotals(); render();
}
async function cadWalls(){
  const t=tracer; const wl=Object.keys(t.wallLen).filter(l=>t.wallLen[l]>1);
  const opts=["m_block20","m_block15","m_block10","m_solid","m_aac","m_brick","m_part"].map(id=>({value:id,label:CAT_BY_ID[id].name}));
  const f=await openModal({title:"Add block walls from CAD", ok:"Add walls", message:"Walls are usually drawn as two lines (both faces), so the wall length is half the total line length.", fields:[
    {name:"layer",label:"Wall layer",type:"select",value:wl[0],options:wl.map(l=>({value:l,label:l+" — "+fmt(t.wallLen[l],1)+" m"}))},
    {name:"half",label:"Lines drawn",type:"select",value:"2",options:[{value:"2",label:"Two lines per wall (divide by 2)"},{value:"1",label:"One centre line per wall"}]},
    {name:"item",label:"Wall type",type:"select",value:"m_block20",options:opts},
    {name:"hh",label:"Wall height (m) — blank uses default wall height",type:"number",step:"0.05"}]});
  if(!f) return;
  const len=r2(t.wallLen[f.layer]/(f.half==="2"?2:1)); const it=CAT_BY_ID[f.item];
  const target={floorId:tracerTarget.floorId,unitId:tracerTarget.unitId||null};
  const d=newItemData(it,{len,hh:f.hh||""},target); d.details=T("From CAD layer")+" "+f.layer;
  d.quantity=liQty(d); d.total=r2(d.quantity*d.unitCost); await saveItem(d); await refreshTotals(); render(); toast(fmt(len,1)+" m "+T("of wall added"));
}
async function acceptAll(){
  const list=visiblePolys(tracer).filter(p=>!p.accepted);
  if(!list.length) return;
  const f=await openModal({title:"Add "+list.length+" rooms?", ok:"Add rooms", message:"Each outline becomes a room named after the text inside it. Outlines with no text get a number. Typical materials can be filled per room type.",
    fields:[{name:"tpl",label:"Fill typical materials",type:"select",value:"yes",options:[{value:"yes",label:"Yes, by room type"},{value:"no",label:"No"}]}]});
  if(!f) return; toast("Adding "+list.length+" rooms…");
  let n=rooms.length;
  for(const p of list){ const id=p.rid=await roomFromPoly(p.label||("Room "+(++n)),p.points,"cad",p); p.accepted=true; if(f.tpl==="yes") await applyTemplate(id,true); }
  await refreshTotals(); render(); toast(list.length+" rooms added");
}

/* ============================================================
   AI: read dimensions from a plan image
   ============================================================ */
async function aiRead(){
  if(!sampleCap||!tracer||!tracer.file) return;
  aiReview={status:"loading"}; render();
  const types=Object.keys(ROOM_TYPES).join(", ");
  const prompt="You are a quantity surveyor reading an architectural floor plan image. List every room or space you can see.\n"+
    "Use the dimension strings written on the drawing. Convert millimetres or centimetres to metres. If a room is not rectangular, give area_m2 and perimeter_m and leave length/width null.\n"+
    "Count doors and windows that open into each room (door swings / window symbols). Do not invent rooms that aren't drawn. If dimensions are unreadable, estimate from neighbouring dimensions and set confidence to 'low'.\n"+
    "Return ONLY JSON: {\"rooms\":[{\"name\":string,\"type\":one of ["+types+"],\"length_m\":number|null,\"width_m\":number|null,\"area_m2\":number|null,\"perimeter_m\":number|null,\"doors\":integer,\"windows\":integer,\"confidence\":\"high\"|\"medium\"|\"low\"}],\"notes\":string}";
  try{
    const out=await sampleCap.json(prompt,{images:[tracer.file],modelTier:"complex"});
    const list=(out&&Array.isArray(out.rooms))?out.rooms:[];
    aiReview={status:"ready",notes:String(out&&out.notes||""),rows:list.map(x=>({on:true,name:String(x.name||"Room"),type:ROOM_TYPES[x.type]?x.type:guessRoomType(x.name),L:num(x.length_m)||"",W:num(x.width_m)||"",A:num(x.area_m2)||(num(x.length_m)*num(x.width_m))||"",Pm:num(x.perimeter_m)||((num(x.length_m)&&num(x.width_m))?2*(num(x.length_m)+num(x.width_m)):""),d:parseInt(x.doors,10)||0,w:parseInt(x.windows,10)||0,conf:String(x.confidence||"")}))};
    if(!aiReview.rows.length) aiReview={status:"error",msg:"Claude couldn't find any rooms in this image. Try a sharper image, or set the scale and trace the rooms."};
  }catch(e){
    aiReview={status:"error",msg: e&&e.code==="not_granted"?"Access to Claude was declined for this page, so the image can't be read. You can still set the scale and trace rooms.":e&&e.code==="rate_limited"?"Too many requests right now. Wait a minute and try again.":"Reading the image failed ("+h((e&&(e.message||e.code))||"unknown error")+"). You can set the scale and trace rooms instead."};
  }
  render();
}
function renderAiReview(){
  const a=aiReview;
  if(a.status==="loading") return "<div class='ai-box'><div class='spinner'></div> Claude is reading the dimensions on your plan…</div>";
  if(a.status==="error") return "<div class='ai-box err'>"+a.msg+" <button class='btn small ghost' data-act='aiClose'>Dismiss</button></div>";
  const typeSel=(i,v)=>"<select data-chg='aiCell' data-i='"+i+"' data-k='type'>"+Object.keys(ROOM_TYPES).map(k=>"<option value='"+k+"'"+(k===v?" selected":"")+">"+ROOM_TYPES[k].label+"</option>").join("")+"</select>";
  const cell=(i,k,v,w)=>"<input class='"+(w||"")+"' data-chg='aiCell' data-i='"+i+"' data-k='"+k+"' value='"+h(v)+"'"+(k==="name"?"":" type='number' step='0.01'")+">";
  let s="<div class='ai-box'><div class='card-h'><h3>Rooms read by Claude — check before adding</h3><div class='btn-row'><button class='btn small' data-act='aiImport'>Add ticked rooms</button><button class='btn small ghost' data-act='aiClose'>Discard</button></div></div>"+
    (a.notes?"<p class='hint'>"+h(a.notes)+"</p>":"")+
    "<div class='tbl-wrap'><table class='ai-t'><thead><tr><th></th><th>Name</th><th>Type</th><th>L (m)</th><th>W (m)</th><th>Area m²</th><th>Perim. m</th><th>Doors</th><th>Win.</th><th>Conf.</th></tr></thead><tbody>";
  a.rows.forEach((r,i)=>{ s+="<tr><td><input type='checkbox' data-chg='aiCell' data-i='"+i+"' data-k='on'"+(r.on?" checked":"")+" aria-label='Include'></td><td>"+cell(i,"name",r.name)+"</td><td>"+typeSel(i,r.type)+"</td><td>"+cell(i,"L",r.L,"sm")+"</td><td>"+cell(i,"W",r.W,"sm")+"</td><td>"+cell(i,"A",r.A,"sm")+"</td><td>"+cell(i,"Pm",r.Pm,"sm")+"</td><td>"+cell(i,"d",r.d,"xs")+"</td><td>"+cell(i,"w",r.w,"xs")+"</td><td><span class='chip "+(r.conf==="low"?"warn":r.conf==="high"?"ok":"")+"'>"+h(r.conf||"—")+"</span></td></tr>"; });
  return s+"</tbody></table></div><label class='chk'><input type='checkbox' id='aiTpl' checked> Fill typical materials by room type</label></div>";
}
async function aiImport(){
  const rows=aiReview.rows.filter(r=>r.on); if(!rows.length){ toast("Tick at least one room"); return; }
  const tpl=document.getElementById("aiTpl"); const fill=!tpl||tpl.checked;
  toast("Adding "+rows.length+" rooms…");
  for(const r of rows){
    const L=num(r.L), Wd=num(r.W);
    const d={name:r.name,type:r.type,floorId:tracerTarget.floorId,unitId:tracerTarget.unitId||null,wallHeightM:num(P.wallHeightDefault,2.8),source:"ai-image",openings:[]};
    if(L>0&&Wd>0 && Math.abs(L*Wd-num(r.A,L*Wd))<0.15*L*Wd) Object.assign(d,{shape:"rect",lengthM:L,widthM:Wd,floorAreaM2:r2(L*Wd),wallPerimeterM:r2(2*(L+Wd))});
    else Object.assign(d,{shape:"custom",floorAreaM2:num(r.A),wallPerimeterM:num(r.Pm)||r2(4*Math.sqrt(num(r.A)))});
    if(num(r.d)) d.openings.push({kind:"door",widthM:0.9,heightM:2.1,count:parseInt(r.d,10)});
    if(num(r.w)) d.openings.push({kind:"window",widthM:1.2,heightM:1.2,sillM:0.9,count:parseInt(r.w,10)});
    const id=await createRoom(d); if(fill) await applyTemplate(id,true);
  }
  aiReview=null; await refreshTotals(); render(); toast(rows.length+" rooms added");
}

/* ============================================================
   EXCEL EXPORT
   ============================================================ */
async function exportExcel(){
  if(!canExport){ toast("Excel export is for the project owner and editors"); return; }
  if(!await xlsxLib()){ toast("The Excel library didn't load. Check your connection and reload."); return; }
  if(!downloadsCap){ toast("Downloads aren't available in this view"); return; }
  const list=scopedItems(); const rows=boqRows(list); const wb=XLSX.utils.book_new(); wb.Props={Title:P.name+" BOQ",Author:"B.A.B.Y Engineering",Company:"B.A.B.Y Engineering"}; const c=curCode();
  const scopeName = boqScope==="all"?"Whole project":boqScope.startsWith("f:")?F(boqScope.slice(2)).name:U(boqScope.slice(2)).name;
  const L2=LANG==="ckb"?"ckb":"ar"; const tl=x=>trTo(x,L2,true); const bi=x=>x+" / "+tl(x);
  const note="Internal cost bill: rates are cost rates, before contingency, overheads and profit. For the client use the Tender document.";
  const head=xlsBrandRows(P.name).concat([["Client: "+(P.client||"—"),"","Location: "+(P.location||"—")],["Scope: "+scopeName,"","Date: "+fmtDate(Date.now()),"","The two currencies are kept in separate columns (not converted)."],[note],[tl(note)],[]]);
  const wide=[{s:{r:head.length-2,c:0},e:{r:head.length-2,c:7}}]; // spreadsheets set the translated line to the right: without the merged cells it is cut off at the edge
  const mark=[[],["Prepared with B.A.B.Y Engineering. Confidential — not for redistribution."],[tl("Prepared with B.A.B.Y Engineering. Confidential — not for redistribution.")]];
  // Summary
  const trades=aggregateByTrade(rows); const total=rows.reduce((a,x)=>a+x.amt,0);
  const TI=inPot("IQD",()=>aggregateByTrade(boqRows(list))), TU=inPot("USD",()=>aggregateByTrade(boqRows(list)));
  const sum=head.concat([["No.",bi("Trade"),bi("Material")+" ("+curOf("IQD")+")",bi("Material")+" ("+curOf("USD")+")",bi("Labour")+" ("+curOf("IQD")+")",bi("Labour")+" ("+curOf("USD")+")",bi("Amount")+" ("+curOf("IQD")+")",bi("Amount")+" ("+curOf("USD")+")"]]);
  const g={mi:0,mu:0,li:0,lu:0}; trades.forEach((t,i)=>{ const a=TI[i]||{}, b=TU[i]||{}; g.mi+=num(a.mat); g.mu+=num(b.mat); g.li+=num(a.labAmt); g.lu+=num(b.labAmt); sum.push([i+1,t.trade+" / "+tl(t.trade),r2(a.mat),r2(b.mat),r2(a.labAmt),r2(b.labAmt),r2(t.amtP.IQD),r2(t.amtP.USD)]); });
  const GP=rows.reduce((a,x)=>pAdd(a,x.amtP),pZ());
  const TP=pots(()=>tenderOf(pv(GP))), DC="Direct cost (materials + labour)", tRow=(l,k,pc)=>["",pc==null?bi(l):l+" "+pc+"% / "+tl(l),"","","","",r2(TP.IQD[k]),r2(TP.USD[k])];
  sum.push([],["",bi(DC),r2(g.mi),r2(g.mu),r2(g.li),r2(g.lu),r2(GP.IQD),r2(GP.USD)],tRow("Contingency","c",TP.IQD.cp),tRow("Overheads","o",TP.IQD.op),tRow("Profit","p",TP.IQD.pp),tRow("Tender price","total"));
  const area=rooms.reduce((s,r)=>s+num(r.floorAreaM2)*roomMult(r),0);
  if(boqScope==="all"&&area>0) sum.push(["","Built area (m²)",r2(area)],["",bi("Direct cost per m²"),"","","","",r2(GP.IQD/area),r2(GP.USD/area)],["",bi("Tender price per m²"),"","","","",r2(TP.IQD.total/area),r2(TP.USD.total/area)]);
  const ws1=XLSX.utils.aoa_to_sheet(sum.concat(mark)); ws1["!merges"]=wide; ws1["!cols"]=[{wch:6},{wch:62},{wch:16},{wch:14},{wch:16},{wch:14},{wch:18},{wch:14}]; XLSX.utils.book_append_sheet(wb,ws1,"Summary");
  // Bill by trade
  const bill=head.concat([[bi("Item"),"Description",tl("Description"),bi("Unit"),bi("Net qty"),bi("Waste %"),bi("Waste qty"),bi("Total qty"),bi("Material rate"),bi("Currency"),bi("Labour rate"),bi("Currency"),bi("Amount")+" ("+curOf("IQD")+")",bi("Amount")+" ("+curOf("USD")+")"]]);
  trades.forEach((t,ti)=>{ bill.push([String(ti+1),t.trade.toUpperCase(),tl(t.trade)]); t.lines.forEach((e,i)=>bill.push([(ti+1)+"."+(i+1),e.desc,tl(e.desc),e.unit,r2(e.tq),e.wp,r2(e.wq),r2(e.gq),r2(e.rateN),e.rc,r2(e.labN),e.lc,r2(e.amtP.IQD),r2(e.amtP.USD)])); bill.push(["","Total — "+t.trade,tl(t.trade),"","","","","","","","","",r2(t.amtP.IQD),r2(t.amtP.USD)],[]); });
  bill.push(["",DC,tl(DC),"","","","","","","","","",r2(GP.IQD),r2(GP.USD)],["","Tender price",tl("Tender price"),"","","","","","","","","",r2(TP.IQD.total),r2(TP.USD.total)]);
  const ws2=XLSX.utils.aoa_to_sheet(bill.concat(mark)); ws2["!merges"]=wide; ws2["!cols"]=[{wch:9},{wch:52},{wch:52},{wch:8},{wch:12},{wch:10},{wch:12},{wch:12},{wch:14},{wch:8},{wch:14},{wch:8},{wch:16},{wch:14}]; XLSX.utils.book_append_sheet(wb,ws2,"BOQ by Trade");
  // By location
  const loc=[["Floor","Apartment","Room",bi("Surface"),bi("Trade"),"Item",tl("Item"),"Unit","Net qty (one)","Repeat","Net qty","Waste %","Waste qty","Total qty","Material rate","Currency","Labour rate","Currency","Amount ("+curOf("IQD")+")","Amount ("+curOf("USD")+")","Notes"]];
  rows.forEach(x=>{ const f=F(liFloorId(x.li)), u=U(liUnitId(x.li)), r=x.li.roomId?R(x.li.roomId):null;
    loc.push([f?f.name:"",u?u.name:"",r?r.name:"(general)",bi((SURF[x.surface]||{label:"Other"}).label),x.trade+" / "+tl(x.trade),x.desc,tl(x.desc),x.unit,r2(x.q),x.m,r2(x.tq),x.wp,r2(x.wq),r2(x.gq),r2(x.rateN),x.rc,r2(x.labN),x.lc,r2(x.amtP.IQD),r2(x.amtP.USD),x.li.details||""]); });
  const ws3=XLSX.utils.aoa_to_sheet(loc); ws3["!cols"]=[{wch:14},{wch:14},{wch:18},{wch:24},{wch:36},{wch:48},{wch:48},{wch:6},{wch:10},{wch:7},{wch:10},{wch:10},{wch:12},{wch:20}]; XLSX.utils.book_append_sheet(wb,ws3,"BOQ by Location");
  // Purchase
  const pl=[["Material",tl("Material"),bi("Quantity"),bi("Unit"),bi("Used for")]]; purchaseList(list).forEach(e=>pl.push([trTo(e.mat,"en"),tl(e.mat),UNIT_INT[e.unit]?Math.ceil(e.qty-1e-9):r2(e.qty),e.unit,[...e.uses].join(", ")]));
  const ws4=XLSX.utils.aoa_to_sheet(pl.concat(mark)); ws4["!cols"]=[{wch:46},{wch:46},{wch:14},{wch:12},{wch:60}]; XLSX.utils.book_append_sheet(wb,ws4,"Purchase List");
  // Room schedule
  const rs=[["Floor","Apartment","Room","Type","Length m","Width m","Floor m²","Perimeter m","Height m","Wall net m²","Doors","Windows","Repeat"]];
  rooms.filter(r=>boqScope==="all"||(boqScope.startsWith("f:")&&r.floorId===boqScope.slice(2))||(boqScope.startsWith("u:")&&r.unitId===boqScope.slice(2))).forEach(r=>{ const g=geo(r);
    rs.push([F(r.floorId)?F(r.floorId).name:"",r.unitId&&U(r.unitId)?U(r.unitId).name:"",r.name,bi((ROOM_TYPES[r.type]||ROOM_TYPES.other).label),r.lengthM||"",r.widthM||"",r2(g.A),r2(g.P),g.H,r2(computeBasis("wall_net",{room:r},{}).q),sumOp(g.doors,()=>1),sumOp(g.wins,()=>1),roomMult(r)]); });
  const ws5=XLSX.utils.aoa_to_sheet(rs); XLSX.utils.book_append_sheet(wb,ws5,"Room Schedule");
  const blob=new Blob([XLSX.write(latinBook(wb),{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
  const safe=x=>String(x).replace(/[^A-Za-z0-9 _.()\u0600-\u06FF-]/g,"_");
  const fn="B.A.B.Y Engineering - "+safe(P.name||"Project")+(boqScope==="all"?"":" - "+safe(scopeName))+".xlsx";
  try{ await downloadsCap.save({filename:fn,data:blob}); toast("Excel file ready"); }catch(e){ toast("Download was cancelled"); }
}

/* ============================================================
   EVENT WIRING
   ============================================================ */
const ACT={
  home:async()=>{ if(adminViewing){ adminViewing=null; viewUid=null; canWrite=baseCanWrite; canExport=baseCanWrite; view="admin"; P=null; tracer=null; await loadProjects(); render(); return; }
    await sendWaiting();
    const wasShared=!!sharedMode; sharedMode=null; canWrite=baseCanWrite; canExport=baseCanWrite; viewUid=null; if(wasShared){ try{ history.replaceState(null,"",location.pathname+location.search); }catch(e){} await loadCons(); }
    view="dashboard"; P=null; tracer=null; if(uid) try{ await loadProjects(); }catch(e){ render(); throw e; } render(); },
//@{full
  share:()=>shareDialog(),
//@}
  admin:()=>openAdmin(), adminUser:d=>adminUser(d.id), adminBack:()=>{ adminSel=null; render(); }, adminOpen:d=>adminOpen(d.id),
  theme:()=>cycleTheme(), account:()=>editAccount(), terms:()=>showTerms(),
  saveVersion, delVersion:async d=>{ if(!await confirmBox("Delete version?","","Delete")) return; await pdoc("versions",d.id).delete(); versions=versions.filter(v=>v.id!==d.id); if(cmpB===d.id) cmpB=null; if(cmpA===d.id) cmpA="current"; render(); },
//@{full
  wiApply, adjustRates, newCert, certSel:d=>{ certSel=d.id; render(); }, issueCert:d=>issueCert(d.id),
//@}
//@{boq
  wiApply, adjustRates,
//@}
//@{full
  conRetry:async()=>{ await Promise.all([loadSite(),loadVariations()]); certSel=certs.length?certs[certs.length-1].id:null; render(); },
  delCert:async d=>{ if(!await confirmBox("Delete draft certificate?","","Delete")) return; await certNow(d.id); await pdoc("certs",d.id).delete({draft:1}); certs=certs.filter(c=>c.id!==d.id); certSel=certs.length?certs[certs.length-1].id:null; render(); },
//@}
//@{full
  exportCert:d=>exportCert(d.id), addActual, delActual:async d=>{ await pdoc("actuals",d.id).delete(); actuals=actuals.filter(a=>a.id!==d.id); render(); },
//@}
  rebar:d=>rebarModal({roomId:null,floorId:d.level==="project"?null:d.floor,unitId:d.level==="unit"?d.unit:null}),
  tender:()=>exportTender(), rfq:()=>rfqDialog(),
  aiCheck:()=>runAiCheck(), aiCheckClose:()=>{ aiCheck=null; render(); },
//@{full
  newVO:()=>editVariation(null), editVO:d=>editVariation(d.id),
//@}
//@{full
  newDiary:()=>diaryModal(null), editDiary:d=>diaryModal(diary.find(x=>x.id===d.id)),
//@}
//@{full
  delDiary:async d=>{ if(!await confirmBox("Delete report?","","Delete")) return; await pdoc("diary",d.id).delete(); diary=diary.filter(x=>x.id!==d.id); render(); },
//@}
//@{full
  photo:d=>viewPhoto(d.url), addDelivery, delDelivery:async d=>{ await pdoc("deliveries",d.id).delete(); deliveries=deliveries.filter(x=>x.id!==d.id); render(); },
//@}
//@{boq
  photo:d=>viewPhoto(d.url),
//@}
  admSuspend:d=>admSuspend(d.id), matStats:()=>matStatsRun(),
//@{full
  siteMode:()=>{ view="sitemode"; if(!P.__sloaded){ P.__sloaded=true; Promise.all([loadSite(),loadVariations()]).then(()=>render()); } render(); window.scrollTo(0,0); },
//@}
//@{full
  siteModeOff:()=>{ view="project"; render(); }, smRoom:d=>{ smRoom=d.id; render(); }, smOp:d=>smOp(d.k,parseInt(d.d,10)),
//@}
  saveTplUnit:d=>saveTemplate("unit",d.id), saveTplProj:()=>saveTemplate("project"), addUnitTpl:d=>addUnitFromTemplate(d.floor), templates:()=>manageTemplates(),
  nums:()=>{ setNums(!NUMS); },
  newProject:actNewProject,
  // a second tap waits until the first project is open: two projects opened over each other would mix their lists
  openProject:async(d,el,e)=>{ if(e.target.closest("[data-act='deleteProject']")) return; const s=document.createElement("span"); s.className="chip opens"; s.setAttribute("role","status"); s.textContent=T("Opening…"); (el.querySelector("h3")||el.querySelector("td")||el).append(s); el.classList.add("opening");
    try{ const go=openProject(d.id); let shown=false;
//@{full
      // a site on a phone: its first page is enough to go on, the other lists follow while he works
      if((projects.find(x=>x.id===d.id)||{}).kind==="siteref"){ go.catch(e=>{ if(shown){ logError(e,"action"); errToast(e); } }); await Promise.race([go,new Promise(r=>{ wkShown=r; })]); shown=true; return; }
//@}
      await go; }finally{ s.remove(); el.classList.remove("opening"); } },
  deleteProject:(d,el,e)=>{ e.stopPropagation(); return deleteProject(d.id); },   // handed back to guard: a deletion that stops says so
  tab:d=>{ tab=d.tab; render(); },
  select:d=>{ sel={type:d.type,id:d.id||null}; if(tracerTarget){ const keep=(d.type==="floor"&&tracerTarget.floorId===d.id&&!tracerTarget.unitId)||(d.type==="unit"&&tracerTarget.unitId===d.id); if(!keep){ tracer=null; aiReview=null; tracerTarget=null; } } render(); },
  addFloor, addUnit:d=>addUnit(d.floor),
  addRoom:d=>addRoomDialog(d.floor,d.unit||null),
  typeCheck:d=>typeCheck(d.id),
  delFloor:d=>deleteFloor(d.id), delUnit:d=>deleteUnit(d.id), delRoom:d=>deleteRoom(d.id),
  dupFloor:d=>dupFloor(d.id), dupUnit:d=>dupUnit(d.id), dupRoom:d=>dupRoom(d.id),
  addOpening:d=>addOpening(d.id),
  rmOpening:async d=>{ const r=R(d.id); const ops=(r.openings||[]).slice(); ops.splice(parseInt(d.i,10),1); await updateRoom(d.id,{openings:ops}); await refreshTotals(); render(); },
  addMaterial:d=>{ const r=R(d.id); materialModal({mode:"room",roomId:r.id,roomIds:[r.id],label:r.name}); },
  applyTemplate:d=>applyTemplate(d.id),
  bulkMaterial:d=>{ const sc = d.level==="unit"?rooms.filter(r=>r.unitId===d.unit):d.level==="floor"?rooms.filter(r=>r.floorId===d.floor):rooms;
    if(!sc.length){ toast("Add rooms first"); return; } materialModal({mode:"bulk",scopeRooms:sc,roomIds:sc.map(r=>r.id)}); },
  addGeneral:d=>{ const lbl=d.level==="unit"?U(d.unit).name:d.level==="floor"?F(d.floor).name:"whole building";
    materialModal({mode:"general",label:lbl,floorId:d.level==="project"?null:d.floor,unitId:d.level==="unit"?d.unit:null}); },
  editItem:d=>{ const li=items.find(x=>x.id===d.id); materialModal({mode:li.roomId?"room":"general",edit:li,roomId:li.roomId,label:locLabel(li)}); },
  delItem:d=>delItem(d.id),
  calStart:()=>{ tracer.mode="cal"; tracer.cal=[]; render(); },
  traceStart:()=>{ tracer.mode="trace"; tracer.pts=[]; render(); },
  traceFinish:traceFinish,
  traceCancel:()=>{ tracer.mode="idle"; tracer.pts=[]; tracer.cal=[]; render(); },
  dropDrawing:()=>{ tracer=null; aiReview=null; tracerTarget=null; render(); },
  acceptPoly:d=>acceptPoly(parseInt(d.i,10)), acceptAll, cadWalls,
  aiRead, aiImport, aiClose:()=>{ aiReview=null; render(); },
  export:exportExcel, concMix:d=>concSet(d.way),
  applyRates:async()=>{ let n=0; for(const li of items){ const g=li.itemId&&libNative(li.itemId); if(g && (num(li.unitCost)!==g.mat||num(li.labourRate)!==g.lab||liCur(li)!==g.cur||liLabCur(li)!==g.labCur)){ li.unitCost=g.mat; li.labourRate=g.lab; li.cur=g.cur; li.labCur=g.labCur; await pdoc("lineItems",li.id).update({unitCost:li.unitCost,labourRate:li.labourRate,cur:g.cur,labCur:g.labCur}); n++; } } await refreshTotals(); render(); toast(n+" items updated to library rates"); },
  rateView:d=>{ rateView=d.v; render(); },
  consReset:async()=>{ if(!await confirmBox("Reset consumption rates?","All figures go back to the typical values. This changes purchase lists in every project.","Reset")) return; consOverride={}; await saveCons(true); render(); toast("Reset to typical values"); }
};
const CHG={
  // only the box that was changed: the others may show what somebody else has changed since
  projField:async el=>{ const k={pName:"name",pClient:"client",pLoc:"location",pWallH:"wallHeightDefault"}[el.id], v=el.id==="pName"?el.value.trim()||"Untitled project":el.id==="pWallH"?num(el.value,2.8):el.value; P[k]=v; await touch({[k]:v}); render(); },
  projFx:async el=>{ const v=num(el.value); if(v<=0){ render(); return; } P.fx=v; await touch({fx:v}); render(); toast("Exchange rate saved"); },
  projCurrency:async el=>{ const to=el.value==="USD"?"USD":"IQD", from=curCode(); if(to===from) return;
    // display only: every price keeps the currency it was entered in
    const patch={currency:to}; if(!P.baseCur){ P.baseCur=from; patch.baseCur=from; }
    P.currency=to; await touch(patch); await refreshTotals(); render(); toast(T("Main currency set to")+" "+curOf(to)); },
  libCur:async el=>{ const id=el.dataset.id; const g=libNative(id); const c=el.value==="IQD"?"IQD":"USD"; const isLab=el.dataset.k==="labCur";
    if(!g){ lib[id]=isLab?{mat:0,lab:0,cur:curCode(),labCur:c}:{mat:0,lab:0,cur:c,labCur:curCode()}; return; }
    await saveLibRate(id,g.mat,g.lab,isLab?g.cur:c,isLab?c:g.labCur); toast("Rate saved"); },
  floorName:async el=>{ const f=F(el.dataset.id); f.name=el.value.trim()||f.name; await pdoc("floors",f.id).update({name:f.name}); render(); },
  floorRepeat:async el=>{ const f=F(el.dataset.id); f.repeat=Math.max(1,parseInt(el.value,10)||1); await pdoc("floors",f.id).update({repeat:f.repeat}); await refreshTotals(); render(); },
  unitName:async el=>{ const u=U(el.dataset.id); u.name=el.value.trim()||u.name; await pdoc("units",u.id).update({name:u.name}); render(); },
  unitType:async el=>{ const u=U(el.dataset.id); u.utype=el.value; await pdoc("units",u.id).update({utype:u.utype}); },
  unitRepeat:async el=>{ const u=U(el.dataset.id); u.repeat=Math.max(1,parseInt(el.value,10)||1); await pdoc("units",u.id).update({repeat:u.repeat}); await refreshTotals(); render(); },
  roomField:async el=>{ const k=el.dataset.field; const v=k==="name"?(el.value.trim()||"Room"):el.value, r=R(el.dataset.id), p={[k]:v};
    const ok=k==="type"&&!!typeHint({name:r.name,type:v}); if(ok||(r.typeOk&&(k==="name"||k==="type"))) p.typeOk=ok;   // a new name is asked about again, a type chosen here is not
    await updateRoom(r.id,p); render(); },
  roomDim:async el=>{ const r=R(el.dataset.id); const k=el.dataset.field; const v=num(el.value); const patch={[k]:v};
    if(r.shape==="rect" && (k==="lengthM"||k==="widthM")){ const L=k==="lengthM"?v:num(r.lengthM), Wd=k==="widthM"?v:num(r.widthM); patch.floorAreaM2=r2(L*Wd); patch.wallPerimeterM=r2(2*(L+Wd)); }
    if(k==="floorAreaM2"||k==="wallPerimeterM"){ patch.shape="custom"; }
    await updateRoom(r.id,patch); await refreshTotals(); render(); },
  dxf:onDxf, img:onImg,
  dxfLayer:el=>{ tracer.layer=el.value; render(); },
  aiCell:el=>{ const r=aiReview.rows[parseInt(el.dataset.i,10)]; const k=el.dataset.k; r[k]=k==="on"?el.checked:el.value;
    if((k==="L"||k==="W") && num(r.L)&&num(r.W)){ r.A=r2(num(r.L)*num(r.W)); r.Pm=r2(2*(num(r.L)+num(r.W))); render(); } },
  boqScope:el=>{ boqScope=el.value; render(); },
  markup:async el=>{ const v=Math.max(0,num(el.value)); P[el.dataset.k]=v; await touch({[el.dataset.k]:v}); await refreshTotals(); render(); },
  cmpA:el=>{ cmpA=el.value; render(); }, cmpB:el=>{ cmpB=el.value; render(); },
  wiFrom:el=>{ wiFrom=el.value; wiTo=null; wiMat=""; wiLab=""; render(); }, wiTo:el=>{ wiTo=el.value; wiMat=""; wiLab=""; render(); },
  wiMat:el=>{ wiMat=el.value; render(); }, wiLab:el=>{ wiLab=el.value; render(); },
//@{full
  certCur:async el=>{ await certSet(el.dataset.id,el.dataset.k,normCur(el.value)); render(); },
//@}
//@{full
  certField:async el=>{ const k=el.dataset.k; await certSet(el.dataset.id,k,k==="date"?el.value:num(el.value,k==="retentionPct"?5:0)); render(); },
//@}
//@{full
  certPct:async el=>{ const k=el.dataset.key, v=Math.min(100,Math.max(0,num(el.value))), c=await certNow(el.dataset.id); await certLines(c,Object.assign({},c.pct,{[k]:v})); render(); },
//@}
  xlsImport:el=>onXlsImport(el),
//@{full
  projStart:async el=>{ P.startDate=el.value; await touch({startDate:el.value}); render(); },
//@}
//@{full
  sched:el=>{ const k=el.dataset.k; return setSched(el.dataset.t,k,k==="start"?el.value:num(el.value)); },
//@}
//@{full
  smPct:el=>setSched(el.dataset.t,"pct",num(el.value)),
//@}
//@{full
  smPhoto:el=>{ const files=[...el.files]; el.value=""; const today=new Date().toISOString().slice(0,10); const e=diary.find(d=>d.date===today); (diary.length||P.__dloaded?Promise.resolve():loadDiary().then(()=>{P.__dloaded=true;})).then(()=>diaryModal(diary.find(d=>d.date===today)||null,files)); },
//@}
  admNote:async el=>{ const id=el.dataset.id; const d=Object.assign({},admMap[id]||{},{note:el.value,updatedAt:Date.now()}); await db.doc("adm/"+id).set(d); admMap[id]=d; toast("Saved"); },
  rfqPick:el=>{ el.checked?rfqSel.add(el.dataset.k):rfqSel.delete(el.dataset.k); render(); },
  boqGroup:el=>{ boqGroup=el.value; render(); },
  rateSearch:el=>{ rateFilter=el.value; render(); const s=document.getElementById("rateSearch"); if(s){ s.focus(); s.setSelectionRange(s.value.length,s.value.length); } },
  libRate:async el=>{ const id=el.dataset.id; const g=libNative(id)||{mat:0,lab:0,cur:curCode(),labCur:curCode()}; const v=num(el.value);
    const row=el.closest("tr"); const cs=row&&row.querySelector("[data-k='cur']"), ls=row&&row.querySelector("[data-k='labCur']");
    const mat=el.dataset.k==="mat"?v:g.mat, lab=el.dataset.k==="lab"?v:g.lab;
    if(!mat && !lab){ delete lib[id]; await db.doc(SPACE()+"/lib/r_"+id).delete().catch(()=>{}); } else await saveLibRate(id,mat,lab,cs?cs.value:g.cur,ls?ls.value:(g.labCur||g.cur)); toast("Rate saved"); },
  cons:async el=>{ const k=el.dataset.k; if(el.value===""||!isFinite(parseFloat(el.value))) delete consOverride[k]; else consOverride[k]=parseFloat(el.value);
    await saveCons(); el.classList.toggle("changed",consOverride[k]!=null); toast("Saved"); }
};
const RO_ACTS=new Set(["photo","siteMode","siteModeOff","smRoom","matStats","admSuspend","nums","home","openProject","tab","select","export","rateView","share","admin","adminUser","adminBack","adminOpen","theme","account","terms","certSel","exportCert","tender"]);
const RO_CHG=new Set(["boqScope","boqGroup","rateSearch","cmpA","cmpB","wiFrom","wiTo","wiMat","wiLab"]);
function applyReadOnly(){
  document.body.classList.toggle("ro",!canWrite);
  if(canWrite) return;
  document.querySelectorAll("#main [data-act], #tbActions [data-act]").forEach(el=>{ if(!RO_ACTS.has(el.dataset.act) && !el.matches("tr,.tr,.proj-card,.unit-card")) el.hidden=true; });
  document.querySelectorAll("#main [data-chg]").forEach(el=>{ if(!RO_CHG.has(el.dataset.chg)){ el.disabled=true; const lb=el.closest("label.btn"); if(lb) lb.hidden=true; } });
}
// light copy protection for view-only users
["copy","cut","contextmenu","dragstart"].forEach(ev=>document.addEventListener(ev,e=>{ if(!canWrite && !e.target.closest("input,textarea")){ e.preventDefault(); if(ev==="copy") toast("Copying is turned off in view-only mode"); } }));
//@{full
// The draft as the server has it now: somebody else may have typed into it since this page read it, and what is written next holds his values too. No answer = as this page knows it;
// what waits is looked at again before it is sent (oqPaper). An issued paper is not written to, also not with a value typed while it was being issued
const certShut=()=>Object.assign(new Error(OQ_ISSUED),{code:"issued",__op:"write"});
async function certNow(id){ const c=certs.find(x=>x.id===id); if(!c||c.status==="issued") throw certShut(); const d=await pdoc("certs",id).old(); if(d&&d.status==="issued") throw certShut(); return d?Object.assign(c,d):c; }
// One percentage or one term was typed. The whole list goes with it, but only what was typed belongs to the person: the rest stays as the server has it when the change is sent (oqData), which may be
// hours later. An amount and its currency belong together
async function certLines(c,pct){ const lines={pct:oqLines(c.pct,pct)}; c.pct=pct; await pdoc("certs",c.id).update({pct},{how:{lines}}); }
async function certSet(id,k,v){ const c=await certNow(id), d=Object.assign(certTerms(c,certBefore(c)),{[k]:v}), own=[["mos","mosCur"],["penalties","penCur"]].find(x=>x.includes(k))||[k]; Object.assign(c,d); await pdoc("certs",c.id).update(d,{how:{fill:Object.keys(d).filter(x=>!own.includes(x))}}); }
//@}
let busy=false, saving=false, svT=0; const kept=[], keptAt=()=>openPlace()+(P?"|"+cursNow().join():"");   // an amount typed before the project changed its currencies is no amount of the new ones
// a save is in flight from the first write of the running action (seen in wrapDb) until that action ends; the sign shows when that lasts
function saveMark(on){ if(on===saving) return; saving=on; clearTimeout(svT); const e=document.getElementById("svSign"); if(on) svT=setTimeout(()=>{ e.hidden=false; },400); else e.hidden=true; }
function stillBusy(){ document.querySelectorAll(".toast.still").forEach(x=>x.remove()); toast(T(saving?"Still saving - try again in a moment.":"Still working - try again in a moment.")); document.body.lastElementChild.classList.add("still"); }
async function guard(fn){ if(busy) return stillBusy(); busy=true; document.body.classList.add("busy"); try{ await fn(); }catch(e){ console.error(e); await saveFailed(e); } finally{ busy=false; saveMark(false); document.body.classList.remove("busy"); if(shareDirty){ shareDirty=false; scheduleShareSync(); } } }
// a change of the currencies that was stopped half-way (features21.js): one may look round in the project, but not work with amounts that are mixed
const CONV_ACTS=new Set(["home","openProject","tab","select","convFinish","scView","cashView","certSel","photo","nums","theme","account","terms","alerts","netInfo","calc","convert","whatsNew","reportProblem","myReports","siteModeOff","smRoom","wkTab","docFolder","rateView","teamView","payRetry","plOpen","plClose","plTab","plFitView","pl3dAll","pl3dFit"]),
  CONV_CHG=new Set(["boqScope","boqGroup","rateSearch","cmpA","cmpB","cashDir","cashMonth","wkAttDate","docQ","plWkSel"]), convHalf=()=>!!(P&&P.convJob&&!sharedMode&&!adminViewing&&(view==="project"||view==="sitemode"));
document.addEventListener("click",e=>{
  if(e.target.closest(".modal-ov")) return;
  const el=e.target.closest("[data-act]"); if(!el) return;
  const fn=ACT[el.dataset.act]; if(!fn) return;
  if(convHalf()&&!CONV_ACTS.has(el.dataset.act)){ toast(T(CONV_STOP),4000); return; }
  if(!canWrite && !RO_ACTS.has(el.dataset.act)){ toast("View only. Ask the owner for edit access."); return; }
  if(el.dataset.act==="deleteProject") e.stopPropagation();
  if(el.dataset.act==="openProject" && e.target.closest("[data-act='deleteProject']")) return;
  if(busy&&el.dataset.act==="netInfo") return void fn(el.dataset,el,e);   // what was not saved can be looked at while the app still works
  guard(()=>fn(el.dataset,el,e));
});
document.addEventListener("keydown",e=>{ if(e.key==="Enter" && e.target.classList && e.target.classList.contains("proj-card")) e.target.click(); });
document.addEventListener("change",e=>{
  if(e.target.closest(".modal-ov")) return;
  const el=e.target.closest("[data-chg]"); if(!el) return;
  const fn=CHG[el.dataset.chg]; if(!fn) return;
  if(convHalf()&&!CONV_CHG.has(el.dataset.chg)){ toast(T(CONV_STOP),4000); render(); return; }
  if(!canWrite && !RO_CHG.has(el.dataset.chg)){ render(); return; }
  if(busy){ kept.push(keptNote({fn,el,place:keptAt()})); return; }   // what is typed waits its turn (features31.js); what is tapped is refused in sight
  guard(()=>fn(el));
});

/* ============================================================
   SHARING — a project is private until its owner shares it.
   Sharing publishes a read-only copy at a secret path (sh/<key>/x/...).
   The copy can't be found by listing; only someone holding the link can
   open it, and it refreshes automatically when the owner edits the project.
   ============================================================ */
function newKey(){ const a=new Uint8Array(20); crypto.getRandomValues(a); const c="abcdefghijkmnpqrstuvwxyz23456789"; return Array.from(a,b=>c[b%c.length]).join(""); }
//@{full
function shareUrl(k){ return APP_URL+"#s-"+k; }
//@}
const CHUNK=500;
// What the view-only page shows of the project, and nothing else: whoever may read the copy could also read what is not on the page. No wages, no money received, no keys of the
// other links. SHARE_V: copies made before that are renewed when the project is opened
// baseCur: the currency of lines from the time before two currencies, which name none
const SHARE_V=2, SHARE_FIELDS=["name","client","location","currency","baseCur","curs","fx","contPct","ohPct","profitPct","wallHeightDefault","wallMeasure","wallThk","partyDouble","concMix","scope"];
const shareProject=p=>{ const o={}; SHARE_FIELDS.forEach(k=>{ if(p[k]!==undefined) o[k]=p[k]; }); return o; };
/* A copy goes to a link only while the project has that link: another device may have closed or renewed it since this page was opened, and writing would open it again while nobody sees that it is open.
   p, root = the project of the copy; the page may have left it meanwhile. No answer: the copy waits with the other changes, and the list looks before it sends it (link in oq_core.js).
   Deleted, or moved to its team elsewhere (teamref): this page is out of date and writes no copies, but the links are not closed */
const LINK_WITH={shareKey:["shareChunks","sharedAt"],siteKey:["siteChunks","siteOld"],clientKey:[]};
async function linkNow(p,root,k){ let d=null;
  for(let n=0;n<2;n++){ let s=null; try{ s=await db.doc(root).get(); }catch(e){ if(!readErr(e)) throw e; } if(!s||s.kept||s.queueOnly) return !!p[k];
    d=s.exists?s.data():null; if(!d||d.kind==="teamref") return false; if((d[k]||null)===(p[k]||null)) return !!p[k]; }   // another key: asked a second time, for the first answer may be older than what this page has just saved
  [k].concat(LINK_WITH[k]).forEach(f=>{ p[f]=d[f]===undefined?null:d[f]; }); return !!p[k]; }
// All records of a copy, its door (meta) last; returns the key. The link may be closed or renewed while the copy is on its way, here (linkShut = the links closed on this page) or elsewhere, so the
// project is asked once more before the door. Closed: nothing more is written, and what was written goes again. Only moved: the link still works, so what was written stays, and the rest is not written
const linkShut=new Set();
async function linkCopy(p,root,k,recs){ if(!await linkNow(p,root,k)) return null; const key=p[k], base=(k==="siteKey"?"w/":"sh/")+key+"/x/", put=[], shut=()=>p[k]!==key||linkShut.has(key);
  for(const [rec,d] of recs){ const on=rec!=="meta"||!put.length||await linkNow(p,root,k); if(shut()) for(const r of put) await db.doc(base+r).delete(); if(shut()||!on) return null;
    await db.doc(base+rec).set(d,{how:{link:[root,k]}}); put.push(rec); } return key; }
async function publishShare(){
  if(!P||!P.shareKey||sharedMode||P.convJob) return;
  const p=P, root=projRoot, pd=projDoc(), rooms_=rooms, items_=items, floors_=floors, units_=units, cons=consOverride;   // the project may be left, and another one opened, while this is being sent
  const proj=shareProject(p), recs=[], rc=Math.max(1,Math.ceil(rooms_.length/CHUNK)), ic=Math.max(1,Math.ceil(items_.length/CHUNK));
  for(let i=0;i<rc;i++) recs.push(["r"+i,{list:rooms_.slice(i*CHUNK,(i+1)*CHUNK)}]);
  for(let i=0;i<ic;i++) recs.push(["i"+i,{list:items_.slice(i*CHUNK,(i+1)*CHUNK)}]);
  const key=await linkCopy(p,root,"shareKey",recs.concat([["meta",{kind:"share",v:1,project:proj,floors:floors_,units:units_,cons,rc,ic,updatedAt:Date.now()}]])); if(!key) return; const base="sh/"+key+"/x/";
  const old=p.shareChunks||{rc:0,ic:0,v:0};
  for(let i=rc;i<old.rc;i++) await db.doc(base+"r"+i).delete().catch(()=>{});
  for(let i=ic;i<old.ic;i++) await db.doc(base+"i"+i).delete().catch(()=>{});
  if(old.rc!==rc||old.ic!==ic||old.v!==SHARE_V){ p.shareChunks={rc,ic,v:SHARE_V}; await pd.update({shareChunks:p.shareChunks}); }
}
/* Copies that are sent a little later, so that several changes go out once: the view-only link, the phones of the site, the client's page, the figures on Home.
   All of them read the open project. Whoever leaves it, or puts the page away, sends them first: else the others keep the old state until somebody changes something again. */
const LATER=new Map();
function sendLater(k,ms,fn){ const o=LATER.get(k), w={fn}; if(o) clearTimeout(o.t); w.t=setTimeout(()=>{ if(LATER.get(k)===w) LATER.delete(k); fn().catch(e=>console.warn(k+" sync",e)); },ms); LATER.set(k,w); }
async function sendWaiting(){ if(!LATER.size) return;
  const go=k=>{ const w=LATER.get(k); if(!w) return null; clearTimeout(w.t); LATER.delete(k); return w.fn().catch(e=>console.warn(k+" sync",e)); };
  const all=(async()=>{ await go("sum"); go("share"); go("site"); await go("client"); })();   // the two large ones hold all they need and go on alone; the figures may ask for the others, so they come first
  await Promise.race([all,new Promise(r=>setTimeout(r,5000))]); }   // a slow line does not hold the person back
document.addEventListener("visibilitychange",()=>{ if(document.hidden) sendWaiting(); });
//@{full
function scheduleShareSync(){ if(!P||!P.shareKey||sharedMode) return; sendLater("share",2500,publishShare); }
//@}
//@{boq
function scheduleShareSync(){ if(!P||!P.shareKey||sharedMode||adminViewing) return; sendLater("share",2500,publishShare); }
//@}
async function deleteShare(key, chunks){
  const base="sh/"+key+"/x/"; const c=chunks||{rc:1,ic:1};
  await db.doc(base+"meta").delete().catch(()=>{});
  for(let i=0;i<Math.max(1,c.rc);i++) await db.doc(base+"r"+i).delete().catch(()=>{});
  for(let i=0;i<Math.max(1,c.ic);i++) await db.doc(base+"i"+i).delete().catch(()=>{});
}
//@{full
async function shareDialog(){
  const body="<div class='share-sec'><h4>View-only link</h4>"+(P.shareKey?
      "<p class='hint'>Opens <b>"+h(P.name)+"</b> view-only. Shared "+h(fmtDate(P.sharedAt))+"; your changes reach it within seconds.</p><div class='copy-row'><input id='shareUrl' readonly value='"+h(shareUrl(P.shareKey))+"'><button class='btn' id='copyBtn'>Copy</button></div><button class='btn small danger-ghost' id='stopShare'>Stop sharing</button>"
     :"<p class='hint'>Anyone you send it to sees this project only: rooms, bill and purchase list. They can't edit, copy or download it, or see your other projects or rates.</p><button class='btn small' id='mkShare'>Create view-only link</button>")+"<p class='hint'>"+h(T("They also see your costs, overheads and profit. To show your client the work, use the Client portal."))+"</p></div>"+teamSection();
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
    const k=P.shareKey; linkShut.add(k); await deleteShare(k,P.shareChunks); P.shareKey=null; P.shareChunks=null;
    await projDoc().update({shareKey:null,shareChunks:null}); await db.doc("sh/"+k+"/x/meta").delete(); render(); toast("Sharing stopped"); }); };   // the second time for a record of the copy that was on its way
  if($("#teamMake")) $("#teamMake").onclick=()=>{ m.close(); guard(async()=>{ await makeTeam(); render(); shareDialog(); }); };
  if($("#teamReset")) $("#teamReset").onclick=()=>{ m.close(); guard(async()=>{ await resetTeam(); render(); shareDialog(); }); };
}
//@}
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
//@{full
function teamHash(){ const m=(location.hash||"").match(/^#t-([a-z0-9]{12,40})$/); return m?m[1]:null; }
//@}
//@{full
window.addEventListener("hashchange",()=>{ if(!uid || needsSignup()) return; const k=hashKey(); if(k && (!sharedMode||sharedMode.key!==k)) guard(()=>openShared(k)); const t=teamHash(); if(t && baseCanWrite) guard(()=>joinTeam(t)); });
//@}
//@{boq
window.addEventListener("hashchange",()=>{ if(!uid || needsSignup()) return; const k=hashKey(); if(k && (!sharedMode||sharedMode.key!==k)) guard(()=>openShared(k)); });
//@}

/* move data saved by earlier versions into the user's space u/<id>/..., once */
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

/* ============================================================
   BOOT
   ============================================================ */
async function boot(){
  applyTheme(); startTranslator(); initShield();
  const tsw=document.getElementById("themeSw"); if(tsw){ tsw.addEventListener("click",e=>{ const b=e.target.closest("[data-theme-v]"); if(b&&b.dataset.themeV!==THEME) setThemeAnimated(b.dataset.themeV,b); });
    tsw.addEventListener("keydown",e=>{ const order=["light","system","dark"]; const i=order.indexOf(THEME); let n=-1; if(e.key==="ArrowRight") n=(i+1)%3; else if(e.key==="ArrowLeft") n=(i+2)%3; if(n<0) return; e.preventDefault(); const b=tsw.querySelector("[data-theme-v="+order[n]+"]"); setThemeAnimated(order[n],b); b.focus(); }); applyTheme(); }
  const ls=document.getElementById("langSel"); if(ls){ ls.value=LANG; ls.addEventListener("change",()=>{ setLang(ls.value); applyTheme(); }); }
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> Loading your projects…</div>";
  const ok=await initCaps();
  if(!ok || !uid){ document.getElementById("main").innerHTML="<div class='empty-card'><h3>Sign in to use B.A.B.Y Engineering</h3><p>B.A.B.Y Engineering needs a Claude account. You can create one with Google. Then open this page again from its link.</p>"+
    "<ol class='signin-steps'><li>Press <b>Sign in to Claude</b> and choose <b>Continue with Google</b>.</li><li>Come back to this page and reload it.</li></ol>"+
    "<a class='btn big' href='https://claude.ai/login' target='_blank' rel='noopener'>Sign in to Claude</a>"+
//@{full
    "<p class='hint'>Link: <span class='num'>"+h(APP_URL)+"</span></p></div>"; return; }
//@}
//@{boq
    "</div>"; return; }
//@}
  await loadProfile(); updateWatermark();
  if(!baseCanWrite){
    // view-only access to the app: can only open projects shared with them
    const k=hashKey(); if(k){ await guard(()=>openShared(k)); return; }
    document.getElementById("main").innerHTML="<div class='empty-card'><h3>Your access is view-only</h3><p>Ask the owner of B.A.B.Y Engineering for Contributor access to create your account. Projects shared with you open from their link.</p></div>"; return;
  }
  if(needsSignup()){ afterSignup=()=>{ document.body.classList.remove("gate"); updateWatermark(); continueBoot(); }; document.body.classList.add("gate"); renderSignup(); return; }
  continueBoot();
}
async function continueBoot(){
  if(!isOwnerUser && await checkSuspended()){ document.getElementById("tbActions").innerHTML=""; document.getElementById("main").innerHTML="<div class='empty-card'><h3>Your account is suspended</h3><p>Contact the owner of B.A.B.Y Engineering to have it reactivated.</p></div>"; return; }
  loadTemplates();
  try{ await db.doc("u/"+uid).update({lastSeenAt:Date.now(),lang:LANG}); }catch(e){}
  const k=hashKey(); if(k){ await guard(()=>openShared(k)); return; }
  try{ await migrateLegacy(); }catch(e){ console.error(e); }
//@{full
  const t=teamHash(); if(t){ await guard(()=>joinTeam(t)); return; }
//@}
  try{ await loadProjects(); await loadCons(); }catch(e){ console.error(e); }
  view="dashboard"; render();
}
boot();
