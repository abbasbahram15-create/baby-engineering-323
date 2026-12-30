/* ============================================================
   v3.2 — WALLS LEAD (like Revit). An apartment's plan (and a floor's own plan when the floor has no apartments) is a
   set of walls saved on its record: plan.wl (walls {id,a,b,t}), plan.op (doors and windows on walls). Each room keeps a
   room point (room.plan.pt); its outline is the space the walls close around that point. A 3.1 plan turns into walls
   the first time Edit is pressed (walls_core.js wcFromRooms: no room changes size). Room records keep polygon, area,
   perimeter and sizes up to date, so the bill and older app versions keep working.
   ============================================================ */
function wlEligible(scope){ return scope.kind==="unit"||scope.kind==="floor"; }
function wlHas(scope){ const d=plDoc(scope); return !!(d&&d.plan&&Array.isArray(d.plan.wl)); }
function wlRoomsOf(scope){ return scope.kind==="unit"?rooms.filter(r=>r.unitId===scope.id):rooms.filter(r=>r.floorId===scope.id&&!r.unitId); }
function wlOf(scope){ const d=plDoc(scope), p=(d&&d.plan)||{};
  const W={walls:(p.wl||[]).map(w=>Object.assign({},w,{a:w.a.slice(),b:w.b.slice()})),openings:(p.op||[]).map(o=>Object.assign({},o)),
    rooms:wlRoomsOf(scope).map(r=>({id:r.id,pt:r.plan&&r.plan.pt,group:scope.kind==="unit"?scope.id:null}))};
  if(scope.kind==="floor"&&d){ const c=wlCtx(d,W.walls); W.walls=W.walls.concat(c.walls); W.rooms=W.rooms.concat(c.rooms); W.openings=W.openings.concat(c.openings); }
  return W; }
// a wall, room or opening of an apartment copy shown on a floor (read-only there: edited in the apartment's own plan)
const wlIsCtx=x=>!!(x&&(x.g||String(x.id).indexOf("#")>=0));
const wlP2=p=>[pcR2(p[0]),pcR2(p[1])];
function wlCtx(f,own){ const walls=[], rooms=[], openings=[], at=plPlaces(f,own.length?pcBBox([].concat(...own.map(w=>[w.a,w.b]))).x1:null);
  units.filter(u=>u.floorId===f.id).forEach(u=>{ const pl0=at.get(u.id+"#0"); if(!pl0) return; const L=pl0.L, sc={kind:"unit",id:u.id}, U2=wlHas(sc)?wlOf(sc):null;
    for(let k=0;k<rep(u);k++){ const g=u.id+"#"+k, inst=at.get(g).inst;
      const Tp=q=>wlP2(plBlockPoint([q[0]-L.origin[0],q[1]-L.origin[1]],L.w,L.h,inst));
      if(U2){ U2.walls.forEach(w=>walls.push(Object.assign({},w,{id:g+":"+w.id,a:Tp(w.a),b:Tp(w.b),g,src:w.id})));
        U2.openings.forEach(o=>openings.push(Object.assign({},o,{id:g+":"+o.id,wall:g+":"+o.wall,g})));
        U2.rooms.forEach(r=>rooms.push({id:r.id+"@"+g,roomId:r.id,pt:Array.isArray(r.pt)?Tp(r.pt):null,group:g,unitId:u.id,inst:k,ctx:true})); }
      else L.rooms.forEach(o=>rooms.push({id:o.r.id+"@"+g,roomId:o.r.id,pt:null,outline:o.outline.map(q=>plBlockPoint(q,L.w,L.h,inst)),group:g,unitId:u.id,inst:k,ctx:true})); } });
  return {walls,rooms,openings}; }
// each room: its outline from the walls (enclosed), or not enclosed (then it keeps its last outline)
// two rooms in one space (shared: the wall between them is missing) are not measured: each keeps its own outline and size
function wlRoomResults(scope,data){ data=data||wlOf(scope); const faces=wcFaces(data.walls), res={}, n=new Map(), at=data.rooms.map(r=>{ const f=Array.isArray(r.pt)?wcRoomAt(data.walls,r.pt,faces):null; if(f) n.set(f,(n.get(f)||0)+1); return f; });
  data.rooms.forEach((r,i)=>{ const f=at[i]; res[r.id]=f&&n.get(f)>1&&!r.ctx?{enclosed:false,shared:true}:f?{outline:f.poly,area:f.area,perim:f.perim,edges:f.edges,enclosed:true}:{enclosed:false}; });
  return res; }
const wlLastOutline=r=>Array.isArray(r.polygon)&&r.polygon.length>=3&&r.plan?pcOutline(r,r.plan):r.plan?pcOutline(r,r.plan):null;

// the rest of the app (3D, bill, legend) reads a walled plan as rooms with their outlines from the walls
{ const _pi=plItems; plItems=function(scope){ if(!wlHas(scope)) return _pi(scope);
    const data=wlOf(scope), res=wlRoomResults(scope,data), items=[];
    data.rooms.forEach(rr=>{ const r=R(rr.roomId||rr.id), x=res[rr.id]; if(!r) return; const outline=x.enclosed?x.outline:(rr.outline||(rr.ctx?null:wlLastOutline(r))); if(!outline) return;
      if(rr.ctx) items.push({id:rr.id,roomId:r.id,groupId:rr.group,unitId:rr.unitId,inst:rr.inst,outline,auto:false,walled:true,open:!x.enclosed&&!rr.outline,ctx:true});
      else items.push({id:r.id,roomId:r.id,groupId:scope.kind==="unit"?scope.id:null,outline,auto:false,walled:true,open:!x.enclosed}); });
    return {items,walled:true,wl:data,res}; }; }
// an apartment drawn on its floor: its walled rooms, laid out from the lowest corner of the rooms (as 3.1 did)
{ const _ul=plUnitLayout; plUnitLayout=function(u){ const sc={kind:"unit",id:u.id}; if(!u||!wlHas(sc)) return _ul(u);
    const its=plItems(sc).items; if(!its.length) return {rooms:[],w:0,h:0,origin:[0,0]};
    const bb=pcBBox([].concat(...its.map(i=>i.outline)));
    return {rooms:its.map(i=>({r:R(i.roomId),place:Object.assign({rot:0},R(i.roomId).plan||{}),auto:false,outline:i.outline.map(p=>[p[0]-bb.x0,p[1]-bb.y0])})),w:bb.x1-bb.x0,h:bb.y1-bb.y0,origin:[bb.x0,bb.y0],walled:true}; }; }

// a 3.1 plan worked out as walls, nothing saved yet (an apartment's rooms, or a floor's own rooms)
function wlTry(scope){ const its=plItems(scope).items.filter(it=>scope.kind==="unit"||!it.groupId); if(!its.length) return null;
  return Object.assign({its},wcFromRooms(its.map(it=>({id:it.roomId,outline:it.outline,openings:(R(it.roomId)||{}).openings||[]})),{thk:{outside:plThk().outside},maxGap:0.40})); }
// once: a 3.1 plan becomes walls (rooms keep their sizes; each gets a room point); a room that would change its size: nothing is saved
async function wlConvert(scope){
  const res=wlTry(scope); if(!res||res.bad.length) return false;
  const d=plDoc(scope); if(!d) return false; const plan=Object.assign({},d.plan||{},{wl:res.walls,op:res.openings,v:32});
  d.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",d.id).update({plan});
  for(const it of res.its){ const r=R(it.roomId); if(!r) continue; const b=pcBBox(it.outline);
    await updateRoom(r.id,{plan:Object.assign({},r.plan||{},{x:pcR2(b.x0),y:pcR2(b.y0),rot:(r.plan&&r.plan.rot)||0,pt:res.pts[it.roomId]})}); }
  return true;
}
// room names for a message (the first eight)
const wlNames=ids=>{ const a=ids.map(id=>R(id)).filter(Boolean).map(r=>T(r.name)); return a.slice(0,8).join(", ")+(a.length>8?" …":""); };
let wlShared="";
// save walls and doors/windows; rooms whose outline changed get their polygon, area, perimeter and sizes from the walls
async function wlWrite(scope,walls,openings,before){
  if(!plCanEdit()) return;
  const d=plDoc(scope); if(!d) return; before=before||wlRoomResults(scope);
  const strip=x=>{ const o=Object.assign({},x); delete o.g; delete o.src; return o; };
  const plan=Object.assign({},d.plan||{},{wl:walls.filter(w=>!wlIsCtx(w)).map(strip),op:(openings||((d.plan&&d.plan.op)||[])).filter(o=>!wlIsCtx(o)).map(strip),v:32}); d.plan=plan;
  await pdoc(scope.kind==="unit"?"units":"floors",d.id).update({plan});
  const after=wlRoomResults(scope), sh=Object.keys(after).filter(id=>after[id].shared);
  if(sh.length&&sh.join()!==wlShared) wlSay.push(T("These rooms are in one space on the plan, so their sizes were not changed: {0}. Put a wall between them or join them.").replace("{0}",()=>wlNames(sh)));   // once, not at every change
  wlShared=sh.join();
  for(const id of Object.keys(after)){ const a=after[id], b=before[id]; if(!a.enclosed) continue;
    if(b&&b.enclosed&&Math.abs(a.area-b.area)<1e-7&&Math.abs(a.perim-b.perim)<1e-7&&JSON.stringify(a.outline)===JSON.stringify(b.outline)) continue;
    const r=R(id); if(!r) continue; const bb=pcBBox(a.outline), poly=a.outline.map(p=>[pcR2(p[0]),pcR2(p[1])]);
    await updateRoom(id,{polygon:poly,shape:"polygon",floorAreaM2:Math.round(a.area*1e4)/1e4,wallPerimeterM:Math.round(a.perim*1e4)/1e4,
      lengthM:Math.round((bb.x1-bb.x0)*1e4)/1e4,widthM:Math.round((bb.y1-bb.y0)*1e4)/1e4,plan:Object.assign({},r.plan||{},{x:pcR2(bb.x0),y:pcR2(bb.y0),rot:0})}); }
//@{full
  try{ await refreshTotals(); }catch(e){} if(typeof plSiteSoon==="function") plSiteSoon();
//@}
//@{boq
  try{ await refreshTotals(); }catch(e){}
//@}
}
// pressing Edit converts whatever is not walls yet: the plan itself and, on a floor, each apartment on it
const wlLate=scope=>(scope.kind==="floor"?units.filter(u=>u.floorId===scope.id).map(u=>({kind:"unit",id:u.id})):[]).concat([{kind:scope.kind,id:scope.id}]).filter(sc=>!wlHas(sc));
{ const _pe=ACT.plEdit; ACT.plEdit=async d=>{ if(!plEdit&&plCanEdit()){ const sc=planScope(); if(wlEligible(sc)&&wlLate(sc).length) await wlConvert(sc); } return _pe(d); }; }

