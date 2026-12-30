//@{full
/* ============================================================
   v22 — store (stock, requests, hand-outs) · supplier quotes ·
         subcontractor accounts · equipment & fuel · client portal
   ============================================================ */
let storeMoves=[], quotes=[], subs=[], subPays=[], equip=[], equipLog=[], clientDecisions=[];
//@}
const today_=()=>new Date().toISOString().slice(0,10);
//@{full
const me_=()=>view==="worker"&&wk?{by:wk.mem.username,role:wk.mem.role}:{by:profile?profile.username:"",role:myRole};

/* ---------------- 1. STORE ----------------
   in    = what the buyer bought (each purchase goes into the store) or what the
           storekeeper received; if daily reports recorded more deliveries, that counts
   out   = handed out by the storekeeper; if engineers reported using more than was
           handed out, the extra comes out too   (out = max(handed out, used))
   stock = in + corrections − out                                                   */
const storeKey=()=>view==="worker"&&wk?wk.key:(P&&P.siteKey);
const storeCol=()=>"w/"+storeKey()+"/x/s";
async function loadStore(){ const k=storeKey(); if(!k){ return []; } try{ const s=await db.collection("w/"+k+"/x/s").get(); return s.docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ return siteKept(e,view==="worker"&&wk?wk.store:storeMoves); } }
function storeEst(){ if(view==="worker"&&wk) return [].concat(...Object.keys(wk.data.locs||{}).map(estMatsAt));
  const out=[]; try{ reportLocs().forEach(rl=>estMatsAt(rl).forEach(x=>out.push(x))); }catch(e){} return out; }
function storeState(){
  const moves=view==="worker"&&wk?(wk.store||[]):storeMoves, reports=view==="worker"&&wk?wk.reports:siteReports;
  const M=new Map(); const g=(k,mat,unit)=>{ let e=M.get(k); if(!e){ e={k,mat:mat||String(k).split("|")[0],unit:unit||String(k).split("|")[1]||"",inMv:0,del:0,out:0,used:0,adj:0,est:0,reqOpen:0,reqs:[]}; M.set(k,e); } return e; };
  storeEst().forEach(x=>{ g(matKey(x.mat,x.unit),x.mat,x.unit).est+=num(x.qty); });
  const agg=siteAgg(reports);
  Object.keys(agg.used).forEach(key=>{ const mk=key.slice(key.indexOf("|")+1); g(mk).used+=agg.used[key]; });
  agg.deliveries.forEach(d=>{ if(d.k) g(d.k).del+=num(d.qty); });
  const issued={}; moves.forEach(m=>{ if(m.type==="out"&&m.reqId) issued[m.reqId]=(issued[m.reqId]||0)+num(m.qty); });
  moves.forEach(m=>{ if(!m.k) return; const e=g(m.k,m.mat,m.unit);
    if(m.type==="in") e.inMv+=num(m.qty); else if(m.type==="out") e.out+=num(m.qty); else if(m.type==="adj") e.adj+=num(m.qty);
    else if(m.type==="req"&&m.status!=="cancelled"&&m.appr!=="pending"&&m.appr!=="rejected"){ const rem=Math.max(0,num(m.qty)-(issued[m.id]||0)); if(rem>1e-6){ e.reqOpen+=rem; e.reqs.push(Object.assign({},m,{rem})); } } });
  const inc=view==="worker"&&wk?(wk.inc||[]):(typeof MR!=="undefined"&&MR.inc||[]); const way={}; inc.forEach(x=>{ const r=num(x.qty)-num(x.recvQty); if(r>1e-9) way[x.k]=(way[x.k]||0)+r; });
  M.forEach(e=>{ e.recv=Math.max(e.inMv,e.del); e.taken=Math.max(e.out,e.used); e.stock=r2(e.recv+e.adj-e.taken); e.way=r2(way[e.k]||0); e.short=Math.max(0,r2(e.reqOpen-Math.max(0,e.stock)-e.way)); });
  return {M,issued,moves};
}
function reqStatus(m,issued){ if(m.status==="cancelled") return "cancelled"; if(m.appr==="rejected") return "rejected"; if(m.appr==="pending") return "pending"; const got=issued[m.id]||0; return got>=num(m.qty)-1e-6?"issued":got>0?"partly":"open"; }
function availChip(stock,need,unit){ if(stock<=1e-6) return "<span class='chip bad'>"+h(T("Not in store"))+"</span>"; if(need!=null&&stock<need-1e-6) return "<span class='chip warn'>"+h(T("Only {0} in store").replace("{0}",qtyOut(stock,unit)+" "+T(unit)))+"</span>"; return "<span class='chip ok'>"+h(T("Available"))+" · <span class='num'>"+qtyOut(stock,unit)+"</span> "+h(T(unit))+"</span>"; }
const STATUS_CHIP={pending:["warn","Awaiting approval"],rejected:["bad","Rejected"],open:["warn","Waiting"],partly:["warn","Partly handed out"],issued:["ok","Handed out"],cancelled:["muted","Cancelled"]};
async function addMove(d){ const m=Object.assign({date:today_(),createdAt:Date.now(),uid},me_(),d); const r=await db.collection(storeCol()).add(m); m.id=r.id; if(view==="worker"&&wk) wk.store=(wk.store||[]).concat([m]); else storeMoves=storeMoves.concat([m]); return m; }
async function refreshStore(){ const l=await loadStore(); if(view==="worker"&&wk) wk.store=l; else storeMoves=l; }
function storeLocs(){ if(view==="worker"&&wk) return Object.keys(wk.data.locs||{}).map(rl=>({value:rl,label:locName(rl,wk.S)})); return reportLocs().map(rl=>({value:rl,label:locName(rl)})); }
function matOptions(st,sel){ const list=[...st.M.values()].filter(e=>concOpen(e.mat)==null).sort((a,b)=>T(a.mat).localeCompare(T(b.mat)));
  return list.map(e=>"<option value='"+h(e.k)+"'"+(e.k===sel?" selected":"")+">"+h(T(e.mat))+" ("+h(T(e.unit))+") — "+h(T("in store"))+": "+qtyOut(Math.max(0,e.stock),e.unit)+"</option>").join("")+"<option value='_other'"+(sel==="_other"?" selected":"")+">"+h(T("Other material"))+"…</option>"; }
// one form for: request (engineer), hand out (storekeeper), receive, stock count
function storeForm(kind,preset){
  preset=preset||{}; const state=()=>{ const s=storeState();
    if(kind==="req") concBoth(concParts(false)).forEach(x=>{ if(!s.M.has(matKey(x.mat,x.unit))) s.M.set(matKey(x.mat,x.unit),{k:matKey(x.mat,x.unit),mat:x.mat,unit:x.unit,est:0,stock:0,reqOpen:0}); });   // the engineer chooses for his job, whatever the office plans
    return s; }; let st=state();
  const titles={req:"Request material",out:"Hand out from store",in:"Receive into store",adj:"Stock count"};
  const oks={req:"Send request",out:"Hand out",in:"Receive",adj:"Save count"};
  const locOpts=storeLocs(); const k0=preset.k||(([...st.M.values()].find(e=>e.est>0&&concOpen(e.mat)==null)||{}).k)||"_other";
  let body="<label class='fld'><span>"+h(T("Material"))+"</span><select id='sfK'>"+matOptions(st,k0)+"</select></label>"+
    "<div class='row-fields' id='sfOther' hidden><label class='fld'><span>"+h(T("Material name"))+"</span><input id='sfMat'></label><label class='fld w-xs'><span>"+h(T("Unit"))+"</span><input id='sfUnit' value='pcs'></label></div>"+
    "<div id='sfAv' class='sf-av'></div>"+
    "<div class='row-fields'><label class='fld w-sm'><span>"+h(T(kind==="adj"?"Counted in store":"Quantity"))+"</span><input id='sfQ' type='number' step='any' min='0' value='"+h(preset.qty!=null?r2(preset.qty):"")+"'></label>"+
    (kind==="req"||kind==="out"?"<label class='fld'><span>"+h(T("For which place"))+"</span><select id='sfLoc'>"+[{value:"",label:"—"}].concat(locOpts).map(o=>"<option value='"+h(o.value)+"'"+(o.value===(preset.loc||"")?" selected":"")+">"+h(o.label)+"</option>").join("")+"</select></label>":"")+
    (kind==="req"?"<label class='fld w-sm'><span>"+h(T("Needed by"))+"</span><input id='sfNeed' type='date' value='"+h(today_())+"'></label>":"")+
    (kind==="out"?"<label class='fld w-sm'><span>"+h(T("Given to"))+"</span><input id='sfTo' value='"+h(preset.to||"")+"' placeholder='"+h(T("name or @username"))+"'></label>":"")+
    (kind==="in"?"<label class='fld'><span>"+h(T("Supplier (optional)"))+"</span><input id='sfSup'></label>":"")+"</div>"+
    "<label class='fld'><span>"+h(T("Note (optional)"))+"</span><input id='sfNote' value='"+h(preset.note||"")+"'></label>"+
    (kind==="req"?"<label class='chk'><input type='checkbox' id='sfBoq'> "+h(T("Also ask to add it to the bill of quantities (for example safety boots and helmets)"))+"</label>":"")+(kind==="in"?mrInvHtml():"");
  const m=modalShell(T(titles[kind]),body,{ok:T(oks[kind])}); const $=q=>m.box.querySelector(q);
  const inv=kind==="in"?mrInvBind(m.box,()=>{ const kv=$("#sfK").value, e=kv==="_other"?null:st.M.get(kv); return mrInvoiceName(today_(),$("#sfSup").value.trim(),T(e?e.mat:$("#sfMat").value.trim())); }):null;
  if(inv) ["#sfK","#sfSup","#sfMat"].forEach(q=>{ $(q).addEventListener("input",inv.refresh); $(q).addEventListener("change",inv.refresh); });
  const cur=()=>{ const k=$("#sfK").value; return k==="_other"?null:st.M.get(k); };
  const paint=()=>{ const e=cur(); $("#sfOther").hidden=$("#sfK").value!=="_other"; const q=num($("#sfQ").value);
    if(!e){ $("#sfAv").innerHTML=""; return; }
    let t=availChip(e.stock,kind==="req"||kind==="out"?q||null:null,e.unit);
    if(e.reqOpen>0) t+=" <span class='muted small'>"+h(T("Already requested"))+": "+qtyOut(e.reqOpen,e.unit)+"</span>";
    if(kind==="req"&&q>0&&e.stock<q-1e-6) t+="<p class='hint warn-t'>"+h(T("Not enough in store. The buyer sees your request on the list to buy."))+"</p>";
    if(kind==="out"&&q>0&&e.stock<q-1e-6) t+="<p class='hint warn-t'>"+h(T("This is more than the store shows. Record it only if it was really handed out."))+"</p>";
    if(kind==="adj"&&$("#sfQ").value!=="") t+="<p class='hint'>"+h(T("Correction"))+": <b class='num'>"+(q-e.stock>0?"+":"")+fmt(q-e.stock,2)+" "+h(T(e.unit))+"</b></p>";
    $("#sfAv").innerHTML=t; };
  ["#sfK","#sfQ"].forEach(q=>{ $(q).addEventListener("input",paint); $(q).addEventListener("change",paint); }); paint(); if(kind!=="req"&&!preset.reqId) concInForm(m.box,$("#sfK"),()=>{ const v=$("#sfK").value; st=state(); return matOptions(st,v); });
  m.box.querySelectorAll("[data-x]").forEach(b=>b.onclick=m.close); m.ov.addEventListener("keydown",e=>{ if(e.key==="Escape") m.close(); });
  $("#sfQ").focus();
  $("[data-ok]").onclick=()=>{ const kv=$("#sfK").value; let mat,unit,k; if(kv==="_other"){ mat=$("#sfMat").value.trim(); unit=$("#sfUnit").value.trim()||"pcs"; if(!mat) return toast(T("Enter the material name")); k=matKey(mat,unit); } else { const e=st.M.get(kv); mat=e.mat; unit=e.unit; k=kv; }
    const q=num($("#sfQ").value); if(kind!=="adj"&&!(q>0)) return toast(T("Enter a quantity")); if(kind==="adj"&&$("#sfQ").value==="") return toast(T("Enter a quantity"));
    const d={type:kind,k,mat,unit,qty:q,note:$("#sfNote").value.trim()};
    if(kind==="req"){ d.loc=$("#sfLoc").value; d.locName=placeEn(d.loc); d.needBy=$("#sfNeed").value; d.status="open"; }
    if(kind==="out"){ d.loc=$("#sfLoc").value; d.locName=placeEn(d.loc); d.to=$("#sfTo").value.trim(); if(preset.reqId) d.reqId=preset.reqId; }
    if(kind==="in") d.supplier=$("#sfSup").value.trim();
    if(kind==="adj"){ const e=st.M.get(k); d.qty=r2(q-(e?e.stock:0)); d.counted=q; if(Math.abs(d.qty)<1e-9){ m.close(); return toast(T("The count matches the store")); } }
    const toBoq=kind==="req"&&!!$("#sfBoq")&&$("#sfBoq").checked; const invFiles=inv?inv.files():[], invName=inv?inv.name():""; m.close(); guard(async()=>{ await addMove(d); if(toBoq) await addBoqReq(d);
      const invId=invFiles.length?await mrStoreInvoice(invFiles,invName,{inId:null,pid:null,sup:d.supplier||"",mat,k}):null; if(P&&view!=="worker") logAct({req:"Material request",out:"Handed out from store",in:"Received into store",adj:"Stock count"}[kind],fmt(q,2)+" "+unit+" "+trTo(mat,"en")); render(); toast(T({req:"Request sent",out:"Handed out",in:"Received",adj:"Stock corrected"}[kind])); if(typeof invId!=="undefined"&&invId) mrAfter("inv",{name:mrPdfName(invName)}); }); };
}
async function cancelReq(id){ const list=view==="worker"&&wk?wk.store:storeMoves; const m=list.find(x=>x.id===id); if(!m) return;
  if(!canStore()&&mrIsBought(id)) return toast(T("Already bought: it can no longer be changed or cancelled."));
  if(!await confirmBox(T("Cancel this request?"),h(fmt(m.qty,2)+" "+T(m.unit)+" "+T(m.mat)),T("Cancel request"))) return;
  await db.doc(storeCol()+"/"+id).update({status:"cancelled",cancelledBy:me_().by,cancelledAt:Date.now()}); m.status="cancelled"; render(); }
