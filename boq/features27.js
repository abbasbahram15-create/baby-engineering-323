/* ============================================================
   v3.1 — the plan: where rooms and apartments sit, drawn from above.
   Positions are saved on the rooms (room.plan) and apartments (unit.planInst, one per repeat);
   nothing is written just by looking. Geometry comes from plan_core.js.
   ============================================================ */
let plOn=null, plTab="plan";               // plOn = id of the project whose plan is open
const PL_GAP=1, PL_APT_GAP=2;
function plThk(){ return Object.assign({outside:0.2,inside:0.1,leaf:0.1,gap:0.05},(P&&P.wallThk)||{}); }
const plByOrder=(a,b)=>num(a.sortOrder)-num(b.sortOrder);
// rooms in their own coordinates: the saved place, else where they were traced, else in a row after the others
function plPlaceRooms(list){
  const placed=[], todo=[];
  list.forEach(r=>{ const pl=r.plan||pcDefaultPlace(r); if(pl) placed.push({r,place:pl}); else todo.push(r); });
  let x0=0, y0=0;
  if(placed.length){ const bb=pcBBox([].concat(...placed.map(o=>pcOutline(o.r,o.place)))); x0=bb.x1+PL_GAP; y0=bb.y0; }
  const row=pcRowPlace(todo.map(r=>{ const b=pcBBox(pcOutline(r,{x:0,y:0,rot:0})); return [b.x1-b.x0,b.y1-b.y0]; }),PL_GAP);
  todo.forEach((r,i)=>placed.push({r,place:{x:row[i].x+x0,y:y0,rot:0},auto:true}));
  return placed;
}
// an apartment type laid out with its lowest corner at 0,0
function plUnitLayout(u){
  const pl=plPlaceRooms(rooms.filter(r=>r.unitId===u.id).sort(plByOrder)); if(!pl.length) return {rooms:[],w:0,h:0,origin:[0,0]};
  const outs=pl.map(o=>pcOutline(o.r,o.place)), bb=pcBBox([].concat(...outs));
  return {rooms:pl.map((o,i)=>({r:o.r,place:o.place,auto:!!o.auto,outline:outs[i].map(p=>[p[0]-bb.x0,p[1]-bb.y0])})),w:bb.x1-bb.x0,h:bb.y1-bb.y0,origin:[bb.x0,bb.y0]};
}
// turn an apartment block (w × h) by 0/90/180/270 and put it at (x, y)
function plBlockPoint(p,w,h,pl){ const r=(((Math.round(num(pl&&pl.rot)))%360)+360)%360;
  const q=r===90?[h-p[1],p[0]]:r===180?[w-p[0],h-p[1]]:r===270?[p[1],w-p[0]]:[p[0],p[1]]; return [q[0]+num(pl&&pl.x),q[1]+num(pl&&pl.y)]; }
// the saved place of an apartment on its floor. A place that is exactly another one's before it is none: a copy made by 3.2.1 stood on its original (every wall twice, no room closed, no wall in the bill)
const plAt=i=>Math.round(num(i.x)*1e3)+","+Math.round(num(i.y)*1e3);
function plInstSaved(u,k){ const s=(u.planInst||[])[k]; if(!s) return null; const at=plAt(s);
  for(const v of units){ if(v.floorId!==u.floorId) continue; const l=v.planInst||[]; for(let j=0;j<l.length&&j<rep(v);j++){ if(v===u&&j===k) return s; if(l[j]&&plAt(l[j])===at&&rooms.some(r=>r.unitId===v.id)) return null; } if(v===u) return s; }
  return s; }
// where every apartment of a floor stands: Map "apartment#copy" → {inst, auto, L}. One without a saved place stands in the row beside the floor's own rooms (ownX = their right edge,
// null without any), and to the right of everything when an apartment stands there already: none ever stands on another
function plPlaces(f,ownX){ const out=new Map(), boxes=[], todo=[]; let x=ownX==null?0:ownX+PL_APT_GAP;
  const box=(L,i)=>{ const q=((Math.round(num(i.rot)/90)%2)+2)%2, X=num(i.x), Y=num(i.y); return {x0:X,y0:Y,x1:X+(q?L.h:L.w),y1:Y+(q?L.w:L.h)}; }, on=(a,b)=>Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0)>0.01&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>0.01;
  units.filter(u=>u.floorId===f.id).forEach(u=>{ const L=plUnitLayout(u); if(!L.rooms.length) return; for(let k=0;k<rep(u);k++){ const g=u.id+"#"+k, s=plInstSaved(u,k); out.set(g,s?{inst:s,auto:false,L}:null); if(s) boxes.push(box(L,s)); else todo.push([g,L]); } });
  todo.forEach(([g,L])=>{ let inst={x,y:0,rot:0}; if(boxes.some(b=>on(b,box(L,inst)))) inst={x:Math.max(x,...boxes.map(b=>b.x1+PL_APT_GAP)),y:0,rot:0}; x=inst.x+L.w+PL_APT_GAP; boxes.push(box(L,inst)); out.set(g,{inst,auto:true,L}); });
  return out; }
