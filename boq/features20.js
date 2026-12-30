/* ============================================================
   v28 — SUPPORT
   · Report a problem / suggestion / question (with screenshots and
     the screen's technical details), saved in the sender's own space
     u/<uid>/fb — only the sender and the admin can read it.
   · My reports: status and the admin's replies, follow-ups.
   · Automatic error capture: every failure is kept (u/<uid>/err) and
     the error message offers "Send to support" in one tap.
   · Version number, "What's new" note, WhatsApp support link
     (number set by the admin in cfg/app, readable by everyone).
   · Admin: Reports and Errors tabs, replies, statuses, settings.
   ============================================================ */
const APP_VER=32.2;
/* how a version is shown to people: 30 → "3.0", 29 → "2.9" (the owner's choice). Inside, the app keeps counting 30, 31 …, so update checks keep working */
/* a small fix release adds one more part: 32.1 → "3.2.1" */
const verLabel=v=>{ const n=Number(v); if(!(isFinite(n)&&n>0)) return String(v==null?"":v); const a=Math.floor(n+1e-9), p=Math.round((n-a)*10); return (a/10).toFixed(1)+(p?"."+p:""); };
//@{full
const RELEASES=[
  {v:32.2,items:["🔁 Please close other open tabs of the app: they still run the old version.", "📶 Nothing you enter gets lost: work without signal waits on your device and is sent in order, also with two tabs open. A refused change stands under “Not saved” with the reason.", "🔏 Your first payment certificate fixes the contract. Later changes to rooms, prices or profit no longer change the contract or a certificate you issued.", "🧾 Certificates: the advance, the penalties and the tax stay from one to the next, part payments show what is still owed, and work taken out of the contract is no longer billed.", "✍️ A variation the client approved goes back to him when you change it, and he can approve a corrected one after he refused it.", "💱 A debt in dollars can be paid in dinars, and the other way round, at the rate you enter. Correct a wrong rate with “Change rate”. Changing a project's currencies now misses nothing.", "👷 Workers who left stay on the payroll until they are paid. If days are added after a week was paid, press “Pay the difference”.", "🏗️ On site: a daily report can be corrected or withdrawn for 3 days, concrete is asked for once (ready-mix or mixed on site), and a new site link takes all site records along.", "📊 Progress and the site's lists of materials count repeated apartments as often as they are built. The progress figure can drop once, for the client too.", "📄 “Tender document”: quantity × rate gives the amount on every line, and the client sees the final price only. The Excel bill is for inside the company.", "🧱 Plans: rooms keep their size, doors and windows stay on their walls, and on a phone one slide no longer moves a wall. Press “Edit” once on each plan changed in version 3.2: the app repairs it.", "📏 New projects measure walls along their centre lines. Older projects keep their rule until the manager changes it in “Wall settings”. The walls of a floor with a duplicated apartment count again.", "🔢 Numbers, dates and exchange rates look the same on every phone, late work is called “Late” everywhere, and room names are read in Arabic, Kurdish and Turkish too.", "⚡ Large projects open many times faster, and the app also opens when its Excel part cannot be loaded.", "🔒 Money on “My projects” is shown only to people who may see it, a person you remove from a team sees nothing of the project, and a link you close stays closed."]},
  {v:32.1,items:["🔒 Safety fix: a comment typed in the client link is now always shown as plain text."]},
  {v:32,items:["🧱 Walls lead, like Revit: the plan is made of walls, and rooms are the spaces between them.", "↔️ Drag a wall and the rooms on both sides follow; pick up a room and put it somewhere else; draw, split and delete walls.", "🚪 Doors and windows sit on the walls; drag them along a wall. Wall finishes deduct them on both sides.", "🏢 Walls between apartments on a floor: two leaves, counted single or double with one click.", "📥 Import from Revit (IFC): levels, rooms with numbers and names, walls, doors and windows.", "🧊 The 3D view is built from the walls, with door and window openings."]},
  {v:31,items:["🏠 Plan & 3D: see each apartment and floor from above, and the building in 3D — one room, an apartment, a floor or all of it.", "✏️ Edit the plan like in Revit: drag rooms and walls, type dimensions, add your own dimensions.", "🚪 Make a room from the empty space between rooms (a hall or corridor); it joins the bill.", "🧱 Blockwork can take its length from the plan: each wall counted once; walls between apartments single or double.", "📱 Engineers can look at the plan and the 3D view in the site app."]},
  {v:30,items:["📦 Material requests: an engineer starts a job and asks for its materials in one step; requests for a later day wait for a manager's approval","🛒 The buyer gets a To buy list, can ask cost control to check a price, and records purchases with invoice photos made into one PDF","🏬 The storekeeper receives what was bought (the store goes up then), tells the engineer on WhatsApp and hands out","🧾 Accountants see every invoice and what is owed to each supplier, and pay suppliers — the oldest invoices first","💬 WhatsApp buttons at each step, with the message written and the number filled in","🔔 Late requests, missing invoices and overdue supplier payments in the bell and the daily summary"]},
  {v:29,items:["💱 Rate library per currency: a dinar price and a lira price for the same item no longer replace each other","🔁 Prices saved in another currency are shown with one-click conversion — nothing changes without you","⏰ A reminder when a project's exchange rate is 30 days old, with the latest rate you recorded","🔀 Change an existing project's currencies: every amount is converted at the rates you enter, after a backup","🌐 Company overview: an optional total of all projects in one currency"]},
  {v:28,items:["💱 Each new project chooses its two currencies: IQD, USD, EUR, GBP or Turkish lira","🇹🇷 Turkish language — pick Türkçe in the language menu","⚡ Electrical calculator: points, cables, breakers, boards and the generator line — added to the bill in one step","🏦 Guarantees & deadlines: bank guarantees, insurance, permits and retention, with a warning before they expire","📈 Price tracker: record market prices, see the trend and re-price a bill to today's prices","🗒 Site meetings & minutes: action items go straight to people's tasks and phone app","🛟 Report a problem from the account menu — errors can be sent to support in one tap"]},
  {v:27,items:["📶 Works on weak internet: changes wait on the phone and send themselves when the signal returns","📋 Daily summary of all projects, ready for WhatsApp","❓ RFIs and material approvals, answered by the office or the client","👆 Tabs scroll sideways with a swipe"]},
  {v:26,items:["🔐 Choose what each person can see when you add them","👥 New jobs: engineering and accounting managers, QC, safety, cost control, cashier","✅ QC inspections and safety checks on the phone","📥 Import your Google Sheet or Excel cash book and payroll"]}];
