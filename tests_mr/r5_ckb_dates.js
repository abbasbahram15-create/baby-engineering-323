// Line 70: Kurdish dates are written in numbers, day first (3/12/2026), the same on every phone; Arabic, Turkish and English dates stay as they were.
const {start,assert,eq,TEAM}=require('./mr_lib.js');
const TRN='Oca|Şub|Mar|Nis|May|Haz|Tem|Ağu|Eyl|Eki|Kas|Ara|Paz|Pzt|Sal|Çar|Per|Cum|Cmt', MONTHS=new RegExp('\\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|Sun|Mon|Tue|Wed|Thu|Fri|Sat)\\b|\\d ('+TRN+')(?!\\p{L})|(?<!\\p{L})('+TRN+') \\d','u');   // the Turkish ones only beside a number: "Ara" and "Per" are words of the bill too
const CL='#c-jb8wmngu64sxpsb563bf', AT=Date.UTC(2026,11,3,4,1);   // 07:01 in Baghdad
const mut=db=>{ db[TEAM+'/log/zzz1']={at:AT,by:'kawa.pm',action:'Edited task',detail:'zz-test'}; db[TEAM+'/log/zzz2']={at:AT-9,by:'kawa.pm',action:'Edited task',detail:'zz-days · 2026-11-28 → 2026-12-04 · 2026-12-03 · plan-2026-12-03.pdf'}; };
(async()=>{ let h; const open=async(locale,lang,x)=>{ h=await start(Object.assign({locale,tz:'Asia/Baghdad'},x&&x.o)); await h.restore('s8',Object.assign({bios_lang:lang},x&&x.nums?{bios_nums:'1'}:{}),mut); };
  const txt=async sel=>(await h.text(sel)); const has=async(sel,s,m)=>{ const t=await txt(sel); assert(t.includes(s),m+': "'+s+'" not in: '+t.slice(0,600)); return t; };
  const clean=async(sel,m)=>{ const t=await txt(sel); const a=t.match(new RegExp('.{0,30}('+MONTHS.source+').{0,20}','u')); assert(!a,m+': a month or day name of the phone\'s language: '+a); assert(!t.includes('كانون')&&!t.includes('تشرين'),m+': an Arabic month name'); assert(!/[\u0660-\u0669]/.test(t),m+': Arabic digits though the switch is off'); return t; };
  const done=async m=>{ assert(!h.errs.length,m+': page errors '+h.errs.join(' | ')); await h.b.close(); };
  const logTime=()=>h.p.evaluate(()=>{ const li=[...document.querySelectorAll('.act-list li')].find(e=>/zz-test/.test(e.textContent)); return li?li.querySelector('.muted.small').textContent.replace(/\s+/g,' ').trim():''; });
  const queue=async()=>{ await h.p.evaluate(at=>window.__ev("OQ.waiting.push({id:'0',path:'t/x/r/1',t:"+at+"}); netInfo(); OQ.waiting.pop();"),AT); const t=await txt('.modal .nq'); await h.closeModals(); return t; };
  try{
    for(const loc of ['en-US','ar-IQ','tr-TR']){ const m='Kurdish app on a '+loc+' phone';
      await open(loc,'ckb'); await h.as('u_owner'); await has('#main','3/12/2026',m+', Home'); await clean('#main',m+', Home');
      await h.openProject(); await h.p.click('#bellBtn'); await h.p.waitForSelector('#alMenu .al-i'); await clean('#alMenu',m+', alerts'); await h.p.click('#bellBtn'); await h.tab('cash'); await h.p.click('[data-act=cashView][data-v=pay]'); await h.p.waitForSelector('.pay-nav');
      for(let i=0;i<60&&!(await txt('.pay-nav b')).includes('28/11'+' – '); i++){ const was=await txt('.pay-nav b'); await h.p.click('.pay-nav [data-v="-7"]'); await h.p.waitForFunction(w=>document.querySelector('.pay-nav b').textContent.replace(/\s+/g,' ').trim()!==w,was); if(i>50||/[^\d\s/–]/.test(was)) break; }
      eq(await txt('.pay-nav b'),'28/11 – 4/12/2026',m+', payroll week'); eq((await h.p.locator('.att-tbl th.c').allTextContents()),['28/11','29/11','30/11','1/12','2/12','3/12','4/12'],m+', payroll days'); await clean('#main',m+', payroll');
      await h.tab('schedule'); await clean('#main',m+', schedule'); const mo=await h.p.locator('.g-head .g-r span').allTextContents(); assert(mo.includes('12/26')&&mo.includes('1/27'),m+', month axis: '+mo.join(' '));
      const tip=await h.p.getAttribute('.g-bar','data-tip'); assert(tip.includes('\u206628/11/2026 → 12/12/2026\u2069'),m+', bar tip reads from start to end: '+tip);
      await h.tab('building'); await h.p.waitForSelector('.act-list li'); assert((await logTime()).includes('3/12 07:01'),m+', activity log: '+await logTime()); assert((await queue()).includes('07:01'),m+', waiting changes');
      await h.as('u_client',CL); await has('.cl','کۆتایی پلانکراو: 17/4/2027',m+', client page'); await clean('.cl',m+', client page');
      await h.b.close(); await open(loc,'ckb',{o:{phone:true}}); await h.as('u_eng'); await h.openProject(); await h.wkTab('mreq'); await clean('#main',m+', requests on the phone'); await h.wkTab('tasks'); await clean('#main',m+', tasks on the phone'); await has('.mr-start','\u206628/11/2026 → ',m+', a job\'s dates'); await done(m); }
    await open('en-US','ckb',{nums:true}); await h.as('u_owner'); await has('#main','٣/١٢/٢٠٢٦','Arabic numerals on');
    const days=()=>h.p.evaluate(()=>{ const li=[...document.querySelectorAll('.act-list li')].find(e=>/zz-days/.test(e.textContent)); return li?li.querySelector('span:not(.act-dot)').textContent.replace(/[\u2066-\u2069]/g,''):''; });
    await h.openProject(); await h.tab('building'); await h.p.waitForSelector('.act-list li'); eq(await days(),'zz-days · ٢٨/١١/٢٠٢٦ → ٤/١٢/٢٠٢٦ · ٣/١٢/٢٠٢٦ · plan-٢٠٢٦-١٢-٠٣.pdf','Kurdish activity list with Arabic numerals'); await done('numerals');
    await open('en-US','ar',{nums:true}); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await h.p.waitForSelector('.act-list li'); eq(await days(),'zz-days · ٢٨ تشرين الثاني ٢٠٢٦ – ٤ كانون الأول ٢٠٢٦ · ٣ كانون الأول ٢٠٢٦ · plan-٢٠٢٦-١٢-٠٣.pdf','Arabic activity list with Arabic numerals'); await done('Arabic numerals');
    // the other languages as before
    await open('en-US','ar'); await h.as('u_owner'); await has('#main','3 كانون الأول 2026','Arabic Home'); await h.openProject(); await h.tab('building'); await h.p.waitForSelector('.act-list li'); assert((await logTime()).includes('3 كانون الأول 07:01 ص'),'Arabic activity log: '+await logTime()); await done('Arabic');
    await open('en-US','tr'); await h.as('u_owner'); await has('#main','3 Ara 2026','Turkish Home'); await done('Turkish');
    await open('en-US','en'); await h.as('u_owner'); await has('#main','Dec 3, 2026','English Home'); await h.openProject(); await h.tab('building'); await h.p.waitForSelector('.act-list li'); assert((await logTime()).includes('Dec 3 07:01 AM'),'English activity log: '+await logTime()); assert((await queue()).includes('07:01 AM'),'English waiting changes'); await done('English');
    console.log('PASS r5_ckb_dates');
  }catch(e){ console.log('FAIL r5_ckb_dates: '+e.message); if(h) await h.b.close(); process.exit(1); } })();
