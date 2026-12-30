// Read-only simulation of the "net" of decision 14 (design doc L93) against the real pure geometry (boq/walls_core.js).
// The list logic below is copied from boq/features30.js:220-230 (wlOpRooms, wlDerivedOpenings, wlManual, wlSyncOpenings) as it is in 3.2.
const path=require('path');
const wc=require(path.resolve(__dirname,'../../../boq/walls_core.js'));
const {wcFaces,wcRoomAt,wcDelete,wcAdd,wcPointIn}=wc;
const pointIn=wc.wcPointIn;
function roomResults(walls,rooms){ const faces=wcFaces(walls), res={}; rooms.forEach(r=>{ const f=wcRoomAt(walls,r.pt,faces); res[r.id]=f?{edges:f.edges,enclosed:true,area:f.area}:{enclosed:false}; }); return res; }
function opRooms(data,faces){ faces=faces||wcFaces(data.walls); const roomOf=f=>{ const r=data.rooms.find(x=>Array.isArray(x.pt)&&pointIn(x.pt,f.poly)); return r?r.id:null; }, out={};
  data.openings.forEach(o=>{ const ids=[]; faces.forEach(f=>{ if(f.edges.some(e=>e.wall===o.wall&&o.s>=e.s0-1e-6&&o.s<=e.s1+1e-6)){ const id=roomOf(f); if(id&&!ids.includes(id)) ids.push(id); } }); out[o.id]=ids; });
  return out; }
function derived(data){ const by={}, on=opRooms(data);
  data.openings.forEach(o=>{ const ids=on[o.id]||[]; if(!ids.length) return; const owner=ids.includes(o.owner)?o.owner:ids[0];
    ids.forEach(id=>{ (by[id]=by[id]||[]).push(Object.assign({kind:o.kind,wl:o.id},id===owner?{}:{side:"other"})); }); });
  return by; }
const manual=r=>(r.openings||[]).filter(o=>!o.wl);
function sync(state){ const by=derived(state); state.rooms.forEach(r=>{ r.openings=manual(r).concat(by[r.id]||[]); }); }
// the net exactly as decision 14 words it: openings on the plan before the save, in no room's list (as own: wl id, no side "other") then, in one after
const ownSet=state=>{ const s=new Set(); state.rooms.forEach(r=>(r.openings||[]).forEach(o=>{ if(o.wl&&o.side!=="other") s.add(o.wl); })); return s; };
function netCount(beforeState,afterState){ const b=ownSet(beforeState), a=ownSet(afterState), onPlanBefore=new Set(beforeState.openings.map(o=>o.id)); let n=0; a.forEach(id=>{ if(onPlanBefore.has(id)&&!b.has(id)) n++; }); return n; }
// proposed extra condition: the opening lay on no edge of a room that was closed in the `before` results handed to wlWrite
function netCount2(beforeState,afterState,beforeRes,beforeOps){ const b=ownSet(beforeState), a=ownSet(afterState); let n=0;
  a.forEach(id=>{ const o=beforeOps.find(x=>x.id===id); if(!o||b.has(id)) return;
    const had=Object.values(beforeRes).some(x=>x.enclosed&&x.edges.some(e=>e.wall===o.wall&&o.s>=e.s0-1e-6&&o.s<=e.s1+1e-6)); if(!had) n++; }); return n; }
const snap=s=>JSON.parse(JSON.stringify(s));
// two rooms side by side: A 4x3 (x 0..4), B 4x3 (x 4..8); 0.2 m outside walls, 0.1 m wall between
function house(){ const walls=[
  {id:'s',a:[0,0],b:[8,0],t:0.2},{id:'e',a:[8,0],b:[8,3],t:0.2},{id:'n',a:[8,3],b:[0,3],t:0.2},{id:'w',a:[0,3],b:[0,0],t:0.2},{id:'m',a:[4,0],b:[4,3],t:0.1}];
  const rooms=[{id:'A',pt:[2,1.5],openings:[]},{id:'B',pt:[6,1.5],openings:[]}];
  const openings=[{id:'dA',wall:'s',s:2,kind:'door',owner:'A'},{id:'wB',wall:'s',s:6,kind:'window',owner:'B'},{id:'dAB',wall:'m',s:1.5,kind:'door',owner:'B'}];
  const st={walls,rooms,openings}; sync(st); return st; }
