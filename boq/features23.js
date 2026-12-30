/* ============================================================
   v30 — material requests: the engineer's request for a job,
   approvals (option C), the request cards and the Material requests tab
   ============================================================ */
const mrGid=()=>"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const mrIsSite=()=>view==="worker"&&!!wk;
const mrBy=()=>mrIsSite()?wk.mem.username:(profile?profile.username:"");
function mrCanApprove(){ return !mrIsSite()&&!sharedMode&&!adminViewing&&baseCanWrite&&hasPerm("mrApprove"); }
function mrCanRequest(){ return !adminViewing&&!sharedMode&&typeof canRequest==="function"&&canRequest(); }
const mrQty=(x,u)=>UNIT_INT[u]?Math.ceil(x-1e-9):r2(x);
const mrDay=ts=>ts?fmtDate(typeof ts==="string"?Date.parse(ts):ts):"—";

// places, trades and their materials — from the office bill or from the site app's price-free copy
function mrSrc(){
  if(mrIsSite()){ const d=wk.data||{}; return {S:wk.S,locs:Object.keys(d.locs||{}).reduce((o,rl)=>{ o[rl]={trades:d.locs[rl].trades,mats:plainMatsAt(rl)}; return o; },{}),conc:concParts(true),tasks:d.tasks||[],name:rl=>locName(rl,wk.S)}; }
  const locs={}; reportLocs().forEach(rl=>{ locs[rl]={trades:tradesAt(rl).map(t=>({trade:t.trade})),mats:plainMatsAt(rl)}; });
  return {S:undefined,locs,conc:concParts(true),tasks:typeof tasks!=="undefined"?tasks:[],name:rl=>locName(rl)}; }
function mrPlaces(src){ const out=[], seen=new Set(); const add=rl=>{ if(rl&&!seen.has(rl)){ seen.add(rl); out.push(rl); } };
  src.tasks.slice().sort((a,b)=>String(a.start).localeCompare(String(b.start))).forEach(t=>add(t.loc)); Object.keys(src.locs).forEach(add); return out; }
function mrTradesAt(src,place){ const s=new Set(); Object.keys(src.locs).forEach(rl=>{ if(!inSub(rl,place,src.S)) return; (src.locs[rl].mats||[]).forEach(m=>s.add(m.trade)); }); src.conc.forEach(r=>{ if(inSub(r.loc,place,src.S)) s.add(r.trade); }); return [...s].sort((a,b)=>T(a).localeCompare(T(b))); }
function mrPlaceMats(src,place,trade){ const M=new Map(); Object.keys(src.locs).forEach(rl=>{ if(!inSub(rl,place,src.S)) return;
    (src.locs[rl].mats||[]).forEach(m=>{ if(m.trade!==trade) return; const k=matKey(m.mat,m.unit); const e=M.get(k)||{k,mat:m.mat,unit:m.unit,est:0}; e.est+=num(m.qty); M.set(k,e); }); });
  return [...M.values()].sort((a,b)=>T(a.mat).localeCompare(T(b.mat))); }
// the concrete of a job as volumes, by grade: needed, already asked for, still open
function mrConcAt(src,place,trade){ const M=new Map(); src.conc.forEach(r=>{ if(r.trade!==trade||!inSub(r.loc,place,src.S)) return; const e=M.get(r.g)||{g:r.g,need:0,asked:0,left:0}; e.need+=r.vol; e.left+=r.left; e.asked+=r.vol-r.left; M.set(r.g,e); }); return [...M.values()]; }
// already asked for at this place (not cancelled or rejected), so the list only offers what is still needed
// A place that stands for several equal ones needs all of them (est, need); one request suggests the quantity of one, until all are asked for
const mrSuggest=(left,all,n)=>Math.min(Math.max(0,left),all/n);
// A request that was sent before "Expand repeats" was for all copies of its place: each has an equal share of it (C = repCopies)
function mrPrior(place,k,C){ return storeState().moves.reduce((a,m)=>{ if(m.type!=="req"||m.k!==k||m.status==="cancelled"||m.appr==="rejected") return a; const L=standsFor(m.loc,m.createdAt,C); return L.includes(place)?a+num(m.qty)/L.length:a; },0); }

