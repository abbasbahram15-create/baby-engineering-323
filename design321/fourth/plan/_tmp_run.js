// Trial of decision 14's "net" as corrected after the final check (read-only; nothing in boq/ is changed).
// Geometry is the app's own (boq/walls_core.js). The list logic copies boq/features30.js:220-230 as it is in 3.2,
// plus line 46's fall-back by point as the design words it.
//
// The net, corrected:
//   Before the save, on the plan as it is stored then (walls, openings, rooms):
//     LEFT = openings that get no room by the edge rule, get one by the fall-back by point,
//            and are in no room's list as that room's own (entry with their wl id, no side "other").
//   After the save and the rebuild of the lists:
//     n = those of LEFT that are in a room's list as its own.
const path=require('path');
const wc=require('/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/walls_core.js');
const {wcFaces,wcRoomAt,wcDelete,wcAdd,wcPointIn,wcMoveWall}=wc;
const snap=s=>JSON.parse(JSON.stringify(s));

// ---- the rooms of an opening -------------------------------------------------------------------------
function opRooms(data,useFallback){
  const faces=wcFaces(data.walls);
  const roomOf=f=>{ const r=data.rooms.find(x=>Array.isArray(x.pt)&&wcPointIn(x.pt,f.poly)); return r?r.id:null; };
  const out={}, fb={};
  data.openings.forEach(o=>{ const ids=[];
    faces.forEach(f=>{ if(f.edges.some(e=>e.wall===o.wall&&o.s>=e.s0-1e-6&&o.s<=e.s1+1e-6)){ const id=roomOf(f); if(id&&!ids.includes(id)) ids.push(id); } });
    if(!ids.length&&useFallback){                                   // line 46: fall-back by point
      const w=data.walls.find(x=>x.id===o.wall);
      if(w){ const d=[w.b[0]-w.a[0],w.b[1]-w.a[1]], L=Math.hypot(d[0],d[1])||1, u=[d[0]/L,d[1]/L], nrm=[-u[1],u[0]], c=[w.a[0]+u[0]*o.s,w.a[1]+u[1]*o.s];
        for(const add of [0.1,0.5,1.0]){ const off=(w.t||0.1)/2+add;
          [1,-1].forEach(sg=>{ const q=[c[0]+nrm[0]*off*sg,c[1]+nrm[1]*off*sg];
            data.rooms.forEach(r=>{ if(!Array.isArray(r.pt)) return; const f=wcRoomAt(data.walls,r.pt,faces); if(f&&wcPointIn(q,f.poly)&&!ids.includes(r.id)) ids.push(r.id); }); });
          if(ids.length) break; }                                    // the nearest distance that hits a room, then stop
        if(ids.length) fb[o.id]=1; } }
    out[o.id]=ids; });
  return {on:out,fb};
}
function derived(data,useFallback){ const by={}, R=opRooms(data,useFallback), on=R.on;
  data.openings.forEach(o=>{ const ids=on[o.id]||[]; if(!ids.length) return; const owner=ids.includes(o.owner)?o.owner:ids[0];
    ids.forEach(id=>{ (by[id]=by[id]||[]).push(Object.assign({kind:o.kind,wl:o.id},id===owner?{}:{side:"other"})); }); });
  return by; }
const manual=r=>(r.openings||[]).filter(o=>!o.wl);
function sync(state,useFallback){ const by=derived(state,useFallback); state.rooms.forEach(r=>{ r.openings=manual(r).concat(by[r.id]||[]); }); }
const sync32=st=>sync(st,false), sync321=st=>sync(st,true);

// ---- the net ------------------------------------------------------------------------------------------
const ownSet=state=>{ const s=new Set(); state.rooms.forEach(r=>(r.openings||[]).forEach(o=>{ if(o.wl&&o.side!=="other") s.add(o.wl); })); return s; };
function leftOut(before){ const oldR=opRooms(before,false).on, newR=opRooms(before,true).on, own=ownSet(before);
  return before.openings.filter(o=>!(oldR[o.id]||[]).length&&(newR[o.id]||[]).length&&!own.has(o.id)).map(o=>o.id); }
function net(before,after){ const own=ownSet(after); return leftOut(before).filter(id=>own.has(id)).length; }
// the net as the design worded it before this correction (by ids only), for comparison
function netOld(before,after){ const b=ownSet(before), a=ownSet(after), was=new Set(before.openings.map(o=>o.id)); let n=0; a.forEach(id=>{ if(was.has(id)&&!b.has(id)) n++; }); return n; }