//@}
let SUP={wa:"",name:""}, MYFB=[], ERRS=[], errSent=new Set(), errWrites=0, ADM_FB=[], ADM_ERR=[], admRep="accounts", admFbF="new", supOpen=0;
const FB_ST={new:["warn","New"],working:["","Working on it"],fixed:["ok","Fixed"],closed:["muted","Closed"]};
const FB_TY={problem:["🐞","Problem"],idea:["💡","Suggestion"],question:["❓","Question"]};
const supDb=()=>(typeof rawDb!=="undefined"&&rawDb)||db;
const waDigits=s=>String(s||"").replace(/[^\d]/g,"").replace(/^00/,"");
//@{full
const supWaLink=(txt)=>"https://wa.me/"+waDigits(SUP.wa)+"?text="+encodeURIComponent(txt||("B.A.B.Y Engineering v"+verLabel(APP_VER)+(profile&&profile.username?" — @"+profile.username:"")+": "));
//@}
//@{boq
const supWaLink=(txt)=>"https://wa.me/"+waDigits(SUP.wa)+"?text="+encodeURIComponent(txt||("B.A.B.Y BOQ v"+verLabel(APP_VER)+(profile&&profile.username?" — @"+profile.username:"")+": "));
//@}
async function loadSupport(){ try{ const d=await db.doc("cfg/app").get(); if(d.exists){ const x=d.data(); SUP={wa:x.wa||"",name:x.name||""}; } }catch(e){} }
async function loadMyFb(){ if(!uid||!profile) return; try{ const s=await supDb().collection("u/"+uid+"/fb").get(); MYFB=s.docs.map(d=>Object.assign({id:d.id},d.data())).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); }catch(e){ MYFB=[]; } paintSupBadges(); }
const myUnread=()=>MYFB.filter(x=>x.unread).length;
//@{full
function ctxNow(){ return {ver:APP_VER,view,tab:view==="project"&&typeof tab!=="undefined"?tab:"",sc:typeof scView!=="undefined"&&view==="project"&&tab==="control"?scView:"",wkTab:view==="worker"&&wk?wk.tab:"",lang:LANG,screen:innerWidth+"×"+innerHeight,theme:document.documentElement.dataset.theme||"system",online:navigator.onLine,waiting:OQ.waiting.length,notSaved:OQ.bad.length,project:P&&P.name?P.name:"",currencies:P?cursNow().join(" + "):"",role:view==="worker"&&wk&&wk.mem?jobLabel(wk.mem):meMem?jobLabel(meMem):P?"owner":"",browser:navigator.userAgent.slice(0,160)}; }
//@}
//@{boq
function ctxNow(){ return {ver:APP_VER,view,tab:view==="project"&&typeof tab!=="undefined"?tab:"",lang:LANG,screen:innerWidth+"×"+innerHeight,theme:document.documentElement.dataset.theme||"system",online:navigator.onLine,waiting:OQ.waiting.length,notSaved:OQ.bad.length,project:P&&P.name?P.name:"",currencies:P?cursNow().join(" + "):"",role:P?"owner":"",browser:navigator.userAgent.slice(0,160)}; }
//@}
function ctxText(c){ return [["App version",c.ver?verLabel(c.ver):""],["Screen",[c.view,c.tab,c.sc,c.wkTab].filter(Boolean).join(" › ")],["Project",c.project],["Currencies",c.currencies],["Role",c.role],["Language",c.lang],["Window",c.screen],["Theme",c.theme],["Online",c.online?"yes":"no"],["Changes waiting to send",c.waiting],["Changes not saved",c.notSaved],["Browser",c.browser]].filter(r=>r[1]!==""&&r[1]!=null).map(r=>T(r[0])+": "+r[1]).join("\n"); }
/* ---------- automatic error capture ---------- */
const errIgnore=m=>/ResizeObserver|^Script error\.?$|cancel|AbortError|The user aborted|Download was cancelled|NotAllowedError/i.test(m);
function logError(e,src){ try{
  const msg=String(e&&e.message||e||"").slice(0,300); if(!msg||errIgnore(msg)) return; if(typeof netErr==="function"&&netErr(e)&&!navigator.onLine) return;
  const rec={msg,stack:String(e&&e.stack||"").slice(0,1500),src:src||"",at:Date.now(),ctx:ctxNow()}; ERRS.unshift(rec); ERRS=ERRS.slice(0,15);
  if(!uid||!profile||adminViewing||errSent.has(msg)||errWrites>=6) return; errSent.add(msg); errWrites++;
  const d=Object.assign({},rec,{username:profile.username||"",name:profile.name||""});
  supDb().collection("u/"+uid+"/err").add(d).then(()=>supDb().doc("u/"+uid).update({errAt:Date.now(),errN:(profile.errN||0)+1})).then(()=>{ profile.errN=(profile.errN||0)+1; }).catch(()=>{});
}catch(x){} }
window.addEventListener("error",ev=>logError(ev.error||ev.message,"page"));
window.addEventListener("unhandledrejection",ev=>logError(ev.reason,"promise"));
{ const _g=guard; guard=async function(fn){ return _g(async()=>{ try{ return await fn(); }catch(e){ if(!(e&&SHUT[e.code])) logError(e,"action"); throw e; } }); }; }
// refused by the app itself, because somebody else was quicker: no fault, nothing to report
const SHUT={issued:"This certificate is already issued. An issued certificate does not change.",rejected:"The office rejected this report, so it was not changed. Send a new report."};
// what a failed save or read says to the person: [heading, sentence]. null = not an answer of the storage (a fault of the app): that keeps its own text
function errSentence(e){ if(e&&SHUT[e.code]) return ["Not saved",SHUT[e.code]]; const w=!!e&&e.__op==="write"; if(!w&&!(e&&e.__op==="read")) return null; const k=saveErr(e), nw="Not saved", sw="Something went wrong";
  if(k==="net") return w?[nw,"No connection. Try again when the signal returns."]:["No connection","This could not be opened. Try again when the signal returns."];
  if(k==="signin") return [w?nw:sw,typeof WEB_GATE==="undefined"?"Please sign in to Claude again, then reload this page. Your work is kept on this device.":"Your sign-in has ended. Reload this page and sign in again."];
  if(k==="other") return [w?nw:sw,"Another person is signed in on this device now. Reload this page."];
  if(!w) return [sw,"This could not be opened."];
  return [nw,refusedText(e)]; }
