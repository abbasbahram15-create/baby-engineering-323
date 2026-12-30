/* ============================================================
   v25 — company dashboard · cash book & profit · workers & payroll ·
         documents & drawings
   ============================================================ */
let receipts=[], expenses=[], workers=[], advances=[], wagePays=[], docs=[], attMap={};
const gAll=async n=>{ try{ return await getAll(n); }catch(e){ return []; } };
const byDate=(a,b)=>(a.date||"").localeCompare(b.date||"")||((a.createdAt||0)-(b.createdAt||0));
async function loadCash(){ const p=P, L=await Promise.all([getAll("receipts").catch(()=>null),gAll("expenses"),gAll("advances"),gAll("wagePays")]); if(!p||P!==p) return; let R; [R,expenses,advances,wagePays]=L; gotReceipts(R); [expenses,advances,wagePays].forEach(l=>l.sort(byDate)); P.__cashOk=true; }
// receipts are read with the certificates and with the cash book. "Could not be read" is not "not paid": P.__rBad keeps the difference (see payBad)
function gotReceipts(R){ if(!P) return; if(R){ receipts=R.sort(byDate); P.__rOk=true; P.__rBad=false; } else if(!P.__rOk) P.__rBad=true; }
// the receipts, and what the certificates say about being paid, as the server has them now: another device may have entered or deleted one since this page read them.
// false = no answer. Then nothing may be written that rests on them: the mark on the certificate, the client's page
async function payRead(){ const p=P; if(!p||!navigator.onLine) return false; const was=netOnline, ids=()=>receipts.map(x=>x.id).sort().join(), had=ids(); netOnline=true;
  try{ const [R,C]=await Promise.all([getAll("receipts"),getAll("certs")]); if(P!==p||!netOnline) return false;   // !netOnline: answered by the waiting list alone
    if(ids()!==had) return payRead();   // one was entered or deleted here while the answer was on its way
    gotReceipts(R); C.forEach(x=>{ const c=certs.find(y=>y.id===x.id); if(c&&c.status==="issued") Object.assign(c,{paidAt:x.paidAt||null,paidBy:x.paidBy||"",paidNote:x.paidNote||""}); }); return true;
  }catch(e){ if(!was) netOnline=false; return false; }finally{ paintNet(); } }
const payAsk=()=>confirmBox(T("No connection"),h(T("The app cannot check whether somebody else has already done this on another device. Go on anyway?")),T("Go on")), payLook=k=>k?JSON.stringify([k.st,k.rest]):"";
const attBase=()=>P&&P.siteKey?"w/"+P.siteKey+"/x/att":projRoot+"/att";
async function loadAtt(){ const on=here(), M={}, paths=[projRoot+"/att"]; if(P&&P.siteKey) paths.push("w/"+P.siteKey+"/x/att"); // marks made before site tracking started stay visible
  for(const pa of paths){ try{ const s=await db.collection(pa).get(); s.docs.forEach(d=>{ M[d.id]=Object.assign({},M[d.id]||{},d.data()); }); }catch(e){} } if(on()) attMap=M; }
{ const _l=loadProjectData; loadProjectData=async function(){ await _l(); [workers,docs]=await Promise.all([gAll("workers"),gAll("docs")]); workers.sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)); docs.sort((a,b)=>(b.at||0)-(a.at||0)); }; }
{ const _op=openProject; openProject=async function(id){ receipts=[]; expenses=[]; advances=[]; wagePays=[]; attMap={}; return _op(id); }; }
function needMoney(){ const jobs=[];
  if(!P.__sloaded){ P.__sloaded=true; jobs.push(loadSite(),loadVariations()); }
  if(!P.__siteLoading){ P.__siteLoading=true; jobs.push(loadMembers(),loadSiteReports(),loadSiteMoney(),loadTasks()); }
  if(!P.__cashL){ P.__cashL=true; jobs.push(loadCash()); }
  if(!P.__attL){ P.__attL=true; jobs.push(loadAtt()); }
  return jobs; }

/* ---------------- CASH BOOK ---------------- */
const EXP_CATS=["Site rent","Transport","Fuel","Food and water","Fees and permits","Electricity and water","Tools","Office","Other expenses"];
// amounts as they are shown (dinar whole, dollar cents): the cash book, payroll and Home add up what a person reads
const rSlot=(v,c)=>rCur(v,CUR_INFO[curOf(normCur(c))].dec); const pShow=p=>({IQD:rSlot(p.IQD,"IQD"),USD:rSlot(p.USD,"USD")});
function cashRows(){
  const R=[], CS=certSt().by; const push=(dir,cat,date,amount,cur,fx,desc,src,id,del,conv)=>{ if(!(num(amount)>0.004)) return; R.push({dir,cat,date:date||"",amount:rSlot(num(amount),cur),cur:normCur(cur),fx:num(fx),conv:!!conv,desc:desc||"",src,id,del}); };
  const other=(cur,x)=>x&&normCur(x.cur)!==normCur(cur), wk=id=>workers.find(y=>y.id===id), PB=typeof MR!=="undefined"&&(MR.pays||[]).length?mrPayables(purchases||[],MR.invs||[]):[];
  receipts.forEach(r=>{ const n=R.length; push("in",r.cat?r.cat:r.kind==="advance"?"Client advance":r.kind==="certificate"?"Certificate payment":"Other income",r.date,r.amount,r.cur,r.fx,[r.from,r.note].filter(Boolean).join(" · "),"receipt",r.id,true,r.workerId?other(r.cur,wk(r.workerId)):CS[r.certId]&&CS[r.certId].used.includes(r.id)); if(r.workerId&&R.length>n) R[n].back=true; });
  certs.filter(c=>CS[c.id]&&CS[c.id].hand).forEach(c=>{ const p=c.payP||{}; const d=iso(c.paidAt); ["IQD","USD"].forEach(k=>push("in","Certificate payment",d,p[k],k,0,"IPC "+c.no+(c.paidNote?" · "+c.paidNote:""),"cert",c.id,false)); });
  purchases.filter(p=>p.pay!=="later").forEach(p=>push("out","Materials",p.date,p.total,p.cur,p.fx,fmt(p.qty,2)+" "+T(p.unit)+" "+T(p.mat)+(p.supplier?" · "+p.supplier:""),"purchase",p.id,false));
  ((typeof MR!=="undefined"&&MR.pays)||[]).forEach(x=>push("out","Supplier payments",x.date,x.amount,x.cur,x.fx,[x.sup,T(MR_METHODS[x.method]||x.method||""),x.ref].filter(Boolean).join(" · "),"suppay",x.id,false,mrPaySettle(x,PB).conv));
  actuals.forEach(a=>push("out","Costs by trade",a.date,a.amount,a.cur,a.fx,[T(a.trade),a.desc,a.supplier].filter(Boolean).join(" · "),"actual",a.id,false));
  labourPay.filter(x=>x.status!=="void").forEach(x=>push("out","Piece-work",x.date,x.amount,x.cur,x.fx,[x.payee,x.desc,T(x.trade||"")].filter(Boolean).join(" · "),"labour",x.id,false));
  subPays.forEach(x=>{ const sb=subs.find(s=>s.id===x.subId); push("out","Subcontractors",x.date,x.amount,x.cur,x.fx,[sb?sb.name:"",x.note].filter(Boolean).join(" · "),"sub",x.id,false,other(x.cur,sb)); });
  equipLog.forEach(x=>{ const m=equip.find(e=>e.id===x.equipId); const c=eqCost(x); ["IQD","USD"].forEach(k=>push("out","Equipment",x.date,c[k],k,x.fx,(m?m.name:"")+" · "+fmt(x.qty,1)+(num(x.fuelL)?" · "+fmt(x.fuelL,0)+" L":""),"equip",x.id,false)); });
  advances.forEach(x=>{ const w=wk(x.workerId); push("out","Wage advances",x.date,x.amount,x.cur,x.fx,(w?w.name:"")+(x.note?" · "+x.note:""),"advance",x.id,false,other(x.cur,w)); });
  wagePays.forEach(x=>{ const w=workers.find(y=>y.id===x.workerId); push("out","Wages",x.date,x.net,x.cur,x.fx,(w?w.name:"")+" · "+datePair(dayTx(x.from),dayTx(x.to)),"wage",x.id,false); });
  expenses.forEach(x=>push("out",x.cat||"Other expenses",x.date,x.amount,x.cur,x.fx,[x.desc,x.paidTo].filter(Boolean).join(" · "),"expense",x.id,true));
  return R.sort((a,b)=>(a.date||"").localeCompare(b.date||""));
}
// rec = all money in; back = the part a worker paid back of his advance: in the balance, but never money from the client
function cashTotals(rows){ const rec=pZ(), back=pZ(), sp=pZ(), cats={}; rows.forEach(r=>{ if(r.dir==="in"){ rec[r.cur]+=r.amount; if(r.back) back[r.cur]+=r.amount; } else { sp[r.cur]+=r.amount; cats[r.cat]=cats[r.cat]||pZ(); cats[r.cat][r.cur]+=r.amount; } }); return {rec,back,client:pAdd(rec,pMul(back,-1)),sp,bal:pAdd(rec,pMul(sp,-1)),cats}; }
// null while the contract and its certificates are not read: then no figure is made from today's bill
function contractPair(){ const C=conSums(); if(!C) return null; const d=pots(()=>items.reduce((a,li)=>a+liTotal(li),0)), m=C.inVo?C.rev:C.base; // work of an approved variation that is also in the bill: its price counts as its cost does
  return {rev:C.rev,direct:d,margin:pAdd(m,pMul(d,-1)),stored:!!C.con}; }
