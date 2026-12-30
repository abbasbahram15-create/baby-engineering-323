const {chromium}=require('playwright'); const fs=require('fs');
const mock=fs.readFileSync('test.js','utf8').match(/const mock=`([\s\S]*?)`;/)[1]
 .replace("window.claude={use:async name=>name==='db'?db:", "window.claude={use:async name=>name==='user'?{can:async()=>true,canEdit:async()=>true,isOwner:async()=>true,id:async()=>'u1'}:name==='downloads'?{save:async x=>{window.__saved=x.filename}}:name==='db'?db:");
(async()=>{
 const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1300,height:900}});
 const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 await p.route(/^https?:/,r=>{ const u=r.request().url(); if(/xlsx/.test(u)) return r.fulfill({body:'window.XLSX={utils:{book_new:()=>({}),aoa_to_sheet:a=>{window.__sheets=(window.__sheets||[]);window.__sheets.push(a);return {}},book_append_sheet:()=>{}},write:()=>new Uint8Array(4)}',contentType:'text/javascript'}); r.abort(); });
 await p.addInitScript(mock); await p.goto('file://'+process.cwd()+'/page.html'); await p.waitForTimeout(700);
 await p.click('text=Create your first project'); await p.fill('.modal [data-f="0"]','Bios Tower'); await p.click('.modal [data-ok]'); await p.waitForTimeout(600);
 await p.click('text=+ Room by dimensions'); await p.fill('.modal [data-f="0"]','Bedroom'); await p.fill('.modal [data-f="2"]','4'); await p.fill('.modal [data-f="3"]','3'); await p.click('.modal [data-ok]'); await p.waitForTimeout(800);
 await p.selectOption('#langSel','ar'); await p.waitForTimeout(400);
 console.log('dir', await p.getAttribute('html','dir'));
 await p.screenshot({path:'s4_ar.png'});
 // english leftovers on screen
 const left=await p.evaluate(()=>{ const out=new Set(); const w=document.createTreeWalker(document.getElementById('main'),NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const t=n.nodeValue.trim(); if(/[A-Za-z]{3}/.test(t) && !/BIOS|PVC|LED|IQD|USD|WPC|MDF|SPC|AAC|SBS|EPS|XPS|Bios Tower|Apartment|Ground|Bedroom/.test(t)) out.add(t);} return [...out].slice(0,40); });
 console.log('untranslated:', left);
 await p.click('[data-act=addMaterial]'); await p.waitForTimeout(300);
 await p.screenshot({path:'s4_ar_modal.png'});
 await p.click('.modal [data-x]');
 await p.selectOption('#langSel','ckb'); await p.waitForTimeout(400);
 await p.click('.tab >> nth=1'); await p.waitForTimeout(300);
 await p.screenshot({path:'s4_ckb_bill.png'});
 await p.click('[data-act=export]'); await p.waitForTimeout(300);
 const sh=await p.evaluate(()=>window.__sheets[1].slice(4,8)); console.log('bill sheet rows:', JSON.stringify(sh).slice(0,600));
 await p.selectOption('#langSel','en'); await p.waitForTimeout(300); console.log('back to en tab:', await p.textContent('.tab.on'), await p.getAttribute('html','dir'));
 console.log('errors',errs); await b.close();
})();
