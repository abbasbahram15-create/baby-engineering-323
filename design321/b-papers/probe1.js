// throw-away probe (reads only; local mock)
const A=require('../../audit33/lib.js');
const N=s=>parseFloat(String(s).replace(/[^0-9.\-]/g,''))||0;
(async()=>{
  let h=await A.open({user:'u_owner',lang:'en',project:true}); let p=h.p;
  await h.tab('boq');
  const bill=await p.evaluate(()=>[...document.querySelectorAll('table.bill tbody tr')].filter(tr=>!tr.classList.contains('bill-h')).map(tr=>[...tr.children].map(td=>td.innerText.replace(/\s+/g,' ').trim())));
  const f=1.07*1.10; let n=0,badToday=0,sumNew=0,sumExact=0,maxLine=0,cur=new Set(),qNot2=0, sumNewGross=0;
  bill.forEach(c=>{ n++; const net=N(c[3]), wp=N(c[4]), tq=N(c[6]), mr=N(c[7]), lr=N(c[8]), amt=N(c[9]); cur.add(c[7].replace(/[\d,. ]/g,'')+'/'+c[8].replace(/[\d,. ]/g,''));
    const exact=(tq*mr+net*lr)*f; const today=tq*Math.round((mr+lr)*f); if(Math.abs(today-exact)>1) badToday++;
    const rate=Math.round((mr*(1+wp/100)+lr)*f); const a=Math.round(net*rate); sumNew+=a; sumExact+=exact; maxLine=Math.max(maxLine,Math.abs(a-exact));
    const rateG=Math.round(exact/tq); sumNewGross+=Math.round(tq*rateG); });
  console.log('TENDER lines',n,'mismatch today (gross x (mat+lab)*f vs amount)',badToday,'| new: sum of net x all-in rate',sumNew,'exact tender',Math.round(sumExact),'diff',sumNew-Math.round(sumExact),'max line diff',Math.round(maxLine),'| alt gross-based sum diff',sumNewGross-Math.round(sumExact),'| currencies',[...cur]);
  console.log('first line',bill[0].join(' | '));
  const db=await h.store(); const keys=Object.keys(db);
  const kinds={}; keys.forEach(k=>{ const m=k.match(/\/([A-Za-z]+)\/[^/]+$/); const c=m?m[1]:k; kinds[c]=(kinds[c]||0)+1; }); console.log('COLS',JSON.stringify(kinds));
  const wp=keys.filter(k=>/\/wagePays\//.test(k)).map(k=>db[k]); const ws=keys.filter(k=>/\/workers\//.test(k)).map(k=>Object.assign({id:k.split('/').pop()},db[k]));
  const att=keys.filter(k=>/\/att\//.test(k)).map(k=>db[k]);
  console.log('WAGEPAYS',JSON.stringify(wp.map(x=>({w:(ws.find(w=>w.id===x.workerId)||{}).name,from:x.from,to:x.to,days:x.days,net:x.net,imp:!!x.imported}))));
  const froms=[...new Set(wp.map(x=>x.from))];
  froms.forEach(from=>{ ws.forEach(w=>{ const ps=wp.filter(x=>x.workerId===w.id&&x.from===from); if(!ps.length) return; let now=0; for(let i=0;i<7;i++){ const d=new Date(from+'T12:00:00'); d.setDate(d.getDate()+i); const ds=d.toISOString().slice(0,10); const a=att.find(x=>x.date===ds); const v=a&&a['m_'+w.id]; now+=v==='p'?1:v==='h'?0.5:0; } console.log('PAYDIFF',from,w.name,'paid days',ps.reduce((a,x)=>a+x.days,0),'attendance now',now,'wage',w.wage,w.cur); }); });
  const sp=keys.filter(k=>/\/supPays\//.test(k)).map(k=>db[k]); console.log('SUPPAYS',JSON.stringify(sp.map(x=>({sup:x.sup,cur:x.cur,amount:x.amount,fx:x.fx,target:x.target}))));
  const certs=keys.filter(k=>/\/certs\//.test(k)).map(k=>db[k]); console.log('CERTS',JSON.stringify(certs.map(c=>({no:c.no,status:c.status,paidAt:c.paidAt,payP:c.payP}))));
  // M04 screen
  await h.tab('control'); await p.waitForTimeout(600); const sc=await p.evaluate(()=>({note:[...document.querySelectorAll('#main .ro-note')].map(x=>x.innerText),hero:(document.querySelector('.sc-hero')||{}).innerText,rows:[...document.querySelectorAll('table.ctree tbody tr')].slice(0,6).map(tr=>tr.innerText.replace(/\s+/g,' '))}));
  console.log('M04',JSON.stringify(sc));
  // pay form: open unpaid invoices and look at the pay form currency select
  await h.tab('cash'); await p.click('[data-act=cashView][data-v=owed]').catch(()=>{}); await p.waitForTimeout(700);
  const owed=await p.evaluate(()=>[...document.querySelectorAll('#main [data-act=mrPay]')].map(b=>b.textContent.trim()+'|'+b.dataset.k+'|'+(b.dataset.t||'')));
  console.log('OWED buttons',owed.slice(0,8));
  if(owed.length){ await p.locator('#main [data-act=mrPay]').first().click(); await p.waitForTimeout(500); console.log('PAY FORM',await p.evaluate(()=>{ const m=document.querySelector('.mr-pay-form'); return m?{txt:m.querySelector('.mr-job').innerText,cur:[...m.querySelectorAll('#spCur option')].map(o=>o.value+(o.selected?'*':'')),fx:m.querySelector('#spFx').value}:null; })); await h.closeModals(); }
  await h.b.close();
  // accountant
  h=await A.open({user:'u_acc',lang:'en',project:true}); p=h.p;
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('.tab[data-tab]')].map(t=>t.dataset.tab));
  console.log('ACC tabs',tabs.join(','),'| body.ro',await p.evaluate(()=>document.body.classList.contains('ro')));
  if(tabs.includes('site')){ await h.tab('site'); await p.waitForTimeout(800);
    const nCert=await p.locator('.cert-tabs button').count();
    for(let i=0;i<nCert;i++){ await p.locator('.cert-tabs button').nth(i).click(); await p.waitForTimeout(500);
      console.log('ACC CERT',i,JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('#main .card-h')].filter(x=>/Interim payment certificate/.test(x.textContent)).map(x=>[...x.querySelectorAll('.btn-row > *')].map(e=>({t:e.textContent.trim(),act:e.dataset.act||'',hidden:e.hidden})))))); } }
  if(tabs.includes('boq')){ await h.tab('boq'); console.log('ACC BOQ btns',await p.evaluate(()=>[...document.querySelectorAll('#main .toolbar [data-act]')].map(e=>e.dataset.act+(e.hidden?'(hidden)':'')).join(','))); }
  await h.tab('cash'); await p.click('[data-act=cashView][data-v=pay]').catch(()=>{}); await p.waitForTimeout(700);
  console.log('ACC PAYROLL',JSON.stringify(await p.evaluate(()=>({week:(document.querySelector('.pay-nav b')||{}).innerText,att:[...document.querySelectorAll('.att-tbl tbody tr')].map(tr=>tr.children[0].innerText.replace(/\s+/g,' ')+' = '+tr.lastElementChild.innerText),pay:[...document.querySelectorAll('.pay-tbl tbody tr')].map(tr=>[...tr.children].map(td=>td.innerText.replace(/\s+/g,' ').trim()).join(' | '))}))));
  await h.b.close();
})().catch(e=>{console.error('FAIL',e.message);process.exit(1);});
