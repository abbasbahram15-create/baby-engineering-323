const {chromium}=require('playwright'); const fs=require('fs');
let mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
mock=eval(mock).replace("name==='downloads'?","name==='assets'?{upload:async b=>({id:'a'+Math.random().toString(36).slice(2,8),url:'data:image/gif;base64,R0lGODlhAQABAAAAACw=',sizeBytes:b.size})}:name==='sample'?{limits:async()=>({}),json:async()=>({score:62,summary:'Bathroom has no waterproofing.',issues:[{severity:'high',where:'Bath',problem:'No waterproofing',fix:'Add liquid waterproofing'},{severity:'low',where:'Project',problem:'No contingency',fix:'Add 5%'}]})}:name==='downloads'?");
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:/,r=>{ if(/xlsx/.test(r.request().url())) return r.fulfill({path:'xlsx.full.min.js',contentType:'text/javascript'}); r.abort(); });
 await p.addInitScript(mock); await p.addInitScript(()=>{ try{localStorage.setItem('bios_lang','ar')}catch(e){} }); await p.goto('file://'+process.cwd()+'/page.html'); await p.waitForTimeout(800);
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await p.click('[data-act=newProject]'); await p.fill('.modal [data-f="0"]','Calc'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Bath'); await p.fill('.modal [data-f="2"]','2'); await p.fill('.modal [data-f="3"]','2'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 const left=async(l)=>{ const x=await p.evaluate(()=>{ const out=new Set(); const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(n.parentNode.closest('.notr,script,style,#langSel,.ctip')) continue; const t=n.nodeValue.trim(); if(/[A-Za-z]{3}/.test(t) && !/BIOS|PVC|LED|IQD|USD|WPC|MDF|SPC|AAC|SBS|EPS|XPS|Claude|Google|Calc|Bath|bawar|Bawar|PRJ|APT|English|Tender v|IPC|VO |Apartment|PPR|VRF|IPE|HEB|SHS|EPDM|PIR|Low-E|LS/.test(t)) out.add(t);} return [...out]; }); console.log(l, x.slice(0,20)); };
 for(const name of ['Bill','Schedule','Progress','Site diary','Purchase']){ const tabs={Bill:1,Purchase:2,Schedule:4,Progress:5,'Site diary':6}; await p.click('.tab >> nth='+tabs[name]); await p.waitForTimeout(500);
   if(name==='Progress'){ await p.click('[data-act=newCert]').catch(()=>{}); await p.waitForTimeout(300); }
   if(name==='Bill'){ await p.click('[data-act=aiCheck]'); await p.waitForTimeout(400); }
   await left(name+':'); }
 await p.screenshot({path:'s10_ar_sched.png'}); await p.click('[data-act=siteMode]'); await p.waitForTimeout(300); await left('sitemode:');
 await p.click('[data-act=siteModeOff]'); await p.click('[data-act=home]'); await p.click('[data-act=admin]'); await p.waitForTimeout(700); await left('admin:');
 console.log('errors',errs); await b.close(); })();
