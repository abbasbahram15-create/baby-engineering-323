// Helpers for the payroll tests (d3_payroll, m3_left): the demo week 28 Nov - 4 Dec, its rows, the cash book, the saved papers.
const {TEAM,SITE}=require('./mr_lib.js'); const WEEK='2026-11-28';
const ID={hama:'ouvbuke7tbijippkv',karzan:'o7mhe5jd7jf5e7v9d',aram:'opxwtftuggb5wg8ny',bestun:'okxyvvr7urgaaq9bj',rawand:'oc48hz55igt8mz5tf'};
const flat=t=>String(t||'').replace(/[\u2066-\u2069]/g,'').replace(/[\u00A0\s]+/g,' ').trim();
const payOf=(db,id)=>Object.keys(db).filter(k=>k.includes('/wagePays/')&&db[k].workerId===id);
function payTools(h,page){ const p=page||h.p; const T={};
  T.go=async()=>{ await p.click('.tab[data-tab="cash"]'); await p.waitForSelector('[data-act=cashView][data-v=pay]'); await p.click('[data-act=cashView][data-v=pay]'); await p.waitForSelector('.pay-nav'); };
  T.label=async()=>flat(await p.textContent('.pay-nav b'));
  T.week=async n=>{ await p.click(`.pay-nav [data-v="${n}"]`); await h.idle(); };
  T.demo=async()=>{ for(let i=0;i<200&&!/^Nov 28 /.test(await T.label());i++) await T.week(-7); await p.waitForSelector('.pay-tbl'); };   // from "today" back to the week of the demo
  T.row=name=>p.locator('.pay-tbl tbody tr',{hasText:name});
  T.txt=async name=>await T.row(name).count()?flat(await T.row(name).textContent()):'';
  T.cell=async(name,n)=>flat(await T.row(name).locator('td').nth(n).textContent());
  T.names=()=>p.locator('.pay-tbl tbody tr b').allTextContents();
  T.att=()=>p.locator('.att-tbl tbody tr').count();
  T.reg=async name=>flat(await p.locator('tr:has([data-act=giveAdvance])',{hasText:name}).textContent());
  T.open=async name=>flat((await p.locator('.pay-tbl tbody tr',{hasText:name}).locator('.pay-gap').allTextContents()).join(' '));
  T.pays=async id=>(await h.find(/\/wagePays\//,x=>x.workerId===id&&x.from===WEEK)).sort((a,b)=>a.createdAt-b.createdAt);
  T.n=async()=>(await h.find(/\/wagePays\//)).length;
  T.ask=async(sel)=>{ await p.click(sel); await p.waitForSelector('.modal [data-ok]'); return flat(await p.textContent('.modal')); };
  T.ok=async()=>{ await p.click('.modal [data-ok]'); await p.waitForFunction(()=>!document.querySelector('.modal')&&!document.body.classList.contains('busy'),null,{timeout:15000}); };
  T.cash=async()=>{ await p.click('[data-act=cashView][data-v=book]'); await p.waitForSelector('.cash-hero'); const b=(await p.locator('.cash-hero b').allTextContents()).map(flat), s=(await p.locator('.cash-hero em').allTextContents()).map(flat); const r={rec:b[0],spent:b[1],bal:b[2],still:b[3],notes:s.join(' | '),rows:(await p.locator('.cash-tbl tbody tr').allTextContents()).map(flat)}; await p.click('[data-act=cashView][data-v=pay]'); await p.waitForSelector('.pay-nav'); return r; };
  T.paper=async()=>{ const n=(await h.downloads()).length; await p.click('[data-act=payPrint]'); await p.waitForFunction(n=>JSON.parse(localStorage.getItem('__dl')||'[]').length>n,n,{timeout:15000}); return flat(Buffer.from((await h.downloads())[n].b64,'base64').toString().replace(/<style>[\s\S]*?<\/style>/,'').replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&')); };
  T.wa=async()=>{ await p.click('[data-act=payWa]'); await p.waitForSelector('.modal #waText'); const t=await p.inputValue('.modal #waText'); await p.locator('.modal [data-x]').first().click(); return t.split('\n').map(flat); };
  return T; }
module.exports={WEEK,ID,flat,payOf,payTools,TEAM,SITE};
