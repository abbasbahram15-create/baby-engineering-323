const path=process.argv[2]||'../../boq/walls_core.js'; const W=require(path); const f4=v=>Math.round(v*1e4)/1e4;
const rect=(id,x,y,w,h)=>({id,outline:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
function rep(name,items,opts){ const res=W.wcFromRooms(items,opts||{thk:{outside:0.2},maxGap:0.4}), faces=W.wcFaces(res.walls);
 console.log(name+' | bad:['+res.bad+'] | '+items.map(it=>{const f=W.wcRoomAt(res.walls,res.pts[it.id],faces);return it.id+' '+f4(Math.abs(W.wcPolyArea(it.outline)))+'->'+(f?f4(f.area)+'/'+f4(f.perim):'open');}).join(' ; ')+' | walls '+res.walls.length+' totals '+JSON.stringify(W.wcTotals(res.walls,W.wcKinds(res.walls,items.map(it=>({id:it.id,pt:res.pts[it.id]})))))); return res;}
rep('two rooms diff depth gap .2',[rect('A',0,0,3,4),rect('B',3.2,0,3,3)]);
rep('two rooms same depth gap .2',[rect('A',0,0,3,3),rect('B',3.2,0,3,3)]);
const T=g=>[rect('A',0,0,3,6+g),rect('B',3+g,0,3,3),rect('C',3+g,3+g,3,3)];
const r=rep('classic T gap .2',T(0.2)); console.log(JSON.stringify(r.walls.filter(w=>Math.abs(w.a[0]-3.1)<1e-9&&Math.abs(w.b[0]-3.1)<1e-9).map(w=>[w.id,w.a[1],w.b[1],w.t])));
rep('classic T gap .1 out .1',T(0.1),{thk:{outside:0.1}});
rep('classic T gap .1',T(0.1));
rep('app layout: living 5.5x4.5, kitchen 20cm beside, master above kitchen',[rect('L',0,0,5.5,4.5),rect('K',5.7,0,4,3.2),rect('M',5.7,3.4,4,4.5)]);
let seed=99; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}; const by={};
const sig=[];
for(let k=0;k<600;k++){ const items=[]; let x=0; const cols=2+Math.floor(rnd()*3), gap=[0.1,0.15,0.2,0.25][Math.floor(rnd()*4)];
 for(let i=0;i<cols;i++){ const w=2+Math.round(rnd()*40)/20; let y=0; const rws=1+Math.floor(rnd()*3); for(let j=0;j<rws;j++){ const hgt=2+Math.round(rnd()*40)/20; items.push(rect('r'+i+'_'+j,x,y,w,hgt)); y+=hgt+gap;} x+=w+gap;}
 const r2=W.wcFromRooms(items), faces=W.wcFaces(r2.walls); const wrong=items.some(it=>{const f=W.wcRoomAt(r2.walls,r2.pts[it.id],faces);return !f||Math.abs(f.area-Math.abs(W.wcPolyArea(it.outline)))>1e-6;});
 by[gap]=by[gap]||{layouts:0,wrong:0,toast:0}; by[gap].layouts++; if(wrong)by[gap].wrong++; if(r2.bad.length)by[gap].toast++; sig.push(JSON.stringify([gap,wrong,r2.walls,r2.openings,r2.pts])); }
console.log(JSON.stringify(by)); require('fs').writeFileSync('/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/d-plan/sig_'+(path.includes('fix')?'fix':'old')+'.json',JSON.stringify(sig));