//@{full
const NO_RIGHT="You do not have permission for this change. Ask your manager.", ODD_SAVE="The change could not be saved. Try again; if it happens again, send it to support.", ERR_SEND="Send to support";
//@}
//@{boq
const NO_RIGHT="You do not have permission for this change. Contact the owner of the app.", ODD_SAVE="The change could not be saved. Try again; if it happens again, report it.", ERR_SEND="Report this problem";
//@}
const refusedText=e=>({permission:NO_RIGHT,content:"The server did not accept this change. It may be too large: shorten the text or remove a photo, then try again."}[refusedWhy(e)]||ODD_SAVE);
let errT=0;
function errToast(e){ document.querySelectorAll(".err-toast").forEach(x=>x.remove()); clearTimeout(errT); const s=errSentence(e), shut=!!(e&&SHUT[e.code]), raw=shut?"":String(e&&e.message||e||"").slice(0,300);
  const el=document.createElement("div"); el.className="err-toast"; el.setAttribute("role","alert"); const life=()=>{ clearTimeout(errT); errT=setTimeout(()=>el.remove(),12000); };
  el.innerHTML="<div class='et-t'><b>"+h(T(s?s[0]:"Something went wrong"))+"</b><span>"+h(s?T(s[1]):raw)+"</span>"+(s&&raw?"<details class='et-d'><summary>"+h(T("Details"))+"</summary><code class='notr' dir='ltr'>"+h(raw)+"</code></details>":"")+"</div>";
  const send=document.createElement("button"); send.className="btn small"; send.textContent=T(ERR_SEND); const x=document.createElement("button"); x.className="icon-btn"; x.setAttribute("aria-label",T("Close")); x.textContent="×";
  if(shut) el.append(x); else el.append(send,x); document.body.appendChild(el); life(); const d=el.querySelector("details"); if(d) d.ontoggle=()=>{ if(d.open) clearTimeout(errT); else life(); };
  el.addNote=t=>{ const n=document.createElement("span"); n.className="et-n"; n.textContent=t; el.querySelector(".et-t>span").after(n); if(!d||!d.open) life(); };
  x.onclick=()=>{ clearTimeout(errT); el.remove(); }; send.onclick=()=>{ clearTimeout(errT); el.remove(); fbForm({type:"problem",err:ERRS[0]}); }; }
/* ---------- after a refused save the screen shows again what is saved ----------
   Handlers change the copy in memory first. When the server refuses, the open project (or the open site) is read again.
   The reading waits while an action runs, a window is open or a box on the page holds text that is not saved yet. */
let rlOwed=null, rlTimer=0, rlReading=false, typedBox=null;
document.addEventListener("input",e=>{ typedBox=e.target; },true); document.addEventListener("change",e=>{ const t=e.target; t.__from=t.type==="checkbox"?!t.checked:t.__was!==undefined?t.__was:t.tagName==="SELECT"?([...t.options].find(o=>o.defaultSelected)||t.options[0]||t).value:t.defaultValue; t.__was=t.value; if(e.target===typedBox&&!rlReading) typedBox=null; },true);
const boxDirty=el=>el.value!==(el.__was===undefined?el.defaultValue:el.__was);   // differs from what it handed on last
function boxTyping(){ const el=document.activeElement; return !!el&&el===typedBox&&/^(INPUT|TEXTAREA)$/.test(el.tagName)&&!!el.closest("#main")&&boxDirty(el); }
// a box the person began to fill in while the page was being read again: its text goes into the new box in the same place
function keepTyped(){ const el=typedBox; if(!el||el.isConnected||!/^(INPUT|TEXTAREA)$/.test(el.tagName)||el.value===el.defaultValue) return; const sig=x=>x.tagName+"|"+[...x.attributes].filter(a=>a.name!=="value").map(a=>a.name+"="+a.value).join("|");
  const n=[...document.querySelectorAll("#main "+el.tagName)].find(x=>sig(x)===sig(el)); if(!n) return; n.value=el.value; typedBox=n; n.focus({preventScroll:true});
  n.addEventListener("blur",()=>{ if(typedBox===n&&n.isConnected) n.dispatchEvent(new Event("change",{bubbles:true})); }); }   // the browser sends no "change" for a text it did not see being typed
//@{full
const openPlace=()=>view==="worker"&&wk?"w:"+wk.key:(view==="project"||view==="sitemode")&&P?"p:"+P.id:null;
async function readAgain(){ if(view!=="worker"){ const s=await projDoc().get(); if(s.queueOnly) return false; if(!s.exists){ rlOwed=null; return false; } await reloadKeep(); return true; }
  const k=wk.key, day=wk.attDate; await db.doc("w/"+k+"/x/meta").get(); if(!netOnline) return false; try{ await openWorker(k); }catch(e){ if(view==="worker") render(); throw e; } if(day&&view==="worker"&&wk.attDate!==day){ wk.attDate=day; await wkLoadAtt(day); render(); } return true; }