// ---- a small house -----------------------------------------------------------------------------------
// A 4 x 3 (x 0..4) and B 4 x 3 (x 4..8); 0.2 m outside walls, 0.1 m wall between.
// 'p' is a wall inside A that Revit marked "not room-bounding" (nb), with a door dP: the edge rule gives dP no room.
// 'q' is the same inside B, with a door dQ.
function house(rule){ const walls=[
  {id:'s',a:[0,0],b:[8,0],t:0.2},{id:'e',a:[8,0],b:[8,3],t:0.2},{id:'n',a:[8,3],b:[0,3],t:0.2},{id:'w',a:[0,3],b:[0,0],t:0.2},{id:'m',a:[4,0],b:[4,3],t:0.1},
  {id:'p',a:[1.5,0],b:[1.5,1.2],t:0.1,nb:1},{id:'q',a:[6.5,0],b:[6.5,1.2],t:0.1,nb:1}];
  const rooms=[{id:'A',pt:[2.6,1.8],openings:[]},{id:'B',pt:[5.2,1.8],openings:[]}];
  const openings=[{id:'dA',wall:'s',s:2.6,kind:'door',owner:'A'},{id:'wB',wall:'s',s:5.4,kind:'window',owner:'B'},{id:'dAB',wall:'m',s:2.2,kind:'door',owner:'B'},
    {id:'dP',wall:'p',s:0.6,kind:'door',owner:null},{id:'dQ',wall:'q',s:0.6,kind:'door',owner:null}];
  const st={walls,rooms,openings}; (rule==='3.2'?sync32:sync321)(st); return st; }
const show=st=>st.rooms.map(r=>r.id+':['+(r.openings||[]).map(o=>o.wl+(o.side?'(other)':'')).join(',')+']').join(' ');
const dropLost=st=>{ st.openings=st.openings.filter(o=>st.walls.some(w=>w.id===o.wall)); };

const rows=[]; let bad=0;
function row(name,before,after,want){ const n=net(before,after), o=netOld(before,after); if(n!==want) bad++; rows.push({name,n,want,old:o,lists:show(after)}); }

// ---- A. a plan whose lists 3.2.1 has already rebuilt (the normal state from now on): every ordinary edit must give 0
{ const st=house('3.2.1'), b=snap(st); st.openings.push({id:'new',wall:'m',s:0.8,kind:'door',owner:'A'}); sync321(st); row('rebuilt plan: add a door between two rooms',b,st,0); }
{ const st=house('3.2.1'), b=snap(st); st.openings.push({id:'new',wall:'p',s:1.0,kind:'window',owner:null}); sync321(st); row('rebuilt plan: add a window to the not-room-bounding wall',b,st,0); }
{ const st=house('3.2.1'), b=snap(st); st.openings=st.openings.filter(o=>o.id!=='dA'); sync321(st); row('rebuilt plan: delete an opening',b,st,0); }
{ const st=house('3.2.1'), b=snap(st); st.walls=wcMoveWall(st.walls,'m',0.5); sync321(st); row('rebuilt plan: move the wall between the rooms 0.5 m',b,st,0); }
{ const st=house('3.2.1'); st.rooms=st.rooms.filter(r=>r.id!=='B');            // deleteRoom(B) runs BEFORE the save (features30.js:126-135)
  const b=snap(st); st.walls=wcDelete(st.walls,'m'); dropLost(st); sync321(st); row('rebuilt plan: JOIN the two rooms (B is deleted before the save)',b,st,0); }
{ const st=house('3.2.1'); st.walls=wcDelete(st.walls,'e'); dropLost(st); sync321(st); const mid=show(st);
  const b=snap(st); st.walls=wcAdd(st.walls,[8,0],[8,3],0.2,'e2'); sync321(st); row('rebuilt plan: B was opened (lists then '+mid+'), now its wall is drawn again',b,st,0); }
{ const st=house('3.2.1'); st.rooms=st.rooms.filter(r=>r.id!=='B'); sync321(st); const mid=show(st);   // a closed space with openings and no room
  st.rooms.push({id:'B2',pt:[5.2,1.8],openings:[]});                                              // Room tool: createRoom, no save, no rebuild
  const b=snap(st); st.openings.push({id:'w2',wall:'n',s:2,kind:'window',owner:'B2'}); sync321(st);
  row('rebuilt plan: Room tool in a closed space (lists then '+mid+'), then the next save',b,st,1); }   // dQ: the one known case, a true statement

