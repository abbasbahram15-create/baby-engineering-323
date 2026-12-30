/* ============================================================
   v3.2 — WALLS LEAD (like Revit): pure wall geometry.
   A wall is a straight centre line {id, a:[x,y], b:[x,y], t (thickness), h?}.
   Walls meet at joints (ends on ends, or ends on another wall = T); rooms are the
   closed spaces between the walls' inside faces. Metres, y up. No DOM, no app state.
   ============================================================ */
(function(root){
const EPS=1e-9, TOL=1e-4;
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]], add=(p,q)=>[p[0]+q[0],p[1]+q[1]], mul=(p,k)=>[p[0]*k,p[1]*k];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1], cross=(p,q)=>p[0]*q[1]-p[1]*q[0], len=p=>Math.hypot(p[0],p[1]);
const unit=p=>{ const l=len(p)||1; return [p[0]/l,p[1]/l]; }, left=u=>[-u[1],u[0]];
const R9=v=>Math.round(v*1e9)/1e9, RP=p=>[R9(p[0]),R9(p[1])];
const dirOf=w=>unit(sub(w.b,w.a)), lenOf=w=>len(sub(w.b,w.a));
const clone=ws=>ws.map(w=>Object.assign({},w,{a:w.a.slice(),b:w.b.slice()}));
// p + d·s meets q + e·t → the point (null when parallel)
function lineX(p,d,q,e){ const c=cross(d,e); if(Math.abs(c)<1e-12) return null; const s=cross(sub(q,p),e)/c; return add(p,mul(d,s)); }
// where p lies along wall w: s = distance from a, off = distance from the centre line
function along(w,p){ const u=dirOf(w); const v=sub(p,w.a); return {s:dot(v,u), off:cross(u,v), L:lenOf(w)}; }
const parallel=(w,o)=>Math.abs(cross(dirOf(w),dirOf(o)))<1e-6;
function polyArea(o){ let s=0; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length]; s+=a[0]*b[1]-b[0]*a[1]; } return s/2; }
function pointIn(p,o){ let c=false; for(let i=0,j=o.length-1;i<o.length;j=i++){ const a=o[i], b=o[j]; if(((a[1]>p[1])!==(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/((b[1]-a[1])||1e-30)+a[0])) c=!c; } return c; }

/* ---------- joints: make loose ends meet (corners and T) ---------- */
function wcHeal(walls,tol,ids){
  tol=tol==null?0.02:tol; const ws=clone(walls), only=ids?new Set(ids):null;
  // an end already on another wall (or on another wall's end) is joined: leave it; zero-thick connectors are exact by construction
  const joined=(w,p)=>ws.some(o=>{ if(o===w) return false; const al=along(o,p); return Math.abs(al.off)<=TOL&&al.s>=-TOL&&al.s<=al.L+TOL; });
  ws.forEach(w=>{ if(only&&!only.has(w.id)) return; if(w.c) return;
    ['a','b'].forEach(k=>{ const p=w[k]; if(joined(w,p)) return;
      // a corner: another wall's end close by, walls not parallel → both ends to the crossing of the two lines
      let done=false;
      for(const o of ws){ if(o===w||parallel(w,o)) continue;
        for(const k2 of ['a','b']){ const q=o[k2], r=Math.max(w.t,o.t)+tol; if(len(sub(p,q))>r) continue;
          const X=lineX(w.a,dirOf(w),o.a,dirOf(o)); if(X&&len(sub(X,p))<=r&&len(sub(X,q))<=r){ w[k]=RP(X); o[k2]=RP(X); done=true; break; } }
        if(done) break; }
      if(done) return;
      // a T: the end lies within another wall's thickness → onto that wall's centre line
      for(const o of ws){ if(o===w||parallel(w,o)) continue; const al=along(o,p);
        if(Math.abs(al.off)<=o.t/2+tol&&al.s>=-tol&&al.s<=al.L+tol){ const X=lineX(w.a,dirOf(w),o.a,dirOf(o)); if(X&&len(sub(X,p))<=o.t/2+tol+1e-9){ w[k]=RP(X); break; } } }
    }); });
  return ws;
}

/* ---------- the network: walls split where other walls meet or cross them ---------- */
function wcGraph(walls){
  walls=walls.filter(w=>!w.nb);   // a wall set "not room-bounding" (Revit) does not cut spaces
  const nodes=[], key=new Map();
  const node=p=>{ const k=Math.round(p[0]/TOL)+","+Math.round(p[1]/TOL); if(key.has(k)) return key.get(k); key.set(k,nodes.length); nodes.push(p.slice()); return nodes.length-1; };
  const edges=[];
  walls.forEach(w=>{ const L=lenOf(w); if(L<EPS) return; const cuts=[0,L];
    walls.forEach(o=>{ if(o===w) return;
      [o.a,o.b].forEach(p=>{ const al=along(w,p); if(Math.abs(al.off)<=TOL&&al.s>TOL&&al.s<L-TOL) cuts.push(al.s); });
      if(!parallel(w,o)){ const X=lineX(w.a,dirOf(w),o.a,dirOf(o)); if(X){ const s=along(w,X).s, so=along(o,X).s; if(s>TOL&&s<L-TOL&&so>-TOL&&so<lenOf(o)+TOL) cuts.push(s); } } });
    cuts.sort((x,y)=>x-y); const u=dirOf(w);
    for(let i=0;i+1<cuts.length;i++){ const s0=cuts[i], s1=cuts[i+1]; if(s1-s0<TOL) continue;
      const i0=node(add(w.a,mul(u,s0))), i1=node(add(w.a,mul(u,s1))); if(i0!==i1) edges.push({wall:w.id,t:w.t,i:i0,j:i1,s0,s1}); } });
  return {nodes,edges};
}

/* ---------- rooms: closed spaces, their outline on the walls' inside faces ---------- */
function wcFaces(walls){
  const g=wcGraph(walls), N=g.nodes, out=N.map(()=>[]), H=[];
  g.edges.forEach((e,k)=>{ [[e.i,e.j,1],[e.j,e.i,-1]].forEach(([f,t,dir])=>{ const v=sub(N[t],N[f]); H.push({f,t,e:k,dir,ang:Math.atan2(v[1],v[0])}); out[f].push(H.length-1); }); });
  out.forEach(l=>l.sort((x,y)=>H[x].ang-H[y].ang));
  const twin=h=>{ const x=H[h]; return out[x.t].find(k=>H[k].t===x.f&&H[k].e===x.e); };
  const next=h=>{ const tw=twin(h), l=out[H[h].t], i=l.indexOf(tw); return l[(i-1+l.length)%l.length]; };
  const seen=new Set(), faces=[], wt=new Map(walls.map(w=>[w.id,w.t]));
  for(let h0=0;h0<H.length;h0++){ if(seen.has(h0)) continue; const loop=[]; let h=h0, guard=0;
    do{ seen.add(h); loop.push(h); h=next(h); }while(h!==h0&&++guard<1e5);
    const cpoly=loop.map(k=>N[H[k].f]); if(polyArea(cpoly)<=EPS) continue;
    // each edge moved inward (left of a counter-clockwise loop) by half its wall; neighbours meet where their offset lines cross
    const L=loop.map(k=>{ const x=H[k], p=N[x.f], q=N[x.t], u=unit(sub(q,p)), n=left(u), o=(wt.get(g.edges[x.e].wall)||0)/2; return {p,q,u,n,o,he:x,e:g.edges[x.e]}; });
    const poly=[], at=[];   // at[i] = index in poly where edge i starts
    for(let i=0;i<L.length;i++){ const A=L[(i-1+L.length)%L.length], B=L[i];
      const pa=add(A.p,mul(A.n,A.o)), pb=add(B.p,mul(B.n,B.o)), X=lineX(pa,A.u,pb,B.u);
      at.push(poly.length);
      if(X&&Math.abs(cross(A.u,B.u))>1e-9) poly.push(X);
      else{ const q1=add(B.p,mul(A.n,A.o)), q2=add(B.p,mul(B.n,B.o)); if(len(sub(q1,q2))<1e-9) poly.push(q2); else{ poly.push(q1); poly.push(q2); at[i]=poly.length-1; } } }
    const area=polyArea(poly); if(area<=EPS) continue;
    // each edge of the loop: its wall, the piece of the wall (s0..s1), which side the room is on, and its length on the inside outline
    const edges=L.map((x,i)=>{ const k0=at[i], k1=at[(i+1)%L.length]; let s=0, k=k0, g2=0;
      while(k!==k1&&g2++<poly.length+2){ const k2=(k+1)%poly.length; s+=len(sub(poly[k2],poly[k])); k=k2; }
      return {wall:x.e.wall, len:s, s0:x.e.s0, s1:x.e.s1, side:x.he.dir, i:x.he.f, j:x.he.t}; });
    let perim=0; for(let i=0;i<poly.length;i++) perim+=len(sub(poly[(i+1)%poly.length],poly[i]));
    faces.push({poly,cpoly,area,perim,edges}); }
  return faces;
}
function wcRoomAt(walls,pt,faces){ const fs=(faces||wcFaces(walls)).filter(f=>pointIn(pt,f.poly)); if(!fs.length) return null; return fs.sort((a,b)=>a.area-b.area)[0]; }

/* ---------- moving one wall: rooms on both sides resize, joined walls stretch ---------- */
function attachedEnds(ws,w){ const res=[]; ws.forEach(o=>{ if(o===w) return; ['a','b'].forEach(k=>{ const al=along(w,o[k]); if(Math.abs(al.off)<=TOL&&al.s>=-TOL&&al.s<=al.L+TOL) res.push([o,k]); }); }); return res; }
function wcMoveWall(walls,id,d){
  const ws=clone(walls), w=ws.find(x=>x.id===id); if(!w||!d) return ws;
  const u=dirOf(w), n=[u[1],-u[0]], att=attachedEnds(ws,w), old={a:w.a.slice(),b:w.b.slice()};   // d > 0 moves the wall to the right of a→b
  // w's own ends that sit on other walls slide along them
  const hosts={a:null,b:null}; ['a','b'].forEach(k=>{ ws.forEach(o=>{ if(o===w||hosts[k]||parallel(w,o)) return; const al=along(o,w[k]); if(Math.abs(al.off)<=TOL&&al.s>=-TOL&&al.s<=al.L+TOL) hosts[k]=o; }); });
  const na=add(w.a,mul(n,d)), nb=add(w.b,mul(n,d));
  ['a','b'].forEach(k=>{ const o=hosts[k], np=k==='a'?na:nb; const X=o?lineX(np,u,o.a,dirOf(o)):null; w[k]=RP(X||np); });
  // 3.2.1 (G4): a wall in line with the moved wall that touches it end to end stays where it is (it used to be shifted at one end: slanted).
  // Its joint must stay closed: other walls ending there stay too when the moved wall now ends on a wall; else the wall across grows to the
  // moved wall's new end; else (a plain split) a short wall of the same thickness joins the old joint to the new end.
  const onWall=(p,skip)=>ws.some(o=>{ if(o===w||o===skip||lenOf(o)<=TOL) return false; const al=along(o,p); return Math.abs(al.off)<=TOL&&al.s>=-TOL&&al.s<=al.L+TOL; });
  const keepJoint=[]; att.forEach(([o,k])=>{ if(!parallel(o,w)||lenOf(o)<=TOL) return; const P=o[k].slice(); ['a','b'].forEach(e=>{ if(len(sub(old[e],P))<=TOL&&!keepJoint.some(j=>j.e===e)) keepJoint.push({e,P}); }); });
  att.forEach(([o,k])=>{ if(parallel(o,w)) return; if(keepJoint.some(j=>len(sub(j.P,o[k]))<=TOL)) return; const X=lineX(o.a,dirOf(o),w.a,u); if(X) o[k]=RP(X); });
  keepJoint.forEach(j=>{ const E=w[j.e]; if(len(sub(E,j.P))<=TOL||onWall(E)) return;
    const q=att.find(([o,k])=>!parallel(o,w)&&len(sub(o[k],j.P))<=TOL&&Math.abs(along(o,E).off)<=TOL&&dot(sub(E,j.P),sub(j.P,k==='a'?o.b:o.a))>0);
    if(q){ q[0][q[1]]=RP(E); return; }
    ws.push({id:wcNewId(ws),a:RP(j.P),b:RP(E),t:w.t}); });
  return ws;
}

/* ---------- picking up a room: it takes its walls; shared walls stay with the neighbour (it gets a copy); docking on drop ---------- */
function wcMoveRoom(walls,pt,delta,opts){
  opts=opts||{}; const snap=opts.snap==null?0.3:opts.snap;
  const faces=wcFaces(walls), F=wcRoomAt(walls,pt,faces); if(!F) return {walls:clone(walls),pt:pt.slice(),moved:false};
  const g=wcGraph(walls), byWall=new Map();
  // which faces sit on each side of every piece of every wall
  const sideFace=new Map(); faces.forEach((f,fi)=>f.edges.forEach(e=>{ sideFace.set(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1)+"|"+e.side,fi); }));
  const Fi=faces.indexOf(F);
  g.edges.forEach(e=>{ const a=sideFace.get(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1)+"|1"), b=sideFace.get(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1)+"|-1");
    if(!byWall.has(e.wall)) byWall.set(e.wall,[]); byWall.get(e.wall).push({s0:e.s0,s1:e.s1,mine:a===Fi||b===Fi,other:(a!==undefined&&a!==Fi)||(b!==undefined&&b!==Fi),inSide:a===Fi?1:b===Fi?-1:0}); });
  const keep=[], mine=[]; let seq=0;
  walls.forEach(w=>{ const parts=(byWall.get(w.id)||[]).sort((x,y)=>x.s0-y.s0);
    if(!parts.some(p=>p.mine)){ keep.push(Object.assign({},w,{a:w.a.slice(),b:w.b.slice()})); return; }
    const u=dirOf(w), at=s=>RP(add(w.a,mul(u,s)));
    if(parts.every(p=>p.mine&&!p.other)){ mine.push(Object.assign({},w,{a:w.a.slice(),b:w.b.slice(),_in:parts[0].inSide})); return; }
    // runs: taken (only this room), copied (shared), left (not this room)
    const runs=[]; parts.forEach(p=>{ const kind=p.mine?(p.other?'copy':'take'):'leave'; const r=runs[runs.length-1]; if(r&&r.kind===kind&&Math.abs(r.s1-p.s0)<TOL) r.s1=p.s1; else runs.push({kind,s0:p.s0,s1:p.s1,inSide:p.inSide}); });
    const stay=[]; runs.forEach(r=>{ if(r.kind!=='take'){ const sv=stay[stay.length-1]; if(sv&&Math.abs(sv.s1-r.s0)<TOL) sv.s1=r.s1; else stay.push({s0:r.s0,s1:r.s1}); }
      if(r.kind!=='leave') mine.push(Object.assign({},w,{id:w.id+"~m"+(++seq),a:at(r.s0),b:at(r.s1),_in:r.inSide})); });
    stay.forEach((s,i)=>keep.push(Object.assign({},w,{id:i?w.id+"~k"+i:w.id,a:at(s.s0),b:at(s.s1)}))); });
  // snapping: a moved wall's inside face onto a staying wall's face that looks towards the room
  let dv=delta.slice();
  const cands=dv2=>{ const out=[]; mine.forEach(m=>{ const u=dirOf(m), nIn=mul(left(u),m._in||1), ma=add(m.a,dv2), mb=add(m.b,dv2), cm=dot(ma,nIn);
      keep.forEach(o=>{ if(!parallel(m,o)) return; const co=dot(o.a,nIn); if(co>cm+m.t/2+snap) return;
        const ov=Math.min(Math.max(dot(ma,u),dot(mb,u)),Math.max(dot(o.a,u),dot(o.b,u)))-Math.max(Math.min(dot(ma,u),dot(mb,u)),Math.min(dot(o.a,u),dot(o.b,u)));
        if(ov<0.05) return; const s=(co+o.t/2)-(cm+m.t/2); if(Math.abs(s)<=snap) out.push({s,n:nIn}); }); }); return out.sort((x,y)=>Math.abs(x.s)-Math.abs(y.s)); };
  let c1=cands(dv)[0]; if(c1){ dv=add(dv,mul(c1.n,c1.s)); const c2=cands(dv).find(c=>Math.abs(cross(c.n,c1.n))>0.5); if(c2) dv=add(dv,mul(c2.n,c2.s)); }
  mine.forEach(m=>{ m.a=RP(add(m.a,dv)); m.b=RP(add(m.b,dv)); });
  // docking: a moved wall whose inside face lies on a staying wall's face merges into it (the staying wall grows to cover both)
  const moved=[]; mine.forEach(m=>{ const u=dirOf(m), nIn=mul(left(u),m._in||1), cm=dot(m.a,nIn)+m.t/2;
    const o=keep.find(o=>{ if(!parallel(m,o)) return false; const co=dot(o.a,nIn)+o.t/2; if(Math.abs(co-cm)>1e-6) return false;
      const ov=Math.min(Math.max(dot(m.a,u),dot(m.b,u)),Math.max(dot(o.a,u),dot(o.b,u)))-Math.max(Math.min(dot(m.a,u),dot(m.b,u)),Math.min(dot(o.a,u),dot(o.b,u))); return ov>0.01; });
    if(!o){ moved.push(m); return; }
    const uo=dirOf(o), sA=along(o,m.a).s, sB=along(o,m.b).s, L=lenOf(o), lo=Math.min(0,sA,sB), hi=Math.max(L,sA,sB);
    const a0=o.a.slice(); o.a=RP(add(a0,mul(uo,lo))); o.b=RP(add(a0,mul(uo,hi))); });
  moved.forEach(m=>delete m._in);
  const res=wcHeal(keep.concat(moved),0.02,moved.map(m=>m.id));
  return {walls:res,pt:RP(add(pt,dv)),moved:true,delta:dv};
}

