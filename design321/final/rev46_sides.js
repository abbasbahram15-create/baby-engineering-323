// Line 46, the deduction question: for each opening the 3.2 rule leaves out on the real sample house,
// on which side(s) of its wall does the fall-back find a room?  (same room on both sides = the wall stands inside that room)
const fs=require('fs'); const B='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/';
const r4=v=>Math.round(v*1e4)/1e4;
const wc=require(B+'boq/walls_core.js'), ifc=require(B+'boq/ifc_core.js');
const text=fs.readFileSync(B+'ifc_sample_in/Pacific Continental Residence Sample.ifc','utf8'); const model=ifc.ifcParse(text);
(model.storeys||[]).filter(s=>s.spaces.length).forEach(s=>{
  const fit=wc.wcFitRooms(s.walls,s.spaces).walls, orig=new Map(s.walls.map(w=>[w.id,w])), byId=new Map(fit.map(w=>[w.id,w]));
  const walls=fit.map(w=>{ const o={id:w.id,a:w.a.slice(),b:w.b.slice(),t:w.t}; if(w.c) o.c=1; if(w.sep) o.sep=1; if(w.nb) o.nb=1; return o; });
  const ops=[]; s.openings.forEach(o=>{ const w=byId.get(o.wall), w0=orig.get(o.wall); if(!w||!w0) return;
    const L0=Math.hypot(w0.b[0]-w0.a[0],w0.b[1]-w0.a[1])||1, c=[w0.a[0]+(w0.b[0]-w0.a[0])/L0*o.s,w0.a[1]+(w0.b[1]-w0.a[1])/L0*o.s];
    const Ln=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1, sN=((c[0]-w.a[0])*(w.b[0]-w.a[0])+(c[1]-w.a[1])*(w.b[1]-w.a[1]))/Ln;
    ops.push({id:o.id,wall:w.id,s:r4(Math.max(0,Math.min(Ln,sN))),w:r4(o.w),h:r4(o.h),kind:o.kind}); });
  const rooms=s.spaces.map((sp,i)=>({id:'r'+i,name:sp.name||'',pt:wc.wcInsidePoint(sp.outline)}));
  const faces=wc.wcFaces(walls);
  const roomAt=p=>{ const f=faces.find(f=>wc.wcPointIn(p,f.poly)); if(!f) return null; const r=rooms.find(x=>wc.wcPointIn(x.pt,f.poly)); return r?r.id+':'+r.name:null; };
  const edgeRooms=o=>{ const ids=[]; faces.forEach(f=>{ if(f.edges.some(e=>e.wall===o.wall&&o.s>=e.s0-1e-6&&o.s<=e.s1+1e-6)){ const r=rooms.find(x=>wc.wcPointIn(x.pt,f.poly)); if(r&&!ids.includes(r.id)) ids.push(r.id); } }); return ids; };
  console.log(s.name,'walls',walls.length,'faces',faces.length,'rooms',rooms.length,'openings',ops.length);
  ops.filter(o=>!edgeRooms(o).length).forEach(o=>{ const w=walls.find(x=>x.id===o.wall); const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]), u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L], n=[-u[1],u[0]], c=[w.a[0]+u[0]*o.s,w.a[1]+u[1]*o.s];
    const side=sg=>[0.1,0.5,1.0].map(d=>{ const k=(w.t||0)/2+d; return roomAt([c[0]+sg*n[0]*k,c[1]+sg*n[1]*k])||'-'; });
    console.log(' ',o.kind,o.id,'w',o.w,'x h',o.h,'| wall',w.id,'t',w.t,'len',r4(L),(w.nb?'NOT-BOUNDING':'bounding')+(w.sep?' sep':'')+(w.c?' c':''),'\n      side +:',side(1).join(' | '),'\n      side -:',side(-1).join(' | ')); }); });