// the drawing of a walled plan: rooms from the walls, the walls themselves (joined), names and areas
function wlWallPoly(w){ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1])||1, n=[-d[1]/L*w.t/2,d[0]/L*w.t/2];
  return [[w.a[0]+n[0],w.a[1]+n[1]],[w.b[0]+n[0],w.b[1]+n[1]],[w.b[0]-n[0],w.b[1]-n[1]],[w.a[0]-n[0],w.a[1]-n[1]]]; }
function wlSvg(scope,data){
  const W=data.wl||wlOf(scope), items=data.items, walls=W.walls.filter(w=>!w.c);
  const pts=[].concat(...walls.map(wlWallPoly),...items.map(i=>i.outline)); if(!pts.length) pts.push([0,0],[4,4]);
  const bb=pcBBox(pts), m=plEdit?1.8:1, span=Math.max(bb.x1-bb.x0,bb.y1-bb.y0,4), fs=Math.max(0.18,Math.min(0.6,span/45));
  const vw=bb.x1-bb.x0+2*m, vh=bb.y1-bb.y0+2*m, fit=[bb.x0-m,-(bb.y1+m),vw,vh], vb=plVB[plKey(scope)]||fit; plFit[plKey(scope)]=fit;
  let s="<svg class='pl-svg walled"+(plEdit?" editing":"")+"' xmlns='http://www.w3.org/2000/svg' style='aspect-ratio:"+plF(vw)+" / "+plF(vh)+"' viewBox='"+vb.map(plF).join(" ")+"' role='img' aria-label='"+h(T("Plan"))+"' data-key='"+h(plKey(scope))+"'>";
  items.forEach(it=>{ const r=R(it.roomId); const on=scope.hl&&scope.hl===it.roomId?" on":"", picked=plSel&&plSel.kind==="room"&&plSel.id===it.roomId?" picked":"";
    s+="<polygon class='pl-room"+on+picked+(it.open?" open":"")+"' data-room='"+h(it.roomId)+"' data-item='"+h(it.id)+"' data-s='"+h(it.id)+"'"+(it.ctx?" data-g='"+h(it.groupId)+"'":"")+" style='--hue:"+plHue(it.groupId)+"' points='"+it.outline.map(p=>plF(p[0])+","+plF(-p[1])).join(" ")+"'><title>"+h(r?r.name:"")+"</title></polygon>"; });
  const kinds=wcKinds(W.walls,W.rooms), pairs=scope.kind==="floor"?wlPairs(scope,W):[], inPair=new Map(); pairs.forEach(pr=>{ inPair.set(pr.a,pr); inPair.set(pr.b,pr); });
  const wp=wcWallPolys(W.walls);   // joined like Revit: corners closed, a T stops at the face it meets
  walls.forEach(w=>{ const pr=inPair.get(w.id), k=pr?"party":(kinds.get(w.id)||"outside"), picked=plSel&&plSel.kind==="wl"&&plSel.id===w.id;
    s+="<polygon class='pl-wall wl-wall "+k+(pr&&pr.double?" dbl":"")+"' data-wall='"+h(w.id)+"'"+(w.g?" data-g='"+h(w.g)+"'":"")+(picked?" data-picked='1'":"")+" points='"+(wp.get(w.id)||wlWallPoly(w)).map(p=>plF(p[0])+","+plF(-p[1])).join(" ")+"'/>"; });
  W.walls.forEach(w=>{ if(w.sep) s+="<line class='wl-sep' data-wall='"+h(w.id)+"' x1='"+plF(w.a[0])+"' y1='"+plF(-w.a[1])+"' x2='"+plF(w.b[0])+"' y2='"+plF(-w.b[1])+"'/>"; });   // room separation lines (Revit)
  items.forEach(it=>{ const r=R(it.roomId); if(!r) return; const b=pcBBox(it.outline), cx=(b.x0+b.x1)/2, cy=-(b.y0+b.y1)/2, nm=T(r.name);
    const area=r.floorAreaM2!=null?num(r.floorAreaM2):(data.res&&data.res[it.roomId]&&data.res[it.roomId].area)||0;   // the room's own area: the number the bill uses (saved from the walls at every change)
    const f=Math.min(fs,(b.x1-b.x0)*0.9/(0.56*Math.max(4,nm.length)),(b.y1-b.y0)/3);
    s+="<text class='pl-lbl' x='"+plF(cx)+"' y='"+plF(cy-f*0.15)+"' font-size='"+plF(f)+"'>"+h(nm)+"</text><text class='pl-ar' data-room='"+h(it.roomId)+"' x='"+plF(cx)+"' y='"+plF(cy+f*1.05)+"' font-size='"+plF(f*0.8)+"'>"+fmt(area,1)+" m²"+(it.open?" ⚠":"")+"</text>"; });
  if(typeof wlOverlay==="function") s+=wlOverlay(scope,data,fs);
  return s+"</svg>";
}
{ const _ps=plSvg; plSvg=function(scope,data){ return data&&data.walled?wlSvg(scope,data):_ps(scope,data); }; }

/* ---------- v3.2 Task 4: editing like Revit ----------
   drag a wall: rooms on both sides resize, joined walls stretch · drag a room: it is picked up with its walls and docks
   where it is dropped · tools: Wall (click, click… double-click ends), Split, Room (click in a closed space), Dimension ·
   Delete a wall (two rooms in one space → asks to join them) · Thickness · temporary dimensions (click to type) */
let wlTool=null, wlDraw=null, wlDimA=null, wlDims=[], wlHover=null, wlLastClick=null;
const wlR5=v=>pcR2(Math.round(v/0.05)*0.05);
const wlRight=w=>{ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1])||1; return [d[1]/L,-d[0]/L]; };
// what a save has to tell: gathered while it runs, shown as one message (two at a time would lie on top of each other)
let wlSay=[];
const wlN=(n,one,many)=>T(n===1?one:many).replace("{0}",T(fmt(n,0)));
// the doors and windows keep their place on the plan (trip: {ids,by}, those of a room picked up go with it); one no wall holds any more goes, and the app says so
async function wlSaveWalls(scope,walls,openings,before,trip){ const W=wlOf(scope), c=wcCarryOpenings(W.walls,walls,openings||W.openings,trip); if(plCanEdit()&&c.lost.length) wlSay.push(wlN(c.lost.length,"1 door or window no longer sat on a wall and was removed. Use Undo to bring it back.","{0} doors or windows no longer sat on a wall and were removed. Use Undo to bring them back."));
  await wlWrite(scope,walls,c.openings,before); }
async function wlMoveWall(scope,id,d){ const W=wlOf(scope), before=wlRoomResults(scope,W); await wlSaveWalls(scope,wcMoveWall(W.walls,id,d),W.openings,before); }
async function wlMoveRoom(scope,roomId,delta){ const r=R(roomId); if(!r||!r.plan||!r.plan.pt) return; const W=wlOf(scope), before=wlRoomResults(scope,W);
  const res=wcMoveRoom(W.walls,r.plan.pt,delta,{snap:0.3}); if(!res.moved) return;
  // put down on another room, a wall may run through the middle of either: a room that was closed would be open and its doors and windows out of the bill. Then nothing is moved
  const then=wlRoomResults(scope,Object.assign({},W,{walls:res.walls.filter(w=>!wlIsCtx(w)).concat(W.walls.filter(wlIsCtx)),rooms:W.rooms.map(x=>x.id===roomId?Object.assign({},x,{pt:res.pt}):x)}));
  if(W.rooms.some(x=>before[x.id].enclosed&&!then[x.id].enclosed&&!then[x.id].shared)){ toast(T("The room was not moved: there, the walls would no longer close every room. Put it down beside the other rooms."),6000); return; }
  // its own doors and windows travel with it: those the rooms' lists give it on the walls that move (not the stored owner: empty after an import, the first apartment's room in a copy)
  const home=Object.assign({},W,{openings:wcCarryOpenings(W.walls,W.walls,W.openings).openings}), on=wlOpEdge(home,wcFaces(W.walls)), sp=wcRoomAt(W.walls,r.plan.pt).poly, mine=new Set(W.rooms.filter(x=>Array.isArray(x.pt)&&wcPointIn(x.pt,sp)).map(x=>x.id));
  const ids=new Set(home.openings.filter(o=>mine.has(wlOwnerOf(o,on[o.id]))).map(o=>o.id));
  r.plan=Object.assign({},r.plan,{pt:res.pt}); await updateRoom(roomId,{plan:r.plan}); await wlSaveWalls(scope,res.walls,W.openings,before,{ids,by:res.delta}); }
