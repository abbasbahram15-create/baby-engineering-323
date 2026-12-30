/* ============================================================
   v3.1 — plan and 3D: pure geometry (no page, no database).
   Also loadable by Node for the unit tests (tests/plan_core.test.js).
   Metres; x to the right, y up. Outlines are lists of [x,y].
   ============================================================ */
const pcR=x=>{ const v=Math.round((Number(x)||0)*1e6)/1e6; return v===0?0:v; };
const pcSub=(a,b)=>[a[0]-b[0],a[1]-b[1]], pcAdd=(a,b)=>[a[0]+b[0],a[1]+b[1]], pcMul=(a,k)=>[a[0]*k,a[1]*k];
const pcDot=(a,b)=>a[0]*b[0]+a[1]*b[1], pcCross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const pcPt=p=>[pcR(p[0]),pcR(p[1])];

function pcArea(o){ let s=0; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length]; s+=a[0]*b[1]-b[0]*a[1]; } return s/2; }
function pcPerim(o){ let s=0; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length]; s+=Math.hypot(b[0]-a[0],b[1]-a[1]); } return s; }
function pcBBox(o){ const xs=o.map(p=>p[0]), ys=o.map(p=>p[1]); return {x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}; }
function pcCCW(o){ return pcArea(o)<0?o.slice().reverse():o.slice(); }
function pcPointIn(p,o){ let c=false; for(let i=0,j=o.length-1;i<o.length;j=i++){ const a=o[i], b=o[j]; if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
function pcDistSeg(p,a,b){ const ab=pcSub(b,a), L2=pcDot(ab,ab); let t=L2?pcDot(pcSub(p,a),ab)/L2:0; t=Math.max(0,Math.min(1,t)); const q=pcAdd(a,pcMul(ab,t)); return Math.hypot(p[0]-q[0],p[1]-q[1]); }

// a room's own outline with its lowest corner at 0,0: from its traced outline, or length × width
function pcBase(room){
  if(room&&Array.isArray(room.polygon)&&room.polygon.length>=3){ const b=pcBBox(room.polygon); return room.polygon.map(p=>[pcR(p[0]-b.x0),pcR(p[1]-b.y0)]); }
  let L=Number(room&&room.lengthM)||0, W=Number(room&&room.widthM)||0;
  if(!(L>0&&W>0)){ const A=Number(room&&room.floorAreaM2)||0; if(A>0){ L=W=Math.sqrt(A); } }   // a room entered only by area: a square of that area
  return [[0,0],[L,0],[L,W],[0,W]];
}
// turn by 0/90/180/270 and put the lowest corner back at 0,0
function pcRot(o,rot){ const r=(((Math.round(Number(rot)||0))%360)+360)%360;
  const q=o.map(p=>r===90?[-p[1],p[0]]:r===180?[-p[0],-p[1]]:r===270?[p[1],-p[0]]:[p[0],p[1]]); const b=pcBBox(q); return q.map(p=>[pcR(p[0]-b.x0),pcR(p[1]-b.y0)]); }
function pcOutline(room,place){ const pl=place||{}; return pcRot(pcBase(room),pl.rot).map(p=>[pcR(p[0]+(Number(pl.x)||0)),pcR(p[1]+(Number(pl.y)||0))]); }
// a traced room starts where it was drawn
function pcDefaultPlace(room){ if(room&&Array.isArray(room.polygon)&&room.polygon.length>=3){ const b=pcBBox(room.polygon); return {x:pcR(b.x0),y:pcR(b.y0),rot:0}; } return null; }
// rooms not yet placed: one row, `gap` metres apart
function pcRowPlace(sizes,gap){ let x=0; const g=gap==null?1:Number(gap); return (sizes||[]).map(s=>{ const p={x:pcR(x),y:0,rot:0}; x+=(Number(s[0])||0)+g; return p; }); }

// edges of a counter-clockwise outline, each with its direction and outward normal
function pcEdges(o){ const out=[]; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length], v=pcSub(b,a), len=Math.hypot(v[0],v[1]); const d=len?[v[0]/len,v[1]/len]:[1,0]; out.push({i,a,b,len,d,n:[d[1],-d[0]]}); } return out; }

function pcThk(opts){ return Object.assign({outside:0.2,inside:0.1,leaf:0.1,gap:0.05},(opts&&opts.thk)||{}); }

