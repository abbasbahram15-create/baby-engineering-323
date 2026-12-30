const fs=require('fs');
const BOQ='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/walls_core.js';
const SRC='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/final/net_sim2.js';
let src=fs.readFileSync(SRC,'utf8').split('const rows=[]')[0].replace("path.resolve(__dirname,'../../boq/walls_core.js')",JSON.stringify(BOQ));
const L=new Function('require',src+'; return {wc,house,snap};')(require); const wc=L.wc;
const {wcFaces,wcRoomAt,wcMoveWall,wcMoveRoom,wcSplit,wcFromRooms,wcTotals,wcKinds}=wc;
const ptOf=(walls,o)=>{ const w=walls.find(x=>x.id===o.wall); if(!w) return null; const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], l=Math.hypot(...d)||1; return [+(w.a[0]+d[0]/l*o.s).toFixed(3),+(w.a[1]+d[1]/l*o.s).toFixed(3),'L='+l.toFixed(2)]; };
// the helper of line 39 as the design words it, WITHOUT the pick-up shift (what an opening gets when it is not "owned by the picked-up room")
function carryNoShift(oldW,newW,o){ const P=ptOf(oldW,o).slice(0,2); const onWall=(w,p)=>{ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], l=Math.hypot(...d)||1, u=[d[0]/l,d[1]/l], v=[p[0]-w.a[0],p[1]-w.a[1]], s=v[0]*u[0]+v[1]*u[1], off=v[0]*u[1]-v[1]*u[0]; return {s,off,l,u}; };
  const own=newW.find(w=>w.id===o.wall), old=oldW.find(w=>w.id===o.wall); let p=P;
  if(own){ const a=onWall(own,P), ao=onWall(old,[old.b[0],old.b[1]]); const par=Math.abs(a.u[0]*ao.u[1]-a.u[1]*ao.u[0])<1e-9; if(par){ p=[own.a[0]+a.u[0]*a.s,own.a[1]+a.u[1]*a.s]; if(a.s>=-1e-6&&a.s<=a.l+1e-6) return {wall:own.id,s:+a.s.toFixed(3)}; } }
  for(const w of newW){ const a=onWall(w,p); if(Math.abs(a.off)<1e-6&&a.s>=-1e-6&&a.s<=a.l+1e-6) return {wall:w.id,s:+a.s.toFixed(3)}; }
  return 'LOST'; }
console.log('--- line 39: picking a room up, an opening on a wall that is wholly the room\'s own ---');
{ const st=L.house('3.2.1'); st.openings.push({id:'wW',wall:'w',s:1.5,kind:'window',owner:null});   // owner null: as every imported opening (features31.js:81)
  const A=st.rooms[0], r=wcMoveRoom(st.walls,A.pt,[0,4],{snap:0.3});
  console.log('wall w before',JSON.stringify(st.walls.find(w=>w.id==='w')),'after',JSON.stringify(r.walls.find(w=>w.id==='w')),'delta',r.delta);
  const o=st.openings.find(x=>x.id==='wW'); console.log('3.2 today (wall id and s kept): window point',ptOf(st.walls,o),'->',ptOf(r.walls,o));
  console.log('helper as worded, opening NOT taken as the room\'s own (no shift):',JSON.stringify(carryNoShift(st.walls,r.walls,o)));
  const dA=st.openings.find(x=>x.id==='dA'); console.log('door dA on shared-line wall s: today',ptOf(st.walls,dA),'->',ptOf(r.walls,dA),' helper without shift:',JSON.stringify(carryNoShift(st.walls,r.walls,dA)),' walls now:',r.walls.map(w=>w.id+JSON.stringify([w.a,w.b])).join(' ')); }
console.log('\n--- line 35: "fails today" ---');
{ const sq=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]], run=(items)=>{ const res=wcFromRooms(items.map(i=>({id:i[0],outline:i[1],openings:[]})),{thk:{outside:0.2},maxGap:0.40}); const f=wcFaces(res.walls);
    return {bad:res.bad,rooms:items.map(i=>{ const F=wcRoomAt(res.walls,res.pts[i[0]],f); return i[0]+':'+(F?F.area.toFixed(2)+'/'+F.perim.toFixed(2):'open'); }),all:wcTotals(res.walls,wcKinds(res.walls,items.map(i=>({id:i[0],pt:res.pts[i[0]]})))).all}; };
  console.log('two rooms 20 cm apart:',JSON.stringify(run([['A',sq(0,0,3,4)],['B',sq(3.2,0,3,3)]])));
  console.log('classic T:',JSON.stringify(run([['A',sq(0,0,3,6.2)],['B',sq(3.2,0,3,3)],['C',sq(3.2,3.2,3,3)]])));
  console.log('gap 0.25 (should be right today):',JSON.stringify(run([['A',sq(0,0,3,4)],['B',sq(3.25,0,3,3)]]))); }
console.log('\n--- line 38: "fails today" ---');
{ const W=(id,a,b,t)=>({id,a,b,t}); const ws=[W('s',[0,0],[8,0],0.2),W('e',[8,0],[8,6],0.2),W('n',[8,6],[0,6],0.2),W('w',[0,6],[0,0],0.2),W('h',[0,3],[8,3],0.1),W('up',[4,3],[4,6],0.1),W('dn',[4,0],[4,3],0.1)];
  const areas=w=>{ const f=wcFaces(w); return [[2,1.5],[6,1.5],[2,4.5],[6,4.5]].map(p=>{ const F=wcRoomAt(w,p,f); return F?+F.area.toFixed(4):null; }); };
  const m=wcMoveWall(ws,'up',0.5); console.log('before',areas(ws),' after moving up 0.5: dn =',JSON.stringify([m.find(w=>w.id==='dn').a,m.find(w=>w.id==='dn').b]),'up =',JSON.stringify([m.find(w=>w.id==='up').a,m.find(w=>w.id==='up').b]),'areas',areas(m));
  const bx=[W('s',[0,0],[6,0],0.2),W('e',[6,0],[6,4],0.2),W('n',[6,4],[0,4],0.2),W('w',[0,4],[0,0],0.2)]; const sp=wcSplit(bx,'s',3), mv=wcMoveWall(sp,'s',1);
  console.log('split then move s 1 m:',mv.map(w=>w.id+JSON.stringify([w.a,w.b])).join(' ')); const back=wcMoveWall(mv,'s',-1); console.log('moved back:',back.map(w=>w.id+JSON.stringify([w.a,w.b])).join(' ')); }
