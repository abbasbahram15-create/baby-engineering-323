// Line 17: numbers look the same on every phone (273,152,287 and 194.7); only the Arabic-numerals switch changes the digits.
// Saved papers, Excel files and WhatsApp messages always carry 1, 2, 3, also with the switch on (decision 8).
const {start,assert,eq,SP}=require('./mr_lib.js'); const XLSX=require(SP+'/xlsx.full.min.js');
const ARD=/[\u0660-\u0669\u06F0-\u06F9\u066B\u066C]/;
(async()=>{ let h; const open=async(locale,lang,nums)=>{ h=await start({locale}); await h.restore('s8',nums?{bios_lang:lang,bios_nums:'1'}:{bios_lang:lang}); await h.as('u_owner'); };
  const has=async(sel,s,m)=>{ const t=(await h.text(sel)).replace(/\u00A0/g,' '); assert(t.includes(s),m+': "'+s+'" not in: '+t.slice(0,500)); return t; };
  const done=async m=>{ assert(!h.errs.length,m+': page errors '+h.errs.join(' | ')); await h.b.close(); };
  try{
    await open('ar-IQ','en'); await has('#main','IQD 273,152,287','English app, Arabic phone: money'); await has('#main','Dec 3, 2026','English app, Arabic phone: date');
    assert(!ARD.test(await h.text('#main')),'English app, Arabic phone: Arabic digits on Home'); await done('en');
    await open('tr-TR','tr'); await has('#main','IQD 273,152,287','Turkish app, Turkish phone: money'); await h.openProject(); await h.tab('building'); await has('#main','×4 · 194.7 m²','Turkish app, Turkish phone: tree');
    await h.p.click('.tr[data-type=unit]'); await h.p.waitForTimeout(500); await h.p.click('[data-act=plOpen]'); await h.p.waitForSelector('svg.pl-svg'); await h.p.click('[data-act=plEdit]'); await h.p.waitForSelector('svg.pl-svg .wl-wall'); await h.idle();
    let dims=[]; for(let i=0;i<8&&!dims.length;i++){ await h.p.locator('svg.pl-svg .wl-wall').nth(i).click({force:true}); await h.p.waitForTimeout(400); dims=await h.p.locator('svg.pl-svg .pl-dim text').allTextContents(); }
    assert(dims.length&&dims.every(d=>/^\d+\.\d\d$/.test(d)),'plan measurements: '+dims.join(' | ')); await done('tr');
    await open('tr-TR','ar',true); await has('#main','IQD ٢٧٣٬١٥٢٬٢٨٧','Arabic app with Arabic numerals, Turkish phone: money'); await h.openProject(); await h.tab('building'); await has('#main','١٩٤٫٧','Arabic app with Arabic numerals: tree');
    const p=h.p; await h.tab('boq'); await p.waitForTimeout(500);
    // the bill in Excel, the tender paper, the WhatsApp message
    await p.click('[data-act=export]'); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').some(d=>/xlsx$/.test(d.filename)),null,{timeout:15000});
    await p.locator('[data-act=tender]').first().click(); if(await p.waitForSelector('.modal [data-ok]',{timeout:3000}).catch(()=>null)) await p.click('.modal [data-ok]'); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').some(d=>/Tender\.html$/.test(d.filename)),null,{timeout:15000});
    const wa=async(act,m)=>{ await p.locator(`[data-act=${act}]`).first().click(); await p.waitForSelector('.modal #waText'); const t=await p.inputValue('.modal #waText'), href=decodeURIComponent(await p.getAttribute('.modal a[data-ok]','href')); assert(/\d,\d{3}/.test(t),m+': has money'); assert(!ARD.test(t),m+': Arabic digits in '+t.match(new RegExp('.*'+ARD.source+'.*'))); assert(!ARD.test(href),m+': Arabic digits in the link');
      await p.fill('.modal #waText','رقم ٢٧٣٬١٥٢'); eq(decodeURIComponent(await p.getAttribute('.modal a[data-ok]','href')).split('text=')[1],'رقم 273,152',m+': a text changed by hand'); await h.closeModals(); };
    await wa('waBoq','bill message');
    await h.tab('site'); await wa('waCert','certificate message'); await p.locator('[data-act=printCert]').first().click(); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').some(d=>/IPC \d+\.html$/.test(d.filename)),null,{timeout:15000});
    await p.locator('[data-act=exportCert]').first().click(); await p.waitForFunction(()=>JSON.parse(localStorage.getItem('__dl')||'[]').some(d=>/IPC \d+\.xlsx$/.test(d.filename)),null,{timeout:15000});
    const D=await h.downloads(); eq(D.length,4,'four files');
    for(const d of D){ const b=Buffer.from(d.b64,'base64'); let t; if(/xlsx$/.test(d.filename)){ const w=XLSX.read(b,{type:'buffer'}); t=w.SheetNames.map(n=>XLSX.utils.sheet_to_csv(w.Sheets[n])).join('\n'); assert(w.SheetNames.some(n=>Object.values(w.Sheets[n]).some(c=>c&&c.t==='n'&&c.v>1000)),d.filename+': money stays a number'); } else t=b.toString('utf8');
      assert(t.length>500,d.filename+' is a whole file'); const bad=t.match(new RegExp('.{0,40}'+ARD.source+'.{0,40}')); assert(!bad,d.filename+': Arabic digit at "'+bad+'"'); }
    await done('ar'); console.log('PASS r4_numbers_locale');
  }catch(e){ console.log('FAIL r4_numbers_locale: '+e.message); if(h) await h.b.close(); process.exit(1); } })();