async function wlAddWall(scope,a,b){ const W=wlOf(scope), before=wlRoomResults(scope,W), t=plThk().inside;
  if(Math.hypot(b[0]-a[0],b[1]-a[1])<0.05) return; await wlSaveWalls(scope,wcAdd(W.walls,a,b,t),W.openings,before); }
// the wall under a point (its thickness, or 0.15 m around a thin one)
function wlWallAt(walls,p){ let best=null; walls.forEach(w=>{ if(w.c) return; const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1]); if(L<1e-6) return; const u=[d[0]/L,d[1]/L], v=[p[0]-w.a[0],p[1]-w.a[1]], s=v[0]*u[0]+v[1]*u[1], off=Math.abs(v[0]*u[1]-v[1]*u[0]);
  if(s<0||s>L||off>Math.max(w.t/2,0.15)) return; if(!best||off<best.off) best={w,s,off}; }); return best; }
async function wlSplitAt(scope,p){ const W=wlOf(scope), hit=wlWallAt(W.walls,p); if(!hit) return; const at=wlR5(hit.s);
  if(wcOpeningAt(W.openings,hit.w.id,at)){ toast(T("A door or window is in the way. Cut the wall beside it."),4000); return; }
  const before=wlRoomResults(scope,W); await wlSaveWalls(scope,wcSplit(W.walls,hit.w.id,at),W.openings,before); }
async function wlMakeRoom(scope,p){ const W=wlOf(scope), f=wcRoomAt(W.walls,p); if(!f){ toast(T("The space isn't closed — draw walls around it first.")); return; }
  if(W.rooms.some(r=>Array.isArray(r.pt)&&wcPointIn(r.pt,f.poly))){ toast(T("There is already a room here.")); return; }
  wlNewPt=p; wlTool=null; await plMakeRoom(scope,f.poly); }   // the Room tool ends after one room, as 3.1's hall tool did
let wlNewPt=null;
// a room made from the plan gets its room point (where it was clicked)
{ const _cr=createRoom; createRoom=async function(data){ if(wlNewPt&&data&&data.source==="plan"){ data.plan=Object.assign({},data.plan||{},{pt:wlNewPt}); wlNewPt=null; } return _cr(data); }; }
async function wlDelete(scope,id){ const W=wlOf(scope), before=wlRoomResults(scope,W), walls=wcDelete(W.walls,id), faces=wcFaces(walls);
  // rooms that now share one space
  const at=W.rooms.filter(r=>Array.isArray(r.pt)).map(r=>({r,f:wcRoomAt(walls,r.pt,faces)})), groups=new Map();
  at.forEach(x=>{ if(!x.f) return; const k=faces.indexOf(x.f); if(!groups.has(k)) groups.set(k,[]); groups.get(k).push(x.r.id); });
  const pairs=[...groups.values()].filter(g=>g.length>1);
  if(pairs.length){ const ids=pairs[0].map(id=>R(id)).filter(Boolean).sort((a,b)=>num(a.createdAt)-num(b.createdAt));
    const ok=await confirmBox(T("Join the rooms?"),T("Without this wall these rooms are one space. Join them into one room? Their items go under the first room.")+"<br><b>"+ids.map(r=>h(r.name)).join(" + ")+"</b>",T("Join"));
    if(!ok) return; const keep=ids[0];
    for(const r of ids.slice(1)){ for(const li of items.filter(x=>x.roomId===r.id)){ li.roomId=keep.id; await pdoc("lineItems",li.id).update({roomId:keep.id}); } await deleteRoom(r.id,true); } }
  await wlSaveWalls(scope,walls,W.openings,before); plSel=null; }
async function wlSetThk(scope,id){ const W=wlOf(scope), w=W.walls.find(x=>x.id===id); if(!w) return; const v=await plAskNumber(T("Thickness (m)"),w.t); if(v===null||!(v>0&&v<2)) return;
  const before=wlRoomResults(scope,W); w.t=pcR2(v); await wlSaveWalls(scope,W.walls,W.openings,before); }