function canStore(){ if(view==="worker"&&wk) return wkCan("store"); if(adminViewing||sharedMode) return false; return hasPerm("store")&&baseCanWrite||canManage()||canBuy(); }
function canRequest(){ if(view==="worker"&&wk) return wkCan("storeReq"); if(adminViewing||sharedMode) return false; return hasPerm("storeReq")&&baseCanWrite||canManage(); }
function reqRow(m,st,showAct){ const e=st.M.get(m.k)||{stock:0,unit:m.unit}; const s=reqStatus(m,st.issued); const c=STATUS_CHIP[s]; const got=st.issued[m.id]||0;
  return "<div class='rq'><div class='rq-m'><b>"+h(T(m.mat))+"</b> <span class='num'>"+qtyOut(m.qty,m.unit)+" "+h(T(m.unit))+"</span>"+(got>0&&s!=="issued"?" <span class='muted small'>("+h(T("handed out"))+" "+qtyOut(got,m.unit)+")</span>":"")+
    "<span class='muted small'>"+[placeOf(m),"@"+(m.by||""),m.needBy?T("needed by")+" "+fmtDate(Date.parse(m.needBy)):"",m.note].filter(Boolean).map(h).join(" · ")+"</span></div>"+
    "<div class='rq-s'><span class='chip "+c[0]+"'>"+h(T(c[1]))+"</span>"+(s==="open"||s==="partly"?availChip(e.stock,m.qty-got,m.unit):"")+"</div>"+
    (showAct&&(s==="open"||s==="partly")?"<div class='rq-a'>"+(canStore()?"<button class='btn small' data-act='stOut' data-req='"+h(m.id)+"'>"+h(T("Hand out"))+"</button>":"")+((canStore()||m.uid===uid&&!mrIsBought(m.id))?"<button class='btn small ghost' data-act='stCancel' data-id='"+h(m.id)+"'>"+h(T("Cancel"))+"</button>":"")+"</div>":"")+"</div>"; }
function storeBody(){
  const st=storeState(); const list=[...st.M.values()].filter(e=>e.recv||e.taken||e.adj||e.reqOpen||e.est).sort((a,b)=>(b.short-a.short)||T(a.mat).localeCompare(T(b.mat)));
  const open=st.moves.filter(m=>m.type==="req"&&["open","partly"].indexOf(reqStatus(m,st.issued))>=0).sort((a,b)=>(a.needBy||"").localeCompare(b.needBy||""));
  const role=view==="worker"&&wk?wk.mem.role:myRole; const eng=role==="engineer";
  const inStock=list.filter(e=>e.stock>1e-6).length, empty=list.filter(e=>e.recv>0&&e.stock<=1e-6).length, short=list.filter(e=>e.short>0);
  let s="<div class='sum-strip'><div><span>"+h(T("Materials in store"))+"</span><b class='num'>"+inStock+"</b></div><div class='"+(empty?"up":"")+"'><span>"+h(T("Used up"))+"</span><b class='num'>"+empty+"</b></div><div><span>"+h(T("Open requests"))+"</span><b class='num'>"+open.length+"</b></div><div class='"+(short.length?"up":"")+"'><span>"+h(T("Requested but missing"))+"</span><b class='num'>"+short.length+"</b></div></div>";
  s+="<div class='btn-row st-acts'>"+(canRequest()?"<button class='btn' data-act='stReq'>＋ "+h(T("Request material"))+"</button>":"")+(canStore()?"<button class='btn ghost' data-act='stOut'>"+h(T("Hand out"))+"</button><button class='btn ghost' data-act='stIn'>"+h(T("Receive into store"))+"</button><button class='btn ghost' data-act='stAdj'>"+h(T("Stock count"))+"</button>":"")+"<button class='btn ghost' data-act='stRefresh'>↻ "+h(T("Refresh"))+"</button></div>";
  const mine=eng?st.moves.filter(m=>m.type==="req"&&m.uid===uid).sort((a,b)=>b.createdAt-a.createdAt).slice(0,20):[];
  if(eng) s+="<div class='card'><div class='card-h'><h3>"+h(T("My requests"))+"</h3></div>"+(mine.length?mine.map(m=>reqRow(m,st,true)).join(""):"<p class='hint'>"+h(T("Ask the storekeeper for material. You see straight away whether it is in the store."))+"</p>")+"</div>";
  if(!eng) s+="<div class='card'><div class='card-h'><h3>"+h(T("Open requests"))+"</h3></div>"+(open.length?open.map(m=>reqRow(m,st,true)).join(""):"<p class='hint'>"+h(T("No open requests. Engineers request material from their phones; requests appear here."))+"</p>")+"</div>";
  if(short.length&&!eng) s+="<div class='card st-buy'><div class='card-h'><h3>"+h(T("To buy for open requests"))+"</h3>"+(view!=="worker"&&canBuy()?"<button class='btn small' data-act='addPurchase'>+ "+h(T("Record a purchase"))+"</button>":"")+"</div><div class='tbl-wrap'><table><thead><tr><th>Material</th><th class='r'>"+h(T("Requested"))+"</th><th class='r'>"+h(T("In store"))+"</th><th class='r'>"+h(T("Missing"))+"</th></tr></thead><tbody>"+
    short.map(e=>"<tr><td><b>"+h(T(e.mat))+"</b> <span class='muted small'>"+h(T(e.unit))+"</span></td><td class='r num'>"+qtyOut(e.reqOpen,e.unit)+"</td><td class='r num'>"+qtyOut(Math.max(0,e.stock),e.unit)+"</td><td class='r num up strong'>"+qtyOut(e.short,e.unit)+"</td></tr>").join("")+"</tbody></table></div></div>";
  const act=list.filter(e=>e.recv||e.taken||e.adj||e.reqOpen), idle=list.filter(e=>!(e.recv||e.taken||e.adj||e.reqOpen));
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Store levels"))+"</h3></div><div class='tbl-wrap'><table class='st-tbl'><thead><tr><th>Material</th><th class='r'>"+h(T("Received"))+"</th><th class='r'>"+h(T("Taken out"))+"</th><th class='r'>"+h(T("In store"))+"</th><th>"+h(T("Status"))+"</th></tr></thead><tbody>"+
    (act.length?act.map(e=>{ const still=Math.max(0,e.est-e.taken); const low=e.recv>0&&e.stock<=e.recv*0.15&&still>e.stock;
      return "<tr><td><b>"+h(T(e.mat))+"</b> <span class='muted small'>"+h(T(e.unit))+"</span></td><td class='r num'>"+(e.recv?qtyOut(e.recv,e.unit):"—")+"</td><td class='r num' title='"+h(T("Handed out")+": "+fmt(e.out,2)+" · "+T("Used in reports")+": "+fmt(e.used,2))+"'>"+(e.taken?qtyOut(e.taken,e.unit):"—")+"</td><td class='r num strong "+(e.stock<0?"up":"")+"'>"+qtyOut(e.stock,e.unit)+"</td><td>"+(e.stock<=1e-6?(!e.recv&&!e.reqOpen?"<span class='chip muted'>"+h(T("Not bought yet"))+"</span>":"<span class='chip bad'>"+h(T(e.recv?"Used up":"Not in store"))+"</span>"):low?"<span class='chip warn'>"+h(T("Low"))+"</span>":"<span class='chip ok'>"+h(T("Available"))+"</span>")+(e.reqOpen?" <span class='muted small'>"+h(T("requested"))+" "+qtyOut(e.reqOpen,e.unit)+"</span>":"")+"</td></tr>"; }).join(""):"<tr><td colspan='5' class='muted'>"+h(T("Nothing in the store yet."))+"</td></tr>")+"</tbody></table></div>"+
    (idle.length?"<details class='st-idle'><summary>"+h(T("Not bought yet"))+": <b class='num'>"+idle.length+"</b> "+h(T("materials"))+"</summary><p>"+idle.map(e=>h(T(e.mat))+" <span class='muted small'>"+h(T(e.unit))+"</span>").join(" · ")+"</p></details>":"")+
    "<p class='hint'>"+h(T("Received = bought by the buyer or received by the storekeeper. Taken out = handed out by the storekeeper; if engineers reported using more, the extra counts too."))+"</p></div>";
  const recent=st.moves.filter(m=>m.type!=="req").sort((a,b)=>b.createdAt-a.createdAt).slice(0,15);
  if(recent.length&&!eng) s+="<div class='card'><div class='card-h'><h3>"+h(T("Recent store movements"))+"</h3></div><div class='tbl-wrap'><table><thead><tr><th>Date</th><th>"+h(T("Movement"))+"</th><th>Material</th><th class='r'>Qty</th><th>"+h(T("Details"))+"</th><th>By</th></tr></thead><tbody>"+
    recent.map(m=>"<tr><td class='num small'>"+h(dayTx(m.date))+"</td><td><span class='chip "+(m.type==="in"?"ok":m.type==="out"?"":"muted")+"'>"+h(T({in:m.src==="purchase"?"Bought":"Received",out:"Handed out",adj:"Correction"}[m.type]||m.type))+"</span></td><td>"+h(T(m.mat))+"</td><td class='r num'><bdi dir='ltr'>"+(m.type==="out"?"−\u00A0":m.type==="adj"&&m.qty<0?"":"+\u00A0")+qtyOut(m.qty,m.unit)+"</bdi> "+h(T(m.unit))+"</td><td class='small'>"+h([placeOf(m),m.to,m.supplier,m.note].filter(Boolean).join(" · "))+"</td><td class='small'>@"+h(m.by||"")+"</td></tr>").join("")+"</tbody></table></div></div>";
  return s;
}
// buyer's purchases go into the store automatically (kept in step with the purchase list)
let syncing=false;
async function syncStockIns(){
  if(syncing||!P||!P.siteKey||view!=="project"||sharedMode||adminViewing||!(canBuy()||canManage())) return; syncing=true; const on=here(), base="w/"+P.siteKey+"/x/s";   // the store of this project, whatever is opened meanwhile
  try{ const pur=await getAll("purchases"); if(!on()) return; const moves=await loadStore(); if(!on()) return; const byP={}; moves.filter(m=>m.type==="in"&&m.src==="purchase").forEach(m=>{ byP[m.pid]=m; }); let ch=0;
    ugMute++;
    try{ for(const p of pur){ if(p.v) continue; // v30: stock goes up when the storekeeper receives it
        const m=byP[p.id]; delete byP[p.id];
        if(!m){ await db.collection(base).add({type:"in",src:"purchase",pid:p.id,k:p.k,mat:p.mat,unit:p.unit,qty:num(p.qty),date:p.date||today_(),by:p.by||"",supplier:p.supplier||"",createdAt:p.createdAt||Date.now()}); ch++; }
        else if(m.k!==p.k||num(m.qty)!==num(p.qty)){ await db.doc(base+"/"+m.id).update({k:p.k,mat:p.mat,unit:p.unit,qty:num(p.qty)}); ch++; } }
      for(const id in byP){ await db.doc(base+"/"+byP[id].id).delete(); ch++; } } finally{ ugMute--; }
    if(!on()) return; if(ch){ const L=await loadStore(); if(!on()) return; storeMoves=L; if(tab==="control") render(); else updBell(); } else storeMoves=moves;
  }catch(e){ console.warn("store sync",e); } finally{ syncing=false; }
}