/* ---------- drawing ---------- */
function wcSplit(walls,id,s){ const ws=clone(walls), i=ws.findIndex(w=>w.id===id); if(i<0) return ws; const w=ws[i], L=lenOf(w); if(s<=TOL||s>=L-TOL) return ws;
  const p=RP(add(w.a,mul(dirOf(w),s))); let k=1; while(ws.some(x=>x.id===id+"~"+k)) k++;
  ws.splice(i,1,Object.assign({},w,{b:p}),Object.assign({},w,{id:id+"~"+k,a:p,b:w.b.slice()})); return ws; }
function wcDelete(walls,id){ return clone(walls).filter(w=>w.id!==id); }
function wcNewId(walls){ let k=walls.length+1; while(walls.some(w=>w.id==="w"+k)) k++; return "w"+k; }
function wcAdd(walls,a,b,t,id){ const ws=clone(walls); const w={id:id||wcNewId(ws),a:RP(a),b:RP(b),t:t==null?0.1:t}; ws.push(w); return wcHeal(ws,0.02,[w.id]); }
function wcSnap(walls,p,opts){ opts=opts||{}; const r=opts.r==null?0.25:opts.r, grid=opts.grid==null?0.05:opts.grid;
  let best=null;
  // drawing square to the previous point: keep the line square and stop where it meets a wall (a corner 5 cm aside does not bend it)
  if(opts.from){ const f=opts.from, vert=Math.abs(p[0]-f[0])<=r&&Math.abs(p[1]-f[1])>r, horz=Math.abs(p[1]-f[1])<=r&&Math.abs(p[0]-f[0])>r;
    if(vert||horz){ const q=vert?[f[0],p[1]]:[p[0],f[1]], d=vert?[0,1]:[1,0];
      walls.forEach(w=>{ if(parallel(w,{a:[0,0],b:d})) return; const X=lineX(q,d,w.a,dirOf(w)); if(!X) return; const al=along(w,X), dist=len(sub(X,q));
        if(al.s<-TOL||al.s>al.L+TOL||dist>r) return; if(!best||dist<best.d) best={d:dist,p:RP(X)}; });
      if(best) return {p:best.p,kind:'on'}; } } walls.forEach(w=>[w.a,w.b].forEach(q=>{ const d=len(sub(p,q)); if(d<=r&&(!best||d<best.d)) best={d,p:q.slice()}; }));
  if(best) return {p:best.p,kind:'end'};
  walls.forEach(w=>{ const al=along(w,p); if(al.s<0||al.s>al.L||Math.abs(al.off)>r) return; if(!best||Math.abs(al.off)<best.d) best={d:Math.abs(al.off),p:RP(add(w.a,mul(dirOf(w),al.s)))}; });
  if(best) return {p:best.p,kind:'on'};
  const gr=v=>R9(Math.round(v/grid)*grid); let q=[gr(p[0]),gr(p[1])], kind='grid';
  if(opts.from){ const f=opts.from; if(Math.abs(p[0]-f[0])<=r){ q[0]=f[0]; kind='square'; } else if(Math.abs(p[1]-f[1])<=r){ q[1]=f[1]; kind='square'; } }
  return {p:q,kind};
}

