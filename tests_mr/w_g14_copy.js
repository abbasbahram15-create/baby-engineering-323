// 3.2.2, found by the review of the plans: (1) "Duplicate" of a room in an apartment that is already walls: the copy keeps its door and window in the bill when a wall is moved,
// and is no second room in the original's space; (2) two rooms that really share one space (a copy made by 3.2.1): the message comes again when the same move is made after Undo;
// (3) Kurdish with ١٢٣: the numbers in the messages about doors and windows are written the same way as the lengths
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg', UK=TEAM+'/units/'+UNIT, RK=id=>TEAM+'/rooms/'+id;
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const placed=db=>{ const put=(id,x,y)=>{ db[RK(id)].plan={x,y,rot:0}; }; put(LIV,0,0); put(KIT,5.6,0); OTHERS.forEach((id,i)=>put(id,0,10+6*i)); };
const PH={phone:process.env.MR_PHONE==='1'};
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<210||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); }
const until=async(h,f,m)=>{ for(let i=0;i<150;i++){ if(f(await h.store())) return; await h.p.waitForTimeout(100); } throw new Error('ASSERT FAILED: '+m+' (waited 15 s)'); };
const settle=async h=>{ await h.idle(); await h.p.waitForTimeout(700); await h.idle(); };
const watch=p=>p.evaluate(()=>{ window.__t=[]; new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{ if(n.classList&&(n.classList.contains('toast')||n.classList.contains('err-toast'))) window.__t.push(n.textContent); }))).observe(document.body,{childList:true}); });
const toasts=p=>p.evaluate(()=>window.__t.splice(0));
const row=(h,type,id)=>h.p.click(`.tr[data-type=${type}][data-id="${id}"]`);
async function plan(h){ const p=h.p; await row(h,'unit',UNIT); await p.waitForTimeout(400); if(!await p.locator('svg.pl-svg').count()) await p.click('[data-act=plOpen]'); await p.waitForSelector('svg.pl-svg'); if(!await p.locator('svg.pl-svg.editing').count()) await p.click('[data-act=plEdit]'); await p.waitForSelector('svg.pl-svg.editing'); }
// living room and kitchen beside each other, turned into walls
async function begin(h,ls){ await h.restore('s8',ls||null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await plan(h); await until(h,s=>Array.isArray((s[UK].plan||{}).wl)&&(s[RK(KIT)].plan||{}).pt,'the plan is walls'); await settle(h); await watch(h.p); }
const own=r=>(r.openings||[]).filter(o=>o.side!=='other').map(o=>[o.kind,o.widthM,o.heightM,o.count||1]);
const east=async h=>(await h.store())[UK].plan.wl.find(w=>w.a[0]===w.b[0]&&w.a[0]>9.4&&w.a[0]<9.9);   // the kitchen's wall to the outside
const outBy1=async h=>{ const w=await east(h), x=w.a[0]; await drag(h.p,[x,0.4],[x+1,0.4]); await until(h,s=>s[UK].plan.wl.some(v=>v.id===w.id&&Math.abs(v.a[0]-x-1)<0.06),'the east wall stands 1 m further out'); await settle(h); };
const toAr=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const PARTS=[
  async h=>{ const p=h.p; await begin(h); const s0=await h.store(), d0=own(s0[RK(KIT)]), a0=s0[RK(KIT)].floorAreaM2; eq(d0,[['door',0.9,2.1,1],['window',1.2,1.2,1]],'the kitchen has a door and a window');
    await row(h,'room',KIT); await p.waitForTimeout(400); if(await p.locator('[data-act=plClose]').count()) await p.click('[data-act=plClose]'); await p.waitForSelector('[data-act=dupRoom]'); await p.click('[data-act=dupRoom]'); let id=null; await until(h,s=>{ const k=Object.keys(s).find(x=>x.startsWith(TEAM+'/rooms/')&&!s0[x]); id=k&&k.split('/').pop(); return !!k; },'the copy is saved'); await settle(h);
    const s1=await h.store(), C=s1[RK(id)], tot=s1[TEAM].grandTotal; assert(/\(copy\)$/.test(C.name),'the copy is named so'); eq([own(C),C.floorAreaM2],[d0,a0],'the copy has the same door, window and area'); { const s=await toasts(p); assert(s.some(x=>/Room duplicated\. The copy counts in the bill but does not stand on the plan\./.test(x)),'the app says where the copy is ('+s.join(' | ')+')'); }
    await plan(h); await outBy1(h); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_copy.png'});
    const s2=await h.store(), said=(await toasts(p)).join(' | '); eq(own(s2[RK(id)]),d0,'after the move the copy still has its door and window'); eq(s2[RK(id)].floorAreaM2,a0,'and its own size'); assert(s2[RK(KIT)].floorAreaM2>a0+2.5,'the kitchen itself follows its wall ('+s2[RK(KIT)].floorAreaM2+')'); eq(own(s2[RK(KIT)]),d0,'and keeps its door and window');
    assert(!/one space/.test(said),'no word of two rooms in one space ('+said+')'); assert(s2[TEAM].grandTotal>tot,'the total grows with the larger kitchen ('+tot+' → '+s2[TEAM].grandTotal+')');
    await h.done('w_g14_copy 1 (Duplicate in a plan of walls)'); },
  async h=>{ const p=h.p; await begin(h); await p.evaluate(k=>window.__ev(`(async()=>{ await copyRoom(R("${k}"),R("${k}").floorId,R("${k}").unitId," (old copy)"); await refreshTotals(); render(); })()`),KIT); await settle(h);   // exactly as 3.2.1 made it: the same point, the same wall openings
    await toasts(p); await outBy1(h); const one=async()=>(await toasts(p)).filter(t=>/in one space/.test(t)); eq((await one()).length,1,'the first move says that the two share one space');
    const both=async()=>{ const s=await h.store(), l=Object.keys(s).filter(x=>x.startsWith(TEAM+'/rooms/')&&/^Kitchen/.test(s[x].name)).map(x=>s[x]); eq(l.length,2,'kitchen and old copy'); l.forEach(r=>eq(own(r),[['door',0.9,2.1,1],['window',1.2,1.2,1]],r.name+' keeps its door and window in the bill')); }; await both();
    await p.click('[data-act=undo]'); await settle(h); await p.waitForTimeout(400); await toasts(p); await outBy1(h); eq((await one()).length,1,'the same move after Undo says it again'); await both();
    const w=await east(h).catch(()=>null); assert(!w,'the wall is out'); const v=(await h.store())[UK].plan.wl.find(w=>w.a[0]===w.b[0]&&w.a[0]>10.4&&w.a[0]<10.9), x=v.a[0]; await drag(p,[x,0.4],[x+0.5,0.4]); await until(h,s=>s[UK].plan.wl.some(q=>q.id===v.id&&q.a[0]>x+0.4),'moved once more'); await settle(h); eq((await one()).length,0,'a second move without Undo does not repeat it');
    await h.done('w_g14_copy 2 (said again after Undo)'); },
  async h=>{ const p=h.p; await h.restore('s8',null,placed); await h.as('u_owner'); await h.openProject(); await h.tab('building'); const s0=await h.store(), d0=own(s0[RK(KIT)]), a0=s0[RK(KIT)].floorAreaM2;   // the plan is not walls yet
    await row(h,'room',KIT); await p.waitForSelector('[data-act=dupRoom]'); await p.click('[data-act=dupRoom]'); let id=null; await until(h,s=>{ const k=Object.keys(s).find(x=>x.startsWith(TEAM+'/rooms/')&&!s0[x]); id=k&&k.split('/').pop(); return !!k; },'the copy is saved'); await settle(h); const tot=(await h.store())[TEAM].grandTotal; await watch(p);
    await plan(h); await settle(h); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_before.png'}); const s1=await h.store(); console.log('  walls: '+!!(s1[UK].plan||{}).wl+', said: '+(await toasts(p)).join(' | ')+', total '+tot+' -> '+s1[TEAM].grandTotal);
    for(const k of [KIT,id]) eq([own(s1[RK(k)]),s1[RK(k)].floorAreaM2],[d0,a0],(k===id?'the copy':'the kitchen')+' has its door, window and size after Edit');
    assert((s1[UK].plan||{}).wl,'the plan is walls'); await outBy1(h); const s2=await h.store(); for(const k of [KIT,id]) eq(own(s2[RK(k)]),d0,(k===id?'the copy':'the kitchen')+' keeps its door and window when a wall is moved'); eq(s2[RK(id)].floorAreaM2,a0,'the copy keeps its size');
    await h.done('w_g14_copy 3 (Duplicate before the plan is walls)'); },
  async h=>{ const p=h.p; await begin(h,{bios_lang:'ckb',bios_nums:'1'}); const t=await p.evaluate(()=>window.__ev('JSON.stringify([LANG,NUMS,wlSayPut(12),wlSayAdded(3),wlSayPut(1),fmt(12,0)])')).then(JSON.parse);
    eq([t[0],t[1]],['ckb',true],'Kurdish with ١٢٣'); assert(/١٢/.test(t[2])&&/٣/.test(t[3])&&!/[0-9]/.test(t[2]+t[3]+t[4]),'the numbers are written like '+toAr(12)+': '+t.slice(2,5).join(' | '));
    await h.done('w_g14_copy 4 (numbers in the messages)'); },
  async h=>{ const p=h.p, THK={outside:0.25,inside:0.12,leaf:0.12,gap:0.04};   // a project made from a template keeps the wall settings (how party walls count is money), and measures on centre lines like every new project
    await h.restore('s11',null,db=>{ Object.assign(db[TEAM],{partyDouble:false,wallThk:THK}); }); await h.as('u_owner'); await h.openProject(); const s0=await h.store(); p.evaluate(()=>window.__ev("guard(()=>saveTemplate('project'))")); await p.waitForSelector('.modal [data-ok]'); await p.click('.modal [data-ok]'); await until(h,s=>Object.keys(s).some(k=>/\/tpl\//.test(k)),'the template is saved'); await h.idle();
    await p.evaluate(()=>window.__ev('(async()=>{ view="dashboard"; await loadProjects(); render(); })()')); await p.locator('[data-act=newProject]').first().click(); await p.waitForSelector('#npName'); await p.fill('#npName','From template'); await p.evaluate(()=>{ document.querySelectorAll('.modal details').forEach(d=>d.open=true); }); await p.selectOption('#npTpl',{index:1}); await p.click('.modal [data-ok]');
    let q; await until(h,s=>{ q=Object.values(s).find(x=>x&&x.name==='From template'&&x.kind==='project'); return q&&q.sum; },'the new project'); eq([q.partyDouble,q.wallThk,q.wallMeasure],[false,THK,'centre'],'its wall settings'); eq((await h.store())[TEAM].partyDouble,s0[TEAM].partyDouble,'the first project is untouched'); await h.done('w_g14_copy 5 (a project from a template keeps the wall settings)'); }
];
const ONLY=(process.env.MR_PART||'').split(',').filter(Boolean).map(Number);
(async()=>{ let bad=0; for(let i=0;i<PARTS.length;i++){ if(ONLY.length&&!ONLY.includes(i+1)) continue; const h=await start(PH); try{ await PARTS[i](h); }catch(e){ bad++; console.log('FAIL w_g14_copy '+(i+1)+': '+e.message.split('\n')[0]); await h.b.close().catch(()=>{}); } } process.exit(bad?1:0); })();
