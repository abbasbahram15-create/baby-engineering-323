// Task 9: every new screen and window in Arabic, Kurdish, Turkish and English, on a computer and a phone:
// no English left (outside names people typed), no "undefined"/NaN, nothing wider than the screen, no page errors
const {start,assert,TEAM,SITE}=require('./mr_lib.js'); const {withAlerts,PID,B,PLACE}=require('./mr_setup.js');
const LANGS=(process.env.LANGS||'ar,ckb,tr,en').split(','), SIZES=(process.env.SIZES||'desk,phone').split(',');
// v3.1 Plan & 3D: rooms of the apartment placed around a closed space (a hall can be made there), a blockwork item "from plan";
// the site app's copy gets the same positions
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', LIV='oha9fc88q9rnifnr4';
const RING={oha9fc88q9rnifnr4:[10,3,0,0],o94k4piybt88pj9pa:[10,3,0,7],ow82eghn4c43ueahb:[3,3.8,0,3.1],om26au5rrnb7csp42:[3,3.8,7,3.1],
  oez9inmvi27bqsqcg:[3,3,14,14],oppistrp8samnuq4e:[3,3,20,14],o7ij4d6csdcpbb79u:[3,3,26,14],oiz57543s4tzkzwwg:[3,3,32,14]};
const planned=db=>{ const put=(r,id)=>{ const v=RING[id]; if(v) Object.assign(r,{lengthM:v[0],widthM:v[1],floorAreaM2:v[0]*v[1],wallPerimeterM:2*(v[0]+v[1]),plan:{x:v[2],y:v[3],rot:0}}); };
  for(const id in RING){ const r=db[TEAM+'/rooms/'+id]; if(r) put(r,id); }
  db[TEAM+'/units/'+UNIT].planInst=[{x:0,y:0,rot:0},{x:40,y:0,rot:0}];
  db[TEAM+'/lineItems/oblockcrawl00001']={itemId:'m_block10',item:'Hollow concrete block wall 10 cm',unit:'m2',category:'Blockwork & Brickwork',surface:'masonry',basis:'len_h',qtyMode:'auto',quantity:0,
    unitCost:10000,labourRate:2000,cur:'IQD',labCur:'IQD',details:'',roomId:null,unitId:UNIT,floorId:null,total:0,createdAt:Date.now(),opts:{len:10,hh:'',waste:5,fromPlan:'inside'}};
  if(db[SITE+'/c0']){ const c=JSON.parse(db[SITE+'/c0'].s); c.rooms.forEach(r=>put(r,r.id)); const u=c.units.find(u=>u.id===UNIT); if(u) u.planInst=[{x:0,y:0,rot:0},{x:40,y:0,rot:0}]; db[SITE+'/c0'].s=JSON.stringify(c); } };