/* ---------------- the request form ---------------- */
function mrRequestForm(preset){
  if(!mrCanRequest()) return toast(T("You can't request materials in this project."));
  const src=mrSrc(), copies=repCopies(); const st=storeState(); let place=preset?preset.loc:"", trade=preset?preset.trade:""; const extra=[];
  const places=mrPlaces(src);
  const same=()=>place?repAt(place,src.S):1, sug=x=>mrSuggest(x.est-mrPrior(place,x.k,copies),x.est,same());
  const pick=preset?"<p class='mr-job'><b>"+h(T(trade))+"</b> · "+h(src.name(place))+"</p>":
    "<div class='row-fields'><label class='fld'><span>"+h(T("Place"))+"</span><select id='mrPlace'><option value=''>—</option>"+places.map(rl=>"<option value='"+h(rl)+"'>"+h(src.name(rl))+"</option>").join("")+"</select></label><label class='fld'><span>"+h(T("Trade"))+"</span><select id='mrTrade'><option value=''>—</option></select></label></div>";
  const body=pick+"<p class='hint' id='mrSame' hidden></p><div id='mrConc'></div><div id='mrLines' class='mr-lines'></div>"+
    "<details class='mr-add' open><summary>＋ "+h(T("Add a material that isn't listed"))+"</summary><div class='row-fields'><label class='fld'><span>"+h(T("Material"))+"</span><input id='mrNewName'></label><label class='fld w-xs'><span>"+h(T("Unit"))+"</span><input id='mrNewUnit' value='pcs'></label><label class='fld w-xs'><span>"+h(T("Quantity"))+"</span><input id='mrNewQty' type='number' step='any' min='0'></label><button type='button' class='btn ghost small' id='mrNewAdd'>"+h(T("Add"))+"</button></div></details>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T("Needed by"))+"</span><input id='mrNeed' type='date' value='"+h(today_())+"'></label><label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='mrNote'></label></div><p class='hint' id='mrApprHint'></p>";
  const title=T("Request materials")+(preset?" — "+T(trade):"");
  const m=modalShell(title,body,{ok:T("Send request"),wide:true}); m.box.classList.add("mr-form"); const $=q=>m.box.querySelector(q);
  const lineRow=(x,on,q)=>{ const e=st.M.get(x.k); const have=e?Math.max(0,e.stock):0; const ed=edits[x.k]; if(ed){ on=ed.on; q=ed.q; }
    return "<div class='mr-l' data-k='"+h(x.k)+"' data-mat='"+h(x.mat)+"' data-unit='"+h(x.unit)+"'><label class='chk'><input type='checkbox' class='mr-on'"+(on?" checked":"")+"> <span class='mr-n'>"+h(T(x.mat))+"</span></label><input class='mr-q num' type='number' step='any' min='0' value='"+h(q)+"'><span class='mr-u'>"+h(T(x.unit))+"</span>"+
      "<span class='mr-av small "+(have>0?"down":"muted")+"'>"+h(T("in store"))+": "+qtyOut(have,x.unit)+"</span></div>"; };
  const edits={}; // what the person changed (ticks, quantities) survives redrawing the list
  const keep=()=>{ m.box.querySelectorAll(".mr-l").forEach(r=>{ edits[r.dataset.k]={on:r.querySelector(".mr-on").checked,q:r.querySelector(".mr-q").value}; }); };
  // another place or trade: its own needs, not what stood in the list before; only a material added by hand stays as typed
  const other=()=>{ keep(); const own=new Set(extra.map(x=>x.k)); Object.keys(edits).forEach(k=>{ if(!own.has(k)) delete edits[k]; }); newC(); paint(true); };
  // concrete: how much this time and in which way, asked every time. The lines come when a button is pressed and are written again when the volume or the way changes
  let way="", vol={}; const G=()=>place&&trade?mrConcAt(src,place,trade):[];
  const concL=()=>{ const M=new Map(); if(way) G().forEach(x=>{ if(num(vol[x.g])>0) concLines(way,x.g,num(vol[x.g]),concKof(x.g)).forEach(b=>{ const k=matKey(b[0],b[1]), e=M.get(k)||{k,mat:b[0],unit:b[1],qty:0}; e.qty+=b[2]; M.set(k,e); }); }); return M; };
  const paintC=()=>{ const L=G(), w=concWay(); $("#mrConc").innerHTML=L.length?"<div class='cc'>"+L.map(x=>"<div class='cc-g'><div><b>"+h(T("Concrete {0}: {1} m³ needed, with waste").replace("{0}",x.g).replace("{1}",fmt(x.need,2)).replace(/ +:/,":"))+"</b>"+(x.asked>0.005?"<span class='muted small'>"+h(T("Already asked for: {0} m³").replace("{0}",fmt(x.asked,2)))+"</span>":"")+"</div><label class='cc-v'><span>"+h(T("How much this time?"))+"</span><input class='num' type='number' step='any' min='0' data-g='"+h(x.g)+"' value='"+h(vol[x.g])+"'> <span>"+h(T("m3")).replace("m3","m³")+"</span></label></div>").join("")+
      concBtns(way)+(w?"<p class='muted small'>"+h(T("The office plans: {0}.").replace("{0}",concWayName(w)))+"</p>":"")+"<p class='su-err' role='alert'></p></div>":"";
    $("#mrConc").querySelectorAll("[data-g]").forEach(i=>i.addEventListener("input",()=>{ vol[i.dataset.g]=i.value; redoC(); }));
    $("#mrConc").querySelectorAll("[data-way]").forEach(b=>b.onclick=()=>{ const v=b.dataset.way; if(way===v) return; way=v; paintC(); redoC(); $("#mrConc [data-way='"+v+"']").focus(); }); };
  const redoC=()=>{ keep(); concBoth(G()).forEach(x=>{ delete edits[matKey(x.mat,x.unit)]; }); $("#mrConc .su-err").textContent=""; paint(true); };
  const newC=()=>{ way=""; vol={}; G().forEach(x=>{ vol[x.g]=String(r2(mrSuggest(x.left,x.need,same()))); }); $("#mrSame").hidden=same()<2; $("#mrSame").textContent=T("This place stands for {0} equal ones. The suggested quantities are for one of them.").replace("{0}",same()); paintC(); };
  const paint=k=>{ if(!k) keep(); const host=$("#mrLines"), C=concL(); if(!place||!trade){ host.innerHTML="<p class='hint'>"+h(T("Pick a place and a trade to see the materials it needs."))+"</p>"; }
    else { const all=mrPlaceMats(src,place,trade), list=all.filter(x=>!C.has(x.k)); all.forEach(x=>{ const c=C.get(x.k); if(c) c.qty+=sug(x); });   // sand the trade needs for something else too
      host.innerHTML=[...C.values()].map(x=>lineRow(x,true,mrQty(x.qty,x.unit))).join("")+(list.length?list.map(x=>{ const q=mrQty(sug(x),x.unit); return lineRow(x,q>0,q>0?q:""); }).join(""):G().length?"":"<p class='hint'>"+h(T("The bill of quantities has no materials for this trade here. Add them below."))+"</p>"); }
    extra.forEach(x=>{ host.insertAdjacentHTML("beforeend",lineRow(x,true,x.qty)); }); };
  const hint=()=>{ $("#mrApprHint").textContent=mrNeedsApproval($("#mrNeed").value,today_(),mrCanApprove())?T("Needed later than today: a manager approves it before it goes to the buyer."):""; };
  if(!preset){ $("#mrPlace").addEventListener("change",()=>{ place=$("#mrPlace").value; const tr=place?mrTradesAt(src,place):[]; trade="";
      $("#mrTrade").innerHTML="<option value=''>—</option>"+tr.map(t=>"<option value='"+h(t)+"'>"+h(T(t))+"</option>").join(""); other(); });
    $("#mrTrade").addEventListener("change",()=>{ trade=$("#mrTrade").value; other(); }); }
  $("#mrNewAdd").onclick=()=>{ const mat=$("#mrNewName").value.trim(), unit=$("#mrNewUnit").value.trim()||"pcs", q=num($("#mrNewQty").value); if(!mat) return toast(T("Enter the material name")); if(!(q>0)) return toast(T("Enter a quantity"));
    extra.push({k:matKey(mat,unit),mat,unit,qty:q}); $("#mrNewName").value=""; $("#mrNewQty").value=""; paint(); };
  $("#mrNeed").addEventListener("input",hint); hint(); newC(); paint();
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  $("[data-ok]").onclick=()=>{ if(!place) return toast(T("Pick a place"));
    if(!way&&G().some(x=>num(vol[x.g])>0)){ $("#mrConc .su-err").textContent=T("Choose ready-mix or mixed on site first. If you need no concrete now, set the volume to 0."); $("#mrConc [data-way]").focus(); $("#mrConc").scrollIntoView({block:"center"}); return; }
    const rows=[...m.box.querySelectorAll(".mr-l")].filter(r=>r.querySelector(".mr-on").checked&&num(r.querySelector(".mr-q").value)>0);
    if(!rows.length) return toast(T("Tick at least one material and enter its quantity"));
    const need=$("#mrNeed").value||today_(), note=$("#mrNote").value.trim(); const pending=mrNeedsApproval(need,today_(),mrCanApprove()); const grp=mrGid();
    const lines=rows.map(r=>({k:r.dataset.k,mat:r.dataset.mat,unit:r.dataset.unit,qty:num(r.querySelector(".mr-q").value)}));
    // what was asked for as a volume; q = the quantity of its main line now, so a later change of that line changes the volume with it. Ready-mix is ordered by the volume itself, so there the line counts
    const conc=!way?[]:G().map(x=>{ const v=num(vol[x.g]); if(!(v>0)) return null; const b=concLines(way,x.g,v,concKof(x.g))[0], l=lines.find(y=>y.k===matKey(b[0],b[1])); if(!l&&!(way==="site"&&lines.some(y=>CONC_AGG.includes(y.mat)))) return null; const q=l?l.qty:mrQty(b[2],b[1]); return {g:x.g,way,vol:way==="ready"?q:v,q}; }).filter(Boolean);
    m.close(); guard(async()=>{ for(const x of lines) await addMove({type:"req",k:x.k,mat:x.mat,unit:x.unit,qty:x.qty,loc:place,locName:placeEn(place),needBy:need,note,status:"open",grp,
        job:Object.assign({loc:place,trade:trade||"",taskId:preset&&preset.taskId||null},conc.length?{conc}:null),appr:pending?"pending":"approved",v:30});
      if(!mrIsSite()) logAct("Material request",lines.length+" × "+T(trade||"")+" · "+src.name(place));
      render(); toast(T(pending?"Sent for approval":"Request sent")); mrAfter("req",{grp}); });
  };
}

