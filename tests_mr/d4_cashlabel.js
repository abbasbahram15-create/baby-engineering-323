// Line 25: money received minus money spent is the cash balance, not a profit; one name in the cash book and on Home.
const {start,eq}=require('./mr_lib.js');
(async()=>{ const h=await start(); const p=h.p, bad=[]; const ck=(c,m)=>{ if(!c) bad.push(m); }; const flat=t=>String(t||'').replace(/[\u00A0\s]+/g,' ').trim();
  const tile=async()=>{ await h.tab('cash'); await p.waitForSelector('.cash-hero'); const t=p.locator('.cash-hero .ch-k').nth(2); return [flat(await t.locator('span').textContent()),flat(await t.locator('b').textContent()),flat(await t.locator('em').first().textContent())]; };
  try{
    await h.restore('s8'); await h.as('u_owner'); await p.waitForSelector('.co-k'); const home=flat(await p.locator('.co-k>div',{hasText:'Cash balance'}).textContent()); ck(/IQD 44,219,995/.test(home),'Home: '+home);
    await h.openProject(); const t=await tile(); ck(t[0]==='Cash balance'&&t[1]==='IQD 44,219,995'&&t[2]==='received − spent, including client advances','cash book: '+t.join(' | ')); ck(!/Profit so far/.test(await h.text('#main')),'"Profit so far" still stands in the cash book');
    for(const [lang,name,small] of [['ar','الرصيد النقدي','سلف العميل'],['ckb','باڵانسی نەختینە','پێشەکی'],['tr','Kasa bakiyesi','avans']]){ await p.evaluate(l=>localStorage.setItem('bios_lang',l),lang); await h.as('u_owner'); await h.openProject(); const x=await tile(); ck(x[0]===name&&x[2].includes(small),lang+': '+x.join(' | ')); }
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('d4_cashlabel');
  }catch(e){ console.log('FAIL d4_cashlabel: '+e.message+(bad.length?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