let cashView="book", cashFilter={dir:"",month:""};
function renderCash(){
  if(!hasPerm("cash")&&!hasPerm("payroll")) return "<div class='empty-card'><h3>"+h(T("Only roles that see prices can open this."))+"</h3></div>";
  if(!hasPerm("cash")) cashView="pay"; if(!hasPerm("payroll")&&cashView==="pay") cashView="book"; if(!hasPerm("cash")&&(cashView==="inv"||cashView==="owed")) cashView="pay";
  const jobs=needMoney(); if(jobs.length) Promise.all(jobs).then(()=>{ if(tab==="cash") render(); });
  let s="<div class='toolbar'><div class='seg' role='tablist'>"+(hasPerm("cash")?"<button class='"+(cashView==="book"?"on":"")+"' data-act='cashView' data-v='book'>"+h(T("Cash book"))+"</button>":"")+(hasPerm("payroll")?"<button class='"+(cashView==="pay"?"on":"")+"' data-act='cashView' data-v='pay'>"+h(T("Workers & payroll"))+"</button>":"")+(hasPerm("cash")?"<button class='"+(cashView==="inv"?"on":"")+"' data-act='cashView' data-v='inv'>"+h(T("Invoices"))+"</button><button class='"+(cashView==="owed"?"on":"")+"' data-act='cashView' data-v='owed'>"+h(T("Unpaid invoices"))+"</button>":"")+"</div><div class='grow'></div></div>";
  if(!P.__cashOk) return s+"<div class='loading'><div class='spinner'></div> "+h(T("Loading…"))+"</div>";
  return s+(cashView==="pay"?renderPayroll():cashView==="inv"?renderInvoices():cashView==="owed"?renderOwed():renderBook());
}
function renderBook(){ if(payBad()) return payBadCard();
  const ed=canMoneyEdit()&&hasPerm("cashEdit"); const rows=cashRows(); const t=cashTotals(rows); const CP=contractPair(), cm=f=>CP?h(fmtPair(f())):"—", held=certHeld();
  let s="<div class='cash-hero'>"+
    "<div class='ch-k in'><span>"+h(T("Money received"))+"</span><b class='num'>"+h(fmtPair(t.client))+"</b><em>"+h(T("from the client"))+"</em></div>"+
    "<div class='ch-k out'><span>"+h(T("Money spent"))+"</span><b class='num'>"+h(fmtPair(t.sp))+"</b><em>"+h(T("materials, wages, subcontractors, equipment, expenses"))+"</em></div>"+
    "<div class='ch-k bal "+((t.bal.IQD<-0.5||t.bal.USD<-0.005)?"neg":"")+"'><span>"+h(T("Cash balance"))+"</span><b class='num'>"+h(fmtPair(t.bal))+"</b><em>"+h(T("received − spent, including client advances"))+"</em>"+(pZero(t.back)?"":"<em>+ "+h(T("Advance paid back"))+": "+h(fmtPair(t.back))+"</em>")+"</div>"+
    "<div class='ch-k'><span>"+h(T("Still to receive"))+"</span><b class='num'>"+cm(()=>stillToCome(CP.rev,certs.map(c=>({id:c.id,payP:certPayP(c)})),certSt().by,receipts,cursNow(),held))+"</b><em>"+h(T("contract incl. approved variations"))+": "+cm(()=>CP.rev)+"</em>"+(CP&&!pZero(held)?"<em>"+h(T("tax and penalties held back"))+": "+h(fmtPair(held))+"</em>":"")+"</div>"+
    "<div class='ch-k'><span>"+h(T("Planned margin"))+"</span><b class='num'>"+cm(()=>CP.margin)+"</b><em>"+h(T(CP&&CP.stored?"contract − today's direct cost":"tender price − direct cost"))+"</em></div></div>";
  // spending by category
  const cats=Object.keys(t.cats).sort((a,b)=>pv(t.cats[b])-pv(t.cats[a])); const mx=Math.max(1,...cats.map(c=>pv(t.cats[c])));
  if(cats.length) s+="<div class='card'><div class='card-h'><h3>"+h(T("Where the money went"))+"</h3></div><div class='bars'>"+cats.map(c=>"<div class='bar-row'><span class='bar-l'>"+h(T(c))+"</span>"+bar(pv(t.cats[c])/mx*100,"spent")+"<span class='bar-v num'>"+cellPair(t.cats[c])+"</span></div>").join("")+"</div><p class='hint'>"+h(T("Bar lengths compare dollars at today's rate; amounts stay in their own currency."))+"</p></div>";
  // entries
  const months=[...new Set(rows.map(r=>(r.date||"").slice(0,7)).filter(Boolean))].sort().reverse();
  const run={IQD:0,USD:0}; rows.forEach(r=>{ run[r.cur]+=(r.dir==="in"?1:-1)*r.amount; r.bal={IQD:run.IQD,USD:run.USD}; });
  const shown=rows.filter(r=>(!cashFilter.dir||r.dir===cashFilter.dir)&&(!cashFilter.month||(r.date||"").slice(0,7)===cashFilter.month)).reverse();
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Cash book"))+"</h3><div class='btn-row'>"+(ed?"<button class='btn small' data-act='addReceipt'>+ "+h(T("Money received"))+"</button><button class='btn small ghost' data-act='addExpense'>+ "+h(T("Expense"))+"</button>":"")+(canExport?"<button class='btn small ghost' data-act='exportCash'>"+h(T("Export to Excel"))+"</button>":"")+"</div></div>"+
    "<div class='row-fields cash-f'><label class='fld w-sm'><span>"+h(T("Show"))+"</span><select data-chg='cashDir'><option value=''>"+h(T("All"))+"</option><option value='in'"+(cashFilter.dir==="in"?" selected":"")+">"+h(T("Money in"))+"</option><option value='out'"+(cashFilter.dir==="out"?" selected":"")+">"+h(T("Money out"))+"</option></select></label><label class='fld w-sm'><span>"+h(T("Month"))+"</span><select data-chg='cashMonth'><option value=''>"+h(T("All"))+"</option>"+months.map(m=>"<option value='"+m+"'"+(cashFilter.month===m?" selected":"")+">"+h(m.slice(5)+" / "+m.slice(0,4))+"</option>").join("")+"</select></label></div>";
  if(!shown.length) s+="<p class='hint'>"+h(T("Nothing yet. Paid certificates, purchases, wages, subcontractor and equipment costs appear here by themselves; add client advances and other expenses with the buttons."))+"</p>";
  else s+="<div class='tbl-wrap'><table class='cash-tbl'><thead><tr><th>Date</th><th>"+h(T("Category"))+"</th><th>"+h(T("Details"))+"</th><th class='r'>"+h(T("In"))+"</th><th class='r'>"+h(T("Out"))+"</th><th class='r'>"+h(T("Balance"))+"</th><th></th></tr></thead><tbody>"+
    shown.map(r=>"<tr class='"+r.dir+"'><td class='num small'>"+h(dayTx(r.date))+"</td><td><span class='chip "+(r.dir==="in"?"ok":"")+"'>"+h(T(r.cat))+"</span></td><td class='small'>"+h(r.desc)+"</td><td class='r num'>"+(r.dir==="in"?nat(r.amount,r.cur)+fxNote(r):"")+"</td><td class='r num'>"+(r.dir==="out"?nat(r.amount,r.cur)+fxNote(r):"")+"</td><td class='r num muted small'>"+cellPair(r.bal)+"</td><td class='acts'>"+(r.del&&ed?"<button class='icon-btn danger' data-act='delCash' data-src='"+r.src+"' data-id='"+h(r.id)+"' aria-label='Delete'>×</button>":"")+"</td></tr>").join("")+
    "</tbody><tfoot><tr><td colspan='3'>"+h(T("Total"))+"</td><td class='r num'>"+cellPair(t.rec)+"</td><td class='r num'>"+cellPair(t.sp)+"</td><td class='r num'>"+cellPair(t.bal)+"</td><td></td></tr></tfoot></table></div>";
  return s+"<p class='hint'>"+h(T("Each currency is kept apart. Paid certificates, purchases, wages, subcontractor payments and equipment come in automatically; delete or change them where they were entered."))+"</p></div>";
}
// want = {cert, slot}: opened by "Mark as paid", with the certificate, what is still owed in that currency and today filled in.
// Before it is stored the receipts are read once more: somebody may have entered the same money while the window stood open
async function addReceipt(want){ if(payBad()) return toast(T(PAY_BAD));
  const p=P, S=certSt(), issued=certs.filter(c=>S.by[c.id]), owes=c=>!pZero(S.by[c.id].rest), W=want&&S.by[want.cert], lab=c=>"IPC "+c.no+" · "+(owes(c)?fmtPair(S.by[c.id].rest):payWord(S.by[c.id]));
  const q=openModal({title:T("Money received"),ok:T("Save"),fields:[{name:"kind",label:"Type",type:"select",value:W?"certificate":"advance",options:[{value:"advance",label:T("Client advance")},{value:"certificate",label:T("Certificate payment")},{value:"other",label:T("Other income")}]},
    {name:"cert",label:"Certificate (if any)",type:"select",value:W?want.cert:"",options:(W?[]:[{value:"",label:"—"}]).concat(issued.filter(owes).concat(issued.filter(c=>!owes(c))).map(c=>({value:c.id,label:lab(c)})))},
    {name:"amount",label:"Amount",type:"number",step:"any",value:W?W.rest[want.slot]:""},curField(W?want.slot:null),fxField(),{name:"date",label:"Date",type:"date",value:today_()},{name:"from",label:"Received from",value:P.client||""},{name:"note",label:"Note (optional)",placeholder:"e.g. cheque no., bank transfer"}]});
  const box=document.querySelector("#modal-root .modal-ov:last-child .modal"), $=i=>box.querySelector("[data-f='"+i+"']");
  settleLive(box,{after:$(2).closest(".fld"),amt:()=>$(2).value,cur:()=>$(3).value,fx:$(4),get to(){ const c=normCur($(3).value), o=c==="USD"?"IQD":"USD", k=S.by[$(1).value]; return k&&!(k.rest[c]>0)&&k.rest[o]>0?o:c; },text:SETTLE_SUB}); const f=await q;
  if(!f||!(num(f.amount)>0)) return false;
  const d={kind:f.kind,certId:f.cert||null,amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),date:f.date,from:f.from,note:f.note,by:profile?profile.username:"",createdAt:Date.now()}, c=certs.find(x=>x.id===d.certId);
  const read=!c||await payRead(); if(P!==p) return false; let k=c&&certSt().by[c.id];
  if(k&&read&&payLook(k)!==payLook(S.by[c.id])){ if(W){ render(); toast(T(PAY_MOVED)); return false; }
    if(!await openModal({title:T("Money received"),ok:T("Save"),message:h(sayT("IPC {0} has changed on another device: {1}. Save this receipt as well?",c.no,pZero(k.rest)?payWord(k):sayT("{0} received, {1} still owed",fmtPair(k.got),fmtPair(k.rest))))})){ render(); return false; } }
  if(W&&!read&&!await payAsk()) return false;
  if(k&&k.hand){ const n=certStOf(certs,receipts.concat([d])).by[c.id]; if(n.st==="part"&&!await openModal({title:T("Money received"),ok:T("Save"),message:h(sayT(PAY_HAND,c.no,fmtPair(n.got),fmtPair(n.rest)))})) return false; }
  const r=await pcol("receipts").add(d); if(!receipts.some(x=>x.id===r.id)) receipts.push(Object.assign({id:r.id},d)); receipts.sort(byDate);
  if(c) await certMark(c,receipts,!read);
  logAct("Money received",moneyIn(d.cur,d.amount)+(c?" · IPC "+c.no:"")+(d.from?" · "+d.from:""),"cash"); scheduleShareSync(); render(); k=c&&certSt().by[c.id]; toast(T(W&&k&&k.st==="paid"?"Marked as paid":"Saved")); return true;
}
/* what the receipts say is written into the certificate for phones that still have an older version, and who asks later:
   paidBy "receipt" = the mark comes from the receipts, so without them it counts for nothing.
   blind = the receipts could not be read again: the mark stays as it is and follows with the next summary (certStamp) */
async function certMark(c,R,blind){ if(blind){ P.__payOwed=true; return; } const k=certPay(certPayP(c),R.filter(r=>r.certId===c.id),cursNow()), u={paidAt:k.st==="paid"&&k.day?Date.parse(k.day)||Date.now():null,paidBy:"receipt"}; await pdoc("certs",c.id).update(u); Object.assign(c,u); }
// after a receipt that was entered without an answer of the server: the certificates it paid get their mark now that the receipts are read (fresh).
// marks made by an earlier version beside a receipt get the same word, so that a receipt deleted there later takes the mark with it
async function certStamp(fresh){ if(payBad()||!P.__rOk||conBad()) return; const p=P, S=certSt().by;
  if(fresh) for(const c of certs.filter(c=>S[c.id]&&!c.paidAt&&!pZero(S[c.id].got)&&certPay(certPayP(c),receipts.filter(r=>r.certId===c.id),cursNow()).st==="paid")){ if(P!==p) return; ugMute++; try{ await certMark(c,receipts); }catch(e){} finally{ ugMute--; } }
  if(P!==p) return; for(const c of certs.filter(c=>S[c.id]&&c.paidAt&&!c.paidBy&&!S[c.id].hand)){ if(P!==p) return; ugMute++; try{ await pdoc("certs",c.id).update({paidBy:"receipt"}); c.paidBy="receipt"; }catch(e){} finally{ ugMute--; } } }