const scr=(p,x,y)=>p.evaluate(([x,y])=>{ const s=document.querySelector('svg.pl-svg'), m=s.getScreenCTM(), q=new DOMPoint(x,-y).matrixTransform(m); return [q.x,q.y]; },[x,y]);
// names and notes people typed in the test data stay as typed
const DATA=/B\.A\.B\.Y|Engineering|IQD|USD|PDF|Excel|WhatsApp|Claude|Google|Tile grout|White cement|Tile spacers|Erbil|Zagros|Old Grout|Ankawa|Kurdistan|Sulaimani|Delivery note|Old grout invoice|Try Erbil|Typical floor|Type A|Living room|Kawa|Dara|Hemn|Saman|Shilan|Rawa|Rebin|Ahmed|Rasul|Kareem|Jalal|Omar|Hassan|Ali|@|wa\.me|http|Block A|Residence|Karwan|Aziz|CAR-|Knauf|Kale|quarry|Local|Truck for rubble|Site office rent|bedrooms|Living|Bedroom|Kitchen|Bathroom|Corridor|Balcony|Master bedroom|Guest WC|Generator diesel|Aram|Salih|Hama|Rashid|JCB|backhoe|Hawre|Tiling Co|Revit|IFC|Ground|mini\.ifc|Performance guarantee|waterproofing to balconies|Weekly site meeting|^\d+ files$/;
(async()=>{ const issues=[]; let screens=0;
  for(const size of SIZES) for(const lang of LANGS){ const h=await start({phone:size==='phone'}); const p=h.p; const tag=lang+'/'+size;
    const scan=async where=>{ screens++; const r=await p.evaluate(([lang,src])=>{ const re=new RegExp(src); const out={bad:[],eng:[],ow:0};
        out.ow=document.documentElement.scrollWidth-document.documentElement.clientWidth;
        const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
        while((n=tw.nextNode())){ const t=n.nodeValue.trim(); const el=n.parentNode; if(!t||el.closest('script,style,.ctip,.wm,[aria-hidden=true]')) continue;
          const vis=el.getClientRects().length>0; if(!vis) continue;
          if(/\bundefined\b|\bNaN\b|\[object|Infinity/.test(t)) out.bad.push(t.slice(0,80));
          const skip=el.closest('.notr,#langSel,.brand,.foot-mark,.foot-copy,input,textarea,option')||re.test(t);
          // Arabic and Kurdish: any Latin word is suspect. Turkish is written in Latin letters: look for English words instead.
          const eng=lang==='tr'?/\b(the|and|with|your|for|from|this|that|what|Request|Requests|Invoice|Invoices|Supplier|Suppliers|Pay|Paid|Buy|Store|Arriving|Receive|Tell|Ready|Approve|Price|Owed|Unpaid|Needs|Late|Done|open|Bought|Check|Material|Materials)\b/:/[A-Za-z]{4}/;
          if(lang!=='en'&&!skip&&eng.test(t)) out.eng.push(t.slice(0,70)); }
        return out; },[lang,DATA.source]);
      if(r.ow>2) issues.push(tag+' '+where+': wider than the screen by '+r.ow+'px');
      r.bad.forEach(b=>issues.push(tag+' '+where+': bad text: '+b)); if(r.eng.length) issues.push(tag+' '+where+': English left: '+[...new Set(r.eng)].slice(0,8).join(' | ')); };
    const modal=async(where,open)=>{ await open(); await p.waitForTimeout(450); if(await p.locator('.modal').count()){ await scan(where+' (window)'); await h.closeModals(); } else issues.push(tag+' '+where+': window did not open'); };
    const sc=async v=>{ await p.click(`[data-act=scView][data-v=${v}]`); await p.waitForTimeout(700); await h.idle(); };
    try{
      await h.restore('s8',{bios_lang:lang},withAlerts);
      // buyer
      await h.as('u_buy'); await h.openProject(); await h.tab('control'); await sc('purchases'); await scan('buyer purchases');
      await modal('buyer record purchase',()=>p.click(`.mr-tb[data-id="${B}"] [data-act=mrBuyLine]`));
      await modal('buyer ask cost control',()=>p.click(`.mr-tb[data-id="${B}"] [data-act=mrAskCheck]`));
      await sc('store'); await scan('buyer store'); await modal('buyer receive',()=>p.click(`#main .mr-arr[data-id="${PID}"] [data-act=mrReceive]`));
      await h.tab('mreq'); await scan('buyer requests: needs me'); for(const f of ['late','open','done']){ await p.click(`[data-act=mrFilter][data-v=${f}]`); await p.waitForTimeout(350); await scan('buyer requests: '+f); }
      await p.click('#bellBtn'); await p.waitForTimeout(900); await scan('buyer bell'); await p.click('#bellBtn');
      // cost control
      await h.as('u_cost'); await h.openProject(); await h.tab('control'); await sc('purchases'); await scan('cost control price checks');
      // accountant
      await h.as('u_acc'); await h.openProject(); await h.tab('cash'); await p.waitForTimeout(900); await scan('accountant cash book');
      await p.click('[data-act=cashView][data-v=inv]'); await p.waitForTimeout(500); await p.click('[data-act=mrInvF][data-v=all]'); await p.waitForTimeout(300); await scan('accountant invoices');
      await modal('accountant edit invoice',()=>p.locator('#main [data-act=mrInvEdit]').first().click());
      await p.click('[data-act=cashView][data-v=owed]'); await p.waitForTimeout(500); await p.locator('#main .mr-od').first().evaluate(d=>d.open=true).catch(()=>{}); await scan('accountant unpaid invoices');
      await modal('accountant pay supplier',()=>p.locator('#main [data-act=mrPay]').first().click());
      await modal('accountant remind buyer',()=>p.locator('#main [data-act=mrRemindInv]').first().click());
      await h.tab('mreq'); await scan('accountant requests');
      // engineering manager
      await h.as('u_dara'); await h.openProject(); await h.tab('mreq'); await scan('manager requests'); await modal('manager approve',()=>p.click('[data-act=mrApproveOpen][data-grp="gD"]'));
      await h.tab('team'); await scan('manager team (phone card)');
      // project manager: switches, daily summary
      await h.as('u_owner'); await modal('owner daily summary',async()=>{ await p.click('[data-act=dailySum]'); await p.waitForTimeout(2000); });
      await h.openProject(); await h.tab('team'); await scan('owner team (switches)');
      // engineer (site app)
      await h.as('u_eng'); await h.openProject(); await h.wkTab('tasks'); await scan('engineer tasks'); await modal('engineer start work',()=>p.locator('#main [data-act=mrStartWork]').first().click());
      await h.wkTab('mreq'); await scan('engineer requests'); await modal('engineer request form',async()=>{ await p.click('#main [data-act=mrNew]'); await p.waitForTimeout(400); await p.selectOption('.modal #mrPlace',PLACE); await p.waitForTimeout(200); await p.selectOption('.modal #mrTrade','Floor Tiling'); });
      // storekeeper (site app)
      await h.as('u_sk'); await h.openProject(); await h.wkTab('store'); await scan('storekeeper store'); await modal('storekeeper receive',()=>p.click(`#main .mr-arr[data-id="${PID}"] [data-act=mrReceive]`));
      await h.wkTab('mreq'); await scan('storekeeper requests');
      await modal('storekeeper tell the engineer',()=>p.locator('#main [data-act=mrTell]').first().click());
      // v3.2 walls (office): the apartment plan, Edit (turns it into walls), a wall selected, each tool's help, the 3D view, the floor,
      // and the Import from Revit (IFC) window with a file read and previewed
      await h.restore('s8',{bios_lang:lang},planned); await h.as('u_owner'); await h.openProject(); await h.tab('building');
      await p.click(`.tr[data-type=unit][data-id="${UNIT}"]`); await p.waitForTimeout(500); await h.idle(); await scan('apartment bill (blockwork from plan)');
      await modal('blockwork item window',()=>p.locator('[data-act=editItem][data-id=oblockcrawl00001]').first().click());
      await p.click('[data-act=plOpen]'); await p.waitForTimeout(700); await scan('apartment plan');
      await p.click('[data-act=plEdit]'); await p.waitForTimeout(1800); await h.idle(); await scan('plan edit (walls)');
      for(let i=0;i<8&&!(await p.locator('[data-act=wlThk]:not([disabled])').count());i++){ await p.locator('svg.pl-svg .wl-wall').nth(i).click({force:true}); await p.waitForTimeout(400); }   // a wall, not a door in it
      await scan('plan edit: a wall selected');
      await modal('wall thickness',()=>p.click('[data-act=wlThk]'));
      for(const t of ['wall','split','room','dim','door','window']){ if(await p.locator(`[data-act=wlTool][data-v=${t}]`).count()){ await p.click(`[data-act=wlTool][data-v=${t}]`); await p.waitForTimeout(300); await scan('plan edit: '+t+' tool'); } }
      await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
      await p.click('[data-act=plEdit]'); await p.waitForTimeout(300);
      await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await p.waitForTimeout(300); await scan('3D view');
      await p.click('[data-act=pl3dAll][data-v=all]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await scan('3D view: whole building');
      await p.click(`.tr[data-type=floor][data-id="${FLOOR}"]`); await p.waitForTimeout(500); await p.click('[data-act=plTab][data-v=plan]'); await p.waitForTimeout(500); await scan('floor plan');
      await p.click('[data-act=plClose]').catch(()=>{}); await p.waitForTimeout(300); await p.click('.tr[data-type=project]'); await p.waitForTimeout(400); await scan('building (Import from Revit button)');
      await p.click('[data-act=ifcImport]'); await p.waitForTimeout(400); await scan('import from Revit window');
      await p.setInputFiles('.modal input[type=file]',require('path').join(__dirname,'../boq/tests/fixtures/mini.ifc')); await p.waitForSelector('.modal .ifc-preview',{timeout:20000});
      await p.click('.modal .ifc-rooms summary'); await p.waitForTimeout(200); await scan('import from Revit: preview'); await p.click('.modal [data-x]'); await p.waitForTimeout(300);
      // site app (engineer): Plan & 3D tab
      await h.as('u_eng'); await h.openProject(); await h.wkTab('plan3d'); await p.waitForTimeout(500); await scan('site app plan');
      await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}); await scan('site app 3D');
      if(h.errs.length) issues.push(tag+': page errors: '+h.errs.join(' | '));
    }catch(e){ issues.push(tag+': crawl stopped: '+e.message.split('\n')[0]); }
    await h.b.close(); }
  console.log('screens',screens); issues.forEach(x=>console.log('ISSUE '+x));
  if(issues.length){ console.log('FAIL t8_crawl: '+issues.length+' issues'); process.exit(1); } console.log('PASS t8_crawl');
})();