/* ---------------- approve / reject (option C) ---------------- */
function mrApproveForm(grp){
  if(!mrCanApprove()) return; const S=mrState(); const g=S.byGrp.get(grp); if(!g) return; const pend=g.lines.filter(l=>l.appr==="pending"); if(!pend.length) return;
  const body="<p class='hint'>@"+h(g.by)+" · "+h(T("needed by"))+" <b>"+h(mrDay(g.needBy))+"</b>"+(g.note?" · "+h(g.note):"")+"</p>"+
    pend.map(l=>"<div class='mr-l'><span class='mr-n'>"+h(T(l.mat))+"</span><input class='mr-aq num' data-id='"+h(l.id)+"' type='number' step='any' min='0' value='"+h(l.qty)+"'><span class='mr-u'>"+h(T(l.unit))+"</span></div>").join("")+
    "<p class='hint'>"+h(T("You can change a quantity before approving. The engineer sees the change."))+"</p>"+
    "<button type='button' class='btn danger-ghost small' id='mrRejBtn'>"+h(T("Reject…"))+"</button><div id='mrRejW' hidden><label class='fld'><span>"+h(T("Why? (the engineer sees this)"))+"</span><input id='mrRejNote'></label><button type='button' class='btn danger small' id='mrRejGo'>"+h(T("Reject request"))+"</button></div>";
  const m=modalShell(T("Approve request")+" — "+(g.job&&g.job.trade?T(g.job.trade):T("Materials")),body,{ok:T("Approve"),wide:true}); m.box.classList.add("mr-appr"); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close);
  $("#mrRejBtn").onclick=()=>{ $("#mrRejW").hidden=false; $("#mrRejNote").focus(); };
  $("#mrRejGo").onclick=()=>{ const note=$("#mrRejNote").value.trim(); m.close(); guard(async()=>{ const by=mrBy(), at=Date.now();
      for(const l of pend) await mrLineUpdate(l.id,{appr:"rejected",rejNote:note,apprBy:by,apprAt:at}); logAct("Rejected material request","@"+g.by+(note?" · "+note:"")); render(); toast(T("Request rejected")); mrAfter("appr",{grp}); }); };
  $("[data-ok]").onclick=()=>{ const q={}; for(const inp of m.box.querySelectorAll(".mr-aq")){ const v=num(inp.value); if(!(v>0)) return toast(T("Enter a quantity")); q[inp.dataset.id]=v; }
    m.close(); guard(async()=>{ await mrApproveReq(grp,q); render(); toast(T("Request approved")); mrAfter("appr",{grp}); }); };
}
async function mrApproveReq(grp,changes){ const S=mrState(); const g=S.byGrp.get(grp); if(!g) return; const by=mrBy(), at=Date.now();
  for(const l of g.lines.filter(x=>x.appr==="pending")){ const upd={appr:"approved",apprBy:by,apprAt:at}; const nq=changes&&changes[l.id];
    if(nq!=null&&Math.abs(nq-l.qty)>1e-9){ upd.qty=nq; upd.qty0=l.qty0!=null?l.qty0:l.qty; } await mrLineUpdate(l.id,upd); }
  logAct("Approved material request","@"+g.by); }
