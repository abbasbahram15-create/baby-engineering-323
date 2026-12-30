// Line 46 on the real sample: the rooms of each opening by the 3.2 rule and with the fall-back as the design words it.
const fs=require('fs'); const B='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/';
const r4=v=>Math.round(v*1e4)/1e4;
const wc=require(B+'boq/walls_core.js'), ifc=require(B+'boq/ifc_core.js');
console.log('ifc api:',Object.keys(ifc).join(','));
const SRC=B+'design321/final/net_sim2.js';
let src=fs.readFileSync(SRC,'utf8').split('const rows=[]')[0].replace("path.resolve(__dirname,'../../boq/walls_core.js')",JSON.stringify(B+'boq/walls_core.js'));
const L=new Function('require',src+'; return {opRooms};')(require);
const t0=Date.now(); const text=fs.readFileSync(B+'ifc_sample_in/Pacific Continental Residence Sample.ifc','utf8'); const model=ifc.ifcParse(text); console.log('parsed in',Date.now()-t0,'ms');
const levels=(model&&model.storeys||[]).filter(s=>s.spaces.length||s.walls.length);   // ifcLevels, boq/features31.js:22 const r4=v=>Math.round(v*1e4)/1e4;
levels.forEach(s=>{ if(!s.spaces.length){ console.log(s.name,': rooms 0, walls',s.walls.length); return; }
  // as ifcImport does (boq/features31.js:75-91)
  const fit=wc.wcFitRooms(s.walls,s.spaces).walls, orig=new Map(s.walls.map(w=>[w.id,w])), byId=new Map(fit.map(w=>[w.id,w]));
  const walls=fit.map(w=>{ const o={id:w.id,a:w.a.slice(),b:w.b.slice(),t:w.t}; if(w.c) o.c=1; if(w.sep) o.sep=1; if(w.nb) o.nb=1; return o; });
  const ops=[]; s.openings.forEach(o=>{ const w=byId.get(o.wall), w0=orig.get(o.wall); if(!w||!w0) return;
    const L0=Math.hypot(w0.b[0]-w0.a[0],w0.b[1]-w0.a[1])||1, c=[w0.a[0]+(w0.b[0]-w0.a[0])/L0*o.s,w0.a[1]+(w0.b[1]-w0.a[1])/L0*o.s];
    const Ln=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1, sN=((c[0]-w.a[0])*(w.b[0]-w.a[0])+(c[1]-w.a[1])*(w.b[1]-w.a[1]))/Ln;
    ops.push({id:o.id,wall:w.id,s:r4(Math.max(0,Math.min(Ln,sN))),w:r4(o.w),kind:o.kind,owner:null}); });
  const rooms=s.spaces.map((sp,i)=>({id:'r'+i+':'+(sp.name||''),pt:wc.wcInsidePoint(sp.outline)}));
  const data={walls,openings:ops,rooms};
  const cnt=on=>{ const d=ops.filter(o=>o.kind==='door'&&(on[o.id]||[]).length).length, w=ops.filter(o=>o.kind!=='door'&&(on[o.id]||[]).length).length; return d+' doors / '+w+' windows'; };
  const a=L.opRooms(data,false).on, b=L.opRooms(data,true);
  console.log(s.name,': walls',walls.length,'rooms',rooms.length,'| on the plan',ops.filter(o=>o.kind==='door').length,'doors /',ops.filter(o=>o.kind!=='door').length,'windows');
  console.log('  3.2 rule:',cnt(a),'| with the fall-back (t/2+0.1, +0.5, +1.0):',cnt(b.on));
  ops.filter(o=>!(a[o.id]||[]).length).forEach(o=>{ const w=walls.find(x=>x.id===o.wall); console.log('  left out by 3.2:',o.kind,o.id,'wall',o.wall,(w.nb?'not room-bounding':'')+(w.c?' c':'')+(w.sep?' sep':''),'t',w.t,'-> fall-back rooms:',JSON.stringify(b.on[o.id])); });
  // would the fall-back change any opening that 3.2 already gave a room? (it must not)
  const diff=ops.filter(o=>(a[o.id]||[]).length&&JSON.stringify(a[o.id])!==JSON.stringify(b.on[o.id])); console.log('  openings whose rooms differ although 3.2 gave them one:',diff.length); });
