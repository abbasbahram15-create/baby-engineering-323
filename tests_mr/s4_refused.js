// Line 6: a refused save is said in the person's language, and the screen shows again what is saved.
//   MR_ONLY=en|ar|typing|late|window|read|fault|site|sign runs one part
const {startGate,assert,eq,TEAM,DENIED}=require('./s_lib.js'); const ROOM='oha9fc88q9rnifnr4', RP=TEAM+'/rooms/'+ROOM, BOQ=!!process.env.MR_BOQ;
const idle=(p,ms)=>p.waitForFunction(()=>!document.body.classList.contains('busy'),null,{timeout:ms||20000});
const alertBox=async p=>{ await p.waitForSelector('.err-toast',{timeout:8000}); return p.evaluate(()=>{ const e=document.querySelector('.err-toast'), d=e.querySelector('details'); const all=e.querySelector('.et-t').cloneNode(true); all.querySelectorAll('details').forEach(x=>x.remove()); return {head:e.querySelector('b').textContent,main:[...all.children].slice(1).map(x=>x.textContent).join(' '),details:d?d.querySelector('code').textContent:null,sum:d?d.querySelector('summary').textContent:null}; }); };
// the second sentence stands in the red message, or in a message of its own when the red one is gone (12 s)
const note=p=>p.waitForFunction(()=>document.querySelector('.err-toast .et-n')||[...document.querySelectorAll('.toast')].some(x=>/now shows what is saved/.test(x.textContent)),null,{timeout:30000}).catch(()=>{ throw new Error('ASSERT FAILED: the screen was not read again'); });
const toRoom=async(h)=>{ const p=h.p; await h.openProject(); await p.locator('.tr[data-type=room][data-id="'+ROOM+'"]').click(); await p.waitForSelector('#main input[data-chg=roomField][data-field=name]'); await idle(p); };
const box=f=>'#main input[data-field='+f+'][data-id="'+ROOM+'"]', treeName=p=>p.locator('.tr[data-type=room][data-id="'+ROOM+'"]').textContent();
const saved=async h=>(await h.store())[RP];
const parts={
 en:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//); const u0=await p.locator('[data-act=undo]').isDisabled();
  await p.evaluate(()=>window.scrollTo(0,120)); const y=await p.evaluate(()=>window.scrollY);
  await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter');
  const a=await alertBox(p); eq(a.head,'Not saved','heading'); assert(/You do not have permission for this change/.test(a.main),'the sentence: '+a.main); assert(!/PERMISSION_DENIED/.test(a.main),'no server text in the sentence'); eq([a.sum,a.details],['Details',DENIED],'the server text is in Details');
  await note(p); assert(/The screen now shows what is saved\./.test((await alertBox(p)).main),'the second sentence'); await p.locator('.err-toast summary').click(); await idle(p);   // open Details: the message then stays, on a slow machine too
  eq(await p.inputValue(box('name')),'Living room','the name box'); assert(/Living room/.test(await treeName(p)),'the tree'); eq((await saved(h)).name,'Living room','the database');
  assert(await p.locator('.tab.on[data-tab=building]').count()===1&&await p.locator('.tr.on[data-id="'+ROOM+'"],.tr.sel[data-id="'+ROOM+'"]').count()===1,'same tab, same room'); eq(await p.evaluate(()=>window.scrollY),y,'same place on the page');
  eq(await p.locator('[data-act=undo]').isDisabled(),u0,'the refused change is no step for Undo');
  await h.tab('boq'); await h.tab('building'); eq(await p.inputValue(box('name')),'Living room','after another tab'); await h.refuse(null); await h.tab('boq'); await h.tab('building'); await p.waitForTimeout(1500); eq((await saved(h)).name,'Living room','no late write');
  await p.waitForTimeout(300); assert(await p.locator('.err-toast code').isVisible(),'Details opens'); await p.locator('.err-toast .btn').click(); await p.waitForSelector('#fbText'); assert((await h.text('.modal')).includes(DENIED),'support gets the server text'); },
 ar:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//); await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter'); await note(p); const a=await alertBox(p);
  assert(/[\u0600-\u06ff]/.test(a.main)&&!/[A-Za-z]/.test(a.head+a.main),'no Latin letters: '+a.head+' / '+a.main); eq(a.details,DENIED,'details');
  await p.setViewportSize({width:390,height:844}); const r=await p.evaluate(()=>{ const b=document.querySelector('.err-toast').getBoundingClientRect(); return [b.left>=0,b.right<=innerWidth,b.width>300]; }); eq(r,[true,true,true],'on a phone the message is inside the screen');
  await h.refuse(/\/rooms\//,'Document too large'); await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter'); await p.waitForFunction(()=>/too large/.test((document.querySelector('.err-toast code')||{}).textContent||'')); assert(/كبيراً/.test((await alertBox(p)).main),'another sentence for "too large"'); },
 // the refused length comes back while the width is being typed: the text stays, the reload waits until the box is left
 typing:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//); await h.slow(400); await h.clearCalls();
  await p.click(box('lengthM'),{clickCount:3}); await p.keyboard.type('9.9'); await p.click(box('widthM'),{clickCount:3}); await p.keyboard.type('4.7'); const a=await alertBox(p); eq(a.head,'Not saved','heading'); await h.refuse(null); await h.slow(0); await p.waitForTimeout(1500);
  eq([await p.inputValue(box('widthM')),await p.evaluate(()=>document.activeElement.dataset.field)],['4.7','widthM'],'the text being typed is still there'); assert(!/now shows/.test((await alertBox(p)).main),'not read again yet');
  await p.keyboard.press('Tab'); await note(p); await idle(p); const r=await saved(h); eq([await p.inputValue(box('lengthM')),await p.inputValue(box('widthM'))],['5.5','4.7'],'length as saved, width as typed'); eq([r.lengthM,r.widthM,r.floorAreaM2],[5.5,4.7,25.85],'the area is worked out from the saved length, not from the refused one'); },
 // typing starts while the page is being read again: the text goes into the new box
 late:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//); await h.slow(500); await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter'); await alertBox(p);
  await p.click(box('widthM'),{clickCount:3}); await p.keyboard.type('4.7'); await h.refuse(null); await note(p); await h.slow(0); await idle(p); eq([await p.inputValue(box('name')),await p.inputValue(box('widthM'))],['Living room','4.7'],'the name as saved, the typed width kept');   // half a second later the page may draw itself again: the width is then saved and the cursor leaves the box
  await p.keyboard.press('Tab'); await p.waitForFunction(([k])=>JSON.parse(localStorage.getItem('__db'))[k].widthM===4.7,[RP],{timeout:8000}); },
 // an open window keeps what was typed in it
 window:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//); await h.slow(300); await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter'); await p.evaluate(()=>{ const m=window.__ev('modalShell("Test","<input id=tq>",{ok:"OK"})'); m.box.querySelector('[data-ok]').onclick=m.close; }); await p.fill('#tq','half written'); await alertBox(p); await h.slow(0); await p.waitForTimeout(1200);
  eq(await p.inputValue('#tq'),'half written','the window is untouched'); assert(!/now shows/.test((await alertBox(p)).main),'not read again yet'); await p.click('.modal [data-ok]'); await note(p); eq(await p.inputValue(box('name')),'Living room','read again after the window is closed'); },
 // opening a project with no signal is not "Not saved"
 read:async h=>{ const p=h.p; await h.down(true); await p.click('.proj-card'); const a=await alertBox(p); eq([a.head,a.main],['No connection','This could not be opened. Try again when the signal returns.'],'a read without signal'); await h.down(false); },
 // a fault of the app itself keeps its own text
 fault:async h=>{ const p=h.p; await toRoom(h); await p.evaluate(()=>window.__ev('guard(async()=>{ null.x; })')); const a=await alertBox(p); eq(a.head,'Something went wrong','heading'); assert(/null/.test(a.main)&&a.details===null,'the text of the fault: '+a.main); },
 // the sign-in of the full app has run out: no "ask your manager", nothing refused; the change waits (more in s5_queue.js)
 sign:async h=>{ const p=h.p; await toRoom(h); await h.refuse(/\/rooms\//,'unauthenticated: not signed in'); await p.fill(box('name'),'Diwan'); await p.locator(box('name')).press('Enter'); await p.waitForSelector('.oq-msg.state'); assert(/Please sign in to Claude again, then reload this page\. Your work is kept on this device\./.test(await p.textContent('.oq-msg.state')),'sign-in gone'); eq(await p.locator('.err-toast').count(),0,'not "Not saved"'); assert(/Sign in again/.test(await p.textContent('#netBtn')),'the badge'); eq(await p.inputValue(box('name')),'Diwan','kept on the screen'); },
 // the site app: the site is read again, on the same tab and the same day
 site:async h=>{ const p=h.p; await h.as('u_eng'); await p.waitForSelector('.proj-card'); await p.click('.proj-card'); await p.waitForSelector('[data-act=wkTab]'); await idle(p);
  await h.refuse(/\/x\/att\//); await p.evaluate(()=>window.__ev('guard(async()=>{ wk.tab="att"; wk.attDate="2026-11-30"; wk.data.name="WRONG"; render(); await db.doc("w/"+wk.key+"/x/att/2026-11-30").set({z:1}); })'));
  const a=await alertBox(p); eq(a.head,'Not saved','heading'); await note(p); await idle(p); eq(await p.evaluate(()=>window.__ev('[view,wk.tab,wk.attDate,wk.data.name]')),['worker','att','2026-11-30','Ankawa Residence – Block A'],'same tab and day, the saved data'); }
};
(async()=>{ let bad=0; for(const k in parts){ if(process.env.MR_ONLY&&process.env.MR_ONLY!==k) continue; if(BOQ&&k==='site') continue; const h=await startGate(); try{
  await h.restore('s8',k==='ar'?{bios_lang:'ar'}:null); await h.as('u_owner'); await parts[k](h); await h.done('s4_refused '+k); }catch(e){ bad=1; console.log('FAIL s4_refused '+k+': '+e.message.split('\n')[0]); await h.b.close(); } } process.exit(bad); })();