async function wlPickDim(scope,id){ if(!wlDimA){ wlDimA=id; render(); return; } if(wlDimA===id) return; const a=wlDimA; wlDimA=null; wlTool=null;
  const d=plDoc(scope); const plan=Object.assign({},d.plan||{}); plan.dims=(plan.dims||[]).concat([{a,b:id,wl:1}]); d.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",d.id).update({plan}); render(); }

// pointer hooks called by plBind on walled plans in Edit (return a drag, or null to pan)
function wlDown(e,t,p,svg){
  if(wlTool) return {wl:wlTool,start:p,end:p,target:t};
  if(t.classList&&t.classList.contains("wl-wall")) return {wl:"movewall",id:t.dataset.wall,start:p,el:t,d:0};
  if(t.classList&&t.classList.contains("pl-room")) return {wl:"moveroom",id:t.dataset.room,start:p,els:[...svg.querySelectorAll("[data-room='"+CSS.escape(t.dataset.room)+"']")],dx:0,dy:0};
  return null; }
function wlMove(d,p){ const scope=planScope();
  if(d.wl==="movewall"){ const w=wlOf(scope).walls.find(x=>x.id===d.id); if(!w) return; const n=wlRight(w); d.n=n; d.d=(p[0]-d.start[0])*n[0]+(p[1]-d.start[1])*n[1]; d.el.setAttribute("transform","translate("+plF(n[0]*d.d)+" "+plF(-n[1]*d.d)+")"); return; }
  if(d.wl==="moveroom"){ d.dx=p[0]-d.start[0]; d.dy=p[1]-d.start[1]; d.els.forEach(el=>el.setAttribute("transform","translate("+plF(d.dx)+" "+plF(-d.dy)+")")); return; }
  d.end=p; }
function wlUp(d,e){ const scope=planScope(), W=wlOf(scope);
  if(d.wl==="movewall"){ if(Math.abs(d.d)<0.03){ d.el.removeAttribute("transform"); plSel={kind:"wl",id:d.id}; render(); return; }
    guard(async()=>{ await wlMoveWall(scope,d.id,wlR5(d.d)); plSel={kind:"wl",id:d.id}; render(); }); return; }
  if(d.wl==="moveroom"){ if(Math.hypot(d.dx,d.dy)<0.03){ d.els.forEach(el=>el.removeAttribute("transform")); plSel={kind:"room",id:d.id}; render(); return; }
    guard(async()=>{ await wlMoveRoom(scope,d.id,[wlR5(d.dx),wlR5(d.dy)]); plSel={kind:"room",id:d.id}; render(); }); return; }
  if(d.wl==="wall"){ const now=(e&&e.timeStamp)||performance.now(), sx=e&&e.clientX||0, sy=e&&e.clientY||0;   // when the click happened, not when it was handled
    // the second click of a double-click finishes the line (the plan may have been redrawn in between, so it must not add a wall)
    if(wlDraw&&wlLastClick&&now-wlLastClick.t<500&&Math.hypot(sx-wlLastClick.x,sy-wlLastClick.y)<8){ wlLastClick=null; wlDraw=null; render(); return; }
    if(wlDraw&&busy) return stillBusy();   // the line stays where it is
    wlLastClick={t:now,x:sx,y:sy}; const q=wcSnap(W.walls,d.end,{from:wlDraw}).p;
    if(!wlDraw){ wlDraw=q; render(); return; } const a=wlDraw; wlDraw=q; guard(async()=>{ await wlAddWall(scope,a,q); render(); }); return; }
  if(d.wl==="split"){ guard(async()=>{ await wlSplitAt(scope,d.end); render(); }); return; }
  if(d.wl==="room"){ if(busy) return stillBusy(); wlMakeRoom(scope,d.end); return; }
  if(d.wl==="dim"){ const hit=wlWallAt(W.walls,d.end); if(hit) guard(async()=>{ await wlPickDim(scope,hit.w.id); }); return; } }
// double-click ends a chain of walls; Esc too
document.addEventListener("dblclick",e=>{ if(wlTool==="wall"&&e.target.closest&&e.target.closest("svg.pl-svg.walled")){ wlDraw=null; render(); } });
document.addEventListener("keydown",e=>{ if(e.key!=="Escape"||!document.querySelector("svg.pl-svg.walled.editing")||document.querySelector(".modal")) return;
  if(wlDraw) wlDraw=null; else if(wlTool) wlTool=null; else if(plSel) plSel=null; else return; render(); });   // Esc: end the line, then the tool, then the selection
// the line being drawn follows the pointer
{ const _r=render; render=function(){ _r(); const svg=document.querySelector("svg.pl-svg.walled.editing"); if(!svg||svg.__wl) return; svg.__wl=1;
    svg.addEventListener("pointermove",e=>{ if(wlTool!=="wall"||!wlDraw) return; const m=svg.getScreenCTM(); if(!m) return; const q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
      const p=wcSnap(wlOf(planScope()).walls,[q.x,-q.y],{from:wlDraw}).p; let ln=svg.querySelector(".wl-rubber"); if(!ln){ ln=document.createElementNS("http://www.w3.org/2000/svg","line"); ln.setAttribute("class","wl-rubber"); svg.appendChild(ln); }
      ln.setAttribute("x1",plF(wlDraw[0])); ln.setAttribute("y1",plF(-wlDraw[1])); ln.setAttribute("x2",plF(p[0])); ln.setAttribute("y2",plF(-p[1])); }); }; }

// what is drawn over a walled plan: own dimensions, temporary dimensions of the chosen wall or room, the wall being drawn
function wlOverlay(scope,data,fs){ const W=data.wl||wlOf(scope), ws=W.walls; let s=""; wlDims=[]; plOwn=[];
  const dimOf=(A,B)=>{ const u=[A.b[0]-A.a[0],A.b[1]-A.a[1]], L=Math.hypot(u[0],u[1])||1, n=[-u[1]/L,u[0]/L], c=(B.a[0]-A.a[0])*n[0]+(B.a[1]-A.a[1])*n[1], m=[(A.a[0]+A.b[0])/2,(A.a[1]+A.b[1])/2], sg=Math.sign(c)||1;
    return {from:[m[0]+n[0]*sg*A.t/2,m[1]+n[1]*sg*A.t/2],to:[m[0]+n[0]*(c-sg*B.t/2),m[1]+n[1]*(c-sg*B.t/2)],value:Math.abs(c)-(A.t+B.t)/2,n,sg}; };
  const doc=plDoc(scope); ((doc&&doc.plan&&doc.plan.dims)||[]).forEach((dm,i)=>{ if(!dm.wl) return; const A=ws.find(w=>w.id===dm.a), B=ws.find(w=>w.id===dm.b); if(!A||!B) return;
    const d=Object.assign(dimOf(A,B),{i,A,B,own:true}); plOwn.push(d); s+=plDimSvg(d,plOwn.length-1,"own",fs*0.9,plEdit?"wlOwnDim":""); });
  if(!plEdit) return s;
  if(plSel&&plSel.kind==="wl"){ const A=ws.find(w=>w.id===plSel.id); if(A) wcTempDims(ws,A.id).forEach(td=>{ const B=ws.find(w=>w.id===td.to); if(!B) return;
      const d=Object.assign(dimOf(A,B),{wall:A.id,side:td.side,value:td.dist}); wlDims.push(d); s+=plDimSvg(d,wlDims.length-1,"tmp",fs*0.85,"wlDim"); }); }
  if(wlTool==="dim"&&wlDimA){ const A=ws.find(w=>w.id===wlDimA); if(A) s+="<line class='pl-pickwall' x1='"+plF(A.a[0])+"' y1='"+plF(-A.a[1])+"' x2='"+plF(A.b[0])+"' y2='"+plF(-A.b[1])+"'/>"; }
  if(wlTool==="wall"&&wlDraw) s+="<circle class='wl-start' cx='"+plF(wlDraw[0])+"' cy='"+plF(-wlDraw[1])+"' r='"+plF(fs*0.25)+"'/>";
  return s; }
function wlEditBar(scope){
  if(!plCanEdit()) return "";
  let s="<div class='pl-tools btn-row'><button class='btn small"+(plEdit?"":" ghost")+"' data-act='plEdit' aria-pressed='"+(plEdit?"true":"false")+"'>"+h(T(plEdit?"Done editing":"Edit"))+"</button>";
  if(!plEdit) return s+"<button class='btn ghost small' data-act='plFitView'>"+h(T("Fit"))+"</button></div>";
  const tb=(v,l)=>"<button class='btn small"+(wlTool===v?"":" ghost")+"' data-act='wlTool' data-v='"+v+"' aria-pressed='"+(wlTool===v)+"'>"+h(T(l))+"</button>";
  const wsel=plSel&&plSel.kind==="wl";
  s+=tb("wall","Wall")+tb("split","Split")+tb("room","Room")+tb("dim","Add dimension")+
    "<button class='btn ghost small' data-act='wlDel'"+(wsel?"":" disabled")+">"+h(T("Delete wall"))+"</button>"+
    "<button class='btn ghost small' data-act='wlThk'"+(wsel?"":" disabled")+">"+h(T("Thickness"))+"</button>"+
    "<button class='btn ghost small' data-act='plFitView'>"+h(T("Fit"))+"</button>"+(typeof plWallTools==="function"?plWallTools(scope,{items:[]}):"")+"</div>";
  const help=wlTool==="wall"?(wlDraw?"Click the next corner. Double-click or press Esc to finish.":"Click where the wall starts."):wlTool==="split"?"Click a wall where it should be cut in two.":wlTool==="room"?"Click inside a closed space to make it a room.":wlTool==="dim"?(wlDimA?"Now click the second wall.":"Click the first wall of the dimension."):
    plTouchHelp("Drag a wall to move it — the rooms on both sides follow. Drag a room to pick it up and put it somewhere else. Click a number to type a new value.");
  return s+"<p class='hint pl-help'>"+h(T(help))+"</p>"; }
{ const _eb=plEditBar; plEditBar=function(scope,data){ return data&&data.walled?wlEditBar(scope):_eb(scope,data); }; }
Object.assign(ACT,{
  wlTool:d=>{ wlTool=wlTool===d.v?null:d.v; wlDraw=null; wlDimA=null; if(wlTool) plSel=null; render(); },
  wlDel:async()=>{ if(!plCanEdit()||!plSel||plSel.kind!=="wl") return; await wlDelete(planScope(),plSel.id); render(); },
  wlThk:async()=>{ if(!plCanEdit()||!plSel||plSel.kind!=="wl") return; await wlSetThk(planScope(),plSel.id); render(); },
  wlDim:async d=>{ if(!plCanEdit()) return; const dm=wlDims[+d.i]; if(!dm) return; const v=await plAskNumber(T("Distance to the next wall"),dm.value); if(v===null) return;
    const delta=dm.side>0?(v-dm.value):(dm.value-v); await wlMoveWall(planScope(),dm.wall,pcR2(delta)); render(); },
  wlOwnDim:async d=>{ if(!plCanEdit()) return; const dm=plOwn[+d.i]; if(!dm||!dm.own) return; const scope=planScope(), doc=plDoc(scope);
    const v=await plAskNumber(T("Dimension"),dm.value,T("Leave empty to remove this dimension.")); if(v===null) return;
    if(v===""||isNaN(v)){ const plan=Object.assign({},doc.plan); plan.dims=plan.dims.filter((x,i)=>i!==dm.i); doc.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",doc.id).update({plan}); render(); return; }
    const B=dm.B, n=wlRight(B), c=dm.n[0]*n[0]+dm.n[1]*n[1]; await wlMoveWall(scope,B.id,pcR2((v-dm.value)*dm.sg*c)); render(); }
});
// leaving Edit or opening the plan again ends any tool
{ const _pe=ACT.plEdit; ACT.plEdit=async d=>{ wlTool=null; wlDraw=null; wlDimA=null; return _pe(d); }; }

/* ---------- v3.2 Task 5: doors and windows on walls ----------
   plan.op: {id, wall, s (centre, metres from the wall's start), w, h, sill, kind, owner (room)}. Each room's openings list is
   kept up to date from them: its own ones, plus side:"other" for a neighbour's opening in a wall they share (deducted
   from the wall finish, not counted again as a door or window). Openings typed in a room's window stay as they are. */
const WL_OP_DEF={door:{w:0.9,h:2.1,sill:0},window:{w:1.2,h:1.2,sill:0.9}};
// rooms on the two faces of the wall piece where each opening sits
function wlOpEdge(data,faces){ const roomOf=(f,o)=>{ const rs=data.rooms.filter(x=>Array.isArray(x.pt)&&wcPointIn(x.pt,f.poly)), r=rs.find(x=>x.id===o.owner)||rs[0]; return r?r.id:null; }, out={};   // two rooms in one space: each keeps its own doors
  data.openings.forEach(o=>{ const ids=[]; faces.forEach(f=>{ if(f.edges.some(e=>e.wall===o.wall&&o.s>=e.s0-1e-6&&o.s<=e.s1+1e-6)){ const id=roomOf(f,o); if(id&&!ids.includes(id)) ids.push(id); } }); out[o.id]=ids; });
  return out; }
// the same, and for a door or window in a wall that bounds no room there: the room beside it, looked for on both sides at the first of 0.1, 0.5 and 1 m from the wall that finds one.
// ids.fall: found that way; ids.inside: the same room on both sides, so the wall is no part of that room's wall finish
function wlOpRooms(data,faces){ faces=faces||wcFaces(data.walls); const out=wlOpEdge(data,faces), left=data.openings.filter(o=>!out[o.id].length); if(!left.length) return out;
  const off=new Set(wcOffWall(data.walls,left).map(o=>o.id)), at=data.rooms.filter(x=>Array.isArray(x.pt)).map(x=>({id:x.id,f:wcRoomAt(data.walls,x.pt,faces)}));
  const roomAt=(q,o)=>{ const f=wcRoomAt(data.walls,q,faces), rs=f?at.filter(x=>x.f===f):[], r=rs.find(x=>x.id===o.owner)||rs[0]; return r?r.id:null; };
  left.forEach(o=>{ const w=data.walls.find(x=>x.id===o.wall); if(!w||off.has(o.id)) return; const {u,c}=wlOpAt(w,o), n=[-u[1],u[0]];
    for(const d of [0.1,0.5,1]){ const k=w.t/2+d, [a,b]=[1,-1].map(sg=>roomAt([c[0]+n[0]*k*sg,c[1]+n[1]*k*sg],o)); if(!a&&!b) continue;
      const ids=[...new Set([a,b].filter(Boolean))]; ids.fall=true; ids.inside=a===b; out[o.id]=ids; return; } });
  return out; }
// the room that counts it: its owner; in a copied apartment (the owner is a room of the first one) the room that has it in its list as its own
const wlOwnerOf=(o,ids)=>ids.includes(o.owner)?o.owner:ids.find(id=>((R(id)||{}).openings||[]).some(x=>x.wl===o.id&&x.side!=="other"))||ids[0];
function wlDerivedOpenings(data,faces){ const by={}, on=wlOpRooms(data,faces);
  data.openings.forEach(o=>{ const ids=on[o.id]||[]; if(!ids.length) return; const owner=wlOwnerOf(o,ids);
    ids.forEach(id=>{ (by[id]=by[id]||[]).push(Object.assign({kind:o.kind,widthM:o.w,heightM:o.h,count:1,wl:o.id},o.kind==="door"?{}:{sillM:o.sill},id===owner?{}:{side:"other"},ids.inside?{noDeduct:true}:{})); }); });
  return by; }
// the doors and windows the bill counts: each is in one room's list as its own
const wlListed=data=>new Set([].concat(...data.rooms.filter(r=>!r.ctx).map(r=>((R(r.id)||{}).openings||[]).filter(o=>o.wl&&o.side!=="other").map(o=>o.wl))));
const wlManual=r=>(r.openings||[]).filter(o=>!o.wl);
const wlTyped=o=>{ const x=Object.assign({},o); delete x.wl; return x; };
// "Duplicate" in a plan of walls: the copy has no walls of its own. It keeps its numbers, its doors and windows as typed ones, and no place on the plan
// (on the original's point the two would share one space: no size would follow the walls any more, and the copy's doors would leave the bill)
const wlUnplaced=r=>{ const x=Object.assign({},r,{openings:(r.openings||[]).map(wlTyped)}); delete x.plan; return x; };
// a copy 3.2 put on its room's point: the plan gives their doors and windows to one of the two, the other keeps them as typed ones
const wlTwinOps=(data,rr,r,by)=>{ const tw=data.rooms.filter(x=>x.id!==rr.id&&Array.isArray(x.pt)&&Array.isArray(rr.pt)&&Math.hypot(x.pt[0]-rr.pt[0],x.pt[1]-rr.pt[1])<0.001).map(x=>by[x.id]||[]), own=(l,o)=>l.some(x=>x.wl===o.wl&&x.side!=="other");
  return tw.length?(r.openings||[]).filter(o=>o.wl&&o.side!=="other"&&!own(by[r.id]||[],o)&&tw.some(l=>own(l,o))).map(wlTyped):[]; };
async function wlSyncOpenings(scope,data,faces,ownerOnly){ const by=wlDerivedOpenings(data,faces);
  for(const rr of data.rooms){ const r=R(rr.id); if(!r) continue; const list=wlManual(r).concat(wlTwinOps(data,rr,r,by),(by[r.id]||[]).filter(o=>!ownerOnly||o.side!=="other"));
    if(JSON.stringify(list)!==JSON.stringify(r.openings||[])) await updateRoom(r.id,{openings:list}); } }
// conversion: a room's 3.1 openings were all placed on walls → its list becomes their wall copies (same counts: totals unchanged)
// (a room of an apartment from a template 3.2.1 saved brings lists without the walls: a door it shares with the room next door is in both, counted by one, and stays so)
{ const _cv=wlConvert; wlConvert=async function(scope){ const pre={}, own=o=>o.side!=="other", both=wlRoomsOf(scope).some(r=>!(r.openings||[]).every(own)); wlRoomsOf(scope).forEach(r=>{ pre[r.id]=(r.openings||[]).filter(own).reduce((s,o)=>s+(parseInt(o.count,10)||1),0); });
    const ok=await _cv(scope); if(!ok) return ok; const data=wlOf(scope), placed={}; data.openings.forEach(o=>{ placed[o.owner]=(placed[o.owner]||0)+1; });
    const by=wlDerivedOpenings(data);
    for(const rr of data.rooms){ const r=R(rr.id); if(!r||!both&&!pre[r.id]||(placed[r.id]||0)!==pre[r.id]) continue; const list=(by[r.id]||[]).filter(o=>both||own(o));
      if(list.length||(r.openings||[]).length) await updateRoom(r.id,{openings:list}); }
    return ok; }; }
// the plan's own doors and windows the bill misses: left = on their wall, beside a room, in no list; off = beyond the end of their wall
function wlMissed(data){ const mine=data.openings.filter(o=>!wlIsCtx(o)), off=wcOffWall(data.walls,mine).map(o=>o.id), has=wlListed(data), out=mine.filter(o=>!has.has(o.id)&&!off.includes(o.id)); if(!out.length) return {left:[],off};
  const on=wlOpRooms(data); return {left:out.filter(o=>on[o.id].fall&&R(wlOwnerOf(o,on[o.id]))).map(o=>o.id),off}; }
const wlSayPut=n=>wlN(n,"1 door or window was put back on its wall.","{0} doors or windows were put back on their walls."), wlSayAdded=n=>wlN(n,"1 door or window that belonged to no room was added to its room.","{0} doors or windows that belonged to no room were added to their rooms.");
const wlSayBill=n=>T(n===1?"The bill counts it now.":"The bill counts them now.");
// every later save keeps the lists up to date (both faces), and says so when that brings a door or window back into the bill
let wlQuiet=false;   // the repair below saves without these messages: it has its own
{ const _ww=wlWrite; wlWrite=async function(scope,walls,openings,before){ const miss=plCanEdit()&&!wlQuiet?wlMissed(wlOf(scope)):{left:[],off:[]};
    try{ await _ww(scope,walls,openings,before); }catch(e){ wlSay=[]; throw e; } if(!plCanEdit()) return; await wlSyncOpenings(scope,wlOf(scope)); try{ await refreshTotals(); }catch(e){}
    if(wlQuiet){ wlSay=[]; return; }
    if(miss.left.length||miss.off.length){ const data=wlOf(scope), has=wlListed(data), off=wcOffWall(data.walls,data.openings).map(o=>o.id), n=miss.left.filter(id=>has.has(id)).length, m=miss.off.filter(id=>has.has(id)&&!off.includes(id)).length;
      if(n) wlSay.push(wlSayAdded(n),wlSayBill(n)); if(m) wlSay.push(wlSayPut(m),T(m===1?"The bill counts it again.":"The bill counts them again."));
      if(n||m) logAct("Doors and windows added to the bill",T(plDoc(scope).name)+" · "+(n+m)); }
    if(wlSay.length) toast(wlSay.splice(0).join(" "),8000); }; }
async function wlSaveOps(scope,openings){ const W=wlOf(scope); await wlWrite(scope,W.walls,openings,wlRoomResults(scope,W)); }
function wlOpAt(w,o){ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1])||1, u=[d[0]/L,d[1]/L]; return {u,L,c:[w.a[0]+u[0]*o.s,w.a[1]+u[1]*o.s]}; }
// a new door or window where the wall was clicked; it belongs to the room on the clicked side
async function wlAddOpening(scope,p,kind){ const W=wlOf(scope), hit=wlWallAt(W.walls,p); if(!hit){ toast(T("Click on a wall.")); return; }
  const w=hit.w, d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], side=Math.sign(d[0]*(p[1]-w.a[1])-d[1]*(p[0]-w.a[0]))||1, n=[-d[1]/Math.hypot(d[0],d[1])*side,d[0]/Math.hypot(d[0],d[1])*side];
  const faces=wcFaces(W.walls), roomAt=q=>W.rooms.find(r=>{ const f=Array.isArray(r.pt)?wcRoomAt(W.walls,r.pt,faces):null; return f&&wcPointIn(q,f.poly); });
  const off=w.t/2+0.05, room=roomAt([p[0]+n[0]*off,p[1]+n[1]*off])||roomAt([p[0]-n[0]*off,p[1]-n[1]*off]);   // the clicked side first, else the other side
  const def=WL_OP_DEF[kind], id="o"+Date.now().toString(36);
  const o={id,wall:w.id,s:pcR2(wcFreeSpot(w,W.openings,hit.s,def.w)),w:def.w,h:def.h,sill:def.sill,kind,owner:room?room.id:null};
  await wlSaveOps(scope,W.openings.concat([o])); plSel={kind:"op",id}; }