const show=st=>st.rooms.map(r=>r.id+':['+(r.openings||[]).map(o=>o.wl+(o.side?'(other)':'')).join(',')+']').join(' ');
const out=[];
// 1. add a door between two rooms
{ const st=house(), before=snap(st); st.openings.push({id:'new',wall:'m',s:2.5,kind:'door',owner:'A'}); sync(st); out.push(['add a door between two rooms',netCount(before,st),show(st)]); }
// 2. delete an opening
{ const st=house(), before=snap(st); st.openings=st.openings.filter(o=>o.id!=='dA'); sync(st); out.push(['delete an opening',netCount(before,st),show(st)]); }
// 3. JOIN: delete the wall between A and B; features30.js:126-135 deletes room B BEFORE wlSaveWalls -> wlWrite
{ const st=house(); const beforeRes=roomResults(st.walls,st.rooms), beforeOps=snap(st.openings);   // `before` as wlDelete takes it (line 126), before the join
  st.rooms=st.rooms.filter(r=>r.id!=='B');                     // deleteRoom(B) (line 134)
  const before=snap(st);                                         // what the wrapper sees "before the save"
  st.walls=wcDelete(st.walls,'m'); st.openings=st.openings.filter(o=>st.walls.some(w=>w.id===o.wall)); sync(st);
  out.push(['JOIN two rooms (delete the wall between, confirm Join)',netCount(before,st),show(st),'with the extra condition: '+netCount2(before,st,beforeRes,beforeOps)]); }
// 4. open a room (delete an outside wall), then draw the wall again
{ const st=house(); st.walls=wcDelete(st.walls,'e'); st.openings=st.openings.filter(o=>st.walls.some(w=>w.id===o.wall)); sync(st); const mid=show(st);
  const before=snap(st), beforeRes=roomResults(st.walls,st.rooms), beforeOps=snap(st.openings);
  st.walls=wcAdd(st.walls,[8,0],[8,3],0.2,'e2'); sync(st);
  out.push(['delete the east wall of B (lists then: '+mid+'), then draw it again',netCount(before,st),show(st),'with the extra condition: '+netCount2(before,st,beforeRes,beforeOps)]); }
// 5. Room tool: walls closed, door drawn, then a room is made there (no wlWrite), then any other save
{ const st=house(); st.rooms=st.rooms.filter(r=>r.id!=='B'); sync(st);            // space B has walls and openings but no room yet
  const mid=show(st); st.rooms.push({id:'B2',pt:[6,1.5],openings:[]});              // Room tool: createRoom, no wlWrite, no sync
  const before=snap(st), beforeRes=roomResults(st.walls,st.rooms), beforeOps=snap(st.openings);
  st.openings.push({id:'w2',wall:'n',s:2,kind:'window',owner:'B2'}); sync(st);     // next save: add a window
  out.push(['Room tool in a closed space whose walls carry openings (lists then: '+mid+'), then add a window',netCount(before,st),show(st),'with the extra condition: '+netCount2(before,st,beforeRes,beforeOps)]); }
// 6. move the wall between A and B by 0.5 (openings keep their walls here)
{ const st=house(), before=snap(st); st.walls=wc.wcMoveWall(st.walls,'m',0.5); sync(st); out.push(['move the wall between the rooms 0.5 m',netCount(before,st),show(st)]); }
out.forEach(o=>console.log('- '+o[0]+'\n    net as written: n = '+o[1]+(o[3]?'   |   '+o[3]:'')+'\n    lists after: '+o[2]));
