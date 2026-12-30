// 3.2.2 line 38: moving a wall never slants the wall in line with it and leaves the next room as it was —
// living room and kitchen side by side, 10 cm apart, turned into walls: the living room's south wall moved 0.5 m out (1) by dragging,
// (2) by typing a temporary dimension, (3) by typing a saved dimension → after a reload the kitchen is still 4.0 × 3.2 with only right angles;
// Undo takes the whole move back; (4) a wall cut in two and one half moved: a short outside wall joins them, the bill counts it, Undo takes it away
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4', KIT='oez9inmvi27bqsqcg', UK=TEAM+'/units/'+UNIT;
const OTHERS=['o94k4piybt88pj9pa','ow82eghn4c43ueahb','om26au5rrnb7csp42','oppistrp8samnuq4e','o7ij4d6csdcpbb79u','oiz57543s4tzkzwwg'];
const placed=db=>{ const put=(id,x,y)=>{ db[TEAM+'/rooms/'+id].plan={x,y,rot:0}; }; put(LIV,0,0); put(KIT,5.6,0); OTHERS.forEach((id,i)=>put(id,0,10+6*i)); };
const PH={phone:process.env.MR_PHONE==='1'};
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'); let q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM());
  if(q.y<210||q.y>innerHeight-30){ window.scrollBy(0,q.y-innerHeight/2); q=new DOMPoint(x,-y).matrixTransform(s.getScreenCTM()); } return [q.x,q.y]; },[x,y]);
async function drag(p,a,b){ const A=await scr(p,a[0],a[1]), B=await scr(p,b[0],b[1]); await p.mouse.move(A[0],A[1]); await p.mouse.down(); await p.mouse.move(B[0],B[1],{steps:10}); await p.mouse.up(); }
async function click(p,x,y){ const A=await scr(p,x,y); await p.mouse.click(A[0],A[1]); }
const near=(a,b,m)=>assert(Math.abs(a-b)<=0.011,m+' (expected '+b+', got '+a+')');
const room=async(h,id)=>(await h.store())[TEAM+'/rooms/'+id], walls=async h=>(await h.store())[UK].plan.wl;
const until=async(h,f,m)=>{ for(let i=0;i<150;i++){ if(f(await h.store())) return; await h.p.waitForTimeout(100); } throw new Error('ASSERT FAILED: '+m+' (waited 15 s)'); };
const slanted=ws=>ws.filter(w=>Math.abs(w.a[0]-w.b[0])>1e-6&&Math.abs(w.a[1]-w.b[1])>1e-6).map(w=>JSON.stringify([w.a,w.b]));
const live=async(h,f)=>JSON.parse(await h.p.evaluate(f=>JSON.stringify(window.__ev(f)),f));
async function open(h){ const p=h.p; await h.as('u_owner'); await h.openProject(); await h.tab('building'); await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForSelector('svg.pl-svg'); await p.click('[data-act=plEdit]'); await p.waitForSelector('svg.pl-svg.editing'); }
async function begin(h){ await h.restore('s8',null,placed); await open(h); await until(h,s=>Array.isArray((s[UK].plan||{}).wl)&&(s[TEAM+'/rooms/'+KIT].plan||{}).pt,'the plan is walls'); await h.idle(); }
const moved=y=>s=>s[UK].plan.wl.some(w=>Math.abs(w.a[1]-y)<1e-6&&Math.abs(w.b[1]-y)<1e-6);
// after the move and a reload: the living room followed, the kitchen did not change, everything is at right angles
async function check(h,how){ await until(h,moved(-0.6),how+': the south wall stands 0.5 m further out'); await until(h,s=>Math.abs(s[TEAM+'/rooms/'+LIV].floorAreaM2-24.75)>0.5,how+': the living room follows'); await h.idle(); await h.p.waitForTimeout(400); await h.as('u_owner'); await h.openProject();
  const L=await room(h,LIV), K=await room(h,KIT); eq(slanted(await walls(h)),[],how+': no slanted wall'); near(K.floorAreaM2,12.8,how+': kitchen'); near(L.floorAreaM2,24.75+0.5*5.5,how+': living room 24.75 + 0.5 × 5.5');
  const P=K.polygon||[]; P.forEach((a,i)=>{ const b=P[(i+1)%P.length]; assert(Math.abs(a[0]-b[0])<0.0011||Math.abs(a[1]-b[1])<0.0011,how+': the kitchen has only right angles'); }); eq((K.openings||[]).map(o=>[o.kind,o.widthM,o.heightM,o.side||'']),[['door',0.9,2.1,'other'],['door',0.9,2.1,''],['window',1.2,1.2,'']],how+': the kitchen keeps its door and window (and the living room’s door in the wall they share)'); }
