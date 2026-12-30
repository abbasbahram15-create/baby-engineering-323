// screenshot of Edit mode with a selected room (visual check, not a test)
const {start}=require('./mr_lib.js'); const OUT=__dirname+'/../p3d_shots/';
const UNIT='o982g4hyzyqzajntu', LIV='oha9fc88q9rnifnr4';
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
async function drag(p,from,to){ const a=await scr(p,...from), b=await scr(p,...to); await p.mouse.move(a[0],a[1]); await p.mouse.down(); await p.mouse.move(b[0],b[1],{steps:10}); await p.mouse.up(); await p.waitForTimeout(900); }
(async()=>{ const h=await start(); const p=h.p;
  await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building');
  await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(400); await p.click('[data-act=plOpen]'); await p.waitForTimeout(600);
  await p.click('[data-act=plEdit]'); await p.waitForTimeout(400);
  await drag(p,[8.5,1.6],[7.62,1.6]);            // kitchen next to the living room
  await drag(p,[13.75,2],[2.2,6.6]);             // master bedroom above the living room
  await p.click(`.pl-room[data-room="${LIV}"]`,{position:{x:20,y:20}}); await p.waitForTimeout(500);
  await p.locator('.pl-card').screenshot({path:OUT+'d_edit.png'}); await h.b.close(); })();
