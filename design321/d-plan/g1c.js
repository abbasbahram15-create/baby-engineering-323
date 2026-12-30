const W=require(process.argv[2]||'./wc_fix.js'), W0=require('../../boq/walls_core.js'); const rect=(id,x,y,w,h)=>({id,outline:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]}); const f4=v=>Math.round(v*1e4)/1e4;
let seed=99; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}; let shown={};
for(let k=0;k<600;k++){ const items=[]; let x=0; const cols=2+Math.floor(rnd()*3), gap=[0.1,0.15,0.2,0.25][Math.floor(rnd()*4)];
 for(let i=0;i<cols;i++){ const w=2+Math.round(rnd()*40)/20; let y=0; const rws=1+Math.floor(rnd()*3); for(let j=0;j<rws;j++){ const hgt=2+Math.round(rnd()*40)/20; items.push(rect('r'+i+'_'+j,x,y,w,hgt)); y+=hgt+gap;} x+=w+gap;}
 const r2=W.wcFromRooms(items), faces=W.wcFaces(r2.walls);
 const worst=Math.max(...items.map(it=>{const f=W.wcRoomAt(r2.walls,r2.pts[it.id],faces); const a0=Math.abs(W.wcPolyArea(it.outline)); return f?Math.abs(f.area-a0):99;}));
 if(worst>0.03&&(shown[gap]||0)<1&&items.length<=5){ shown[gap]=(shown[gap]||0)+1; console.log('gap',gap,'layout',k,JSON.stringify(items.map(i=>[i.id,i.outline[0].map(f4),i.outline[2].map(f4)])));
   console.log(' rooms:',items.map(it=>{const f=W.wcRoomAt(r2.walls,r2.pts[it.id],faces);return it.id+' '+f4(Math.abs(W.wcPolyArea(it.outline)))+'->'+(f?f4(f.area):'open');}).join(' ; '));
   console.log(' walls:',JSON.stringify(r2.walls.map(w=>[w.id,w.a.map(f4),w.b.map(f4),w.t,w.c?'c':''])));
   const r0=W0.wcFromRooms(items); console.log(' old walls:',JSON.stringify(r0.walls.map(w=>[w.id,w.a.map(f4),w.b.map(f4),w.t,w.c?'c':'']))); } }