/* ---------- kinds and totals: outside, inside, between apartments; each wall once ---------- */
function wcKinds(walls,rooms,faces){
  faces=faces||wcFaces(walls); const roomOf=faces.map(f=>(rooms||[]).find(r=>pointIn(r.pt,f.poly))||null);
  // lengths are measured on the room faces (clear lengths, as 3.1 measured them): a piece counts the longer of its two faces
  const sideMap=new Map(), faceLen=new Map(); faces.forEach((f,fi)=>f.edges.forEach(e=>{ const k=e.wall+"|"+R9(e.s0)+"|"+R9(e.s1); sideMap.set(k+"|"+e.side,fi); faceLen.set(k,Math.max(faceLen.get(k)||0,e.len)); }));
  const kinds=new Map(), parts=new Map(), rank={outside:0,inside:1,party:2}, lines=new Set(walls.filter(w=>w.c).map(w=>w.id));
  wcGraph(walls).edges.forEach(e=>{ if(lines.has(e.wall)) return;   // connectors and room separation lines are not walls in the bill
    const fa=sideMap.get(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1)+"|1"), fb=sideMap.get(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1)+"|-1");
    let k='outside'; if(fa!==undefined&&fb!==undefined){ const ra=roomOf[fa], rb=roomOf[fb]; k=(ra&&rb&&ra.group&&rb.group&&ra.group!==rb.group)?'party':'inside'; }
    if(!parts.has(e.wall)) parts.set(e.wall,[]); parts.get(e.wall).push({len:faceLen.get(e.wall+"|"+R9(e.s0)+"|"+R9(e.s1))||0,kind:k,rooms:[fa!==undefined&&roomOf[fa]?roomOf[fa].id:null,fb!==undefined&&roomOf[fb]?roomOf[fb].id:null]});
    if(!kinds.has(e.wall)||rank[k]>rank[kinds.get(e.wall)]) kinds.set(e.wall,k); });
  const nbs=walls.filter(w=>w.nb&&!w.c), polys=nbs.length?wcWallPolys(walls):null;
  nbs.forEach(w=>{ const u=dirOf(w), ss=(polys.get(w.id)||[w.a,w.b]).map(p=>dot(sub(p,w.a),u)); parts.set(w.id,[{len:R9(Math.max(...ss)-Math.min(...ss)),kind:'inside',rooms:[]}]); kinds.set(w.id,'inside'); });   // not room-bounding: still a wall (its length between the walls it meets)
  kinds.parts=parts; return kinds;
}
function wcTotals(walls,kinds,skip){ const t={outside:0,inside:0,party:0,all:0}; kinds=kinds||wcKinds(walls,[]);
  (kinds.parts||new Map()).forEach((ps,id)=>{ if(skip&&skip.has(id)) return; ps.forEach(p=>{ t[p.kind]+=p.len; t.all+=p.len; }); });
  Object.keys(t).forEach(k=>t[k]=Math.round(t[k]*1e4)/1e4); return t; }

