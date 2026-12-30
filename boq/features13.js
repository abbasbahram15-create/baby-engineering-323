/* ============================================================
   v27 — works on poor internet
   · every save is tried; if the connection is down or too slow it is
     kept on this device and sent automatically when the signal returns
   · new records get their id on the device, so a save can be retried
     safely without making duplicates
   · the rules of the waiting list are in oq_core.js; here are its ties
     to the page: network, badge, messages, the Connection window
   · the site data last loaded stays readable while offline
   ============================================================ */
const oqId=()=>{ const a=new Uint8Array(16); crypto.getRandomValues(a); const c="abcdefghijkmnpqrstuvwxyz23456789"; return "o"+Array.from(a,b=>c[b%c.length]).join(""); };
const netErr=e=>saveErr(e)==="net";   // rules_core.js: how the answers are told apart
const readErr=e=>netErr(e)||saveErr(e)==="signin";   // nothing can be read now, but the copy on this device can
const withTO=(p,ms,late)=>new Promise((res,rej)=>{ const t=setTimeout(()=>{ rej(new Error("timeout")); if(late) late(); },ms); p.then(v=>{ clearTimeout(t); res(v); },e=>{ clearTimeout(t); rej(e); }); });
const CACHE_OK=p=>/^w\//.test(p)||(uid&&(p==="u/"+uid||p==="u/"+uid+"/p"));
function cPut(path,val){ if(!CACHE_OK(path)) return; try{ const s=JSON.stringify(val); if(s.length<1500000) localStorage.setItem("babyC_"+path,s); }catch(e){} }
function cGet(path){ try{ const s=localStorage.getItem("babyC_"+path); return s?JSON.parse(s):null; }catch(e){ return null; } }
const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
function docSnap(exists,data){ return {exists,data:()=>clone(data)}; }
function colSnap(list){ return {docs:list.map(x=>({id:x.id,exists:true,data:()=>clone(x.data)}))}; }
// ---------- what the server held last ----------
// The stored copies follow every change the server took (also one from the list): without signal the person sees what he sent. The records of the open project are remembered while it is open: Undo needs them without signal
const seen={root:null,m:new Map(),cols:new Set()}, tookLog=[]; let tookN=0;
const seenOk=p=>{ if(!projRoot) return false; if(seen.root!==projRoot){ seen.root=projRoot; seen.m.clear(); seen.cols.clear(); } return p===projRoot||p.indexOf(projRoot+"/")===0&&!/^\/(log|versions)(\/|$)/.test(p.slice(projRoot.length)); };
function tookIn(o){ const n=o.path.lastIndexOf("/"), col=o.path.slice(0,n), id=o.path.slice(n+1), gone=o.op==="delete";
  if(CACHE_OK(o.path)){ const c=cGet(o.path); if(c) cPut(o.path,{exists:!gone,data:OQ.over(o,c.data)}); }
  if(CACHE_OK(col)){ const L=cGet(col), i=Array.isArray(L)?L.findIndex(x=>x.id===id):-1; if(i>=0){ if(gone) L.splice(i,1); else L[i].data=OQ.over(o,L[i].data); cPut(col,L); } else if(Array.isArray(L)&&o.op==="set"){ L.push({id,data:o.data}); cPut(col,L); } }
  if(seenOk(o.path)){ if(o.op!=="update") seen.m.set(o.path,JSON.stringify(gone?null:o.data)); else if(seen.m.has(o.path)) seen.m.set(o.path,JSON.stringify(OQ.over(o,JSON.parse(seen.m.get(o.path))))); } }
// an answer of the server; what it took after the question was asked is put on top (n0 = tookN at that moment)
function heard(path,val,n0){ cPut(path,val); if(Array.isArray(val)){ if(seenOk(path+"/x")){ seen.cols.add(path); val.forEach(x=>seen.m.set(path+"/"+x.id,JSON.stringify(x.data))); } } else if(seenOk(path)) seen.m.set(path,JSON.stringify(val.exists?val.data:null));
  tookLog.forEach(x=>{ if(x.n>=n0&&(x.o.path===path||x.o.path.slice(0,x.o.path.lastIndexOf("/"))===path)) tookIn(x.o); }); }
