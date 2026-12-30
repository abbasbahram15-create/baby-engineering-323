// Line 13: no verdict on the budget while a repeated place has a report (one report cannot be valued for several identical places).
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const row=(h,name)=>h.p.evaluate(n=>{ const r=[...document.querySelectorAll('table.ctree tbody tr')].find(r=>r.cells[0].innerText.trim()===n); return r?{c:[...r.cells].map(c=>c.innerText.replace(/\s+/g,' ').replace(/ IQD$/,'').trim()),cls:r.cells[5].className,over:!!r.querySelector('.pbar.over')}:null; },name);
const head=h=>h.p.evaluate(()=>{ const k=[...document.querySelectorAll('.sc-kpis > div')]; const o=k[k.length-1]; return {t:o.innerText.replace(/\s+/g,' ').trim(),cls:o.className,v:k[1].innerText.replace(/\s+/g,' ').trim()}; });
const bell=async h=>{ await h.p.click('#bellBtn'); await h.p.waitForFunction(()=>{ const m=document.querySelector('#alMenu'); return m&&!m.querySelector('.al-load'); },null,{timeout:15000}); const t=await h.text('#alMenu'); await h.p.click('#bellBtn'); return t; };
const cost=async h=>{ await h.as('u_owner'); await h.openProject(); await h.tab('control'); await h.p.waitForSelector('table.ctree',{timeout:15000}); };
(async()=>{ let h=await start(), step='demo'; const fresh=async()=>{ assert(!h.errs.length,'page errors: '+h.errs.join(' | ')); await h.b.close(); h=await start(); }; try{
  await h.restore('s8'); await cost(h); let o=await head(h);
  assert(!/Under budget|419,396/.test(o.t),'no verdict: '+o.t); assert(o.t.includes('Not shown while floors or apartments are repeated'),'the reason: '+o.t); assert(!/\b(up|down)\b/.test(o.cls),'neither red nor green: '+o.cls); assert(!/\d/.test(o.v),'work done has no figure: '+o.v);
  let r=await row(h,'Whole building'); eq([r.c[4],r.c[5],r.over],['—','—',false],'whole building'); assert(!/\b(up|down)\b/.test(r.cls),'no colour');
  r=await row(h,'Living room'); eq([r.c[4],r.c[5]],['503,675','293,675'],'one reported place keeps its figures');
  assert((await h.text('.ro-note')).includes('Until you expand them, the value of work done and over / under are not shown for repeated places, because one report cannot be valued for several identical places.'),'the yellow note says why');
  eq(await h.text('.sc-hero .ring b'),'2%','progress unchanged'); assert(!(await bell(h)).includes('Over budget'),'no alert');
  step='without repeats'; await fresh(); await h.restore('s8',null,db=>{ for(const k in db) if(k.startsWith(TEAM+'/units/')||k.startsWith(TEAM+'/floors/')) db[k].repeat=1; }); await cost(h); o=await head(h);
  assert(o.t.includes('Over budget IQD 3,106,325'),'the figure is back: '+o.t); assert(/\bup\b/.test(o.cls),'in red'); assert((await bell(h)).includes('Over budget'),'and the alert'); eq(await h.p.locator('.ro-note').count(),0,'no yellow note');
  // repeats without a report on them: the figure is exact, so it is shown, and the alert works while the structure is built
  step='only the structure'; await fresh(); await h.restore('villa1',null,db=>{ db['t/vg682jjb3xjbvir8ssu6/x/meta/labourPay/x1']={status:'paid',amount:7000000,cur:'IQD',loc:'pg',date:'2026-12-05',trade:'Concrete',createdAt:1}; }); await cost(h); o=await head(h);
  assert(o.v.includes('6,311,200')&&o.t.includes('Over budget IQD 688,800'),'shown: '+o.v+' / '+o.t); assert(!(await h.text('.ro-note')).includes('Until you expand them'),'the note does not say it is hidden'); assert((await bell(h)).includes('Over budget'),'alert');
  await h.done('d6_repeats');
}catch(e){ console.log('FAIL d6_repeats ['+step+']: '+e.message); await h.b.close(); process.exit(1); } })();