/* ---------- temporary dimensions: the clear distance to the next parallel wall on each side ---------- */
function wcTempDims(walls,id){ const w=walls.find(x=>x.id===id); if(!w) return []; const u=dirOf(w), n=left(u), best={};
  walls.forEach(o=>{ if(o===w||o.c||!parallel(w,o)) return; const c=dot(sub(o.a,w.a),n); if(Math.abs(c)<(w.t+o.t)/2-TOL) return;   // in line with it, or overlapping it: not the next wall
    const ov=Math.min(lenOf(w),Math.max(dot(sub(o.a,w.a),u),dot(sub(o.b,w.a),u)))-Math.max(0,Math.min(dot(sub(o.a,w.a),u),dot(sub(o.b,w.a),u))); if(ov<=TOL) return;
    const side=c>0?1:-1, dist=Math.abs(c)-(w.t+o.t)/2; if(!best[side]||dist<best[side].dist) best[side]={side,to:o.id,dist:R9(dist)}; });
  return Object.values(best); }

/* ---------- doors and windows along a wall: the nearest place to s where an opening of width ow fits without overlapping others ---------- */
function wcFreeSpot(w,openings,s,ow){ const L=lenOf(w), lo=ow/2, hi=L-ow/2; if(hi<lo) return L/2; const clamp=v=>Math.max(lo,Math.min(hi,v));
  const taken=openings.filter(o=>o.wall===w.id), free=v=>taken.every(o=>Math.abs(o.s-v)>=(o.w+ow)/2-1e-9);
  const s0=clamp(s); if(free(s0)) return s0;
  for(let k=1;k<=Math.ceil(L/0.05);k++){ for(const v of [s0+k*0.05,s0-k*0.05]){ const c=clamp(v); if(Math.abs(c-v)<1e-9&&free(c)) return c; } }
  return s0; }
