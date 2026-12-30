// B.A.B.Y BOQ, acceptance C: the app's name, the version of the build, only the parts under "Stays", one person (no people / roles /
// permissions screens), no "What's new". Run against the BOQ page: MR_URL=http://127.0.0.1:8767/page_boq.html
const {start,assert,eq,SP}=require('./mr_lib.js');
const V=(n=>{ const s=n.toFixed(1); return s[0]+'.'+s[1]+(s[3]==='0'?'':'.'+s[3]); })(+/const APP_VER=([\d.]+)/.exec(require('fs').readFileSync(SP+'/boq/features20.js','utf8'))[1]), VR=V.replace(/\./g,'\\.');   // 32.2 -> 3.2.2
(async()=>{ const h=await start(); const p=h.p; try{
  await h.restore('s8'); await p.evaluate(()=>localStorage.removeItem('babyVerSeen'));   // a first visit: the full app would open "What's new"
  await h.as('u_owner'); await p.waitForTimeout(2200);
  eq(await p.title(),'B.A.B.Y BOQ','window title');
  eq((await p.locator('header .brand').textContent()).trim(),'B.A.B.Y BOQ','name in the top bar');
  eq((await p.locator('footer .foot-mark').textContent()).trim(),'B.A.B.Y BOQ','name in the footer');
  eq(await p.locator('.modal').count(),0,'no window opens by itself (no What\'s new)');
  const foot=(await p.locator('footer .foot-ver').textContent()).trim();
  assert(new RegExp('^v'+VR+'\\b').test(foot),'footer shows v'+V+': '+foot); assert(!/What/.test(foot),'footer has no What\'s new: '+foot);
  eq(await p.locator('[data-act=whatsNew],[data-am2=new]').count(),0,'no What\'s new button');
  // dashboard: no company dashboard, daily summary or site cards
  for(const a of ['dailySum','coAllOn','siteMode','setupTeam']) eq(await p.locator(`[data-act=${a}]`).count(),0,'no '+a+' on the dashboard');
  await p.click('[data-act=account]'); await p.waitForTimeout(400);
  const am=(await p.locator('#accMenu .am-ver').textContent()).trim();
  assert(new RegExp('^B\\.A\\.B\\.Y BOQ · Version '+VR+'$').test(am),'account menu shows the name and version: '+am);
  eq(await p.locator('#accMenu [data-am2=new]').count(),0,'account menu: no What\'s new');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await h.openProject();
  const tabs=await p.locator('.tabs .tab').evaluateAll(a=>a.map(b=>b.dataset.tab));
  eq(tabs,['building','boq','purchase','versions','rates'],'project tabs = Building & rooms, Bill, Purchase list, Versions, Rate library');
  for(const a of ['siteMode','setupTeam','dailySum','teamView','personAdd','scView','cashView','mrNew','addDelivery','newCert'])
    eq(await p.locator(`[data-act=${a}]`).count(),0,'no '+a+' button in the project');
  eq(await p.locator('.team-note').count(),0,'no team note');
  // no Share button: its links would carry the full app's address (the BOQ app's own address is not decided yet)
  eq(await p.locator('[data-act=share]').count(),0,'no Share button');
  await h.done('b3_shape');
}catch(e){ console.log('FAIL b3_shape: '+e.message.split('\n')[0]); await h.b.close(); process.exit(1); } })();