/* Walls worked out from the rooms. items: [{id, roomId, groupId|null, outline}]. groupId = the apartment (instance) a room
   belongs to; rooms with no apartment (halls, lobbies) have null. Two sides of different rooms that are parallel, face each
   other, are at most maxGap apart and overlap more than 5 cm are one shared wall over the overlap; the rest of every side is
   an outside wall. Shared walls between two different apartments are "party" walls. */
function pcWalls(items,opts){
  opts=opts||{}; const maxGap=opts.maxGap!=null?Number(opts.maxGap):0.4, T=pcThk(opts), ov=opts.overrides||{}, partyDouble=opts.partyDouble!==false;
  const its=(items||[]).filter(it=>it&&Array.isArray(it.outline)&&it.outline.length>=3);
  const E=its.map(it=>pcEdges(pcCCW(it.outline)));
  const shared=E.map(es=>es.map(()=>[]));
  const walls=[];
  for(let i=0;i<its.length;i++) for(let j=i+1;j<its.length;j++) for(const e of E[i]) for(const f of E[j]){
    if(e.len<1e-6||f.len<1e-6) continue;
    if(Math.abs(pcCross(e.d,f.d))>1e-3||pcDot(e.n,f.n)>-0.999) continue;
    const dist=pcDot(pcSub(f.a,e.a),e.n); if(dist<-1e-6||dist>maxGap+1e-9) continue;
    const t1=pcDot(pcSub(f.a,e.a),e.d), t2=pcDot(pcSub(f.b,e.a),e.d);
    const lo=Math.max(0,Math.min(t1,t2)), hi=Math.min(e.len,Math.max(t1,t2)); if(hi-lo<=0.05) continue;
    const pLo=pcAdd(e.a,pcMul(e.d,lo)), pHi=pcAdd(e.a,pcMul(e.d,hi));
    const u1=pcDot(pcSub(pLo,f.a),f.d), u2=pcDot(pcSub(pHi,f.a),f.d);
    shared[i][e.i].push([lo,hi]); shared[j][f.i].push([Math.min(u1,u2),Math.max(u1,u2)]);
    const gi=its[i].groupId||null, gj=its[j].groupId||null, kind=(gi&&gj&&gi!==gj)?"party":"inside";
    const key=[its[i].id+":"+e.i, its[j].id+":"+f.i].sort().join("|"), o=ov[key]||{};
    const dbl=o.double!==undefined?!!o.double:(kind==="party"?partyDouble:false), off=pcMul(e.n,dist/2);
    walls.push({key,kind,double:dbl,a:pcPt(pcAdd(pLo,off)),b:pcPt(pcAdd(pHi,off)),len:pcR(hi-lo),thk:pcR(Math.max(dist,0.05)),
      rooms:[its[i].roomId,its[j].roomId],ids:[its[i].id,its[j].id],groups:[gi,gj],n:e.n,
      sides:[{item:i,edge:e.i,tA:lo,dir:1},{item:j,edge:f.i,tA:u1,dir:-1}]});
  }
  its.forEach((it,i)=>E[i].forEach(e=>{
    const iv=shared[i][e.i].slice().sort((a,b)=>a[0]-b[0]); let t=0, k=0; const segs=[];
    iv.forEach(([lo,hi])=>{ if(lo>t) segs.push([t,lo]); t=Math.max(t,hi); }); if(t<e.len) segs.push([t,e.len]);
    segs.forEach(([s0,s1])=>{ if(s1-s0<=1e-6) return; const key=it.id+":"+e.i+":o"+(k++), o=ov[key]||{};
      walls.push({key,kind:"outside",double:o.double!==undefined?!!o.double:false,a:pcPt(pcAdd(e.a,pcMul(e.d,s0))),b:pcPt(pcAdd(e.a,pcMul(e.d,s1))),len:pcR(s1-s0),thk:T.outside,
        rooms:[it.roomId],ids:[it.id],groups:[it.groupId||null],n:e.n,sides:[{item:i,edge:e.i,tA:s0,dir:1}]}); });
  }));
  return walls;
}
// lengths of wall body by kind; a double wall is two bodies
function pcWallTotals(walls){ const t={outside:0,inside:0,party:0,all:0}; (walls||[]).forEach(w=>{ const L=Number(w.len)*(w.double?2:1); t[w.kind]=(t[w.kind]||0)+L; t.all+=L; }); Object.keys(t).forEach(k=>t[k]=pcR(t[k])); return t; }