async function mrLineUpdate(id,upd){ await db.doc(storeCol()+"/"+id).update(upd); const list=mrIsSite()?(wk.store||[]):storeMoves; const m=list.find(x=>x.id===id); if(m) Object.assign(m,upd); }

/* ---------------- request cards (shared by both views) ---------------- */
const MR_ST={pending:["warn","Awaiting approval"],rejected:["bad","Rejected"],cancelled:["muted","Cancelled"],tobuy:["warn","To buy"],bought:["","Bought, on the way"],instore:["ok","In store"],ready:["ok","Ready to collect"],partly:["warn","Partly handed out"],issued:["ok","Handed out"]};
function mrJourney(l,S){ const st=[["Requested",l.createdAt,l.by]];
  if(l.appr==="rejected") st.push(["Rejected",l.apprAt,l.apprBy]); else if(l.apprBy) st.push(["Approved",l.apprAt,l.apprBy]);
  const inc=(S.inc||[]).filter(x=>(x.reqIds||[]).includes(l.id));
  if(inc.length){ st.push(["Bought",inc[0].createdAt||Date.parse(inc[0].date),inc[0].by]); const rc=inc.filter(x=>x.recvAt).sort((a,b)=>a.recvAt-b.recvAt)[0]; if(rc) st.push(["Arrived",rc.recvAt,rc.recvBy]); }
  if(l.readyAt) st.push(["Ready to collect",l.readyAt,l.readyBy]);
  const outs=S.st.moves.filter(m=>m.type==="out"&&m.reqId===l.id); if(outs.length){ const o=outs[outs.length-1]; st.push([S.status[l.id]==="issued"?"Handed out":"Partly handed out",o.createdAt,o.by]); }
  return st; }
