const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test5.js','utf8').match(/const mock=([\s\S]*?);\n\(async/)[1];
(async()=>{ const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:/,r=>r.abort()); await p.addInitScript(eval(mock)); await p.addInitScript(()=>{ try{localStorage.setItem('bios_lang','ar')}catch(e){} });
 await p.goto('file://'+process.cwd()+'/page.html'); await p.waitForTimeout(800);
 const left=async(lbl)=>{ const l=await p.evaluate(()=>{ const out=new Set(); const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ if(n.parentNode.closest('.notr,script,style,select#langSel')) continue; const t=n.nodeValue.trim(); if(/[A-Za-z]{3}/.test(t) && !/BIOS|PVC|LED|IQD|USD|WPC|MDF|SPC|AAC|SBS|EPS|XPS|Claude|Google|Calc|Store|Bawar|bawar|PRJ|APT|English|Tender v|IPC/.test(t)) out.add(t);} return [...out]; }); console.log(lbl, l.slice(0,25)); };
 await left('signup:'); await p.screenshot({path:'s7_signup_ar.png'});
 await p.fill('#suName','Bawar Ahmed'); await p.fill('#suUser','bawar.eng'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('button[type=submit]'); await p.waitForTimeout(1000);
 await left('dashboard:');
 await p.click('[data-act=newProject]'); await p.fill('.modal [data-f="0"]','Calc'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('[data-act=addRoom]'); await p.fill('.modal [data-f="0"]','Store'); await p.fill('.modal [data-f="2"]','5'); await p.fill('.modal [data-f="3"]','2'); await p.click('.modal [data-ok]'); await p.waitForTimeout(700);
 for(const t of [1,2,3,4,5]){ await p.click('.tab >> nth='+t); await p.waitForTimeout(500); if(t===3){ await p.click('[data-act=saveVersion]'); await p.click('.modal [data-ok]'); await p.waitForTimeout(300);} if(t===4){ await p.click('[data-act=newCert]'); await p.waitForTimeout(300);} await left('tab '+t+':'); }
 await p.screenshot({path:'s7_site_ar.png'});
 console.log('errors',errs); await b.close(); })();