/* ---------- walls on one line never overlap: a piece wholly inside another goes; else the thinner (or later) one is cut back to where the other ends ---------- */
function wcTidyLines(walls){ const ws=clone(walls); let gone=new Set(), changed=true, guard=0;
  while(changed&&guard++<50){ changed=false;
    for(let i=0;i<ws.length;i++){ const A=ws[i]; if(A.c||gone.has(A)||lenOf(A)<=TOL) continue;
      for(let j=0;j<ws.length;j++){ const B=ws[j]; if(i===j||B.c||gone.has(B)||gone.has(A)||lenOf(B)<=TOL||!parallel(A,B)||Math.abs(along(A,B.a).off)>TOL) continue;
        if(B.t>A.t+1e-9||(Math.abs(B.t-A.t)<=1e-9&&j<i)) continue;   // A is the one that stays whole: the thicker, else the earlier
        const u=dirOf(A), L=lenOf(A), sa=dot(sub(B.a,A.a),u), sb=dot(sub(B.b,A.a),u), lo=Math.min(sa,sb), hi=Math.max(sa,sb);
        if(Math.min(L,hi)-Math.max(0,lo)<=TOL) continue;
        if(lo>=-TOL&&hi<=L+TOL){ gone.add(B); changed=true; continue; }
        if(lo<-TOL&&hi>L+TOL) continue;   // B runs past both ends of A: left as it is (cannot be cut into one piece)
        const k=lo<-TOL?(sa>sb?'a':'b'):(sa<sb?'a':'b'); B[k]=RP(add(A.a,mul(u,lo<-TOL?0:L))); changed=true; } } }
  return ws.filter(w=>!gone.has(w)); }
/* ---------- from a 3.1 room layout (rooms as outlines) to walls, keeping every room's size ----------
   shared edges (facing, ≤ maxGap apart) → one wall on the middle line, as thick as the gap (so both faces stay on the room edges);
   other edges → an outside wall just outside the face; where a room edge changes from one to the other a zero-thick connector
   keeps the outline closed exactly on the old edge; corners meet where the centre lines cross. */
