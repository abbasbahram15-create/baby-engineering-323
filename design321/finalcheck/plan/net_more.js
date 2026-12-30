// My copy of the trial (read-only use of design321/final/net_sim2.js and boq/walls_core.js): the same list logic, more saves.
const fs=require('fs'), path=require('path');
const BOQ='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/boq/walls_core.js';
const SRC='/tmp/claude-0/-home-user/81b36bfa-1f94-5408-85cc-af8716fdeaa2/scratchpad/design321/final/net_sim2.js';
let src=fs.readFileSync(SRC,'utf8').split('const rows=[]')[0].replace("path.resolve(__dirname,'../../boq/walls_core.js')",JSON.stringify(BOQ));
const L=new Function('require',src+'; return {wc,opRooms,derived,manual,sync,sync32,sync321,ownSet,leftOut,net,netOld,house,show,dropLost,snap};')(require);
const {wc,opRooms,sync32,sync321,ownSet,leftOut,net,house,show,dropLost,snap}=L;
const {wcFaces,wcRoomAt,wcDelete,wcAdd,wcPointIn,wcMoveWall,wcMoveRoom,wcSplit}=wc;
const keepOps=st=>{ const k=new Set(st.walls.map(w=>w.id)); st.openings=st.openings.filter(o=>k.has(o.wall)); };   // wlSaveWalls, features30.js:109
const R=(name,b,a,want,note)=>{ const n=net(b,a), added=[...ownSet(a)].filter(id=>!ownSet(b).has(id)&&b.openings.some(o=>o.id===id));
  console.log((want===undefined?'     ':n===want?'ok   ':'DIFF ')+'n='+n+(want===undefined?'':' (expected '+want+')')+'  '+name+'\n        LEFT before: ['+leftOut(b)+']  entered a list as own at this save (were on the plan before): ['+added+']\n        lists before: '+show(b)+'\n        lists after:  '+show(a)+(note?'\n        '+note:'')); };

console.log('--- 1. moving a room (features30.js:111-113: the room point is stored BEFORE the save) ---');
{ const st=house('3.2.1'), A=st.rooms[0]; const r=wcMoveRoom(st.walls,A.pt,[-1,0],{snap:0.3}); A.pt=r.pt; const b=snap(st); st.walls=r.walls; keepOps(st); sync321(st);
  R('rebuilt plan: room A picked up 1 m west',b,st,0,'walls after: '+st.walls.map(w=>w.id).join(',')); }
{ const st=house('3.2.1'), A=st.rooms[0]; const r=wcMoveRoom(st.walls,A.pt,[-6,0],{snap:0.3}); A.pt=r.pt; const b=snap(st); st.walls=r.walls; keepOps(st); sync321(st);
  R('rebuilt plan: room A picked up 6 m west (its not-room-bounding wall p stays behind)',b,st,0); }
{ const st=house('3.2'), A=st.rooms[0]; A.pt=[0.6,1.8]; const r=wcMoveRoom(st.walls,A.pt,[-1,0],{snap:0.3}); A.pt=r.pt; const b=snap(st); st.walls=r.walls; keepOps(st); sync321(st);
  R('3.2 plan: FIRST save is a room move; the room point (0.6,1.8) leaves the old outline, door dP stays inside the moved room',b,st,2,'new point '+JSON.stringify(r.pt)); }

console.log('\n--- 2. splitting a wall ---');
{ const st=house('3.2.1'), b=snap(st); st.walls=wcSplit(st.walls,'s',3.0); keepOps(st); sync321(st); R('rebuilt plan: split s at 3.0 (openings not carried, as 3.2)',b,st,0,'wB is now at s=5.4 on a wall '+(Math.hypot(...['a','b'].map((k,i)=>0)),st.walls.find(w=>w.id==='s').b[0])+' m long'); }
{ const st=house('3.2'); st.walls=wcSplit(st.walls,'s',3.0); sync32(st); const dmg=show(st);            // the damage 3.2 left after a Split
  const b=snap(st); st.openings.push({id:'new',wall:'n',s:6,kind:'window',owner:'A'}); sync321(st);
  R('3.2 plan after a 3.2 Split (lists then '+dmg+'): first 3.2.1 save is a new window (no carry on this path)',b,st,undefined); }

console.log('\n--- 3. thickness ---');
{ const st=house('3.2.1'), b=snap(st); st.walls.find(w=>w.id==='m').t=0.3; sync321(st); R('rebuilt plan: wall m made 0.3 m thick',b,st,0); }
{ const st=house('3.2'), b=snap(st); st.walls.find(w=>w.id==='p').t=0.5; sync321(st); R('3.2 plan: first save makes the not-room-bounding wall p 0.5 m thick',b,st,2); }