// drawn on the plan: a gap in the wall, a door leaf and its swing, or the glass of a window
function wlOpSvg(data){ let s=""; data.openings.forEach(o=>{ const w=data.walls.find(x=>x.id===o.wall); if(!w) return; const {u,c}=wlOpAt(w,o), n=[-u[1],u[0]], t=w.t/2, hw=o.w/2;
    const A=[c[0]-u[0]*hw,c[1]-u[1]*hw], B=[c[0]+u[0]*hw,c[1]+u[1]*hw], pt=p=>plF(p[0])+","+plF(-p[1]);
    const box=[[A[0]+n[0]*t,A[1]+n[1]*t],[B[0]+n[0]*t,B[1]+n[1]*t],[B[0]-n[0]*t,B[1]-n[1]*t],[A[0]-n[0]*t,A[1]-n[1]*t]];
    const picked=plSel&&plSel.kind==="op"&&plSel.id===o.id;
    s+="<g class='wl-op "+oneOf(o.kind,["door","window"],"window")+"' data-op='"+h(o.id)+"'"+(picked?" data-picked='1'":"")+"><polygon class='wl-gap' points='"+box.map(pt).join(" ")+"'/>";
    if(o.kind==="door"){ const L0=[A[0]+n[0]*t,A[1]+n[1]*t], tip=[L0[0]+n[0]*o.w,L0[1]+n[1]*o.w], end=[B[0]+n[0]*t,B[1]+n[1]*t];
      s+="<line class='wl-leaf' x1='"+plF(L0[0])+"' y1='"+plF(-L0[1])+"' x2='"+plF(tip[0])+"' y2='"+plF(-tip[1])+"'/><path class='wl-swing' d='M"+pt(tip)+" A"+plF(o.w)+","+plF(o.w)+" 0 0 "+((u[0]*n[1]-u[1]*n[0])>0?"1":"0")+" "+pt(end)+"'/>"; }
    else s+="<line class='wl-glass' x1='"+plF(A[0])+"' y1='"+plF(-A[1])+"' x2='"+plF(B[0])+"' y2='"+plF(-B[1])+"'/>";
    s+="</g>"; }); return s; }
{ const _ov=wlOverlay; wlOverlay=function(scope,data,fs){ const W=data.wl||wlOf(scope); return wlOpSvg(W)+_ov(scope,data,fs); }; }
// pointer: a door or window slides along its wall; the Door and Window tools place one where the wall is clicked
{ const _dn=wlDown; wlDown=function(e,t,p,svg){ const g=t.closest&&t.closest(".wl-op"); if(g&&!wlTool) return {wl:"moveop",id:g.dataset.op,start:p,el:g,ds:0}; return _dn(e,t,p,svg); }; }
{ const _mv=wlMove; wlMove=function(d,p){ if(d.wl!=="moveop") return _mv(d,p); const W=wlOf(planScope()), o=W.openings.find(x=>x.id===d.id), w=o&&W.walls.find(x=>x.id===o.wall); if(!w) return;
    const {u}=wlOpAt(w,o); d.ds=(p[0]-d.start[0])*u[0]+(p[1]-d.start[1])*u[1]; d.el.setAttribute("transform","translate("+plF(u[0]*d.ds)+" "+plF(-u[1]*d.ds)+")"); }; }
{ const _up=wlUp; wlUp=function(d,e){ const scope=planScope();
    if(d.wl==="moveop"){ if(Math.abs(d.ds)<0.03){ d.el.removeAttribute("transform"); plSel={kind:"op",id:d.id}; render(); return; }
      guard(async()=>{ const W=wlOf(scope), o=W.openings.find(x=>x.id===d.id), w=o&&W.walls.find(x=>x.id===o.wall); if(!w) return; const L=wlOpAt(w,o).L;
        o.s=pcR2(Math.max(o.w/2,Math.min(L-o.w/2,wlR5(o.s+d.ds)))); await wlSaveOps(scope,W.openings); plSel={kind:"op",id:o.id}; render(); }); return; }
    if(d.wl==="door"||d.wl==="window"){ const kind=d.wl; guard(async()=>{ await wlAddOpening(scope,d.end,kind); render(); }); return; }
    return _up(d,e); }; }