function wcFromRooms(items,opts){
  opts=opts||{}; const tOut=(opts.thk&&opts.thk.outside)||0.2, maxGap=opts.maxGap==null?0.40:opts.maxGap;
  const its=items.filter(it=>it&&it.outline&&it.outline.length>=3).map(it=>{ const o=polyArea(it.outline)<0?it.outline.slice().reverse():it.outline.slice(); return Object.assign({},it,{o}); });
  // edges with their pieces: [{s0,s1,off,wall,kind}]
  const E=its.map(it=>it.o.map((p,k)=>{ const q=it.o[(k+1)%it.o.length], d=sub(q,p), L=len(d), u=unit(d); return {p,q,u,n:[u[1],-u[0]],L,shared:[]}; }));
  let seq=0; const walls=[], nid=()=>"w"+(++seq);
  // shared pieces between facing edges of two rooms
  for(let i=0;i<its.length;i++) for(let j=i+1;j<its.length;j++) E[i].forEach((e1,k1)=>E[j].forEach((e2,k2)=>{
    if(dot(e1.u,e2.u)>-1+1e-6) return; const g=dot(sub(e2.p,e1.p),e1.n); if(g<-1e-6||g>maxGap) return;
    const a=dot(sub(e2.p,e1.p),e1.u), b=dot(sub(e2.q,e1.p),e1.u), s0=Math.max(0,Math.min(a,b)), s1=Math.min(e1.L,Math.max(a,b)); if(s1-s0<0.05) return;
    const t=Math.max(0,g), id=nid(), A=add(add(e1.p,mul(e1.u,s0)),mul(e1.n,t/2)), B=add(add(e1.p,mul(e1.u,s1)),mul(e1.n,t/2));
    walls.push({id,a:RP(A),b:RP(B),t:R9(t),_shared:[its[i].id,its[j].id]});
    e1.shared.push({s0,s1,off:t/2,wall:id}); const c0=dot(sub(add(e1.p,mul(e1.u,s1)),e2.p),e2.u), c1=dot(sub(add(e1.p,mul(e1.u,s0)),e2.p),e2.u);
    e2.shared.push({s0:Math.min(c0,c1),s1:Math.max(c0,c1),off:t/2,wall:id}); }));
  // every edge: shared pieces, outside pieces in the gaps, connectors where the offset changes
  const pieceAt=[]; // per item, per edge: [{s0,s1,wall,off}]
  E.forEach((edges,i)=>{ pieceAt[i]=edges.map(e=>{ const sh=e.shared.sort((x,y)=>x.s0-y.s0), out=[]; let s=0;
      sh.forEach(p=>{ if(p.s0-s>1e-6) out.push({s0:s,s1:p.s0,off:tOut/2,out:true}); out.push(p); s=Math.max(s,p.s1); }); if(e.L-s>1e-6) out.push({s0:s,s1:e.L,off:tOut/2,out:true});
      out.forEach(p=>{ if(!p.out) return; const id=nid(); p.wall=id; walls.push({id,a:RP(add(add(e.p,mul(e.u,p.s0)),mul(e.n,p.off))),b:RP(add(add(e.p,mul(e.u,p.s1)),mul(e.n,p.off))),t:tOut}); });
      for(let k=0;k+1<out.length;k++){ const x=out[k], y=out[k+1]; if(Math.abs(x.off-y.off)<1e-9) continue; const at=add(e.p,mul(e.u,x.s1));
        walls.push({id:nid(),a:RP(add(at,mul(e.n,x.off))),b:RP(add(at,mul(e.n,y.off))),t:0,c:1}); }
      return out; }); });
  const W=new Map(walls.map(w=>[w.id,w]));
  // corners of each room: the last piece of an edge and the first of the next meet where their centre lines cross
  const claimed=new Set();
  pieceAt.forEach(edges=>edges.forEach((ps,k)=>{ const nx=edges[(k+1)%edges.length]; if(!ps.length||!nx.length) return;
    const w1=W.get(ps[ps.length-1].wall), w2=W.get(nx[0].wall); if(!w1||!w2||w1===w2) return; const X=lineX(w1.a,dirOf(w1),w2.a,dirOf(w2)); if(!X) return;
    const e1=E[pieceAt.indexOf(edges)]; const endOf=(w,p)=>len(sub(w.a,p))<len(sub(w.b,p))?'a':'b';
    const corner=e1[(k+1)%edges.length].p;
    // an end already set by another room's corner may only grow (the other corner then sits on it as a T)
    [w1,w2].forEach(w=>{ const k2=endOf(w,corner), key=w.id+k2; if(!claimed.has(key)){ w[k2]=RP(X); claimed.add(key); return; }
      const other=k2==='a'?w.b:w.a, cur=len(sub(w[k2],other)), nw=len(sub(X,other)); if(nw>cur&&dot(sub(X,other),sub(w[k2],other))>0) w[k2]=RP(X); }); }));
  // 3.2.1 (G1): walls on one line never lie on top of each other (a gap as wide as the outside wall puts shared and outside pieces on one line)
  const tidy=wcTidyLines(walls);
  const healed=tidy.map(w=>{ const o=Object.assign({},w); delete o._shared; return o; });   // every joint is already exact
  // doors and windows: where 3.1 drew them (edge + distance along it), onto the wall piece there
  const openings=[];
  its.forEach((it,i)=>{ (it.openings||[]).forEach(op=>{ const es=E[i]; let k=Number.isInteger(op.edge)?op.edge:null;
      if(k===null){ const door=op.kind==="door", shL=es.map(e=>e.shared.reduce((s,p)=>s+p.s1-p.s0,0)), outL=es.map((e,x)=>e.L-shL[x]); const pick=a=>a.indexOf(Math.max(...a)); k=door&&Math.max(...shL)>0?pick(shL):pick(outL); }
      k=Math.max(0,Math.min(es.length-1,k)); const e=es[k], n=Math.max(1,parseInt(op.count,10)||1);
      for(let c=0;c<n;c++){ const s=(op.pos!=null&&n===1)?Number(op.pos):e.L*(c+1)/(n+1); const pc=pieceAt[i][k].find(p=>s>=p.s0-1e-6&&s<=p.s1+1e-6); if(!pc) continue;
        const X=add(add(e.p,mul(e.u,s)),mul(e.n,pc.off)), ow=Number(op.widthM)||0.9; let w=healed.find(x=>x.id===pc.wall);
        if(!w||along(w,X).s<-TOL||along(w,X).s>lenOf(w)+TOL) w=healed.find(x=>{ if(x.c) return false; const al=along(x,X); return Math.abs(al.off)<=TOL&&al.s>=-TOL&&al.s<=al.L+TOL; }); if(!w) continue;
        openings.push({id:"o"+(openings.length+1),wall:w.id,s:R9(wcFreeSpot(w,openings,along(w,X).s,ow)),w:ow,h:Number(op.heightM)||(op.kind==="door"?2.1:1.2),sill:op.kind==="door"?0:(op.sillM==null?0.9:Number(op.sillM)),kind:op.kind==="door"?"door":"window",owner:it.id}); } }); });
  // a point inside each room; rooms whose outline from the walls is not their old outline are reported
  const faces=wcFaces(healed), pts={}, bad=[];
  its.forEach(it=>{ let c=[0,0]; it.o.forEach(p=>{ c=add(c,p); }); c=mul(c,1/it.o.length); if(!pointIn(c,it.o)){ const e=E[its.indexOf(it)][0]; c=add(add(e.p,mul(e.u,Math.min(0.2,e.L/2))),mul(e.n,-0.05)); }
    pts[it.id]=RP(c); const f=wcRoomAt(healed,c,faces); if(!f||Math.abs(f.area-Math.abs(polyArea(it.o)))>0.005*Math.abs(polyArea(it.o))) bad.push(it.id); });
  return {walls:healed,openings,pts,bad};
}