// items for the geometry: an apartment's rooms, or a floor (its own rooms + every repeat of every apartment)
function plItems(scope){
  if(scope.kind==="unit"){ const u=U(scope.id); if(!u) return {items:[]}; const L=plUnitLayout(u);
    return {items:L.rooms.map(o=>({id:o.r.id,roomId:o.r.id,groupId:u.id,outline:o.outline,auto:o.auto})),layout:L}; }
  if(scope.kind==="floor"){ const f=F(scope.id); if(!f) return {items:[]}; const items=[];
    plPlaceRooms(rooms.filter(r=>r.floorId===f.id&&!r.unitId).sort(plByOrder)).forEach(o=>items.push({id:o.r.id,roomId:o.r.id,groupId:null,outline:pcOutline(o.r,o.place),auto:!!o.auto}));
    const at=plPlaces(f,items.length?pcBBox([].concat(...items.map(i=>i.outline))).x1:null);
    units.filter(u=>u.floorId===f.id).forEach(u=>{ for(let k=0;k<rep(u);k++){ const g=u.id+"#"+k, pl=at.get(g); if(!pl) continue;
        pl.L.rooms.forEach(o=>items.push({id:o.r.id+"@"+g,roomId:o.r.id,groupId:g,unitId:u.id,inst:k,outline:o.outline.map(p=>plBlockPoint(p,pl.L.w,pl.L.h,pl.inst)),auto:pl.auto||o.auto})); } });
    return {items}; }
  return {items:[]};
}
// which plan the tree selection shows
function planScope(){
  if(sel.type==="unit"&&U(sel.id)) return {kind:"unit",id:sel.id};
  if(sel.type==="floor"&&F(sel.id)) return {kind:"floor",id:sel.id};
  if(sel.type==="room"&&R(sel.id)){ const r=R(sel.id); return r.unitId&&U(r.unitId)?{kind:"unit",id:r.unitId,hl:r.id}:{kind:"floor",id:r.floorId,hl:r.id}; }
  return {kind:"project",id:null};
}
// wall settings saved on the floor or apartment (single/double, own dimensions — later tasks)
function plDoc(scope){ return scope.kind==="unit"?U(scope.id):scope.kind==="floor"?F(scope.id):null; }
function plWallOpts(scope){ const d=plDoc(scope); return {thk:plThk(),partyDouble:!P||P.partyDouble!==false,overrides:(d&&d.plan&&d.plan.walls)||{}}; }
const plRoomMap=()=>{ const m={}; rooms.forEach(r=>{ m[r.id]=r; }); return m; };
const plHue=g=>{ let s=0; String(g||"").split("").forEach(c=>{ s=(s*31+c.charCodeAt(0))%360; }); return g?s:210; };
const plF=x=>Math.round(x*1000)/1000;
// the drawing: rooms (coloured by apartment), wall pieces with gaps for doors, windows, names and areas
function plSvg(scope,data){
  const items=data.items; const all=[].concat(...items.map(i=>i.outline)), bb=pcBBox(all), m=plEdit?1.8:1;   // room around the drawing for the dimensions in Edit
  const span=Math.max(bb.x1-bb.x0,bb.y1-bb.y0,4), fs=Math.max(0.18,Math.min(0.6,span/45));
  const boxes=pcBoxes(items,plRoomMap(),Object.assign({},plWallOpts(scope)));
  const vw=bb.x1-bb.x0+2*m, vh=bb.y1-bb.y0+2*m;
  const fit=[bb.x0-m,-(bb.y1+m),vw,vh], vb=plVB[plKey(scope)]||fit; plFit[plKey(scope)]=fit;
  let s="<svg class='pl-svg"+(plEdit?" editing":"")+"' xmlns='http://www.w3.org/2000/svg' style='aspect-ratio:"+plF(vw)+" / "+plF(vh)+"' viewBox='"+vb.map(plF).join(" ")+"' role='img' aria-label='"+h(T("Plan"))+"' data-key='"+h(plKey(scope))+"'>";
  items.forEach(it=>{ const r=R(it.roomId); const on=scope.hl&&scope.hl===it.roomId?" on":"";
    const sid=plSelId(scope,it), picked=plSel&&plSel.kind==="item"&&plSel.id===sid?" picked":"";
    s+="<polygon class='pl-room"+on+picked+(it.auto?" auto":"")+"' data-room='"+h(it.roomId)+"' data-item='"+h(it.id)+"' data-s='"+h(sid)+"' style='--hue:"+plHue(it.groupId)+"' points='"+it.outline.map(p=>plF(p[0])+","+plF(-p[1])).join(" ")+"'><title>"+h(r?r.name:"")+"</title></polygon>"; });
  boxes.forEach(b=>{ if(b.slab||b.z!==0) return; const r=R(b.roomId), full=b.h>=num(r&&r.wallHeightM,2.8)-1e-6||b.kind==="corner";
    s+="<rect class='"+(full?"pl-wall "+b.kind+(b.double?" dbl":""):"pl-win")+"' x='"+plF(-b.len/2)+"' y='"+plF(-b.thk/2)+"' width='"+plF(b.len)+"' height='"+plF(b.thk)+"' transform='translate("+plF(b.x)+" "+plF(-b.y)+") rotate("+plF(-b.ang*180/Math.PI)+")'"+(b.key?" data-wall='"+h(b.key)+"'":"")+(b.key&&plSel&&plSel.kind==="wall"&&plSel.id===b.key?" data-picked='1'":"")+"/>"; });
  items.forEach(it=>{ const r=R(it.roomId); if(!r) return; const b=pcBBox(it.outline), cx=(b.x0+b.x1)/2, cy=-(b.y0+b.y1)/2, nm=T(r.name);
    const f=Math.min(fs,(b.x1-b.x0)*0.9/(0.56*Math.max(4,nm.length)),(b.y1-b.y0)/3);   // the name fits inside its room
    s+="<text class='pl-lbl' x='"+plF(cx)+"' y='"+plF(cy-f*0.15)+"' font-size='"+plF(f)+"'>"+h(nm)+"</text><text class='pl-ar' x='"+plF(cx)+"' y='"+plF(cy+f*1.05)+"' font-size='"+plF(f*0.8)+"'>"+fmt(num(r.floorAreaM2),1)+" m²</text>"; });
  if(typeof plOverlay==="function") s+=plOverlay(scope,data,fs);
  return s+"</svg>";
}
function plTitle(scope){ if(scope.kind==="unit"){ const u=U(scope.id); return [F(u.floorId)&&F(u.floorId).name,u.name].filter(Boolean).join(" › "); } if(scope.kind==="floor") return F(scope.id).name; return P.name; }
// Edit belongs to people who may edit the bill: anyone else (or someone who moved to a project where they may only look) gets view mode
function plGuardEdit(){ if(plEdit&&!plCanEdit()){ plEdit=false; plSel=null; plTool=null; plDimA=null; } }
function plPanel(){
  plGuardEdit(); const scope=planScope();
  let s="<div class='card pl-card'><div class='card-h'><h3>"+h(T("Plan & 3D"))+" · "+h(plTitle(scope))+"</h3><div class='btn-row'>"+
    "<div class='seg pl-seg' role='tablist'><button role='tab' class='"+(plTab==="plan"?"on":"")+"' data-act='plTab' data-v='plan'>"+h(T("Plan"))+"</button><button role='tab' class='"+(plTab==="3d"?"on":"")+"' data-act='plTab' data-v='3d'>3D</button></div>"+
    "<button class='btn ghost small' data-act='plClose'>"+h(T("Back to the list"))+"</button></div></div>";
  if(plTab==="3d") return s+(typeof pl3dPanel==="function"?pl3dPanel(scope):"")+"</div>";
  if(scope.kind==="project") return s+"<p class='pl-pick hint'>"+h(T("Choose a floor or an apartment in the list to see its plan. The 3D view shows the whole building."))+"</p></div>";
  const data=plItems(scope);
  if(!data.items.length) return s+"<p class='hint'>"+h(T("No rooms here yet. Add rooms by dimensions or from a drawing, then they appear on the plan."))+"</p></div>";
  s+="<div class='pl-wrap'>"+plSvg(scope,data)+"</div>";
  s+="<div class='pl-legend small muted'><span><i class='pl-k outside'></i>"+h(T("Outside wall"))+"</span><span><i class='pl-k inside'></i>"+h(T("Inside wall"))+"</span><span><i class='pl-k party'></i>"+h(T("Wall between apartments"))+"</span>"+
    ((data.walled&&typeof wlPairs==="function"?wlPairs(scope).some(w=>w.double):pcWalls(data.items,plWallOpts(scope)).some(w=>w.double))?"<span><i class='pl-k party dbl'></i>"+h(T("Double wall"))+"</span>":"")+   // red = a double wall
    "<span><i class='pl-k win'></i>"+h(T("Window"))+"</span></div>";
  if(data.items.some(i=>i.auto)) s+="<p class='hint'>"+h(T("Rooms typed by dimensions have no place yet, so they are shown side by side. Arrange them in Edit to make the real plan."))+"</p>";
  return s+(typeof plEditBar==="function"?plEditBar(scope,data):"")+"</div>";
}
{ const _rp=renderPanel; renderPanel=function(){ if(P&&plOn===P.id) return plPanel();
    return "<div class='pl-open'><button class='btn ghost' data-act='plOpen'><svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M3 7l9-4 9 4-9 4-9-4z'/><path d='M3 7v10l9 4 9-4V7'/><path d='M12 11v10'/></svg>"+h(T("Plan & 3D"))+"</button></div>"+_rp(); }; }