/* The empty space around `point`, bounded by rooms grown by `t` (the wall thickness): its outline, or null when the space
   is not closed (it reaches the outer edge of the rooms). Worked out on a 5 cm grid. */
function pcFreeSpace(items,point,t,res){
  const its=(items||[]).filter(it=>it&&it.outline&&it.outline.length>=3); if(!its.length||!point) return null;
  const all=[].concat(...its.map(it=>it.outline)), bb=pcBBox(all); let r=Number(res)||0.05;
  while(((bb.x1-bb.x0)/r)*((bb.y1-bb.y0)/r)>4e6) r*=2;
  const nx=Math.max(1,Math.round((bb.x1-bb.x0)/r)), ny=Math.max(1,Math.round((bb.y1-bb.y0)/r)), grow=Number(t)||0;
  const polys=its.map(it=>({o:it.outline,b:pcBBox(it.outline)}));
  const blocked=(cx,cy)=>polys.some(P=>{ if(cx<P.b.x0-grow-1e-9||cx>P.b.x1+grow+1e-9||cy<P.b.y0-grow-1e-9||cy>P.b.y1+grow+1e-9) return false;
    if(pcPointIn([cx,cy],P.o)) return true; for(let i=0;i<P.o.length;i++) if(pcDistSeg([cx,cy],P.o[i],P.o[(i+1)%P.o.length])<=grow+1e-9) return true; return false; });
  const si=Math.floor((point[0]-bb.x0)/r), sj=Math.floor((point[1]-bb.y0)/r); if(si<0||sj<0||si>=nx||sj>=ny) return null;
  const cell=(i,j)=>[bb.x0+(i+0.5)*r, bb.y0+(j+0.5)*r];
  if(blocked(...cell(si,sj))) return null;
  const seen=new Uint8Array(nx*ny), filled=new Uint8Array(nx*ny), stack=[[si,sj]]; seen[sj*nx+si]=1;
  while(stack.length){ const [i,j]=stack.pop(); if(i===0||j===0||i===nx-1||j===ny-1) return null; filled[j*nx+i]=1;
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([di,dj])=>{ const a=i+di, b=j+dj; if(a<0||b<0||a>=nx||b>=ny) return; const k=b*nx+a; if(seen[k]) return; seen[k]=1; if(!blocked(...cell(a,b))) stack.push([a,b]); }); }
  // trace the border of the filled cells (counter-clockwise) and keep the biggest loop
  const F=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&filled[j*nx+i]===1, next=new Map(), add=(a,b)=>{ const k=a.join(","); if(!next.has(k)) next.set(k,[]); next.get(k).push(b); };
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){ if(!F(i,j)) continue;
    if(!F(i,j-1)) add([i,j],[i+1,j]); if(!F(i+1,j)) add([i+1,j],[i+1,j+1]); if(!F(i,j+1)) add([i+1,j+1],[i,j+1]); if(!F(i-1,j)) add([i,j+1],[i,j]); }
  let best=null;
  while(next.size){ const startK=next.keys().next().value; let k=startK; const loop=[];
    for(let guard=0;guard<4*nx*ny+8;guard++){ const outs=next.get(k); if(!outs||!outs.length) break; const nb=outs.pop(); if(!outs.length) next.delete(k); loop.push(k.split(",").map(Number)); k=nb.join(","); if(k===startK) break; }
    if(loop.length>=4&&(!best||Math.abs(pcArea(loop))>Math.abs(pcArea(best)))) best=loop; }
  if(!best) return null;
  const pts=best.filter((p,i)=>{ const a=best[(i-1+best.length)%best.length], b=best[(i+1)%best.length]; return pcCross(pcSub(p,a),pcSub(b,p))!==0; });
  return pcCCW(pts.map(p=>[pcR(bb.x0+p[0]*r),pcR(bb.y0+p[1]*r)]));
}

/* Temporary dimensions for a selected room (Revit-style): its size along x and y, and the clear gap to the nearest room
   on each side (side "min" = left/below, "max" = right/above). */