// edit bar: Door and Window tools; Size and Delete for a chosen door or window
{ const _eb=wlEditBar; wlEditBar=function(scope){ let s=_eb(scope); if(!plEdit||!plCanEdit()) return s;
    const tb=(v,l)=>"<button class='btn small"+(wlTool===v?"":" ghost")+"' data-act='wlTool' data-v='"+v+"' aria-pressed='"+(wlTool===v)+"'>"+h(T(l))+"</button>";
    const osel=plSel&&plSel.kind==="op";
    const extra=tb("door","Door")+tb("window","Window")+(osel?"<button class='btn ghost small' data-act='wlOpSize'>"+h(T("Size"))+"</button><button class='btn ghost small' data-act='wlOpDel'>"+h(T("Delete"))+"</button>":"");
    s=s.replace("data-act='wlTool' data-v='dim'",(m)=>m).replace(/(<button class='btn ghost small' data-act='wlDel')/,extra+"$1");
    if(wlTool==="door"||wlTool==="window") s=s.replace(/<p class='hint pl-help'>[^<]*<\/p>/,"<p class='hint pl-help'>"+h(T("Click a wall where the "+(wlTool==="door"?"door":"window")+" goes. Drag it along the wall afterwards."))+"</p>");
    return s; }; }
Object.assign(ACT,{
  wlOpSize:async()=>{ if(!plCanEdit()||!plSel||plSel.kind!=="op") return; const scope=planScope(), W=wlOf(scope), o=W.openings.find(x=>x.id===plSel.id); if(!o) return;
    const fields=[{name:"w",label:T("Width (m)"),type:"number",step:"0.01",value:String(o.w)},{name:"h",label:T("Height (m)"),type:"number",step:"0.01",value:String(o.h)}];
    if(o.kind!=="door") fields.push({name:"sill",label:T("Sill height (m)"),type:"number",step:"0.01",value:String(o.sill)});
    const f=await openModal({title:T(o.kind==="door"?"Door":"Window"),ok:T("Save"),fields}); if(!f) return; const pos=(v,d)=>{ const n=parseFloat(String(v).replace(",",".")); return n>0&&n<20?n:d; };
    o.w=pcR2(pos(f.w,o.w)); o.h=pcR2(pos(f.h,o.h)); if(f.sill!=null){ const n=parseFloat(String(f.sill).replace(",",".")); if(n>=0&&n<10) o.sill=pcR2(n); }
    await wlSaveOps(scope,W.openings); render(); },   // actions already run inside guard() — never nest it
  wlOpDel:async()=>{ if(!plCanEdit()||!plSel||plSel.kind!=="op") return; const scope=planScope(), W=wlOf(scope), id=plSel.id; plSel=null;
    await wlSaveOps(scope,W.openings.filter(o=>o.id!==id)); render(); }
});

/* ---------- v3.2 Task 6: floors with apartments ----------
   The floor plan = the floor's own walls (corridors, stairs) + every apartment copy's walls, placed and turned as the copy.
   Two copies' facing outside walls are the two leaves of a wall between apartments: double counts both, single one. */
// where a wall's face meets a room: intervals along the wall (clipped to the wall), and which side the room is on (+1 left of a→b)
function wlFaceSpans(w,faces){ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1])||1, u=[d[0]/L,d[1]/L], spans=[]; let side=0;
  faces.forEach(f=>{ const o=f.poly; for(let i=0;i<o.length;i++){ const p=o[i], q=o[(i+1)%o.length], cr=v=>(v[1]-w.a[1])*u[0]-(v[0]-w.a[0])*u[1];
    if(Math.abs(Math.abs(cr(p))-w.t/2)>1e-6||Math.abs(Math.abs(cr(q))-w.t/2)>1e-6||Math.sign(cr(p))!==Math.sign(cr(q))) continue;
    const sp=(p[0]-w.a[0])*u[0]+(p[1]-w.a[1])*u[1], sq=(q[0]-w.a[0])*u[0]+(q[1]-w.a[1])*u[1], lo=Math.max(0,Math.min(sp,sq)), hi=Math.min(L,Math.max(sp,sq));
    if(hi-lo>1e-6){ spans.push([lo,hi]); side=Math.sign(cr(p)); } } });
  return {spans,side}; }