Object.assign(ACT,{
  plOpen:()=>{ plOn=P&&P.id; plTab="plan"; plEdit=false; plSel=null; plTool=null; plDimA=null; render(); },   // the plan always opens in view mode
  plClose:()=>{ plOn=null; render(); },
  plTab:d=>{ plTab=d.v==="3d"?"3d":"plan"; render(); }
});
["plOpen","plClose","plTab"].forEach(a=>RO_ACTS.add(a));

/* ---------- v3.1 Task 3: zoom/pan for everyone; Edit mode (Revit-style) for people who may edit the bill ---------- */
let plEdit=false, plSel=null, plTool=null, plDimA=null, plDims=[], plOwn=[];
const plVB={}, plFit={};
const plKey=scope=>scope.kind+":"+(scope.id||"");
//@{full
function plCanEdit(){ return !!(canWrite&&baseCanWrite&&!adminViewing&&!sharedMode&&view!=="worker"&&(typeof hasPerm!=="function"||hasPerm("boqEdit"))); }
//@}
//@{boq
function plCanEdit(){ return !!(canWrite&&baseCanWrite&&!adminViewing&&!sharedMode); }
//@}
// on a floor plan an apartment moves as one block; elsewhere each room moves on its own
const plSelId=(scope,it)=>scope.kind==="floor"&&it.groupId?it.groupId:it.id;
function plSelectables(scope,items){
  if(scope.kind!=="floor") return items.map(it=>({id:it.id,outline:it.outline,roomId:it.roomId}));
  const g={}, out=[]; items.forEach(it=>{ if(it.groupId){ (g[it.groupId]=g[it.groupId]||[]).push(it); } else out.push({id:it.id,outline:it.outline,roomId:it.roomId}); });
  Object.keys(g).forEach(k=>{ const b=pcBBox([].concat(...g[k].map(i=>i.outline))); out.push({id:k,group:true,unitId:g[k][0].unitId,inst:g[k][0].inst,outline:[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]]}); });
  return out;
}
// walls that may be moved here: all walls of an apartment plan; on a floor only walls between rooms that are not in an apartment
function plWallMovable(scope,w){ return scope.kind==="unit"||w.groups.every(g=>!g); }
const plMid=w=>[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2];
const plFmt=v=>nf(v,2,2);   // measurements always with 2 decimals (5.50)
function plDimSvg(d,i,cls,fs,act){ const a=d.from, b=d.to, mx=(a[0]+b[0])/2, my=-(a[1]+b[1])/2, t=plFmt(d.value);
  return "<g class='pl-dim "+cls+"'"+(act?" data-act='"+act+"' data-i='"+i+"' role='button' tabindex='0'":"")+"><line x1='"+plF(a[0])+"' y1='"+plF(-a[1])+"' x2='"+plF(b[0])+"' y2='"+plF(-b[1])+"'/>"+
    "<rect x='"+plF(mx-fs*0.32*t.length)+"' y='"+plF(my-fs*0.62)+"' width='"+plF(fs*0.64*t.length)+"' height='"+plF(fs*1.24)+"' rx='"+plF(fs*0.3)+"'/><text x='"+plF(mx)+"' y='"+plF(my)+"' font-size='"+plF(fs)+"'>"+t+"</text></g>"; }