// ---- B. a plan as 3.2 left it (doors in not-room-bounding walls are in no list)
{ const st=house('3.2'), b=snap(st); st.openings.push({id:'new',wall:'n',s:2,kind:'window',owner:'B'}); sync321(st); row('3.2 plan: first save under 3.2.1 (a window is added elsewhere)',b,st,2);
  const b2=snap(st); st.openings.push({id:'new2',wall:'n',s:6,kind:'window',owner:'A'}); sync321(st); row('3.2 plan: the save after that',b2,st,0); }
{ const st=house('3.2'), b=snap(st); st.openings=st.openings.filter(o=>o.id!=='dP'); sync321(st); row('3.2 plan: first save deletes one of the two left-out doors',b,st,1); }
{ const st=house('3.2'), b=snap(st); st.walls=wcDelete(st.walls,'q'); dropLost(st); sync321(st); row('3.2 plan: first save deletes the wall that carries one of them',b,st,1); }
{ const st=house('3.2'); st.rooms=st.rooms.filter(r=>r.id!=='B'); const b=snap(st); st.walls=wcDelete(st.walls,'m'); dropLost(st); sync321(st);
  row('3.2 plan: first save is a JOIN (dQ stood in the room that was deleted: added, not counted)',b,st,1); }
// Undo of the rebuild, then another save: the message comes again
{ const st=house('3.2'), b0=snap(st); st.openings.push({id:'new',wall:'n',s:2,kind:'window',owner:'B'}); sync321(st);
  const undone=snap(b0), b=snap(undone); undone.walls=wcMoveWall(undone.walls,'m',0.3); sync321(undone); row('3.2 plan: rebuild undone, then a wall is moved',b,undone,2); }


// ---- extra: a door that 3.2 left beyond the end of its wall after a Split (line 39's damage), on a plan with no nb walls
{ const st=house('3.2.1'); st.walls=st.walls.filter(w=>!w.nb); st.openings=st.openings.filter(o=>o.wall!=='p'&&o.wall!=='q');
  st.walls=wc.wcSplit(st.walls,'s',4);                       // 3.2: openings are passed on unchanged
  sync32(st);                                                // the lists as 3.2 saved them
  console.log('walls after split:',st.walls.map(w=>w.id+':'+JSON.stringify(w.a)+'>'+JSON.stringify(w.b)).join(' '));
  console.log('openings:',st.openings.map(o=>o.id+'@'+o.wall+' s='+o.s).join(' '));
  console.log('lists as 3.2 left them:',show(st));
  const len=w=>Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);
  const off=s=>s.openings.filter(o=>{ const w=s.walls.find(x=>x.id===o.wall); return w&&(o.s<-1e-6||o.s>len(w)+1e-6); }).map(o=>o.id);
  const b=snap(st); const OFF=off(b), LEFT=leftOut(b);
  console.log('before the save: OFF THEIR WALL =',JSON.stringify(OFF),' LEFT OUT =',JSON.stringify(LEFT));
  // the save under 3.2.1: line 39's carry puts each off-wall opening on the wall of the same line that holds its point
  st.openings.forEach(o=>{ const w=st.walls.find(x=>x.id===o.wall), L=len(w); if(o.s<=L+1e-6) return; const u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L], p=[w.a[0]+u[0]*o.s,w.a[1]+u[1]*o.s];
    const t=st.walls.find(x=>{ const l=len(x), v=[(x.b[0]-x.a[0])/l,(x.b[1]-x.a[1])/l], q=[p[0]-x.a[0],p[1]-x.a[1]], s=q[0]*v[0]+q[1]*v[1], d=Math.abs(q[0]*v[1]-q[1]*v[0]); return d<1e-6&&s>=0&&s<=l; });
    if(t){ const l=len(t), v=[(t.b[0]-t.a[0])/l,(t.b[1]-t.a[1])/l]; o.wall=t.id; o.s=(p[0]-t.a[0])*v[0]+(p[1]-t.a[1])*v[1]; } });
  sync321(st);
  const n=net(b,st), m=OFF.filter(id=>!off(st).includes(id)).length;
  console.log('after the save: lists',show(st),'  n =',n,' m =',m,' openings really returned to the bill =',new Set(LEFT.concat(OFF)).size);
}