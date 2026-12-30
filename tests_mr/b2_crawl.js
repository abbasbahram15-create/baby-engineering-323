// B.A.B.Y BOQ, acceptance E: nothing in the BOQ app leads to a missing part.
// 1. static: every button (data-act) and field (data-chg) written anywhere in the built file has a handler.
// 2. walk: every screen, window and menu as the signed-in user (the owner, who also has the admin panel), in en, ar, ckb, tr,
//    on a computer and a phone. Every window-opening button found on a screen is pressed; its window or menu is checked.
//    Fails on: a page error, a button that does nothing, a button of a hidden part, English left in ar/ckb/tr,
//    "undefined"/NaN, a page wider than the screen.
// Run: MR_URL=http://127.0.0.1:8767/page_boq.html node tests_mr/b2_crawl.js   (BOQ_FILE: the built file for the static part)
const {start,assert}=require('./mr_lib.js'); const path=require('path');
const {check}=require(path.join(__dirname,'../boq/edition/acts.js'));
const LANGS=(process.env.LANGS||'en,ar,ckb,tr').split(','), SIZES=(process.env.SIZES||'desk,phone').split(',');
const BOQ_FILE=process.env.BOQ_FILE||path.join(__dirname,'../boq/baby-boq.html');
// buttons of the hidden parts: none may be on any screen
const HIDDEN=/^(siteMode|siteModeOff|smRoom|setupTeam|scView|startSite|teamView|person\w*|ot\w+|dailySum|coAll\w*|cashView|addReceipt|addExpense|pay\w+|doc\w+|mr[A-Z]\w*|st(Req|In|Out|Adj|Cancel|Refresh)|addQuote|useQuote|newCert|certSel|issueCert|newVO|editVO|newDiary|editDiary|addDelivery|qcNew|dfNew|sfCheck|sfInc|rfi\w+|subNew|meet\w+|guar\w+|client\w*|wkTab|wkReport|importSheet|whatsNew)$/;
// buttons that open a window, a menu, a panel or another screen without changing data; pressed on every screen where found
const OPENERS=/^(newProject|templates|terms|reportProblem|myReports|calc|convert|alerts|share|curConvert|addFloor|addUnit|addRoom|ifcImport|saveTplProj|addGeneral|addItem|editItem|editRoom|bulkMaterial|rebar|plumb|elec|adjustRates|waBoq|rfq|saveVersion|libFill|fxUpdate|admin|adminUser|custMat|tplUnit|addOpening)$/;
// names and notes people typed in the test data stay as typed (as in t8_crawl)
const DATA=/B\.A\.B\.Y|Engineering|BOQ|IQD|USD|PDF|Excel|WhatsApp|Claude|Google|Revit|IFC|DXF|DWG|CAD|AI\b|Tile grout|White cement|Tile spacers|Erbil|Zagros|Old Grout|Ankawa|Kurdistan|Sulaimani|Typical floor|Type A|Living room|Kawa|Dara|Hemn|Saman|Shilan|Rawa|Rebin|Ahmed|Rasul|Kareem|Jala|Karwan|Aziz|Block|kawa\.pm|@|uPVC|EPDM|ETICS|claude\.ai|bedrooms$|^(Master bedroom|Bedroom \d|Bathroom|Guest WC|Corridor|Balcony|Kitchen|Kitchenette|Lobby|Tender – first issue)$|dashboard|Ali Mahmood|^Insurance \(contractor|^Performance guarantee LG|^VO \d · |^MTG-\d+ |^\d+ files$/;
(async()=>{ const issues=[]; let screens=0, pressed=0;
  const st=check(BOQ_FILE); if(st.dead.length) issues.push('static: buttons/fields without a handler: '+st.dead.join(' '));
  for(const a of st.handlers.ACT) if(HIDDEN.test(a)) issues.push('static: handler of a hidden part in the BOQ file: ACT.'+a);
  console.log('static: '+st.nAct+' buttons, '+st.nChg+' fields checked');
  for(const size of SIZES) for(const lang of LANGS){ const h=await start({phone:size==='phone'}); const p=h.p; const tag=lang+'/'+size;
    const scan=async where=>{ screens++; const r=await p.evaluate(([lang,src,hid])=>{ const re=new RegExp(src), hre=new RegExp(hid); const out={bad:[],eng:[],ow:0,hid:[]};
        out.ow=document.documentElement.scrollWidth-document.documentElement.clientWidth;
        document.querySelectorAll('[data-act]').forEach(e=>{ if(hre.test(e.dataset.act)) out.hid.push(e.dataset.act); });
        const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n;
        while((n=tw.nextNode())){ const t=n.nodeValue.trim(); const el=n.parentNode; if(!t||el.closest('script,style,.ctip,.wm,[aria-hidden=true]')) continue;
          if(!el.getClientRects().length) continue;
          if(/\bundefined\b|\bNaN\b|\[object|Infinity/.test(t)) out.bad.push(t.slice(0,80));
          const skip=el.closest('.notr,#langSel,.brand,.foot-mark,.foot-copy,input,textarea,option,.calc-disp,code,kbd')||re.test(t);
          const eng=lang==='tr'?/\b(the|and|with|your|for|from|this|that|what|Price|Prices|Bill|Rate|Rates|Room|Rooms|Floor|Floors|Material|Materials|Save|Cancel|Close|Delete|Add|Edit|New|Project|Projects|Version|Versions|Total|Quantity|Unit|Labour|Waste)\b/:/[A-Za-z]{4}/;
          if(lang!=='en'&&!skip&&eng.test(t)) out.eng.push(t.slice(0,70)); }
        return out; },[lang,DATA.source,HIDDEN.source]);
      if(r.ow>2) issues.push(tag+' '+where+': wider than the screen by '+r.ow+'px');
      if(r.hid.length) issues.push(tag+' '+where+': button of a hidden part: '+[...new Set(r.hid)].join(' '));
      r.bad.forEach(b=>issues.push(tag+' '+where+': bad text: '+b)); if(r.eng.length) issues.push(tag+' '+where+': English left: '+[...new Set(r.eng)].slice(0,6).join(' | ')); };
    const state=()=>p.evaluate(()=>({main:(document.getElementById('main')||{}).innerHTML||'',modal:document.querySelectorAll('.modal').length,menu:document.querySelectorAll('#accMenu,#alMenu').length,
      extra:document.querySelectorAll('.calc-pop,.calc,#calcPanel,.conv-pop,.float-panel,[role=dialog]').length,toast:document.querySelectorAll('.toast').length,hash:location.hash,dl:localStorage.getItem('__dl')||''}));
    const closeAll=async()=>{ await h.closeModals(); await p.keyboard.press('Escape').catch(()=>{}); await p.waitForTimeout(150); await p.evaluate(()=>{ document.querySelectorAll('#accMenu,#alMenu').forEach(m=>m.remove()); }); };
    // press each opener on this screen, check what it opens, come back with back()
    const sweep=async(where,back)=>{ await scan(where);
      const acts=await p.evaluate(src=>{ const re=new RegExp(src); const seen=new Set(), out=[]; document.querySelectorAll('#main [data-act], #tbActions [data-act], header [data-act]').forEach(e=>{ const a=e.dataset.act; if(!re.test(a)||seen.has(a)||!e.getClientRects().length||e.disabled) return; seen.add(a); out.push(a); }); return out; },OPENERS.source);
      for(const a of acts){ const before=await state(); const loc=p.locator(`#main [data-act="${a}"], #tbActions [data-act="${a}"], header [data-act="${a}"]`).first();
        try{ await loc.scrollIntoViewIfNeeded({timeout:2000}).catch(()=>{}); await loc.click({timeout:4000}); }catch(e){ issues.push(tag+' '+where+': could not press '+a+': '+e.message.split('\n')[0]); continue; }
        pressed++; await p.waitForTimeout(700); await h.idle(); const after=await state();
        const changed=after.modal>before.modal||after.menu>before.menu||after.extra!==before.extra||after.main!==before.main||after.toast>before.toast||after.hash!==before.hash||after.dl!==before.dl;
        if(!changed) issues.push(tag+' '+where+': button does nothing: '+a);
        else await scan(where+' > '+a);
        await closeAll(); if(after.main!==before.main) await back(); } };
    try{
      await h.restore('s8',{bios_lang:lang}); await h.as('u_owner');
      const home=async()=>{ await closeAll(); await p.click('header .brand'); await p.waitForTimeout(900); await h.idle(); };
      await sweep('my projects',home);
      // account menu and its windows
      const am=async k=>{ await closeAll(); await p.click('[data-act=account]'); await p.waitForTimeout(350); if(k==null){ await scan('account menu'); return; }
        if(!await p.locator(`#accMenu [data-am="${k}"], #accMenu [data-am2="${k}"]`).count()){ issues.push(tag+': account menu has no '+k); return; }
        await p.click(`#accMenu [data-am="${k}"], #accMenu [data-am2="${k}"]`); await p.waitForTimeout(700); await h.idle();
        if(k==='backup'){ const d=JSON.parse(await p.evaluate(()=>localStorage.getItem('__dl')||'[]')); if(!d.length) issues.push(tag+': backup made no file'); await closeAll(); return; }   // a backup is a download, not a window
        if(!await p.locator('.modal').count()) issues.push(tag+': account menu '+k+' opened no window'); else await scan('account: '+k); await closeAll(); };
      for(const k of [null,'edit','terms','brand','report','out']) await am(k);
      await closeAll(); await p.click('[data-act=account]'); await p.waitForTimeout(350); if(await p.locator('#accMenu [data-am2=mine], #accMenu [data-am2=new], #accMenu [data-am2=guide]').count()) issues.push(tag+': the account menu leads to a part the BOQ app has not'); await closeAll();   // reports go by WhatsApp here: there is no list of them
      // admin panel (owner only)
      if(await p.locator('[data-act=admin]').count()){ await p.click('[data-act=admin]'); await p.waitForTimeout(1500); await h.idle(); await scan('admin');
        if(await p.locator('#main [data-act=adminUser]').count()){ await p.locator('#main [data-act=adminUser]').first().click(); await p.waitForTimeout(1200); await h.idle(); await scan('admin: a user'); }
        await home(); }
      // the project
      await h.openProject();
      const tabBack=t=>async()=>{ await closeAll(); if(!await p.locator(`.tab[data-tab="${t}"]`).count()){ await p.click('header .brand'); await p.waitForTimeout(700); await h.openProject(); } await h.tab(t); };
      await am(null); await am('backup');
      for(const t of ['boq','purchase','versions','rates']){ await h.tab(t); await sweep('tab '+t,tabBack(t)); }
      // building & rooms: the project, each kind of place, a room and its items, plan, 3D
      await h.tab('building'); await sweep('building: project',tabBack('building'));
      for(const ty of ['floor','unit','room']){ const sel=`.tr[data-type=${ty}]`; if(!await p.locator(sel).count()){ issues.push(tag+': no '+ty+' in the tree'); continue; }
        const go=async()=>{ await tabBack('building')(); await p.locator(sel).first().click(); await p.waitForTimeout(600); await h.idle(); };
        await go(); await sweep('building: '+ty,go); }
      await tabBack('building')(); await p.locator('.tr[data-type=unit]').first().click(); await p.waitForTimeout(500);
      if(await p.locator('[data-act=plOpen]').count()){ await p.click('[data-act=plOpen]'); await p.waitForTimeout(800); await scan('apartment plan');
        if(await p.locator('[data-act=plEdit]').count()){ await p.click('[data-act=plEdit]'); await p.waitForTimeout(1800); await h.idle(); await scan('plan edit (walls)');
          for(const t of ['wall','split','room','dim','door','window']){ if(await p.locator(`[data-act=wlTool][data-v=${t}]`).count()){ await p.click(`[data-act=wlTool][data-v=${t}]`); await p.waitForTimeout(250); await scan('plan edit: '+t+' tool'); } }
          await p.keyboard.press('Escape'); await p.waitForTimeout(200); await p.click('[data-act=plEdit]').catch(()=>{}); await p.waitForTimeout(300); }
        if(await p.locator('[data-act=plTab][data-v="3d"]').count()){ await p.click('[data-act=plTab][data-v="3d"]'); await p.waitForFunction(()=>window.__pl3d&&window.__pl3d.ready,null,{timeout:20000}).catch(()=>issues.push(tag+': 3D view did not get ready')); await scan('3D view'); } }
      // phone: the tab bar and the bell
      await closeAll(); if(await p.locator('#bellBtn:not([hidden])').count()){ await p.click('#bellBtn'); await p.waitForTimeout(500); await scan('bell'); await closeAll(); }
      if(h.errs.length) issues.push(tag+': page errors: '+[...new Set(h.errs)].join(' | '));
    }catch(e){ issues.push(tag+': crawl stopped: '+e.message.split('\n')[0]); }
    await h.b.close(); console.log(tag+' done, screens so far '+screens+', buttons pressed '+pressed+', issues '+issues.length); }
  console.log('screens',screens,'buttons pressed',pressed); 
  // KNOWN=file: issues of the same kind that the full 3.2.1 app shows on the same screens (a crawl of page.html). They are reported, not failed.
  if(process.env.KNOWN){ const ref=require('fs').readFileSync(process.env.KNOWN,'utf8'); const known=x=>{
      let m=x.match(/^\S+ (.*): wider than the screen by (\d+)px$/); if(m) return ref.includes(' '+m[1]+': wider than the screen by '+m[2]+'px');
      m=x.match(/: English left: (.*)$/s); if(!m) return false;
      return m[1].split(' | ').every(it=>{ const w=it.match(/[A-Za-z][A-Za-z0-9'’\-]*/g)||[]; if(it.length>=70) w.pop(); return w.every(x=>ref.includes(x)); }); };
    const old=issues.filter(known); old.forEach(x=>console.log('KNOWN '+x)); console.log('known (also in the full 3.2.1 app): '+old.length);
    issues.splice(0,issues.length,...issues.filter(x=>!known(x))); }
  issues.forEach(x=>console.log('ISSUE '+x));
  if(issues.length){ console.log('FAIL b2_crawl: '+issues.length+' issues'); process.exit(1); } console.log('PASS b2_crawl');
})();
