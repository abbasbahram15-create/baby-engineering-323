// NC-1: a prepared PDF must not be able to run as a program; the Excel library without its known faults; the online version's content rule.
// No harmful PDF is made or kept here: the same door is measured with an ordinary file. pdf.js 3.11.174 as 3.2.1 loads it turns the letters
// of a shaded title into pieces of program code (11 for the plan below); a prepared PDF would use exactly that. The number must be 0.
//   MR_URL=<full app> WEB_URL=<online page> node tests_mr/n1_pdf.js      WEB_URL default: boq/baby-boq-web.html beside MR_URL
//   ONLY=full|web   one half. For the protected online page: ONLY=web WEB_URL=.../boq/baby-boq-web.pub.html
// The libraries come from vendor_test/ (tests_mr/libs.js says where they are from), never from the internet.
const {start,assert,eq,URL:FULL,SP}=require('./mr_lib.js'); const {open}=require('./n1_web.js'); const {lib,which,body}=require('./libs.js');
const {chromium}=require('playwright'); const fs=require('fs'), path=require('path');
const WEB=process.env.WEB_URL||new URL('boq/baby-boq-web.html',FULL).href, ONLY=process.env.ONLY||'';
const SCAN=path.join(__dirname,'n1_scan.pdf');   // one page, one JPEG 2000 picture of a plan, as scanners make them
let bad=0; const check=async(name,fn)=>{ try{ const r=await fn(); console.log('PASS '+name+(r?' ('+r+')':'')); }catch(e){ bad++; console.log('FAIL '+name+': '+String(e.message).replace(/^ASSERT FAILED: /,'').split('\n')[0]); } };
async function planPdf(){ const b=await chromium.launch(), p=await b.newPage(); await p.setContent("<body style='font:20px serif;margin:0'><svg width=700 height=90><defs><linearGradient id=g><stop offset=0 stop-color=navy /><stop offset=1 stop-color=black /></linearGradient></defs><text x=5 y=60 font-size=44 fill='url(#g)'>Ground floor plan</text></svg><svg width=500 height=400><rect x=5 y=5 width=480 height=380 fill=none stroke=black stroke-width=6 /><line x1=240 y1=5 x2=240 y2=385 stroke=black stroke-width=4 /></svg><p>Living 5.00 x 4.00 m</p><p style='page-break-before:always'>Second page</p>");
  const f=await p.pdf({format:'A4'}); await b.close(); return {name:'plan.pdf',mimeType:'application/pdf',buffer:f}; }
// in the page: count the pieces of program code, and look at the picture of a PDF page when the app turns it into a PNG
const EYE=()=>{ window.__code=0; const F=window.Function; window.Function=new Proxy(F,{construct(t,a){ window.__code++; return new t(...a); },apply(t,s,a){ window.__code++; return t(...a); }});
  const B=HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob=function(...a){ if(Math.max(this.width,this.height)>=2399){ const w=this.width,h=this.height,d=this.getContext('2d').getImageData(0,0,w,h).data; let all=0,head=0;
    for(let i=0,k=0;i<d.length;i+=4,k++) if(d[i]<128){ all++; if(k/w<h*0.12) head++; } window.__pic={w,h,all,head}; } return B.apply(this,a); }; };
const INPUT='input[data-chg=img][data-floor]';
// upload a PDF as a person does; answers what was drawn
async function drawPdf(p,file){ await p.evaluate(()=>{ window.__pic=null; window.__code=0; }); await p.setInputFiles(INPUT,file);
  await p.waitForFunction(()=>window.__pic||document.querySelector('.modal'),null,{timeout:45000});
  if(!await p.evaluate(()=>!!window.__pic)){ const t=await p.textContent('.modal'); if(!/Which page/.test(t)) throw new Error('the app says: '+t.slice(0,160)); await p.click('.modal [data-ok]'); await p.waitForFunction(()=>window.__pic,null,{timeout:45000}); }
  await p.waitForSelector('#tracerHost canvas',{timeout:15000}); return p.evaluate(()=>({pic:window.__pic,code:window.__code,ver:window.pdfjsLib&&pdfjsLib.version})); }