async function type(p,sel,add){ await p.locator(sel).first().click(); await p.waitForSelector('.modal [data-f="0"]'); const v=+(await p.inputValue('.modal [data-f="0"]')).replace(',','.'); await p.fill('.modal [data-f="0"]',String(Math.round((v+add)*100)/100)); }
// the wall metres the bill takes from the plan
const BILL='(()=>{ const W=wlOf({kind:"unit",id:"'+UNIT+'"}); return wcTotals(W.walls,wcKinds(W.walls,W.rooms)); })()';
const PARTS=[
  async h=>{ const p=h.p; await begin(h); const w0=JSON.stringify(await walls(h)); await drag(p,[1,-0.1],[1,-0.6]); await until(h,moved(-0.6),'the wall is moved'); await h.idle(); await p.waitForTimeout(800); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_drag.png'});
    const w1=JSON.stringify(await walls(h)); await p.click('[data-act=undo]'); await until(h,s=>JSON.stringify(s[UK].plan.wl)===w0,'Undo takes the whole move back'); await until(h,s=>Math.abs(s[TEAM+'/rooms/'+LIV].floorAreaM2-24.75)<0.002,'Undo: living room 24.75'); near((await room(h,KIT)).floorAreaM2,12.8,'Undo: kitchen');
    await h.idle(); await p.waitForTimeout(800); await drag(p,[1,-0.1],[1,-0.6]); await until(h,s=>JSON.stringify(s[UK].plan.wl)===w1,'the same move again gives the same walls'); await check(h,'dragged'); await h.done('w_g4_move 1 (dragged, Undo)'); },
  async h=>{ const p=h.p; await begin(h); await click(p,1,-0.1); await p.waitForSelector('.pl-dim.tmp'); await type(p,'.pl-dim.tmp',0.5); await h.modalOk(); await check(h,'temporary dimension'); await h.done('w_g4_move 2 (temporary dimension typed)'); },
  async h=>{ const p=h.p; await begin(h); await p.click('[data-act=wlTool][data-v=dim]'); await p.waitForTimeout(300); await click(p,1,4.6); await p.waitForSelector('.pl-pickwall',{state:'attached'}); await click(p,1,-0.1); await until(h,s=>((s[UK].plan||{}).dims||[]).length===1,'the dimension is saved'); await h.idle(); await p.waitForTimeout(400);
    await type(p,'.pl-dim.own',0.5); await h.modalOk(); await check(h,'saved dimension'); await h.done('w_g4_move 3 (saved dimension typed)'); },
  async h=>{ const p=h.p; await begin(h); const w0=await walls(h), tot0=await live(h,BILL);
    await p.click('[data-act=wlTool][data-v=split]'); await p.waitForTimeout(300); await click(p,1,-0.1); await until(h,s=>s[UK].plan.wl.length===w0.length+1,'the wall is cut in two'); await h.idle(); const w1=await walls(h); await p.click('[data-act=wlTool][data-v=split]').catch(()=>{}); await p.waitForTimeout(400);
    await drag(p,[0.4,-0.1],[0.4,-0.6]); await until(h,s=>JSON.stringify(s[UK].plan.wl)!==JSON.stringify(w1),'one half is moved'); await h.idle(); await p.waitForTimeout(800); const w2=await walls(h); eq(slanted(w2),[],'cut and moved: no slanted wall'); eq(w2.length,w1.length+1,'a short wall joins the halves');
    const j=w2.find(w=>!w1.some(x=>x.id===w.id)); eq([Math.abs(j.a[1]-j.b[1]).toFixed(2),j.t],['0.50',0.2],'0.50 m long, as thick as the moved wall'); near((await room(h,KIT)).floorAreaM2,12.8,'cut and moved: kitchen'); if(process.env.MR_SHOT) await p.screenshot({path:process.env.MR_SHOT+'_split.png'});
    const tot1=await live(h,BILL); near(tot1.outside-tot0.outside,1,'the bill counts 1 m more outside wall (0.5 m west, 0.5 m joining)'); near(tot1.inside,tot0.inside,'inside walls unchanged');
    await p.click('[data-act=undo]'); await until(h,s=>JSON.stringify(s[UK].plan.wl)===JSON.stringify(w1),'Undo takes the move and the short wall back'); await h.done('w_g4_move 4 (cut in two, one half moved)'); }
];
(async()=>{ let bad=0; for(let i=0;i<PARTS.length;i++){ const h=await start(PH); try{ await PARTS[i](h); }catch(e){ bad++; console.log('FAIL w_g4_move '+(i+1)+': '+e.message.split('\n')[0]); await h.b.close().catch(()=>{}); } } process.exit(bad?1:0); })();
