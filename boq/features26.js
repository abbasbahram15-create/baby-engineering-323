/* ============================================================
   v30 — material requests: WhatsApp at each hand-off, the bell,
   the site app's Requests (N), the daily summary
   ============================================================ */
/* ---------------- who to tell ---------------- */
const mrIAmOwner=()=>!mrIsSite()&&!meMem&&(!P.teamKey||P.teamOwner===uid);
// people who do a job: approve, buy, check (prices), cash (invoices), store
function mrPeopleWith(kind){ const me=mrBy(), out=[];
  const add=(id,name,phone,username)=>{ if(username&&username===me) return; if(id==="owner"&&mrIAmOwner()) return; if(out.some(x=>x.id===id)) return; out.push({id,name:name||("@"+(username||"")),phone:phone||"",username:username||""}); };
  if(mrIsSite()){ const d=wk.data||{}; const can=c=>!!(c.can&&c.can[kind]);
    if(kind==="approve"||kind==="buy"||kind==="cash") (d.contacts||[]).filter(can).forEach(c=>add(c.id,c.name,c.phone,c.username));
    if(kind==="store") (d.members||[]).filter(m=>(m.perms||[]).includes("store")).forEach(m=>add(m.id,m.name||m.username,m.phone,m.username));
    return out; }
  const perm={approve:"mrApprove",buy:"buy",check:"priceCheck",cash:"cash",store:"store"}[kind];
  if((kind==="approve"||kind==="buy")&&P) add("owner",P.ownerName||T("Project manager"),P.ownerPhone||"","");
  const site=allPeople().filter(m=>memberIsSite(m)), office=allPeople().filter(m=>!memberIsSite(m));
  (kind==="store"?site.concat(office):office).forEach(m=>{ const ps=permsOf(m); if(ps.includes(perm)||(kind==="cash"&&ps.includes("supPay"))) add(m.id,m.name||m.username,m.phone,m.username); });
  return out; }
function mrPersonByUser(u){ if(!u) return null; if(mrIsSite()){ const d=wk.data||{}; const m=(d.members||[]).find(x=>x.username===u); return m?{id:m.id,name:m.name||m.username,phone:m.phone||"",username:u}:{id:u,name:"@"+u,phone:"",username:u}; }
  const m=allPeople().find(x=>x.username===u); return m?{id:m.id,name:m.name||m.username,phone:m.phone||"",username:u}:{id:u,name:"@"+u,phone:"",username:u}; }
// one WhatsApp button: the number filled in (or WhatsApp asks for the contact), the message in the sender's language
const mrWa=(per,text)=>"<a class='btn small mr-wa' data-wa data-to='"+h(per.id)+"' href='"+h(mrWaUrl(per.phone,latinDigits(text)))+"' target='_blank' rel='noopener'>💬 "+h(per.name)+"</a>";
// after a step: a small bar (it doesn't block the screen) offering WhatsApp to the next people
let mrWaT=0;
function mrWaBar(title,items){ items=(items||[]).filter(x=>x&&x.people&&x.people.length); const old=document.getElementById("mrWaBar"); if(old) old.remove(); clearTimeout(mrWaT); if(!items.length) return;
  const b=document.createElement("div"); b.id="mrWaBar"; b.className="mr-wabar"; b.setAttribute("role","status");
  b.innerHTML="<div class='mr-wab-h'><b>"+h(title)+"</b><button type='button' class='icon-btn' data-wa-x aria-label='"+h(T("Close"))+"'>×</button></div>"+
    items.map(x=>"<div class='mr-wab-i'><span class='small muted'>"+h(x.label)+"</span><div class='btn-row'>"+x.people.map(per=>mrWa(per,x.text)).join("")+"</div></div>").join("");
  b.querySelector("[data-wa-x]").onclick=()=>b.remove(); document.body.appendChild(b); mrWaT=setTimeout(()=>{ if(b.isConnected) b.remove(); },30000); }
