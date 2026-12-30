/* ============================================================
   v3.1 — the 3D view. three.js (r128) is loaded from the approved library site only when the 3D view opens.
   Walls are drawn as instanced boxes (fast on phones); typical floors are stacked as many times as they repeat.
   "Only this" shows the part chosen in the list; "Whole building" shows everything with that part solid and the rest faded.
   ============================================================ */
const THREE_URL="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js", THREE_MARK="sha384-CI3ELBVUz9XQO+97x6nwMDPosPR5XvsxW2ua7N1Xeygeh1IxtgqtCkGfQY9WWdHu";   // a changed file does not run
let pl3dMode="only", pl3dLoad=null, pl3d=null;   // pl3d = the live view {renderer, canvas, ...}
function pl3dPanel(scope){
  return "<div class='pl-3d-bar btn-row'><div class='seg' role='tablist'><button class='"+(pl3dMode==="only"?"on":"")+"' data-act='pl3dAll' data-v='only'>"+h(T("Only this"))+"</button>"+
    "<button class='"+(pl3dMode==="all"?"on":"")+"' data-act='pl3dAll' data-v='all'>"+h(T("Whole building"))+"</button></div>"+
    "<button class='btn ghost small' data-act='pl3dFit'>"+h(T("Fit"))+"</button></div>"+
    "<div class='pl-3d-wrap'><canvas class='pl-3d' aria-label='"+h(T("3D view"))+"'></canvas><div class='pl-3d-msg' role='status'>"+h(T("Loading the 3D view…"))+"</div></div>"+
    "<p class='hint'>"+h(T("Drag to turn · scroll or pinch to zoom · right-drag or two fingers to move · double-click to fit."))+"</p>";
}
function pl3dLib(){ if(window.THREE) return Promise.resolve(window.THREE); if(!pl3dLoad) pl3dLoad=loadScript(THREE_URL,THREE_MARK).then(()=>window.THREE).catch(e=>{ pl3dLoad=null; throw e; }); return pl3dLoad; }
const pl3dFloorH=f=>Math.max(2.4,...rooms.filter(r=>r.floorId===f.id).map(r=>num(r.wallHeightM,num(P.wallHeightDefault,2.8))));
// what to draw: storeys [{z, boxes, slabs}] and which boxes are the chosen part
function pl3dModel(scope){
  const sel=planScope(), rm=plRoomMap(), roomSel=sel.hl||(sel.kind==="room"?sel.id:null);
  const storeysOf=s=>{ if(typeof wl3dBoxes==="function"&&wlHas(s)) return wl3dBoxes(s);   // v3.2: built from the walls
    const d=plItems(s); if(!d.items.length) return null; return pcBoxes(d.items,rm,plWallOpts(s)); };
  const isRoom=b=>b.slab?b.roomId===roomSel:(b.rooms||[b.roomId]).includes(roomSel);
  if(pl3dMode==="only"&&sel.kind!=="project"){
    const s=sel.kind==="unit"?{kind:"unit",id:sel.id}:{kind:"floor",id:sel.id}; let boxes=storeysOf(s)||[]; const holes=boxes.holes||0, walled=!!boxes.walled;
    if(roomSel) boxes=boxes.filter(isRoom);
    return {storeys:[{z:0,boxes}],hl:()=>true,holes,walled};
  }
  const st=[]; let z=0;
  let holes=0, walled=false;
  floors.slice().sort(plByOrder).forEach(f=>{ const b=storeysOf({kind:"floor",id:f.id})||[]; const H=pl3dFloorH(f)+0.15; for(let k=0;k<rep(f);k++){ st.push({z,boxes:b,floorId:f.id}); z+=H; holes+=b.holes||0; walled=walled||!!b.walled; } });
  let hl=()=>true;
  if(pl3dMode==="all"&&sel.kind!=="project"){
    if(roomSel) hl=(b)=>isRoom(b);
    else if(sel.kind==="unit") hl=(b)=>(b.groups||[b.groupId]).some(g=>g&&String(g).indexOf(sel.id+"#")===0);
    else if(sel.kind==="floor") hl=(b,s)=>s.floorId===sel.id;
  }
  return {storeys:st,hl,holes,walled};
}
function pl3dColor(T3,b,css){
  if(b.kind==="party") return new T3.Color(css.warn);
  if(b.kind==="outside"||b.kind==="corner") return new T3.Color(css.wall);
  return new T3.Color().setHSL(plHue(b.groupId)/360,0.35,0.7);
}
function pl3dCss(){ const s=getComputedStyle(document.documentElement), g=k=>(s.getPropertyValue(k)||"").trim();
  const dark=document.documentElement.getAttribute("data-theme")==="dark"||(!document.documentElement.getAttribute("data-theme")&&matchMedia("(prefers-color-scheme: dark)").matches);
  return {bg:g("--surface-2")||"#f5f7f9",warn:g("--warn")||"#a15c00",accent:g("--accent")||"#0b5cad",wall:dark?"#8b98a6":"#cfd5dc",slab:dark?"#3a4654":"#e4e8ec"}; }