function pcTempDims(items,id){
  const sel=(items||[]).find(it=>it.id===id); if(!sel) return []; const s=pcBBox(sel.outline), out=[];
  out.push({kind:"size",axis:"x",value:pcR(s.x1-s.x0),from:[s.x0,s.y0],to:[s.x1,s.y0]},{kind:"size",axis:"y",value:pcR(s.y1-s.y0),from:[s.x0,s.y0],to:[s.x0,s.y1]});
  const best={};
  (items||[]).forEach(it=>{ if(it.id===id) return; const o=pcBBox(it.outline);
    const ovY=o.y0<s.y1-1e-6&&o.y1>s.y0+1e-6, ovX=o.x0<s.x1-1e-6&&o.x1>s.x0+1e-6;
    const cand=(axis,side,gap,from,to)=>{ if(gap<-1e-6) return; const k=axis+side; if(!best[k]||gap<best[k].value) best[k]={kind:"gap",axis,side,value:pcR(gap),otherId:it.id,from,to}; };
    if(ovY){ const y=(Math.max(o.y0,s.y0)+Math.min(o.y1,s.y1))/2; if(o.x1<=s.x0+1e-6) cand("x","min",s.x0-o.x1,[o.x1,y],[s.x0,y]); if(o.x0>=s.x1-1e-6) cand("x","max",o.x0-s.x1,[s.x1,y],[o.x0,y]); }
    if(ovX){ const x=(Math.max(o.x0,s.x0)+Math.min(o.x1,s.x1))/2; if(o.y1<=s.y0+1e-6) cand("y","min",s.y0-o.y1,[x,o.y1],[x,s.y0]); if(o.y0>=s.y1-1e-6) cand("y","max",o.y0-s.y1,[x,s.y1],[x,o.y0]); }
  });
  return out.concat(Object.values(best));
}

// what to save for a room whose outline (in plan coordinates) has changed
function pcPatchFromOutline(room,place,outline){
  const rot=(place&&place.rot)||0, b=pcBBox(outline), w=pcR(b.x1-b.x0), h=pcR(b.y1-b.y0), turned=rot===90||rot===270;
  const patch={plan:{x:pcR(b.x0),y:pcR(b.y0),rot},floorAreaM2:pcR(Math.abs(pcArea(outline))),wallPerimeterM:pcR(pcPerim(outline)),lengthM:turned?h:w,widthM:turned?w:h};
  if(room&&Array.isArray(room.polygon)&&room.polygon.length>=3){ const local=outline.map(p=>[p[0]-b.x0,p[1]-b.y0]); patch.polygon=pcRot(local,(360-rot)%360); }
  return patch;
}
/* Move a wall by `delta` metres along its normal: positive grows rooms[0]. A shared wall moves both rooms' sides.
   rooms / places: maps by room id. Returns [{roomId, patch}]. */
function pcMoveWall(wall,items,rooms,places,delta){
  const v=pcMul(wall.n,Number(delta)||0), out=[];
  (wall.sides||[]).forEach(sd=>{ const it=items[sd.item]; if(!it) return; const o=pcCCW(it.outline), a=sd.edge, b=(sd.edge+1)%o.length;
    const no=o.map((p,k)=>(k===a||k===b)?pcPt(pcAdd(p,v)):p.slice());
    out.push({roomId:it.roomId,patch:pcPatchFromOutline(rooms[it.roomId],places[it.roomId],no)}); });
  return out;
}

/* Boxes for the 3D view: every wall (cut around doors and windows), corner posts and one floor slab per room.
   Openings: room.openings [{kind, widthM, heightM, sillM, count, edge?, pos?}] — edge = side of the room's outline,
   pos = centre along that side; without them a door goes on the side it shares most, a window on the longest outside side. */