//@}
//@{boq
const openPlace=()=>view==="project"&&P?"p:"+P.id:null;
async function readAgain(){ const s=await projDoc().get(); if(s.queueOnly) return false; if(!s.exists){ rlOwed=null; return false; } await reloadKeep(); return true; }
//@}
// somebody else was quicker: the screen shows again what is saved, and nothing was done here
async function movedOn(text){ ugMute++; try{ await readAgain(); }catch(e){ if(!netErr(e)) throw e; }finally{ ugMute--; } render(); toast(T(text||"Changed on another device. Check the list again."),5000); }
function oweReload(){ rlOwed=openPlace(); return payReload(true); }
async function payReload(inAction){ clearTimeout(rlTimer); if(!rlOwed) return; if(openPlace()!==rlOwed){ rlOwed=null; return; }
  if((busy&&!inAction)||document.querySelector(".modal-ov")||boxTyping()){ rlTimer=setTimeout(payReload,300);
    if(inAction&&view!=="worker"){ ugMute++; try{ await loadProjectData(); }catch(e){} finally{ ugMute--; } } return; }   // the copy in memory is put right at once: the next save (width) is calculated from it (length)
  if(!inAction) return guard(()=>payReload(true));
  ugMute++; rlReading=true; const y=window.scrollY; let ok=false;
  try{ ok=await readAgain(); if(ok) rlOwed=null; else if(rlOwed) rlTimer=setTimeout(payReload,5000); }catch(e){ if(saveErr(e)==="net") rlTimer=setTimeout(payReload,5000); else rlOwed=null; }
  finally{ ugMute--; rlReading=false; }
  if(!ok) return; keepTyped(); window.scrollTo(0,y); const el=document.querySelector(".err-toast"), t=T("The screen now shows what is saved."); if(el&&el.addNote) el.addNote(t); else toast(t); }
// guard's catch: say what happened; after a refused save read the screen again
async function saveFailed(e){ errToast(e); if(e&&e.__op==="write"&&saveErr(e)==="refused"&&openPlace()) await oweReload(); }
/* ---------- report a problem ---------- */
//@{full
const FB_NOTE="Only you and the B.A.B.Y Engineering support team can read your report. You will see our answer under “My reports” in the account menu.", FB_PH=["e.g. When I press Save on the payment certificate nothing happens","e.g. How do I give my accountant access to payroll only?"], FB_GO="Send";
//@}
//@{boq
// what a person stores here nobody else can read, the owner of the app neither: the report becomes a message that he sends himself
const FB_NOTE="Your report becomes a message. You send it yourself, for example by WhatsApp, to the person who gave you the app.", FB_PH=["e.g. When I press Save in a room nothing happens","e.g. How do I change the price of one item?"], FB_GO="Show the message";
const fbMsg=(type,text,expect,err,tech)=>["B.A.B.Y BOQ v"+verLabel(APP_VER)+" · "+T(FB_TY[type][1]),text,expect&&T("What did you expect to happen? (optional)").replace(/\s*[(（].*$/,"")+" "+expect,err&&T("Error")+": "+err.msg,tech].filter(Boolean).join("\n\n");
//@}
function fbForm(pre){ pre=pre||{}; if(!profile) return toast(T("Sign in first."));
  let type=pre.type||"problem"; const c=ctxNow(), tech=ctxText(c)+(ERRS.length?"\n\n"+T("Recent errors")+":\n"+ERRS.slice(0,5).map(e=>"• "+e.msg).join("\n"):""); let files=[];
  const body="<div class='seg' id='fbType'>"+Object.keys(FB_TY).map(k=>"<button type='button' data-ft='"+k+"' class='"+(type===k?"on":"")+"'>"+FB_TY[k][0]+" "+h(T(FB_TY[k][1]))+"</button>").join("")+"</div>"+
    "<label class='fld'><span id='fbQ'></span><textarea id='fbText' rows='4'></textarea></label>"+
    "<label class='fld' id='fbExpW'><span>"+h(T("What did you expect to happen? (optional)"))+"</span><input id='fbExp'></label>"+
    (pre.err?"<div class='fb-err'><b>"+h(T("Error"))+"</b><code>"+h(pre.err.msg)+"</code></div>":"")+
//@{full
    (assetsCap?"<div class='fb-shot'><label class='btn ghost small'>📷 "+h(T("Add screenshots"))+"<input type='file' id='fbShots' accept='image/*' multiple hidden></label><span class='muted small' id='fbShotsN'>"+h(T("A picture of the screen helps us fix it faster."))+"</span></div>":"")+
//@}
    "<label class='chk'><input type='checkbox' id='fbCtx' checked> "+h(T("Include technical details (screen, language, app version, recent errors)"))+"</label>"+
    "<details class='fb-det'><summary>"+h(T("See what is sent"))+"</summary><pre>"+h(tech)+"</pre></details>"+
    "<p class='hint'>"+h(T(FB_NOTE))+"</p>"+
    (SUP.wa?"<p class='hint'>"+h(T("Prefer to talk?"))+" <a class='lnk' target='_blank' rel='noopener noreferrer' id='fbWa'>"+h(T("WhatsApp support"))+"</a></p>":"");
  const m=modalShell(T("Report a problem or idea"),body,{ok:T(FB_GO),wide:true}); const $=q=>m.box.querySelector(q);
  const wa=$("#fbWa"); if(wa) wa.href=supWaLink();
  const sync=()=>{ $("#fbQ").textContent=T(type==="problem"?"What went wrong?":type==="idea"?"What would make the app better for you?":"What is your question?"); $("#fbText").placeholder=T(type==="problem"?FB_PH[0]:type==="idea"?"e.g. Add a calculator for steel staircases":FB_PH[1]); $("#fbExpW").hidden=type!=="problem"; };
  m.box.querySelectorAll("[data-ft]").forEach(b=>b.onclick=()=>{ type=b.dataset.ft; m.box.querySelectorAll("[data-ft]").forEach(x=>x.classList.toggle("on",x===b)); sync(); }); sync();
  if($("#fbShots")) $("#fbShots").onchange=e=>{ files=[...e.target.files].slice(0,3); $("#fbShotsN").textContent=files.length+" "+T(files.length===1?"screenshot":"screenshots"); };
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); $("#fbText").focus();
  $("[data-ok]").onclick=()=>{ const text=$("#fbText").value.trim(); if(text.length<3) return toast(T("Please describe it in a few words")); const withCtx=$("#fbCtx").checked;
//@{boq
    m.close(); return waModal(T("Report a problem or idea"),fbMsg(type,text.slice(0,4000),type==="problem"?$("#fbExp").value.trim().slice(0,1000):"",pre.err,withCtx&&tech)); };
//@}
//@{full
    m.close(); guard(async()=>{ let shots=[]; if(files.length){ toast(T("Uploading photos…")); try{ shots=(await uploadPhotos(files)).map(p=>({url:p.url,id:p.id||""})); }catch(e){ shots=[]; } }
      const d={type,text:text.slice(0,4000),expect:type==="problem"?$("#fbExp").value.trim().slice(0,1000):"",shots,status:"new",ver:APP_VER,createdAt:Date.now(),username:profile.username||"",name:profile.name||"",replies:[],unread:false,adminUnread:true};
      if(withCtx){ d.ctx=c; d.errs=ERRS.slice(0,5).map(e=>({msg:e.msg,stack:e.stack.slice(0,800),at:e.at,src:e.src})); } else if(pre.err) d.errs=[{msg:pre.err.msg,at:pre.err.at}];
      const r=await supDb().collection("u/"+uid+"/fb").add(d); MYFB.unshift(Object.assign({id:r.id},d));
      const open=MYFB.filter(x=>x.status==="new").length; try{ await supDb().doc("u/"+uid).update({fbAt:Date.now(),fbOpen:open}); }catch(e){}
      { const tm=modalShell(T("Thank you"),"<div class='fb-ok' aria-hidden='true'>✓</div><p>"+h(T("Your report was sent to the support team. You will see the answer under “My reports” in the account menu."))+"</p>",{ok:T("OK"),cancel:false}); tm.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=tm.close); } }); };
