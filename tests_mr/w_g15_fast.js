// 3.2.2, found while checking copies of a project: with wall lines "from plan" in the bill one screen measured the same plan hundreds of times (824 times for the bill of quantities of a floor
// with one apartment type: 20 s on a busy computer). A plan is measured once and again only when something it depends on has changed.
// 1. the bill, the purchase list and the schedule open without measuring a plan twice · 2. after every kind of change the remembered length is the one a fresh measuring gives
//   MR_PART=1,2   node tests_mr/w_g15_fast.js      (also with the page of the BOQ app)
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg', k=(c,id)=>TEAM+'/'+c+'/'+id;
const block=(kind,lvl)=>Object.assign({itemId:'m_block20',item:'Hollow concrete block wall 20 cm',unit:'m2',category:'Blockwork & Brickwork',surface:'masonry',basis:'len_h',qtyMode:'auto',quantity:0,unitCost:10000,labourRate:2000,cur:'IQD',labCur:'IQD',details:'',roomId:null,unitId:null,floorId:null,total:0,createdAt:Date.now(),opts:{len:10,hh:'1',waste:0,fromPlan:kind}},lvl);
const lines=db=>{ db[k('lineItems','owlfast000000001')]=block('all',{unitId:UNIT}); db[k('lineItems','owlfast000000002')]=block('party',{floorId:FLOOR}); db[k('lineItems','owlfast000000003')]=block('outside',{}); };
// turned into walls without the plan's own screen
const walls=h=>h.p.evaluate(()=>window.__ev("(async()=>{ await wlConvert({kind:'floor',id:floors[0].id}); render(); })()"));
const PARTS=[
  async h=>{ const p=h.p; await h.restore('s11',null,lines); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await walls(h); await h.idle(); eq(await p.evaluate(()=>window.__ev("wlHas({kind:'floor',id:floors[0].id})")),true,'the floor is walls');
    await p.evaluate(()=>{ window.__n=0; window.__ev("(()=>{ const a=wlTotals, b=pcWallTotals; wlTotals=function(...x){ window.__n++; return a(...x); }; pcWallTotals=function(...x){ window.__n++; return b(...x); }; })()"); });
    const got=[]; for(const t of ['boq','purchase','schedule','building','boq']){ if(!await p.locator(`.tab[data-tab="${t}"]`).count()) continue; await p.evaluate(()=>{ window.__n=0; }); const a=Date.now(); await h.tab(t); await h.idle(); got.push([t,await p.evaluate(()=>window.__n),Date.now()-a]); } console.log('  plans measured: '+got.map(x=>x[0]+' '+x[1]+' ('+x[2]+' ms)').join(', '));
    got.forEach(x=>assert(x[1]<=2,'the tab '+x[0]+' measures each of the two plans at most once, it did '+x[1]+' times')); await h.done('w_g15_fast 1 (each plan is measured once)'); },
  async h=>{ const p=h.p; await h.restore('s11',null,lines); await h.as('u_owner'); await h.openProject(); await h.tab('building');
    const same=async m=>{ const r=await p.evaluate(()=>window.__ev("(()=>{ const C=[{unitId:units[0].id},{floorId:floors[0].id},{}], K=['all','outside','inside','party'], g=()=>JSON.stringify(C.map(c=>K.map(k=>plPlanLength(c,k)))); const a=g(); plLenMemo.clear(); return [a,g()]; })()")); eq(r[0],r[1],'the remembered lengths after: '+m); return r[1]; };
    const seen=new Set(), step=async(m,x,still)=>{ await p.evaluate(x=>window.__ev('(async()=>{ '+x+' })()'),x); const v=await same(m); if(!still) assert(!seen.has(v),'this change shows in the lengths: '+m); seen.add(v); };
    await step('the apartment of the demo, walls','window.__r0=JSON.stringify(rooms.map(r=>[r.id,r.lengthM,r.widthM,r.floorAreaM2,r.polygon||null,r.plan])); window.__w0=JSON.stringify(units[0].plan); render();');
    await step('the same rooms before they were walls','delete units[0].plan; delete floors[0].plan;');
    await step('a wider room, plan not walls','const r=R("'+LIV+'"); r.lengthM=num(r.lengthM)+0.5; delete r.polygon;');
    await step('the same room longer still','R("'+LIV+'").lengthM+=0.5;');
    await step('and wider','R("'+LIV+'").widthM+=0.5;');
    await step('a room entered by its area only','const r=R("'+KIT+'"); r.lengthM=0; r.widthM=0; r.floorAreaM2=30; delete r.polygon;');
    await step('that area changed','R("'+KIT+'").floorAreaM2=12;');
    await step('a bedroom moved away on the plan','const r=R("o94k4piybt88pj9pa"); r.plan=Object.assign({},r.plan,{x:-40});');
    await step('a traced outline','const r=R("'+LIV+'"); r.polygon=[[0,0],[6,0],[6,3],[3,3],[3,5],[0,5]];');
    await step('the rooms as they were','JSON.parse(window.__r0).forEach(([id,l,w,a,g,pl])=>{ const r=R(id); Object.assign(r,{lengthM:l,widthM:w,floorAreaM2:a,plan:pl}); if(g) r.polygon=g; else delete r.polygon; });',true);
    await step('turned into walls','units[0].plan=JSON.parse(window.__w0); await wlConvert({kind:"floor",id:floors[0].id}); if(!wlHas({kind:"floor",id:floors[0].id})) throw new Error("the floor was not turned into walls");',true);
    await step('an outside wall moved','const s={kind:"unit",id:units[0].id}, W=wlOf(s), x=Math.max(...W.walls.map(w=>Math.max(w.a[0],w.b[0]))), w=W.walls.find(w=>Math.abs(w.a[0]-x)<0.01&&Math.abs(w.b[0]-x)<0.01)||W.walls[0]; await wlMoveWall(s,w.id,0.4);');
    await step('one copy more of the apartment','units[0].repeat=rep(units[0])+1;');
    await step('the floor three times','floors[0].repeat=rep(floors[0])+3;');
    await step('two copies side by side: a wall between apartments','const u=units[0], L=plUnitLayout(u); u.planInst=[{x:0,y:0,rot:0},{x:L.w+0.25,y:0,rot:0}]; u.repeat=2;');
    await step('the second copy moved away','units[0].planInst=[{x:0,y:0,rot:0},{x:200,y:0,rot:0}];');
    await step('and back beside the first','const L=plUnitLayout(units[0]); units[0].planInst=[{x:0,y:0,rot:0},{x:L.w+0.25,y:0,rot:0}];',true);
    await step('party walls single','P.partyDouble=false;');
    await step('centre lines','P.wallMeasure="centre";');
    await step('thinner walls in the settings','P.wallThk={outside:0.15,inside:0.1,leaf:0.08,gap:0.02};',true);
    await step('a wall added in the plan','const s={kind:"unit",id:units[0].id}, d=plDoc(s); d.plan.wl.push({id:"wx",a:[-3,-3],b:[-1,-3],t:0.1});');
    await step('the same wall longer, changed in place','units[0].plan.wl.find(w=>w.id==="wx").b[0]=0;');
    await step('a room moved to another floor','const r=rooms.find(r=>r.unitId===units[0].id); r.unitId=null;',true);
    await step('the plan thrown away','delete units[0].plan.wl;');
    await h.done('w_g15_fast 2 (every change is measured again)'); }
];
const ONLY=(process.env.MR_PART||'').split(',').filter(Boolean).map(Number);
(async()=>{ let bad=0; for(let i=0;i<PARTS.length;i++){ if(ONLY.length&&!ONLY.includes(i+1)) continue; const h=await start({}); try{ await PARTS[i](h); }catch(e){ bad++; console.log('FAIL w_g15_fast '+(i+1)+': '+e.message.split('\n')[0].slice(0,900)); await h.b.close().catch(()=>{}); } } process.exit(bad?1:0); })();