async function fullPage(o={}){ const h=await start(), p=h.p; h.asked=[]; h.log=[]; p.on('console',m=>h.log.push(m.text())); await p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{ const u=r.request().url(); h.asked.push(u); if(o.route&&o.route(r)) return; if(!lib(r)) r.abort(); });
  await p.addInitScript(EYE); if(o.init) await p.addInitScript(o.init); await h.restore('s8'); await h.as('u_owner'); await h.openProject(); await h.tab('building'); await p.locator('.tr[data-type=floor]').first().click(); await p.waitForSelector(INPUT,{state:'attached'}); return h; }
const refuse=(...ks)=>r=>{ if(!ks.includes(which(r.request().url()))) return false; r.abort(); return true; };
const altered=(...ks)=>r=>{ const k=which(r.request().url()); if(!ks.includes(k)) return false; r.fulfill({body:body(k).toString('latin1')+'\n;window.__altered=1;',contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}); return true; };

async function full(plan){ let h, r;
  const run=async(name,o,fn)=>{ let hh=null; try{ hh=await fullPage(o); }catch(e){ await check(name,()=>{ throw e; }); return; } try{ await fn(hh); }finally{ await hh.b.close(); } };
  await run('full app',{},async h=>{ const p=h.p;
    await check('Excel library is 0.20.3',async()=>eq(await p.evaluate(()=>XLSX.version),'0.20.3','XLSX.version'));
    await check('no PDF reader is fetched before a PDF is opened',()=>assert(!h.asked.some(u=>/pdf/.test(u)),'asked for '+h.asked.filter(u=>/pdf/.test(u))));
    try{ r=await drawPdf(p,plan); }catch(e){ await check('a PDF plan opens',()=>{ throw e; }); return; }
    await check('no program piece is built from an ordinary PDF',()=>eq(r.code,0,'pieces of program code built from the plan'));
    await check('the text of a PDF plan is drawn',()=>{ assert(r.pic.head>2000,'the heading has '+r.pic.head+' dark points of '+r.pic.all+': the writing is missing'); return r.pic.head+' dark points in the heading, reader '+r.ver; });
    await check('the PDF reader is 4.10.38',()=>eq(r.ver,'4.10.38','version'));
    await check('a scanned page (JPEG 2000) is drawn',async()=>{ const s=await drawPdf(p,SCAN); assert(s.pic.all>50000,'dark points '+s.pic.all); eq(s.code,0,'program pieces'); return s.pic.all+' dark points'; });
    await check('no page errors',()=>eq(h.errs,[],'page errors')); });
  // where 4.10.38 does not come: the old reader with the option off
  const old=(name,o)=>run(name,o,async h=>check(name,async()=>{ const r=await drawPdf(h.p,plan); eq(r.ver,'3.11.174','reader'); eq(r.code,0,'program pieces'); assert(r.pic.head>2000,'the heading is missing: '+r.pic.head); assert(!await h.p.evaluate(()=>window.__altered),'a changed library ran');
    const s=await drawPdf(h.p,SCAN); assert(s.pic.all>50000,'scan: dark points '+s.pic.all); }));
  await old('fallback: the new reader cannot be fetched',{route:refuse('pdfW','pdf')});
  await old('fallback: only one of its two files comes',{route:refuse('pdf')});
  await old('fallback: a changed file is refused by its mark',{route:altered('pdfW')});
  await old('fallback: a phone without module scripts',{init:()=>{ delete HTMLScriptElement.prototype.noModule; }});
  await old('fallback: the page may not start WebAssembly',{init:()=>{ WebAssembly.Module=function(){ throw new WebAssembly.CompileError('refused'); }; }});
  await run('no reader at all',{route:refuse('pdfW','pdf','pdfOldW','pdfOld')},async h=>check('no reader at all: a clear message, and the next try works',async()=>{ await drawPdf(h.p,plan).then(()=>{ throw new Error('it opened'); },e=>assert(/Couldn't open this PDF/.test(e.message),'message: '+e.message));
    await h.closeModals(); await h.p.locator('.modal [data-ok]').click({timeout:1500}).catch(()=>{}); await h.p.unroute(/^https?:\/\/(?!127\.0\.0\.1)/); await h.p.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>{ if(!lib(r)) r.abort(); }); eq((await drawPdf(h.p,plan)).ver,'4.10.38','second try'); }));
  await run('changed Excel library',{route:altered('xlsx','xlsxOld')},async h=>check('a changed Excel library does not run',async()=>assert(!await h.p.evaluate(()=>window.__altered),'it ran')));
}
async function web(plan){ const w=await open(WEB,{init:EYE}), p=w.p; try{
  const step=async(name,fn)=>{ const n=(await w.refused()).length; await check('online: '+name,async()=>{ const r=await fn(); const l=(await w.refused()).slice(n); assert(!l.length,'the rule blocked '+l.join(' | ')); return r; }); };
  const close=async()=>{ for(let i=0;i<4&&await p.locator('.modal').count();i++){ await p.locator('.modal [data-x], .modal [data-ok]').first().click(); await p.waitForTimeout(200); } };
  const acc=async()=>{ await p.waitForSelector('#accMenu',{state:'detached'}); await p.click('[data-act=account]'); };   // a menu that is still closing would only take the click
  await check('online: the page has the rule, with no way in for foreign code',async()=>{ const html=await (await fetch(WEB)).text(), m=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/); assert(m,'no content rule in the page');
    assert(!/unsafe-eval/.test(m[1].replace("'wasm-unsafe-eval'",'')),'unsafe-eval'); assert(!/script-src[^;]*'unsafe-inline'/.test(m[1]),'unsafe-inline for scripts'); assert(m.index<html.search(/<(script|link|style|img)\b/),'something loads before the rule'); assert(html.search(/<meta charset/)<1024&&html.search(/<meta charset/)<m.index,'the letters of the page are declared too late'); });
  await step('sign in, open a project',async()=>{ await w.signIn(); await w.openProject(); });
  await step('Excel library 0.20.3',async()=>eq(await p.evaluate(()=>XLSX.version),'0.20.3','XLSX.version'));
  await step('a PDF plan',async()=>{ await w.tab('building'); await p.locator('.tr[data-type=floor]').first().click(); await p.waitForSelector(INPUT,{state:'attached'}); const r=await drawPdf(p,plan); eq(r.code,0,'pieces of program code'); eq(r.ver,'4.10.38','reader'); assert(r.pic.head>2000,'the heading is missing: '+r.pic.head); return r.pic.all+' dark points'; });
  await step('a scanned PDF (JPEG 2000)',async()=>{ const r=await drawPdf(p,SCAN); assert(r.pic.all>50000,'the picture is empty: '+r.pic.all+' dark points'); return r.pic.all+' dark points'; });
  await step('a plan picture',async()=>{ await p.setInputFiles(INPUT,path.join(SP,'boq/tests/fixtures/a.jpg')); await p.waitForTimeout(800); assert(await p.locator('#tracerHost canvas').count(),'no picture'); });
  await step('import from Revit, read in the background',async()=>{ await p.evaluate(()=>{ const W=window.Worker; window.__wk=0; window.Worker=function(u){ const x=new W(u); x.addEventListener('message',()=>window.__wk++); return x; }; });
    await p.click('.tr[data-type=project]'); await p.click('[data-act=ifcImport]'); await p.setInputFiles('.modal input[type=file]',path.join(SP,'boq/tests/fixtures/mini.ifc')); await p.waitForSelector('.modal .ifc-preview',{timeout:20000});
    assert(await p.evaluate(()=>window.__wk)>0,'the reader did not run in the background'); await p.click('.modal [data-ok]'); await p.waitForFunction(()=>[...document.querySelectorAll('.tr[data-type=floor]')].some(x=>/Ground(?! Floor)/.test(x.textContent)),null,{timeout:20000}); await w.idle(); });
  await step('the 3D view',async()=>{ await p.locator('.tr[data-type=floor]').filter({hasNotText:'Ground Floor'}).first().click(); await p.click('[data-act=plOpen]'); await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); });
  let xls; await step('Excel out',async()=>{ await w.tab('boq'); xls=await w.save(()=>p.locator('[data-act=export]').first().click()); assert(/\.xlsx$/.test(xls.name)&&xls.buf.slice(0,2).toString()==='PK','file '+xls.name); return xls.name; });
  await step('Excel in',async()=>{ await p.setInputFiles('input[data-chg=xlsImport]',{name:'bill.xlsx',mimeType:'application/octet-stream',buffer:xls.buf}); await p.waitForSelector('.modal',{timeout:15000}); const t=await p.textContent('.modal'); assert(!/Couldn't read/.test(t),t.slice(0,120)); await close(); });
  await step('tender document',async()=>{ const f=await w.save(async()=>{ await p.locator('[data-act=tender]').first().click(); await p.locator('.modal [data-ok]').click({timeout:3000}).catch(()=>{}); }); assert(/<html/i.test(f.buf.toString()),'file '+f.name); return f.name; });
  await step('WhatsApp text',async()=>{ await p.locator('[data-act=waBoq]').first().click(); await p.waitForSelector('#waText'); await close(); });
  await step('price request to a supplier',async()=>{ await w.tab('purchase'); await p.locator('[data-act=rfq]').first().click(); await p.waitForSelector('.modal'); if(!await p.locator('#rfqDl').count()){ await p.click('.modal [data-ok]'); await p.waitForSelector('#rfqDl',{timeout:5000}); } const f=await w.save(()=>p.click('#rfqDl')); await close(); return f.name; });
  await step('backup file',async()=>{ await close(); await acc(); const f=await w.save(()=>p.locator('#accMenu [data-am=backup],#accMenu [data-am2=backup]').first().click()); assert(JSON.parse(f.buf.toString()),'backup'); await p.keyboard.press('Escape'); return f.name; });
  await step('company logo, "Report a problem" (a message for WhatsApp, nothing is stored) and a stored photo',async()=>{ await acc(); await p.locator('#accMenu [data-am=brand],#accMenu [data-am2=brand]').first().click(); await p.setInputFiles('#lhFile',path.join(SP,'boq/tests/fixtures/a.jpg')); await p.waitForFunction(()=>{ const i=document.querySelector('#lhLogo img'); return i&&i.complete&&i.naturalWidth>0; },null,{timeout:10000}); await close();
    await acc(); await p.locator('#accMenu [data-am=report],#accMenu [data-am2=report]').first().click(); await p.locator('.modal textarea').first().fill('The rule test'); await p.locator('.modal [data-ok]').click(); await p.waitForFunction(()=>[...document.querySelectorAll('.modal textarea')].some(x=>/B\.A\.B\.Y BOQ v[\s\S]*The rule test/.test(x.value)),null,{timeout:10000}); assert(!w.srv.files.length,'a report stores nothing'); await close();
    // the stored photo is shown from the project address
    assert(await p.evaluate(u=>new Promise(r=>{ const i=new Image(); i.onload=()=>r(true); i.onerror=()=>r(false); i.src=u; document.body.append(i); }),'https://ypsxbtwmnovpvrgfwmkm.supabase.co/storage/v1/object/sign/uploads/a/b.jpg?token=t'),'a stored photo is not shown'); });
  await step('every other tab, dark look, four languages',async()=>{ for(const t of await p.locator('.tab').evaluateAll(L=>L.map(x=>x.dataset.tab))) await w.tab(t); await p.click('[data-theme-v=dark]'); await p.click('[data-theme-v=light]').catch(()=>{});
    for(const l of ['ar','ckb','tr','en']){ await p.selectOption('#langSel',l); await p.waitForTimeout(700); await w.idle(); } });
  await step('print',async()=>{ const f=await p.pdf({format:'A4'}); assert(f.length>5000,'empty print'); });
  // the Android program hands files over by reading them again inside the page (wrappers/android/.../inject.js)
  await step('saving a file in the Android program',async()=>{ await p.evaluate(()=>{ window.__sv=[]; window.BabyAndroid={save:(n,t,b)=>window.__sv.push([n,b.length]),failed:e=>window.__sv.push(['failed '+e,0]),print(){}}; }); await p.evaluate(fs.readFileSync(path.join(SP,'wrappers/android/app/src/main/assets/inject.js'),'utf8'));
    await w.tab('boq'); await p.locator('[data-act=export]').first().click(); await p.waitForFunction(()=>window.__sv.length,null,{timeout:10000}); const s=await p.evaluate(()=>window.__sv[0]); assert(/\.xlsx$/.test(s[0])&&s[1]>1000,'handed over: '+s.join(' ')); });
  await check('online: no page errors',()=>eq(w.errs,[],'page errors'));
  // from here on things that must be refused
  const later=f=>p.evaluate('new Promise(function(r){ setTimeout(function(){ ('+f+')(r); },20); })');
  await check('online: new Function is refused',async()=>eq(await later("function(r){ try{ r('ran '+(new Function('return 1'))()); }catch(e){ r(e.name); } }"),'EvalError','new Function'));
  await check('online: a script that is not ours does not run',async()=>{ eq(await later("function(r){ window.__mark=0; var s=document.createElement('script'); s.textContent='window.__mark=1'; document.head.append(s); var d=document.createElement('div'); d.innerHTML=\"<img src=x onerror='window.__mark=2'>\"; document.body.append(d); setTimeout(function(){ r(window.__mark); },400); }"),0,'the mark a foreign script leaves');
    const a=w.asked.length; await later("function(r){ var s=document.createElement('script'); s.src='https://cdn.jsdelivr.net/npm/left-pad@1.3.0/index.js'; s.onload=s.onerror=function(){ r(1); }; document.head.append(s); }"); eq(w.asked.slice(a),[],'asked for'); });
  await check('online: a call to a foreign address is refused',async()=>{ const a=w.asked.length; await later("function(r){ fetch('https://example.com/').then(function(){ r(1); },function(){ r(0); }); }"); await later("function(r){ var i=new Image(); i.onload=i.onerror=function(){ r(1); }; i.src='https://example.com/x.png'; }"); eq(w.asked.slice(a),[],'asked for'); });
 }catch(e){ await check('online: the walk',()=>{ throw e; }); } finally{ await w.b.close(); }
  const f=await open(WEB,{init:EYE,route:refuse('pdfW','pdf')}); try{ await check('online: the fallback reader is allowed by the rule',async()=>{ await f.signIn(); await f.openProject(); await f.tab('building'); await f.p.locator('.tr[data-type=floor]').first().click(); const r=await drawPdf(f.p,plan); eq(r.ver,'3.11.174','reader'); eq(r.code,0,'program pieces'); assert((await drawPdf(f.p,SCAN)).pic.all>50000,'scan'); eq(await f.p.evaluate(()=>window.__blocked),[],'blocked'); }); }finally{ await f.b.close(); }
}
(async()=>{ const plan=await planPdf(); if(ONLY!=='web') await full(plan); if(ONLY!=='full') await web(plan); console.log(bad?'FAIL n1_pdf: '+bad+' failed':'PASS n1_pdf'); process.exit(bad?1:0); })().catch(e=>{ console.log('FAIL n1_pdf: '+e.stack); process.exit(1); });
