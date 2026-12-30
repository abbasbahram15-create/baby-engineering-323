// Final review fixes: links to invoices and quote photos only ever open web addresses (a site user writes the drop-box)
const {start,assert,eq,SITE}=require('./mr_lib.js'); const {withIncoming,PID,PROJ,K,B}=require('./mr_setup.js');
const BAD='javascript:alert(document.domain)';
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8',null,db=>{ withIncoming(db); const now=Date.now();
    db[SITE+'/iv/odropbad000000001']={name:'Delivery.pdf',url:BAD,assetId:'x',pages:1,size:10,by:'rebin.store',at:now,inId:PID,pid:PID,sup:'Erbil Tiles Co',mat:'Tile grout',k:K,date:'2026-11-30'};
    db[PROJ+'/pchecks/ochkbad0000000001']={k:K,mat:'Tile grout (5 kg bag)',unit:'bag',qty:4,reqIds:[B],quotes:[{sup:'X',price:5000,cur:'IQD'}],photo:{id:'p',url:BAD},note:'',status:'waiting',by:'saman.buy',at:now}; });
  await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(800); await p.click('[data-act=cashView][data-v=inv]'); await p.waitForTimeout(500); await p.click('[data-act=mrInvF][data-v=all]'); await p.waitForTimeout(300);
  const stored=(await h.store())[PROJ+'/invoices/odropbad000000001']; assert(stored,'the drop was collected'); assert(!/^\s*javascript:/i.test(stored.url||''),'no script address stored: '+stored.url);
  const hrefs=await p.locator('#main a').evaluateAll(as=>as.map(a=>a.getAttribute('href')||''));
  assert(!hrefs.some(x=>/^\s*javascript:/i.test(x)),'no script link on the Invoices screen: '+hrefs.filter(x=>/script/i.test(x)).join(' '));
  await h.as('u_buy'); await h.openProject(); await h.tab('control'); await p.click('[data-act=scView][data-v=purchases]'); await p.waitForTimeout(900);
  const h2=await p.locator('#main a').evaluateAll(as=>as.map(a=>a.getAttribute('href')||''));
  assert(!h2.some(x=>/^\s*javascript:/i.test(x)),'no script link for the quote photo');
  await h.tab('docs'); await p.click('[data-act=docFolder][data-v=Invoices]'); await p.waitForTimeout(400);
  const h3=await p.locator('#main a').evaluateAll(as=>as.map(a=>a.getAttribute('href')||'')); assert(!h3.some(x=>/^\s*javascript:/i.test(x)),'no script link in Documents → Invoices');
  await h.done('t9_review');
}catch(e){ console.log('FAIL t9_review: '+e.message); await h.b.close(); process.exit(1); } })();