function lastSeen(path){ if(!seenOk(path)) return null; const s=seen.m.get(path); if(s!==undefined){ const d=JSON.parse(s); return {exists:d!==null,data:d}; } return seen.cols.has(path.slice(0,path.lastIndexOf("/")))?{exists:false,data:null}:null; }
// ---------- the list ----------
let rawDb=null, nfT=0, oqOwe=null, freedAt=0;
const GATE=()=>typeof WEB_GATE==="undefined"?null:WEB_GATE;
const OQ=oqMake({ tab:oqId().slice(1,9), uid:()=>uid, now:()=>Date.now(), random:Math.random, wait:ms=>new Promise(r=>setTimeout(r,ms)), saveErr:e=>saveErr(e), online:()=>navigator.onLine,
  storage:{get length(){ return localStorage.length; },key:i=>localStorage.key(i),getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),removeItem:k=>localStorage.removeItem(k)},
  locks:typeof navigator.locks==="object"&&navigator.locks&&navigator.locks.request?navigator.locks:null,
  // the online store can give up a save that takes too long, so that it does not arrive after a later one
  send:o=>{ if(!rawDb) return Promise.reject(new Error("offline")); const ref=rawDb.doc(o.path), c=rawDb.abortable===true&&typeof AbortController!=="undefined"?new AbortController():null, a=o.op==="delete"?[]:[clone(o.data)]; if(c) a.push(c.signal);
    const go=async()=>{ try{ return await ref[o.op](...a); }catch(e){ if(o.op!=="update"||!oqMade(o.path)||netErr(e)||(await ref.get()).exists) throw e; return ref.set(...a); } }; return withTO(go(),15000,()=>{ if(c) c.abort(); }); },
  // what the server holds now, for "Try again"; what it has taken goes into the copies on this device
  peek:async o=>{ if(!rawDb) throw new Error("offline"); const s=await withTO(rawDb.doc(o.path).get(),12000); return s.exists?clone(s.data()):null; }, took:o=>{ tookLog.push({n:tookN++,o}); if(tookLog.length>300) tookLog.shift(); tookIn(o); },
  // who is signed in now (null = not known, "" = nobody)
  who:async direct=>{ if(GATE()) return GATE().who(); if(direct||!userCap) return uid; try{ return await withTO(userCap.id(),3000)||null; }catch(e){ return null; } },
  renew:async()=>GATE()?GATE().renew():"gone", account:async e=>GATE()?GATE().account(e,uid):"open",
  changed:()=>oqChanged(), soon:()=>netFlushSoon(), onFull:()=>{ if(!document.querySelector(".oq-msg.full")) oqMsg("full","This phone's storage is full. Your last changes are kept only while this page stays open. Do not close it until the signal returns."); },
  onFreed:()=>{ if(Date.now()-freedAt<60000) return; freedAt=Date.now(); toast(T("Offline copies of site data were removed from this phone to make room for your unsent work.")); },
  onState:(st,was)=>{ if(!st||st===was) return; if(GATE()) GATE().stopped(st); else oqMsg("state",oqStateText(st)); }, onDone:oqDone, onElsewhere:o=>{ if(oqHere(o)){ oqOwe=openPlace(); oqChanged(); } } });
const oqStateText=st=>st==="signin"?(GATE()?"Your sign-in has run out. Your work is kept on this computer and is sent after you sign in.":"Please sign in to Claude again, then reload this page. Your work is kept on this device."):st==="other"?"Another person is signed in on this device now. Reload this page.":"Your account cannot save at the moment. Your work is kept on this device. Contact the owner of the app.";
// a red message under the top bar; the one about the full storage stays until everything is written down
function oqMsg(kind,text){ document.querySelectorAll(".oq-msg."+kind).forEach(x=>x.remove()); const el=document.createElement("div"); el.className="oq-msg "+kind; el.setAttribute("role","alert"); el.innerHTML="<span>"+h(T(text))+"</span>"; const x=document.createElement("button"); x.className="icon-btn"; x.setAttribute("aria-label",T("Close")); x.textContent="×"; x.onclick=()=>el.remove(); el.append(x); document.body.appendChild(el); if(kind!=="full") setTimeout(()=>el.remove(),15000); }
// does the change belong to the project or site that is open?
//@{full
const oqHere=o=>{ const w=view==="worker"&&wk?wk.key:P&&P.siteKey, r=view==="worker"?"":P&&projRoot; return !!openPlace()&&!!(r&&(o.path===r||o.path.indexOf(r+"/")===0)||w&&o.path.indexOf("w/"+w+"/")===0); };
//@}
//@{boq
const oqHere=o=>!!openPlace()&&(o.path===projRoot||o.path.indexOf(projRoot+"/")===0);
//@}
function oqChanged(){ if(!OQ.unkept) document.querySelectorAll(".oq-msg.full").forEach(x=>x.remove()); if(!OQ.state) document.querySelectorAll(".oq-msg.state").forEach(x=>x.remove()); paintNet(); if(netWin) netWin();
  if(oqOwe&&!OQ.waiting.length){ rlOwed=oqOwe; oqOwe=null; payReload(); } }   // the screen shows again what is saved, once the list is through