function plOverlay(scope,data,fs){
  const items=data.items, walls=pcWalls(items,plWallOpts(scope)); let s=""; plDims=[]; plOwn=[];
  // your own dimensions (always shown; typed into in Edit)
  const doc=plDoc(scope); ((doc&&doc.plan&&doc.plan.dims)||[]).forEach((dm,i)=>{ const A=walls.find(w=>w.key===dm.a), B=walls.find(w=>w.key===dm.b); if(!A||!B) return;
    if(Math.abs(Math.abs(pcDot2(A.n,B.n))-1)>1e-3) return; const ma=plMid(A), mb=plMid(B), sgn=pcDot2([mb[0]-ma[0],mb[1]-ma[1]],A.n), v=Math.abs(sgn);
    const d={from:ma,to:[ma[0]+A.n[0]*sgn,ma[1]+A.n[1]*sgn],value:v,i,A,B}; plOwn.push(d); s+=plDimSvg(d,plOwn.length-1,"own",fs*0.9,plEdit?"plOwnDim":""); });
  if(!plEdit) return s;
  if(plSel&&plSel.kind==="item"){ const sels=plSelectables(scope,items), it=sels.find(x=>x.id===plSel.id);
    if(it){ const b=pcBBox(it.outline); s+="<rect class='pl-selbox' x='"+plF(b.x0)+"' y='"+plF(-b.y1)+"' width='"+plF(b.x1-b.x0)+"' height='"+plF(b.y1-b.y0)+"'/>";
      pcTempDims(sels,it.id).forEach(d=>{ const off=d.kind==="size"?(d.axis==="x"?-0.6:-0.6):0; const dd=Object.assign({},d);
        if(d.kind==="size"){ dd.from=d.axis==="x"?[d.from[0],d.from[1]+off]:[d.from[0]+off,d.from[1]]; dd.to=d.axis==="x"?[d.to[0],d.to[1]+off]:[d.to[0]+off,d.to[1]]; }
        const editable=d.kind==="gap"||!it.group; plDims.push(Object.assign({},d,{sel:it})); s+=plDimSvg(dd,plDims.length-1,"tmp"+(editable?"":" ro"),fs*0.85,editable?"plDim":""); }); } }
  if(plSel&&plSel.kind==="wall"){ const w=walls.find(x=>x.key===plSel.id);
    if(w&&plWallMovable(scope,w)) w.ids.forEach((id,k)=>{ const it=items.find(i=>i.id===id); if(!it) return; const b=pcBBox(it.outline), m=plMid(w), ax=Math.abs(w.n[0])>0.5?"x":"y";
      const ext=ax==="x"?b.x1-b.x0:b.y1-b.y0, from=ax==="x"?[b.x0,m[1]]:[m[0],b.y0], to=ax==="x"?[b.x1,m[1]]:[m[0],b.y1];
      plDims.push({kind:"across",value:pcR2(ext),wall:w,side:k,from,to}); s+=plDimSvg({from,to,value:ext},plDims.length-1,"tmp",fs*0.85,"plDim"); }); }
  if(plTool==="dim"&&plDimA){ const A=walls.find(w=>w.key===plDimA); if(A) s+="<line class='pl-pickwall' x1='"+plF(A.a[0])+"' y1='"+plF(-A.a[1])+"' x2='"+plF(A.b[0])+"' y2='"+plF(-A.b[1])+"'/>"; }
  return s;
}
const pcDot2=(a,b)=>a[0]*b[0]+a[1]*b[1], pcR2=x=>Math.round(x*1e6)/1e6;
function plEditBar(scope,data){
  if(!plCanEdit()) return "";
  let s="<div class='pl-tools btn-row'><button class='btn small"+(plEdit?"":" ghost")+"' data-act='plEdit' aria-pressed='"+(plEdit?"true":"false")+"'>"+h(T(plEdit?"Done editing":"Edit"))+"</button>";
  if(plEdit){ s+="<button class='btn ghost small' data-act='plRot'"+(plSel&&plSel.kind==="item"?"":" disabled")+">"+h(T("Turn 90°"))+"</button>"+
    "<button class='btn small"+(plTool==="dim"?"":" ghost")+"' data-act='plTool' data-v='dim'>"+h(T("Add dimension"))+"</button>"+
    (typeof plHallBtn==="function"?plHallBtn(scope):"")+
    "<button class='btn ghost small' data-act='plFitView'>"+h(T("Fit"))+"</button>"+(typeof plWallTools==="function"?plWallTools(scope,data):"")+"</div>";
    s+="<p class='hint pl-help'>"+h(T(plTool==="dim"?(plDimA?"Now click the second wall.":"Click the first wall of the dimension."):plTouchHelp(scope.kind==="floor"?"Drag an apartment or a room to move it. Click a number to type a new value. Rooms inside an apartment are arranged in the apartment's own plan.":"Drag a room to move it, or a wall to make rooms bigger or smaller. Click a number to type a new value.")))+"</p>"; }
  else s+="<button class='btn ghost small' data-act='plFitView'>"+h(T("Fit"))+"</button></div>";
  return s;
}
// on a touch screen the help under the tools tells the tap that has to come first
const plTouchHelp=s=>{ let t=false; try{ t=matchMedia("(pointer:coarse)").matches; }catch(e){} return t?"Tap a room, wall, door or window to choose it, then drag it. Slide one finger anywhere else to move the picture.":s; };
// what to save so that nothing jumps: every room/apartment still shown "side by side" is saved where it is now
function plFreeze(scope,items){
  const out={rooms:{},units:{}};
  if(scope.kind==="unit"){ const L=plUnitLayout(U(scope.id)); L.rooms.forEach(o=>{ if(o.auto) out.rooms[o.r.id]={plan:{x:o.place.x,y:o.place.y,rot:o.place.rot||0}}; }); }
  else if(scope.kind==="floor"){ items.forEach(it=>{ if(!it.groupId&&it.auto){ const b=pcBBox(it.outline); out.rooms[it.roomId]={plan:{x:pcR2(b.x0),y:pcR2(b.y0),rot:0}}; } });
    units.filter(u=>u.floorId===scope.id).forEach(u=>{ const L=plUnitLayout(u), insts=[]; let any=false;
      for(let k=0;k<rep(u);k++){ const it=items.find(i=>i.groupId===u.id+"#"+k); const saved=plInstSaved(u,k);
        if(saved) insts.push(saved); else if(it){ any=true; const b=pcBBox([].concat(...items.filter(i=>i.groupId===u.id+"#"+k).map(i=>i.outline))); insts.push({x:pcR2(b.x0),y:pcR2(b.y0),rot:0}); } }
      if(any&&L.rooms.length) out.units[u.id]=insts; }); }
  return out;
}
async function plSave(fr){
  if(!plCanEdit()) return;   // nothing is written for someone who may not edit
  for(const id of Object.keys(fr.rooms)) await updateRoom(id,fr.rooms[id]);
  for(const id of Object.keys(fr.units)){ const u=U(id); if(!u) continue; u.planInst=fr.units[id]; await pdoc("units",id).update({planInst:fr.units[id]}); }
}
// the saved place of a room (in its own plan) as it is shown now
function plPlaceOf(scope,roomId){ const r=R(roomId); if(!r) return null; if(r.plan) return Object.assign({rot:0},r.plan);
  if(scope.kind==="unit"){ const o=plUnitLayout(U(scope.id)).rooms.find(x=>x.r.id===roomId); return o?Object.assign({},o.place):null; }
  const it=plItems(scope).items.find(i=>i.roomId===roomId&&!i.groupId); if(!it) return null; const b=pcBBox(it.outline); return {x:b.x0,y:b.y0,rot:0}; }