//@}
}
function fbThread(x,who){ return (x.replies||[]).map(r=>"<div class='fb-r "+(r.by==="admin"?"adm":"usr")+"'><b>"+h(r.by==="admin"?(SUP.name||T("Support team")):(who||x.name||"@"+x.username))+"</b><span class='muted small'>"+h(fmtWhen(r.at))+"</span><p>"+h(r.text)+"</p></div>").join(""); }
function myReports(){
  const body=MYFB.length?"<div class='fb-list'>"+MYFB.map(x=>{ const st=FB_ST[x.status]||FB_ST.new; return "<div class='fb-c"+(x.unread?" unread":"")+"'><div class='fb-h'><span>"+FB_TY[x.type||"problem"][0]+"</span><b>"+h(T(FB_TY[x.type||"problem"][1]))+"</b><span class='muted small'>"+h(fmtWhen(x.createdAt))+"</span><span class='grow'></span><span class='chip "+st[0]+"'>"+h(T(st[1]))+"</span></div><p class='fb-t'>"+h(x.text)+"</p>"+photoGrid(x.shots)+fbThread(x,T("You"))+
      (x.status!=="closed"?"<div class='fb-rep'><input data-fbf='"+h(x.id)+"' placeholder='"+h(T("Add more information…"))+"'><button class='btn small ghost' data-fbs='"+h(x.id)+"'>"+h(T("Send"))+"</button></div>":"")+"</div>"; }).join("")+"</div>"
    :"<div class='empty-card'><h3>"+h(T("No reports yet"))+"</h3><p>"+h(T("When something does not work or you have an idea, tell us with “Report a problem” in the account menu."))+"</p></div>";
  const m=modalShell(T("My reports"),body+"<div class='btn-row'><button class='btn small' id='mrNew'>＋ "+h(T("New report"))+"</button>"+(SUP.wa?"<a class='btn small ghost' target='_blank' rel='noopener noreferrer' id='mrWa'>"+h(T("WhatsApp support"))+"</a>":"")+"</div>",{ok:T("Close"),wide:true,cancel:false}); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close); $("#mrNew").onclick=()=>{ m.close(); fbForm(); }; if($("#mrWa")) $("#mrWa").href=supWaLink();
  m.box.querySelectorAll("[data-fbs]").forEach(b=>b.onclick=()=>guard(async()=>{ const id=b.dataset.fbs; const inp=m.box.querySelector("[data-fbf='"+id+"']"); const t=inp.value.trim(); if(!t) return; const x=MYFB.find(y=>y.id===id); if(!x) return;
    const upd={replies:(x.replies||[]).concat([{by:"user",text:t.slice(0,2000),at:Date.now()}]),adminUnread:true}; try{ await supDb().doc("u/"+uid+"/fb/"+id).update(upd); }catch(e){ if(e&&typeof e==="object") e.__op="write"; throw e; } Object.assign(x,upd); try{ await supDb().doc("u/"+uid).update({fbAt:Date.now()}); }catch(e){} m.close(); myReports(); toast(T("Sent")); }));
  const un=MYFB.filter(x=>x.unread); if(un.length){ un.forEach(x=>{ x.unread=false; supDb().doc("u/"+uid+"/fb/"+x.id).update({unread:false}).catch(()=>{}); }); paintSupBadges(); }
}
/* ---------- what's new ---------- */
//@{full
function whatsNew(){ const cur=RELEASES[0];
  const body="<div class='wn'><p class='wn-v'>"+h(T("Version {0}").replace("{0}",verLabel(cur.v)))+"</p><ul class='wn-l'>"+cur.items.map(t=>"<li>"+h(T(t))+"</li>").join("")+"</ul>"+
    RELEASES.slice(1).map(r=>"<details class='wn-old'><summary>"+h(T("Version {0}").replace("{0}",verLabel(r.v)))+"</summary><ul class='wn-l'>"+r.items.map(t=>"<li>"+h(T(t))+"</li>").join("")+"</ul></details>").join("")+
    "<p class='hint'>"+h(T("Something not working as expected? Use “Report a problem” in the account menu."))+"</p></div>";
  const m=modalShell(T("What's new"),body,{ok:T("Got it"),cancel:false}); m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close);
  try{ localStorage.setItem("babyVerSeen",String(APP_VER)); }catch(e){} }
