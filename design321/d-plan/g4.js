const path=process.argv[2]||'../../boq/walls_core.js'; const W=require(path); const f4=v=>Math.round(v*1e4)/1e4;
const wall=(id,a,b,t)=>({id,a,b,t:t==null?0.2:t}); const rect=(id,x,y,w,h)=>({id,outline:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
const slanted=ws=>ws.filter(w=>!w.c&&Math.abs(w.a[0]-w.b[0])>1e-6&&Math.abs(w.a[1]-w.b[1])>1e-6).map(w=>[w.id,w.a,w.b]);
const areas=ws=>W.wcFaces(ws).map(f=>f4(f.area));
let ws=[wall('s',[0,0],[8,0]),wall('e',[8,0],[8,6]),wall('n',[8,6],[0,6]),wall('w',[0,6],[0,0]),wall('h',[0,3],[8,3],0.1),wall('up',[4,3],[4,6],0.1),wall('dn',[4,0],[4,3],0.1)];
let m=W.wcMoveWall(ws,'up',0.5); console.log('"+" 1+2: up',JSON.stringify([m.find(w=>w.id==='up').a,m.find(w=>w.id==='up').b]),'dn',JSON.stringify([m.find(w=>w.id==='dn').a,m.find(w=>w.id==='dn').b]),'slanted',slanted(m).length,'areas',areas(ws),'->',areas(m),'walls',m.length);
ws=[wall('s',[0,0],[8,0]),wall('e',[8,0],[8,6]),wall('n',[8,6],[0,6]),wall('w',[0,6],[0,0]),wall('l',[0,3],[4,3],0.1),wall('r',[4,3],[8,3],0.1),wall('up',[4,3],[4,6],0.1),wall('dn',[4,0],[4,3],0.1)];
for(const d of [0.5,-0.5]){ m=W.wcMoveWall(ws,'up',d); console.log('"+" 4 arms d',d,': slanted',slanted(m).length,'areas',areas(ws),'->',areas(m),'walls',m.length, JSON.stringify(m.filter(w=>['l','r','up','dn'].includes(w.id)||!/^[senw]$/.test(w.id)).map(w=>[w.id,w.a,w.b]))); }
for(const gap of [0.1,0.2,0.25]){ const items=[rect('A',0,0,3,3),rect('B',3+gap,0,3,3)]; const res=W.wcFromRooms(items,{thk:{outside:0.2},maxGap:0.4});
 const south=res.walls.filter(w=>!w.c&&Math.abs(w.a[1]-w.b[1])<1e-9&&Math.abs(w.a[1]+0.1)<1e-9); const sA=south.find(w=>Math.min(w.a[0],w.b[0])<1); const u=[sA.b[0]-sA.a[0],sA.b[1]-sA.a[1]], right=[u[1],-u[0]];
 for(const out of [0.5,-0.5]){ const d=(right[1]<0?1:-1)*out; const mv=W.wcMoveWall(res.walls,sA.id,d); console.log('converted row gap',gap,'A south',out>0?'0.5 out':'0.5 in','-> slanted',JSON.stringify(slanted(mv)),'rooms',items.map(it=>{const f=W.wcRoomAt(mv,res.pts[it.id]);return it.id+' '+(f?f4(f.area)+'/'+f4(f.perim):'OPEN');}).join(' '),'walls',res.walls.length,'->',mv.length); } }
// split then move
ws=[wall('s',[0,0],[6,0]),wall('e',[6,0],[6,4]),wall('n',[6,4],[0,4]),wall('w',[0,4],[0,0])]; let sp=W.wcSplit(ws,'s',3); m=W.wcMoveWall(sp,'s',1);
console.log('split s at 3 then move s 1 m:',JSON.stringify(m.map(w=>[w.id,w.a,w.b,w.t])),'slanted',slanted(m).length,'areas',areas(ws),'->',areas(m));
const back=W.wcMoveWall(m,'s',-1); console.log('  moved back:',JSON.stringify(back.map(w=>[w.id,w.a,w.b])),'areas',areas(back));
// fuzz as g3_moves
let seed=777; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}; const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),pick=a=>a[Math.floor(rnd()*a.length)],r2=v=>Math.round(v*20)/20;
function bsp(Wd,Hd,n){let id=0;const walls=[],cells=[{x0:0,y0:0,x1:Wd,y1:Hd}];const add=(a,b,t)=>walls.push({id:'w'+(++id),a,b,t});add([0,0],[Wd,0],0.2);add([Wd,0],[Wd,Hd],0.2);add([Wd,Hd],[0,Hd],0.2);add([0,Hd],[0,0],0.2);
 for(let k=0;k<n;k++){const big=cells.filter(c=>Math.max(c.x1-c.x0,c.y1-c.y0)>=4);if(!big.length)break;const c=pick(big),vert=(c.x1-c.x0)>=(c.y1-c.y0);
  if(vert){const x=r2(c.x0+1.5+rnd()*(c.x1-c.x0-3));add([x,c.y0],[x,c.y1],0.1);cells.splice(cells.indexOf(c),1,{x0:c.x0,y0:c.y0,x1:x,y1:c.y1},{x0:x,y0:c.y0,x1:c.x1,y1:c.y1});}
  else{const y=r2(c.y0+1.5+rnd()*(c.y1-c.y0-3));add([c.x0,y],[c.x1,y],0.1);cells.splice(cells.indexOf(c),1,{x0:c.x0,y0:c.y0,x1:c.x1,y1:y},{x0:c.x0,y0:y,x1:c.x1,y1:c.y1});}}return walls;}
let moves=0,lost=0,skew=0,added=0,same=0; const sigs=[];
for(let k=0;k<400;k++){let ws=bsp(ri(8,20),ri(6,15),ri(2,10));const n0=W.wcFaces(ws).length;
 for(let j=0;j<5;j++){const w=pick(ws),td=W.wcTempDims(ws,w.id);const lim=Math.min(0.5,...td.map(t=>t.dist-0.3));if(!(lim>0.05))continue;const d=(rnd()<0.5?-1:1)*r2(0.05+rnd()*(lim-0.05));if(!d)continue;const before=ws;ws=W.wcMoveWall(ws,w.id,d);moves++;
  const fs=W.wcFaces(ws);const sk=ws.filter(x=>Math.abs(x.a[0]-x.b[0])>1e-7&&Math.abs(x.a[1]-x.b[1])>1e-7); sigs.push(JSON.stringify(ws));
  if(ws.length!==before.length) added++;
  if(fs.length!==n0){lost++;ws=before;continue;} if(sk.length){skew++;ws=before;continue;} }}
console.log('fuzz: moves',moves,'rooms lost/added',lost,'slanted',skew,'moves that added a wall',added);
require('fs').writeFileSync(__dirname+'/sig4_'+(path.includes('fix')?'fix':'old')+'.json',JSON.stringify(sigs));