function mrLineRow(l,S){ const s=S.status[l.id], c=MR_ST[s]||["",s], late=S.late.has(l.id), a=S.alloc[l.id]||{};
  const q=(l.qty0!=null&&Math.abs(l.qty0-l.qty)>1e-9?"<s class='muted'>"+qtyOut(l.qty0,l.unit)+"</s> → ":"")+qtyOut(l.qty,l.unit);
  const extra=s==="tobuy"&&a.fromStore>0?" <span class='muted small'>("+h(T("in store"))+" "+qtyOut(a.fromStore,l.unit)+")</span>":"";
  return "<div class='mr-line"+(late?" late":"")+"' data-id='"+h(l.id)+"'><div class='mr-lm'><b>"+h(T(l.mat))+"</b> <span class='num'>"+q+"</span> "+h(T(l.unit))+extra+
    (l.qty0!=null&&l.apprBy?" <span class='muted small'>"+h(T("changed by"))+" @"+h(l.apprBy)+"</span>":"")+"</div><span class='chip mr-st "+c[0]+"'>"+h(T(c[1]))+"</span>"+(late?"<span class='chip bad'>"+h(T("Late"))+"</span>":"")+
    "<div class='mr-j small muted'>"+mrJourney(l,S).map(x=>"<span><b>"+h(T(x[0]))+"</b> "+h(mrDay(x[1]))+(x[2]?" · @"+h(x[2]):"")+"</span>").join(" › ")+"</div>"+
    (s==="rejected"&&l.rejNote?"<p class='mr-rej small'>"+h(T("Why"))+": "+h(l.rejNote)+"</p>":"")+mrLineActs(l,s)+"</div>"; }