function maybeWhatsNew(){ let seen=0; try{ seen=+(localStorage.getItem("babyVerSeen")||0); }catch(e){ return; }
  if(seen>=APP_VER) return; if(!profile||!projects.length||Date.now()-num(profile.createdAt)<36e5){ try{ localStorage.setItem("babyVerSeen",String(APP_VER)); }catch(e){} return; }
  setTimeout(()=>{ if(document.querySelector(".modal-ov")||view==="worker") return; whatsNew(); },1400); }
//@}
/* ---------- badges, footer, account menu ---------- */
//@{full
const GUIDE_URL="https://claude.ai/artifact/VQXfwT9duGP7fquoXKvcvW";
//@}

function paintSupBadges(){
  const ab=document.querySelector("#tbActions [data-act=admin]"); if(ab){ let n=ab.querySelector(".sup-n"); if(supOpen>0){ if(!n){ n=document.createElement("span"); n.className="sup-n"; ab.appendChild(n); } n.textContent=supOpen; ab.title=T("New reports from users")+": "+supOpen; } else if(n) n.remove(); }
  const acc=document.querySelector("[data-act=account]"); if(acc){ let d=acc.querySelector(".acc-dot"); const u=myUnread(); if(u){ if(!d){ d=document.createElement("span"); d.className="acc-dot"; acc.appendChild(d); } d.title=T("New answer from support"); } else if(d) d.remove(); }
//@{full
  const f=document.querySelector("footer.foot"); if(f&&!f.querySelector(".foot-ver")){ const s=document.createElement("span"); s.className="foot-ver"; s.innerHTML="v"+verLabel(APP_VER)+" · <button class='linkbtn' data-act='whatsNew'>"+h(T("What's new"))+"</button> · <button class='linkbtn' data-act='reportProblem'>"+h(T("Report a problem"))+"</button> · <a class='linkbtn' href='"+GUIDE_URL+"' target='_blank' rel='noopener noreferrer'>"+h(T("User guides (PDF)"))+"</a>"; f.appendChild(s); }
//@}
//@{boq
  const f=document.querySelector("footer.foot"); if(f&&!f.querySelector(".foot-ver")){ const s=document.createElement("span"); s.className="foot-ver"; s.innerHTML="v"+verLabel(APP_VER)+" · <button class='linkbtn' data-act='reportProblem'>"+h(T("Report a problem"))+"</button>"; f.appendChild(s); }
//@}
}
{ const _r=render; render=function(){ _r(); try{ paintSupBadges(); }catch(e){} }; }
async function countAdminOpen(){ if(!isOwnerUser) return; try{ const s=await db.collection("u").get(); supOpen=s.docs.reduce((a,d)=>a+num(d.data().fbOpen),0)+s.docs.filter(d=>{ const x=d.data(); return x.fbAt&&x.fbAt>(+localStorage.getItem("babyAdmSeen")||0)&&!num(x.fbOpen); }).length; }catch(e){} paintSupBadges(); }
//@{full
{ const _cb=continueBoot; continueBoot=async function(){ const r=await _cb.apply(this,arguments); try{ await loadSupport(); }catch(e){} setTimeout(()=>{ loadMyFb(); countAdminOpen(); },1500); try{ maybeWhatsNew(); }catch(e){} return r; }; }
//@}
//@{boq
{ const _cb=continueBoot; continueBoot=async function(){ const r=await _cb.apply(this,arguments); try{ await loadSupport(); }catch(e){} return r; }; }
//@}
// account menu: new items (the menu is built in openAccountMenu; we add ours just before "Sign out")
{ const _om=openAccountMenu; openAccountMenu=function(btn){ _om(btn); const m=document.getElementById("accMenu"); if(!m) return; const sep=m.querySelector(".am-sep"); if(!sep) return;
  const ic=p=>"<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>"+p+"</svg>";
  const u=myUnread(); let s="<div class='am-sep'></div>";
  if(profile) s+="<button role='menuitem' data-am2='report'>"+ic("<path d='M12 9v4M12 17h.01'/><path d='M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z'/>")+h(T("Report a problem"))+"</button>";
//@{full
  if(profile) s+="<button role='menuitem' data-am2='mine'>"+ic("<path d='M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z'/>")+h(T("My reports"))+(u?"<span class='am-badge'>"+u+"</span>":"")+"</button>";
//@}
  if(SUP.wa) s+="<a role='menuitem' class='am-a' target='_blank' rel='noopener noreferrer' data-am2='wa'>"+ic("<path d='M3 21l1.7-5A8.5 8.5 0 1112 20.5a8.4 8.4 0 01-4-1z'/><path d='M9 9.5c.5 2 2.5 4 4.5 4.5l1-1.2 2 .9c-.3 1.2-1.3 1.8-2.4 1.6C11 14.6 9.4 13 8.7 10.2 8.5 9.1 9.1 8.1 10.3 7.8l.9 2z'/>")+h(T("WhatsApp support"))+"</a>";
//@{full
  s+="<a role='menuitem' class='am-a' target='_blank' rel='noopener noreferrer' data-am2='guide' href='"+GUIDE_URL+"'>"+ic("<path d='M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5z'/><path d='M4 19.5A2.5 2.5 0 006.5 22H20v-5'/>")+h(T("User guides (PDF)"))+"</a>";
//@}
//@{full
  s+="<button role='menuitem' data-am2='new'>"+ic("<path d='M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z'/>")+h(T("What's new"))+"</button><div class='am-ver'>B.A.B.Y Engineering · "+h(T("Version {0}").replace("{0}",verLabel(APP_VER)))+"</div>";
//@}
//@{boq
  s+="<div class='am-ver'>B.A.B.Y BOQ · "+h(T("Version {0}").replace("{0}",verLabel(APP_VER)))+"</div>";
//@}
  sep.insertAdjacentHTML("beforebegin",s); const wa=m.querySelector("[data-am2=wa]"); if(wa) wa.href=supWaLink();
//@{full
  m.querySelectorAll("[data-am2]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); const k=b.dataset.am2; if(k==="guide"){ setTimeout(closeAccountMenu,0); return; } closeAccountMenu(); if(k==="report") fbForm(); else if(k==="mine") myReports(); else if(k==="new") whatsNew(); }));
//@}
//@{boq
  m.querySelectorAll("[data-am2]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); const k=b.dataset.am2; closeAccountMenu(); if(k==="report") fbForm(); }));
//@}
  { const r=btn.getBoundingClientRect(); const mb=m.getBoundingClientRect(); if(mb.bottom>innerHeight-8){ m.style.maxHeight=(innerHeight-r.bottom-16)+"px"; m.style.overflow="auto"; } } }; }
/* ---------- admin: reports, errors, support settings ---------- */
async function loadAdminReports(){ ADM_FB=[]; ADM_ERR=[];
  await Promise.all(adminUsers.filter(u=>u.fbAt||u.errAt).map(async u=>{
    if(u.fbAt){ try{ const s=await db.collection("u/"+u.id+"/fb").get(); s.docs.forEach(d=>ADM_FB.push(Object.assign({id:d.id,uid:u.id,uname:u.username,uName:u.name},d.data()))); }catch(e){} }
    if(u.errAt){ try{ const s=await db.collection("u/"+u.id+"/err").get(); s.docs.forEach(d=>ADM_ERR.push(Object.assign({id:d.id,uid:u.id,uname:u.username},d.data()))); }catch(e){} } }));
  ADM_FB.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)); ADM_ERR.sort((a,b)=>(b.at||0)-(a.at||0));
  supOpen=ADM_FB.filter(x=>x.status==="new"||x.adminUnread).length; try{ localStorage.setItem("babyAdmSeen",String(Date.now())); }catch(e){} }
{ const _oa=openAdmin; openAdmin=async function(){ await _oa(); if(view!=="admin") return; await loadAdminReports(); render(); }; }
function errGroups(){ const g={}; ADM_ERR.forEach(e=>{ const k=e.msg; (g[k]=g[k]||{msg:k,list:[],users:new Set(),vers:new Set()}); g[k].list.push(e); g[k].users.add(e.uname); if(e.ctx&&e.ctx.ver) g[k].vers.add(e.ctx.ver); }); return Object.values(g).sort((a,b)=>b.list[0].at-a.list[0].at); }
function admRepBody(){
  if(admRep==="errors"){ const gs=errGroups();
    if(!gs.length) return "<div class='empty-card'><h3>"+h(T("No errors recorded"))+"</h3><p>"+h(T("When something fails on a user's screen it appears here automatically, even if they do not report it."))+"</p></div>";
    return "<p class='hint'>"+h(T("Errors are grouped by message. Clear a group once it is fixed."))+"</p>"+gs.map((g,i)=>{ const e=g.list[0]; const c=e.ctx||{}; return "<div class='card fb-c'><div class='fb-h'><b class='num'>×"+g.list.length+"</b><code class='er-m'>"+h(g.msg)+"</code><span class='grow'></span><button class='btn small ghost' data-act='admErrClear' data-i='"+i+"'>"+h(T("Clear"))+"</button></div>"+
      "<span class='muted small'>"+h(T("Users")+": "+[...g.users].map(u=>"@"+u).join(", ")+" · "+T("last")+" "+fmtWhen(e.at)+" · v"+[...g.vers].map(verLabel).join(", v"))+"</span><span class='small'>"+h(T("Screen")+": "+[c.view,c.tab,c.sc,c.wkTab].filter(Boolean).join(" › ")+(c.project?" · "+c.project:"")+(c.lang?" · "+c.lang:"")+(c.screen?" · "+c.screen:""))+"</span>"+
      (e.stack?"<details class='fb-det'><summary>"+h(T("Technical details"))+"</summary><pre>"+h(e.stack)+"</pre></details>":"")+"</div>"; }).join(""); }
  const list=ADM_FB.filter(x=>admFbF==="all"||(admFbF==="new"?(x.status==="new"||x.adminUnread):x.status===admFbF));
  let s="<div class='card sup-set'><div class='card-h'><h3>"+h(T("Support contact"))+"</h3></div><div class='row-fields'><label class='fld'><span>"+h(T("WhatsApp number for support"))+"</span><input id='supWa' inputmode='tel' value='"+h(SUP.wa)+"' placeholder='+964 750 123 4567'></label><label class='fld'><span>"+h(T("Name shown on replies"))+"</span><input id='supName' value='"+h(SUP.name)+"' placeholder='"+h(T("Support team"))+"'></label><button class='btn' data-act='supSave'>"+h(T("Save"))+"</button></div><p class='hint'>"+h(T("Everyone sees a “WhatsApp support” link in the account menu when a number is set. Only you can change it."))+"</p></div>";
  s+="<div class='seg'>"+[["new","New"],["working","Working on it"],["fixed","Fixed"],["all","All"]].map(f=>"<button class='"+(admFbF===f[0]?"on":"")+"' data-act='admFbF' data-v='"+f[0]+"'>"+h(T(f[1]))+" <span class='num'>"+(f[0]==="all"?ADM_FB.length:f[0]==="new"?ADM_FB.filter(x=>x.status==="new"||x.adminUnread).length:ADM_FB.filter(x=>x.status===f[0]).length)+"</span></button>").join("")+"</div>";
  if(!list.length) return s+"<div class='empty-card'><h3>"+h(T("Nothing here"))+"</h3><p>"+h(T("Reports from users appear here, newest first."))+"</p></div>";
  return s+list.map(x=>{ const st=FB_ST[x.status]||FB_ST.new; const ty=FB_TY[x.type||"problem"]; const c=x.ctx;
    return "<div class='card fb-c"+(x.adminUnread?" unread":"")+"'><div class='fb-h'><span>"+ty[0]+"</span><b>"+h(T(ty[1]))+"</b><button class='lnk' data-act='adminUser' data-id='"+h(x.uid)+"'>@"+h(x.uname)+"</button><span class='muted small'>"+h((x.uName||"")+" · "+fmtWhen(x.createdAt)+" · v"+(x.ver?verLabel(x.ver):"?"))+"</span><span class='grow'></span>"+
      "<select data-chg='admFbSt' data-uid='"+h(x.uid)+"' data-id='"+h(x.id)+"' aria-label='"+h(T("Status"))+"'>"+Object.keys(FB_ST).map(k=>"<option value='"+k+"'"+(x.status===k?" selected":"")+">"+h(T(FB_ST[k][1]))+"</option>").join("")+"</select></div>"+
      "<p class='fb-t'>"+h(x.text)+"</p>"+(x.expect?"<p class='small'><b>"+h(T("Expected"))+":</b> "+h(x.expect)+"</p>":"")+photoGrid(x.shots)+
      (c?"<details class='fb-det'><summary>"+h(T("Technical details"))+"</summary><pre>"+h(ctxText(c)+((x.errs||[]).length?"\n\n"+T("Recent errors")+":\n"+x.errs.map(e=>"• "+e.msg+(e.stack?"\n"+e.stack.split("\n").slice(0,4).join("\n"):"")).join("\n"):""))+"</pre></details>":"")+
      fbThread(x)+"<div class='fb-rep'><textarea rows='2' data-fbr='"+h(x.id)+"' placeholder='"+h(T("Write a reply to the user…"))+"'></textarea><button class='btn small' data-act='admFbReply' data-uid='"+h(x.uid)+"' data-id='"+h(x.id)+"'>"+h(T("Send reply"))+"</button></div></div>"; }).join("");
}
async function admFbUpdate(x,upd){ await db.doc("u/"+x.uid+"/fb/"+x.id).update(upd); Object.assign(x,upd); const open=ADM_FB.filter(y=>y.uid===x.uid&&y.status==="new").length; try{ await db.doc("u/"+x.uid).update({fbOpen:open}); }catch(e){} supOpen=ADM_FB.filter(y=>y.status==="new"||y.adminUnread).length; }
{ const _ra=renderAdmin; renderAdmin=function(){ const s=_ra(); if(adminSel) return s; const n=ADM_FB.filter(x=>x.status==="new"||x.adminUnread).length, ne=errGroups().length;
  const seg="<div class='seg adm-seg'><button class='"+(admRep==="accounts"?"on":"")+"' data-act='admRep' data-v='accounts'>"+h(T("Accounts"))+"</button><button class='"+(admRep==="reports"?"on":"")+"' data-act='admRep' data-v='reports'>"+h(T("Reports"))+(n?" <span class='sup-n'>"+n+"</span>":"")+"</button><button class='"+(admRep==="errors"?"on":"")+"' data-act='admRep' data-v='errors'>"+h(T("Errors"))+(ne?" <span class='num'>("+ne+")</span>":"")+"</button></div>";
  const i=s.indexOf("</section>"); const head=i>0?s.slice(0,i+10):""; if(admRep==="accounts") return head+seg+(i>0?s.slice(i+10):s); return head+seg+admRepBody(); }; }