function pl3dDispose(){ if(!pl3d) return; try{ cancelAnimationFrame(pl3d.raf); pl3d.ro&&pl3d.ro.disconnect(); pl3d.scene.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) [].concat(o.material).forEach(m=>m.dispose()); }); pl3d.renderer.dispose(); pl3d.renderer.forceContextLoss&&pl3d.renderer.forceContextLoss(); }catch(e){} pl3d=null; }
async function pl3dMount(){
  const canvas=document.querySelector("canvas.pl-3d");
  if(pl3d&&(!canvas||pl3d.canvas!==canvas)) pl3dDispose();
  if(!canvas||canvas.__m) return; canvas.__m=1; window.__pl3d={ready:false};
  const msg=canvas.parentElement.querySelector(".pl-3d-msg");
  let T3; try{ T3=await pl3dLib(); }catch(e){ if(msg) msg.textContent=T("The 3D view needs the internet the first time, to load its 3D library. The plan works without it."); return; }
  if(!document.body.contains(canvas)) return;
//@{full
  const css=pl3dCss(), model=typeof plWith==="function"?plWith(()=>pl3dModel(planScope())):pl3dModel(planScope());   // the site app draws from its own copy
//@}
//@{boq
  const css=pl3dCss(), model=pl3dModel(planScope());   // the site app draws from its own copy
//@}
  const renderer=new T3.WebGLRenderer({canvas,antialias:true}); renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const scene=new T3.Scene(); scene.background=new T3.Color(css.bg);
  scene.add(new T3.HemisphereLight(0xffffff,0x667788,0.85)); const sun=new T3.DirectionalLight(0xffffff,0.55); sun.position.set(30,60,20); scene.add(sun);
  const camera=new T3.PerspectiveCamera(40,1,0.1,10000);
  // walls: one instanced mesh for the chosen part, one (faded) for the rest
  const all=[]; model.storeys.forEach(s=>s.boxes.forEach(b=>{ if(!b.slab) all.push({b,s}); }));
  const on=all.filter(o=>model.hl(o.b,o.s)), off=all.filter(o=>!model.hl(o.b,o.s));
  const box=new T3.BoxGeometry(1,1,1), m4=new T3.Matrix4(), q=new T3.Quaternion(), up=new T3.Vector3(0,1,0), bb=new T3.Box3();
  const inst=(list,faded)=>{ if(!list.length) return; const mat=new T3.MeshLambertMaterial(faded?{transparent:true,opacity:0.13,depthWrite:false}:{});
    const im=new T3.InstancedMesh(box,mat,list.length);
    list.forEach((o,i)=>{ const b=o.b; q.setFromAxisAngle(up,b.ang); const pos=new T3.Vector3(b.x,o.s.z+b.z+b.h/2,-b.y); m4.compose(pos,q,new T3.Vector3(b.len,b.h,b.thk)); im.setMatrixAt(i,m4); im.setColorAt(i,faded?new T3.Color(css.wall):pl3dColor(T3,b,css));
      bb.expandByPoint(pos.clone().add(new T3.Vector3(b.len/2+b.thk,b.h/2,b.len/2+b.thk))); bb.expandByPoint(pos.clone().sub(new T3.Vector3(b.len/2+b.thk,b.h/2,b.len/2+b.thk))); });
    im.instanceMatrix.needsUpdate=true; if(im.instanceColor) im.instanceColor.needsUpdate=true; scene.add(im); };
  // v3.2: walls as their joined outlines, raised to their height (one merged mesh for the chosen part, one faded for the rest)
  const prisms=(list,faded)=>{ if(!list.length) return; const pos=[], nor=[], col=[];
    list.forEach(o=>{ const b=o.b, z=o.s.z+b.z, g=new T3.ExtrudeGeometry(new T3.Shape(b.poly.map(p=>new T3.Vector2(p[0],p[1]))),{depth:b.h,bevelEnabled:false});
      g.rotateX(-Math.PI/2); g.translate(0,z,0); const P2=g.attributes.position.array, N2=g.attributes.normal.array, c=faded?new T3.Color(css.wall):pl3dColor(T3,b,css);
      for(let i=0;i<P2.length;i++){ pos.push(P2[i]); nor.push(N2[i]); } for(let i=0;i<P2.length/3;i++) col.push(c.r,c.g,c.b); g.dispose();
      b.poly.forEach(p=>{ bb.expandByPoint(new T3.Vector3(p[0],z,-p[1])); bb.expandByPoint(new T3.Vector3(p[0],z+b.h,-p[1])); }); });
    const geo=new T3.BufferGeometry(); geo.setAttribute("position",new T3.Float32BufferAttribute(pos,3)); geo.setAttribute("normal",new T3.Float32BufferAttribute(nor,3)); geo.setAttribute("color",new T3.Float32BufferAttribute(col,3));
    scene.add(new T3.Mesh(geo,new T3.MeshLambertMaterial(faded?{color:css.wall,transparent:true,opacity:0.13,depthWrite:false}:{vertexColors:true}))); };
  inst(on.filter(o=>!o.b.prism),false); inst(off.filter(o=>!o.b.prism),true); prisms(on.filter(o=>o.b.prism),false); prisms(off.filter(o=>o.b.prism),true);
  // floors: one thin slab per room (the shape is shared between storeys)
  const geo=new Map(), slabMat=new T3.MeshLambertMaterial({color:css.slab}), slabFaded=new T3.MeshLambertMaterial({color:css.slab,transparent:true,opacity:0.18,depthWrite:false});
  model.storeys.forEach(s=>s.boxes.forEach(b=>{ if(!b.slab) return; let g=geo.get(b.outline); if(!g){ const sh=new T3.Shape(b.outline.map(p=>new T3.Vector2(p[0],p[1]))); g=new T3.ExtrudeGeometry(sh,{depth:0.15,bevelEnabled:false}); g.rotateX(-Math.PI/2); geo.set(b.outline,g); }
    const mesh=new T3.Mesh(g,model.hl(b,s)?slabMat:slabFaded); mesh.position.y=s.z-0.15; scene.add(mesh); }));
  if(bb.isEmpty()) bb.set(new T3.Vector3(-5,0,-5),new T3.Vector3(5,3,5));
  // own orbit control: turn, zoom, move
  const st={theta:-0.7,phi:0.6,dist:10,target:new T3.Vector3()};
  // fit: the closest view in which all 8 corners of the model are inside the picture (8% margin) — wide or narrow (phone) pictures alike
  const corners=()=>[0,1,2,3,4,5,6,7].map(i=>new T3.Vector3(i&1?bb.max.x:bb.min.x,i&2?bb.max.y:bb.min.y,i&4?bb.max.z:bb.min.z));
  const inside=m=>{ place(); return corners().every(v=>{ v.project(camera); return Math.abs(v.x)<=m&&Math.abs(v.y)<=m&&v.z<1; }); };
  const fit=()=>{ const c=new T3.Vector3(), sz=new T3.Vector3(); bb.getCenter(c); bb.getSize(sz); st.target.copy(c);
    const hv=camera.fov*Math.PI/360, hh=Math.atan(Math.tan(hv)*(camera.aspect||1)); let hi=Math.max(4,sz.length()/2/Math.sin(Math.min(hv,hh))*1.1), lo=hi*0.2;
    for(let i=0;i<24;i++){ const mid=(lo+hi)/2; st.dist=mid; if(inside(0.92)) hi=mid; else lo=mid; } st.dist=Math.max(4,hi); };
  const place=()=>{ camera.position.set(st.target.x+st.dist*Math.cos(st.phi)*Math.sin(st.theta),st.target.y+st.dist*Math.sin(st.phi),st.target.z+st.dist*Math.cos(st.phi)*Math.cos(st.theta)); camera.lookAt(st.target); camera.near=Math.max(0.05,st.dist/500); camera.far=st.dist*50; camera.updateProjectionMatrix(); };
  const size=()=>{ const w=canvas.clientWidth||300, hgt=canvas.clientHeight||300; renderer.setSize(w,hgt,false); camera.aspect=w/hgt; camera.updateProjectionMatrix(); };
  let dirty=true; const draw=()=>{ if(pl3d) pl3d.raf=requestAnimationFrame(draw); if(!dirty) return; dirty=false; place(); renderer.render(scene,camera); };
  size(); fit();   // the picture's shape first, then the fit
  const pts=new Map(); let last=null, pinch=null;
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("pointerdown",e=>{ canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId,[e.clientX,e.clientY]); last={x:e.clientX,y:e.clientY,pan:e.button===2||e.shiftKey};
    if(pts.size===2){ const [a,b]=[...pts.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),dist:st.dist,mid:[(a[0]+b[0])/2,(a[1]+b[1])/2]}; } });
  canvas.addEventListener("pointermove",e=>{ if(!pts.has(e.pointerId)) return; pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pinch&&pts.size===2){ const [a,b]=[...pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), mid=[(a[0]+b[0])/2,(a[1]+b[1])/2]; if(d>0) st.dist=Math.max(1,pinch.dist*pinch.d/d);
      pan(mid[0]-pinch.mid[0],mid[1]-pinch.mid[1]); pinch.mid=mid; dirty=true; return; }
    if(!last||pts.size!==1) return; const dx=e.clientX-last.x, dy=e.clientY-last.y; last.x=e.clientX; last.y=e.clientY;
    if(last.pan) pan(dx,dy); else { st.theta-=dx*0.008; st.phi=Math.max(0.05,Math.min(1.53,st.phi+dy*0.008)); } dirty=true; });
  const end=e=>{ pts.delete(e.pointerId); if(pts.size<2) pinch=null; if(!pts.size) last=null; };
  canvas.addEventListener("pointerup",end); canvas.addEventListener("pointercancel",end);
  function pan(dx,dy){ const k=st.dist*0.0016, right=new T3.Vector3(Math.cos(st.theta),0,-Math.sin(st.theta)), fwd=new T3.Vector3(-Math.sin(st.theta),0,-Math.cos(st.theta));
    st.target.addScaledVector(right,-dx*k).addScaledVector(fwd,dy*k); }
  canvas.addEventListener("wheel",e=>{ e.preventDefault(); st.dist=Math.max(1,st.dist*(e.deltaY>0?1.12:1/1.12)); dirty=true; },{passive:false});
  canvas.addEventListener("dblclick",()=>{ fit(); dirty=true; });
  const ro=new ResizeObserver(()=>{ size(); dirty=true; }); ro.observe(canvas);
  pl3d={renderer,scene,camera,canvas,ro,raf:0,fit:()=>{ fit(); dirty=true; }};
  if(msg) msg.remove(); draw();
  // inView: every corner of the model is inside the picture (checked by the tests, phone included)
  const inView=()=>inside(1.0001);
  window.__pl3d={ready:true,shown:all.length,hl:on.length,floors:model.storeys.length,inView:inView(),walled:!!model.walled,holes:model.holes||0};
}
{ const _r=render; render=function(){ _r(); try{ if(document.querySelector("canvas.pl-3d")||pl3d) pl3dMount(); }catch(e){ console.error(e); } }; }
Object.assign(ACT,{
  pl3dAll:d=>{ pl3dMode=d.v==="all"?"all":"only"; render(); },
  pl3dFit:()=>{ if(pl3d) pl3d.fit(); }
});
["pl3dAll","pl3dFit"].forEach(a=>RO_ACTS.add(a));