function pcBoxes(items,rooms,opts){
  opts=opts||{}; const T=pcThk(opts), z0=Number(opts.z)||0, walls=pcWalls(items,opts), its=(items||[]).filter(it=>it&&it.outline&&it.outline.length>=3);
  const H=id=>{ const r=rooms&&rooms[id]; return Number(r&&r.wallHeightM)||Number(opts.height)||2.8; };
  // where each room's doors and windows sit: [{item, edge, c, w, sill, head}]
  const ops=[];
  its.forEach((it,i)=>{ const r=rooms&&rooms[it.roomId]; const list=(r&&r.openings)||[]; if(!list.length) return; const es=pcEdges(pcCCW(it.outline));
    const sharedLen=es.map(e=>walls.filter(w=>w.kind!=="outside"&&w.sides.some(s=>s.item===i&&s.edge===e.i)).reduce((s,w)=>s+w.len,0));
    const outLen=es.map(e=>walls.filter(w=>w.kind==="outside"&&w.sides[0].item===i&&w.sides[0].edge===e.i).reduce((s,w)=>s+w.len,0));
    const pick=arr=>arr.indexOf(Math.max(...arr));
    list.forEach(op=>{ const door=op.kind==="door"; let edge=Number.isInteger(op.edge)?op.edge:(door?(Math.max(...sharedLen)>0?pick(sharedLen):pick(outLen)):pick(outLen)); edge=Math.max(0,Math.min(es.length-1,edge));
      const n=Math.max(1,parseInt(op.count,10)||1), w=Number(op.widthM)||0.9, sill=door?0:(op.sillM==null?0.9:Number(op.sillM)), head=sill+(Number(op.heightM)||(door?2.1:1.2));
      for(let k=0;k<n;k++){ const c=(op.pos!=null&&n===1)?Number(op.pos):es[edge].len*(k+1)/(n+1); ops.push({item:i,edge,c,w,sill,head}); } }); });
  const boxes=[];
  walls.forEach(w=>{ const d=pcSub(w.b,w.a), L=Math.hypot(d[0],d[1]); if(L<1e-6) return; const u=[d[0]/L,d[1]/L], ang=Math.atan2(u[1],u[0]);
    const h=Math.max(...w.rooms.map(H)), thk=w.kind==="outside"?T.outside:w.thk, off=w.kind==="outside"?pcMul(w.n,thk/2):[0,0];
    const holes=[]; w.sides.forEach(sd=>ops.filter(o=>o.item===sd.item&&o.edge===sd.edge).forEach(o=>{ const s=(o.c-sd.tA)*sd.dir; if(s>-1e-6&&s<L+1e-6) holes.push({s0:Math.max(0,s-o.w/2),s1:Math.min(L,s+o.w/2),sill:o.sill,head:Math.min(o.head,h)}); }));
    holes.sort((a,b)=>a.s0-b.s0);
    const put=(s0,s1,z,hh)=>{ if(s1-s0<1e-6||hh<1e-6) return; const m=pcAdd(pcAdd(w.a,pcMul(u,(s0+s1)/2)),off);
      boxes.push({x:pcR(m[0]),y:pcR(m[1]),z:pcR(z0+z),len:pcR(s1-s0),thk:pcR(thk),h:pcR(hh),ang,roomId:w.rooms[0],rooms:w.rooms.slice(),groupId:w.groups[0],groups:w.groups.slice(),kind:w.kind,key:w.key,double:w.double}); };
    let t=0; holes.forEach(o=>{ put(t,o.s0,0,h); if(o.sill>0) put(o.s0,o.s1,0,o.sill); put(o.s0,o.s1,o.head,h-o.head); t=Math.max(t,o.s1); }); put(t,L,0,h);
  });
  // corner posts where two outside sides of a room meet at a convex corner
  its.forEach((it,i)=>{ const o=pcCCW(it.outline), es=pcEdges(o), h=H(it.roomId);
    es.forEach((e,k)=>{ const prev=es[(k-1+es.length)%es.length]; if(pcCross(prev.d,e.d)<=1e-9) return;
      const outAt=(edge,atEnd)=>walls.some(w=>w.kind==="outside"&&w.sides[0].item===i&&w.sides[0].edge===edge&&(atEnd?Math.abs(w.sides[0].tA+w.len-es[edge].len)<1e-6:Math.abs(w.sides[0].tA)<1e-6));
      if(!outAt(prev.i,true)||!outAt(e.i,false)) return; const m=pcAdd(e.a,pcMul(pcAdd(prev.n,e.n),T.outside/2));
      boxes.push({x:pcR(m[0]),y:pcR(m[1]),z:pcR(z0),len:pcR(T.outside),thk:pcR(T.outside),h:pcR(h),ang:Math.atan2(e.d[1],e.d[0]),roomId:it.roomId,rooms:[it.roomId],groupId:it.groupId||null,groups:[it.groupId||null],kind:"corner"}); }); });
  its.forEach(it=>boxes.push({slab:true,outline:it.outline,z:pcR(z0),roomId:it.roomId,groupId:it.groupId||null}));
  return boxes;
}

if(typeof module==="object"&&module&&module.exports) module.exports={pcArea,pcPerim,pcBBox,pcCCW,pcPointIn,pcBase,pcRot,pcOutline,pcDefaultPlace,pcRowPlace,pcEdges,pcWalls,pcWallTotals,pcFreeSpace,pcTempDims,pcPatchFromOutline,pcMoveWall,pcBoxes};