// the walls between apartments on a floor: two copies' outside walls facing each other (each has its room on the far side), up to 0.40 m apart
function wlPairs(scope,W){ W=W||wlOf(scope); const ws=W.walls.filter(w=>w.g&&!w.c), faces=wcFaces(W.walls), d0=plDoc(scope), ov=(d0&&d0.plan&&d0.plan.walls)||{}, out=[];
  const fs=new Map(ws.map(w=>[w.id,wlFaceSpans(w,faces)]));
  for(let i=0;i<ws.length;i++) for(let j=i+1;j<ws.length;j++){ const A=ws[i], B=ws[j]; if(A.g===B.g) continue; const FA=fs.get(A.id), FB=fs.get(B.id); if(!FA.side||!FB.side) continue;
    const dA=[A.b[0]-A.a[0],A.b[1]-A.a[1]], LA=Math.hypot(dA[0],dA[1])||1, u=[dA[0]/LA,dA[1]/LA], dB=[B.b[0]-B.a[0],B.b[1]-B.a[1]], LB=Math.hypot(dB[0],dB[1])||1;
    if(Math.abs(u[0]*dB[1]/LB-u[1]*dB[0]/LB)>1e-6) continue;
    const cAB=(B.a[1]-A.a[1])*u[0]-(B.a[0]-A.a[0])*u[1], c=Math.abs(cAB); if(c<1e-6||c>(A.t+B.t)/2+0.40) continue;   // in line, or too far (copies placed close may overlap: still a pair)
    const uB=[dB[0]/LB,dB[1]/LB], cBA=(A.a[1]-B.a[1])*uB[0]-(A.a[0]-B.a[0])*uB[1];
    if(Math.sign(cAB)===FA.side||Math.sign(cBA)===FB.side) continue;   // each wall's room must be on the side away from the other wall
    const sb=FB.spans.map(([lo,hi])=>{ const pa=[B.a[0]+uB[0]*lo,B.a[1]+uB[1]*lo], pb=[B.a[0]+uB[0]*hi,B.a[1]+uB[1]*hi], x=v=>(v[0]-A.a[0])*u[0]+(v[1]-A.a[1])*u[1]; return [Math.min(x(pa),x(pb)),Math.max(x(pa),x(pb))]; });
    let len=0; FA.spans.forEach(a=>sb.forEach(b=>{ len+=Math.max(0,Math.min(a[1],b[1])-Math.max(a[0],b[0])); })); if(len<0.05) continue;
    const key=[A.id,B.id].sort().join("|"), o=ov[key]; out.push({a:A.id,b:B.id,len:Math.round(len*1e4)/1e4,key,double:o?o.double!==false:(!P||P.partyDouble!==false)}); }
  return out; }
function wlDoubleOf(scope){ const pr=scope.kind==="floor"?wlPairs(scope):[], m=new Map(); pr.forEach(p=>{ m.set(p.a,p.double); m.set(p.b,p.double); }); return id=>!!m.get(id); }
// masonry "from plan" on a walled floor: each wall once; walls between apartments by their pairs
function wlFloorTotals(scope,rule){ const W=wlOf(scope), kinds=wcKinds(W.walls,W.rooms,null,{measure:rule||plRule()}), t=wcTotals(W.walls,kinds), pairs=wlPairs(scope,W);
  let party=0, both=0; pairs.forEach(p=>{ party+=p.len*(p.double?2:1); both+=p.len*2; });
  const out={outside:Math.max(0,t.outside-both),inside:t.inside,party,free:t.free}; out.all=out.outside+out.inside+out.party; Object.keys(out).forEach(k=>out[k]=Math.round(out[k]*1e4)/1e4); return out; }
// a walled plan's wall lengths by the project's rule (or another one)
function wlTotals(scope,rule){ if(scope.kind==="floor") return wlFloorTotals(scope,rule); const W=wlOf(scope); return wcTotals(W.walls,wcKinds(W.walls,W.rooms,null,{measure:rule||plRule()})); }
const wlLenOf=scope=>wlHas(scope)?wlTotals(scope).all:Number(pcWallTotals(pcWalls(plItems(scope).items,plWallOpts(scope))).all)||0;
// a conversion that changes the lengths in the bill says so: a centre-line project's plan leaves the inside faces, or a walled floor now counts its late apartments
async function wlSayLength(scope,had,a){ const b=wlLenOf(scope); if(!had&&!plCentre()||!b||had&&Math.abs(b-a)<0.005) return; const n=[fmt(a,2),fmt(b,2)];
  toast(T(had?"The apartments on this floor that were not walls yet are now counted: {0} m becomes {1} m.":"Wall lengths from this plan are now measured on centre lines: {0} m becomes {1} m.").replace(/\{(0|1)\}/g,(m,i)=>n[i]),8000);
  logAct(plCentre()?"Wall lengths now on centre lines":"Apartments now counted in the wall lengths",T(plDoc(scope).name)+" · "+n[0]+" m → "+n[1]+" m"); try{ await refreshTotals(); }catch(e){} }
// all or nothing: every part that is not walls yet is worked out first; if a room of one of them would change its size nothing is saved
// and the message names it. A floor: its apartments first (each once), then the floor's own rooms; copies stay where 3.1 showed them
{ const _cv=wlConvert; wlConvert=async function(scope){ const had=wlHas(scope), len=wlLenOf(scope), late=wlLate(scope), bad=late.map(sc=>({sc,ids:(wlTry(sc)||{bad:[]}).bad})).filter(x=>x.ids.length);
    if(bad.length){ const names=()=>wlNames([].concat(...bad.map(x=>x.ids))), where=()=>bad.map(x=>T(plDoc(x.sc).name)).join(", ");
      toast(scope.kind==="floor"&&bad.some(x=>x.sc.kind==="unit")?T("These rooms in {0} could not be turned into walls without changing their size: {1}. Nothing on this floor was changed.").replace(/\{(0|1)\}/g,(m,i)=>i==="0"?where():names()):
        T("These rooms could not be turned into walls without changing their size: {0}. The plan was left as it is.").replace("{0}",names),8000); return false; }
    const own=late.some(sc=>sc.kind==="floor"); if(own) await plSave(plFreeze(scope,plItems(scope).items));
    let ok=false; for(const sc of late) ok=await _cv(sc)||ok;
    if(own&&!wlHas(scope)&&!wlTry(scope)){ const f=F(scope.id), plan=Object.assign({},f.plan||{},{wl:[],op:[],v:32}); f.plan=plan; await pdoc("floors",f.id).update({plan}); ok=true; }   // a floor without rooms of its own
    if(ok) await wlSayLength(scope,had,len); return ok; }; }
// pointer: on a floor an apartment copy (its rooms or walls) moves as one block; its walls are not edited here
{ const _dn=wlDown; wlDown=function(e,t,p,svg){ const g=t.getAttribute&&t.getAttribute("data-g");
    if(g&&!wlTool) return {wl:"moveblock",g,start:p,els:[...svg.querySelectorAll("[data-g='"+CSS.escape(g)+"']")],dx:0,dy:0,sel:t.classList.contains("wl-wall")?{kind:"wl",id:t.dataset.wall}:{kind:"room",id:t.dataset.room}};
    return _dn(e,t,p,svg); }; }
{ const _mv=wlMove; wlMove=function(d,p){ if(d.wl!=="moveblock") return _mv(d,p); d.dx=p[0]-d.start[0]; d.dy=p[1]-d.start[1]; d.els.forEach(el=>el.setAttribute("transform","translate("+plF(d.dx)+" "+plF(-d.dy)+")")); }; }
{ const _up=wlUp; wlUp=function(d,e){ if(d.wl!=="moveblock") return _up(d,e); const scope=planScope();
    if(Math.hypot(d.dx,d.dy)<0.03){ d.els.forEach(el=>el.removeAttribute("transform")); plSel=d.sel; render(); return; }
    guard(async()=>{ await plMoveSel(scope,d.g,wlR5(d.dx),wlR5(d.dy),0); try{ await refreshTotals(); }catch(e2){} render(); }); }; }
// an apartment copy's wall is changed in the apartment's own plan
const wlCtxMsg=()=>toast(T("This wall belongs to an apartment: change it in the apartment's own plan."));
{ const _sp=wlSplitAt; wlSplitAt=async function(scope,p){ const hit=wlWallAt(wlOf(scope).walls,p); if(hit&&wlIsCtx(hit.w)) return wlCtxMsg(); return _sp(scope,p); }; }
{ const _dl=wlDelete; wlDelete=async function(scope,id){ if(String(id).indexOf("#")>=0) return wlCtxMsg(); return _dl(scope,id); }; }
{ const _th=wlSetThk; wlSetThk=async function(scope,id){ if(String(id).indexOf("#")>=0) return wlCtxMsg(); return _th(scope,id); }; }
{ const _ao=wlAddOpening; wlAddOpening=async function(scope,p,kind){ const hit=wlWallAt(wlOf(scope).walls,p); if(hit&&wlIsCtx(hit.w)) return wlCtxMsg(); return _ao(scope,p,kind); }; }
// a wall between apartments: single or double
{ const _eb=wlEditBar; wlEditBar=function(scope){ let s=_eb(scope); if(!plEdit||!plCanEdit()||scope.kind!=="floor"||!plSel||plSel.kind!=="wl") return s;
    const pr=wlPairs(scope).find(p=>p.a===plSel.id||p.b===plSel.id); if(!pr) return s;
    const seg="<span class='pl-wallinfo small'><b>"+h(T("Wall between apartments"))+"</b> · "+fmt(pr.len,2)+" m</span><div class='seg pl-wseg'><button class='"+(pr.double?"":"on")+"' data-act='wlWallType' data-v='single' aria-pressed='"+(!pr.double)+"'>"+h(T("Single wall"))+"</button><button class='"+(pr.double?"on":"")+"' data-act='wlWallType' data-v='double' aria-pressed='"+(!!pr.double)+"'>"+h(T("Double wall"))+"</button></div>";
    return s.replace(/<\/div>(<p class='hint pl-help'>)/,seg+"</div>$1"); }; }
