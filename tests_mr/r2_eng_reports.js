// Line 18: in the site app a daily report shows how many workers and days, never wage money; in the office a trade without a wage shows no amount.
const {start,eq,TEAM}=require('./mr_lib.js');
(async()=>{ let h; const bad=[]; const ck=(c,m)=>{ if(!c) bad.push(m); };
  const workers=async word=>{ const all=await h.p.evaluate(()=>[...document.querySelectorAll('.rep .rep-sec')].map(e=>e.innerText.replace(/[\u00A0\s]+/g,' ').trim())); return all.find(x=>x.startsWith(word))||('no section "'+word+'" in '+all.join(' | ')); };
  const site=async(lang,mut)=>{ await h.restore('s8',{bios_lang:lang},mut); await h.as('u_eng'); await h.openProject(); await h.wkTab('mine'); await h.p.waitForSelector('.rep .rep-sec'); };
  const office=async(u,mut)=>{ await h.restore('s8',{},mut); await h.as(u); await h.openProject(); await h.tab('control'); await h.p.click('[data-act=scView][data-v=reports]'); await h.p.waitForSelector('.rep .rep-sec'); };
  const wages=(w,c)=>db=>{ db[TEAM].wages=w; db[TEAM].wagesCur=c; };
  try{
    // the engineer's phone
    h=await start({phone:true}); await site('en');
    let t=await workers('Workers'); ck(t==='Workers Floor Tiling: 4 × 1 day(s) Plaster & Render: 3 × 1 day(s)','engineer reads: '+t);
    let all=await h.text('#main'); ck(!/\$|0\.00|IQD/.test(all),'money on the engineer\'s page: '+(all.match(/.{30}(\$|0\.00|IQD).{10}/)||[''])[0]);
    if(process.env.SHOT) await h.p.screenshot({path:process.env.SHOT+'/r2_en_phone.png'});
    for(const lang of ['ckb','ar','tr']){ await site(lang); all=await h.text('#main'); ck(!/\$|0\.00|IQD|٠٫٠٠/.test(all)&&/4 × 1/.test(all)&&/3 × 1/.test(all),lang+': '+(all.match(/.{30}(\$|0\.00|IQD).{10}/)||[all.slice(0,200)])[0]);
      if(process.env.SHOT) await h.p.screenshot({path:process.env.SHOT+'/r2_'+lang+'_phone.png'}); }
    eq(h.errs,[],'page errors'); await h.b.close();
    // the office: the owner reads the amounts as before
    h=await start(); await office('u_owner'); t=await workers('Workers');
    ck(t==='Workers Floor Tiling: 4 × 1 day(s) IQD 120,000 Plaster & Render: 3 × 1 day(s) IQD 90,000','owner reads: '+t); if(process.env.SHOT) await h.p.screenshot({path:process.env.SHOT+'/r2_owner.png'});
    // no wage for one trade: no amount, and no zero
    await office('u_owner',wages({'Floor Tiling':30000},{'Floor Tiling':'IQD'})); t=await workers('Workers'); ck(t==='Workers Floor Tiling: 4 × 1 day(s) IQD 120,000 Plaster & Render: 3 × 1 day(s)','a trade without a wage: '+t);
    // no wages at all, and one trade paid in dollars
    await office('u_owner',wages({},{})); t=await workers('Workers'); ck(t==='Workers Floor Tiling: 4 × 1 day(s) Plaster & Render: 3 × 1 day(s)','no wages at all: '+t);
    await office('u_owner',wages({_default:30000,'Plaster & Render':25},{_default:'IQD','Plaster & Render':'USD'})); t=await workers('Workers'); ck(t==='Workers Floor Tiling: 4 × 1 day(s) IQD 120,000 Plaster & Render: 3 × 1 day(s) $ 75.00','two currencies: '+t);
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('r2_eng_reports');
  }catch(e){ console.log('FAIL r2_eng_reports: '+e.message+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
