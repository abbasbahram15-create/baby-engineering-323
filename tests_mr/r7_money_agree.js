// Line 20: owner, accountant and buyer read the same company totals; what the cash book shows adds up to the dinar
// (rows, tiles, Total row, running balance, Excel, Home); new wage payments are whole dinars.
const {start,assert,eq,SP,TEAM}=require('./mr_lib.js'); const XLSX=require(SP+'/xlsx.full.min.js');
const day=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10); const N=s=>+String(s).replace(/[^\d.-]/g,'');
(async()=>{ const h=await start(); const p=h.p, bad=[]; const ck=(c,m)=>{ if(!c) bad.push(m); };
  const home=async()=>(await h.text('#main')).replace(/\u00A0/g,' '); const co=async()=>(await h.text('.co-all')).replace(/\u00A0/g,' ');
  const tile=async n=>(await h.text(`.co-k>div:nth-child(${n}) b`)).replace(/\u00A0/g,' ');
  const newer=db=>{ db['u/u_owner/ph/onewer00000000001']={key:'fx',name:'1 USD = … IQD',unit:'IQD',price:1320,cur:'IQD',date:day(-1),src:'manual',by:'kawa.pm',createdAt:Date.now()}; };
  try{
    // ---- one-currency total ----
    await h.restore('s8',{babyCoCur:'USD'});
    const who=async(u,m)=>{ await h.as(u); await p.waitForSelector('.proj-card'); const t=await co(); ck(/Contract value ?≈ \$ 211,142\.42/.test(t)&&/Rates used: 1 USD = 1,315 IQD/.test(t)&&!/approximate/.test(t),m+' reads: '+t.replace(/.*?×/,'')); };
    await who('u_owner','owner'); await who('u_acc','accountant');
    await h.restore('s8',{babyCoCur:'USD'},newer); await who('u_owner','owner with a newer rate of his own');
    // shown in a third currency the total still goes through the known rates, not through a wrong pair
    await h.restore('s8',{babyCoCur:'EUR'}); await h.as('u_acc'); ck(/Rates used: 1 EUR = [\d,.]+ IQD \(approximate\)|1 EUR = /.test(await co()),'shown in euro: '+await co());
    // a team project in lira and dollars carries its own pair
    await h.restore('s8',{babyCoCur:'USD'},db=>{ db[TEAM].curs=['TRY','USD']; db[TEAM].fx=42; }); await h.as('u_acc'); let t=await home();
    ck(t.includes('₺ 273,152,287.24')&&!/IQD 2\d\d,/.test(t),'lira project on Home: '+t.slice(t.indexOf('Company overview'),t.indexOf('Company overview')+260)); ck(/1 USD = 42 TRY/.test(await co())||/42/.test((await co()).split('Rates used')[1]||''),'lira project, rate: '+await co());
    // two projects with their own rates: both are listed
    await h.restore('s8',{babyCoCur:'USD'},db=>{ db['u/u_owner/p/oown0000000000001']={kind:'project',name:'Villa 12',currency:'IQD',curs:['IQD','USD'],fx:1400,fxAt:Date.now(),grandTotal:14e6,grandPair:{IQD:14e6,USD:0},totalArea:100,roomCount:4,createdAt:1,updatedAt:2,sum:{contract:{IQD:14e6,USD:0},recv:{IQD:0,USD:0},spent:{IQD:0,USD:0},unpaid:{n:0,p:{IQD:0,USD:0}},prog:0,plan:null,bad:0,warn:0,at:1}}; });
    await h.as('u_owner'); t=await co(); ck(/221,142\.42/.test(t)&&/1 USD = 1,315 IQD/.test(t)&&/1 USD = 1,400 IQD/.test(t),'two projects, two rates: '+t.replace(/.*?×/,''));

    // ---- Home and the cash book ----
    await h.restore('s8',{},db=>{ const w=Object.keys(db).find(k=>k.startsWith(TEAM+'/workers/')&&db[k].name==='Hama Rashid'); db[w].wage=27812.5; db[TEAM+'/att/'+day(0)]=Object.assign({date:day(0)},{['m_'+w.split('/').pop()]:'p'}); });
    await h.as('u_owner'); await p.waitForSelector('.co-k'); eq(await tile(3),'IQD 56,454,683','Home: received'); ck(await tile(5)==='IQD 44,219,995','Home, before the project is opened: '+await tile(5));
    await h.openProject(); await h.tab('cash'); await p.waitForSelector('.cash-tbl');
    const rd=()=>p.evaluate(()=>{ const x=s=>[...document.querySelectorAll(s)].map(e=>e.textContent.replace(/\u00A0/g,' ')); return {hero:x('.cash-hero b').slice(0,3),foot:x('.cash-tbl tfoot td.r'),out:x('.cash-tbl tbody td:nth-child(5)'),inn:x('.cash-tbl tbody td:nth-child(4)'),bal:x('.cash-tbl tbody td:nth-child(6)')}; });
    const sum=a=>a.filter(Boolean).reduce((s,x)=>s+N(x.split('@')[0]),0); let c=await rd();
    ck(N(c.hero[0])===56454683&&N(c.hero[1])===12234688&&N(c.hero[2])===44219995,'cash tiles: '+c.hero.join(' | ')); ck(N(c.hero[0])-N(c.hero[1])===N(c.hero[2]),'received - spent is not the balance shown: '+c.hero.join(' | '));
    ck(sum(c.inn)===N(c.foot[0])&&sum(c.out)===N(c.foot[1])&&N(c.foot[2])===44219995&&N(c.bal[0])===44219995,'rows '+sum(c.inn)+' / '+sum(c.out)+', Total row '+c.foot.join(' | ')+', last balance '+c.bal[0]);
    await p.click('[data-act=exportCash]'); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').length,null,{timeout:15000});
    const wb=XLSX.read(Buffer.from((await h.downloads())[0].b64,'base64'),{type:'buffer'}), aoa=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1}); const line=k=>aoa.find(r=>String(r[0]||'').startsWith(k))||[];
    ck(line('Total')[4]===12234688&&line('Balance')[3]===44219995,'Excel: Out '+line('Total')[4]+', Balance '+line('Balance')[3]);
    // ---- a new wage payment ----
    await p.click('[data-act=cashView][data-v=pay]'); await p.waitForSelector('[data-act=payOne]'); const row=(await p.locator('tr:has([data-act=payOne])').first().textContent()).replace(/\s+/g,' ');
    await p.click('[data-act=payOne]'); await p.waitForSelector('[data-act=unpay]'); const w=(await h.find(/\/wagePays\//,x=>x.date===day(0)))[0];
    ck(w&&w.gross===27813&&w.net===27813&&w.deduct===0,'new wage payment saved as '+JSON.stringify(w&&{gross:w.gross,deduct:w.deduct,net:w.net})+' ('+row+')');
    await p.click('[data-act=payWa]'); await p.waitForSelector('.modal #waText'); ck(/Hama Rashid.*IQD 27,813/.test((await p.inputValue('.modal #waText')).replace(/\u00A0/g,' ')),'payroll message'); await h.closeModals();
    // Home after the project was opened: the saved figures are whole
    await p.click('[data-act=cashView][data-v=book]'); await p.waitForFunction(k=>{ const s=JSON.parse(localStorage.getItem('__db'))[k].sum; return s&&s.spent.IQD>=12262500; },TEAM,{timeout:20000}).catch(()=>{}); eq((await h.store())[TEAM].sum.spent.IQD%1,0,'saved summary holds whole dinars');
    await h.as('u_owner'); await p.waitForSelector('.co-k'); ck(await tile(5)==='IQD 44,192,182','Home after a wage of 27,813: '+await tile(5));
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('r7_money_agree');
  }catch(e){ console.log('FAIL r7_money_agree: '+e.message+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