/* ---------- joined outlines (Revit-style joins): each wall's plan shape cut at its joints, so corners close and T's stop at the face ---------- */
function wcWallPolys(walls){
  const ws=walls.filter(w=>!w.c&&w.t>0&&lenOf(w)>TOL), out=new Map();
  // the arms at a joint: each wall ending there, and a wall running through it (two arms, not cut)
  const armsAt=P=>{ const arms=[]; ws.forEach(o=>{ const u=dirOf(o);
      if(len(sub(o.a,P))<=TOL) arms.push({w:o,out:u,end:'a'}); else if(len(sub(o.b,P))<=TOL) arms.push({w:o,out:mul(u,-1),end:'b'});
      else { const al=along(o,P); if(Math.abs(al.off)<=TOL&&al.s>TOL&&al.s<al.L-TOL) arms.push({w:o,out:u,end:null},{w:o,out:mul(u,-1),end:null}); } });
    arms.forEach(a=>{ a.ang=Math.atan2(a.out[1],a.out[0]); }); arms.sort((x,y)=>x.ang-y.ang); return arms; };
  // the two corners where wall w leaves joint P: its left face meets the next arm's face (counter-clockwise), its right face the previous arm's
  const ends=(w,P,end)=>{ const arms=armsAt(P), i=arms.findIndex(a=>a.w===w&&a.end===end), me=arms[i], nL=left(me.out), nR=mul(nL,-1), t=w.t/2;
    const meet=(n,o,faceN)=>{ const q=add(P,mul(n,t)); if(!o||o===me) return q; const x=lineX(q,me.out,add(P,mul(faceN,o.w.t/2)),o.out);
      return (!x||len(sub(x,P))>4*Math.max(w.t,o.w.t)+TOL)?q:x; };
    if(arms.length<2) return {l:add(P,mul(nL,t)),r:add(P,mul(nR,t)),mid:false};
    const ccw=arms[(i+1)%arms.length], cw=arms[(i-1+arms.length)%arms.length];
    return {l:meet(nL,ccw,mul(left(ccw.out),-1)),r:meet(nR,cw,left(cw.out)),mid:arms.every(a=>a.end)}; };
  ws.forEach(w=>{ const A=ends(w,w.a,'a'), B=ends(w,w.b,'b'), o=[A.r,B.l]; if(B.mid) o.push(w.b.slice()); o.push(B.r,A.l); if(A.mid) o.push(w.a.slice());
    out.set(w.id,o.map(RP)); });
  return out;
}
// the part of a wall's outline between two distances along it from its start (−Infinity / Infinity: up to the joint) — for door and window holes
function clipHalf(poly,f){ const out=[]; for(let i=0;i<poly.length;i++){ const A=poly[i], B=poly[(i+1)%poly.length], fa=f(A), fb=f(B);
    if(fa>=0) out.push(A); if((fa>=0)!==(fb>=0)){ const k=fa/(fa-fb); out.push([A[0]+(B[0]-A[0])*k,A[1]+(B[1]-A[1])*k]); } } return out; }
function wcWallPiece(w,poly,s0,s1){ const u=dirOf(w), s=p=>dot(sub(p,w.a),u); let o=poly;
  if(isFinite(s0)) o=clipHalf(o,p=>s(p)-s0); if(isFinite(s1)) o=clipHalf(o,p=>s1-s(p));
  const r=[]; o.map(RP).forEach(p=>{ const q=r[r.length-1]; if(!q||len(sub(p,q))>1e-9) r.push(p); }); if(r.length>1&&len(sub(r[0],r[r.length-1]))<=1e-9) r.pop(); return r; }

/* ---------- fitting walls to known room outlines (Revit rooms from IFC) ----------
   Revit bounds rooms by walls and by room separation lines, and a wall can be set "not room-bounding"; IFC gives the rooms'
   outlines but neither of those. So: a wall that runs through the inside of a room is marked not room-bounding (nb), and
   where a room's edge has no wall along it (open plan, or two walls stopping short of each other) a room separation line is
   added there (a zero-thick line: sep, c), joined to the walls at its ends. Returns the healed walls with those changes. */