// messages, written in the sender's language
const mrLn=(l,q)=>"• "+T(l.mat)+" "+qtyOut(q!=null?q:l.qty,l.unit)+" "+T(l.unit);
const mrGrpText=g=>[T(g.job&&g.job.trade?g.job.trade:"Materials")+(g.locName?" · "+g.locName:""),T("needed by")+" "+mrDay(g.needBy)].join("\n")+"\n"+g.lines.map(l=>mrLn(l)).join("\n");
function mrAfter(ev,x){ try{ const S=mrState();
  if(ev==="req"||ev==="appr"){ const g=S.byGrp.get(x.grp); if(!g) return; const buy=g.lines.filter(l=>num((S.alloc[l.id]||{}).toBuy)>1e-9);
    const toBuy={label:T("Tell the buyer"),people:mrPeopleWith("buy"),text:T("Materials to buy:")+"\n"+buy.map(l=>mrLn(l,S.alloc[l.id].toBuy)).join("\n")+"\n"+T("needed by")+" "+mrDay(g.needBy)+(g.locName?" · "+g.locName:"")};
    if(ev==="req"){ if(g.lines.some(l=>l.appr==="pending")) return mrWaBar(T("Sent for approval"),[{label:T("Ask for approval"),people:mrPeopleWith("approve"),text:T("Please approve this material request:")+"\n"+mrGrpText(g)}]);
      return mrWaBar(T("Request sent"),buy.length?[toBuy]:[]); }
    const eng=mrPersonByUser(g.by); const rej=g.lines.every(l=>l.appr==="rejected");
    return mrWaBar(T(rej?"Request rejected":"Request approved"),[{label:T("Tell the engineer"),people:eng?[eng]:[],text:T(rej?"Your material request was rejected:":"Your material request was approved:")+"\n"+mrGrpText(g)+(rej&&g.lines[0].rejNote?"\n"+T("Why")+": "+g.lines[0].rejNote:"")}].concat(!rej&&buy.length?[toBuy]:[])); }
  if(ev==="check"){ const c=x.check; return mrWaBar(T("Sent to cost control"),[{label:T("Tell cost control"),people:mrPeopleWith("check"),text:T("Please check this price:")+"\n• "+T(c.mat)+" "+qtyOut(c.qty,c.unit)+" "+T(c.unit)+"\n"+(c.quotes||[]).map(q=>q.sup+": "+moneyIn(q.cur,q.price)+" / "+T(c.unit)).join("\n")}]); }
  if(ev==="ans"){ const c=x.check, by=mrPersonByUser(c.by); return mrWaBar(T("Answer sent to the buyer"),[{label:T("Tell the buyer"),people:by?[by]:[],text:T("Price check answered:")+" "+T(c.status==="ok"?"OK":"Too high")+(c.ans?" — "+c.ans:"")+"\n• "+T(c.mat)+" "+qtyOut(c.qty,c.unit)+" "+T(c.unit)}]); }
  if(ev==="buy"){ const p=x.p; return mrWaBar(T("Purchase saved"),[{label:T("Tell the storekeeper what is coming"),people:mrPeopleWith("store"),text:T("Coming to the store:")+"\n"+mrLn(p)+(p.supplier?" · "+p.supplier:"")}].concat(x.inv?[{label:T("Tell the accountant"),people:mrPeopleWith("cash"),text:T("Invoice sent to the office:")+" "+x.inv}]:[])); }
  if(ev==="inv") return mrWaBar(T("Invoice sent"),[{label:T("Tell the accountant"),people:mrPeopleWith("cash"),text:T("Invoice sent to the office:")+" "+x.name}]);
  }catch(e){ console.warn("whatsapp",e); } }

