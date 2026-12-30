// Line 16: "Detect from name" gives a room its right type and says which one; rooms the old rule typed by a wrong word, or could not read, carry "Check type".
const {start,eq,TEAM}=require('./mr_lib.js');
const UNIT='o982g4hyzyqzajntu', FLOOR='oxgdayq3djenbmfp3', WC=TEAM+'/rooms/o7ij4d6csdcpbb79u';
(async()=>{ let h; const bad=[]; const ck=(c,m)=>{ if(!c) bad.push(m); };
  const openUnit=async(u,mut,lang,o)=>{ h=await start(o); await h.restore('s8',{bios_lang:lang||'en'},mut); await h.as(u); await h.openProject(); await toUnit(); };
  const toUnit=async()=>{ await h.p.waitForFunction(()=>typeof window.__ev==='function'); await h.p.evaluate(u=>window.__ev('ACT.select({type:"unit",id:"'+u+'"}); tab="building"; render();'),UNIT); await h.p.waitForSelector('#main tr[data-type=room]'); await h.idle(); };
  const row=n=>h.p.evaluate(n=>{ const r=[...document.querySelectorAll('#main tr[data-type=room]')].find(r=>r.cells[0].textContent.trim()===n); return r&&r.cells[1].innerText.replace(/\s+/g,' ').trim(); },n);
  const marked=()=>h.p.evaluate(()=>[...document.querySelectorAll('#main tr[data-type=room]')].filter(r=>r.querySelector('[data-act=typeCheck]')).map(r=>r.cells[0].textContent.trim()));
  const add=async(name,type,tpl)=>{ await h.p.locator('[data-act=addRoom]').first().click(); await h.p.waitForSelector('.modal [data-f="0"]'); await h.p.fill('.modal [data-f="0"]',name); if(type) await h.p.selectOption('.modal [data-f="1"]',type); await h.p.fill('.modal [data-f="2"]','2'); await h.p.fill('.modal [data-f="3"]','1.5'); if(!tpl) await h.p.selectOption('.modal [data-f="9"]','no');
    await h.p.evaluate(()=>{ window.__t=[]; new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{ if(n.classList&&n.classList.contains('toast')) window.__t.push(n.textContent); }))).observe(document.body,{childList:true}); });
    await h.p.click('.modal [data-ok]'); await h.p.waitForFunction(n=>{ const db=JSON.parse(localStorage.getItem('__db')); return Object.keys(db).some(k=>/\/rooms\//.test(k)&&db[k].name===n); },name); await h.idle(); await h.p.waitForTimeout(500);
    const r=(await h.find(/\/rooms\//,x=>x.name===name)).pop(); const its=await h.find(/\/lineItems\//,x=>x.roomId===r._k.split('/').pop()); const t=await h.p.evaluate(()=>window.__t); await toUnit(); return {r,ids:its.map(x=>x.itemId),toast:t.join(' | ')}; };
  const tap=async n=>{ await h.p.locator('#main tr[data-type=room]').filter({hasText:n}).locator('[data-act=typeCheck]').click(); await h.p.waitForSelector('.modal'); return (await h.text('.modal')); };
  try{
    await openUnit('u_owner');
    // a new room gets its right type, the right items, and the person is told
    let a=await add('Guest WC 9','',true); ck(a.r.type==='bathroom','new "Guest WC 9" is typed '+a.r.type); ck(a.ids.includes('p_wc')&&a.ids.includes('w_wp_wet')&&!a.ids.includes('h_split')&&!a.ids.includes('j_wardrobe'),'its items: '+a.ids.join(' ')); ck(/Room type detected: Bathroom \/ WC/.test(a.toast),'message after adding: "'+a.toast+'"');
    for(const [n,t] of [['Master bathroom','bathroom'],['Building entrance','corridor'],['صالة','living'],['ژووری نوستن','bedroom'],['Mutfak','kitchen']]){ a=await add(n); ck(a.r.type===t,n+' is typed '+a.r.type); }
    // a bedroom that has its own bathroom is a bedroom, with a bedroom's items
    a=await add('Master bedroom ensuite','',true); ck(a.r.type==='bedroom'&&/Room type detected: Bedroom/.test(a.toast),'Master bedroom ensuite is typed '+a.r.type+', "'+a.toast+'"'); ck(!a.ids.includes('p_wc')&&a.ids.includes('j_wardrobe'),'items of Master bedroom ensuite: '+a.ids.join(' '));
    a=await add('Reading room'); ck(a.r.type==='other'&&/Room type detected: Other/.test(a.toast),'Reading room: '+a.r.type+', "'+a.toast+'"');
    a=await add('Guest room','bedroom'); ck(a.r.type==='bedroom'&&!/detected/.test(a.toast),'a type chosen by hand: '+a.r.type+' "'+a.toast+'"');
    // the demo's Guest WC: typed as a bedroom by the old rule. Marked, not changed.
    ck(JSON.stringify(await marked())==='["Guest WC"]','marked rooms: '+JSON.stringify(await marked())); ck(/^Bedroom Check type$/.test(await row('Guest WC')||''),'Guest WC row: '+await row('Guest WC'));
    eq((await h.store())[WC].type,'bedroom','the stored type did not change by itself');
    if(bad.length) throw new Error('stop');
    const items=JSON.stringify((await h.find(/\/lineItems\//,x=>x.roomId==='o7ij4d6csdcpbb79u')).map(x=>[x._k,x.total]).sort());
    // the window: closing it answers nothing; "Keep type" is kept on the room
    let t=await tap('Guest WC'); ck(/The name suggests Bathroom \/ WC\. Change the type or keep it\./.test(t)&&/Guest WC/.test(t)&&/Change type/.test(t)&&/Keep type/.test(t),'window: '+t);
    if(process.env.SHOT) await h.p.screenshot({path:process.env.SHOT+'/r6_en_desk.png'});
    await h.p.locator('.modal-h [data-x]').click(); ck((await marked()).includes('Guest WC'),'closing the window took the mark away'); ck(!('typeOk' in (await h.store())[WC]),'closing the window stored something');
    await tap('Guest WC'); await h.p.click('.modal-f [data-x]'); await h.p.waitForFunction(k=>JSON.parse(localStorage.getItem('__db'))[k].typeOk===true,WC); ck(!(await marked()).length,'the mark after "Keep type": '+await marked());
    await h.as('u_owner'); await h.openProject(); await toUnit(); ck(!(await marked()).length&&await row('Guest WC')==='Bedroom','after a reload: '+await marked()+' / '+await row('Guest WC'));
    // renamed: the question comes back
    await h.p.evaluate(()=>window.__ev('ACT.select({type:"room",id:"o7ij4d6csdcpbb79u"})')); await h.p.waitForSelector('[data-chg=roomField][data-field=name]'); await h.p.fill('[data-chg=roomField][data-field=name]','Guest WC 2'); await h.p.press('[data-chg=roomField][data-field=name]','Tab'); await h.p.waitForFunction(k=>JSON.parse(localStorage.getItem('__db'))[k].name==='Guest WC 2',WC); await toUnit();
    ck(JSON.stringify(await marked())==='["Guest WC 2"]','after renaming: '+JSON.stringify(await marked()));
    // "Change type" sets the type and leaves the items
    await tap('Guest WC 2'); await h.p.click('.modal-f [data-ok]'); await h.p.waitForFunction(k=>JSON.parse(localStorage.getItem('__db'))[k].type==='bathroom',WC); await h.idle(); ck(!(await marked()).length&&await row('Guest WC 2')==='Bathroom / WC','after "Change type": '+await row('Guest WC 2'));
    eq(JSON.stringify((await h.find(/\/lineItems\//,x=>x.roomId==='o7ij4d6csdcpbb79u')).map(x=>[x._k,x.total]).sort()),items,'the room\'s items');
    // a type chosen in the Type box against the name is the person's own choice: not asked about; a new name asks again
    const box=async(f,v)=>{ await h.p.evaluate(()=>window.__ev('ACT.select({type:"room",id:"o7ij4d6csdcpbb79u"})')); const s=`[data-chg=roomField][data-field=${f}]`; await h.p.waitForSelector(s); if(f==='type') await h.p.selectOption(s,v); else { await h.p.fill(s,v); await h.p.press(s,'Tab'); } await h.p.waitForFunction(([k,f,v])=>JSON.parse(localStorage.getItem('__db'))[k][f]===v,[WC,f,v]); await toUnit(); };
    await box('type','bedroom'); ck(!(await marked()).length,'Bedroom chosen in the Type box is asked about'); await box('name','Guest WC 3'); ck(JSON.stringify(await marked())==='["Guest WC 3"]','renamed after a chosen type: '+await marked()); eq(h.errs,[],'page errors'); await h.b.close();
    // older rooms: an Arabic name nobody read is marked, the same name typed by hand is not; an accidental hit is worded honestly
    const put=db=>{ const base=db[WC]; [['x1','صالة','other'],['x2','صالة 2','bedroom'],['x3','Landing','dining'],['x4','Bedroom 7','bedroom'],['x5','Maid room','store'],['x6','Guest room','bedroom'],['x7','En-suite bedroom','bedroom'],['x8','ژووری نوستنی حەمامدار','bedroom']].forEach(([id,name,type],i)=>{ db[TEAM+'/rooms/oroomtest0000000'+id]=Object.assign({},base,{name,type,sortOrder:20+i}); }); };
    await openUnit('u_owner',put); ck(JSON.stringify((await marked()).sort())===JSON.stringify(['Guest WC','Guest room','Landing','Maid room','صالة'].sort()),'older rooms marked: '+JSON.stringify(await marked()));
    t=await tap('Landing'); ck(/The name does not clearly point to Dining\. Set the type to Other or keep it\./.test(t),'accidental type: '+t); await h.closeModals(); eq(h.errs,[],'page errors'); await h.b.close();
    // the other languages, on a phone too
    for(const [lang,phone] of [['ckb',true],['ar',false],['tr',true]]){ await openUnit('u_owner',put,lang,{phone}); ck((await marked()).length===5,lang+': '+await marked()); t=await tap('Guest WC'); ck(!/The name|Change type|Keep type|Check type|\{0\}|Bathroom/.test(t),lang+' window: '+t); ck(await h.p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth)<=2,lang+': wider than the screen');
      if(process.env.SHOT){ await h.p.screenshot({path:process.env.SHOT+'/r6_'+lang+'_win.png'}); await h.closeModals(); await h.p.locator('#main tr[data-type=room]').last().scrollIntoViewIfNeeded(); await h.p.screenshot({path:process.env.SHOT+'/r6_'+lang+'_row.png'}); } eq(h.errs,[],'page errors'); if(lang!=='tr') await h.b.close(); }
    // a person who may not change the bill sees no mark (the BOQ app has one person only)
    if(await h.p.title()!=='B.A.B.Y BOQ'){ await h.b.close(); await openUnit('u_acc',db=>{ const m=db[Object.keys(db).find(k=>k.startsWith(TEAM+'/members/')&&db[k].uid==='u_acc')]; m.perms=m.perms.concat('boq'); }); ck(await row('Guest WC')==='Bedroom','read only: '+await row('Guest WC')); }
    if(bad.length) throw new Error('\n  - '+bad.join('\n  - ')); await h.done('r6_room_type');
  }catch(e){ console.log('FAIL r6_room_type: '+(e.message==='stop'?'':e.message)+(bad.length&&!/^\n/.test(e.message)?'\n  - '+bad.join('\n  - '):'')); await h.b.close(); process.exit(1); } })();