/* ---------------- 2. SUPPLIER QUOTES ---------------- */
function canQuote(){ return canBuy(); }
async function loadQuotes(){ const on=here(); let L=[]; try{ L=(await getAll("quotes")).sort((a,b)=>(b.date||"").localeCompare(a.date||"")); }catch(e){} if(on()) quotes=L; }
function cmpVal(q){ return conv(num(q.price),normCur(q.cur),curCode()); }
function quotesCard(){
  if(!isPriceRole()||sharedMode) return "";
  if(!P.__qloaded){ P.__qloaded=true; loadQuotes().then(()=>{ if(tab==="purchase") render(); }); }
  const byK=new Map(); quotes.forEach(q=>{ const l=byK.get(q.k)||[]; l.push(q); byK.set(q.k,l); });
  let s="<div class='card'><div class='card-h'><h3>"+h(T("Supplier prices"))+"</h3>"+(canQuote()?"<button class='btn small' data-act='addQuote'>+ "+h(T("Add a quote"))+"</button>":"")+"</div>";
  if(!byK.size) return s+"<p class='hint'>"+h(T("Write down the price each supplier gives you for cement, steel, tiles and so on. The cheapest is marked, and one click makes it the price for site costs."))+"</p></div>";
  s+="<div class='qt-grid'>";
  [...byK.entries()].sort((a,b)=>T(a[1][0].mat).localeCompare(T(b[1][0].mat))).forEach(([k,l])=>{ const sorted=l.slice().sort((a,b)=>cmpVal(a)-cmpVal(b)); const mixed=new Set(l.map(q=>normCur(q.cur))).size>1; const cur=(P.matPrices||{})[k]; const curC=(P.matPricesCur||{})[k];
    const best=cmpVal(sorted[0]), worst=cmpVal(sorted[sorted.length-1]);
    s+="<div class='qt'><div class='qt-h'><b>"+h(T(sorted[0].mat))+"</b> <span class='muted small'>"+h(T("per"))+" "+h(T(sorted[0].unit))+"</span>"+(sorted.length>1&&worst>best?"<span class='chip ok small'>"+h(T("save"))+" "+fmt((worst-best)/worst*100,0)+"%</span>":"")+"</div>"+
      sorted.map((q,i)=>{ const used=cur!=null&&num(cur)===num(q.price)&&normCur(curC)===normCur(q.cur);
        return "<div class='qt-r"+(i===0?" best":"")+"'><span class='qt-s'>"+(i===0&&sorted.length>1?"★ ":"")+h(q.supplier)+"<em class='muted small'>"+h([q.date?fmtDate(Date.parse(q.date)):"",q.note].filter(Boolean).join(" · "))+"</em></span><b class='num'>"+nat(q.price,q.cur)+"</b>"+
          (canQuote()?"<span class='qt-a'>"+(used?"<span class='chip ok'>"+h(T("In use"))+"</span>":"<button class='btn small ghost' data-act='useQuote' data-id='"+h(q.id)+"'>"+h(T("Use price"))+"</button>")+"<button class='icon-btn danger' data-act='delQuote' data-id='"+h(q.id)+"' aria-label='Delete'>×</button></span>":"")+"</div>"; }).join("")+
      (mixed?"<p class='hint'>"+h(T("Prices in the two currencies are compared at today's rate."))+"</p>":"")+"</div>"; });
  return s+"</div></div>";
}
async function addQuote(){
  const list=()=>purchaseList(items).filter(e=>concOpen(e.mat)==null).map(e=>({value:matKey(e.mat,e.unit),label:T(e.mat)+" ("+T(e.unit)+")"})).concat([{value:"_other",label:T("Other material")+"…"}]), pl=list();
  const f=await openModal({title:T("Supplier quote"),ok:T("Save"),fields:[
    {name:"k",label:"Material",type:"select",value:pl[0].value,options:pl},
    {name:"other",label:"Other material name (if not in the list)"},{name:"ounit",label:"Unit (other material)",value:"pcs"},
    {name:"supplier",label:"Supplier"},{name:"price",label:"Unit price",type:"number",step:"any"},curField(),
    {name:"date",label:"Date",type:"date",value:today_()},{name:"note",label:"Note (optional)",placeholder:"e.g. delivery included, valid 1 week"}],after:b=>concInForm(b,b.querySelector("select"),()=>optHtml(list()))});
  if(!f||!f.supplier.trim()||!(num(f.price)>0)) return f&&toast(T("Enter the supplier and price"));
  let mat,unit; if(f.k==="_other"){ mat=f.other.trim()||"Other"; unit=f.ounit.trim()||"pcs"; } else [mat,unit]=f.k.split("|");
  const d={k:matKey(mat,unit),mat,unit,supplier:f.supplier.trim(),price:num(f.price),cur:normCur(f.cur),date:f.date,note:f.note||"",by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("quotes").add(d); quotes.unshift(Object.assign({id:r.id},d)); logAct("Supplier quote",d.supplier+" · "+trTo(mat,"en")+" · "+moneyIn(d.cur,d.price)); render(); toast("Saved");
}
async function useQuote(id){ const q=quotes.find(x=>x.id===id); if(!q) return;
  P.matPrices=Object.assign({},P.matPrices||{},{[q.k]:num(q.price)}); P.matPricesCur=Object.assign({},P.matPricesCur||{},{[q.k]:normCur(q.cur)});
  await projDoc().update({matPrices:P.matPrices,matPricesCur:P.matPricesCur}); aggCache=null; logAct("Price from quote",trTo(q.mat,"en")+" · "+q.supplier+" · "+moneyIn(normCur(q.cur),q.price)); render(); toast(T("Price set for site costs")); }
async function delQuote(id){ if(!await confirmBox(T("Delete quote?"),"",T("Delete"))) return; await pdoc("quotes",id).delete(); quotes=quotes.filter(x=>x.id!==id); render(); }

/* ---------------- 3. SUBCONTRACTORS ---------------- */
function tradeProgress(){ const m={}; try{ if(!siteLoaded) return m; const agg=siteAgg(); items.forEach(li=>{ const t=li.category||"Other"; if(m[t]==null) m[t]=progOfItems(tradeItems(t),agg); }); }catch(e){} return m; }
function subCalc(sb){ const tp=tradeProgress(); const pct=sb.auto&&sb.trade&&tp[sb.trade]!=null?tp[sb.trade]:num(sb.pct); const c=normCur(sb.cur);
  const earned=num(sb.amount)*pct/100, ret=earned*num(sb.retPct)/100; const pays=subPays.filter(p=>p.subId===sb.id); let paid=0; const conv=[], noRate=[]; // conv = taken off at the payment's own rate; noRate = not taken off, named instead
  pays.forEach(p=>{ const st=subSettle(p,c); if(!st.ok) return noRate.push(p); paid+=st.amount; if(st.conv) conv.push({p,st}); });
  let due=earned-ret-paid; if(conv.some(o=>Math.abs(due)<payTol(curOf(c),mrDinarRate(normCur(o.p.cur),c,o.p.fx,cursNow())))||pays.some(p=>Math.abs(due)<num(p.tol)&&normCur(p.cur)===c)) due=0;   // a few dinars left by the rate cannot be paid
  return {pct,c,earned,ret,paid,conv,noRate,due,left:num(sb.amount)-paid,pays}; }
function subSettle(p,c){ const cur=normCur(p.cur), s=mrSettle(p.amount,cur,c,p.fx); return {cur:c,amount:s.amount,to:c,conv:cur!==c,ok:s.ok}; }
// under "Paid": what was paid in the other currency and what it takes off; a payment without a rate is named
function subPaidNote(k){ const a=k.conv.reduce((s,o)=>s+num(o.p.amount),0), b=k.conv.reduce((s,o)=>s+o.st.amount,0), o=k.c==="USD"?"IQD":"USD";
  return (k.conv.length?"<div class='muted small settle-t'>"+h(T("includes {0}").replace("{0}",ltr(moneyIn(o,a)+" = "+moneyIn(k.c,b))))+"</div>":"")+k.noRate.map(p=>"<div class='small settle-t settle-no'>"+h(noRateTxt(p))+"</div>").join(""); }
function scSubs(){
  if(!isPriceRole()) return "<p class='hint'>"+h(T("Only roles that see prices can open this."))+"</p>";
  const ed=canMoneyEdit(); let s="<div class='toolbar'><p class='hint grow'>"+h(T("Each subcontractor's agreed price, work done, payments and what you still owe. Payments count in site costs."))+"</p>"+(ed?"<button class='btn' data-act='editSub'>+ "+h(T("Subcontractor"))+"</button>":"")+"</div>";
  if(!subs.length) return s+"<div class='empty-card'><h3>"+h(T("No subcontractors yet"))+"</h3><p>"+h(T("Add the tiler, electrician, plasterer… with the price you agreed."))+"</p></div>";
  const tot={c:pZ(),e:pZ(),p:pZ(),d:pZ()};
  s+="<div class='tbl-wrap'><table class='sub-tbl'><thead><tr><th>"+h(T("Subcontractor"))+"</th><th class='r'>"+h(T("Contract"))+"</th><th>"+h(T("Work done"))+"</th><th class='r'>"+h(T("Value of work done"))+"</th><th class='r'>"+h(T("Paid"))+"</th><th class='r'>"+h(T("Balance due"))+"</th><th></th></tr></thead><tbody>";
  subs.forEach(sb=>{ const k=subCalc(sb); const c=k.c; tot.c[c]+=num(sb.amount); tot.e[c]+=k.earned; tot.p[c]+=k.paid; tot.d[c]+=k.due;
    s+="<tr><td><b>"+h(sb.name)+"</b><span class='muted small sub-l'>"+h([T(sb.trade||""),sb.phone].filter(Boolean).join(" · "))+"</span></td><td class='r num'>"+nat(sb.amount,c)+(num(sb.retPct)?"<div class='muted small'>"+h(T("retention"))+" "+fmt(sb.retPct,1)+"%</div>":"")+"</td><td><div class='ct-b'>"+bar(k.pct)+"<span class='num'>"+fmt(k.pct,1)+"%</span></div>"+(sb.auto?"<span class='muted small'>"+h(T("from site reports"))+"</span>":"")+"</td><td class='r num'>"+nat(k.earned,c)+"</td><td class='r num'>"+nat(k.paid,c)+subPaidNote(k)+"</td><td class='r num strong "+(k.due<-0.004?"up":"")+"'>"+nat(k.due,c)+(k.due<-0.004?"<div class='small up'>"+h(T("overpaid"))+"</div>":"")+"</td>"+
      "<td class='acts'>"+(ed?"<button class='btn small' data-act='subPay' data-id='"+h(sb.id)+"'>"+h(T("Pay"))+"</button><button class='icon-btn' title='Edit' data-act='editSub' data-id='"+h(sb.id)+"'>✎</button>":"")+"<button class='icon-btn' title='"+h(T("Statement"))+"' data-act='subStmt' data-id='"+h(sb.id)+"'>"+ICO.print+"</button><button class='icon-btn' title='WhatsApp' data-act='subWa' data-id='"+h(sb.id)+"'>"+ICO.wa+"</button></td></tr>"; });
  s+="</tbody><tfoot><tr><td>"+h(T("Total"))+"</td><td class='r num'>"+cellPair(tot.c)+"</td><td></td><td class='r num'>"+cellPair(tot.e)+"</td><td class='r num'>"+cellPair(tot.p)+"</td><td class='r num'>"+cellPair(tot.d)+"</td><td></td></tr></tfoot></table></div>";
  const pays=subPays.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")).map(p=>{ const sb=subs.find(x=>x.id===p.subId)||{name:"—",cur:p.cur}; return {p,sb,st:subSettle(p,normCur(sb.cur))}; }).filter((o,i)=>i<25||o.st.conv);
  if(pays.length) s+="<h4 class='sub-h'>"+h(T("Recent payments"))+"</h4><div class='tbl-wrap'><table class='sub-pays'><thead><tr><th>Date</th><th>"+h(T("Subcontractor"))+"</th><th class='r'>Amount</th><th>"+h(T("Note"))+"</th><th>By</th><th></th></tr></thead><tbody>"+pays.map(({p,sb,st})=>{ return "<tr><td class='num small'>"+h(dayTx(p.date))+"</td><td>"+h(sb.name)+"</td><td class='r num'>"+nat(p.amount,p.cur)+fxNote(p)+settleNote(p,st)+"</td><td class='small'>"+h(p.note||"")+"</td><td class='small'>@"+h(p.by||"")+"</td><td class='acts'>"+(ed?rateBtn("subPays",p,st)+"<button class='icon-btn danger' data-act='delSubPay' data-id='"+h(p.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>"; }).join("")+"</tbody></table></div>";
  return "<div class='card'>"+s+"</div>";
}
async function editSub(id){ const sb=id?subs.find(x=>x.id===id):null; const trades=[...new Set(items.map(li=>li.category||"Other"))];
  const f=await openModal({title:T(sb?"Edit subcontractor":"New subcontractor"),ok:T("Save"),fields:[
    {name:"name",label:"Name / company",value:sb?sb.name:""},{name:"trade",label:"Trade",type:"select",value:sb?sb.trade||"":"",options:[{value:"",label:"—"}].concat(trades.map(t=>({value:t,label:T(t)})))},
    {name:"phone",label:"Phone (optional)",value:sb?sb.phone||"":""},{name:"amount",label:"Agreed contract amount",type:"number",step:"any",value:sb?sb.amount:""},curField(sb?sb.cur:null),
    {name:"retPct",label:"Retention %",type:"number",step:"any",value:sb?num(sb.retPct):5},
    {name:"auto",label:"Work done comes from",type:"select",value:sb&&sb.auto?"auto":"manual",options:[{value:"manual",label:T("I enter the % myself")},{value:"auto",label:T("Site reports for this trade")}]},
    {name:"pct",label:"Work done % (if entered by hand)",type:"number",step:"any",value:sb?num(sb.pct):0},
    {name:"scope",label:"Scope / notes (optional)",value:sb?sb.scope||"":""}].concat(sb?[{name:"del",label:"Delete this subcontractor?",type:"select",value:"no",options:[{value:"no",label:"No"},{value:"yes",label:"Yes, delete"}]}]:[])});
  if(!f) return;
  if(sb&&f.del==="yes"){ if(subPays.some(p=>p.subId===sb.id)) return toast(T("Delete their payments first.")); await pdoc("subs",sb.id).delete(); subs=subs.filter(x=>x.id!==sb.id); render(); return; }
  if(!f.name.trim()) return toast(T("Enter a name"));
  const d={name:f.name.trim(),trade:f.trade,phone:f.phone.trim(),amount:num(f.amount),cur:normCur(f.cur),retPct:num(f.retPct),auto:f.auto==="auto",pct:Math.max(0,Math.min(100,num(f.pct))),scope:f.scope||""};
  if(sb){ await pdoc("subs",sb.id).update(d); Object.assign(sb,d); } else { d.createdAt=Date.now(); const r=await pcol("subs").add(d); subs.push(Object.assign({id:r.id},d)); }
  logAct(sb?"Edited subcontractor":"Added subcontractor",d.name,"cash"); render(); }
async function subPay(id){ const sb=subs.find(x=>x.id===id); if(!sb) return; const k=subCalc(sb);
  const q=openModal({title:T("Payment to {0}").replace("{0}",sb.name),ok:T("Save payment"),message:"<p class='hint'>"+h(T("Balance due"))+": <b class='num'>"+h(moneyIn(k.c,k.due))+"</b></p>",fields:[
    {name:"amount",label:"Amount",type:"number",step:"any",value:k.due>0?r2(k.due):""},curField(sb.cur),Object.assign(fxField(),{hint:T("Paying in the other currency? Enter the rate you agreed with the subcontractor.")}),{name:"date",label:"Date",type:"date",value:today_()},{name:"note",label:"Note (optional)",placeholder:"e.g. cash, cheque no."}]});
  const box=document.querySelector("#modal-root .modal-ov:last-child .modal"), $=i=>box.querySelector("[data-f='"+i+"']");
  settleLive(box,{after:$(0).closest(".fld"),amt:()=>$(0).value,cur:()=>$(1).value,fx:$(2),to:k.c,text:SETTLE_SUB}); const f=await q;
  if(!f||!(num(f.amount)>0)) return; if(!await owedSame([["subs",x=>x.id===sb.id],["subPays",x=>x.subId===sb.id]],[[sb],subPays])) return;
  const d={subId:sb.id,amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),date:f.date,note:f.note||"",loc:"pg",by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("subPays").add(d); subPays.push(Object.assign({id:r.id},d)); aggCache=null; logAct("Subcontractor payment",sb.name+" · "+moneyIn(d.cur,d.amount),"cash"); render(); toast(T("Payment saved")); }
async function delSubPay(id){ if(!await confirmBox(T("Delete payment?"),"",T("Delete"))) return; await pdoc("subPays",id).delete(); subPays=subPays.filter(x=>x.id!==id); render(); }
function subStmtHtml(sb){ const k=subCalc(sb); const c=k.c; const rtl=isRTL(); const tt=s=>h(T(s)); const mny=v=>h(moneyIn(c,v));
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+h(sb.name)+" — "+tt("Statement")+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:28px 36px}@page{size:A4;margin:14mm}"+LH_CSS+"h1{font-size:21px;margin:4px 0}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:12px}th,td{border:1px solid #c9d2dc;padding:6px 8px;text-align:start}th{background:#eef3f8}.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.tot td{font-weight:800;background:#eef3f8}.sig{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:56px}.sig div{border-top:1px solid #14202C;padding-top:6px;font-size:11px}</style></head><body>"+
    letterheadHtml()+"<h1>"+tt("Subcontractor statement")+"</h1><p>"+tt("Project")+": <b>"+h(P.name)+"</b> · "+tt("Subcontractor")+": <b>"+h(sb.name)+"</b>"+(sb.trade?" · "+h(T(sb.trade)):"")+" · "+tt("Date")+": "+h(fmtDate(Date.now()))+"</p>"+(sb.scope?"<p>"+h(sb.scope)+"</p>":"")+
    "<table><tr><td>"+tt("Agreed contract amount")+"</td><td class='n'>"+mny(sb.amount)+"</td></tr><tr><td>"+tt("Work done")+"</td><td class='n'>"+fmt(k.pct,1)+"%</td></tr><tr><td>"+tt("Value of work done")+"</td><td class='n'>"+mny(k.earned)+"</td></tr><tr><td>"+tt("Less retention")+" "+fmt(num(sb.retPct),1)+"%</td><td class='n'>− "+mny(k.ret)+"</td></tr><tr><td>"+tt("Less paid to date")+"</td><td class='n'>− "+mny(k.paid)+"</td></tr><tr class='tot'><td>"+tt("Balance due")+"</td><td class='n'>"+mny(k.due)+"</td></tr></table>"+
    "<table><thead><tr><th>"+tt("Date")+"</th><th>"+tt("Note")+"</th><th class='n'>"+tt("Amount")+"</th></tr></thead><tbody>"+(k.pays.length?k.pays.slice().sort((a,b)=>(a.date||"").localeCompare(b.date||"")).map(p=>"<tr><td>"+h(dayTx(p.date))+"</td><td>"+h(p.note||"")+"</td><td class='n'>"+h(ltr(moneyIn(normCur(p.cur),p.amount)))+(o=>o?"<br><small>"+h(ltr("= "+moneyIn(c,o.st.amount)+" (1 "+curOf("USD")+" = "+fmt(p.fx,4)+" "+curOf("IQD")+")"))+"</small>":"")(k.conv.find(o=>o.p===p))+"</td></tr>").join(""):"<tr><td colspan='3'>—</td></tr>")+"</tbody></table>"+k.noRate.map(p=>"<p>"+h(noRateTxt(p))+"</p>").join("")+
    "<div class='sig'><div>"+tt("Project manager")+"</div><div>"+tt("Subcontractor")+"</div></div></body></html>"; }
async function subStmt(id){ const sb=subs.find(x=>x.id===id); if(!sb||!downloadsCap) return toast("Downloads aren't available in this view");
  try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+sb.name)+" - "+T("Statement")+".html",data:new Blob([latinDigits(subStmtHtml(sb))],{type:"text/html"})}); toast(T("Statement ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } }
function subWaText(sb){ const k=subCalc(sb); const c=k.c; return ["*"+brandName()+"*","*"+T("Subcontractor statement")+" — "+sb.name+"*",T("Project")+": "+P.name,"",T("Agreed contract amount")+": "+moneyIn(c,sb.amount),T("Work done")+": "+fmt(k.pct,1)+"%",T("Value of work done")+": "+moneyIn(c,k.earned),T("Less retention")+": "+moneyIn(c,k.ret),T("Less paid to date")+": "+moneyIn(c,k.paid)].concat(k.conv.map(o=>settleEq(o.p,o.st)),k.noRate.map(noRateTxt),["*"+T("Balance due")+":* "+moneyIn(c,k.due)]).join("\n"); }

/* ---------------- 4. EQUIPMENT & FUEL ---------------- */
function eqCost(x){ const m=equip.find(e=>e.id===x.equipId); const p=pZ(); if(m) p[normCur(m.cur)]+=num(x.qty)*num(m.rate); p[normCur(x.fuelCur)]+=num(x.fuelL)*num(x.fuelPrice); return p; }
function scEquip(){
  if(!isPriceRole()) return "<p class='hint'>"+h(T("Only roles that see prices can open this."))+"</p>";
  const ed=canMoneyEdit()||canBuy(); const now=today_(); const month=now.slice(0,7);
  let s="<div class='toolbar'><p class='hint grow'>"+h(T("Machines on site, the hours or days they worked and the fuel they used. Their cost counts in site costs for the place you choose."))+"</p>"+(ed?"<button class='btn ghost' data-act='editEquip'>+ "+h(T("Machine"))+"</button>"+(equip.length?"<button class='btn' data-act='logEquip'>+ "+h(T("Log work / fuel"))+"</button>":""):"")+"</div>";
  if(!equip.length) return "<div class='card'>"+s+"<div class='empty-card'><h3>"+h(T("No machines yet"))+"</h3><p>"+h(T("Add the excavator, mixer, crane or generator with its hire rate."))+"</p></div></div>";
  s+="<div class='eq-grid'>"+equip.map(m=>{ const l=equipLog.filter(x=>x.equipId===m.id); const qm=l.filter(x=>(x.date||"").slice(0,7)===month).reduce((a,x)=>a+num(x.qty),0); const fuel=l.reduce((a,x)=>a+num(x.fuelL),0); const cost=l.reduce((a,x)=>pAdd(a,eqCost(x)),pZ());
    return "<div class='eq-c'><div class='eq-h'><b>"+h(m.name)+"</b><span class='chip "+(m.owned?"muted":"")+"'>"+h(T(m.owned?"Own":"Hired"))+"</span>"+(ed?"<button class='icon-btn' data-act='editEquip' data-id='"+h(m.id)+"' title='Edit'>✎</button>":"")+"</div><p class='muted small'>"+nat(m.rate,m.cur)+" / "+h(T(m.per==="day"?"day":"hour"))+"</p>"+
      "<div class='eq-k'><div><span>"+h(T(m.per==="day"?"Days this month":"Hours this month"))+"</span><b class='num'>"+fmt(qm,1)+"</b></div><div><span>"+h(T("Fuel (L)"))+"</span><b class='num'>"+fmt(fuel,0)+"</b></div><div><span>"+h(T("Cost to date"))+"</span><b class='num'>"+h(fmtPair(cost))+"</b></div></div></div>"; }).join("")+"</div>";
  const rows=equipLog.slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")||(b.createdAt-a.createdAt)).slice(0,40);
  if(rows.length) s+="<h4 class='sub-h'>"+h(T("Work and fuel log"))+"</h4><div class='tbl-wrap'><table><thead><tr><th>Date</th><th>"+h(T("Machine"))+"</th><th class='r'>"+h(T("Worked"))+"</th><th class='r'>"+h(T("Fuel (L)"))+"</th><th>"+h(T("Place / trade"))+"</th><th class='r'>"+h(T("Cost"))+"</th><th></th></tr></thead><tbody>"+
    rows.map(x=>{ const m=equip.find(e=>e.id===x.equipId)||{name:"—",per:"hour"}; return "<tr><td class='num small'>"+h(dayTx(x.date))+"</td><td>"+h(m.name)+"</td><td class='r num'>"+fmt(x.qty,1)+" "+h(T(m.per==="day"?"days":"h"))+"</td><td class='r num'>"+(num(x.fuelL)?fmt(x.fuelL,0):"—")+"</td><td class='small'>"+h([locName(x.loc||"pg"),x.trade?T(x.trade):"",x.note].filter(Boolean).join(" · "))+"</td><td class='r num'>"+cellPair(eqCost(x))+fxNote(x)+"</td><td class='acts'>"+(ed?"<button class='icon-btn danger' data-act='delEquipLog' data-id='"+h(x.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>"; }).join("")+"</tbody></table></div>";
  return "<div class='card'>"+s+"</div>";
}
async function editEquip(id){ const m=id?equip.find(x=>x.id===id):null;
  const f=await openModal({title:T(m?"Edit machine":"New machine"),ok:T("Save"),fields:[{name:"name",label:"Machine",value:m?m.name:"",placeholder:"e.g. JCB excavator, concrete mixer"},{name:"owned",label:"Own or hired",type:"select",value:m&&m.owned?"own":"hire",options:[{value:"hire",label:T("Hired")},{value:"own",label:T("Own")}]},{name:"rate",label:"Rate",type:"number",step:"any",value:m?m.rate:""},curField(m?m.cur:null),{name:"per",label:"Rate per",type:"select",value:m?m.per||"hour":"hour",options:[{value:"hour",label:T("hour")},{value:"day",label:T("day")}]}].concat(m?[{name:"del",label:"Delete this machine?",type:"select",value:"no",options:[{value:"no",label:"No"},{value:"yes",label:"Yes, delete"}]}]:[])});
  if(!f) return; if(m&&f.del==="yes"){ if(equipLog.some(x=>x.equipId===m.id)) return toast(T("Delete its log entries first.")); await pdoc("equip",m.id).delete(); equip=equip.filter(x=>x.id!==m.id); render(); return; }
  if(!f.name.trim()) return toast(T("Enter a name"));
  const d={name:f.name.trim(),owned:f.owned==="own",rate:num(f.rate),cur:normCur(f.cur),per:f.per==="day"?"day":"hour"};
  if(m){ await pdoc("equip",m.id).update(d); Object.assign(m,d); } else { d.createdAt=Date.now(); const r=await pcol("equip").add(d); equip.push(Object.assign({id:r.id},d)); } aggCache=null; render(); }
async function logEquip(){ const trades=[...new Set(items.map(li=>li.category||"Other"))];
  const f=await openModal({title:T("Log work / fuel"),ok:T("Save"),fields:[{name:"eq",label:"Machine",type:"select",value:equip[0].id,options:equip.map(m=>({value:m.id,label:m.name+" ("+T(m.per==="day"?"per day":"per hour")+")"}))},{name:"date",label:"Date",type:"date",value:today_()},{name:"qty",label:"Hours or days worked",type:"number",step:"any"},
    {name:"fuelL",label:"Fuel added (litres)",type:"number",step:"any"},{name:"fuelPrice",label:"Fuel price per litre",type:"number",step:"any",value:P.fuelPrice||""},curField(P.fuelCur||"IQD","Fuel currency"),fxField(),
    {name:"loc",label:"Place",type:"select",value:"pg",options:[{value:"pg",label:T("Whole building")}].concat(reportLocs().filter(x=>x!=="pg").map(rl=>({value:rl,label:locName(rl)})))},{name:"trade",label:"Trade (optional)",type:"select",value:"",options:[{value:"",label:"—"}].concat(trades.map(t=>({value:t,label:T(t)})))},{name:"note",label:"Note (optional)"}]});
  if(!f||!(num(f.qty)>0||num(f.fuelL)>0)) return;
  const d={equipId:f.eq,date:f.date,qty:num(f.qty),fuelL:num(f.fuelL),fuelPrice:num(f.fuelPrice),fuelCur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),loc:f.loc||"pg",trade:f.trade,note:f.note||"",by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("equipLog").add(d); equipLog.push(Object.assign({id:r.id},d)); if(num(f.fuelPrice)>0&&(num(P.fuelPrice)!==num(f.fuelPrice)||P.fuelCur!==d.fuelCur)){ P.fuelPrice=num(f.fuelPrice); P.fuelCur=d.fuelCur; projDoc().update({fuelPrice:P.fuelPrice,fuelCur:P.fuelCur}).catch(()=>{}); }
  aggCache=null; logAct("Equipment log",(equip.find(m=>m.id===d.equipId)||{}).name+" · "+fmt(d.qty,1)); render(); toast("Saved"); }
async function delEquipLog(id){ if(!await confirmBox(T("Delete entry?"),"",T("Delete"))) return; await pdoc("equipLog",id).delete(); equipLog=equipLog.filter(x=>x.id!==id); aggCache=null; render(); }
async function loadMoney5(){ const on=here(), g=async n=>{ try{ return await getAll(n); }catch(e){ return []; } }, L=await Promise.all([g("subs"),g("subPays"),g("equip"),g("equipLog")]); if(!on()) return; [subs,subPays,equip,equipLog]=L; subs.sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)); equip.sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)); }

/* ---------------- 5. CLIENT PORTAL ---------------- */
function clientHash(){ const m=(location.hash||"").match(/^#c-([a-z0-9]{12,40})$/); return m?m[1]:null; }
const clientUrl=k=>APP_URL+"#c-"+k;
// what the client reads of the variations: each with its version (rev), its plain amount (val, cur) and the version before with his answer (was).
// A refused one is not shown; when the version approved before still counts, that one is
function voPub(){ return variations.map(v=>voSt(v)==="rejected"?voNow(v)&&Object.assign(voNow(v),{status:"approved"}):v).filter(Boolean).map(v=>{ const st=voSt(v), w=st==="pending"?voWas(v):null, money=x=>withCurs(x.curs||cursNow(),()=>fmtPair(pOf(x.amount,x.cur)));
  return {id:v.id,no:v.no,title:v.title,kind:v.kind,amount:money(v),date:v.date||"",ref:v.ref||"",status:st,rev:voRev(v),val:num(v.amount),cur:normCur(v.cur),
    was:w?{amount:(w.title&&w.title!==v.title?w.title+" · ":"")+((w.kind==="omit")!==(v.kind==="omit")?w.kind==="omit"?"− ":"+ ":"")+money(w),st:w.status,at:w.at||0,client:!!w.client,same:!voAsk(v,w,true)}:null}; }); }
const voSig=L=>JSON.stringify(L.map(v=>[v.id,v.rev||0,v.status]));
// a short sign of what the client is told about the project's head and the money: plain values, so that it is the same in every language
function clSig(){ const S=certSt().by, s=JSON.stringify([P.name,P.client||"",P.location||"",P.startDate||"",certs.filter(c=>c.status==="issued").map(c=>{ const k=S[c.id]; return [c.no,c.date||"",c.payP,c.netP,k.st,k.at,k.got,k.rest,k.credit]; })]);
  let x=5381; for(let i=0;i<s.length;i++) x=(x*33^s.charCodeAt(i))>>>0; return x.toString(36); }
async function clientData(){
  if(!P.__sloaded){ P.__sloaded=true; await Promise.all([loadSite(),loadVariations()]); }
  if(!P.__dloaded){ P.__dloaded=true; try{ await loadDiary(); }catch(e){} }
  if(P.siteKey&&(!siteLoaded||siteFail)) await loadSiteReports(); if(P.siteKey&&siteFail) throw new Error("site reports could not be read");   // never a figure without the site's reports
  if(!await payRead()) return null;   // what the client reads about his payments never comes from the memory of this page alone
  const prog=projProgress(), pay=certSt().by, trades=schedTrades().map(x=>({t:x.trade,p:r2(x.pct)}));
  let finish=""; try{ const st=schedTrades(); if(st.length) finish=iso(Math.max(...st.map(x=>x.end))); }catch(e){}
  const photos=[]; diary.forEach(d=>(d.photos||[]).forEach(p=>photos.push({url:p.url,date:d.date,cap:d.work||""})));
  (siteReports||[]).filter(r=>r.status!=="rejected").forEach(r=>(r.photos||[]).forEach(p=>photos.push({url:p.url,date:repDay(r,repNow()),cap:placeOf(r,true)})));
  photos.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  return {kind:"client",v:1,curs:cursNow().slice(),name:P.name,client:P.client||"",location:P.location||"",brand:hasBrand()?{name:brand.name||"",logo:brand.logo||"",color:brandColor(),lines:brandLines()}:null,
    progress:r2(prog),trades:trades.map(x=>({t:T(x.t),p:x.p})),start:P.startDate||"",finish,
    certs:certs.filter(c=>c.status==="issued").map(c=>({id:c.id,no:c.no,date:c.date||"",pay:c.payP?fmtPair(c.payP):"",net:c.netP?fmtPair(c.netP):"",...(k=>({paid:k.st==="paid",paidAt:k.at,st:k.st,rec:pZero(k.got)?"":fmtPair(k.got),open:pZero(k.rest)?"":fmtPair(k.rest),fav:pZero(k.credit)?"":fmtPair(k.credit)}))(pay[c.id]),pct:(o=>o==null?null:r2(o))(certCalc(c).overall)})),
    vos:voPub(),csig:clSig(),
    photos:photos.slice(0,12),by:profile?profile.name:"",updatedAt:Date.now()};
}
async function publishClient(){ if(!P||!P.clientKey||sharedMode||adminViewing||!canManage()||P.convJob) return; const p=P, root=projRoot, d=await clientData(); if(P!==p) return; if(!d){ p.__clProg=-1; return false; } if(!conReady()||payBad()){ if(!conBad()&&!payBad()) scheduleShareSync(); return; } // not read (yet): the client keeps what he sees now. -1 = clientProgSync sends it once the receipts can be read
  if(!await linkCopy(p,root,"clientKey",[["meta",d]])) return; p.__clProg=d.progress; p.__clVos=voSig(d.vos); p.__clSig=d.csig; }
// the client page follows the progress when the office only opens the project (reports come from the phones, nothing is saved here),
// and a variation, a certificate or a receipt of somebody who may not send the client page himself, or who closed the page too early
async function clientProgSync(prog){ const vo=()=>conReady()&&(voSig(voPub())!==P.__clVos||P.__rOk&&clSig()!==P.__clSig); if(!P||!P.clientKey||!canManage()||(P.__clProg===prog&&!vo())) return; const k=P.clientKey;
  if(P.__clProg==null){ const m=await db.doc("sh/"+k+"/x/meta").get(); if(!P||P.clientKey!==k||!m.exists) return; P.__clProg=num(m.data().progress); P.__clVos=voSig(m.data().vos||[]); P.__clSig=m.data().csig; }
  if(P.__clProg!==prog||vo()) await publishClient(); }
{ const _ss=scheduleShareSync; scheduleShareSync=function(){ _ss(); if(P&&P.clientKey&&canManage()) sendLater("client",3000,()=>publishClient()); }; }
async function loadDecisions(){ if(!P||!P.clientKey){ clientDecisions=[]; return; } const k=P.clientKey; try{ const s=await db.collection("sh/"+k+"/x/a").get(); if(!P||P.clientKey!==k) return; clientDecisions=s.docs.map(d=>slotsNow(Object.assign({id:d.id},d.data()),cursNow())).sort((a,b)=>(b.at||0)-(a.at||0)); }catch(e){} }
function decisionFor(type,id){ return clientDecisions.find(d=>d.type===type&&d.ref===id); }
function clientCard(){
  if(!canManage()&&!(P.clientKey&&isPriceRole())) return "";
  if(P.clientKey&&!P.__cdl){ P.__cdl=true; loadDecisions().then(()=>{ if(tab==="site") render(); else updBell(); }); }
  let s="<div class='card cl-card'><div class='card-h'><h3>"+h(T("Client portal"))+"</h3>"+(P.clientKey&&canManage()?"<div class='btn-row'><button class='btn small ghost' data-act='clientSync'>↻ "+h(T("Update now"))+"</button><button class='btn small danger-ghost' data-act='clientStop'>"+h(T("Turn off"))+"</button></div>":"")+"</div>";
  if(!P.clientKey) return s+"<p class='hint'>"+h(T("Give your client a link to see progress, photos, payment certificates and variation orders, and to approve them online. They never see your rates, costs or profit."))+"</p>"+(canManage()?"<button class='btn' data-act='clientMake'>"+h(T("Create client link"))+"</button>":"")+"</div>";
  s+="<p class='hint'>"+h(T("Send this link to the client. It updates by itself when you change the project."))+"</p><div class='copy-row'><input readonly id='clientLinkIn' value='"+h(clientUrl(P.clientKey))+"'><button class='btn' data-act='copyIn' data-for='clientLinkIn'>"+h(T("Copy"))+"</button></div>";
  if(clientDecisions.length){ s+="<h4 class='sub-h'>"+h(T("Client decisions"))+"</h4><div class='cl-dec'>"+clientDecisions.slice(0,20).map(d=>{ const v=d.type==="vo"?variations.find(x=>x.id===d.ref):null; const fits=v&&ansFits(d,v), need=fits&&voSt(v)==="pending", w=v&&!fits?(d.amount!=null?d:(v.hist||[]).find(x=>(x.rev||1)===(d.rev||1))||(v.ok&&(v.ok.rev||1)===(d.rev||1)?v.ok:null)):null;
      const okD=/^(approved|approvedNotes|answered)$/.test(d.decision); const dl={approved:"Approved",approvedNotes:"Approved with comments",answered:"Answered",resubmit:"Revise and resubmit",rejected:"Rejected"}[d.decision]||"Rejected"; const nm={vo:"VO ",cert:"IPC ",rfi:"RFI-",sub:"MA-"}[d.type]||"";
      return "<div class='cl-d "+oneOf(d.decision,["approved","approvedNotes","answered","resubmit","rejected"],"rejected")+"'><span class='chip "+(okD?"ok":"bad")+"'>"+h(T(dl))+"</span><b>"+h(nm+(d.type==="rfi"||d.type==="sub"?String(d.no).padStart(3,"0"):d.no))+"</b><span class='muted small'>"+h(d.name||"")+" · "+h(fmtDate(d.at))+(d.note||d.answer?" · “"+h(String(d.note||d.answer).slice(0,140))+"”":"")+"</span>"+(need&&canWrite?"<button class='btn small' data-act='clientApply' data-id='"+h(d.id)+"'>"+h(T(d.decision==="approved"?"Mark VO approved":"Mark VO rejected"))+"</button>"+(d.decision==="approved"?"":"<button class='btn small ghost' data-act='voAgain' data-id='"+h(v.id)+"'>"+h(T("Ask the client again"))+"</button>"):v&&!fits?"<span class='muted small'>"+h(w?T("Answer to an earlier version ({0})").replace("{0}",voMoney(w)):T("Answer to an earlier version"))+"</span>":"")+"</div>"; }).join("")+"</div>"; }
  return s+"</div>";
}
async function clientMake(){ P.clientKey=newKey(); await projDoc().update({clientKey:P.clientKey}); await publishClient(); P.__cdl=false; logAct("Created client link",""); render(); toast(T("Client link created")); }
async function clientStop(){ if(!await confirmBox(T("Turn off the client link?"),h(T("The client can no longer open it, and their earlier decisions are removed.")),T("Turn off"))) return;
  const k=P.clientKey; linkShut.add(k); try{ await db.doc("sh/"+k+"/x/meta").delete(); const a=await db.collection("sh/"+k+"/x/a").get(); for(const d of a.docs) await db.doc("sh/"+k+"/x/a/"+d.id).delete(); }catch(e){}
  P.clientKey=null; await projDoc().update({clientKey:null}); await db.doc("sh/"+k+"/x/meta").delete(); clientDecisions=[]; render(); }
async function clientApply(id){ let d=clientDecisions.find(x=>x.id===id); const v=d&&variations.find(x=>x.id===d.ref), p=P; if(!v) return;
  await voFresh(v); if(P!==p) return; d=clientDecisions.find(x=>x.id===id); if(!d||!ansFits(d,v)||voSt(v)!=="pending"){ render(); return toast(T(VO_ELSE),4000); }
  const st=d.decision==="approved"?"approved":"rejected", o=voEdit(v,{title:v.title,kind:v.kind,amount:v.amount,cur:v.cur,status:st},{by:d.name,at:d.at}), x={status:st,rev:o.rev,ok:o.ok,clientBy:d.name||"",clientAt:d.at}; if(st==="approved") x.ok.client=1;
  await pdoc("variations",v.id).update(x); Object.assign(v,x); logAct("Updated variation","VO "+v.no+" · "+T(st)+" ("+T("client")+")"); scheduleShareSync(); render(); toast("Saved"); }
// ---- what the client sees
let cl=null;
const clDecs=(a,d)=>a.docs.map(x=>{ const k=Object.assign({id:x.id},x.data()); return d.curs?slotsNow(k,d.curs):k; });
async function openClient(key){
  document.getElementById("main").innerHTML="<div class='loading'><div class='spinner'></div> "+h(T("Opening…"))+"</div>";
  const m=await db.doc("sh/"+key+"/x/meta").get();
  if(!m.exists||m.data().kind!=="client"){ view="dashboard"; document.getElementById("main").innerHTML="<div class='empty-card'><h3>"+h(T("This client link doesn't work any more"))+"</h3><p>"+h(T("Ask the contractor for a new link."))+"</p><button class='btn' data-act='home'>"+h(T("Go to my projects"))+"</button></div>"; return; }
  const a=await db.collection("sh/"+key+"/x/a").get();
  cl={key,d:m.data(),dec:clDecs(a,m.data())}; view="client"; P=null; render(); window.scrollTo(0,0);
}
function renderClient(){
  const d=cl.d, decBtns=(t,x)=>{ const k=clDec(t,x); if(k) return "<span class='chip "+(k.decision==="approved"?"ok":"bad")+"'>"+h(T(k.decision==="approved"?"You approved":"You rejected"))+" · "+h(fmtDate(k.at))+"</span>";
    return baseCanWrite?"<span class='btn-row'><button class='btn small' data-act='clDecide' data-t='"+t+"' data-id='"+h(x.id)+"' data-v='approved'>"+h(T("Approve"))+"</button><button class='btn small danger-ghost' data-act='clDecide' data-t='"+t+"' data-id='"+h(x.id)+"' data-v='rejected'>"+h(T("Reject"))+"</button></span>":""; };
  let s="<div class='cl'>"+(d.brand?"<div class='cl-lh'>"+letterheadHtml(d.brand.lines?{name:d.brand.name,logo:d.brand.logo,color:d.brand.color,tagline:d.brand.lines[0]||"",address:d.brand.lines[1]||"",phone:d.brand.lines[2]||""}:d.brand)+"</div>":"")+
    "<div class='cl-head'><div class='ring' style='--p:"+num(d.progress).toFixed(1)+"'><b class='num'>"+fmt(d.progress,0)+"%</b><span>"+h(T("done"))+"</span></div><div><p class='eyebrow'>"+h(T("Client portal"))+"</p><h2>"+h(d.name)+"</h2><p class='muted'>"+h([d.location,d.finish?T("Planned finish")+": "+fmtDate(Date.parse(d.finish)):""].filter(Boolean).join(" · "))+"</p><p class='muted small'>"+h(T("Updated"))+" "+h(fmtDate(d.updatedAt))+(d.by?" · "+h(d.by):"")+"</p></div></div>";
  if(d.trades.length) s+="<div class='card'><div class='card-h'><h3>"+h(T("Progress by trade"))+"</h3></div><div class='bars'>"+d.trades.map(x=>"<div class='bar-row'><span class='bar-l'>"+h(x.t)+"</span>"+bar(x.p)+"<span class='bar-v num'>"+fmt(x.p,0)+"%</span></div>").join("")+"</div></div>";
  const pend=d.vos.filter(v=>v.status==="pending"&&!clDec("vo",v));
  // what he reads under a variation that he already answered in an earlier version
  const was=v=>{ if(v.status!=="pending") return ""; const w=v.was, L=[], day=x=>fmtDate(x), old=w?null:cl.dec.filter(k=>k.type==="vo"&&k.ref===v.id&&!clFits(k,v)).sort((a,b)=>b.at-a.at)[0];
    if(w&&!w.same) L.push(sayT(!w.client?"Changed. Before: {0}.":w.st==="approved"?"Changed. Before: {0}. You approved it on {1}.":"Changed. Before: {0}. You rejected it on {1}.",w.amount,day(w.at)));
    else if((w&&w.client)||old) L.push(T("You already answered this on {0}. The contractor asks you again.").replace("{0}",day((w||old).at)));
    return L.concat(cl.moved===v.id?[T("The contractor changed this variation. Please check the new amount.")]:[]).map((x,i)=>"<span class='small cl-was"+(cl.moved===v.id&&i===L.length?" warn-t":"")+"'>"+h(x)+"</span>").join(""); };
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Variation orders"))+"</h3>"+(pend.length?"<span class='chip warn'>"+pend.length+" "+h(T("waiting for you"))+"</span>":"")+"</div>"+(d.vos.length?d.vos.map(v=>"<div class='cl-row'><div><b>VO "+h(v.no)+" — "+h(v.title)+"</b><span class='muted small'>"+h([T(v.kind==="omit"?"Omission":"Addition"),v.ref,dayTx(v.date)].filter(Boolean).join(" · "))+"</span>"+was(v)+"</div><b class='num'>"+(v.kind==="omit"?"− ":"+ ")+h(v.amount)+"</b>"+(v.status==="approved"?"<span class='chip ok'>"+h(T("Approved"))+"</span>":decBtns("vo",v))+"</div>").join(""):"<p class='hint'>"+h(T("No variation orders."))+"</p>")+"</div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Payment certificates"))+"</h3></div>"+(d.certs.length?d.certs.map(c=>"<div class='cl-row'><div><b>IPC "+h(c.no)+"</b><span class='muted small'>"+h(dayTx(c.date))+(c.pct==null?"":" · "+fmt(c.pct,0)+"% "+h(T("complete")))+"</span>"+(c.open&&c.rec?"<span class='small'>"+h(sayT("{0} received, {1} still owed",c.rec,c.open))+"</span>":c.open&&c.open!==c.pay?"<span class='small'>"+h(T("Still owed")+": "+c.open)+"</span>":"")+"</div><b class='num'>"+h(c.pay)+"</b>"+(c.paid?"<span class='chip ok'>"+h(T("Paid"))+" "+h(fmtDate(c.paidAt))+"</span>":(c.st==="part"?"<span class='chip warn'>"+h(T("Part paid"))+"</span>":c.st==="credit"?"<span class='chip'>"+h(sayT(FAVOUR,c.fav))+"</span>":c.st==="none"?"<span class='chip'>"+h(T("Nothing to pay"))+"</span>":"")+decBtns("cert",c))+"</div>").join(""):"<p class='hint'>"+h(T("No certificates yet."))+"</p>")+"</div>";
  if(d.photos.length) s+="<div class='card'><div class='card-h'><h3>"+h(T("Latest photos"))+"</h3></div><div class='ph-grid cl-ph'>"+d.photos.map(p=>"<button class='ph' data-act='photo' data-url='"+h(p.url)+"' title='"+h(dayTx(p.date)+" "+(p.cap||""))+"'><img src='"+h(p.url)+"' alt='' loading='lazy'></button>").join("")+"</div></div>";
  return s+"<p class='hint cl-foot'>"+h(T("You see what the contractor shares with you. Prices of individual items, costs and profit are not shown."))+"</p></div>";
}
// his answer to what stands on the page now. A page sent by an older version says no version: then any answer is the answer, as before
const clFits=(k,x)=>!x.rev||ansFits(k,{rev:x.rev,amount:x.val,cur:x.cur,kind:x.kind}), clDec=(t,x)=>cl.dec.find(k=>k.type===t&&k.ref===x.id&&(t!=="vo"||clFits(k,x)));
async function clRead(c){ const r=rawWire(), b="sh/"+c.key+"/x/", [m,a]=await withTO(Promise.all([r.doc(b+"meta").get(),r.collection(b+"a").get()]),15000); if(!m.exists) throw new Error("link"); c.d=m.data(); c.dec=clDecs(a,c.d); }
async function clDecide(dset){ const t=dset.t, id=dset.id, v=dset.v; const x=(t==="vo"?cl.d.vos:cl.d.certs).find(y=>y.id===id); if(!x) return;
  const f=await openModal({title:T(v==="approved"?"Approve":"Reject")+" "+(t==="vo"?"VO ":"IPC ")+x.no,ok:T(v==="approved"?"Approve":"Reject"),danger:v!=="approved",message:"<p>"+h(t==="vo"?x.title:T("Amount payable this certificate"))+" — <b class='num'>"+h(t==="vo"?x.amount:x.pay)+"</b></p><p class='hint'>"+h(T("Your name and today's date are recorded with your decision."))+"</p>",fields:[{name:"note",label:"Comment (optional)"}]});
  if(!f) return;
  const c=cl, d={type:t,ref:id,no:x.no,decision:v,note:(f.note||"").slice(0,400),name:profile?profile.name:"",username:profile?profile.username:"",uid,at:Date.now()}; let k=t+"_"+id;
  if(t==="vo"){ // his answer belongs to what he saw: read again what the contractor shows now, and past the waiting list, so that it never arrives later for something else
    const off=()=>infoBox("No connection",h(T("No connection. Your answer was not saved."))); try{ await clRead(c); }catch(e){ if(e.message==="link") return openClient(c.key); if(!netErr(e)) throw e; return off(); }
    const y=c.d.vos.find(q=>q.id===id); c.moved=null; if(!y||y.status!=="pending"){ render(); return infoBox("VO "+x.no,h(T("This variation is not open any more. Your answer was not saved."))); }
    if(["title","kind","amount"].concat(x.rev?["rev","val","cur"]:[]).some(q=>y[q]!==x[q])||clDec("vo",y)){ if(!clDec("vo",y)) c.moved=id; render(); return; }
    if(y.rev){ Object.assign(d,{rev:y.rev,amount:y.val,cur:y.cur,kind:y.kind,title:y.title}); if(y.rev>1) k+="_r"+y.rev; }
    try{ await rawSet("sh/"+c.key+"/x/a/"+k,d); }catch(e){ if(!netErr(e)) throw e; return off(); } }
  else{ d.amount=x.pay; await db.doc("sh/"+c.key+"/x/a/"+k).set(d); }
  c.dec=c.dec.filter(y=>y.id!==k).concat([Object.assign({id:k},d)]); render(); toast(T(v==="approved"?"Approved":"Rejected")); }

/* ---------------- wiring ---------------- */
{ const _l=loadSiteReports; loadSiteReports=async function(){ const on=here(); await _l(); if(!on()) return; const L=await loadStore(); if(on()) storeMoves=L; }; }
{ const _m=loadSiteMoney; loadSiteMoney=async function(){ await Promise.all([_m(),loadMoney5()]); }; }
{ const _e=ensureSiteLoaded; ensureSiteLoaded=async function(){ await _e(); syncStockIns(); }; }
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ wk.store=await loadStore(); render(); } }; }
{ const _op=openProject; openProject=async function(id){ storeMoves=[]; quotes=[]; subs=[]; subPays=[]; equip=[]; equipLog=[]; clientDecisions=[]; return _op(id); }; }
// copies restored before 3.2.2 still hold the client link of the original: give it back once. The original keeps the link, its page and the client's answers.
async function returnClientLink(){ if(!P||!P.restoredAt||!P.clientKey||!canManage()) return; const k=P.clientKey, own=projects.find(x=>x.id!==P.id&&x.clientKey===k&&!x.restoredAt); if(!own) return;
  P.clientKey=null; ugMute++; try{ await projDoc().update({clientKey:null}); }catch(e){ P.clientKey=k; return; } finally{ ugMute--; }
  logAct("Client link returned to the original project",own.name||""); infoBox(T("Client portal"),h(T("The client link was removed from this restored copy. The original project keeps it. Open the original project and press Update now, so the client sees the right project again."))); }
{ const _op=openProject; openProject=async function(id){ await _op(id); if(view==="project") await returnClientLink(); }; }
{ const _cb=continueBoot; continueBoot=async function(){ const k=clientHash(); if(k){ try{ await db.doc("u/"+uid).update({lastSeenAt:Date.now(),lang:LANG}); }catch(e){} await guard(()=>openClient(k)); return; } return _cb(); }; }
{ const _r=render; render=function(){ if(view==="client"&&cl){ document.getElementById("tbCrumb").textContent=cl.d.name; document.getElementById("tbActions").innerHTML="<button class='btn ghost' data-act='home'>"+h(T("My projects"))+"</button>"; const b=document.getElementById("bellBtn"); if(b) b.hidden=true; document.getElementById("main").innerHTML=renderClient(); return; } _r(); }; }
{ const _rp=renderPurchase; renderPurchase=function(){ return _rp()+quotesCard(); }; }
{ const _rs=renderSite; renderSite=function(){ return _rs()+clientCard(); }; }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project"||sharedMode) return A; const money=isPriceRole();
  try{ if(P.siteKey&&siteLoaded){ const st=storeState(); let n=0;
    st.M.forEach(e=>{ if(n>=8) return; if(e.short>0){ n++; A.push({lvl:"bad",t:T("Requested but not in store")+": "+T(e.mat),d:T("{0} missing").replace("{0}",qtyOut(e.short,e.unit)+" "+T(e.unit))+" · "+e.reqs.slice(0,2).map(r=>"@"+r.by+(n=>n?" ("+n+")":"")(placeOf(r))).join(", "),go:{tab:"control",sc:"store"}}); return; }
      const still=Math.max(0,e.est-e.taken); if(e.recv>0&&e.stock<=1e-6&&still>0.01){ n++; A.push({lvl:"bad",t:T("Out of stock")+": "+T(e.mat),d:T("Everything received has been used")+" · "+T("about {0} still needed").replace("{0}",qtyOut(still,e.unit)+" "+T(e.unit)),go:{tab:"control",sc:"store"}}); }
      else if(e.recv>0&&e.stock<=e.recv*0.15&&still>e.stock+0.01){ n++; A.push({lvl:"warn",t:T("Low stock")+": "+T(e.mat),d:qtyOut(e.stock,e.unit)+" "+T(e.unit)+" "+T("left of {0} received").replace("{0}",qtyOut(e.recv,e.unit))+" · "+T("about {0} still needed").replace("{0}",qtyOut(still,e.unit)+" "+T(e.unit)),go:{tab:"control",sc:"store"}}); } });
    const open=st.moves.filter(m=>m.type==="req"&&["open","partly"].indexOf(reqStatus(m,st.issued))>=0&&(st.M.get(m.k)||{stock:0}).stock>=m.rem-1e-6);
    if(open.length) A.push({lvl:"info",t:T("Requests ready to hand out")+": "+open.length,d:open.slice(0,3).map(m=>T(m.mat)+" "+qtyOut(m.qty,m.unit)+" → @"+m.by).join(" · "),go:{tab:"control",sc:"store"}}); } }catch(e){}
  try{ if(money) subs.forEach(sb=>{ const k=subCalc(sb); if(k.due<-0.5) A.push({lvl:"warn",t:T("Subcontractor overpaid")+": "+sb.name,d:moneyIn(k.c,-k.due)+" "+T("paid more than the work done"),go:{tab:"control",sc:"subs"}}); }); }catch(e){}
  try{ clientDecisions.filter(d=>d.type==="vo").forEach(d=>{ const v=variations.find(x=>x.id===d.ref); if(v&&voSt(v)==="pending"&&ansFits(d,v)) A.push({lvl:"info",t:T(d.decision==="approved"?"Client approved":"Client rejected")+": VO "+d.no,d:(d.name||"")+" · "+fmtDate(d.at),go:{tab:"site"}}); }); }catch(e){}
  const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
{ const _sal=startAlertLoad; startAlertLoad=function(){ _sal(); if(P&&P.clientKey&&!P.__cdl){ P.__cdl=true; loadDecisions().then(()=>updBell()); } setTimeout(()=>{ if(P&&siteLoaded) syncStockIns(); },1500); }; }
Object.assign(ACT,{
  stReq:()=>storeForm("req"), stIn:()=>storeForm("in"), stAdj:()=>storeForm("adj"),
  stOut:d=>{ const list=view==="worker"&&wk?wk.store:storeMoves; const r=d.req?list.find(x=>x.id===d.req):null; if(r){ const st=storeState(); const rem=num(r.qty)-(st.issued[r.id]||0); const e=st.M.get(r.k)||{stock:0}; storeForm("out",{k:r.k,qty:Math.max(0,Math.min(rem,Math.max(0,e.stock)))||rem,loc:r.loc,to:"@"+r.by,reqId:r.id}); } else storeForm("out"); },
  stCancel:d=>cancelReq(d.id),
  stRefresh:async()=>{ await refreshStore(); if(view!=="worker"){ await loadSiteReports(); } else { const r=await db.collection("w/"+wk.key+"/x/r").get(); wk.reports=r.docs.map(x=>Object.assign({id:x.id},x.data())); } render(); toast(T("Updated")); },
  addQuote:()=>addQuote(), useQuote:d=>useQuote(d.id), delQuote:d=>delQuote(d.id),
  editSub:d=>editSub(d.id), subPay:d=>subPay(d.id), delSubPay:d=>delSubPay(d.id), subStmt:d=>subStmt(d.id), subWa:d=>{ const sb=subs.find(x=>x.id===d.id); if(sb) waModal(sb.name,subWaText(sb)); },
  editEquip:d=>editEquip(d.id), logEquip:()=>logEquip(), delEquipLog:d=>delEquipLog(d.id),
  clientMake:()=>clientMake(), clientStop:()=>clientStop(), clientSync:async()=>{ const ok=await publishClient(); await loadDecisions(); render(); toast(T(ok===false?PAY_BAD:"Updated")); }, clientApply:d=>clientApply(d.id), voAgain:d=>voAgain(d.id),
  clDecide:d=>clDecide(d)
});
{ const _ap=ACT.addPurchase, _dp=ACT.delPurchase;
  ACT.addPurchase=async(...a)=>{ await _ap(...a); syncStockIns(); };
  ACT.delPurchase=async(...a)=>{ await _dp(...a); syncStockIns(); }; }
["stReq","stIn","stAdj","stOut","stCancel","stRefresh","addQuote","useQuote","delQuote","editSub","subPay","delSubPay","subStmt","subWa","editEquip","logEquip","delEquipLog","clDecide","clientApply","voAgain"].forEach(a=>RO_ACTS.add(a));

//@}