//@{full
Object.assign(ACT,{ reportProblem:()=>fbForm(), whatsNew:()=>whatsNew(), myReports:()=>myReports(),
//@}
//@{boq
Object.assign(ACT,{ reportProblem:()=>fbForm(), myReports:()=>myReports(),
//@}
  admRep:d=>{ admRep=d.v; render(); }, admFbF:d=>{ admFbF=d.v; render(); },
  admFbReply:async d=>{ const x=ADM_FB.find(y=>y.id===d.id&&y.uid===d.uid); if(!x) return; const ta=document.querySelector("[data-fbr='"+d.id+"']"); const t=ta&&ta.value.trim(); if(!t) return toast(T("Write the reply first"));
    const replies=(x.replies||[]).concat([{by:"admin",text:t.slice(0,3000),at:Date.now()}]); await admFbUpdate(x,{replies,unread:true,adminUnread:false,status:x.status==="new"?"working":x.status}); render(); toast(T("Reply sent")); },
  admErrClear:async d=>{ const g=errGroups()[+d.i]; if(!g) return; for(const e of g.list){ try{ await db.doc("u/"+e.uid+"/err/"+e.id).delete(); }catch(x){} } ADM_ERR=ADM_ERR.filter(e=>e.msg!==g.msg); render(); toast(T("Cleared")); },
  supSave:async()=>{ const wa=document.getElementById("supWa").value.trim(), nm=document.getElementById("supName").value.trim(); if(wa&&waDigits(wa).length<8) return toast(T("Enter the full number with country code, e.g. +964 750 123 4567")); SUP={wa,name:nm}; await db.doc("cfg/app").set({wa,name:nm,updatedAt:Date.now()}); render(); toast(T("Saved")); } });
Object.assign(CHG,{ admFbSt:async el=>{ const x=ADM_FB.find(y=>y.id===el.dataset.id&&y.uid===el.dataset.uid); if(!x) return; await admFbUpdate(x,{status:el.value,adminUnread:false,unread:true}); render(); } });
["reportProblem","whatsNew","myReports","admRep","admFbF","admFbReply","admErrClear","supSave"].forEach(a=>RO_ACTS.add(a)); RO_CHG.add("admFbSt");