Object.assign(ACT,{ wlWallType:async d=>{ if(!plCanEdit()||!plSel||plSel.kind!=="wl") return; const scope=planScope(); if(scope.kind!=="floor") return;
  const pr=wlPairs(scope).find(p=>p.a===plSel.id||p.b===plSel.id); if(!pr) return; const doc=plDoc(scope), plan=Object.assign({},doc.plan||{}); plan.walls=Object.assign({},plan.walls||{});
  plan.walls[pr.key]={double:d.v==="double"}; doc.plan=plan; await pdoc("floors",doc.id).update({plan}); try{ await refreshTotals(); }catch(e){} render(); } });

/* ---------- v3.2 Task 7: the 3D view built from the walls ----------
   one block per wall piece: the wall's joined outline, cut at its doors and windows (beside, below a window, above the opening);
   a floor slab per room (the room's outline from its walls). Apartments on a floor that are not walls yet are drawn as in 3.1. */
function wl3dBoxes(scope){ const W=wlOf(scope), polys=wcWallPolys(W.walls), faces=wcFaces(W.walls), kinds=wcKinds(W.walls,W.rooms,faces);
  const party=new Set(); if(scope.kind==="floor") wlPairs(scope,W).forEach(pr=>{ party.add(pr.a); party.add(pr.b); });
  const real=id=>{ const r=W.rooms.find(x=>x.id===id); return (r&&r.roomId)||id; }, H0=num(P.wallHeightDefault,2.8), Hr=id=>{ const r=R(id); return r?num(r.wallHeightM,H0):H0; };
  const out=[]; let holes=0;
  W.walls.forEach(w=>{ if(w.c) return; const poly=polys.get(w.id); if(!poly) return; const parts=(kinds.parts&&kinds.parts.get(w.id))||[];
    const rms=[...new Set([].concat(...parts.map(q=>q.rooms||[])).filter(Boolean).map(real))], h=num(w.h,0)||Math.max(...(rms.length?rms.map(Hr):[H0]));
    const g=w.g||(scope.kind==="unit"?scope.id:null), base={kind:party.has(w.id)?"party":(kinds.get(w.id)||"outside"),rooms:rms,roomId:rms[0]||null,groups:[g],groupId:g,wall:w.id};
    const put=(s0,s1,z,hh)=>{ if(hh<1e-6) return; const o=wcWallPiece(w,poly,s0,s1); if(o.length<3||Math.abs(wcPolyArea(o))<1e-6) return; out.push(Object.assign({prism:true,poly:o,z,h:hh},base)); };
    const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
    const ops=W.openings.filter(o=>o.wall===w.id).map(o=>{ const d=WL_OP_DEF[o.kind]||WL_OP_DEF.window, ow=num(o.w,d.w), sill=o.kind==="door"?0:num(o.sill,d.sill);
      return {s0:Math.max(0,num(o.s,0)-ow/2),s1:Math.min(L,num(o.s,0)+ow/2),sill:Math.min(sill,h),head:Math.min(h,sill+num(o.h,d.h))}; }).filter(o=>o.s1>o.s0+1e-6).sort((a,b)=>a.s0-b.s0);
    holes+=ops.length; let t=-Infinity;
    ops.forEach(o=>{ put(t,o.s0,0,h); if(o.sill>0) put(o.s0,o.s1,0,o.sill); put(o.s0,o.s1,o.head,h-o.head); t=Math.max(t,o.s1); }); put(t,Infinity,0,h); });
  const res=wlRoomResults(scope,W), loose=W.rooms.filter(r=>r.ctx&&!Array.isArray(r.pt)&&Array.isArray(r.outline));
  W.rooms.forEach(r=>{ if(loose.includes(r)) return; const rid=r.roomId||r.id, x=res[r.id], o=x&&x.enclosed?x.outline:(!r.ctx&&R(rid)?wlLastOutline(R(rid)):null);
    if(o&&o.length>=3) out.push({slab:true,outline:o,z:0,roomId:rid,groupId:r.group||null}); });
  if(loose.length) pcBoxes(loose.map(r=>({id:r.id,roomId:r.roomId,outline:r.outline,groupId:r.group})),plRoomMap(),plWallOpts(scope)).forEach(b=>out.push(b));   // an apartment not yet in walls
  out.holes=holes; out.walled=true; return out; }

/* ---------- 3.2.2: a plan 3.2 damaged is repaired the first time it is drawn in Edit ----------
   walls on top of each other that made rooms one space, doors and windows beyond the end of their wall, doors and windows in no
   room's list. One save (one Undo step) and one message. A plan with nothing wrong is not written. */
const wlOwnIds=data=>data.rooms.filter(r=>!r.ctx).map(r=>r.id);
// what there is to repair, or null: the walls and openings to save
function wlRepairJob(scope){ const W=wlOf(scope), own=x=>!wlIsCtx(x), before=wlRoomResults(scope,W), mine=W.openings.filter(own), off=wlMissed(W).off, sh=wlOwnIds(W).filter(id=>before[id].shared); let walls=W.walls;
  // walls: only when every room is closed again and no door or window that was on a wall is lost
  if(sh.length){ const tidy=wcTidyLines(W.walls.filter(own)).concat(W.walls.filter(wlIsCtx)), res=wlRoomResults(scope,Object.assign({},W,{walls:tidy}));
    if(wlOwnIds(W).every(id=>res[id].enclosed||!before[id].enclosed&&!before[id].shared)&&wcCarryOpenings(W.walls,tidy,mine).lost.every(o=>off.includes(o.id))) walls=tidy; }
  const kept=new Map(wcCarryOpenings(W.walls,walls,mine).openings.map(o=>[o.id,o])), openings=mine.map(o=>kept.get(o.id)||o), now=Object.assign({},W,{walls,openings:openings.concat(W.openings.filter(wlIsCtx))});
  const still=wcOffWall(walls,openings).map(o=>o.id), back=off.filter(id=>kept.has(id)&&!still.includes(id)), left=wlMissed(now).left.filter(id=>!back.includes(id));
  return walls!==W.walls||back.length||left.length?{walls,openings,before,sh:walls!==W.walls?sh:[],back,left}:null; }
async function wlRepair(scope,job){ const other=()=>new Set([].concat(...wlOwnIds(wlOf(scope)).map(id=>((R(id)||{}).openings||[]).filter(o=>o.wl&&o.side==="other").map(o=>o.wl)))), old=other();
  wlQuiet=true; try{ await wlWrite(scope,job.walls,job.openings,job.before); } finally{ wlQuiet=false; wlShared=""; }
  const data=wlOf(scope), res=wlRoomResults(scope,data), has=wlListed(data), names=job.sh.filter(id=>res[id].enclosed), a=names.length, b=job.back.length, c=job.left.filter(id=>has.has(id)).length,
    e=[...other()].filter(id=>!old.has(id)).length, d=data.openings.filter(o=>!wlIsCtx(o)&&!has.has(o.id)).length, say=[T("This plan was repaired.")];
  if(a) say.push(T("These rooms have their own space again: {0}.").replace("{0}",()=>wlNames(names))); if(b) say.push(wlSayPut(b)); if(c) say.push(wlSayAdded(c)); if([...job.back,...job.left].some(id=>has.has(id))) say.push(wlSayBill(b+c));
  if(e) say.push(wlN(e,"1 door or window in a wall between two rooms is now taken off the wall finish of both rooms.","{0} doors or windows in walls between two rooms are now taken off the wall finish of both rooms."));
  if(d) say.push(wlN(d,"1 door or window belongs to no room and is not in the bill.","{0} doors or windows belong to no room and are not in the bill."));
  logAct("Plan repaired",[T(plDoc(scope).name),a&&T("Rooms")+" "+a,b+c&&T("Doors & windows")+" "+(b+c)].filter(Boolean).join(" · "));
  return {say:say.join(" "),undo:T("Undo takes this back while you stay in this project. The repair is made again the next time the app is loaded and this plan is opened in Edit.")}; }
// looked at after every redraw: Edit pressed, another plan chosen while Edit is on, the project opened again. Once per plan and page load,
// after the action that led there has ended (never inside an Undo or while a project loads), as a step of its own
const wlSeen=new Set(); let wlChk=0, wlLoading=0;
function wlUnseen(){ if(!P||view!=="project"||plOn!==P.id||!plEdit||!plCanEdit()) return null; const sc=planScope(); return wlEligible(sc)&&wlHas(sc)&&!wlSeen.has(P.id+":"+plKey(sc))&&document.querySelector("svg.pl-svg.walled.editing")?sc:null; }
function wlCheck(){ const sc=wlUnseen(); if(!sc) return; if(busy||ugMute||wlLoading){ wlCheckSoon(60); return; }
  wlSeen.add(P.id+":"+plKey(sc)); const scope={kind:sc.kind,id:sc.id}, job=wlRepairJob(scope); if(!job) return; let m=null;
  guard(async()=>{ m=await wlRepair(scope,job); render(); }).then(()=>{ if(m) infoBox(T("Plan repaired"),h(m.say)+"<br><br>"+h(m.undo)); }); }
function wlCheckSoon(ms){ clearTimeout(wlChk); wlChk=setTimeout(wlCheck,ms||0); }
{ const _r=render; render=function(){ _r(); if(wlUnseen()) wlCheckSoon(); }; }
{ const _op=openProject; openProject=async function(id){ wlLoading++; try{ return await _op(id); } finally{ wlLoading--; } }; }