// the engineer may cancel his line until it is bought, and change its quantity until it is approved or bought
function mrLineActs(l,s){ if(!l.uid||l.uid!==uid||adminViewing||sharedMode||l.issued>0||mrIsBought(l.id)) return "";
  const can=["pending","tobuy","instore","ready"].includes(s), qty=s==="pending"||(!l.apprBy&&(s==="tobuy"||s==="instore")); if(!can&&!qty) return "";
  return "<div class='mr-la'>"+(qty?"<button class='lnk small' data-act='mrLnQty' data-id='"+h(l.id)+"'>"+h(T("Change quantity"))+"</button>":"")+(can?"<button class='lnk small' data-act='stCancel' data-id='"+h(l.id)+"'>"+h(T("Cancel"))+"</button>":"")+"</div>"; }
function mrLnQtyForm(id){ const l=mrState().lines.find(x=>x.id===id); if(!l||l.uid!==uid) return; if(mrIsBought(id)) return toast(T("Already bought: it can no longer be changed or cancelled."));
  const m=modalShell(T("Change quantity"),"<p class='mr-job'><b>"+h(T(l.mat))+"</b></p><label class='fld w-sm'><span>"+h(T("Quantity"))+" ("+h(T(l.unit))+")</span><input id='mrLq' type='number' step='any' min='0' value='"+h(l.qty)+"'></label>",{ok:T("Save")}); const $=q=>m.box.querySelector(q);
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); }); $("#mrLq").focus();
  $("[data-ok]").onclick=()=>{ const q=num($("#mrLq").value); if(!(q>0)) return toast(T("Enter a quantity")); m.close(); guard(async()=>{ await mrLineUpdate(id,{qty:q}); render(); toast(T("Saved")); }); }; }