async function addExpense(){
  const f=await openModal({title:T("Expense"),ok:T("Save"),fields:[{name:"cat",label:"Category",type:"select",value:EXP_CATS[0],options:EXP_CATS.map(c=>({value:c,label:T(c)}))},{name:"desc",label:"Description",placeholder:"e.g. Truck for rubble"},{name:"amount",label:"Amount",type:"number",step:"any"},curField(),fxField(),{name:"date",label:"Date",type:"date",value:today_()},{name:"paidTo",label:"Paid to (optional)"}]});
  if(!f||!(num(f.amount)>0)) return;
  const d={cat:f.cat,desc:f.desc,amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),date:f.date,paidTo:f.paidTo,by:profile?profile.username:"",createdAt:Date.now()};
  const r=await pcol("expenses").add(d); expenses.push(Object.assign({id:r.id},d)); expenses.sort(byDate); logAct("Expense",T(d.cat)+" · "+moneyIn(d.cur,d.amount),"cash"); render(); toast(T("Saved"));
}
async function delCash(d){ const p=P, col=d.src==="receipt"?"receipts":"expenses", at=()=>(col==="receipts"?receipts:expenses).find(y=>y.id===d.id); let x=at(); if(!x) return;
  if(x.certId&&(!P.__sOk||conBad())) return toast(T(CON_BAD)); const c=x.certId&&certs.find(y=>y.id===x.certId&&y.status==="issued"), rest=()=>receipts.filter(y=>y.id!==d.id), after=()=>payLook(certStOf(certs,rest()).by[c.id]), gone=()=>{ render(); toast(T(PAY_MOVED)); };
  if(c){ await payRead(); if(P!==p) return; if(!(x=at())) return gone(); } const said=c&&after(), R=rest();   // what it says will still be owed counts the receipts of the other devices
  if(!await confirmBox(T(c?"Money received":"Delete this entry?"),c?h(sayT("Delete this receipt? IPC {0} will then have {1} still owed.",c.no,fmtPair(certStOf(certs,R).by[c.id].rest))):"",T("Delete"))) return;
  if(c){ if(!await payRead()) P.__payOwed=true; if(P!==p) return; if(!at()||after()!==said) return gone(); await certMark(c,rest()); }   // first the certificate: if the second step fails, nothing says "Paid" without its receipt
  await pdoc(col,d.id).delete(); logAct(col==="receipts"?"Receipt deleted":"Expense deleted",moneyIn(normCur(x.cur),x.amount)+(c?" · IPC "+c.no:"")+" · "+(x.date||""),"cash"); if(col==="receipts") receipts=receipts.filter(x=>x.id!==d.id); else expenses=expenses.filter(x=>x.id!==d.id); scheduleShareSync(); render(); }
async function exportCash(){ if(payBad()) return toast(T(PAY_BAD));
  if(!downloadsCap) return toast("Downloads aren't available in this view"); if(!await xlsxLib()) return toast("The Excel library didn't load. Check your connection and reload.");
  const rows=cashRows(); const L2=LANG==="ckb"?"ckb":"ar"; const bi=x=>x+" / "+trTo(x,L2,true);
  const aoa=xlsBrandRows(P.name+" — "+T("Cash book")).concat([[],[bi("Date"),bi("Category"),bi("Details"),curOf("IQD")+" "+bi("In"),curOf("IQD")+" "+bi("Out"),curOf("USD")+" "+bi("In"),curOf("USD")+" "+bi("Out"),bi("Exchange rate")]]);
  rows.forEach(r=>aoa.push([r.date,T(r.cat),r.desc,r.dir==="in"&&r.cur==="IQD"?r2(r.amount):"",r.dir==="out"&&r.cur==="IQD"?r2(r.amount):"",r.dir==="in"&&r.cur==="USD"?r2(r.amount):"",r.dir==="out"&&r.cur==="USD"?r2(r.amount):"",(r.cur==="USD"||r.conv)&&r.fx?r.fx:""]));
  const t=cashTotals(rows); aoa.push([],[bi("Total"),"","",r2(t.rec.IQD),r2(t.sp.IQD),r2(t.rec.USD),r2(t.sp.USD)],[bi("Balance"),"","",r2(t.bal.IQD),"",r2(t.bal.USD)]);
  const wb=XLSX.utils.book_new(); const ws=XLSX.utils.aoa_to_sheet(aoa); ws["!cols"]=[{wch:12},{wch:22},{wch:44},{wch:14},{wch:14},{wch:12},{wch:12},{wch:10}]; XLSX.utils.book_append_sheet(wb,ws,"Cash book");
  try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+P.name)+" - Cash book.xlsx",data:new Blob([XLSX.write(latinBook(wb),{bookType:"xlsx",type:"array"})],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}); toast("Excel file ready"); }catch(e){ toast("Download was cancelled"); }
}