function wcFitRooms(walls,rooms,opts){ opts=opts||{}; const step=0.05, near=opts.near==null?0.03:opts.near;
  let ws=wcHeal(walls).filter(w=>lenOf(w)>TOL).map(w=>Object.assign({},w));   // a short piece can close up to nothing when joined
  const segDist=(p,a,b)=>{ const v=sub(b,a), L2=dot(v,v)||1e-12, t=Math.max(0,Math.min(1,dot(sub(p,a),v)/L2)); return len(sub(p,add(a,mul(v,t)))); };
  const edgeDist=(p,o)=>Math.min(...o.map((a,i)=>segDist(p,a,o[(i+1)%o.length])));
  // 0. Revit joins walls at their faces and cores; here an end that stops inside another wall's thickness is carried on to that
  //    wall's centre line (even where it already meets a third wall there), and an end a hair short of a wall in line meets its end
  ws.forEach(w=>{ if(w.c) return; ['a','b'].forEach(k=>{ const p=w[k], u=unit(sub(p,k==='a'?w.b:w.a)); let best=null;
      ws.forEach(o=>{ if(o===w||o.c||o.t<=0||parallel(w,o)) return; const al=along(o,p); if(Math.abs(al.off)<=TOL||Math.abs(al.off)>o.t/2+near) return;
        if(al.s<-o.t/2-near||al.s>al.L+o.t/2+near) return; const X=lineX(p,u,o.a,dirOf(o)); if(!X) return; const d=len(sub(X,p));
        if(d<=o.t/2+near+1e-9&&(!best||d<best.d)) best={d,X}; });
      if(best) w[k]=RP(best.X); }); });
  ws.forEach(w=>{ if(w.c) return; ['a','b'].forEach(k=>{ const p=w[k]; ws.forEach(o=>{ if(o===w||o.c||!parallel(w,o)) return; [o.a,o.b].forEach(q=>{ const d=len(sub(q,p)); if(d>TOL&&d<=0.05&&Math.abs(along(o,p).off)<=0.002) w[k]=q.slice(); }); }); }); });
  ws=ws.filter(w=>lenOf(w)>TOL);
  // 1. walls running through a room are not room-bounding
  ws.forEach(w=>{ if(w.c) return; const L=lenOf(w), u=dirOf(w);
    if(rooms.some(r=>[0.2,0.35,0.5,0.65,0.8].every(f=>{ const p=add(w.a,mul(u,L*f)); return pointIn(p,r.outline)&&edgeDist(p,r.outline)>w.t/2+0.02; }))) w.nb=1; });
  const solid=ws.filter(w=>!w.c&&!w.nb);
  const coverBy=p=>solid.find(w=>{ const al=along(w,p); return al.s>=-w.t/2-0.02&&al.s<=al.L+w.t/2+0.02&&Math.abs(al.off)<=w.t/2+near; });
  // 2. the parts of each room edge with no wall along them
  const raw=[];
  rooms.forEach(r=>{ const o=r.outline; for(let i=0;i<o.length;i++){ const a=o[i], b=o[(i+1)%o.length], L=len(sub(b,a)); if(L<step) continue; const u=mul(sub(b,a),1/L);
    const n=Math.max(1,Math.round(L/step)), free=[]; for(let k=0;k<n;k++){ const s=(k+0.5)*L/n; free.push(!coverBy(add(a,mul(u,s)))); }
    let k=0; while(k<n){ if(!free[k]){ k++; continue; } let j=k; while(j+1<n&&free[j+1]) j++;
      const s0=k===0?0:k*L/n, s1=j===n-1?L:(j+1)*L/n; if(s1-s0>=step*0.99){
        // an end meets the centre line of a wall crossing the edge there; with only a wall in line with the edge, that wall's end
        const end=(s,dirSign)=>{ const p=add(a,mul(u,s)), q=add(p,mul(u,dirSign*near)), cov=solid.filter(w=>{ const al=along(w,q); return al.s>=-w.t/2-0.02&&al.s<=al.L+w.t/2+0.02&&Math.abs(al.off)<=w.t/2+near; });
          let best=null; cov.forEach(w=>{ if(parallel(w,{a:[0,0],b:u})) return; const X=lineX(p,u,w.a,dirOf(w)); if(X&&(!best||len(sub(X,p))<len(sub(best,p)))) best=X; });
          if(best) return best; const w=cov[0]; if(!w) return p; return len(sub(w.a,p))<len(sub(w.b,p))?w.a.slice():w.b.slice(); };
        raw.push([end(s0,-1),end(s1,1)]); }
      k=j+1; } } });
  // 3. one line where two rooms share it: lines on the same line are merged
  const lines=[]; raw.forEach(([p,q])=>{ if(len(sub(q,p))<TOL) return; const u=unit(sub(q,p));
    const same=lines.find(l=>Math.abs(cross(l.u,u))<1e-6&&Math.abs(cross(l.u,sub(p,l.o)))<0.01); const t=x=>dot(sub(x,same?same.o:p),same?same.u:u);
    if(!same){ lines.push({o:p,u,iv:[[0,len(sub(q,p))]]}); return; } const a=Math.min(t(p),t(q)), b=Math.max(t(p),t(q)); same.iv.push([a,b]); });
  let k=0; lines.forEach(l=>{ l.iv.sort((x,y)=>x[0]-y[0]); const m=[]; l.iv.forEach(iv=>{ const last=m[m.length-1]; if(last&&iv[0]<=last[1]+0.01) last[1]=Math.max(last[1],iv[1]); else m.push(iv.slice()); });
    m.forEach(iv=>ws.push({id:"sep"+(++k),a:RP(add(l.o,mul(l.u,iv[0]))),b:RP(add(l.o,mul(l.u,iv[1]))),t:0,c:1,sep:1})); });
  return {walls:ws}; }

// a point well inside an outline: its centroid when that is well inside, else the grid point farthest from the edges
function wcInsidePoint(o){ const segD=(p,a,b)=>{ const v=sub(b,a), L2=dot(v,v)||1e-12, t=Math.max(0,Math.min(1,dot(sub(p,a),v)/L2)); return len(sub(p,add(a,mul(v,t)))); };
  const d=p=>Math.min(...o.map((a,i)=>segD(p,a,o[(i+1)%o.length]))); let c=[0,0]; o.forEach(p=>{ c=add(c,mul(p,1/o.length)); });
  const xs=o.map(p=>p[0]), ys=o.map(p=>p[1]), x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys), span=Math.min(x1-x0,y1-y0);
  if(pointIn(c,o)&&d(c)>=Math.min(0.3,span/3)) return RP(c);
  const st=Math.max(0.02,Math.max(x1-x0,y1-y0)/80); let best=null;
  for(let x=x0+st/2;x<x1;x+=st) for(let y=y0+st/2;y<y1;y+=st){ const p=[x,y]; if(!pointIn(p,o)) continue; const dd=d(p); if(!best||dd>best.d) best={p,d:dd}; }
  return best?RP(best.p):RP(c); }

const api={wcTidyLines,wcFromRooms,wcFreeSpot,wcHeal,wcGraph,wcFaces,wcRoomAt,wcMoveWall,wcMoveRoom,wcSplit,wcDelete,wcAdd,wcNewId,wcSnap,wcKinds,wcTotals,wcTempDims,wcPointIn:pointIn,wcPolyArea:polyArea,wcWallPolys,wcWallPiece,wcFitRooms,wcInsidePoint};
if(typeof module!=="undefined"&&module.exports) module.exports=api; else Object.assign(root,api);
})(typeof window!=="undefined"?window:this);