// other steps add their own buttons to a card (buyer, storekeeper …) through this list
const MR_ACTS=[g=>mrCanApprove()&&g.lines.some(l=>l.appr==="pending")?"<button class='btn small' data-act='mrApproveOpen' data-grp='"+h(g.grp)+"'>"+h(T("Approve or reject"))+"</button>":""];
// cards other steps put on top of "Needs me" (the buyer's To buy list, cost control's price checks)
const MR_TOP=[];
// the same for the site app's Requests tab (storekeeper: arriving, tell the engineer, ready to collect)
const MR_WK_TOP=[];
const MR_NEEDS=[(g,S)=>mrCanApprove()&&g.lines.some(l=>l.appr==="pending"), (g,S)=>g.uid===uid&&g.lines.some(l=>S.status[l.id]==="ready")];
function mrCard(g,S){ const late=g.lines.some(l=>S.late.has(l.id)); const title=g.job&&g.job.trade?T(g.job.trade)+" · "+(g.locName||""):(g.locName||T("Materials"));
  return "<div class='card mr-card"+(late?" late":"")+"' data-grp='"+h(g.grp)+"'><div class='card-h'><div class='mr-ch'><h3>"+h(title)+"</h3><span class='muted small'>@"+h(g.by)+" · "+h(mrDay(g.createdAt))+" · "+h(T("needed by"))+" <b class='"+(late?"up":"")+"'>"+h(mrDay(g.needBy))+"</b></span></div><div class='btn-row'>"+MR_ACTS.map(f=>f(g,S)).join("")+"</div></div>"+
    (g.note?"<p class='hint'>"+h(g.note)+"</p>":"")+(!(g.job&&g.job.conc)&&concTwice(g.lines.filter(l=>MR_OPEN.has(S.status[l.id]))).length?"<p class='hint warn-t'>"+h(T("This request asks for the same concrete twice. Cancel or reject the way you do not need."))+"</p>":"")+g.lines.map(l=>mrLineRow(l,S)).join("")+"</div>"; }
const mrOpenG=(g,S)=>g.lines.some(l=>MR_OPEN.has(S.status[l.id]));
const mrSortG=S=>(a,b)=>((b.lines.some(l=>S.late.has(l.id))?1:0)-(a.lines.some(l=>S.late.has(l.id))?1:0))||String(a.needBy).localeCompare(String(b.needBy))||(b.createdAt-a.createdAt);