console.log('\n--- 4. a room deleted without joining; an opening whose owner room is gone ---');
{ const st=house('3.2.1'); st.rooms=st.rooms.filter(r=>r.id!=='B');          // deleteRoom in the tree: no plan save
  const b=snap(st); st.openings.push({id:'new',wall:'n',s:6,kind:'window',owner:'A'}); sync321(st); R('rebuilt plan: room B deleted in the tree, then a window is added to A',b,st,0); }
{ const st=house('3.2'), b=snap(st); st.walls=wcDelete(st.walls,'e'); dropLost(st); sync321(st); R('3.2 plan: FIRST save deletes outside wall e (B is open)',b,st,1);
  const b2=snap(st); st.walls=wcAdd(st.walls,[8,0],[8,3],0.2,'e2'); sync321(st); R('3.2 plan: SECOND save draws the wall again (B closed): is dQ counted?',b2,st,1); }

console.log('\n--- 5. two openings on one not-room-bounding wall ---');
{ const st=house('3.2'); st.openings.push({id:'dP2',wall:'p',s:1.0,kind:'window',owner:null}); const b=snap(st); st.walls=wcMoveWall(st.walls,'m',0.3); sync321(st); R('3.2 plan with two openings on wall p: first save moves wall m',b,st,3); }

console.log('\n--- 6. a floor that shows an apartment copy (ids with # and @), built as wlOf/wlCtx do (features30.js:11-28) ---');
{ const g='u1#0', W=(id,a,b,t,x)=>Object.assign({id,a,b,t},x||{});
  const walls=[W(g+':s',[0,0],[4,0],0.2,{g}),W(g+':e',[4,0],[4,3],0.2,{g}),W(g+':n',[4,3],[0,3],0.2,{g}),W(g+':w',[0,3],[0,0],0.2,{g}),W(g+':p',[1.5,0],[1.5,1.2],0.1,{g,nb:1}),
    W('cw',[0,3],[0,5],0.2),W('cn',[0,5],[4,5],0.2),W('ce',[4,5],[4,3],0.2),W('cp',[2,3],[2,4],0.1,{nb:1})];
  const rooms=[{id:'C',pt:[1,4],openings:[]},{id:'A@'+g,roomId:'A',pt:[2.6,1.8],ctx:true}];
  const openings=[{id:'wC',wall:'cn',s:1,kind:'window',owner:'C'},{id:'dF',wall:'cp',s:0.5,kind:'door',owner:null},
    {id:g+':d1',wall:g+':n',s:2,kind:'door',owner:'A',g},{id:g+':dP',wall:g+':p',s:0.6,kind:'door',owner:null,g}];
  const st={walls,rooms,openings};
  // the app writes lists only for rooms that exist as records (R(rr.id), features30.js:229): the copy's room 'A@u1#0' has none
  const syncF=(s,fb)=>{ const by=L.derived(s,fb); s.rooms.forEach(r=>{ if(r.ctx) return; r.openings=L.manual(r).concat(by[r.id]||[]); }); };
  syncF(st,false); const b=snap(st); st.openings.push({id:'w2',wall:'cw',s:1,kind:'window',owner:'C'}); syncF(st,true);
  console.log('     rooms by the 3.2 rule: '+JSON.stringify(opRooms(b,false).on)+'\n     rooms with the fall-back: '+JSON.stringify(opRooms(st,true).on));
  R('3.2 floor: first save adds a window to the corridor',b,st,1); }

console.log('\n--- 7. what a plain rebuild does to a plan 3.2 converted and nobody saved since (features30.js:232-237 writes own entries only) ---');
{ const st=house('3.2.1'); st.walls=st.walls.filter(w=>!w.nb); st.openings=st.openings.filter(o=>o.wall!=='p'&&o.wall!=='q');
  sync32(st); st.rooms.forEach(r=>{ r.openings=r.openings.filter(o=>o.side!=='other'); });            // lists as the conversion leaves them
  st.rooms[1].openings=[{kind:'door',count:1},{kind:'window',count:2}]; // room B: 3 typed, 2 placed (wB,dAB) -> conversion keeps the typed list (line 235)
  const b=snap(st); sync321(st); R('converted plan, never saved: lists rebuilt with NOTHING edited',b,st,0,'typed entries of B kept: '+JSON.stringify(st.rooms[1].openings.filter(o=>!o.wl))); }
