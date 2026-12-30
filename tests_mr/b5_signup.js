// B.A.B.Y BOQ, acceptance H: a new person signs up and makes a first project (first run), in English and Arabic.
const {start,assert,eq}=require('./mr_lib.js');
(async()=>{ for(const lang of (process.env.LANGS||'en,ar').split(',')){ const h=await start(); const p=h.p; try{
  await p.goto(require('./mr_lib.js').URL); await p.evaluate(l=>{ localStorage.clear(); localStorage.setItem('bios_lang',l); localStorage.setItem('__uid','u_newperson'); },lang);
  await p.goto('about:blank'); await p.goto(require('./mr_lib.js').URL); await p.waitForTimeout(2000);
  assert(await p.locator('#suForm').count(),'sign-up form first');
  await p.fill('#suName','Nabaz Omer'); await p.fill('#suUser','nabaz.qs'); await p.fill('#suAge','29'); await p.check('#suTerms'); await p.click('#suForm button[type=submit]');
  await p.waitForTimeout(2200); await h.idle();
  eq(await p.locator('#suForm').count(),0,'signed up'); const home=await h.text();
  assert(await p.locator('#main [data-act=newProject]').count(),'first run: a button to create the first project');
  eq(await p.locator('.modal').count(),0,'no window opens by itself');
  await p.locator('#main [data-act=newProject]').first().click(); await p.waitForTimeout(600);
  assert(await p.locator('.modal').count(),'New project window'); await p.fill('.modal #npName','First estimate');
  await p.click('.modal [data-ok]'); await p.waitForTimeout(2500); await h.idle();
  const tabs=await p.locator('.tabs .tab').evaluateAll(a=>a.map(b=>b.dataset.tab)); eq(tabs,['building','boq','purchase','versions','rates'],'the new project opens with the BOQ tabs');
  const db=await h.store(); assert(Object.keys(db).some(k=>/^u\/u_newperson\/p\/[^/]+$/.test(k)&&db[k].name==='First estimate'),'project saved in the person\'s own space');
  assert(db['u/u_newperson']&&db['u/u_newperson'].username==='nabaz.qs','account saved');
  await h.done('b5_signup '+lang);
}catch(e){ console.log('FAIL b5_signup '+lang+': '+e.message.split('\n')[0]); await h.b.close(); process.exit(1); } } })();
