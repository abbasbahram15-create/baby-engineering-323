// 3.2.2 line 35: turning a 3.1 plan into walls never merges rooms or changes their sizes —
// 1. rooms 20 cm apart (living room, kitchen beside it, bedroom above the kitchen): Edit, one wall moved 10 cm, reload → three rooms with their own outlines and sizes
// 2. a plan 3.2 already saved with walls on top of each other: Edit repairs it, the app names the rooms and the activity log has it; repair undone: a wall move writes no merged size
//    into any room, each keeps its doors, the app names the rooms
// 3. a plan that cannot be converted: nothing is written, the rooms are named, the 3.1 editor still works
// 4. a floor is all or nothing: one bad apartment → nothing on the floor is written and the apartment is named; put right → everything converts
// 5. Edit on a walled plan with no damage writes nothing; on a walled floor it turns the apartment that came later into walls, the floor's own plan stays byte-identical
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg', MAS='o94k4piybt88pj9pa', U2='owlsecondapt0001', B1='owlsecondroom001', B2='owlsecondroom002';
const REST=['ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const k=(c,id)=>TEAM+'/'+c+'/'+id;
const placed=db=>{ const put=(id,x,y)=>{ db[k('rooms',id)].plan={x,y,rot:0}; }; put(LIV,0,0); put(KIT,5.7,0); put(MAS,5.7,3.4); REST.forEach((id,i)=>put(id,0,10+6*i)); };
// a second apartment on the floor: two rooms standing half on top of each other (b2x = where the second one stands)
const second=b2x=>db=>{ const room=db[k('rooms',KIT)]; db[k('units',U2)]=Object.assign({},db[k('units',UNIT)],{name:'Type B'}); delete db[k('units',U2)].plan;
  db[k('rooms',B1)]=Object.assign({},room,{name:'Store',unitId:U2,openings:[],plan:{x:0,y:0,rot:0}}); db[k('rooms',B2)]=Object.assign({},room,{name:'Laundry',unitId:U2,openings:[],plan:{x:b2x,y:0,rot:0}}); };
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<70||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); }
const same=(a,b,m)=>assert(a===b,m);
const near=(a,b,e,m)=>assert(Math.abs(a-b)<=(e||0.0011),m+' (expected '+b+', got '+a+')');
const got=async(h,c,id)=>(await h.store())[k(c,id)];
const until=async(h,f,m)=>{ for(let i=0;i<100;i++){ if(f(await h.store())) return; await h.p.waitForTimeout(100); } throw new Error('ASSERT FAILED: '+m+' (waited 10 s)'); };
// every toast the page shows is kept (they leave by themselves)
const watch=p=>p.evaluate(()=>{ window.__t=[]; window.__ms=[]; const at=new Map(); new MutationObserver(l=>l.forEach(m=>{ m.removedNodes.forEach(n=>{ if(at.has(n)) window.__ms.push(performance.now()-at.get(n)); }); m.addedNodes.forEach(n=>{ if(n.classList&&(n.classList.contains('toast')||n.classList.contains('err-toast'))) { window.__t.push(n.textContent); at.set(n,performance.now()); } }); })).observe(document.body,{childList:true}); });
const toasts=p=>p.evaluate(()=>window.__t);
const open=async(h,type,id)=>{ const p=h.p; await p.click(`.tr[data-type=${type}][data-id="${id}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForSelector('svg.pl-svg'); };
// the project's records (the app renews the client page and the site copy by itself a little later)
const recs=async h=>JSON.stringify(Object.entries(await h.store()).filter(([x])=>x.startsWith(TEAM+'/')));
const edit=async h=>{ await h.p.click('[data-act=plEdit]'); await h.p.waitForSelector('svg.pl-svg.editing'); await h.idle(); };
async function begin(h,mut,type,id){ await h.restore('s8',null,mut); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await watch(h.p); await open(h,type,id); }
// a room that is still its rectangle has no polygon: its place and sizes are its outline
const outline=r=>JSON.stringify([r.polygon||[r.lengthM,r.widthM],r.plan.x,r.plan.y]);
// the walls 3.2 made of the same three rooms: pieces of one line lying on top of each other, so the three rooms are one space
const damaged=db=>{ placed(db); const w=(id,a,b,t)=>({id,a,b,t:t==null?0.2:t}); db[k('units',UNIT)].plan={v:32,wl:[w('w1',[5.6,-0.1],[5.6,3.3]),w('w2',[5.6,3.3],[5.6,4.6]),w('w3',[9.8,3.3],[5.6,3.3]),w('w4',[-0.1,-0.1],[5.6,-0.1]),w('w5',[5.6,3.2],[5.6,3.4]),w('w6',[5.6,4.6],[-0.1,4.6]),
    w('w7',[-0.1,4.6],[-0.1,-0.1]),w('w8',[5.6,-0.1],[9.8,-0.1]),w('w9',[9.8,-0.1],[9.8,3.3]),w('w10',[9.8,3.3],[9.8,8]),w('w11',[9.8,8],[5.6,8]),w('w12',[5.6,8],[5.6,4.5])],op:[
    {id:'o1',wall:'w7',s:2,w:0.9,h:2.1,sill:0,kind:'door',owner:LIV},{id:'o2',wall:'w9',s:1.5,w:0.9,h:2.1,sill:0,kind:'door',owner:KIT},{id:'o3',wall:'w10',s:2,w:1.2,h:1.2,sill:0.9,kind:'window',owner:MAS}]};
  [[LIV,2.75,2.25,'o1','door'],[KIT,7.7,1.6,'o2','door'],[MAS,7.95,5.4,'o3','window']].forEach(([id,x,y,wl,kind])=>{ const r=db[k('rooms',id)]; r.plan.pt=[x,y]; r.openings=[{kind,widthM:kind==='door'?0.9:1.2,heightM:kind==='door'?2.1:1.2,count:1,wl}]; }); };
const PH={phone:process.env.MR_PHONE==='1'};
const PARTS=[
  // 1. rooms 20 cm apart
  async(h,p,set)=>{
  await begin(h,placed,'unit',UNIT); await edit(h); await until(h,s=>Array.isArray((s[k('units',UNIT)].plan||{}).wl),'the apartment is walls');
  const open1=await p.locator('svg.pl-svg .pl-room.open').count();
  await drag(p,[-0.1,1],[-0.2,1]); await until(h,s=>Math.abs(s[k('rooms',LIV)].floorAreaM2-24.75)>0.01,'the living room follows its wall'); await h.idle(); const said=await toasts(p);
  await h.as('u_owner'); await h.openProject();
  const L=await got(h,'rooms',LIV), K=await got(h,'rooms',KIT), M=await got(h,'rooms',MAS);
  near(L.floorAreaM2,24.75+0.1*4.5,0.0011,'living room 24.75 + 0.1 × 4.5'); near(K.floorAreaM2,12.8,0.0011,'kitchen'); near(M.floorAreaM2,18,0.0011,'master bedroom'); near(num(K.wallPerimeterM,14.4),14.4,0.0011,'kitchen perimeter');
  eq(new Set([L,K,M].map(outline)).size,3,'three different outlines'); eq(said,[],'no message'); eq(open1,0,'every room is closed by its walls');
  await h.done('w_g1_convert 1 (rooms 20 cm apart)');
  },
  // 2. damage 3.2 already saved
  async(h,p,set)=>{
  await begin(h,damaged,'unit',UNIT); const b2=(await got(h,'units',UNIT)).plan; await edit(h); await p.waitForSelector('.modal',{timeout:15000}).catch(()=>{ throw new Error('ASSERT FAILED: the app says that it repaired the plan'); }); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_repair.png'});
  const fix=await p.textContent('.modal .modal-msg'); assert(/^This plan was repaired\. These rooms have their own space again: [^.]*\.Undo takes this back while you stay in this project\./.test(fix)&&['Living room','Kitchen','Master bedroom'].every(n=>fix.includes(n)),'the message names the three rooms: '+fix); await h.modalOk();
  const sf=await h.store(); for(const [id,a,wl] of [[LIV,24.75,'o1'],[KIT,12.8,'o2'],[MAS,18,'o3']]){ const r=sf[k('rooms',id)]; near(r.floorAreaM2,a,0.0011,r.name+' has its own size'); eq((r.openings||[]).map(o=>o.wl),[wl],r.name+' keeps its door or window'); }
  eq(await p.evaluate(ids=>ids.filter(id=>document.querySelector('svg.pl-svg .pl-room.open[data-room="'+id+'"]')),[LIV,KIT,MAS]),[],'the three rooms are closed by their walls'); assert(Object.keys(sf).some(x=>/\/log\//.test(x)&&sf[x].action==='Plan repaired'&&/Rooms 3$/.test(sf[x].detail)),'the activity log has it'); eq(await toasts(p),[],'no other message');
  await p.click('[data-act=undo]'); await until(h,s=>JSON.stringify(s[k('units',UNIT)].plan)===JSON.stringify(b2),'Undo takes the repair back'); await h.idle(); await p.waitForTimeout(700); eq(await p.locator('.modal').count(),0,'not repaired again');
  await drag(p,[-0.1,1],[-0.5,1]); await until(h,s=>s[k('units',UNIT)].plan.wl.some(w=>w.a[0]===-0.5||w.b[0]===-0.5),'the wall is moved'); await h.idle(); await p.waitForTimeout(600);
  const st=await h.store(); for(const [id,a,wl] of [[LIV,24.75,'o1'],[KIT,12.8,'o2'],[MAS,18,'o3']]){ const r=st[k('rooms',id)]; assert(r.floorAreaM2<26,r.name+' does not take the merged size (got '+r.floorAreaM2+')'); if(id!==LIV) near(r.floorAreaM2,a,0.0011,r.name); eq((r.openings||[]).map(o=>o.wl),[wl],r.name+' keeps its own door or window'); }
  const say2=async()=>(await toasts(p)).filter(t=>/in one space/.test(t)); let m2=await say2(); eq(m2.length,1,'one message'); assert(['Living room','Kitchen','Master bedroom'].every(n=>m2[0].includes(n)),'it names the three rooms: '+m2[0]); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_space.png'});
  await drag(p,[-0.5,1],[-0.8,1]); await until(h,s=>s[k('units',UNIT)].plan.wl.some(w=>w.a[0]===-0.8||w.b[0]===-0.8),'the wall is moved again'); await h.idle(); eq((await say2()).length,1,'said once, not at every move');
  await h.done('w_g1_convert 2 (a plan 3.2 damaged)');
  },
  // 3. two rooms drawn half on top of each other cannot become walls
  async(h,p,set)=>{
  await begin(h,db=>{ placed(db); db[k('rooms',KIT)].plan={x:4,y:0,rot:0}; },'unit',UNIT); const before=await recs(h); await p.emulateMedia({reducedMotion:'no-preference'}); await edit(h); await p.waitForTimeout(500);
  assert(await p.locator('svg.pl-svg.walled').count()===0,'the plan stays a 3.1 plan'); const say=await toasts(p); eq(say.length,1,'one message'); assert(/^These rooms could not be turned into walls without changing their size: /.test(say[0])&&/Living room/.test(say[0])&&/Kitchen/.test(say[0])&&/The plan was left as it is\.$/.test(say[0]),'the message names the rooms: '+say[0]);
  const box=await p.evaluate(()=>{ const r=document.querySelector('.toast').getBoundingClientRect(); return {mid:(r.left+r.right)/2-innerWidth/2,w:r.width,vw:innerWidth}; }); assert(Math.abs(box.mid)<2&&box.w>box.vw/2+1,'the message stands in the middle, wide enough to read: '+JSON.stringify(box));
  same(await recs(h),before,'nothing is written'); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_refused.png'});
  await p.click('[data-act=plTool][data-v=dim]'); assert(await p.locator('[data-act=plTool][data-v=dim][aria-pressed=true], [data-act=plTool][data-v=dim].btn:not(.ghost)').count()===1,'the 3.1 editor still works');
  await p.waitForFunction(()=>window.__ms.length,null,{timeout:60000}); const ms=(await p.evaluate(()=>window.__ms))[0]; assert(ms>7900,'the message stays long enough to read (8 s, got '+Math.round(ms)+' ms)');
  await h.done('w_g1_convert 3 (cannot be converted)');
  },
  // 4. a floor is all or nothing
  async(h,p,set)=>{
  await begin(h,db=>{ placed(db); second(2)(db); },'floor',FLOOR); const b4=await recs(h); await edit(h); await p.waitForTimeout(500);
  const s4=await toasts(p); eq(s4.length,1,'one message'); assert(/^These rooms in Type B could not be turned into walls without changing their size: /.test(s4[0])&&/Store/.test(s4[0])&&/Laundry/.test(s4[0])&&/Nothing on this floor was changed\.$/.test(s4[0]),'the message names the apartment and its rooms: '+s4[0]);
  same(await recs(h),b4,'nothing on the floor is written, the good apartment neither'); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_floor.png'}); await h.b.close();
  h=await start(PH); set(h); p=h.p; await begin(h,db=>{ placed(db); second(4.2)(db); },'floor',FLOOR); await edit(h); await until(h,s=>[k('units',UNIT),k('units',U2),k('floors',FLOOR)].every(x=>Array.isArray((s[x].plan||{}).wl)),'the floor and both apartments are walls'); await h.idle(); eq(await toasts(p),[],'no message');
  // 5. Edit again on a walled plan: nothing is written
  await p.click('[data-act=plEdit]'); await p.waitForSelector('svg.pl-svg:not(.editing)'); const b5=await recs(h); await edit(h); await p.waitForTimeout(700); same(await recs(h),b5,'Edit on a walled floor writes nothing');
  await h.done('w_g1_convert 4 (a floor is all or nothing)');
  },
  // an apartment added to a floor that is walls already
  async(h,p,set)=>{
  const own={v:32,wl:[{id:'c1',a:[0,-3],b:[5,-3],t:0.2}],op:[],dims:[]}; await begin(h,db=>{ placed(db); db[k('floors',FLOOR)].plan=own; },'floor',FLOOR); await edit(h);
  await until(h,s=>Array.isArray((s[k('units',UNIT)].plan||{}).wl),'the apartment that came later is walls'); await h.idle(); await p.waitForTimeout(500); eq((await got(h,'floors',FLOOR)).plan,own,'the floor’s own plan is byte-identical');
  await h.done('w_g1_convert 5 (a late apartment)');
  },
];
(async()=>{ let bad=0; for(let i=0;i<PARTS.length;i++){ let h=await start(PH); try{ await PARTS[i](h,h.p,x=>{ h=x; }); }catch(e){ bad++; console.log('FAIL w_g1_convert '+(i+1)+': '+e.message.split('\n')[0]); await h.b.close().catch(()=>{}); } } process.exit(bad?1:0); })();
function num(v,d){ return v==null?d:+v; }