function plInstOf(u,k,items){ const s=plInstSaved(u,k); if(s) return Object.assign({rot:0},s); const b=pcBBox([].concat(...items.filter(i=>i.groupId===u.id+"#"+k).map(i=>i.outline))); return {x:b.x0,y:b.y0,rot:0}; }
// move a room or an apartment block by dx, dy (metres)
async function plMoveSel(scope,id,dx,dy,rotBy){
  const items=plItems(scope).items, fr=plFreeze(scope,items);
  if(scope.kind==="floor"&&id.indexOf("#")>0){ const [uid,k]=id.split("#"), u=U(uid); if(!u) return;
    const insts=(fr.units[uid]||(u.planInst||[]).slice()); for(let j=0;j<rep(u);j++) if(!fr.units[uid]||!insts[j]) insts[j]=plInstOf(u,j,items);
    const p=insts[+k]; insts[+k]={x:pcR2(p.x+dx),y:pcR2(p.y+dy),rot:((p.rot||0)+(rotBy||0))%360}; fr.units[uid]=insts; }
  else { const roomId=(items.find(i=>i.id===id)||{}).roomId||id, p=plPlaceOf(scope,roomId); if(!p) return; fr.rooms[roomId]={plan:{x:pcR2(p.x+dx),y:pcR2(p.y+dy),rot:((p.rot||0)+(rotBy||0))%360}}; }
  await plSave(fr);
}
// move a wall (pcMoveWall) and save the rooms that change
async function plMoveWall(scope,wallKey,delta){
  const items=plItems(scope).items, w=pcWalls(items,plWallOpts(scope)).find(x=>x.key===wallKey); if(!w||!plWallMovable(scope,w)) return;
  const fr=plFreeze(scope,items); const its=items.map(i=>({id:i.id,roomId:i.roomId,groupId:i.groupId,outline:i.outline}));
  const roomsM={}, places={}; items.forEach(i=>{ roomsM[i.roomId]=R(i.roomId); const b=pcBBox(i.outline); places[i.roomId]=Object.assign({},plPlaceOf(scope,i.roomId)||{},{rot:(plPlaceOf(scope,i.roomId)||{}).rot||0}); });
  // the outlines are in this plan's coordinates; a room's own place may be offset (apartment layout starts at 0,0)
  const off=scope.kind==="unit"?plUnitLayout(U(scope.id)).origin:[0,0];
  pcMoveWall(w,its,roomsM,places,delta).forEach(pt=>{ const p=Object.assign({},pt.patch); p.plan={x:pcR2(p.plan.x+off[0]),y:pcR2(p.plan.y+off[1]),rot:p.plan.rot}; fr.rooms[pt.roomId]=Object.assign(fr.rooms[pt.roomId]||{},p); });
  await plSave(fr);
}
// snapping: line up with the other rooms' sides, with or without a wall's thickness between, else to 5 cm
function plSnap(box,others,dx,dy){ const T=plThk(), gaps=[0,T.inside,T.leaf*2+T.gap,T.outside], lim=0.25; let bx=null, by=null;
  const nb={x0:box.x0+dx,x1:box.x1+dx,y0:box.y0+dy,y1:box.y1+dy};
  others.forEach(o=>{ const ovY=o.y0<nb.y1+lim&&o.y1>nb.y0-lim, ovX=o.x0<nb.x1+lim&&o.x1>nb.x0-lim;
    if(ovY){ gaps.forEach(g=>{ [[o.x1+g-nb.x0],[o.x0-g-nb.x1]].forEach(([a])=>{ if(Math.abs(a)<=lim&&(bx===null||Math.abs(a)<Math.abs(bx))) bx=a; }); });
      [o.y0-nb.y0,o.y1-nb.y1].forEach(a=>{ if(Math.abs(a)<=lim&&(by===null||Math.abs(a)<Math.abs(by))) by=a; }); }
    if(ovX){ gaps.forEach(g=>{ [o.y1+g-nb.y0,o.y0-g-nb.y1].forEach(a=>{ if(Math.abs(a)<=lim&&(by===null||Math.abs(a)<Math.abs(by))) by=a; }); });
      [o.x0-nb.x0,o.x1-nb.x1].forEach(a=>{ if(Math.abs(a)<=lim&&(bx===null||Math.abs(a)<Math.abs(bx))) bx=a; }); } });
  const r5=v=>Math.round(v/0.05)*0.05;
  return [bx!==null?pcR2(dx+bx):pcR2(r5(dx)), by!==null?pcR2(dy+by):pcR2(r5(dy))];
}
// pointer handling on the drawing: wheel/pinch zoom, drag to pan, and in Edit drag rooms, apartments and walls
function plBind(){
  const svg=document.querySelector("svg.pl-svg"); if(!svg||svg.__b) return; svg.__b=1;
  const key=svg.dataset.key, scope=planScope(); const vb=()=>svg.getAttribute("viewBox").split(/\s+/).map(Number), setVB=v=>{ svg.setAttribute("viewBox",v.map(plF).join(" ")); plVB[key]=v; };
  const toPlan=e=>{ const m=svg.getScreenCTM(); if(!m) return [0,0]; const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()); return [p.x,-p.y]; };
  const scale=()=>{ const m=svg.getScreenCTM(); return m?1/m.a:1; };
  svg.addEventListener("wheel",e=>{ e.preventDefault(); const v=vb(), p=toPlan(e), f=e.deltaY>0?1.15:1/1.15; setVB([p[0]-(p[0]-v[0])*f, -p[1]-(-p[1]-v[1])*f, v[2]*f, v[3]*f]); },{passive:false});
  const pts=new Map(); let drag=null, pinch=null, held=null;
  // a drag that must not be carried out (the system took the touch away, or a second finger came down): what was shown goes back, nothing is saved
  const drop=()=>{ const d=drag; drag=null; if(!d) return; if(d.kind==="hall"&&d.el) d.el.remove(); else if(d.kind==="wall"&&d.el) d.el.setAttribute("transform",d.orig); else (d.els||[d.el]).forEach(el=>{ if(el) el.removeAttribute("transform"); }); };
  // what a pointer that comes down on t takes hold of; the picture when it is nothing that moves
  const grab=(e,t,p)=>{ const walled=svg.classList.contains("walled");
    if(plEdit&&walled&&typeof wlDown==="function"){ const d2=wlDown(e,t,p,svg); if(d2) return d2; }
    if(plEdit&&!walled&&plTool==="hall"){ const r=document.createElementNS("http://www.w3.org/2000/svg","rect"); r.setAttribute("class","pl-hallbox"); svg.appendChild(r); return {kind:"hall",start:p,end:p,el:r}; }
    if(plEdit&&!walled&&plTool!=="dim"&&t.classList&&t.classList.contains("pl-room")){ const sid=t.dataset.s; return {kind:"item",id:sid,start:p,els:[...svg.querySelectorAll("[data-s='"+CSS.escape(sid)+"']")],dx:0,dy:0}; }
    if(plEdit&&!walled&&t.dataset&&t.dataset.wall&&t.classList.contains("pl-wall")) return {kind:"wall",id:t.dataset.wall,start:p,el:t,orig:t.getAttribute("transform")||"",d:0};
    return {kind:"pan",start:[e.clientX,e.clientY],v:vb(),moved:false,target:t}; };
  svg.addEventListener("pointerdown",e=>{ const num=e.target.closest&&e.target.closest("[data-act]"); if(num&&e.pointerType==="mouse") return;   // numbers and buttons get their own click
    if(!num) svg.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),v:vb()}; held=null; drop(); return; }
    if(num){ held=[e.clientX,e.clientY]; return; }   // a finger on a number: lifted it is a tap on it; sliding, see slideOn
    drag=grab(e,e.target,toPlan(e)); });
  // a finger moves only what a tap has chosen before, when it comes down on it or within reach (a door in the chosen wall, the numbers that begin at its middle);
  // on anything else it moves the picture, and lifted within 10 px it is a tap on what it came down on
  const moves=d=>d.wl?/^move/.test(d.wl):d.kind==="item"||d.kind==="wall", isOn=d=>(d.els||[d.el]).some(el=>el.matches(".picked,[data-picked]")), at0=at=>({clientX:at[0],clientY:at[1]});
  const under=(x,y)=>document.elementsFromPoint(x,y).filter(el=>svg.contains(el)&&!el.closest("[data-act]"));
  const reach=(at,rings)=>{ for(const r of rings) for(let k=0;k<(r?8:1);k++){ const t=under(at[0]+r*Math.cos(k*Math.PI/4),at[1]+r*Math.sin(k*Math.PI/4)).find(el=>el.closest(".picked,[data-picked]")); if(t) return t; } return null; };
  const byFinger=(d,at,rings)=>{ if(moves(d)?isOn(d):d.kind!=="pan") return d; const t=reach(at,rings), q=t&&grab(at0(at),t,toPlan(at0(at))); return Object.assign(q&&moves(q)&&isOn(q)?q:{kind:"pan",start:at,v:vb(),moved:false},{tap:d}); };
  svg.addEventListener("pointerdown",e=>{ if(e.pointerType!=="touch"||!drag||pts.size!==1) return; const at=[e.clientX,e.clientY]; drag=byFinger(drag,at,[0,10]); drag.at=at; });
  // a finger that came down on a number and slides moves the same things, as if the number were not there …
  const slideOn=(e,at)=>{ svg.setPointerCapture(e.pointerId); const d=byFinger(grab(at0(at),under(at[0],at[1])[0]||svg,toPlan(at0(at))),at,[0,10,20]); delete d.tap; d.num=1; return d; };
  // … and is no tap on that number, however short the slide was
  const noTap=()=>{ const f=e=>{ if(e.target.closest&&e.target.closest("svg.pl-svg [data-act]")){ e.stopPropagation(); e.preventDefault(); } }; window.addEventListener("click",f,true); setTimeout(()=>window.removeEventListener("click",f,true),350); };
  svg.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(drag&&drag.at&&Math.hypot(e.clientX-drag.at[0],e.clientY-drag.at[1])>10) drag.at=null;   // no longer a tap
    if(held&&pts.size===1&&Math.hypot(e.clientX-held[0],e.clientY-held[1])>10){ const at=held; held=null; drag=slideOn(e,at); }
    if(pinch&&pts.size===2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(d>0){ const f=pinch.d/d, v=pinch.v, cx=v[0]+v[2]/2, cy=v[1]+v[3]/2; setVB([cx-v[2]*f/2,cy-v[3]*f/2,v[2]*f,v[3]*f]); } return; }
    if(!drag) return;
    if(drag.kind==="pan"){ const s=scale(), dx=(e.clientX-drag.start[0])*s, dy=(e.clientY-drag.start[1])*s; if(Math.abs(dx)+Math.abs(dy)>0.01) drag.moved=true; setVB([drag.v[0]-dx,drag.v[1]-dy,drag.v[2],drag.v[3]]); return; }
    const p=toPlan(e);
    if(drag.wl){ wlMove(drag,p); return; }
    if(drag.kind==="item"){ drag.dx=p[0]-drag.start[0]; drag.dy=p[1]-drag.start[1]; drag.els.forEach(el=>el.setAttribute("transform","translate("+plF(drag.dx)+" "+plF(-drag.dy)+")")); return; }
    if(drag.kind==="hall"){ drag.end=p; const x0=Math.min(p[0],drag.start[0]), x1=Math.max(p[0],drag.start[0]), y0=Math.min(p[1],drag.start[1]), y1=Math.max(p[1],drag.start[1]);
      drag.el.setAttribute("x",plF(x0)); drag.el.setAttribute("y",plF(-y1)); drag.el.setAttribute("width",plF(x1-x0)); drag.el.setAttribute("height",plF(y1-y0)); return; }
    if(drag.kind==="wall"){ const w=pcWalls(plItems(scope).items,plWallOpts(scope)).find(x=>x.key===drag.id); if(!w) return; drag.n=w.n; drag.d=(p[0]-drag.start[0])*w.n[0]+(p[1]-drag.start[1])*w.n[1];
      drag.el.setAttribute("transform","translate("+plF(w.n[0]*drag.d)+" "+plF(-w.n[1]*drag.d)+") "+drag.orig); } });
  const up=e=>{ pts.delete(e.pointerId); held=null; if(pts.size<2) pinch=null; if(!drag||pts.size) return; let d=drag; drag=null; if(d.num) noTap();
    if(d.at){ if(d.kind==="pan"){ d.moved=false; setVB(d.v); } else if(d.tap){ drag=d; drop(); } d=d.tap||d; ["dx","dy","d","ds"].forEach(k=>{ if(k in d) d[k]=0; }); if(d.end) d.end=d.start; }   // a tap: fingers tremble
    if(busy&&(d.kind==="hall"||Math.hypot(d.dx||0,d.dy||0,d.d||0,d.ds||0)>=0.03)){ drag=d; drop(); stillBusy(); return; }   // during a save a finger may move the picture and choose; only a change is refused
    if(d.wl){ wlUp(d,e); return; }
    if(d.kind==="pan"){ if(!d.moved&&plEdit){ if(plTool==="dim"){ const t=d.target; if(t&&t.dataset&&t.dataset.wall) plPickDimWall(scope,t.dataset.wall); return; } if(plSel){ plSel=null; render(); } } return; }
    if(d.kind==="hall"){ if(d.el) d.el.remove(); const r5=v=>pcR2(Math.round(v/0.05)*0.05);
      const dx=Math.abs(d.end[0]-d.start[0]), dy=Math.abs(d.end[1]-d.start[1]);
      if(dx<0.2&&dy<0.2){ const out=pcFreeSpace(plItems(scope).items,d.start,plThk().inside); if(!out){ toast(T("The space isn't closed — draw a rectangle instead.")); return; } plMakeRoom(scope,out); return; }
      const x0=r5(Math.min(d.start[0],d.end[0])), x1=r5(Math.max(d.start[0],d.end[0])), y0=r5(Math.min(d.start[1],d.end[1])), y1=r5(Math.max(d.start[1],d.end[1]));
      if(x1-x0<0.3||y1-y0<0.3){ toast(T("Draw a bigger rectangle.")); return; } plMakeRoom(scope,[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]); return; }
    if(d.kind==="item"){ if(Math.hypot(d.dx,d.dy)<0.03){ d.els.forEach(el=>el.removeAttribute("transform")); plSel={kind:"item",id:d.id}; render(); return; }
      const sels=plSelectables(scope,plItems(scope).items), me=sels.find(x=>x.id===d.id); if(!me) return render();
      const [sx,sy]=plSnap(pcBBox(me.outline),sels.filter(x=>x.id!==d.id).map(x=>pcBBox(x.outline)),d.dx,d.dy); plSel={kind:"item",id:d.id};
      guard(async()=>{ await plMoveSel(scope,d.id,sx,sy,0); render(); }); return; }
    if(d.kind==="wall"){ if(Math.abs(d.d)<0.03){ if(d.el) d.el.setAttribute("transform",d.orig); if(plTool==="dim"){ plPickDimWall(scope,d.id); return; } plSel={kind:"wall",id:d.id}; render(); return; }
      const delta=pcR2(Math.round(d.d/0.05)*0.05); guard(async()=>{ await plMoveWall(scope,d.id,delta); render(); }); } };
  svg.addEventListener("pointerup",up); svg.addEventListener("pointercancel",e=>{ pts.delete(e.pointerId); held=null; if(pts.size<2) pinch=null; drop(); });
}
function plPickDimWall(scope,key){
  if(!plDimA){ plDimA=key; render(); return; }
  if(plDimA===key) return; if(busy) return stillBusy(); const a=plDimA; plDimA=null; plTool=null;
  const doc=plDoc(scope); if(!doc) return; const plan=Object.assign({},doc.plan||{}); plan.dims=(plan.dims||[]).concat([{a,b:key}]);
  guard(async()=>{ doc.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",doc.id).update({plan}); render(); });
}
async function plAskNumber(title,value,hint){ const f=await openModal({title,ok:T("Save"),fields:[{name:"v",label:T("Metres"),type:"number",step:"0.01",value:String(Math.round(((+value)||0)*100)/100),hint}]}); if(!f) return null; const v=parseFloat(String(f.v).replace(",",".")); return isFinite(v)?v:(String(f.v).trim()===""?"":null); }
{ const _r=render; render=function(){ _r(); try{ plBind(); }catch(e){ console.error(e); } }; }
document.addEventListener("keydown",e=>{ if(!plEdit||!plSel||plSel.kind!=="item"||!P||plOn!==P.id) return; const tg=e.target&&e.target.tagName; if(tg==="INPUT"||tg==="TEXTAREA"||tg==="SELECT"||document.querySelector(".modal")) return;
  const m={ArrowLeft:[-0.05,0],ArrowRight:[0.05,0],ArrowUp:[0,0.05],ArrowDown:[0,-0.05]}[e.key]; if(!m) return; e.preventDefault(); const scope=planScope(); guard(async()=>{ await plMoveSel(scope,plSel.id,m[0],m[1],0); render(); }); });
Object.assign(ACT,{
  plEdit:()=>{ if(!plEdit&&!plCanEdit()) return; plEdit=!plEdit; plSel=null; plTool=null; plDimA=null; render(); },
  plTool:d=>{ plTool=plTool===d.v?null:d.v; plDimA=null; if(plTool) plSel=null; render(); },   // a tool clears the selection so its numbers don't cover the walls
  plFitView:()=>{ const k=plKey(planScope()); delete plVB[k]; render(); },
  plRot:async()=>{ if(!plCanEdit()) return; if(!plSel||plSel.kind!=="item") return; const scope=planScope(); await plMoveSel(scope,plSel.id,0,0,90); render(); },
  plDim:async d=>{ if(!plCanEdit()) return; const dm=plDims[+d.i]; if(!dm) return; const scope=planScope();
    if(dm.kind==="across"){ const v=await plAskNumber(T("Room size across this wall"),dm.value); if(v===null||v==="") return; const delta=pcR2(v-dm.value)*(dm.side===0?1:-1); if(Math.abs(delta)<1e-6) return; await plMoveWall(scope,dm.wall.key,delta); render(); return; }
    const v=await plAskNumber(T(dm.kind==="size"?(dm.axis==="x"?"Length":"Width"):"Distance to the next room"),dm.value); if(v===null||v==="") return; const ch=pcR2(v-dm.value); if(Math.abs(ch)<1e-6) return;
    if(dm.kind==="gap"){ const s=dm.side==="min"?ch:-ch; await plMoveSel(scope,dm.sel.id,dm.axis==="x"?s:0,dm.axis==="y"?s:0,0); render(); return; }
    // size: the far side moves; a wall it shares with a neighbour moves too (the neighbour gets smaller or bigger)
    const items=plItems(scope).items, walls=pcWalls(items,plWallOpts(scope)), it=items.find(i=>i.id===dm.sel.id); if(!it) return; const b=pcBBox(it.outline);
    const far=walls.filter(w=>w.kind!=="outside"&&w.ids.includes(it.id)&&(dm.axis==="x"?Math.abs(w.a[0]-w.b[0])<1e-6&&w.a[0]>b.x1-0.5:Math.abs(w.a[1]-w.b[1])<1e-6&&w.a[1]>b.y1-0.5));
    if(far.length){ const w=far[0]; await plMoveWall(scope,w.key,w.ids[0]===it.id?ch:-ch); render(); return; }
    const own=walls.find(w=>w.kind==="outside"&&w.ids[0]===it.id&&(dm.axis==="x"?Math.abs(w.a[0]-w.b[0])<1e-6&&Math.abs(w.a[0]-b.x1)<1e-6:Math.abs(w.a[1]-w.b[1])<1e-6&&Math.abs(w.a[1]-b.y1)<1e-6));
    if(own){ await plMoveWall(scope,own.key,ch); render(); } },
  plOwnDim:async d=>{ if(!plCanEdit()) return; const dm=plOwn[+d.i]; if(!dm) return; const scope=planScope(), doc=plDoc(scope);
    const v=await plAskNumber(T("Dimension"),dm.value,T("Leave empty to remove this dimension.")); if(v===null) return;
    if(v===""){ const plan=Object.assign({},doc.plan||{}); plan.dims=(plan.dims||[]).filter((x,k)=>k!==dm.i); doc.plan=plan; await pdoc(scope.kind==="unit"?"units":"floors",doc.id).update({plan}); render(); return; }
    const ch=pcR2(v-dm.value); if(Math.abs(ch)<1e-6) return; const mb=plMid(dm.B), ma=plMid(dm.A), s=Math.sign(pcDot2([mb[0]-ma[0],mb[1]-ma[1]],dm.B.n))||1;
    if(!plWallMovable(scope,dm.B)){ toast(T("This wall belongs to an apartment: change it in the apartment's own plan.")); return; }
    await plMoveWall(scope,dm.B.key,ch*s); render(); }
});
["plFitView"].forEach(a=>RO_ACTS.add(a));

/* ---------- v3.1 Task 4: halls and other rooms made from the empty space ---------- */
function plHallBtn(scope){ return "<button class='btn small"+(plTool==="hall"?"":" ghost")+"' data-act='plTool' data-v='hall'>"+h(T("Make a room here"))+"</button>"; }
async function plMakeRoom(scope,outline){
  if(!plCanEdit()) return;
  const types=Object.keys(ROOM_TYPES).filter(k=>k!=="other").concat(["other"]).map(k=>({value:k,label:T(ROOM_TYPES[k].label)}));
  const f=await openModal({title:T("Make a room here"),ok:T("Add room"),message:T("Area")+" <b>"+fmt(Math.abs(pcArea(outline)),2)+" m²</b>",fields:[
    {name:"name",label:T("Room name"),value:T("Hall")},{name:"type",label:T("Room type"),type:"select",value:"corridor",options:types},
    {name:"tpl",label:T("Add typical materials for this room type"),type:"select",value:"yes",options:[{value:"yes",label:T("Yes, fill typical items")},{value:"no",label:T("No, I'll add them")}]}]});
  if(!f||!String(f.name||"").trim()) return;
  guard(async()=>{ const items=plItems(scope).items; await plSave(plFreeze(scope,items));
    const b=pcBBox(outline), off=scope.kind==="unit"?plUnitLayout(U(scope.id)).origin:[0,0], o=pcCCW(outline);
    const data={name:String(f.name).trim(),type:ROOM_TYPES[f.type]?f.type:"corridor",floorId:scope.kind==="unit"?U(scope.id).floorId:scope.id,unitId:scope.kind==="unit"?scope.id:null,
      shape:"polygon",polygon:o.map(p=>[pcR2(p[0]-b.x0),pcR2(p[1]-b.y0)]),plan:{x:pcR2(b.x0+off[0]),y:pcR2(b.y0+off[1]),rot:0},
      floorAreaM2:pcR2(Math.abs(pcArea(o))),wallPerimeterM:pcR2(pcPerim(o)),lengthM:pcR2(b.x1-b.x0),widthM:pcR2(b.y1-b.y0),
      wallHeightM:num(P.wallHeightDefault,2.8),source:"plan",openings:[]};
    const id=await createRoom(pickedType(data)); if(f.tpl==="yes") await applyTemplate(id,true);
    plTool=null; plSel={kind:"item",id:scope.kind==="floor"?id:id}; await refreshTotals(); render(); toast(T("Room added")+": "+data.name); });
}
//@{full

/* ---------- v3.1 Task 7: the site app — look at the plan and the 3D view (no editing, no prices) ---------- */
let plWkSel=null;
// run fn with the site copy standing in for the project (synchronously; everything is put back)
function plWith(fn){ const d=view==="worker"&&wk&&wk.data; if(!d) return fn();
  const keep={P,floors,units,rooms,sel};
  try{ P={id:"wk:"+wk.key,name:d.name,partyDouble:d.partyDouble!==false,wallThk:d.wallThk||null,wallHeightDefault:d.wallHeightDefault||2.8};
    floors=(d.floors||[]).map(x=>Object.assign({},x)); units=(d.units||[]).map(x=>Object.assign({},x)); rooms=(d.rooms||[]).map(x=>Object.assign({},x));
    if(!plWkSel) plWkSel=floors.length?{type:"floor",id:floors[0].id}:{type:"project",id:null};
    sel=plWkSel; return fn(); }
  finally{ P=keep.P; floors=keep.floors; units=keep.units; rooms=keep.rooms; sel=keep.sel; } }
function plWkPanel(){ plEdit=false; return plWith(()=>{ const scope=planScope();
  const opts=[{v:"project:",l:T("Whole building")}]; floors.forEach(f=>{ opts.push({v:"floor:"+f.id,l:f.name}); units.filter(u=>u.floorId===f.id).forEach(u=>opts.push({v:"unit:"+u.id,l:f.name+" › "+u.name})); });
  const cur=(sel.type||"project")+":"+(sel.id||"");
  let s="<div class='card pl-card'><div class='card-h'><label class='fld w-lg'><span>"+h(T("Show"))+"</span><select data-chg='plWkSel'>"+opts.map(o=>"<option value='"+h(o.v)+"'"+(o.v===cur?" selected":"")+">"+h(o.l)+"</option>").join("")+"</select></label>"+
    "<div class='seg pl-seg' role='tablist'><button role='tab' class='"+(plTab==="plan"?"on":"")+"' data-act='plTab' data-v='plan'>"+h(T("Plan"))+"</button><button role='tab' class='"+(plTab==="3d"?"on":"")+"' data-act='plTab' data-v='3d'>3D</button></div></div>";
  if(plTab==="3d") return s+pl3dPanel(scope)+"</div>";
  if(scope.kind==="project") return s+"<p class='pl-pick hint'>"+h(T("Choose a floor or an apartment to see its plan. The 3D view shows the whole building."))+"</p></div>";
  const data=plItems(scope); if(!data.items.length) return s+"<p class='hint'>"+h(T("No rooms here yet."))+"</p></div>";
  return s+"<div class='pl-wrap'>"+plSvg(scope,data)+"</div><div class='btn-row pl-tools'><button class='btn ghost small' data-act='plFitView'>"+h(T("Fit"))+"</button></div></div>"; }); }
{ const _wt=wkTabs; wkTabs=function(){ const keep=wk.tab; const t=_wt(); wk.tab=keep;
    if(wk&&wk.data&&(wk.data.rooms||[]).length) t.push(["plan3d","Plan & 3D"]);
    if(!t.some(x=>x[0]===wk.tab)) wk.tab=t[0][0]; return t; }; }
{ const _rw=renderWorker; renderWorker=function(){ if(!(wk&&wk.tab==="plan3d")) return _rw();
    const s=_rw(), i=s.indexOf("<div class='seg' role='tablist'>"), j=i<0?-1:s.indexOf("</div>",i); if(j<0) return s;
    return s.slice(0,j+6)+plWkPanel()+"</div>"; }; }
Object.assign(CHG,{ plWkSel:el=>{ const [type,id]=String(el.value).split(":"); plWkSel={type:type||"project",id:id||null}; render(); } });
RO_CHG.add("plWkSel");

//@}