/* ---------------- WORKERS & PAYROLL ---------------- */
let payFrom=null; const payDraft={};
function weekStart(d){ return payWeek(d||today_()); }
const addDays=(d,n)=>{ const x=new Date(d+"T12:00:00"); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
const ATT_V={p:1,h:0.5,a:0}; const ATT_L={p:"P",h:"½",a:"A"};
function attOf(wid,date){ const d=attMap[date]; return d?d["m_"+wid]||"":""; }
const payEd=()=>canMoneyEdit()&&hasPerm("payrollEdit");
const payT=(s,...a)=>T(s).replace(/\{(\d)\}/g,(m,i)=>a[i]==null?m:a[i]); const payAmt=(v,c)=>ltr(moneyIn(normCur(c),v).replace(/ /g,"\u00a0"));
const daysT=(one,many,n,...a)=>payT(n===1&&LANG==="en"?one:many,fmt(n,1),...a);
const openT=(days,amt)=>daysT("Not paid yet: {0} day · {1}","Not paid yet: {0} days · {1}",days,amt);
// everybody's wage account, worked out in one walk for one redraw (or one payment): what is open, what he owes of his advances (bal), whether he is on the payroll of a week.
// Days that were closed with his account are finished for good, and with them the part of his advances they covered (shutAdv), also when he works again or gets a new advance
function payBooks(){ const B=wageBooks(attMap,wagePays), A={}, memo={}; const add=(col,x,amount,k)=>{ if(num(amount)) (A[x.workerId]=A[x.workerId]||[]).push({col,x,amount:num(amount),cur:normCur(x.cur),fx:x.fx,k}); };
  advances.forEach(x=>add("advances",x,x.amount,1)); wagePays.forEach(x=>add("wagePays",x,x.deduct,-1)); receipts.forEach(x=>{ if(x.workerId) add("receipts",x,x.amount,-1); });
  return w=>memo[w.id]||(memo[w.id]=(()=>{ const left=w.active===false, closed=left&&!!w.closedAt, shut=w.closedWeeks||null, b=Object.assign({},B[w.id]||NO_WAGES,{shut}), cu=normCur(w.cur), L=A[w.id]||[], dec=CUR_INFO[curOf(cu)].dec; const r=advanceRest(L,cu,dec,mrSettle), shutAdv=Math.min(r.bal,num(w.closedAdv)), bal=Math.max(0,rSlot(r.bal-shutAdv,cu));
    const open=openWeeks(b).map(o=>Object.assign(o,{amount:rSlot(o.days*num(w.wage),cu)})).filter(o=>o.amount>0), days=r2(open.reduce((a,o)=>a+o.days,0)), shutDays=Object.values(shut||{}).reduce((a,x)=>a+num(x),0);
    const settled=!days&&(closed||(!bal&&!r.no.length)); const last=L.reduce((a,e)=>e.col==="advances"&&e.x.date&&payWeek(e.x.date)>a?payWeek(e.x.date):a,"");
    return {b,cu,bal,shutAdv,shutDays,no:r.no,conv:r.conv,open,days,amount:open.reduce((a,o)=>a+o.amount,0),left,closed,settled,on:week=>!left||leftOnPayroll(b,week,settled,last)}; })()); }
const shutIn=(a,from)=>num((a.b.shut||{})[from]);   // days of this week that were closed with his account
function payCalc(w,from,a){ const days=a.closed||shutIn(a,from)?Math.max(0,weekGap(a.b,from)):a.b.days[from]||0; const dr=payDraft[w.id+"|"+from]||{}; const ot=num(dr.ot); const otRate=num(w.otRate)||num(w.wage)/8*1.5;
  const R=v=>rSlot(v,w.cur); const gross=R(days*num(w.wage)+ot*otRate); const deduct=Math.min(R(dr.deduct!=null&&a.bal>0?num(dr.deduct):a.bal),gross); return {days,ot,otRate,gross,deduct,net:R(gross-deduct),cur:a.cu}; }
// one worker in one week. c = what is paid (all payments of the week together, each as the cash book shows it) or, before that, what is to be paid; due = what a press would save now: his week, or the days marked after it was paid
// shut: his account was closed without settling (paid outside the app), or the days of this week were: nobody pays him for them here. A day that is added is open, only that day
function payRow(w,from,K){ const a=K(w), pays=a.b.pays[from]||[], shut=a.closed&&a.settled||shutIn(a,from)>0&&!(weekGap(a.b,from)>0); if(!pays.length&&shut) return {w,a,pays,shut,gap:0,c:{days:a.b.days[from]||0,ot:0,gross:pZ(),deduct:pZ(),net:pZ()},due:null}; if(!pays.length){ const c=payCalc(w,from,a), P2=k=>pOf(c[k],w.cur); return {w,a,pays,gap:0,c:{days:c.days,ot:c.ot,gross:P2("gross"),deduct:P2("deduct"),net:P2("net")},due:c.net>0||c.deduct>0?c:null}; }
  const sum=k=>pays.reduce((t,x)=>t+num(x[k]),0), pot=k=>pays.reduce((t,x)=>pAdd(t,pOf(rSlot(num(x[k]),x.cur),x.cur)),pZ()); const gap=weekGap(a.b,from), gross=gap>0?rSlot(gap*num(w.wage),w.cur):0;
  const deduct=a.left?Math.min(a.bal,gross):0;   // the advance waits for his next week; a worker who left has none
  return {w,a,pays,shut,gap,c:{days:sum("days"),ot:sum("ot"),gross:pot("gross"),deduct:pot("deduct"),net:pot("net")},due:gross>0&&!shut?{days:gap,ot:0,otRate:num(w.otRate)||num(w.wage)/8*1.5,gross,deduct,net:rSlot(gross-deduct,w.cur),cur:a.cu,extra:true}:null}; }
const payRows=(from,K)=>workers.filter(w=>K(w).on(from)).map(w=>payRow(w,from,K));
const payCell=(p,cu)=>pZero(p)||pZero(Object.assign({},p,{[cu]:0}))?nat(p[cu],cu):cellPair(p), payTxt=(p,cu)=>pZero(p)||pZero(Object.assign({},p,{[cu]:0}))?moneyIn(cu,p[cu]):fmtPair(p);
const leftMark=w=>w.active===false?" <span class='chip muted'>"+h(T("Left the site"))+"</span>":"", leftTxt=w=>w.active===false?" ("+T("Left the site")+")":"";
const noRateAdv=a=>a.no.map(e=>"<span class='small sub-l settle-no pay-note'>"+h(payT("{0} is not counted in the advance: no exchange rate is stored with it.",payAmt(e.amount,e.cur)))+"</span>").join("");
const openBtn=w=>"<button class='btn small ghost' data-act='wkOpen' data-w='"+h(w.id)+"'>"+h(T("Open his account again"))+"</button>";
// what stands under a name: unpaid days, what a worker who left still owes, and the two ways to finish with him
function payNotes(r,from,ed){ const {w,a}=r, fin=r.shut?0:shutIn(a,from); let s=noRateAdv(a)+(fin?"<span class='small sub-l pay-note'>"+h(daysT("{0} day was closed with his account","{0} days were closed with his account",fin))+"</span>":"");
  if(r.gap>0&&r.due) s+="<span class='chip warn pay-gap'>"+h(openT(r.gap,payAmt(r.due.gross,w.cur)))+"</span>";
  if(r.gap<0) s+="<span class='chip warn pay-gap'>"+h(daysT("Paid {0} day more than the attendance shows","Paid {0} days more than the attendance shows",-r.gap))+"</span>";
  if(ed&&(r.shut||fin)) s+="<span class='btn-row pay-left'>"+openBtn(w)+"</span>";
  if(!a.left||a.settled) return s; const other=a.open.filter(o=>o.from!==from);
  if(other.length) s+="<button class='chip warn pay-gap' data-act='payGo' data-v='"+other[0].from+"' title='"+h(T("Go to that week"))+"'>"+h(openT(r2(other.reduce((t,o)=>t+o.days,0)),payAmt(other.reduce((t,o)=>t+o.amount,0),w.cur)))+"</button>";
  const owes=a.bal>0&&!a.open.length; if(owes) s+="<span class='small sub-l pay-note'>"+h(payT("He still owes {0} of his advance.",payAmt(a.bal,w.cur)))+"</span>";
  if(ed) s+="<span class='btn-row pay-left'>"+(owes?"<button class='btn small' data-act='advBack' data-w='"+h(w.id)+"'>"+h(T("Paid back"))+"</button>":"")+"<button class='btn small ghost' data-act='wkClose' data-w='"+h(w.id)+"'>"+h(T("Close his account"))+"</button></span>";
  return s; }
function renderPayroll(){
  const ed=payEd(); payFrom=payFrom||weekStart(); const from=payFrom, to=addDays(from,6); const dates=[...Array(7)].map((_,i)=>addDays(from,i));
  const fmtD=d=>dFmt(d+"T12:00:00",{weekday:"short",day:"numeric"});
  const K=payBooks(), rows=payRows(from,K);
  let s="<div class='pay-nav'><button class='btn small ghost' data-act='payWeek' data-v='-7' aria-label='"+h(T("Previous week"))+"'>◀</button><b>"+h(dFmt(from+"T12:00:00",{day:"numeric",month:"short"}))+" – "+h(dFmt(to+"T12:00:00",{day:"numeric",month:"short",year:"numeric"}))+"</b><button class='btn small ghost' data-act='payWeek' data-v='7' aria-label='"+h(T("Next week"))+"'>▶</button><button class='btn small ghost' data-act='payWeek' data-v='0'>"+h(T("This week"))+"</button><span class='grow'></span>"+(ed?"<button class='btn small' data-act='editWorker'>+ "+h(T("Worker"))+"</button>":"")+"</div>";
  if(!workers.length) return s+"<div class='empty-card'><h3>"+h(T("No workers yet"))+"</h3><p>"+h(T("Add your daily workers with their trade and daily wage. Mark attendance here, or let the site engineer mark it on the phone. Payroll is worked out from the days."))+"</p></div>";
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Attendance"))+"</h3><span class='legend att-leg'><i class='at p'>P</i>"+h(T("present"))+" <i class='at h'>½</i>"+h(T("half day"))+" <i class='at a'>A</i>"+h(T("absent"))+"</span></div><p class='hint'>"+h(T("Tap a day to change it."))+(P.siteKey?" "+h(T("Site engineers can also mark attendance on their phones.")):"")+"</p>"+
    "<div class='tbl-wrap'><table class='att-tbl'><thead><tr><th>"+h(T("Worker"))+"</th>"+dates.map(d=>"<th class='c"+(d===today_()?" today":"")+"'>"+h(fmtD(d))+"</th>").join("")+"<th class='r'>"+h(T("Days"))+"</th></tr></thead><tbody>"+
    rows.map(({w,a})=>"<tr><td><b>"+h(w.name)+"</b>"+leftMark(w)+"<span class='muted small sub-l'>"+h(T(w.trade||""))+"</span></td>"+dates.map(d=>{ const v=attOf(w.id,d); return "<td class='c'><button class='at "+(v||"none")+"' data-act='attMark' data-w='"+h(w.id)+"' data-d='"+d+"'"+(ed?"":" disabled")+" aria-label='"+h(w.name+" "+d)+"'>"+(ATT_L[v]||"·")+"</button></td>"; }).join("")+"<td class='r num strong'>"+fmt(a.b.days[from]||0,1)+"</td></tr>").join("")+"</tbody></table></div></div>";
  // payroll
  const tot={g:pZ(),d:pZ(),n:pZ()};
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Payroll for this week"))+"</h3><div class='btn-row'>"+(ed?"<button class='btn small' data-act='payAll'>"+h(T("Pay all"))+"</button>":"")+"<button class='btn small ghost' data-act='payPrint'>"+ICO.print+h(T("Print / PDF"))+"</button><button class='btn small ghost wa-b' data-act='payWa'>"+ICO.wa+"WhatsApp</button></div></div><div class='tbl-wrap'><table class='pay-tbl'><thead><tr><th>"+h(T("Worker"))+"</th><th class='r'>"+h(T("Days"))+"</th><th class='r'>"+h(T("Daily wage"))+"</th><th class='r'>"+h(T("Overtime (h)"))+"</th><th class='r'>"+h(T("Gross"))+"</th><th class='r'>"+h(T("Advance deducted"))+"</th><th class='r'>"+h(T("Net to pay"))+"</th><th></th></tr></thead><tbody>";
  rows.forEach(r=>{ const {w,a,c,due}=r, paid=r.pays.length>0, cu=a.cu, off=ed&&!r.shut?"":" disabled", cell=p=>r.shut&&!paid?"—":payCell(p,cu); tot.g=pAdd(tot.g,c.gross); tot.d=pAdd(tot.d,c.deduct); tot.n=pAdd(tot.n,c.net); const lastPay=r.pays.reduce((m,x)=>m&&num(m.createdAt)>num(x.createdAt)?m:x,null);
    s+="<tr class='"+(paid?"paid":"")+"'><td><b>"+h(w.name)+"</b>"+leftMark(w)+(r.shut?" <span class='chip muted'>"+h(T("closed"))+"</span>":"")+(a.bal>0&&!r.shut?"<span class='muted small sub-l'>"+h(T("advance balance"))+" "+nat(a.bal,cu)+"</span>":"")+payNotes(r,from,ed)+"</td><td class='r num'>"+fmt(c.days,1)+"</td><td class='r num'>"+nat(w.wage,cu)+"</td>"+
      "<td class='r'>"+(paid?"<span class='num'>"+fmt(c.ot,1)+"</span>":"<input class='rate-in num' type='number' min='0' step='0.5' value='"+h(c.ot||"")+"' placeholder='0' data-chg='payOt' data-w='"+h(w.id)+"'"+off+">")+"</td>"+
      "<td class='r num'>"+cell(c.gross)+"</td><td class='r'>"+(paid?"<span class='num'>"+payCell(c.deduct,cu)+"</span>":"<input class='rate-in num' type='number' min='0' step='any' value='"+h(r2(c.deduct[cu]))+"' data-chg='payDed' data-w='"+h(w.id)+"'"+(a.bal>0?off:" disabled")+">")+"</td>"+
      "<td class='r num strong'>"+cell(c.net)+"</td><td class='acts'>"+(ed&&due?"<button class='btn small' data-act='"+(due.extra?"payDiff":"payOne")+"' data-w='"+h(w.id)+"'>"+h(T(!(due.net>0)?"Settle from his advance":due.extra?"Pay the difference":"Pay"))+"</button>":"")+(paid?"<span class='chip ok'>✓ "+h(T("Paid"))+"</span>"+(ed?"<button class='icon-btn' data-act='unpay' data-id='"+h(lastPay.id)+"' title='"+h(T("Undo payment"))+"'>↺</button>":""):"")+"</td></tr>"; });
  s+="</tbody><tfoot><tr><td colspan='4'>"+h(T("Total"))+"</td><td class='r num'>"+cellPair(tot.g)+"</td><td class='r num'>"+cellPair(tot.d)+"</td><td class='r num'>"+cellPair(tot.n)+"</td><td></td></tr></tfoot></table></div><p class='hint'>"+h(T("Overtime is paid per hour at 1.5 × (daily wage ÷ 8) unless the worker has his own overtime rate. Paid wages appear in the cash book."))+"</p></div>";
  // register
  const advCell=(w,a)=>{ const all=a.closed?a.bal+a.shutAdv:a.bal; return (all>0?nat(all,a.cu):"—")+(a.closed&&(all>0||a.days>0||a.shutDays>0)?" <span class='chip muted'>"+h(T("closed"))+"</span>":"")+(!a.closed&&a.shutAdv>0?"<span class='muted small sub-l pay-note'>"+h(payT("{0} was closed with his account",payAmt(a.shutAdv,a.cu)))+"</span>":"")+(ed&&a.closed?"<span class='btn-row pay-left'>"+openBtn(w)+"</span>":"")+noRateAdv(a)+(a.bal>0?a.conv.filter(e=>e.k>0).map(e=>"<span class='muted small sub-l pay-note'>"+h(ltr(moneyIn(e.cur,e.amount)+" = "+moneyIn(a.cu,e.amt)+" @ "+fxFmt(e.fx)))+"</span>").join(""):"")+
    (ed?a.no.concat(a.bal>0?a.conv:[]).filter(e=>e.col==="advances").map(e=>rateBtn("advances",e.x,{conv:true})).join(" "):""); };
  s+="<div class='card'><div class='card-h'><h3>"+h(T("Workers"))+"</h3></div><div class='tbl-wrap'><table class='wk-reg'><thead><tr><th>"+h(T("Name"))+"</th><th>"+h(T("Trade"))+"</th><th>"+h(T("Phone"))+"</th><th class='r'>"+h(T("Daily wage"))+"</th><th class='r'>"+h(T("Advance balance"))+"</th><th></th></tr></thead><tbody>"+
    workers.map(w=>{ const a=K(w); return "<tr class='"+(w.active===false?"muted":"")+"'><td><b>"+h(w.name)+"</b>"+(w.active===false?" <span class='chip muted'>"+h(T("left"))+"</span>":"")+"</td><td>"+h(T(w.trade||""))+"</td><td class='num small'>"+h(w.phone||"")+"</td><td class='r num'>"+nat(w.wage,w.cur)+"</td><td class='r num'>"+advCell(w,a)+"</td><td class='acts'>"+(ed?"<button class='btn small ghost' data-act='giveAdvance' data-w='"+h(w.id)+"'>"+h(T("Advance"))+"</button><button class='icon-btn' data-act='editWorker' data-id='"+h(w.id)+"' title='Edit'>✎</button>":"")+"</td></tr>"; }).join("")+"</tbody></table></div></div>";
  return s;
}
async function editWorker(id){ const w=id?workers.find(x=>x.id===id):null; const trades=[...new Set(items.map(li=>li.category||"Other"))].concat(["General labour"]);
  const f=await openModal({title:T(w?"Edit worker":"New worker"),ok:T("Save"),fields:[{name:"name",label:"Full name",value:w?w.name:""},{name:"trade",label:"Trade",type:"select",value:w?w.trade||"General labour":"General labour",options:[...new Set(trades)].map(t=>({value:t,label:T(t)}))},{name:"phone",label:"Phone (optional)",value:w?w.phone||"":""},
    {name:"wage",label:"Daily wage",type:"number",step:"any",value:w?w.wage:""},curField(w?w.cur:"IQD"),{name:"otRate",label:"Overtime rate per hour (blank = 1.5 × wage ÷ 8)",type:"number",step:"any",value:w&&w.otRate?w.otRate:""}].concat(w?[{name:"active",label:"Status",type:"select",value:w.active===false?"no":"yes",options:[{value:"yes",label:T("Working")},{value:"no",label:T("Left the site")}]}]:[])});
  if(!f||!f.name.trim()) return;
  const d={name:f.name.trim().slice(0,80),trade:f.trade,phone:f.phone.trim(),wage:num(f.wage),cur:normCur(f.cur),otRate:num(f.otRate),active:!w||f.active!=="no"};
  const leaves=!!w&&w.active!==false&&!d.active; if(leaves) Object.assign(d,{leftAt:today_()},OPEN_ACC); if(w&&d.active&&w.active===false) Object.assign(d,{leftAt:null},OPEN_ACC); if(w&&num(w.closedAdv)&&d.cur!==normCur(w.cur)) d.closedAdv=shutAdvIn(w,d.cur);
  if(w){ await pdoc("workers",w.id).update(d); Object.assign(w,d); } else { d.createdAt=Date.now(); const r=await pcol("workers").add(d); workers.push(Object.assign({id:r.id},d)); }
  logAct(w?"Edited worker":"Added worker",d.name,"payroll"); scheduleShareSync(); render();
  if(leaves){ const a=payBooks()(w); if(!a.settled) await infoBox(T("Left the site"),"<p>"+h(payT("{0} stays on the payroll until his last days and his advance are settled. Not paid yet: {1} days · {2}. Advance: {3}. You can still mark his last days here.",w.name,fmt(a.days,1),payAmt(a.amount,w.cur),payAmt(a.bal,w.cur)))+"</p>"); } }
// a closed account is open again when he works again or gets a new advance; what was closed with it stays finished. NOT_SHUT: as if it had never been closed (closed by mistake)
const OPEN_ACC={closedAt:null,closedBy:null}, NOT_SHUT=Object.assign({closedWeeks:null,closedAdv:null},OPEN_ACC);
// the closed part of his advances when his wage goes into the other currency: the same share of them. Each advance counts there at its own rate, not at the rate of today
const shutAdvIn=(w,cur)=>{ const a=payBooks()(w), all=a.bal+a.shutAdv; return all>0?rSlot(payBooks()(Object.assign({},w,{cur,closedAdv:0})).bal*a.shutAdv/all,cur):0; };
// closing or opening an account: what the question said is read again after the answer (another device may have paid him meanwhile), and what was typed for him in the weeks goes
const accNow=wid=>{ const w=workers.find(x=>x.id===wid); if(!w) return null; const a=payBooks()(w), o=payBooks()(Object.assign({},w,NOT_SHUT)); return {w,a,o,key:JSON.stringify([w.active,w.wage,a.cu,a.closed,a.settled,a.b.shut,a.shutAdv,a.open,a.bal,o.open,o.bal])}; };
async function accSame(s){ await payFresh(); const n=accNow(s.w.id); if(n&&n.key===s.key) return n; render(); toast(T(PAY_MOVED)); return null; }
async function accSave(w,d){ await pdoc("workers",w.id).update(d); Object.assign(w,d); Object.keys(payDraft).forEach(k=>{ if(k.startsWith(w.id+"|")) delete payDraft[k]; }); }
// a window for money of a worker: in the other currency it says what it counts for, and does not save without a rate
async function advModal(w,o){ const q=openModal({title:payT(o.title,w.name),ok:T("Save"),message:o.msg?"<p>"+h(o.msg)+"</p>":"",fields:[{name:"amount",label:"Amount",type:"number",step:"any",value:o.value},curField(w.cur),fxField(),{name:"date",label:"Date",type:"date",value:today_()},{name:"note",label:"Note (optional)"}]});
  const box=document.querySelector("#modal-root .modal-ov:last-child .modal"), $=i=>box.querySelector("[data-f='"+i+"']"); settleLive(box,{after:$(0).closest(".fld"),amt:()=>$(0).value,cur:()=>$(1).value,fx:$(2),to:normCur(w.cur),text:o.text}); const f=await q;
  return f&&num(f.amount)>0?{amount:num(f.amount),cur:normCur(f.cur),fx:num(f.fx,fxRate())||fxRate(),date:f.date,note:f.note,by:profile?profile.username:"",createdAt:Date.now()}:null; }
async function giveAdvance(wid){ const w=workers.find(x=>x.id===wid); if(!w) return; const f=await advModal(w,{title:"Advance to {0}",text:SETTLE_ADV}); if(!f) return; const d=Object.assign({workerId:w.id},f);
  const r=await pcol("advances").add(d); advances.push(Object.assign({id:r.id},d)); if(w.closedAt){ await pdoc("workers",w.id).update(OPEN_ACC); Object.assign(w,OPEN_ACC); } logAct("Wage advance",w.name+" · "+moneyIn(d.cur,d.amount),"payroll"); render(); toast(T("Saved")); }
// he gives back the rest of his advance: money in, but not from the client
async function advBack(wid){ if(!payEd()||!await payReady()) return; const w=workers.find(x=>x.id===wid), bal=w?payBooks()(w).bal:0; if(!(bal>0)){ render(); return toast(T(PAY_MOVED)); }
  const f=await advModal(w,{title:"Advance paid back by {0}",text:SETTLE_SUB,value:bal,msg:payT("He still owes {0} of his advance.",payAmt(bal,w.cur))}); if(!f) return; const d=Object.assign({kind:"other",cat:"Advance paid back",workerId:w.id,from:w.name},f);
  const r=await pcol("receipts").add(d); receipts.push(Object.assign({id:r.id},d)); receipts.sort(byDate); logAct("Advance paid back",w.name+" · "+moneyIn(d.cur,d.amount),"payroll"); render(); toast(T("Saved")); }
// no money moves: he leaves the payroll, and his record keeps what was open. closedWeeks: {week: days} that are finished with it; closedAdv: the part of his advances those days
// covered, in the currency of his wage. A day marked on top of them brings him back, with that day
async function wkClose(wid){ if(!payEd()||!await payReady()) return; const s=accNow(wid); if(!s) return; let {w,a}=s; if(w.active!==false||a.closed&&a.settled){ render(); return toast(T(PAY_MOVED)); } const days=fmt(a.days,1), amt=payAmt(a.amount,w.cur), bal=payAmt(a.bal,w.cur);
  if(!await confirmBox(T("Close his account"),"<p><b>"+h(w.name)+"</b></p><p>"+h(payT("Close his account without settling? Not paid: {0} days · {1}. Advance still open: {2}. No money is recorded. He leaves the payroll; his record stays in the Workers list.",days,amt,bal))+"</p>"+noRateAdv(a),T("Close his account"))) return;
  const n=await accSame(s); if(!n) return; ({w,a}=n); await accSave(w,{closedAt:Date.now(),closedBy:profile?profile.username:"",closedWeeks:shutWeeks(a.b),closedAdv:rSlot(a.shutAdv+Math.min(a.bal,a.amount),a.cu)}); logAct("Worker account closed",w.name+" · "+days+" "+T("days")+" "+moneyIn(a.cu,a.amount)+" · "+T("Advance")+" "+moneyIn(a.cu,a.bal),"payroll"); render(); toast(T("Saved")); }
async function wkOpen(wid){ if(!payEd()||!await payReady()) return; const s=accNow(wid); if(!s) return; const {w,o:a}=s; if(!w.closedAt&&!w.closedWeeks){ render(); return toast(T(PAY_MOVED)); }
  const days=fmt(a.days,1), amt=payAmt(a.amount,w.cur), bal=payAmt(a.bal,w.cur), ask=T("Open his account again");
  if(!await confirmBox(ask,"<p><b>"+h(w.name)+"</b></p><p>"+h(payT("Open his account again? Not paid: {0} days · {1}. Advance: {2}.",days,amt,bal))+"</p>",ask)) return;
  const n=await accSame(s); if(!n) return; await accSave(n.w,NOT_SHUT); logAct("Worker account opened again",w.name+" · "+days+" "+T("days")+" "+moneyIn(a.cu,a.amount)+" · "+T("Advance")+" "+moneyIn(a.cu,a.bal),"payroll"); render(); toast(T("Saved")); }
async function attMark(wid,date){ const cyc={"":"p",p:"h",h:"a",a:""}; const cur=attOf(wid,date); const nx=cyc[cur];
  const d={date,["m_"+wid]:nx,by:profile?profile.username:"",at:Date.now()}; await db.doc(attBase()+"/"+date).update(d); attMap[date]=Object.assign({},attMap[date],d); render(); }   // only this mark is written: those of the others stay
/* paying. What another device paid, lent, marked or closed since this page was opened, and his wage, are read again before anything is saved, and what was agreed to is compared with it: nobody is paid twice */
const PAY_MOVED="Changed on another device. Check the list again.";
async function payFresh(){ if(!navigator.onLine) return false; const was=netOnline; netOnline=true;
  try{ const from=payFrom||weekStart(), days=[...Array(7)].map((_,i)=>addDays(from,i)), at=[...new Set([projRoot+"/att",attBase()])];
    const [w,a,r,k,m]=await Promise.all([getAll("wagePays"),getAll("advances"),getAll("receipts"),getAll("workers"),Promise.all(days.flatMap(d=>at.map(async p=>{ const s=await db.doc(p+"/"+d).get(); return [d,s.exists?s.data():null]; })))]);
    if(!netOnline) return false;   // answered by the waiting list alone, not by the server
    wagePays=w.sort(byDate); advances=a.sort(byDate); receipts=r.sort(byDate); workers=k.sort((x,y)=>(x.createdAt||0)-(y.createdAt||0)); days.forEach(d=>{ const L=m.filter(x=>x[0]===d&&x[1]); if(L.length) attMap[d]=Object.assign({},...L.map(x=>x[1])); }); return true;
  }catch(e){ netOnline=was; return false; }finally{ paintNet(); } }
async function payReady(){ return await payFresh()||await payAsk(); }
/* the same for suppliers and subcontractors. want = [[collection, which of its records]], have = the same lists as this page knows them, of = what is owed by such lists (else the records
   themselves are compared). true = nothing changed since, or no answer and the person goes on all the same; else the page is drawn again */
async function owedSame(want,have,of){ const p=P; let L=null; if(navigator.onLine){ const was=netOnline; netOnline=true; try{ L=await Promise.all(want.map(w=>getAll(w[0]))); }catch(e){ if(!netErr(e)) throw e; } if(!netOnline) L=null; if(!L) netOnline=was&&netOnline; paintNet(); }
  if(P!==p) return false; if(!L) return await payAsk()&&P===p; const sig=X=>{ const Y=X.map((l,i)=>l.filter(want[i][1])); return oqMark(of?of(...Y):Y.map(l=>l.map(x=>oqMark(x)).sort())); };
  if(sig(L)===sig(have)) return true; await movedOn(); return false; }
const payDue=w=>payRow(w,payFrom||weekStart(),payBooks()).due, dueSame=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
async function payStore(w,c){ const from=payFrom||weekStart();
  const d={workerId:w.id,from,to:addDays(from,6),days:c.days,ot:c.ot,otRate:r2(c.otRate),gross:r2(c.gross),deduct:r2(c.deduct),net:r2(c.net),cur:normCur(w.cur),fx:fxRate(),date:today_(),by:profile?profile.username:"",createdAt:Date.now()}; if(c.extra) d.extra=true;
  const r=await pcol("wagePays").add(d); wagePays.push(Object.assign({id:r.id},d)); }
async function payWorker(wid){ let w; const who=()=>w=workers.find(x=>x.id===wid); if(!who()||!payEd()) return; const seen=payDue(w); if(!seen||!await payReady()) return; const moved=()=>{ if(who()&&dueSame(seen,payDue(w))) return false; render(); toast(T(PAY_MOVED)); return true; }; if(moved()) return;
  if(seen.extra&&seen.net>0){ if(!await confirmBox(T("Pay the difference?"),"<b>"+h(w.name)+"</b><br>"+h(fmt(seen.days,1)+" "+T(seen.days===1?"day":"days")+" · "+moneyIn(normCur(w.cur),seen.gross))+(seen.deduct>0?"<br>"+h(T("Advance deducted")+": "+moneyIn(normCur(w.cur),seen.deduct))+"<br>"+h(T("Net to pay")+": "+moneyIn(normCur(w.cur),seen.net)):""),T("Pay the difference"))) return; await payFresh(); if(moved()) return; }
  await payStore(w,seen); const amt=moneyIn(normCur(w.cur),seen.net); logAct("Wages paid",w.name+" · "+(seen.net>0?amt:T("Advance deducted")+" "+moneyIn(normCur(w.cur),seen.deduct)),"payroll"); render(); toast(seen.net>0?T("Paid")+": "+amt:T("Saved")); }
async function payAll(){ if(!payEd()||!await payReady()) return; const from=payFrom||weekStart(), dues=()=>payRows(from,payBooks()).filter(r=>r.due), list=dues(); render();
  if(!list.length) return toast(T("Nobody is waiting to be paid this week"));
  const sum=L=>L.reduce((a,r)=>pAdd(a,pOf(r.due.net,r.w.cur)),pZ()), head=L=>L.length+" "+T("workers")+" · "+fmtPair(sum(L));
  if(!await confirmBox(T("Pay all workers?"),"<p><b>"+h(head(list))+"</b></p><ul class='pay-ask'>"+list.map(r=>"<li><span>"+h(r.w.name)+(r.due.extra||!(r.due.net>0)?" <em class='muted small'>"+h(T(r.due.net>0?"Pay the difference":"Settle from his advance"))+"</em>":"")+"</span><b class='num'>"+h(moneyIn(normCur(r.w.cur),r.due.net))+"</b></li>").join("")+"</ul>",T("Pay all"))) return;
  await payFresh(); const now=dues(), go=list.filter(r=>{ const n=now.find(x=>x.w.id===r.w.id); return n&&dueSame(n.due,r.due); });   // somebody was paid elsewhere while the question stood
  for(const r of go) await payStore(r.w,r.due); if(go.length) logAct("Wages paid",head(go),"payroll"); render(); if(go.length) toast(T("Paid")+": "+fmtPair(sum(go))); if(go.length<list.length) toast(T(PAY_MOVED)); }
async function unpay(id){ const x=wagePays.find(y=>y.id===id), w=x&&workers.find(y=>y.id===x.workerId); if(!x) return; if(!await confirmBox(T("Undo this payment?"),h((w?w.name+" · ":"")+dayTx(x.date)+" · "+moneyIn(normCur(x.cur),x.net)),T("Undo payment"))) return; await pdoc("wagePays",id).delete(); wagePays=wagePays.filter(y=>y.id!==id); logAct("Payment undone",(w?w.name+" · ":"")+moneyIn(normCur(x.cur),x.net),"payroll"); render(); }
const payRowsNow=()=>payRows(payFrom||weekStart(),payBooks()).filter(r=>!r.shut||r.pays.length);   // the pay sheet and the message name the people who are paid
function payDoc(){ const from=payFrom||weekStart(), to=addDays(from,6); const rows=payRowsNow(); const rtl=isRTL(); const tt=s=>h(T(s)); const tot={g:pZ(),d:pZ(),n:pZ()};
  rows.forEach(r=>{ tot.g=pAdd(tot.g,r.c.gross); tot.d=pAdd(tot.d,r.c.deduct); tot.n=pAdd(tot.n,r.c.net); });
  return "<!doctype html><html lang='"+(LANG==="ckb"?"ckb":LANG)+"' dir='"+(rtl?"rtl":"ltr")+"'><head><meta charset='utf-8'><title>"+tt("Payroll")+" "+from+"</title><style>body{font-family:"+(rtl?"'Noto Sans Arabic',":"")+"'Segoe UI',Arial,sans-serif;color:#14202C;margin:0;padding:26px 32px}@page{size:A4 landscape;margin:12mm}"+LH_CSS+"h1{font-size:20px;margin:4px 0}table{width:100%;border-collapse:collapse;font-size:12px;margin-top:10px}th,td{border:1px solid #c9d2dc;padding:7px 8px;text-align:start}th{background:#eef3f8}.n{text-align:end;font-variant-numeric:tabular-nums;white-space:nowrap}.sig{width:22%}tfoot td{font-weight:800;background:#eef3f8}</style></head><body>"+letterheadHtml()+
    "<h1>"+tt("Payroll")+" — "+h(P.name)+"</h1><p>"+h(datePair(dayTx(from),dayTx(to)))+"</p><table><thead><tr><th>#</th><th>"+tt("Worker")+"</th><th>"+tt("Trade")+"</th><th class='n'>"+tt("Days")+"</th><th class='n'>"+tt("Daily wage")+"</th><th class='n'>"+tt("Overtime (h)")+"</th><th class='n'>"+tt("Gross")+"</th><th class='n'>"+tt("Advance deducted")+"</th><th class='n'>"+tt("Net to pay")+"</th><th class='sig'>"+tt("Signature")+"</th></tr></thead><tbody>"+
    rows.map((r,i)=>{ const cu=normCur(r.w.cur); return "<tr><td>"+(i+1)+"</td><td>"+h(r.w.name+leftTxt(r.w))+"</td><td>"+h(T(r.w.trade||""))+"</td><td class='n'>"+fmt(r.c.days,1)+"</td><td class='n'>"+h(moneyIn(cu,r.w.wage))+"</td><td class='n'>"+fmt(num(r.c.ot),1)+"</td><td class='n'>"+h(payTxt(r.c.gross,cu))+"</td><td class='n'>"+h(payTxt(r.c.deduct,cu))+"</td><td class='n'><b>"+h(payTxt(r.c.net,cu))+"</b></td><td></td></tr>"; }).join("")+
    "</tbody><tfoot><tr><td colspan='6'>"+tt("Total")+"</td><td class='n'>"+h(fmtPair(tot.g))+"</td><td class='n'>"+h(fmtPair(tot.d))+"</td><td class='n'>"+h(fmtPair(tot.n))+"</td><td></td></tr></tfoot></table><p style='margin-top:40px'>"+tt("Prepared by")+": "+h(profile?profile.name:"")+"</p></body></html>"; }
async function payPrint(){ if(!downloadsCap) return toast("Downloads aren't available in this view"); try{ await downloadsCap.save({filename:safeFile(brandName()+" - "+P.name)+" - "+T("Payroll")+" "+(payFrom||weekStart())+".html",data:new Blob([latinDigits(payDoc())],{type:"text/html"})}); toast(T("Payroll ready. Open it and print to PDF.")); }catch(e){ toast("Download was cancelled"); } }
function payWaText(){ const from=payFrom||weekStart(); const rows=payRowsNow(); const tot=rows.reduce((a,r)=>pAdd(a,r.c.net),pZ());
  return ["*"+brandName()+"*","*"+T("Payroll")+" — "+P.name+"*",datePair(dayTx(from),dayTx(addDays(from,6))),""].concat(rows.map(r=>"• "+r.w.name+leftTxt(r.w)+": "+fmt(r.c.days,1)+" "+T("days")+" = "+payTxt(r.c.net,r.a.cu)+(r.pays.length?" ✓":""))).concat(["","*"+T("Total")+":* "+fmtPair(tot)]).join("\n"); }

/* ---- engineer's phone: attendance + drawings ---- */
function wkAttendance(){ const list=(wk.data.workers||[]); wk.attDate=wk.attDate||today_(); const d=(wk.att||{})[wk.attDate]||{};
  let s="<div class='card'><div class='card-h'><h3>"+h(T("Attendance"))+"</h3><input type='date' value='"+h(wk.attDate)+"' data-chg='wkAttDate' aria-label='"+h(T("Date"))+"'></div>";
  if(!list.length) return s+"<p class='hint'>"+h(T("Your project manager hasn't added workers yet."))+"</p></div>";
  const n=list.reduce((a,w)=>a+(ATT_V[d["m_"+w.id]]||0),0);
  s+="<p class='hint'>"+h(T("Tap for each worker. Present today"))+": <b class='num'>"+fmt(n,1)+" / "+list.length+"</b></p><div class='wk-att'>"+list.map(w=>{ const v=d["m_"+w.id]||""; return "<div class='wa-r'><div><b>"+h(w.name)+"</b><span class='muted small'>"+h(T(w.trade||""))+"</span></div><div class='seg wa-seg'>"+["p","h","a"].map(k=>"<button class='"+(v===k?"on "+k:"")+"' data-act='wkAtt' data-w='"+h(w.id)+"' data-s='"+k+"'>"+h(T({p:"Present",h:"Half",a:"Absent"}[k]))+"</button>").join("")+"</div></div>"; }).join("")+"</div></div>";
  return s; }
async function wkLoadAtt(date){ try{ const s=await db.doc("w/"+wk.key+"/x/att/"+date).get(); wk.att=wk.att||{}; wk.att[date]=s.exists?s.data():{}; }catch(e){ wk.att=wk.att||{}; wk.att[date]=siteKept(e,wk.att[date]||{}); } }
// one mark = one change of one box: the marks of the others in that day are never written again from what this phone has seen
async function wkAtt(wid,st){ const date=wk.attDate||today_(), was=(wk.att||{})[date]||{}, d={date,["m_"+wid]:was["m_"+wid]===st?"":st,by:wk.mem.username,at:Date.now()};
  await db.doc("w/"+wk.key+"/x/att/"+date).update(d); wk.att=wk.att||{}; wk.att[date]=Object.assign({},wk.att[date],d); render(); }
function docIcon(x){ return /^image\//.test(x.mime||"")?"<img src='"+h(x.url)+"' alt='' loading='lazy'>":"<span class='doc-ic'>"+h(/pdf/.test(x.mime||"")?"PDF":(String(x.name||"").split(".").pop()||"FILE").slice(0,4).toUpperCase())+"</span>"; }
function wkDocs(){ const list=(wk.data.docs||[]); if(!list.length) return "<div class='empty-card'><h3>"+h(T("No drawings yet"))+"</h3><p>"+h(T("Drawings your project manager shares with the site appear here."))+"</p></div>";
  const fl=[...new Set(list.map(x=>x.folder))]; return fl.map(f=>"<div class='card'><div class='card-h'><h3>"+h(T(f))+"</h3></div><div class='doc-grid'>"+list.filter(x=>x.folder===f).map(x=>"<a class='doc-c' href='"+h(x.url)+"' target='_blank' rel='noopener noreferrer'>"+docIcon(x)+"<b>"+h(x.name)+"</b><span class='muted small'>v"+num(x.ver,1)+" · "+h(fmtDate(x.at))+"</span></a>").join("")+"</div></div>").join(""); }

/* ---------------- DOCUMENTS & DRAWINGS ---------------- */
const DOC_FOLDERS=["Drawings","Contracts","Permits","Specifications","Photos","Other"];
const DOC_SITE_DEF={Drawings:true,Specifications:true,Photos:true,Permits:true,Contracts:false,Other:false};
let docFolder="", docQ="";
const docLatest=()=>{ const g={}; docs.forEach(d=>{ const k=d.group||d.id; if(!g[k]||num(d.ver,1)>num(g[k].ver,1)) g[k]=d; }); return Object.values(g).sort((a,b)=>(b.at||0)-(a.at||0)); };
const canUpload=()=>!sharedMode&&!adminViewing&&baseCanWrite&&!!assetsCap&&hasPerm("docsEdit");
function renderDocs(){
  const all=docLatest(); const q=docQ.trim().toLowerCase(); const list=all.filter(d=>(!docFolder||d.folder===docFolder)&&(!q||(d.name+" "+(d.note||"")).toLowerCase().indexOf(q)>=0));
  const cnt=f=>all.filter(d=>d.folder===f).length; const man=hasPerm("docsEdit")&&baseCanWrite&&!sharedMode&&!adminViewing;
  let s="<div class='toolbar'><div class='grow'><h2 class='sec-h'>"+h(T("Documents & drawings"))+"</h2><p class='hint'>"+h(T("Drawings, contracts, permits and photos for this project. Files marked “Site” are shown to site engineers on their phones."))+"</p></div>"+
    (canUpload()?"<label class='btn'>⬆ "+h(T("Upload files"))+"<input type='file' multiple hidden accept='application/pdf,image/*,video/*,text/plain,text/csv,.md' data-chg='docUpload'></label>":"")+"</div>";
  if(!canUpload()&&!sharedMode) s+="<p class='hint'>"+h(T("Uploading files isn't available for your access level. Ask the owner of B.A.B.Y Engineering for editor access."))+"</p>";
  s+="<div class='doc-bar'><div class='surf-pick'>"+["",...DOC_FOLDERS].map(f=>"<button type='button' class='sp"+(docFolder===f?" on":"")+"' data-act='docFolder' data-v='"+h(f)+"'>"+h(T(f||"All"))+" <span class='num muted'>"+(f?cnt(f):all.length)+"</span></button>").join("")+"</div><input type='search' class='doc-q' placeholder='"+h(T("Search documents"))+"' value='"+h(docQ)+"' data-chg='docQ' aria-label='"+h(T("Search documents"))+"'></div>";
  if(!list.length) return s+"<div class='empty-card'><h3>"+h(T("No documents here yet"))+"</h3><p>"+h(T("Upload PDF drawings, contracts, permits and photos. For AutoCAD drawings, save them as PDF first."))+"</p></div>";
  s+="<div class='doc-grid'>"+list.map(d=>{ const vers=docs.filter(x=>(x.group||x.id)===(d.group||d.id)).sort((a,b)=>num(b.ver,1)-num(a.ver,1));
    return "<div class='doc-c'><a class='doc-th' href='"+h(d.url)+"' target='_blank' rel='noopener noreferrer'>"+docIcon(d)+"</a><div class='doc-m'><b title='"+h(d.name)+"'>"+h(d.name)+"</b><span class='muted small'>"+h(T(d.folder))+" · v"+num(d.ver,1)+" · "+h(fmtDate(d.at))+(d.by?" · @"+h(d.by):"")+(d.size?" · "+(d.size>=1048576?fmt(d.size/1048576,1)+" MB":Math.max(1,Math.round(d.size/1024))+" KB"):"")+"</span>"+(d.note?"<span class='small'>"+h(d.note)+"</span>":"")+
      "<span class='btn-row'>"+(d.site?"<span class='chip ok'>"+h(T("Site"))+"</span>":"")+"<a class='btn small ghost' href='"+h(d.url)+"' target='_blank' rel='noopener noreferrer'>"+h(T("Open"))+"</a>"+(canUpload()?"<label class='btn small ghost'>"+h(T("New version"))+"<input type='file' hidden data-chg='docVer' data-id='"+h(d.id)+"'></label>":"")+
      (man?"<button class='btn small ghost' data-act='docSite' data-id='"+h(d.id)+"'>"+h(T(d.site?"Hide from site":"Show on site"))+"</button><button class='icon-btn' data-act='docEdit' data-id='"+h(d.id)+"' title='"+h(T("Rename"))+"'>✎</button><button class='icon-btn danger' data-act='docDel' data-id='"+h(d.id)+"' aria-label='Delete'>×</button>":"")+"</span>"+
      (vers.length>1?"<details class='doc-v'><summary>"+h(T("Older versions"))+" ("+(vers.length-1)+")</summary>"+vers.slice(1).map(v=>"<a href='"+h(v.url)+"' target='_blank' rel='noopener noreferrer'>v"+num(v.ver,1)+" · "+h(fmtDate(v.at))+(v.by?" · @"+h(v.by):"")+"</a>").join("")+"</details>":"")+"</div></div>"; }).join("")+"</div>";
  return s;
}
async function uploadDocs(files,ver){
  if(!canUpload()) return toast(T("Uploading files isn't available for your access level. Ask the owner of B.A.B.Y Engineering for editor access."));
  files=[...files].filter(f=>{ if(f.size>20*1024*1024){ toast(T("Too large (max 20 MB)")+": "+f.name); return false; } if(/\.(dwg|dxf|rvt|skp)$/i.test(f.name)){ toast(T("Save AutoCAD / Revit drawings as PDF first")+": "+f.name); return false; } return true; });
  if(!files.length) return;
  let folder=docFolder||"Drawings", site=DOC_SITE_DEF[folder], note="";
  if(!ver){ const f=await openModal({title:T("Upload files")+" ("+files.length+")",ok:T("Upload"),message:"<p class='hint'>"+files.map(x=>h(x.name)).join("<br>")+"</p>",fields:[{name:"folder",label:"Folder",type:"select",value:folder,options:DOC_FOLDERS.map(x=>({value:x,label:T(x)}))},{name:"site",label:"Show to site engineers",type:"select",value:"auto",options:[{value:"auto",label:T("Default for this folder")},{value:"yes",label:T("Yes")},{value:"no",label:T("No")}]},{name:"note",label:"Note (optional)",placeholder:"e.g. Rev B, approved by client"}]});
    if(!f) return; folder=f.folder; site=f.site==="auto"?DOC_SITE_DEF[folder]:f.site==="yes"; note=f.note||""; }
  let n=0;
  for(const file of files){ toast(T("Uploading…")+" "+file.name);
    try{ const blob=/^image\//.test(file.type)&&file.size>1.5*1024*1024&&typeof compressImage==="function"?await compressImage(file):file; const a=await assetsCap.upload(blob);
      const d=ver?{name:ver.name,folder:ver.folder,site:!!ver.site,note:ver.note||"",group:ver.group||ver.id,ver:num(ver.ver,1)+1}:{name:file.name,folder,site:!!site,note,group:null,ver:1};
      Object.assign(d,{url:a.url,assetId:a.id,mime:a.contentType||file.type||"",size:a.sizeBytes||file.size,by:profile?profile.username:"",at:Date.now()});
      const r=await pcol("docs").add(d); if(!d.group){ d.group=r.id; await pdoc("docs",r.id).update({group:r.id}); } docs.unshift(Object.assign({id:r.id},d)); n++;
    }catch(e){ console.error(e); toast(T("Couldn't upload")+": "+file.name); } }
  if(n){ logAct(ver?"New document version":"Uploaded documents",ver?ver.name+" v"+(num(ver.ver,1)+1):n+" "+T("files")); scheduleShareSync(); render(); toast(T("Uploaded")+": "+n); }
}
async function docEdit(id){ const d=docs.find(x=>x.id===id); if(!d) return; const f=await openModal({title:T("Rename"),ok:T("Save"),fields:[{name:"name",label:"Name",value:d.name},{name:"folder",label:"Folder",type:"select",value:d.folder,options:DOC_FOLDERS.map(x=>({value:x,label:T(x)}))},{name:"note",label:"Note (optional)",value:d.note||""}]});
  if(!f||!f.name.trim()) return; const grp=docs.filter(x=>(x.group||x.id)===(d.group||d.id)); for(const x of grp){ await pdoc("docs",x.id).update({name:f.name.trim(),folder:f.folder,note:f.note||""}); Object.assign(x,{name:f.name.trim(),folder:f.folder,note:f.note||""}); } scheduleShareSync(); render(); }
async function docSite(id){ const d=docs.find(x=>x.id===id); if(!d) return; const grp=docs.filter(x=>(x.group||x.id)===(d.group||d.id)); for(const x of grp){ await pdoc("docs",x.id).update({site:!d.site}); x.site=!d.site; } scheduleShareSync(); render(); toast(T(d.site?"Shown on site":"Hidden from site")); }
async function docDel(id){ const d=docs.find(x=>x.id===id); if(!d) return; const grp=docs.filter(x=>(x.group||x.id)===(d.group||d.id));
  if(!await confirmBox(T("Delete this document?"),h(d.name)+(grp.length>1?"<br>"+h(T("All {0} versions are deleted.").replace("{0}",grp.length)):""),T("Delete"))) return;
  for(const x of grp){ await pdoc("docs",x.id).delete(); if(x.assetId&&assetsCap) try{ await assetsCap.delete(x.assetId); }catch(e){} } docs=docs.filter(x=>grp.indexOf(x)<0); logAct("Deleted document",d.name); scheduleShareSync(); render(); }

/* ---------------- COMPANY DASHBOARD ---------------- */
function projSummary(){
  const CP=contractPair(); if(!CP||payBad()) throw new Error("contract or payments not read"); const t=cashTotals(cashRows()), un=certSt();
  let prog=num(P.progressPct), plan=null; try{ const st=schedTrades(); if(st.length){ const ws=workStatus(st); prog=ws.done; if(P.startDate) plan=ws.plan; } if(siteProgOn()) prog=nodeStats("p").progress; }catch(e){}
  const A=computeAlerts();
  return {contract:pR(CP.rev),direct:pR(CP.direct),recv:pR(t.client),...(pZero(t.back)?{}:{back:pR(t.back)}),spent:pR(t.sp),unpaid:{n:un.n,p:pR(un.p)},prog:r2(prog),plan:plan==null?null:r2(plan),bad:A.filter(a=>a.lvl==="bad").length,warn:A.filter(a=>a.lvl==="warn").length,workers:workers.filter(w=>w.active!==false).length,docs:docLatest().length};
}
// told once, when 3.2.2 first opens an older project: the % moved because a repeated apartment counts as many times as it is built (w), or because a report with a wrong date no longer stands before the later ones (o). Old and new rules are worked out on the same reports.
async function progNoteSet(v){ P.progNote=v; ugMute++; try{ await projDoc().update({progNote:v}); }catch(e){} finally{ ugMute--; } }
async function progNoteCheck(){ if(P.progNote) return; const agg=siteAgg(), old={};
  siteReports.filter(r=>r.status!=="rejected").sort((a,b)=>(a.date||"").localeCompare(b.date||"")||(a.createdAt-b.createdAt)).forEach(r=>(r.progress||[]).forEach(p=>{ old[r.loc+"|"+p.trade]={pct:num(p.pct)}; }));
  const oldOrder={prog:old}, was=r2(progShare(items.map(li=>({w:liAmount(li),pct:progOf(liLoc(li),li.category||"Other",oldOrder)})))), mid=r2(progOfItems(items,oldOrder)), now=r2(progOfItems(items,agg));
  await progNoteSet(Math.abs(was-now)>=1?{was,now,w:Math.abs(mid-was)>=0.5,o:Math.abs(now-mid)>=0.5}:322); }
// once, when 3.2.2 first opens an older project: only one way of concrete was ever bought, moved or reported there, so that is how it comes. Noted also when nothing is found
async function concLook(){ if(P.concChk||!concCan()||!isPriceRole()) return; const p=P; let pu, mv=[]; try{ pu=await getAll("purchases"); if(P.siteKey) mv=(await db.collection(storeCol()).get()).docs.map(d=>Object.assign({id:d.id},d.data())); }catch(e){ return; } if(P!==p) return;
  const w=P.concMix?"":concFirst(pu,mv,P.siteKey?siteReports:[]);
  if(!w){ ugMute++; try{ await projDoc().update({concChk:322}); p.concChk=322; }catch(e){} finally{ ugMute--; } return; }
  try{ await touch({concMix:w,concChk:322}); }catch(e){ return; } Object.assign(p,{concMix:w,concChk:322}); if(P!==p) return; logAct(w==="ready"?"Concrete: ready-mix":"Concrete: mixed on site","Taken from what was bought and reported so far");
  if(!document.querySelector(".modal-ov")&&!/^(INPUT|SELECT|TEXTAREA)$/.test((document.activeElement||{}).tagName)) render(); }
{ const _ca=computeAlerts; computeAlerts=function(){ const A=_ca(); if(!P||view!=="project"||!canManage()||!P.progNote||!P.progNote.was) return A; const N=P.progNote;
  A.push({lvl:"warn",note:true,t:T("Progress"),d:T(N.w===false?"Progress was {0}% and is now {1}%. A report with a wrong date no longer blocks the later ones.":"Progress was {0}% and is now {1}%. Repeated apartments are now counted as many times as they are built.").replace("{0}",fmt(N.was,0)).replace("{1}",fmt(N.now,0))+(N.w&&N.o?" "+T("A report with a wrong date no longer blocks the later ones."):"")+(subs.some(s=>s.auto)?" "+T("Check the subcontractors that use automatic progress."):""),go:{tab:"control",sc:"cost"}});
  const o={bad:0,warn:1,info:2}; return A.sort((a,b)=>o[a.lvl]-o[b.lvl]); }; }
{ const _cl=closeAlerts; closeAlerts=function(){ const m=document.getElementById("alMenu"), seen=m&&(m._alerts||[]).some(a=>a.note); _cl(); if(seen&&P&&P.progNote&&P.progNote.was) progNoteSet(322).then(()=>{ updBell(); scheduleSummary(); }); }; }
function scheduleSummary(){ sendLater("sum",1500,()=>saveSummary()); }
async function saveSummary(){ const p=P, left=()=>P!==p||view!=="project"; if(!p||left()||!p.__sumReady||!canManage()||p.convJob) return;
  if(P.siteKey&&(!siteLoaded||siteFail)) return; await progNoteCheck(); if(left()) return; await concLook(); if(left()) return;
  await certStamp(); if(left()) return; const sig=x=>{ const o=Object.assign({},x||{}); delete o.at; return JSON.stringify(o); }; let s; try{ s=projSummary(); }catch(e){ return; }
  // before Home is told something new the receipts are read once more. Without an answer it is told what this page knows, and again when there is one
  if(P.__payOwed||sig(s)!==sig(P.sum)){ const ok=await payRead(); if(left()) return; if(ok) await certStamp(true); p.__payOwed=!ok; if(left()) return; try{ s=projSummary(); }catch(e){ return; } }
  if(P.siteKey&&P.siteV!==322&&!P.__siteV){ P.__siteV=true; publishSite().catch(()=>{}); }
  if(P.shareKey&&(P.shareChunks||{}).v!==SHARE_V&&!P.__shareV){ P.__shareV=true; publishShare().catch(()=>{}); }   // a copy of 3.2.1 holds more of the project than its page shows
  restClear();   // features3.js: a new link whose old place could not be emptied yet
  clientProgSync(s.prog).catch(()=>{});
  const pr=P.siteKey&&s.prog!==P.progressPct?{progressPct:s.prog}:null; if(!pr&&P.sum&&sig(P.sum)===sig(s)) return;
  s.at=Date.now(); P.sum=s; Object.assign(P,pr); ugMute++; try{ await projDoc().update(Object.assign({sum:s},pr)); }catch(e){} finally{ ugMute--; } const pl=projects.find(x=>x.id===P.id); if(pl) Object.assign(pl,{sum:s},pr); }
{ const _sal=startAlertLoad; startAlertLoad=function(){ _sal(); if(!P||view!=="project") return; const p=P, jobs=[]; if(!P.__cashL){ P.__cashL=true; jobs.push(loadCash()); } if(!P.__attL){ P.__attL=true; jobs.push(loadAtt()); }
  const until=()=>new Promise(res=>{ let n=0; const tk=()=>{ if(!alertsLoading||++n>600) res(); else setTimeout(tk,200); }; tk(); });
  Promise.all(jobs.concat([until()])).then(()=>{ if(P===p){ p.__sumReady=true; if(tab==="cash") render(); scheduleSummary(); } }); }; }
// what this person may see of a project on Home: his own project everything, a team project what its member record allows (null = it could not be read)
function homePerms(p){ return p.kind!=="teamref"||adminViewing?PK:p.my||null; }
const homeSees=(p,k)=>homeCan(homePerms(p),k);
function homePot(p,k){ return withCurs(projCurs(p),()=>{ const S=p.sum||{}, c=x=>pShow(x||pZ()); return k==="bal"?pAdd(pAdd(c(S.recv),c(S.back)),pMul(c(S.spent),-1)):c(k==="unpaid"?(S.unpaid||{}).p:S[k]); }); }
const homePart=(n,of)=>n<of?"<em class='co-part'>"+h(T("from {0} of {1} projects").replace("{0}",n).replace("{1}",of))+"</em>":"";
function overviewHtml(){
  const list=projects.filter(p=>(p.kind==="project"||p.kind==="teamref")&&!p.gone&&p.sum); const all=projects.filter(p=>(p.kind==="project"||p.kind==="teamref")&&!p.gone);
  if(!all.length) return "";
  if(!list.length) return "<section class='co'><div class='co-h'><h2>"+h(T("Company overview"))+"</h2></div><p class='hint'>"+h(T("Open each project once and its money, progress and alerts appear here."))+"</p></section>";
  // a money tile adds up the projects where he may see it, says so when that is not all of them, and is not drawn when there are none
  const tile=(k,label,cls,body)=>{ const L=list.filter(p=>homeSees(p,k)); if(!L.length) return ""; const m=L.reduce((a,p)=>mAdd(a,mOf(homePot(p,k),p)),{}); return "<div class='"+cls(m,L)+"'><span>"+h(T(label))+"</span>"+(body?body(m,L):"<b class='num'>"+h(fmtM(m))+"</b>")+homePart(L.length,list.length)+"</div>"; };
  const unN=L=>L.reduce((a,p)=>a+num(p.sum.unpaid&&p.sum.unpaid.n),0);
  const bad=list.reduce((a,p)=>a+num(p.sum.bad),0), warn=list.reduce((a,p)=>a+num(p.sum.warn),0);
  const wsum=list.reduce((a,p)=>a+mUSD(mOf(p.sum.contract,p)),0); const avg=wsum>0?list.reduce((a,p)=>a+mUSD(mOf(p.sum.contract,p))*num(p.sum.prog),0)/wsum:list.reduce((a,p)=>a+num(p.sum.prog),0)/list.length;
  const lateP=p=>p.sum.plan!=null&&isLate(num(p.sum.prog),p.sum.plan), late=list.filter(lateP).length;
  const cols=[["contract","Contract"],["recv","Received"],["spent","Spent"],["bal","Balance"],["unpaid","Unpaid"]].filter(c=>list.some(p=>homeSees(p,c[0])));
  const cell=(p,k)=>{ if(!homeSees(p,k)) return "<td class='r num muted'>—</td>"; const S=p.sum, v=homePot(p,k); return "<td class='r num"+(k==="bal"&&(v.IQD<-0.5||v.USD<-0.005)?" up":"")+"'>"+(k==="unpaid"?(S.unpaid&&S.unpaid.n?S.unpaid.n+" · "+cellPair(v):"—"):cellPair(v))+"</td>"; };
  let s="<section class='co'><div class='co-h'><h2>"+h(T("Company overview"))+"</h2><span class='muted small'>"+list.length+" / "+all.length+" "+h(T("projects"))+"</span></div><div class='co-k'>"+
    tile("contract","Contract value",()=>"",m=>"<b class='num'>"+h(fmtM(m))+"</b><em>"+h(T("contract or tender prices + approved variations"))+"</em>")+
    "<div><span>"+h(T("Average progress"))+"</span><b class='num'>"+fmt(avg,0)+"%</b>"+bar(avg)+"</div>"+
    tile("recv","Money received",()=>"in")+tile("spent","Money spent",()=>"out")+tile("bal","Cash balance",m=>mNeg(m)?"neg":"pos",(m,L)=>{ const b=L.reduce((a,p)=>mAdd(a,mOf(homePot(p,"back"),p)),{}); return "<b class='num'>"+h(fmtM(m))+"</b>"+(L.some(p=>p.sum.back)?"<em class='num'>"+h(T("Advance paid back")+": "+fmtM(b))+"</em>":""); })+
    tile("unpaid","Unpaid certificates",(m,L)=>unN(L)?"warn":"",(m,L)=>"<b class='num'>"+unN(L)+"</b><em class='num'>"+h(unN(L)?fmtM(m):"")+"</em>")+
    "<div class='"+(bad?"bad":warn?"warn":"")+"'><span>"+h(T("Needs attention"))+"</span><b class='num'>"+(bad+warn)+"</b><em>"+(late?h(late+" "+T("late")):"")+"</em></div></div>"+
    "<div class='tbl-wrap'><table class='co-tbl'><thead><tr><th>"+h(T("Project"))+"</th><th>"+h(T("Progress"))+"</th>"+cols.map(c=>"<th class='r'>"+h(T(c[1]))+"</th>").join("")+"<th>"+h(T("Alerts"))+"</th></tr></thead><tbody>"+
    list.slice().sort((a,b)=>(num(b.sum.bad)*10+num(b.sum.warn))-(num(a.sum.bad)*10+num(a.sum.warn))).map(p=>withCurs(projCurs(p),()=>{ const S=p.sum, behind=lateP(p);
      return "<tr class='co-r' data-act='openProject' data-id='"+h(p.id)+"' tabindex='0'><td><b>"+h(p.name)+"</b><span class='muted small sub-l'>"+h([p.client,p.location].filter(Boolean).join(" · "))+(p.kind==="teamref"?" · "+h(T("Team")):"")+"</span></td><td><div class='ct-b'>"+bar(S.prog,behind?"over":"")+"<span class='num'>"+fmt(S.prog,0)+"%</span></div>"+(behind?"<span class='small up'>"+h(T("Late"))+"</span>":"")+"</td>"+cols.map(c=>cell(p,c[0])).join("")+"<td>"+(S.bad?"<span class='chip bad'>"+S.bad+"</span> ":"")+(S.warn?"<span class='chip warn'>"+S.warn+"</span>":"")+(!S.bad&&!S.warn?"<span class='chip ok'>✓</span>":"")+"<span class='muted small sub-l'>"+h(T("updated"))+" "+h(fmtDate(S.at))+"</span></td></tr>"; })).join("")+"</tbody></table></div>"+
    "<p class='hint'>"+h(T("Each project's figures are updated whenever it is opened. Each currency is kept apart."))+"</p></section>";
  return s;
}
{ const _rd=renderDashboard; renderDashboard=function(){ const s=_rd(); if(!baseCanWrite||!projects.length) return s; const i=s.indexOf("</section>"); if(i<0) return s; return s.slice(0,i+10)+overviewHtml()+s.slice(i+10); }; }

/* ---------------- wiring ---------------- */
{ const _r=render; render=function(){ _r(); if(P&&view==="project") scheduleSummary(); }; }
Object.assign(ACT,{
  cashView:d=>{ cashView=d.v; render(); }, addReceipt:()=>addReceipt(), addExpense:()=>addExpense(), delCash:d=>delCash(d), exportCash:()=>exportCash(),
  payWeek:d=>{ const v=+d.v; payFrom=v?addDays(payFrom||weekStart(),v):weekStart(); render(); }, editWorker:d=>editWorker(d.id), giveAdvance:d=>giveAdvance(d.w), attMark:d=>attMark(d.w,d.d),
  payOne:d=>payWorker(d.w), payDiff:d=>payWorker(d.w), payGo:d=>{ payFrom=d.v; render(); }, advBack:d=>advBack(d.w), wkClose:d=>wkClose(d.w), wkOpen:d=>wkOpen(d.w), payAll:()=>payAll(), unpay:d=>unpay(d.id), payRetry:async()=>{ await Promise.all([loadSite(),loadCash()]); render(); }, payPrint:()=>payPrint(), payWa:()=>waModal(T("Payroll"),payWaText()),
  wkAtt:d=>wkAtt(d.w,d.s), docFolder:d=>{ docFolder=d.v; render(); }, docSite:d=>docSite(d.id), docEdit:d=>docEdit(d.id), docDel:d=>docDel(d.id)
});
Object.assign(CHG,{
  cashDir:el=>{ cashFilter.dir=el.value; render(); }, cashMonth:el=>{ cashFilter.month=el.value; render(); },
  payOt:el=>{ const k=el.dataset.w+"|"+payFrom; payDraft[k]=Object.assign({},payDraft[k],{ot:num(el.value)}); render(); },
  payDed:el=>{ const k=el.dataset.w+"|"+payFrom; payDraft[k]=Object.assign({},payDraft[k],{deduct:Math.max(0,num(el.value))}); render(); },
  wkAttDate:async el=>{ wk.attDate=el.value||today_(); await wkLoadAtt(wk.attDate); render(); },
  docUpload:el=>{ const f=[...el.files]; el.value=""; return uploadDocs(f,null); },
  docVer:el=>{ const f=[...el.files]; el.value=""; const d=docs.find(x=>x.id===el.dataset.id); return uploadDocs(f.slice(0,1),d); },
  docQ:el=>{ docQ=el.value; render(); const q=document.querySelector(".doc-q"); if(q){ q.focus(); q.setSelectionRange(q.value.length,q.value.length); } }
});
["cashView","exportCash","payWeek","payPrint","payWa","wkAtt","docFolder","addReceipt","addExpense","delCash","editWorker","giveAdvance","attMark","payOne","payDiff","payGo","advBack","wkClose","wkOpen","payAll","unpay","payRetry"].forEach(a=>RO_ACTS.add(a));
["cashDir","cashMonth","wkAttDate","docQ","docUpload","docVer","payOt","payDed"].forEach(a=>RO_CHG.add(a));
{ const _ow=openWorker; openWorker=async function(key){ await _ow(key); if(view==="worker"&&wk&&wk.key===key){ wk.attDate=today_(); await wkLoadAtt(wk.attDate); render(); } }; }