function oqDone(r){ if(r.sent){ toast(T("Sent {0} saved changes").replace("{0}",r.sent)); netOnline=true; }
//@{full
  if(r.sent&&!OQ.length) restClear();
//@}
  if(r.bad.length) setTimeout(()=>toast(T(r.bad.length===1?"1 change could not be saved. Tap the connection badge to see it.":"{0} changes could not be saved. Tap the connection badge to see them.").replace("{0}",r.bad.length)),r.sent?2300:0);
  if(r.ask.length&&!netWin) toast(T("A change was not sent because the record was changed later. Tap the connection badge to see it."));
  if(r.bad.concat(r.re,r.ask).some(oqHere)) oqOwe=openPlace(); oqChanged(); }
// no answer: the stored copy with the waiting changes over it. Without a stored copy the answer holds only what waits here and says so (queueOnly); an answer from the stored copy says so too (kept);
// a list of the site is then not answered at all: the site app keeps the list it shows (siteKept)
function wrapQueue(raw){
  if(!raw||raw.__q) return raw;
  const pass=(t,k)=>{ const v=t[k]; return typeof v==="function"?v.bind(t):v; };
  let oldSaw=null;   // asked twice in a row, by the handler and then by Undo: one answer is enough
  const docW=path=>{ const ref=raw.doc(path); return new Proxy({},{get(_,k){
    // after the data {how:{…}} may follow (write in oq_core.js) and, last, the question of Undo for the old value. delete({draft:1}): only while it is a draft (oqPaper)
    if(k==="set"||k==="update"||k==="delete") return (...a)=>{ const is=x=>x&&typeof x==="object", how=(k==="delete"?a:a.slice(1)).find(x=>is(x)&&x.how); return OQ.write(path,k,k==="delete"?a.find(x=>is(x)&&x!==how)||null:a[0],a.find(x=>typeof x==="function"),how&&how.how); };
    // the record as it is before the change "till" (or now), for Undo: null = there is none, undefined = not known. near: only from what this page knows. how.server: the server said so, just now
    if(k==="old") return async(till,near,how)=>{ let c=oldSaw&&oldSaw.path===path&&oldSaw.n===tookN&&Date.now()-oldSaw.at<1000&&navigator.onLine&&netOnline?oldSaw.c:null; if(!c&&!near&&navigator.onLine&&netOnline) try{ const n=tookN, s=await withTO(ref.get(),12000); c={exists:!!s.exists,data:s.exists?s.data():null}; heard(path,c,n); oldSaw={path,n,at:Date.now(),c}; }catch(e){ if(!netErr(e)) throw e; goneOffline(); }
      if(c&&how) how.server=true; if(!c) c=lastSeen(path); if(!c&&!OQ.onDoc(path).some(o=>o.op!=="update"&&(!till||o.id<till))) return undefined; const p=OQ.pendDoc(path,c,till); return p.ex?p.d:null; };
    if(k==="get") return async()=>{ try{ const n=tookN, s=await withTO(ref.get(),12000); heard(path,{exists:!!s.exists,data:s.exists?s.data():null},n); if(!OQ.onDoc(path).length) return s; const p=OQ.pendDoc(path,{exists:!!s.exists,data:s.exists?s.data():null}); return docSnap(p.ex,p.d); }
      catch(e){ if(!readErr(e)) throw e; const c=cGet(path), L=OQ.onDoc(path); if(!c&&(!L.length||/^w\//.test(path)&&!L.some(o=>o.op==="set"))) throw e; const p=OQ.pendDoc(path,c); if(netErr(e)) goneOffline(); return Object.assign(docSnap(p.ex,p.d),c?{kept:true}:{queueOnly:true}); } };
    return pass(ref,k); }}); };
  const colW=path=>{ const ref=raw.collection(path); return new Proxy({},{get(_,k){
    if(k==="add") return async d=>{ const id=oqId(); await OQ.write(path+"/"+id,"set",d); return {id}; };
    if(k==="doc") return id=>docW(path+"/"+id);
    if(k==="get") return async()=>{ try{ const n=tookN, s=await withTO(ref.get(),15000); const list=s.docs.map(x=>({id:x.id,data:x.data()})); heard(path,list,n); if(!OQ.onCol(path).length) return s; return colSnap(OQ.pendCol(path,list)); }
      catch(e){ if(!readErr(e)) throw e; const c=cGet(path); if(!c&&(!OQ.onCol(path).length||/^w\//.test(path))) throw e; if(netErr(e)) goneOffline(); return Object.assign(colSnap(OQ.pendCol(path,c||[])),c?{kept:true}:{queueOnly:true}); } };
    return pass(ref,k); }}); };
  const w=new Proxy({},{get(_,k){ if(k==="__q") return true; if(k==="__raw") return raw; if(k==="doc") return docW; if(k==="collection") return colW; return pass(raw,k); }});
  return w;
}
// a read that got no answer from the server and that nothing on the device can answer
const noAnswer=()=>Object.assign(new Error("offline"),{__op:"read"});
// the open project after something was added to it: without an answer the lists in memory, with the waiting changes over them
async function loadChanged(){ try{ await loadProjectData(); }catch(e){ if(!netErr(e)) throw e; listsNear(); } }
function listsNear(){ [floors,units,rooms,items]=[["floors",floors],["units",units],["rooms",rooms],["lineItems",items]].map(([n,L])=>OQ.pendCol(projRoot+"/"+n,L.map(x=>({id:x.id,data:x}))).map(x=>Object.assign({id:x.id},x.data)).sort(bySort)); }
async function netFlush(){ if(rawDb&&uid) await OQ.flush(); }
function netFlushSoon(){ clearTimeout(nfT); nfT=setTimeout(netFlush,4000); }
// a list of the site could not be read: what is on the screen stays, and the person is told
let missAt=0; function siteKept(e,old){ if(view==="worker"&&netErr(e)&&Date.now()-missAt>4000){ missAt=Date.now(); errToast(e); } return old||[]; }
let netOnline=navigator.onLine; function goneOffline(){ if(netOnline){ netOnline=false; paintNet(); } }
const num0=(t,n)=>h(T(t)).replace("{0}","<b class='num'>"+n+"</b>");
function paintNet(){ let b=document.getElementById("netBtn"); const off=!navigator.onLine||!netOnline, n=OQ.waiting.length, bad=OQ.bad.length, st=OQ.state, show=off||n>0||bad>0||OQ.unkept>0||!!st; if(!b){ if(!show) return; const acc=document.querySelector("[data-act=account]"); if(!acc) return; b=document.createElement("button"); b.id="netBtn"; b.className="net-b"; b.setAttribute("data-act","netInfo"); acc.parentNode.insertBefore(b,acc); }
  b.hidden=!show; if(!show) return; const red=bad||st||OQ.unkept, part=[];
  if(st==="signin") part.push(h(T("Sign in again"))); else if(OQ.unkept); else if(off) part.push("<span class='nb-dot'></span>"+h(T("Offline"))); else if(n) part.push("<span class='nb-spin'></span>"+h(T("Sending")));
  if(n&&!OQ.unkept) part.push("<b class='num'>"+n+"</b> "+h(T("waiting"))); if(OQ.unkept) part.push(h(T("not kept on this phone"))); if(bad) part.push(num0("{0} not saved",bad));
  b.className="net-b"+(red?" bad":(off?" off":"")+(n?" wait":"")); b.innerHTML="<span class='nb-t'>"+part.join(" · ")+"</span>";
  b.title=T(st?oqStateText(st):bad?"Some changes were not saved. Tap to see them.":off?"No connection. Your work is kept on this device and sent when the signal returns.":"Sending your saved changes…"); }
const oqLabel=p=>{ const seg=p.split("/"); const col=seg[seg.length-2]||""; return T({r:"Daily report",s:"Store",att:"Attendance",qc:"Inspection",df:"Defect",sf:"Safety",bq:"Request to add to the bill",rfi:"RFI",sub:"Material approval",receipts:"Money received",expenses:"Expense",purchases:"Purchase",lineItems:"Bill item",rooms:"Room",wagePays:"Wage payment",workers:"Worker",tasks:"Task",log:"Activity"}[col]||"Change"); };
const oqTime=t=>{ const hm=dFmt(t,{hour:"2-digit",minute:"2-digit"}); return new Date(t).toDateString()===new Date().toDateString()?hm:fmtDate(t)+" "+hm; };
const oqWords=o=>{ const d=o.data||{}, k=["name","title","item","mat","subject","text","desc","description","work","note","notes","reason"].find(k=>typeof d[k]==="string"&&d[k].trim()); return k?d[k].trim().replace(/\s+/g," ").slice(0,90):""; };
// numbers, with the names of the form they were typed in
const OQ_NAMES={lengthM:"Length (m)",widthM:"Width (m)",wallHeightM:"Wall height (m)",heightM:"Height (m)",floorAreaM2:"Floor area (m²)",wallPerimeterM:"Perimeter (m)",qty:"Quantity",quantity:"Quantity",vol:"Quantity",price:"Price",unitCost:"Price",labourRate:"Labour rate",wastagePct:"Waste %",amount:"Amount",total:"Amount",rate:"Rate",wage:"Daily wage",pct:"Progress",progress:"Progress",days:"Days",workers:"Workers",date:"Date"};
const oqVals=o=>Object.entries(oqTyped(o)).filter(([k,v])=>OQ_NAMES[k]&&v!==""&&v!=null&&(typeof v==="number"||typeof v==="string"&&v.length<40)).slice(0,4).map(([k,v])=>T(OQ_NAMES[k])+": "+oqSaid(v)).join(" · ");
// what the person wrote, for Copy: the values with their names, without marks of the app
const oqText=o=>oqLabel(o.path)+" · "+oqTime(o.t)+"\n"+Object.entries(oqTyped(o)).filter(([k,v])=>v!=null&&v!==""&&!/^(id|uid|by|key|sortOrder)$|(Id|At|Key|Hash)$/.test(k)).map(([k,v])=>(OQ_NAMES[k]?T(OQ_NAMES[k]):k)+": "+(typeof v==="object"?JSON.stringify(v):v)).join("\n");
let netWin=null;
// the record was changed after this change was entered: what the person typed, and what is saved now
const oqSaid=v=>typeof v==="number"||typeof v==="string"&&v.length<200&&!/^(data:|https?:)/.test(v)?T({p:"Present",h:"Half day",a:"Absent"}[v]||String(v)):typeof v==="boolean"?T(v?"Yes":"No"):null;
function oqAskHtml(o){ if(SHUT[o.ask]) return h(T(SHUT[o.ask])); if(o.ask==="gone") return h(T("This record is not there any more, so the change cannot be saved. Copy it if you need it.")); const L=Object.keys(o.ask).map(k=>o.ask[k].map(v=>v===""||v==null?"—":oqSaid(v))).filter(x=>x[0]!=null&&x[1]!=null).slice(0,6), b=v=>"<b class='notr' dir='auto'>"+h(v)+"</b>";
  return h(T(o.op==="delete"?"This was changed after you deleted it. Delete it anyway?":"This was changed later. Replace it?"))+L.map(x=>"<div>"+h(T("Your entry"))+": "+b(x[0])+" · "+h(T("Saved now"))+": "+b(x[1])+"</div>").join(""); }
function netInfo(){ const m=modalShell(T("Connection"),"<div class='nq-w'></div>",{ok:T("Send now"),cancel:T("Close")}), w=m.box.querySelector(".nq-w"); let was=null, acted=false;
  const paint=()=>{ if(!w.isConnected){ netWin=null; return; } if(acted&&!OQ.bad.length&&!OQ.waiting.length&&!OQ.state){ netWin=null; return m.close(); } const off=!navigator.onLine||!netOnline, n=OQ.waiting, bad=OQ.bad, sig=[off,OQ.state,OQ.unkept,n.map(o=>o.id),bad.map(o=>o.id+(o.ask?"?":""))].join("|"); if(sig===was) return; was=sig;
    w.innerHTML="<p>"+h(T(off?"You are offline or the signal is weak. Keep working: reports, attendance, inspections and other changes are kept on this device and sent automatically when the connection returns.":"You are online."))+"</p>"+
      (OQ.state?"<p class='nq-red'>"+h(T(oqStateText(OQ.state)))+"</p>":"")+(OQ.unkept?"<p class='nq-red'>"+h(T("This phone's storage is full. Your last changes are kept only while this page stays open. Do not close it until the signal returns."))+"</p>":"")+
      (bad.length?"<h4 class='sub-h nq-h'>"+h(T("Not saved ({0})").replace("{0}",bad.length))+"</h4><ul class='nq nq-bad'>"+bad.map(o=>"<li data-id='"+h(o.id)+"'><div><b>"+h(oqLabel(o.path))+"</b> <span class='muted small'>"+h(oqTime(o.t))+"</span></div>"+((w=>w?"<div class='notr' dir='auto'>"+h(w)+"</div>":"")(oqWords(o)||oqVals(o)))+"<div class='small nq-why'>"+(o.ask?oqAskHtml(o):h(T(refusedText({message:o.why,code:o.code,status:o.status}))))+"</div>"+
        "<div class='btn-row'>"+(typeof o.ask==="string"?"":"<button type='button' class='btn small' data-q='"+(o.ask?"yes":"again")+"'>"+h(T(o.ask?(o.op==="delete"?"Delete":"Replace it"):"Try again"))+"</button>")+"<button type='button' class='btn small ghost' data-q='copy'>"+h(T("Copy"))+"</button><button type='button' class='btn small danger-ghost' data-q='del'>"+h(T(o.ask&&typeof o.ask!=="string"?"Keep what is saved":"Remove from this list"))+"</button></div></li>").join("")+"</ul>":"")+
      (n.length?"<h4 class='sub-h'>"+h(T("Waiting to send"))+" ("+n.length+")</h4><ul class='nq'>"+n.slice(0,40).map(o=>"<li><b>"+h(oqLabel(o.path))+"</b> <span class='muted small'>"+h(oqTime(o.t))+"</span></li>").join("")+"</ul><p class='hint'>"+h(T("Don't clear the browser data until these are sent. Photos need a connection to upload."))+"</p>":"<p class='hint'>"+h(T("Nothing waiting to send."))+"</p>");
    w.querySelectorAll("[data-q]").forEach(b=>b.onclick=async()=>{ const li=b.closest("li"), id=li.dataset.id, o=OQ.bad.find(x=>x.id===id); if(!o) return paint(); const q=b.dataset.q;
      if(q==="copy") return copyText(oqText(o),{select:()=>{ let ta=li.querySelector("textarea"); if(!ta){ ta=document.createElement("textarea"); ta.readOnly=true; ta.rows=4; ta.value=oqText(o); li.appendChild(ta); } ta.focus(); ta.select(); }});
      acted=true; if(q==="del") OQ.remove(id); else { w.querySelectorAll("button").forEach(x=>x.disabled=true); was=null; await OQ.retry(id,q==="yes"); paint(); } }); };
  netWin=paint; paint();
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.box.querySelector("[data-ok]").onclick=async()=>{ m.close(); netOnline=true; paintNet(); await netFlush(); if(OQ.waiting.length&&!OQ.state) toast(T("Still no connection. Will try again by itself.")); }; }
{ const _lp=loadProfile; loadProfile=async function(){ if(db&&!db.__q&&!db.__undoWrap){ rawDb=db; db=wrapQueue(db); } OQ.load(); paintNet(); if(OQ.all.length) netFlushSoon(); await _lp(); }; }
window.addEventListener("online",()=>{ netOnline=true; paintNet(); netFlush(); });
window.addEventListener("offline",()=>{ netOnline=false; paintNet(); });
window.addEventListener("storage",e=>OQ.onStorage(e));
// another tab has sent (or lost) a change: what this page remembers of that record is no longer sure
window.addEventListener("storage",e=>{ if(!e.key||e.newValue||!e.oldValue||e.key.indexOf("babyQe_")) return; try{ const p=JSON.parse(e.oldValue).path; seen.m.delete(p); seen.cols.delete(p.slice(0,p.lastIndexOf("/"))); }catch(x){} });
// asked before the page is left: a change that found no room on the device, one that waits for its turn, an action that is still saving
window.addEventListener("beforeunload",e=>{ if(OQ.atRisk||kept.length||saving){ e.preventDefault(); e.returnValue=""; } });
setInterval(()=>{ if(OQ.all.length) return netFlush(); if(!netOnline&&navigator.onLine) netOnline=true; paintNet(); },20000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden){ OQ.load(); if(OQ.all.length) netFlush(); } });
{ const _up=uploadPhotos; uploadPhotos=async function(files){ if(!navigator.onLine||!netOnline){ toast(T("Photos need a connection. The report is saved without them.")); return []; } return _up(files); }; }
Object.assign(ACT,{ netInfo:()=>netInfo() }); RO_ACTS.add("netInfo");

/* ---------------- tabs you can swipe / drag sideways ---------------- */
const CHEV=d=>"<svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2.6' stroke-linecap='round' stroke-linejoin='round'><path d='"+(d<0?"M15 5l-7 7 7 7":"M9 5l7 7-7 7")+"'/></svg>";
let hsHinted=false; try{ hsHinted=sessionStorage.getItem("babyHs")==="1"; }catch(e){}
function makeScroller(el){
  if(el.dataset.hs) return; el.dataset.hs="1";
  const wrap=document.createElement("div"); wrap.className="hs-wrap"; el.parentNode.insertBefore(wrap,el); wrap.appendChild(el); el.classList.add("hs");
  const mk=(side,dir)=>{ const b=document.createElement("button"); b.type="button"; b.className="hs-b "+side; b.tabIndex=-1; b.setAttribute("aria-hidden","true"); b.innerHTML="<span>"+CHEV(dir)+"</span>"; b.onclick=e=>{ e.stopPropagation(); el.scrollBy({left:dir*Math.max(160,el.clientWidth*0.7),behavior:"smooth"}); }; wrap.appendChild(b); return b; };
  mk("l",-1); mk("r",1);
  const upd=()=>{ const max=el.scrollWidth-el.clientWidth; const sl=el.scrollLeft; const rtl=getComputedStyle(el).direction==="rtl";
    const canL=max>2&&(rtl?Math.abs(sl)<max-2:sl>2), canR=max>2&&(rtl?sl<-2:sl<max-2); wrap.classList.toggle("l",canL); wrap.classList.toggle("r",canR); };
  el.addEventListener("scroll",upd,{passive:true});
  try{ new ResizeObserver(upd).observe(el); }catch(e){ window.addEventListener("resize",upd); }
  // mouse wheel scrolls sideways
  el.addEventListener("wheel",e=>{ if(el.scrollWidth<=el.clientWidth+2||Math.abs(e.deltaX)>Math.abs(e.deltaY)) return; e.preventDefault(); el.scrollBy({left:e.deltaY,behavior:"auto"}); },{passive:false});
  // drag with the mouse (touch already swipes natively)
  let sx=0, ss=0, drag=false, down=false;
  el.addEventListener("pointerdown",e=>{ if(e.pointerType!=="mouse"||e.button!==0) return; down=true; drag=false; sx=e.clientX; ss=el.scrollLeft; });
  window.addEventListener("pointermove",e=>{ if(!down) return; const dx=e.clientX-sx; if(!drag&&Math.abs(dx)>6){ drag=true; el.classList.add("dragging"); } if(drag) el.scrollLeft=ss-dx; });
  window.addEventListener("pointerup",()=>{ if(!down) return; down=false; if(drag){ setTimeout(()=>{ drag=false; el.classList.remove("dragging"); },0); } });
  el.addEventListener("click",e=>{ if(drag){ e.preventDefault(); e.stopPropagation(); } },true);
  // keep the open tab in view
  const center=()=>{ const on=el.querySelector(".on"); if(!on||!el.isConnected) return; const r=on.getBoundingClientRect(), c=el.getBoundingClientRect(); const d=(r.left+r.width/2)-(c.left+c.width/2); el.style.scrollBehavior="auto"; el.scrollLeft+=d; el.style.scrollBehavior=""; upd(); };
  center(); setTimeout(center,350);
  upd();
  if(!hsHinted&&wrap.classList.contains("r")){ hsHinted=true; try{ sessionStorage.setItem("babyHs","1"); }catch(e){} wrap.classList.add("hint"); setTimeout(()=>wrap.classList.remove("hint"),2600); }
}
function enhanceScrollers(root){ (root||document).querySelectorAll("nav.tabs:not([data-hs]), .wk > .seg:not([data-hs])").forEach(makeScroller); }
{ let raf=0; new MutationObserver(()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; enhanceScrollers(document); }); }).observe(document.body,{childList:true,subtree:true}); }