/* ---------------- the bell ---------------- */
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project"||sharedMode||!P.siteKey) return A;
  try{ const S=mrState(), td=today_(); const go=mrTabOn()?{tab:"mreq"}:{tab:"control",sc:"store"}, goBuy=mrStepsOn()?{tab:"control",sc:"purchases"}:{tab:"mreq"};
    if(mrCanApprove()){ const pend=[...S.byGrp.values()].filter(g=>g.lines.some(l=>l.appr==="pending"));
      if(pend.length) A.push({lvl:pend.some(g=>g.needBy&&g.needBy<=td)?"bad":"warn",t:T("Material requests waiting for your approval")+": "+pend.length,d:pend.slice(0,3).map(g=>"@"+g.by+" · "+T("needed by")+" "+mrDay(g.needBy)).join(" · "),go}); }
    if(hasPerm("plan")||hasPerm("buy")||hasPerm("mrApprove")){ const late=S.lines.filter(l=>S.late.has(l.id));
      if(late.length) A.push({lvl:"bad",t:T("Late material requests")+": "+late.length,d:late.slice(0,3).map(l=>T(l.mat)+" "+qtyOut(l.qty,l.unit)+" "+T(l.unit)+" · @"+l.by+" · "+T("needed by")+" "+mrDay(l.needBy)).join(" · "),go}); }
    if(mrCanCheck()){ const w=(MR.checks||[]).filter(c=>c.status==="waiting"); if(w.length) A.push({lvl:"warn",t:T("Price checks waiting")+": "+w.length,d:w.slice(0,3).map(c=>T(c.mat)+" · @"+c.by).join(" · "),go:goBuy}); }
    if(canBuy()){ const ans=(MR.checks||[]).filter(c=>c.status!=="waiting"&&(c.reqIds||[]).some(id=>num((S.alloc[id]||{}).toBuy)>1e-9));
      if(ans.length) A.push({lvl:"warn",t:T("Price checks answered")+": "+ans.length,d:ans.slice(0,3).map(c=>T(c.mat)+" · "+T(c.status==="ok"?"OK":"Too high")+(c.ans?" · "+c.ans:"")).join(" · "),go:goBuy});
      const miss=(purchases||[]).filter(p=>p.v&&p.invTodo); if(miss.length) A.push({lvl:"warn",t:T("Purchases without an invoice")+": "+miss.length,d:miss.slice(0,3).map(p=>T(p.mat)+(p.supplier?" · "+p.supplier:"")+" · "+mrDay(p.date)).join(" · "),go:{tab:"control",sc:"purchases"}});
      const way=(MR.inc||[]).filter(x=>mrOnWay(x)>1e-9); if(way.length) A.push({lvl:"info",t:T("On the way")+": "+way.length,d:way.slice(0,3).map(x=>T(x.mat)+" "+qtyOut(mrOnWay(x),x.unit)+" "+T(x.unit)+(x.sup?" · "+x.sup:"")).join(" · "),go:{tab:"control",sc:"store"}}); }
    if(hasPerm("cash")&&isPriceRole()){ const I=MR.invs||[]; const chk=I.filter(i=>!i.checked), ent=I.filter(mrInvEnter);
      if(chk.length) A.push({lvl:"warn",t:T("Invoices to check")+": "+chk.length,d:chk.slice(0,3).map(i=>i.name).join(" · "),go:{tab:"cash",cv:"inv"}});
      if(ent.length) A.push({lvl:"warn",t:T("Amount to enter")+": "+ent.length,d:ent.slice(0,3).map(i=>i.name+(i.sup?" · "+i.sup:"")).join(" · "),go:{tab:"cash",cv:"inv"}}); }
    if((hasPerm("supPay")||hasPerm("cash"))&&isPriceRole()){ const od=mrMoney().bal.filter(b=>b.overdue&&b.owed>0.004);
      if(od.length) A.push({lvl:"bad",t:T("Supplier payments overdue")+": "+od.length,d:od.slice(0,3).map(b=>b.sup+" · "+moneyIn(b.cur,b.owed)).join(" · "),go:{tab:"cash",cv:"owed"}}); }
  }catch(e){ console.warn("request alerts",e); } return A; }; }

/* ---------------- site app: Requests (N) ---------------- */
// engineer: his lines ready to collect; storekeeper: arriving + in store, engineer not told yet
function mrWkCount(){ if(!mrIsSite()) return 0; const S=mrState(); let n=0;
  if(wkCan("store")) n+=mrArrivingList().length+S.lines.filter(l=>S.status[l.id]==="instore"&&!l.readyAt).length;
  else n+=S.lines.filter(l=>l.uid===uid&&S.status[l.id]==="ready").length; return n; }

/* ---------------- the daily summary ---------------- */
{ const _ds=daySummary0; daySummary0=function(D){ const out=_ds(D); try{ const d=D.date, S=D.S||{}, C=D.C||{}; const L=(icon,txt,cls)=>out.lines.push({icon,txt,cls});
    const mv=S.s||[]; const issued={}; mv.forEach(m=>{ if(m.type==="out"&&m.reqId) issued[m.reqId]=(issued[m.reqId]||0)+num(m.qty); });
    const late=mv.filter(m=>m.type==="req"&&m.needBy&&m.needBy<d&&m.status!=="cancelled"&&m.appr!=="rejected"&&(issued[m.id]||0)<num(m.qty)-1e-9);
    if(late.length) L("⏰",T("Late material requests")+": "+late.length,"bad");
    const rec=mv.filter(m=>m.type==="in"&&m.src==="receipt"&&m.date===d); if(rec.length) L("📦",T("Received into store today")+": "+rec.length);
    if(D.money&&C.purchases){ const miss=C.purchases.filter(p=>p.v&&p.invTodo); if(miss.length) L("🧾",T("Purchases without an invoice")+": "+miss.length,"warn");
      const pay=mrPayables(C.purchases,C.invoices||[]); const A=mrSettleAll(pay,C.supPays||[],cursNow()), bal=mrSupplierBalances(pay,A.paid,d,null,A.open); const tot=pZ(); bal.forEach(b=>{ tot[b.cur]+=Math.max(0,b.owed); });
      if(D.has("cash")&&(tot.IQD>0.5||tot.USD>0.005)) L("💳",T("Owed to suppliers")+": "+fmtPair(tot)); }
  }catch(e){ console.warn("summary",e); } return out; }; }