/* ---------------- the Material requests tab (office) ---------------- */
let mrFilter="";
function renderMR(){
  if(!P.siteKey) return "<div class='empty-card'><h3>"+h(T("Start site tracking first"))+"</h3><p>"+h(T("Material requests come from the site app. Start site tracking in Site control."))+"</p></div>";
  const S=mrState(); const G=[...S.byGrp.values()].sort(mrSortG(S));
  const L={needs:G.filter(g=>MR_NEEDS.some(f=>f(g,S))),late:G.filter(g=>g.lines.some(l=>S.late.has(l.id))),open:G.filter(g=>mrOpenG(g,S)),done:G.filter(g=>!mrOpenG(g,S))};
  const top=MR_TOP.map(x=>x()).join(""); const topN=(top.match(/<div class='card /g)||[]).length; const f=mrFilter&&L[mrFilter]?mrFilter:(L.needs.length||top?"needs":"open");
  let s="<div class='toolbar'><div class='seg' role='tablist'>"+[["needs","Needs me"],["late","Late"],["open","All open"],["done","Done"]].map(([k,l])=>"<button class='"+(f===k?"on":"")+"' data-act='mrFilter' data-v='"+k+"'>"+h(T(l))+" <span class='num'>"+(L[k].length+(k==="needs"?topN:0))+"</span></button>").join("")+"</div><div class='grow'></div>"+
    (mrCanRequest()?"<button class='btn' data-act='mrNew'>＋ "+h(T("Request materials for a job"))+"</button>":"")+"</div>";
  if(f==="needs") s+=top;
  if(f==="needs"&&mrCanApprove()&&L.needs.some(g=>g.lines.some(l=>l.appr==="pending"))) s+="<h3 class='sub-h'>"+h(T("Awaiting your approval"))+"</h3>";
  return s+(L[f].length?L[f].map(g=>mrCard(g,S)).join(""):f==="needs"&&top?"":"<div class='empty-card'><h3>"+h(T("Nothing here"))+"</h3><p>"+h(T("Requests from engineers appear here with every step and its date."))+"</p></div>");
}
/* ---------------- the Requests tab (site app, never prices) ---------------- */
function wkRenderMR(){ const S=mrState(); const mineOnly=!wkCan("store"); const G=[...S.byGrp.values()].filter(g=>!mineOnly||g.uid===uid).sort(mrSortG(S));
  const open=G.filter(g=>mrOpenG(g,S)), done=G.filter(g=>!mrOpenG(g,S)).slice(0,10);
  let s=(wkCan("storeReq")?"<div class='btn-row mr-top'><button class='btn' data-act='mrNew'>＋ "+h(T("Request materials for a job"))+"</button></div>":"")+MR_WK_TOP.map(x=>x()).join("");
  s+=open.length?open.map(g=>mrCard(g,S)).join(""):"<div class='empty-card'><h3>"+h(T("No open requests"))+"</h3><p>"+h(T("Press Start work on a task, or request materials for a job here."))+"</p></div>";
  if(done.length) s+="<details class='mr-done'><summary>"+h(T("Done"))+" ("+done.length+")</summary>"+done.map(g=>mrCard(g,S)).join("")+"</details>";
  return s; }
// site Tasks tab: one button per job
function mrStartList(list){ if(!mrStepsOn()||!wkCan("storeReq")||!list.length) return "";
  return "<div class='card mr-start'><div class='card-h'><h3>"+h(T("Start work & request materials"))+"</h3></div>"+list.map(t=>"<div class='mr-task'><div><b>"+h(t.name)+"</b><span class='muted small'> "+h(datePair(mrDay(t.start),mrDay(t.end)))+"</span></div><button class='btn small' data-act='mrStartWork' data-id='"+h(t.id)+"'>"+h(T("Start work & request materials"))+"</button></div>").join("")+"</div>"; }

/* ---------------- way 1: the same steps inside the Store screen ---------------- */
{ const _sb=storeBody; storeBody=function(){ const base=_sb(); if(!mrStepsOn()) return base; let top="";
    if(mrCanRequest()) top+="<div class='btn-row mr-top'><button class='btn' data-act='mrNew'>＋ "+h(T("Request materials for a job"))+"</button></div>";
    if(mrCanApprove()){ const S=mrState(); const pend=[...S.byGrp.values()].filter(g=>g.lines.some(l=>l.appr==="pending")).sort(mrSortG(S)); if(pend.length) top+="<h3 class='sub-h'>"+h(T("Awaiting your approval"))+"</h3>"+pend.map(g=>mrCard(g,S)).join(""); }
    return top+base; }; }

/* ---------------- tabs, routes, actions ---------------- */
{ const i=TAB_ORDER.findIndex(t=>t[0]==="control"); TAB_ORDER.splice(i+1,0,["mreq","Material requests"]); }
{ const _ta=tabAllowed; tabAllowed=function(k){ if(k==="mreq") return !sharedMode&&mrTabOn()&&!!(P&&P.siteKey)&&(hasPerm("storeReq")||hasPerm("buy")||hasPerm("mrApprove")||hasPerm("priceCheck")||hasPerm("cash")||hasPerm("store")); return _ta(k); }; }
{ const _wt=wkTabs; wkTabs=function(){ const keep=wk.tab; const t=_wt(); wk.tab=keep; // the inner list resets a tab it does not know
    if(mrTabOn()&&(wkCan("storeReq")||wkCan("store"))){ const i=t.findIndex(x=>x[0]==="store"); const n=mrWkCount(); t.splice(i>=0?i+1:t.length,0,["mreq",n?T("Requests")+" ("+n+")":"Requests"]); }
    if(!t.some(x=>x[0]===wk.tab)) wk.tab=t[0][0]; return t; }; }
Object.assign(ACT,{ mrNew:()=>mrRequestForm(null), mrStartWork:d=>{ const t=mrSrc().tasks.find(x=>x.id===d.id); if(t) mrRequestForm({loc:t.loc,trade:t.trade,taskId:t.id}); },
  mrApproveOpen:d=>mrApproveForm(d.grp), mrFilter:d=>{ mrFilter=d.v; render(); }, mrLnQty:d=>mrLnQtyForm(d.id) });
["mrNew","mrStartWork","mrApproveOpen","mrFilter","mrLnQty","stCancel"].forEach(a=>RO_ACTS.add(a));
