// how big are the "wrong" sizes at 10 and 15 cm gaps today?
const W=require(process.argv[2]||'../../boq/walls_core.js'); const rect=(id,x,y,w,h)=>({id,outline:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
let seed=99; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}; let mx={},ex=null;
for(let k=0;k<600;k++){ const items=[]; let x=0; const cols=2+Math.floor(rnd()*3), gap=[0.1,0.15,0.2,0.25][Math.floor(rnd()*4)];
 for(let i=0;i<cols;i++){ const w=2+Math.round(rnd()*40)/20; let y=0; const rws=1+Math.floor(rnd()*3); for(let j=0;j<rws;j++){ const hgt=2+Math.round(rnd()*40)/20; items.push(rect('r'+i+'_'+j,x,y,w,hgt)); y+=hgt+gap;} x+=w+gap;}
 const r2=W.wcFromRooms(items), faces=W.wcFaces(r2.walls);
 items.forEach(it=>{const f=W.wcRoomAt(r2.walls,r2.pts[it.id],faces); const a0=Math.abs(W.wcPolyArea(it.outline)); const d=f?Math.abs(f.area-a0):99; const rel=d/a0; if(d>1e-6){ mx[gap]=mx[gap]||{n:0,maxAbs:0,maxRel:0}; mx[gap].n++; mx[gap].maxAbs=Math.max(mx[gap].maxAbs,d); mx[gap].maxRel=Math.max(mx[gap].maxRel,rel); if(gap!==0.2&&!ex) ex={gap,items:items.map(i=>[i.id,i.outline[0],i.outline[2]]),room:it.id,a0,a1:f&&f.area,poly:f&&f.poly}; }}); }
console.log(JSON.stringify(mx)); console.log(JSON.stringify(ex));
