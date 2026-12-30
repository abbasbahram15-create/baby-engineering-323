/* ============================================================
   v28 — SITE MEETINGS & MINUTES
   Meetings with attendees, agenda, notes, decisions and action
   items. An action given to an office person becomes an office
   task; one given to a site person appears in their phone app
   (Tasks tab) and they tick it off there.
   Meetings: project collection "meet". Site actions: w/<key>/x/ma.
   ============================================================ */
let meets=[], MA=[];
const canSeeM=()=>hasPerm("plan")||hasPerm("team");
const canEditM=()=>(hasPerm("planEdit")||hasPerm("team"))&&baseCanWrite&&!sharedMode&&!adminViewing;
const mNo=m=>"MTG-"+String(m.no||0).padStart(2,"0");
function mPeople(){ const out=[]; const seen=new Set();
  if(meMem) out.push({id:"owner",name:T("Project manager"),kind:"office"}); else out.push({id:"owner",name:(profile&&profile.name)||T("Project manager"),kind:"office"});
  allPeople().forEach(m=>{ if(seen.has(m.id)) return; seen.add(m.id); out.push({id:m.id,name:m.name||m.username,job:jobLabel(m),kind:memberIsSite(m)?"site":"office",username:m.username}); });
  return out; }
function actStatus(a){ if(a.kind==="office"){ const t=otasks.find(x=>x.id===a.ref); return t?(t.status||"todo"):(a.status||"todo"); } if(a.kind==="site"){ const t=MA.find(x=>x.id===a.ref); return t?(t.status||"todo"):(a.status||"todo"); } return a.status||"todo"; }
const actLate=a=>actStatus(a)!=="done"&&a.due&&a.due<today_();
async function loadMeets(){ try{ meets=(await getAll("meet")).sort((a,b)=>(b.no||0)-(a.no||0)); }catch(e){ meets=[]; } MA=[]; if(P&&P.siteKey){ try{ const s=await db.collection("w/"+P.siteKey+"/x/ma").get(); MA=s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){} } }
function meetBody(){
  const ed=canEditM(); const acts=meets.flatMap(m=>(m.actions||[]).map(a=>Object.assign({m},a))); const open=acts.filter(a=>actStatus(a)!=="done"); const late=open.filter(actLate);
  let s="<div class='toolbar'><p class='hint grow'>"+h(T("Write the minutes during the meeting. Action items go straight to the person: office people get an office task, site people see it in their phone app."))+"</p>"+(ed?"<button class='btn' data-act='meetNew'>＋ "+h(T("New meeting"))+"</button>":"")+"</div>";
  if(!meets.length) return s+"<div class='empty-card'><h3>"+h(T("No meetings yet"))+"</h3><p>"+h(T("Record the weekly site meeting, a meeting with the client or consultant, or a coordination meeting with subcontractors."))+"</p></div>";
  s+="<div class='sum-strip'><div><span>"+h(T("Meetings"))+"</span><b class='num'>"+meets.length+"</b></div><div><span>"+h(T("Open action items"))+"</span><b class='num'>"+open.length+"</b></div><div class='"+(late.length?"up":"")+"'><span>"+h(T("Late"))+"</span><b class='num'>"+late.length+"</b></div>"+(meets[0].next?"<div><span>"+h(T("Next meeting"))+"</span><b class='num'>"+h(fmtDate(Date.parse(meets[0].next)))+"</b></div>":"")+"</div>";
  if(open.length) s+="<div class='card'><div class='card-h'><h3>"+h(T("Open action items"))+"</h3></div><div class='ma-list'>"+open.sort((a,b)=>String(a.due||"9").localeCompare(String(b.due||"9"))).map(a=>"<div class='ma"+(actLate(a)?" late":"")+"'><b>"+h(a.text)+"</b><span class='muted small'>"+h([a.whoName,a.due?T("due")+" "+fmtDate(Date.parse(a.due)):"",mNo(a.m)].filter(Boolean).join(" · "))+"</span>"+(actLate(a)?"<span class='chip bad'>"+h(T("Late"))+"</span>":"<span class='chip'>"+h(T({todo:"To do",doing:"In progress",done:"Done"}[actStatus(a)]||"To do"))+"</span>")+"</div>").join("")+"</div></div>";
  s+=meets.map(m=>{ const A=m.actions||[]; const od=A.filter(a=>actStatus(a)!=="done").length;
    return "<div class='card mt-card'><div class='mt-h'><b class='num'>"+mNo(m)+"</b><b>"+h(m.title)+"</b><span class='muted small'>"+h([fmtDate(Date.parse(m.date))+(m.time?" "+m.time:""),m.place,(m.att||[]).length+" "+T("attendees")].filter(Boolean).join(" · "))+"</span><span class='grow'></span>"+
      "<span class='chip "+(od?"warn":"ok")+"'>"+h(A.length?(od?T("{0} open actions").replace("{0}",od):T("All actions done")):T("No actions"))+"</span></div>"+
      ((m.dec||[]).length?"<ol class='mt-dec'>"+m.dec.slice(0,3).map(d=>"<li>"+h(d)+"</li>").join("")+(m.dec.length>3?"<li class='muted'>…</li>":"")+"</ol>":"")+
      "<div class='btn-row'><button class='btn small' data-act='meetOpen' data-id='"+h(m.id)+"'>"+h(T("Open minutes"))+"</button>"+(ed?"<button class='btn small ghost' data-act='meetEdit' data-id='"+h(m.id)+"'>"+h(T("Edit"))+"</button>":"")+"</div></div>"; }).join("");
  return s;
}
function meetForm(x){
  const ppl=mPeople(); const e=x?JSON.parse(JSON.stringify(x)):{title:T("Weekly site meeting"),date:today_(),time:"",place:P.location||"",att:[],agenda:"",notes:"",dec:[],actions:[],next:addDays(today_(),7)};
  let acts=(e.actions||[]).map(a=>Object.assign({},a));
  const pOpts=sel=>"<option value=''>— "+h(T("choose"))+" —</option>"+ppl.map(p=>"<option value='"+h(p.id)+"'"+(sel===p.id?" selected":"")+">"+h(p.name)+(p.job?" — "+h(p.job):"")+(p.kind==="site"?" 📱":"")+"</option>").join("")+"<option value='_other'"+(sel==="_other"?" selected":"")+">"+h(T("Someone else (no task)"))+"</option>";
  const body="<div class='row-fields'><label class='fld'><span>"+h(T("Meeting"))+"</span><input id='mtT' value='"+h(e.title)+"'></label><label class='fld w-sm'><span>"+h(T("Date"))+"</span><input type='date' id='mtD' value='"+h(e.date)+"'></label><label class='fld w-sm'><span>"+h(T("Time"))+"</span><input type='time' id='mtTm' value='"+h(e.time||"")+"'></label><label class='fld'><span>"+h(T("Place"))+"</span><input id='mtP' value='"+h(e.place||"")+"' placeholder='"+h(T("e.g. Site office"))+"'></label></div>"+
    "<label class='fld'><span>"+h(T("Attendees (one per line)"))+"</span><textarea id='mtA' rows='3'>"+h((e.att||[]).join("\n"))+"</textarea></label><div class='mt-chips'>"+ppl.map(p=>"<button type='button' class='chip-btn' data-addp='"+h(p.name)+"'>＋ "+h(p.name)+"</button>").join("")+"</div>"+
    "<label class='fld'><span>"+h(T("Agenda"))+"</span><textarea id='mtG' rows='2'>"+h(e.agenda||"")+"</textarea></label>"+
    "<label class='fld'><span>"+h(T("Notes / discussion"))+"</span><textarea id='mtN' rows='4'>"+h(e.notes||"")+"</textarea></label>"+
    "<label class='fld'><span>"+h(T("Decisions (one per line)"))+"</span><textarea id='mtDec' rows='3' placeholder='"+h(T("e.g. Tiling in Apartment 3 starts on Sunday"))+"'>"+h((e.dec||[]).join("\n"))+"</textarea></label>"+
    "<h4 class='sub-h'>"+h(T("Action items"))+"</h4><div id='mtActs'></div><button type='button' class='btn small ghost' id='mtAddAct'>＋ "+h(T("Add action"))+"</button>"+
    "<label class='fld w-sm'><span>"+h(T("Next meeting"))+"</span><input type='date' id='mtNx' value='"+h(e.next||"")+"'></label>";
  const m=modalShell(T(x?"Edit meeting":"New meeting"),body,{ok:T("Save minutes"),wide:true}); const $=q=>m.box.querySelector(q);
  if(x){ const f=m.box.querySelector(".modal-f"); if(f) f.insertAdjacentHTML("afterbegin","<button class='btn danger-ghost' data-del style='margin-inline-end:auto'>"+h(T("Delete"))+"</button>"); }
  const paint=()=>{ $("#mtActs").innerHTML=acts.map((a,i)=>"<div class='mt-act'><input data-ai='"+i+"' data-af='text' value='"+h(a.text||"")+"' placeholder='"+h(T("What has to be done"))+"'><select data-ai='"+i+"' data-af='who'>"+pOpts(a.who)+"</select>"+(a.who==="_other"?"<input data-ai='"+i+"' data-af='whoName' value='"+h(a.whoName||"")+"' placeholder='"+h(T("Name"))+"'>":"")+"<input type='date' data-ai='"+i+"' data-af='due' value='"+h(a.due||"")+"'><button type='button' class='icon-btn' data-arm='"+i+"' aria-label='"+h(T("Remove"))+"'>×</button></div>").join("")||"<p class='hint'>"+h(T("No action items yet."))+"</p>";
    $("#mtActs").querySelectorAll("[data-ai]").forEach(el=>el.addEventListener(el.tagName==="SELECT"?"change":"input",()=>{ const a=acts[+el.dataset.ai]; a[el.dataset.af]=el.value; if(el.dataset.af==="who") paint(); }));
    $("#mtActs").querySelectorAll("[data-arm]").forEach(b=>b.onclick=()=>{ acts.splice(+b.dataset.arm,1); paint(); }); };
  paint(); $("#mtAddAct").onclick=()=>{ acts.push({id:"a"+Date.now().toString(36)+acts.length,text:"",who:"",due:addDays($("#mtD").value||today_(),7)}); paint(); const l=$("#mtActs").querySelectorAll("[data-af=text]"); if(l.length) l[l.length-1].focus(); };
  m.box.querySelectorAll("[data-addp]").forEach(b=>b.onclick=()=>{ const t=$("#mtA"); const cur=t.value.split("\n").map(x=>x.trim()).filter(Boolean); if(cur.indexOf(b.dataset.addp)<0) cur.push(b.dataset.addp); t.value=cur.join("\n"); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  const del=m.box.querySelector("[data-del]"); if(del) del.onclick=async()=>{ m.close(); if(!await confirmBox(T("Delete this meeting?"),"<p>"+h(mNo(x)+" "+x.title)+"</p><p class='hint'>"+h(T("Its action items are removed from people's task lists too."))+"</p>",T("Delete"))) return;
    guard(async()=>{ for(const a of x.actions||[]) await dropAct(a); await pdoc("meet",x.id).delete(); meets=meets.filter(y=>y.id!==x.id); logAct("Deleted meeting",mNo(x)); render(); }); };
  $("[data-ok]").onclick=()=>{ const title=$("#mtT").value.trim(); if(!title) return toast(T("Write the meeting name"));
    const lines=v=>v.split("\n").map(s=>s.trim()).filter(Boolean);
    const clean=acts.filter(a=>(a.text||"").trim()); if(clean.some(a=>!a.who)) return toast(T("Choose who does each action"));
    const d={title,date:$("#mtD").value||today_(),time:$("#mtTm").value,place:$("#mtP").value.trim(),att:lines($("#mtA").value),agenda:$("#mtG").value.trim(),notes:$("#mtN").value.trim(),dec:lines($("#mtDec").value),next:$("#mtNx").value};
    m.close(); guard(async()=>{ const no=x?x.no:meets.reduce((a,y)=>Math.max(a,num(y.no)),0)+1; const label=("MTG-"+String(no).padStart(2,"0"))+" "+title;
      for(const a of (x&&x.actions||[])) if(!clean.some(c=>c.id===a.id)) await dropAct(a);
      const out=[]; for(const a of clean){ out.push(await syncAct(a,(x&&x.actions||[]).find(o=>o.id===a.id),label,ppl)); }
      d.actions=out;
      if(x){ await pdoc("meet",x.id).update(d); Object.assign(x,d); } else { Object.assign(d,{no,by:profile?profile.username:"",createdAt:Date.now()}); const r=await pcol("meet").add(d); meets.unshift(Object.assign({id:r.id},d)); }
      logAct(x?"Edited meeting":"Meeting minutes",label+" · "+out.length+" "+T("actions")); render(); toast(T("Minutes saved"));
      if(!x) meetOpen(meets[0].id); }); };
}
async function syncAct(a,old,label,ppl){ const p=ppl.find(z=>z.id===a.who); const kind=a.who==="_other"?"other":p?p.kind:"other"; const whoName=a.who==="_other"?(a.whoName||"").trim():p?p.name:"";
  const base={id:a.id||("a"+Date.now().toString(36)),text:a.text.trim().slice(0,300),who:a.who,whoName,due:a.due||"",kind};
  if(old&&old.ref&&(old.who!==a.who)) await dropAct(old);
  const keep=old&&old.ref&&old.who===a.who?old.ref:null;
  if(kind==="office"){ const t={title:base.text,assignee:a.who,by:myId(),due:base.due,note:T("From meeting")+" "+label,status:"todo",meet:true};
    if(keep){ const o=otasks.find(z=>z.id===keep); await pdoc("otasks",keep).update({title:t.title,due:t.due}).catch(()=>{}); if(o) Object.assign(o,{title:t.title,due:t.due}); base.ref=keep; }
    else { t.createdAt=Date.now(); const r=await pcol("otasks").add(t); otasks.push(Object.assign({id:r.id},t)); base.ref=r.id; } }
  else if(kind==="site"&&P.siteKey){ const t={text:base.text,who:a.who,whoName,username:(p&&p.username)||"",due:base.due,meet:label,status:"todo",by:profile?profile.username:""};
    if(keep){ await db.doc("w/"+P.siteKey+"/x/ma/"+keep).update({text:t.text,due:t.due}).catch(()=>{}); const o=MA.find(z=>z.id===keep); if(o) Object.assign(o,{text:t.text,due:t.due}); base.ref=keep; }
    else { t.createdAt=Date.now(); const r=await db.collection("w/"+P.siteKey+"/x/ma").add(t); MA.push(Object.assign({id:r.id},t)); base.ref=r.id; } }
  else base.status=old&&old.status||"todo";
  return base; }
async function dropAct(a){ try{ if(a.kind==="office"&&a.ref){ await pdoc("otasks",a.ref).delete(); otasks=otasks.filter(t=>t.id!==a.ref); } if(a.kind==="site"&&a.ref&&P.siteKey){ await db.doc("w/"+P.siteKey+"/x/ma/"+a.ref).delete(); MA=MA.filter(t=>t.id!==a.ref); } }catch(e){} }
function minutesText(m){ const A=m.actions||[];
  return ["*"+T("Minutes of meeting")+" — "+mNo(m)+"*","*"+m.title+"*",P.name,fmtDate(Date.parse(m.date))+(m.time?" "+m.time:"")+(m.place?" · "+m.place:""),(m.att||[]).length?T("Attendees")+": "+m.att.join("، "):"",""]
    .concat(m.agenda?["*"+T("Agenda")+"*",m.agenda,""]:[]).concat(m.notes?["*"+T("Notes / discussion")+"*",m.notes,""]:[])
    .concat((m.dec||[]).length?["*"+T("Decisions")+"*"].concat(m.dec.map((d,i)=>(i+1)+". "+d)).concat([""]):[])
    .concat(A.length?["*"+T("Action items")+"*"].concat(A.map(a=>"• "+a.text+" — "+(a.whoName||"")+(a.due?" — "+T("by")+" "+fmtDate(Date.parse(a.due)):""))).concat([""]):[])
    .concat(m.next?[T("Next meeting")+": "+fmtDate(Date.parse(m.next))]:[]).filter((x,i,arr)=>!(x===""&&arr[i-1]==="")).join("\n").trim(); }
function minutesDoc(m){ const rtl=isRTL(); const A=m.actions||[];
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+h(T("Minutes of meeting")+" "+mNo(m))+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:26px 32px;font-size:13px;line-height:1.5}@page{size:A4;margin:14mm}"+LH_CSS+"h1{font-size:20px;margin:6px 0 2px}h2{font-size:14px;margin:16px 0 6px;border-bottom:1px solid #c9d2dc;padding-bottom:3px}.meta{color:#556}table{width:100%;border-collapse:collapse;font-size:12px}th,td{border:1px solid #c9d2dc;padding:5px 7px;text-align:start;vertical-align:top}th{background:#eef3f8}p{white-space:pre-wrap;margin:0}.sig{display:flex;gap:40px;margin-top:40px}.sig div{flex:1;border-top:1px solid #889;padding-top:4px;font-size:11px;color:#556}</style></head><body>"+letterheadHtml()+
    "<h1>"+h(T("Minutes of meeting"))+" — "+h(mNo(m))+"</h1><div class='meta'><b>"+h(m.title)+"</b> · "+h(P.name)+"<br>"+h(fmtDate(Date.parse(m.date))+(m.time?" "+m.time:"")+(m.place?" · "+m.place:""))+"</div>"+
    ((m.att||[]).length?"<h2>"+h(T("Attendees"))+"</h2><p>"+h(m.att.join(" · "))+"</p>":"")+(m.agenda?"<h2>"+h(T("Agenda"))+"</h2><p>"+h(m.agenda)+"</p>":"")+(m.notes?"<h2>"+h(T("Notes / discussion"))+"</h2><p>"+h(m.notes)+"</p>":"")+
    ((m.dec||[]).length?"<h2>"+h(T("Decisions"))+"</h2><ol>"+m.dec.map(d=>"<li>"+h(d)+"</li>").join("")+"</ol>":"")+
    (A.length?"<h2>"+h(T("Action items"))+"</h2><table><thead><tr><th>#</th><th>"+h(T("Action"))+"</th><th>"+h(T("By whom"))+"</th><th>"+h(T("Due"))+"</th><th>"+h(T("Status"))+"</th></tr></thead><tbody>"+A.map((a,i)=>"<tr><td>"+(i+1)+"</td><td>"+h(a.text)+"</td><td>"+h(a.whoName||"")+"</td><td>"+h(a.due?fmtDate(Date.parse(a.due)):"")+"</td><td>"+h(T({todo:"To do",doing:"In progress",done:"Done"}[actStatus(a)]||"To do"))+"</td></tr>").join("")+"</tbody></table>":"")+
    (m.next?"<p style='margin-top:14px'><b>"+h(T("Next meeting"))+":</b> "+h(fmtDate(Date.parse(m.next)))+"</p>":"")+"<div class='sig'><div>"+h(T("Prepared by"))+"</div><div>"+h(T("Client / consultant"))+"</div><div>"+h(T("Contractor"))+"</div></div></body></html>"; }
function meetOpen(id){ const x=meets.find(y=>y.id===id); if(!x) return; const A=x.actions||[];
  const body="<div class='mt-view'><p class='muted'>"+h([fmtDate(Date.parse(x.date))+(x.time?" "+x.time:""),x.place].filter(Boolean).join(" · "))+"</p>"+((x.att||[]).length?"<p><b>"+h(T("Attendees"))+":</b> "+h(x.att.join(" · "))+"</p>":"")+
    (x.agenda?"<h4 class='sub-h'>"+h(T("Agenda"))+"</h4><p class='pre'>"+h(x.agenda)+"</p>":"")+(x.notes?"<h4 class='sub-h'>"+h(T("Notes / discussion"))+"</h4><p class='pre'>"+h(x.notes)+"</p>":"")+
    ((x.dec||[]).length?"<h4 class='sub-h'>"+h(T("Decisions"))+"</h4><ol class='mt-dec'>"+x.dec.map(d=>"<li>"+h(d)+"</li>").join("")+"</ol>":"")+
    (A.length?"<h4 class='sub-h'>"+h(T("Action items"))+"</h4><div class='ma-list'>"+A.map(a=>{ const st=actStatus(a); return "<div class='ma"+(actLate(a)?" late":"")+"'><b>"+h(a.text)+"</b><span class='muted small'>"+h([a.whoName,a.kind==="site"?"📱 "+T("phone app"):a.kind==="office"?T("office task"):"",a.due?T("due")+" "+fmtDate(Date.parse(a.due)):""].filter(Boolean).join(" · "))+"</span><span class='chip "+(st==="done"?"ok":actLate(a)?"bad":"")+"'>"+h(T(actLate(a)?"Late":{todo:"To do",doing:"In progress",done:"Done"}[st]||"To do"))+"</span>"+(a.kind==="other"&&canEditM()?"<button class='btn small ghost' data-mdone='"+h(a.id)+"'>"+h(T(st==="done"?"Reopen":"Mark done"))+"</button>":"")+"</div>"; }).join("")+"</div>":"")+
    (x.next?"<p><b>"+h(T("Next meeting"))+":</b> "+h(fmtDate(Date.parse(x.next)))+"</p>":"")+"</div>"+
    "<div class='btn-row'>"+(downloadsCap?"<button class='btn small ghost' id='mtPrint'>"+ICO.print+h(T("Print / PDF"))+"</button>":"")+"<button class='btn small ghost' id='mtWa'>"+h(T("WhatsApp"))+"</button><button class='btn small ghost' id='mtCopy'>"+h(T("Copy"))+"</button></div>";
  const m=modalShell(mNo(x)+" — "+x.title,body,{ok:T("Close"),wide:true,cancel:false}); const $=q=>m.box.querySelector(q); m.box.querySelectorAll("[data-x],[data-ok]").forEach(b=>b.onclick=m.close);
  $("#mtWa").onclick=()=>waModal(T("Minutes of meeting"),minutesText(x)); $("#mtCopy").onclick=()=>copyText(latinDigits(minutesText(x)));
  const pb=$("#mtPrint"); if(pb) pb.onclick=async()=>{ try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+P.name+" - "+mNo(x))+".html",data:new Blob([latinDigits(minutesDoc(x))],{type:"text/html"})}); toast(T("Ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } };
  m.box.querySelectorAll("[data-mdone]").forEach(b=>b.onclick=()=>guard(async()=>{ const a=A.find(z=>z.id===b.dataset.mdone); if(!a) return; const next=A.map(z=>z===a?Object.assign({},a,{status:actStatus(a)==="done"?"todo":"done"}):z); await pdoc("meet",x.id).update({actions:next}); x.actions=next; m.close(); render(); meetOpen(id); }));
}
/* phone app: actions given to me in meetings */
function wkMeetActs(){ if(!wk||!wk.MA) return ""; const me=wk.mem; const mine=wk.MA.filter(a=>a.who===me.id||a.username&&a.username===me.username).sort((a,b)=>(a.status==="done"?1:0)-(b.status==="done"?1:0)||String(a.due||"9").localeCompare(String(b.due||"9")));
  if(!mine.length) return "";
  return "<div class='card'><div class='card-h'><h3>"+h(T("From meetings"))+"</h3></div><div class='ma-list'>"+mine.map(a=>{ const late=a.status!=="done"&&a.due&&a.due<today_(); return "<label class='ma wk-ma"+(late?" late":"")+(a.status==="done"?" done":"")+"'><input type='checkbox' data-chg='wkMaDone' data-id='"+h(a.id)+"'"+(a.status==="done"?" checked":"")+"><span><b>"+h(a.text)+"</b><span class='muted small'>"+h([a.meet,a.due?T("due")+" "+fmtDate(Date.parse(a.due)):""].filter(Boolean).join(" · "))+"</span></span>"+(late?"<span class='chip bad'>"+h(T("Late"))+"</span>":"")+"</label>"; }).join("")+"</div></div>"; }
/* wiring */
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); if(canSeeM()) await loadMeets(); else { meets=[]; MA=[]; } }; }
{ const _op=openProject; openProject=async function(id){ meets=[]; MA=[]; return _op(id); }; }
{ const _l=loadSiteReports; loadSiteReports=async function(){ const on=here(); await _l(); if(on()&&P&&P.siteKey&&canSeeM()){ try{ const s=await db.collection("w/"+P.siteKey+"/x/ma").get(); if(on()) MA=s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){} } }; }
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ try{ const s=await db.collection("w/"+key+"/x/ma").get(); wk.MA=s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ wk.MA=siteKept(e,wk.MA); } render(); } }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||!canSeeM()) return A; try{ const late=meets.flatMap(m=>(m.actions||[]).map(a=>Object.assign({m},a))).filter(actLate);
  if(late.length) A.push({lvl:"warn",t:T("Meeting actions late")+": "+late.length,d:late.slice(0,3).map(a=>a.text+" ("+(a.whoName||"")+")").join(" · "),go:{tab:"control",sc:"meet"}}); }catch(e){} const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
Object.assign(ACT,{ meetNew:()=>meetForm(), meetEdit:d=>{ const x=meets.find(y=>y.id===d.id); if(x) meetForm(x); }, meetOpen:d=>meetOpen(d.id) });
Object.assign(CHG,{ wkMaDone:async el=>{ const a=(wk&&wk.MA||[]).find(x=>x.id===el.dataset.id); if(!a) return; const st=el.checked?"done":"todo"; await db.doc("w/"+wk.key+"/x/ma/"+a.id).update({status:st,doneAt:st==="done"?Date.now():null}); a.status=st; render(); toast(T(st==="done"?"Marked done":"Reopened")); } });
["meetNew","meetEdit","meetOpen"].forEach(a=>RO_ACTS.add(a)); if(typeof RO_CHG!=="undefined") RO_CHG.add("wkMaDone");
